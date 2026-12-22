import 'server-only'

import { asc } from 'drizzle-orm'

import type { Database } from '@/infra/database/relations'
import { brand, templates } from '@/infra/database/schema'

type Connection =
  Database | Parameters<Parameters<Database['transaction']>[0]>[0]

const BRAND_ID = 1

type Template = {
  id: string
  name: string
  colors: { primary: string; accent: string }
  partColors?: unknown
}

type StoreBrand = Omit<typeof brand.$inferSelect, 'id'>

const listTemplates = (database: Connection): Template[] =>
  database
    .select()
    .from(templates)
    .orderBy(asc(templates.position))
    .all()
    .map(({ id, name, primaryColor, accentColor, partColors }) => ({
      id,
      name,
      colors: { primary: primaryColor, accent: accentColor },
      partColors
    }))

// Undefined until the first setup
const findSettings = (
  database: Connection
): { brand: StoreBrand; templates: Template[] } | undefined => {
  const storeBrand = database
    .select({
      name: brand.name,
      slogan: brand.slogan,
      instagram: brand.instagram,
      logo: brand.logo,
      updatedAt: brand.updatedAt
    })
    .from(brand)
    .get()
  if (!storeBrand) return undefined

  return { brand: storeBrand, templates: listTemplates(database) }
}

// Templates are rewritten as a whole, like offer pages, so removing and reordering need no diff
const saveSettings = (
  database: Connection,
  {
    brand: storeBrand,
    templates: newTemplates
  }: {
    brand: StoreBrand
    templates: Template[]
  }
) =>
  database.transaction((transaction) => {
    const fields = storeBrand
    transaction
      .insert(brand)
      .values({ id: BRAND_ID, ...fields })
      .onConflictDoUpdate({ target: brand.id, set: fields })
      .run()

    transaction.delete(templates).run()
    transaction
      .insert(templates)
      .values(
        newTemplates.map(({ id, name, colors, partColors }, position) => ({
          id,
          name,
          primaryColor: colors.primary,
          accentColor: colors.accent,
          partColors: partColors ?? null,
          position
        }))
      )
      .run()
  })

export const brandRepo = {
  findSettings,
  listTemplates,
  saveSettings
}
