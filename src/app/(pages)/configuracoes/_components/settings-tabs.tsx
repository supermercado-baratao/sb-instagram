'use client'

import type { ReactNode } from 'react'

import { GuardedLink } from '@/app/components/ui/custom/guarded-link'
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger
} from '@/app/components/ui/shadcn/tabs'
import {
  BACKUP_PATH,
  BRAND_SETTINGS_PATH,
  FONTS_SETTINGS_PATH,
  PROFILE_SETTINGS_PATH,
  STORE_SYSTEM_PATH,
  VOICE_SETTINGS_PATH
} from '@/app/helpers/navigation'

const SETTINGS_TABS = [
  { href: BRAND_SETTINGS_PATH, label: 'Marca' },
  { href: PROFILE_SETTINGS_PATH, label: 'Perfil' },
  { href: FONTS_SETTINGS_PATH, label: 'Fontes' },
  { href: VOICE_SETTINGS_PATH, label: 'Locução' },
  { href: STORE_SYSTEM_PATH, label: 'Sistema da loja' },
  { href: BACKUP_PATH, label: 'Backup' }
] as const

export type SettingsTabPath = (typeof SETTINGS_TABS)[number]['href']

type SettingsTabsProps = {
  current: SettingsTabPath
  children: ReactNode
}

// The server renders only the current tab, so each tab is a link that goes through the
// unsaved-changes guard (node_modules/@base-ui/react/docs/react/components/tabs.md, "Links")
export const SettingsTabs = ({ current, children }: SettingsTabsProps) => (
  <Tabs value={current} className="flex-1 gap-8">
    {/* Six tabs don't fit on a phone, so they go on as many lines as they need */}
    <TabsList
      variant="line"
      aria-label="Configurações"
      className="flex-wrap justify-start gap-y-3 group-data-horizontal/tabs:h-auto"
    >
      {SETTINGS_TABS.map(({ href, label }) => (
        <TabsTrigger
          key={href}
          value={href}
          className="h-6 flex-none"
          nativeButton={false}
          render={<GuardedLink href={href} />}
        >
          {label}
        </TabsTrigger>
      ))}
    </TabsList>
    {/* Its content starts with controls, so the panel needs no tab stop of its own
        (https://www.w3.org/WAI/ARIA/apg/patterns/tabs/) */}
    <TabsContent value={current} tabIndex={-1} className="text-base">
      {children}
    </TabsContent>
  </Tabs>
)
