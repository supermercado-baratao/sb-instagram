import { sql } from 'drizzle-orm'
import {
  check,
  foreignKey,
  index,
  integer,
  primaryKey,
  sqliteTable,
  text,
  uniqueIndex
} from 'drizzle-orm/sqlite-core'

export const products = sqliteTable(
  'products',
  {
    // A random UUID (crypto.randomUUID), since a product has no main code to be keyed by (#55)
    id: text().notNull(),
    // Without the brand, which a price sign shows apart; every other place joins the two with
    // getProductName (#181)
    description: text().notNull(),
    brand: text(),
    unit: text(),
    // How the radio ad speaks the product; null falls back to suggestVoiceText (#72)
    voiceText: text(),
    // A price sign's text, written apart from the description and unit (e.g. "4/30m" on the poster,
    // "4 rolos de 30m" on the sign); null follows the description and unit (#159)
    signName: text(),
    signUnit: text(),
    // File name inside photos/, derived by getPhotoFileName and renamed when the codes change
    photo: text()
  },
  // A non-integer SQLite primary key accepts NULL unless the column is NOT NULL, and drizzle-kit
  // drops NOT NULL from a column-level text().primaryKey() (https://sqlite.org/lang_createtable.html#the_primary_key)
  (table) => [primaryKey({ columns: [table.id] })]
)

// A code may be in several products (e.g. a single fragrance and the group of all of them), so
// no two products may have the same set of codes instead, which saveProduct checks (#55)
export const productCodes = sqliteTable(
  'product_codes',
  {
    productId: text().notNull(),
    code: text().notNull()
  },
  (table) => [
    primaryKey({ columns: [table.productId, table.code] }),
    foreignKey({
      columns: [table.productId],
      foreignColumns: [products.id]
    }).onDelete('cascade'),
    index('product_codes_code_index').on(table.code)
  ]
)

// What the last catalog export took of each product, so the next one takes only new or changed
// products (#66)
export const catalogExports = sqliteTable(
  'catalog_exports',
  {
    productId: text().notNull(),
    // Hash of the description, brand, unit, codes and photo bytes, see getCatalogFingerprint
    fingerprint: text().notNull(),
    exportedAt: integer({ mode: 'timestamp_ms' }).notNull()
  },
  (table) => [
    primaryKey({ columns: [table.productId] }),
    foreignKey({
      columns: [table.productId],
      foreignColumns: [products.id]
    }).onDelete('cascade')
  ]
)

// One row per instance, since the store only works on its current offer (#80)
export const offers = sqliteTable(
  'offers',
  {
    id: integer().primaryKey(),
    // An id of offerThemes, stored, so never renamed (#150)
    theme: text().notNull().default('store'),
    // ISO date (YYYY-MM-DD), formatted for the poster only when it is rendered
    validUntil: text(),
    highlightTitle: text().notNull(),
    highlightMessage: text().notNull(),
    // The save version (#169); 0 for an offer saved before it
    updatedAt: integer({ mode: 'timestamp_ms' })
      .notNull()
      .default(sql`0`)
  },
  (table) => [check('offers_single_row', sql`${table.id} = 1`)]
)

export const offerPages = sqliteTable(
  'offer_pages',
  {
    id: integer().primaryKey({ autoIncrement: true }),
    position: integer().notNull(),
    templateId: text().notNull(),
    layout: integer().notNull(),
    priceTagSize: text().notNull().default('large')
  },
  (table) => [uniqueIndex('offer_pages_position_unique').on(table.position)]
)

// An empty slot has no row, so a page keeps the position of each product
export const offerPageItems = sqliteTable(
  'offer_page_items',
  {
    pageId: integer().notNull(),
    position: integer().notNull(),
    productId: text().notNull(),
    priceInCents: integer().notNull()
  },
  (table) => [
    primaryKey({ columns: [table.pageId, table.position] }),
    foreignKey({
      columns: [table.pageId],
      foreignColumns: [offerPages.id]
    }).onDelete('cascade'),
    foreignKey({
      columns: [table.productId],
      foreignColumns: [products.id]
    })
  ]
)

