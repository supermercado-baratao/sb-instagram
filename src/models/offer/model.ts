import 'server-only'

import type { Database } from '@/infra/database/relations'
import { AppError } from '@/infra/errors'
import {
  DEFAULT_OFFER_THEME,
  DEFAULT_POSTER_LAYOUT,
  DEFAULT_PRICE_TAG_SIZE,
  isOfferTheme,
  isPosterLayout,
  isPriceTagSize
} from '@/models/poster/poster'
import { saveVersionModel } from '@/models/save-version/model'
import type { SaveVersion } from '@/models/save-version/save-version'
import { offerRepo } from '@/repositories/offer-repo'

import {
  createOfferContent,
  dropMissingProducts,
  getSnapshotProductIds,
  isSameOfferSnapshot,
  type OfferBackupSummary,
  type OfferContent,
  type OfferSnapshot,
  placeSlots,
  toOfferSnapshot
} from './offer'
import { offerContentSchema, offerSnapshotSchema } from './schema'

type Transaction = Parameters<Parameters<Database['transaction']>[0]>[0]

const findCurrent = (
  database: Database | Transaction
): OfferContent | undefined => {
  const offer = offerRepo.findOffer(database)
  if (!offer) return undefined

  return {
    theme: isOfferTheme(offer.theme) ? offer.theme : DEFAULT_OFFER_THEME,
    validUntil: offer.validUntil,
    highlightTitle: offer.highlightTitle,
    highlightMessage: offer.highlightMessage,
    pages: offerRepo.listPages(database).map((page) => ({
      templateId: page.templateId,
      layout: isPosterLayout(page.layout) ? page.layout : DEFAULT_POSTER_LAYOUT,
      priceTagSize: isPriceTagSize(page.priceTagSize)
        ? page.priceTagSize
        : DEFAULT_PRICE_TAG_SIZE,
      slots: placeSlots(
        page.items.map(({ product: { codes, ...product }, ...item }) => ({
          ...item,
          product: { ...product, codes: codes.map(({ code }) => code) }
        }))
      )
    }))
  }
}

const findVersion = (database: Database | Transaction): SaveVersion =>
  saveVersionModel.toVersion(offerRepo.findUpdatedAt(database))

const write = (transaction: Transaction, snapshot: OfferSnapshot) =>
  offerRepo.write(
    transaction,
    {
      theme: snapshot.theme,
      validUntil: snapshot.validUntil,
      highlightTitle: snapshot.highlightTitle,
      highlightMessage: snapshot.highlightMessage,
      updatedAt: saveVersionModel.next(offerRepo.findUpdatedAt(transaction))
    },
    snapshot.pages
  )

// For a change that reaches the offer from elsewhere (a merge of products), so an editor opened
// before it never saves the old offer over it (#169)
const touch = (transaction: Parameters<typeof offerRepo.setUpdatedAt>[0]) =>
  offerRepo.setUpdatedAt(
    transaction,
    saveVersionModel.next(offerRepo.findUpdatedAt(transaction))
  )

const readBackup = (database: Database | Transaction) => {
  const row = offerRepo.findBackup(database)
  if (!row) return
  const parsed = offerSnapshotSchema.safeParse(row.content)
  return parsed.success
    ? { snapshot: parsed.data, replacedAt: row.replacedAt }
    : undefined
}

const dropDeletedProducts = (
  database: Database | Transaction,
  snapshot: OfferSnapshot
) =>
  dropMissingProducts(
    snapshot,
    offerRepo.listExistingProductIds(database, getSnapshotProductIds(snapshot))
  )

// Keeps the saved version a save replaces, so a mistaken save can be undone (#92), and refuses one
// made from an offer another save already replaced (#169)
const save = (
  database: Database,
  input: unknown,
  version: unknown
): SaveVersion => {
  const content: OfferContent = offerContentSchema.parse(input)
  return database.transaction((transaction) => {
    saveVersionModel.check(offerRepo.findUpdatedAt(transaction), version)
    const next = toOfferSnapshot(content)
    const current = findCurrent(transaction)
    if (current) {
      const previous = toOfferSnapshot(current)
      if (!isSameOfferSnapshot(previous, next)) {
        offerRepo.writeBackup(transaction, previous)
      }
    }
    write(transaction, next)
    return findVersion(transaction)
  })
}

const findBackup = (database: Database): OfferBackupSummary | undefined => {
  const backup = readBackup(database)
  if (!backup) return undefined

  const { snapshot, missingProductCount } = dropDeletedProducts(
    database,
    backup.snapshot
  )
  return {
    replacedAt: backup.replacedAt.getTime(),
    pageCount: snapshot.pages.length,
    productCount: snapshot.pages.reduce(
      (count, page) => count + page.items.length,
      0
    ),
    missingProductCount
  }
}

// Swaps the offer with the stored copy, so restoring again undoes the restore. It checks no
// version, since it is what undoes a save made over another one (#169)
const restoreBackup = (database: Database) => {
  const restored = database.transaction((transaction) => {
    const backup = readBackup(transaction)
    const current = findCurrent(transaction)
    if (!backup || !current) return

    const { snapshot, missingProductCount } = dropDeletedProducts(
      transaction,
      backup.snapshot
    )
    offerRepo.writeBackup(transaction, toOfferSnapshot(current))
    write(transaction, snapshot)
    return { missingProductCount }
  })
  const content = restored && findCurrent(database)
  if (!content) {
    throw new AppError('Não há uma versão anterior da oferta para voltar.')
  }
  return {
    content,
    version: findVersion(database),
    missingProductCount: restored.missingProductCount
  }
}

// A new instance has no offer until its brand exists, since a page needs a template
const findOrCreate = (database: Database, templateId: string): OfferContent => {
  const offer = findCurrent(database)
  if (offer) return offer

  const content = createOfferContent(templateId)
  save(database, content, null)
  return content
}

export const offerModel = {
  findCurrent,
  findVersion,
  findOrCreate,
  save,
  touch,
  findBackup,
  restoreBackup
}
