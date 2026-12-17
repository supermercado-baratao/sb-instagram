'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'

import { getLogoUrl } from '@/app/helpers/brand-poster'
import { runSaveAction, type SaveConflict } from '@/entry/action'
import { database } from '@/infra/database/client'
import type { BrandContentError } from '@/models/brand/brand'
import { brandModel } from '@/models/brand/model'
import type { PosterTemplate } from '@/models/poster/poster'
import type { SaveVersion } from '@/models/save-version/save-version'

export type SaveBrandResult =
  | SaveConflict
  | {
      status: 'saved'
      logoUrl: string | null
      templates: PosterTemplate[]
      version: SaveVersion
    }
  | {
      status: 'error'
      field?: BrandContentError['field'] | 'logo'
      message: string
    }

const parseContent = (formData: FormData): unknown => {
  const value = formData.get('content')
  if (typeof value !== 'string') return
  try {
    return JSON.parse(value)
  } catch {
    return
  }
}

// Sent as text in the form, empty on the first setup
const readVersion = (formData: FormData) => {
  const value = formData.get('version')
  return value === '' ? null : Number(value)
}

const readUpload = (formData: FormData) => {
  const file = formData.get('logo')
  return file instanceof File && file.size > 0 ? file : undefined
}

export const saveBrandSettingsAction = async (
  formData: FormData
): Promise<SaveBrandResult> =>
  runSaveAction(
    {
      fallback: 'Não foi possível salvar. Tente de novo.',
      invalid: 'Não foi possível salvar. Recarregue a página e tente de novo.'
    },
    async (): Promise<SaveBrandResult> => {
      const result = await brandModel.save(database, {
        content: parseContent(formData),
        logo: readUpload(formData),
        removeLogo: formData.get('removeLogo') === 'true',
        version: readVersion(formData)
      })
      if (result.status === 'invalid') {
        return { status: 'error', field: result.field, message: result.message }
      }

      // The first setup came from a page that needed the brand, so it goes on to the offers
      if (result.firstSetup) redirect('/')

      // The header of every page shows the brand name and logo, and a page keeps its old content
      // for the browser's Back button, where saving it again would undo this
      revalidatePath('/', 'layout')

      // New templates got their ids on the server, so the form takes them back to keep them on
      // the next save
      const { brand, templates } = result.settings
      return {
        status: 'saved',
        logoUrl: getLogoUrl(brand),
        templates,
        version: brand.updatedAt.getTime()
      }
    }
  )