// The offer as it was before the last save that changed it, so a mistaken save can be undone
// (#92). It points to products without a foreign key, so it never keeps a product from being
// deleted
export const offerBackup = sqliteTable(
  'offer_backup',
  {
    id: integer().primaryKey(),
    content: text({ mode: 'json' }).$type<unknown>().notNull(),
    replacedAt: integer({ mode: 'timestamp_ms' }).notNull()
  },
  (table) => [check('offer_backup_single_row', sql`${table.id} = 1`)]
)

// What an offer looked like when it was generated, so editing a product, the brand or the offer
// later never changes it. AUTOINCREMENT never reuses an id, so the files' URLs can be cached as
// immutable
export const generations = sqliteTable(
  'generations',
  {
    id: integer().primaryKey({ autoIncrement: true }),
    number: integer().notNull(),
    offerExport: text().notNull(),
    pageCount: integer().notNull(),
    // Null for generations recorded before the radio ad script existed (#76)
    radioScript: text({ mode: 'json' }).$type<unknown>(),
    // Null for generations recorded before pages could be copied back to the offer (#119)
    pages: text({ mode: 'json' }).$type<unknown>(),
    // False for generations recorded before the offer arts had a Stories version (#142)
    hasStories: integer({ mode: 'boolean' }).notNull().default(false),
    // The recorded blocks of the script (#73), the only part of a generation that changes after it
    // is written; the MP3 files live in its folder
    voiceAudios: text({ mode: 'json' }).$type<unknown>(),
    // The store's edits of the script's blocks (#188), which the audios speak; radioScript keeps
    // the generated text, so it can be restored
    scriptEdits: text({ mode: 'json' }).$type<unknown>(),
    // The commercial mixed from those audios and a background track (#74), null until it is
    voiceCommercial: text({ mode: 'json' }).$type<unknown>(),
    createdAt: integer({ mode: 'timestamp_ms' })
      .notNull()
      .$defaultFn(() => new Date())
  },
  (table) => [uniqueIndex('generations_number_unique').on(table.number)]
)

// One row per instance, since each store runs its own instance
export const brand = sqliteTable(
  'brand',
  {
    id: integer().primaryKey(),
    name: text().notNull(),
    slogan: text().notNull(),
    instagram: text().notNull(),
    logo: text(),
    // Versions the logo URL, so milliseconds keep two saves within a second apart
    updatedAt: integer({ mode: 'timestamp_ms' })
      .notNull()
      .$defaultFn(() => new Date())
      .$onUpdateFn(() => new Date())
  },
  (table) => [check('brand_single_row', sql`${table.id} = 1`)]
)

// Offer pages keep the template id without a foreign key, so deleting a template leaves them on
// the first one (getPageTemplate) instead of failing or deleting the pages
export const templates = sqliteTable(
  'templates',
  {
    id: text().notNull(),
    name: text().notNull(),
    primaryColor: text().notNull(),
    accentColor: text().notNull(),
    // Only the parts the store painted apart from the two colors (#107), null for none
    partColors: text({ mode: 'json' }).$type<unknown>(),
    position: integer().notNull()
  },
  (table) => [primaryKey({ columns: [table.id] })]
)

// Rewritten as a whole on save, like templates; terms are unique ignoring case, which
// getPronunciationsError checks, since SQLite's NOCASE only folds ASCII
export const pronunciations = sqliteTable(
  'pronunciations',
  {
    term: text().notNull(),
    spoken: text().notNull(),
    position: integer().notNull()
  },
  (table) => [primaryKey({ columns: [table.term] })]
)

// One row per instance, like the brand. `blocks` is the fixed sequence saved before #123, kept until
// the store saves the page again: a row with `closings` null is converted on read, which also
// covers a backup restored from before it
export const radioScriptTemplate = sqliteTable(
  'radio_script_template',
  {
    id: integer().primaryKey(),
    blocks: text({ mode: 'json' }).$type<unknown>(),
    opening: text(),
    closings: text({ mode: 'json' }).$type<unknown>(),
    sequence: text({ mode: 'json' }).$type<unknown>(),
    priceMarkers: text({ mode: 'json' }).$type<unknown>().notNull(),
    speakRepeatedOnce: integer({ mode: 'boolean' }).notNull().default(true),
    // The save version (#169); 0 for a template saved before it
    updatedAt: integer({ mode: 'timestamp_ms' })
      .notNull()
      .default(sql`0`)
  },
  (table) => [check('radio_script_template_single_row', sql`${table.id} = 1`)]
)

