export const OFFER_PATH = '/'
export const NOTICES_PATH = '/avisos'
export const RADIO_AD_PATH = '/comercial'
export const SIGNS_PATH = '/placas'
export const PRODUCTS_PATH = '/produtos'
export const BRAND_SETTINGS_PATH = '/configuracoes'
export const BACKUP_PATH = '/configuracoes/backup'
export const PROFILE_SETTINGS_PATH = '/configuracoes/perfil'
export const VOICE_SETTINGS_PATH = '/configuracoes/locucao'
export const TRACK_UPLOAD_PATH = `${VOICE_SETTINGS_PATH}/trilhas`
export const FONTS_SETTINGS_PATH = '/configuracoes/fontes'
export const SIGN_SETTINGS_PATH = '/configuracoes/placas'
export const STORE_SYSTEM_PATH = '/configuracoes/sistema-da-loja'

const LEGACY_TAB_PATHS = new Map([
  ['marca', BRAND_SETTINGS_PATH],
  ['comercial', RADIO_AD_PATH],
  ['backup', BACKUP_PATH]
])

// `/` held every section in tabs before #113, so bookmarks may still carry `?aba=`
export const getLegacyTabPath = (tab: string | string[] | undefined) =>
  typeof tab === 'string' ? LEGACY_TAB_PATHS.get(tab) : undefined

export const getTrackHref = (id: string) => `/trilhas/${id}`
