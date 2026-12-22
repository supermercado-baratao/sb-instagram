import 'server-only'

import type { Database } from '@/infra/database/relations'
import { deleteLogo, readLogo as readLogoFile, saveLogo } from '@/infra/logo'
import type { PosterTemplate } from '@/models/poster/poster'
import { PHOTO_MAX_MEGABYTES } from '@/models/product/product'
import { saveVersionModel } from '@/models/save-version/model'
import { brandRepo } from '@/repositories/brand-repo'

import {
  assignTemplateIds,
  type BrandContentError,
  type BrandSettings,
  getBrandContentError,
  normalizeInstagram
} from './brand'
import { brandContentSchema, storedPartColorsSchema } from './schema'

const toTemplate = ({
  partColors,
  ...template
}: ReturnType<typeof brandRepo.listTemplates>[number]): PosterTemplate => {
  const parts = storedPartColorsSchema.parse(partColors)
  return parts ? { ...template, partColors: parts } : template
}

// Undefined until the first setup, which is what sends a new instance to the settings page
const findSettings = (database: Database): BrandSettings | undefined => {
  const settings = brandRepo.findSettings(database)
  return (
    settings && {
      ...settings,
      templates: settings.templates.map((template) => toTemplate(template))
    }
  )
}

const listTemplates = (database: Database): PosterTemplate[] =>
  brandRepo.listTemplates(database).map((template) => toTemplate(template))

const readLogo = async (database: Database) => {
  if (!findSettings(database)?.brand.logo) return
  try {
    return await readLogoFile()
  } catch {
    return
  }
}

export type SaveBrandInput = {
  // The form's JSON, checked here, since a Server Action is a public endpoint
  content: unknown
  logo: File | undefined
  removeLogo: boolean
  // The brand's updatedAt the form opened, null on the first setup (#169)
  version: unknown
}

export type SaveBrandResult =
  | { status: 'saved'; settings: BrandSettings; firstSetup: boolean }
  | {
      status: 'invalid'
      field: BrandContentError['field'] | 'logo'
      message: string
    }

const save = async (
  database: Database,
  input: SaveBrandInput
): Promise<SaveBrandResult> => {
  const content = brandContentSchema.parse(input.content)
  const error = getBrandContentError(content)
  if (error) return { status: 'invalid', ...error }

  const upload = input.logo
  if (upload && upload.size > PHOTO_MAX_MEGABYTES * 1024 * 1024) {
    return {
      status: 'invalid',
      field: 'logo',
      message: `O logo precisa ter no máximo ${PHOTO_MAX_MEGABYTES} MB.`
    }
  }
  const removeLogo = !upload && input.removeLogo

  // The current logo comes from the server, never from the form. Checked before the logo is
  // written too, so a refused save never replaces the other save's logo
  const current = findSettings(database)
  saveVersionModel.check(current?.brand.updatedAt, input.version)
  let logo = current?.brand.logo ?? null
  if (upload) {
    try {
      logo = await saveLogo(Buffer.from(await upload.arrayBuffer()))
    } catch {
      return {
        status: 'invalid',
        field: 'logo',
        message:
          'Não foi possível ler o logo. Envie uma imagem PNG, JPG ou WebP.'
      }
    }
  } else if (removeLogo) {
    logo = null
  }

  database.transaction((transaction) => {
    const savedAt = brandRepo.findSettings(transaction)?.brand.updatedAt
    saveVersionModel.check(savedAt, input.version)
    brandRepo.saveSettings(transaction, {
      brand: {
        name: content.name.trim(),
        slogan: content.slogan.trim(),
        instagram: normalizeInstagram(content.instagram),
        logo,
        updatedAt: saveVersionModel.next(savedAt)
      },
      templates: assignTemplateIds(
        content.templates.map(({ partColors, ...template }) => ({
          ...template,
          name: template.name.trim(),
          partColors:
            partColors && Object.keys(partColors).length > 0
              ? partColors
              : undefined
        }))
      )
    })
  })
  if (removeLogo) await deleteLogo()

  const settings = findSettings(database)
  if (!settings) throw new Error('The brand was not saved')
  return { status: 'saved', settings, firstSetup: !current }
}

export const brandModel = {
  findSettings,
  listTemplates,
  readLogo,
  save
}