// One notice per instance, like the brand. It is read and written whole, so it stays as the JSON
// the editor holds
export const notice = sqliteTable(
  'notice',
  {
    id: integer().primaryKey(),
    content: text({ mode: 'json' }).$type<unknown>().notNull(),
    updatedAt: integer({ mode: 'timestamp_ms' }).notNull()
  },
  (table) => [check('notice_single_row', sql`${table.id} = 1`)]
)

// The store's list of price signs (#160), one per instance like the notice. It is read and
// written whole, and its signs point to products by id with no foreign key, so a product deleted
// later only drops its sign
export const priceSigns = sqliteTable(
  'price_signs',
  {
    id: integer().primaryKey(),
    content: text({ mode: 'json' }).$type<unknown>().notNull(),
    updatedAt: integer({ mode: 'timestamp_ms' }).notNull()
  },
  (table) => [check('price_signs_single_row', sql`${table.id} = 1`)]
)

// One row per instance, like the sign list: the store's sign sizes and, per template, the colors it
// changed (#192), read and written whole. No row means the sizes of the store's first templates
export const signSettings = sqliteTable(
  'sign_settings',
  {
    id: integer().primaryKey(),
    content: text({ mode: 'json' }).$type<unknown>().notNull(),
    updatedAt: integer({ mode: 'timestamp_ms' }).notNull()
  },
  (table) => [check('sign_settings_single_row', sql`${table.id} = 1`)]
)

// One row per instance, like the brand: the store's management system API (#154). The key never
// leaves the server, so only the models read it. No row means the store hasn't set it up yet, and a
// blank url that it uses none (#182)
export const storeSystem = sqliteTable(
  'store_system',
  {
    id: integer().primaryKey(),
    url: text().notNull(),
    apiKey: text().notNull()
  },
  (table) => [check('store_system_single_row', sql`${table.id} = 1`)]
)

// The store's ElevenLabs account and the voice used when a profile picks none (#73). No row means
// the voice is off
export const voiceService = sqliteTable(
  'voice_service',
  {
    id: integer().primaryKey(),
    apiKey: text().notNull(),
    voiceId: text(),
    // Kept beside the id, so the choice is readable without asking the service
    voiceName: text(),
    modelId: text().notNull()
  },
  (table) => [check('voice_service_single_row', sql`${table.id} = 1`)]
)

// Fonts the store uploads for its price signs (#172). The files live in fonts/ in the data
// directory, never in git nor in the image, since they are the store's licenses
export const fonts = sqliteTable(
  'fonts',
  {
    // A random UUID, which names the file and the family the sign draws with
    id: text().notNull(),
    name: text().notNull(),
    fileName: text().notNull(),
    // The widths and ink read from the file, so a sign fits its text without a browser
    metrics: text({ mode: 'json' }).$type<unknown>().notNull(),
    createdAt: integer({ mode: 'timestamp_ms' })
      .notNull()
      .$defaultFn(() => new Date())
  },
  (table) => [primaryKey({ columns: [table.id] })]
)

// The music the store's commercials play over (#74). The files live in tracks/ in the data
// directory, since they are the store's own
export const backgroundTracks = sqliteTable(
  'background_tracks',
  {
    // A random UUID, which names the file
    id: text().notNull(),
    name: text().notNull(),
    fileName: text().notNull(),
    durationMs: integer().notNull(),
    // Where the voice comes in, since each track has its own musical intro
    introMs: integer().notNull(),
    createdAt: integer({ mode: 'timestamp_ms' })
      .notNull()
      .$defaultFn(() => new Date())
  },
  (table) => [primaryKey({ columns: [table.id] })]
)
