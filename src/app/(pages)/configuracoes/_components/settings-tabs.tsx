import type { ReactNode } from 'react'

import { LinkTabs } from '@/app/components/ui/custom/link-tabs'
import {
  BACKUP_PATH,
  BRAND_SETTINGS_PATH,
  FONTS_SETTINGS_PATH,
  PROFILE_SETTINGS_PATH,
  SIGN_SETTINGS_PATH,
  STORE_SYSTEM_PATH,
  VOICE_SETTINGS_PATH
} from '@/app/helpers/navigation'

const SETTINGS_TABS = [
  { href: BRAND_SETTINGS_PATH, label: 'Marca' },
  { href: PROFILE_SETTINGS_PATH, label: 'Perfil' },
  { href: FONTS_SETTINGS_PATH, label: 'Fontes' },
  { href: SIGN_SETTINGS_PATH, label: 'Placas' },
  { href: VOICE_SETTINGS_PATH, label: 'Locução' },
  { href: STORE_SYSTEM_PATH, label: 'Sistema da loja' },
  { href: BACKUP_PATH, label: 'Backup' }
] as const

export type SettingsTabPath = (typeof SETTINGS_TABS)[number]['href']

type SettingsTabsProps = {
  current: SettingsTabPath
  children: ReactNode
}

export const SettingsTabs = ({ current, children }: SettingsTabsProps) => (
  <LinkTabs label="Configurações" tabs={SETTINGS_TABS} current={current}>
    {children}
  </LinkTabs>
)
