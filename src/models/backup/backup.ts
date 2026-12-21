import { LOGO_FILE_NAME } from '@/constants/brand'
import { FONTS_DIRECTORY_NAME } from '@/constants/font'
import { TRACKS_DIRECTORY_NAME } from '@/constants/track'

export const BACKUP_FORMAT = 'sb-instagram-backup'

export const BACKUP_VERSION = 1

export const BACKUP_MANIFEST_NAME = 'backup.json'

export const BACKUP_DATABASE_NAME = 'database.sqlite'

const BACKUP_FILES_PREFIX = 'files/'

// The entries of the data directory a backup carries, besides the database. A known list, so a
// restore never deletes something else a store keeps in the volume
export const BACKUP_DATA_ENTRIES = [
  'photos',
  'generations',
  FONTS_DIRECTORY_NAME,
  TRACKS_DIRECTORY_NAME,
  LOGO_FILE_NAME
]

export type BackupManifest = {
  format: typeof BACKUP_FORMAT
  version: number
  createdAt: string
}

export type BackupSummary = {
  brandName: string | null
  productCount: number
  offerPageCount: number
  offerProductCount: number
  generationCount: number
  pronunciationCount: number
  signCount: number
  fontCount: number
  trackCount: number
  noticeTitle: unknown
}

export type BackupChange = {
  label: string
  current: string
  backup: string
  changed: boolean
}

export type PrepareBackupResponse =
  | {
      status: 'ready'
      token: string
      createdAt: string
      changes: BackupChange[]
    }
  | { status: 'error'; message: string }

export const createBackupManifest = (createdAt: Date): BackupManifest => ({
  format: BACKUP_FORMAT,
  version: BACKUP_VERSION,
  createdAt: createdAt.toISOString()
})

export const getBackupFileEntryName = (relativePath: string) =>
  `${BACKUP_FILES_PREFIX}${relativePath}`

// Names come from an uploaded file, so each one must be a plain relative path under one of the
// known data entries before it reaches the disk
export const getBackupFilePath = (entryName: string) => {
  if (!entryName.startsWith(BACKUP_FILES_PREFIX)) return
  const segments = entryName.slice(BACKUP_FILES_PREFIX.length).split('/')
  if (!BACKUP_DATA_ENTRIES.includes(segments[0])) return
  if ((segments[0] === LOGO_FILE_NAME) !== (segments.length === 1)) return
  const valid = segments.every(
    (segment) =>
      segment !== '' &&
      !segment.startsWith('.') &&
      !segment.includes('\\') &&
      !segment.includes('\0')
  )
  return valid ? segments : undefined
}

export const getBackupDownloadName = (date: string) =>
  `sb-instagram-backup-${date}.zip`

const formatCount = (count: number) => count.toLocaleString('pt-BR')

const formatTitle = (title: unknown) =>
  typeof title === 'string' && title.trim() !== '' ? title : '—'

export const getBackupChanges = (
  current: BackupSummary,
  backup: BackupSummary
): BackupChange[] => {
  const rows: [string, string, string][] = [
    ['Marca', current.brandName ?? '—', backup.brandName ?? '—'],
    [
      'Aviso',
      formatTitle(current.noticeTitle),
      formatTitle(backup.noticeTitle)
    ],
    ...(
      [
        ['Produtos', 'productCount'],
        ['Artes da oferta', 'offerPageCount'],
        ['Produtos na oferta', 'offerProductCount'],
        ['Ofertas geradas', 'generationCount'],
        ['Termos do dicionário', 'pronunciationCount'],
        ['Placas', 'signCount'],
        ['Fontes', 'fontCount'],
        ['Trilhas de fundo', 'trackCount']
      ] as const
    ).map(([label, key]): [string, string, string] => [
      label,
      formatCount(current[key]),
      formatCount(backup[key])
    ])
  ]
  return rows.map(([label, currentValue, backupValue]) => ({
    label,
    current: currentValue,
    backup: backupValue,
    changed: currentValue !== backupValue
  }))
}
