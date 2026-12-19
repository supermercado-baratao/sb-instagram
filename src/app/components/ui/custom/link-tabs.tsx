'use client'

import type { ReactNode } from 'react'

import { GuardedLink } from '@/app/components/ui/custom/guarded-link'
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger
} from '@/app/components/ui/shadcn/tabs'

type LinkTabsProps = {
  label: string
  tabs: readonly { href: string; label: string }[]
  current: string
  children: ReactNode
}

// Tabs that are pages of their own: the server renders only the current one, so each tab is a link
// that goes through the unsaved-changes guard
// (node_modules/@base-ui/react/docs/react/components/tabs.md, "Links")
export const LinkTabs = ({ label, tabs, current, children }: LinkTabsProps) => (
  <Tabs value={current} className="flex-1 gap-8">
    {/* Many tabs don't fit on a phone, so they go on as many lines as they need */}
    <TabsList
      variant="line"
      aria-label={label}
      className="flex-wrap justify-start gap-y-3 group-data-horizontal/tabs:h-auto"
    >
      {tabs.map((tab) => (
        <TabsTrigger
          key={tab.href}
          value={tab.href}
          className="h-6 flex-none"
          nativeButton={false}
          render={<GuardedLink href={tab.href} />}
        >
          {tab.label}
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
