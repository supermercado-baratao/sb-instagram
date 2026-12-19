import type { ReactNode } from 'react'

import { LinkTabs } from '@/app/components/ui/custom/link-tabs'
import { GENERATIONS_PATH } from '@/app/helpers/generation'
import { OFFER_PATH } from '@/app/helpers/navigation'

const OFFER_TABS = [
  { href: OFFER_PATH, label: 'Atual' },
  { href: GENERATIONS_PATH, label: 'Geradas' }
] as const

type OfferTabsProps = {
  current: (typeof OFFER_TABS)[number]['href']
  children: ReactNode
}

// The offer being edited and the ones generated from it (#183)
export const OfferTabs = ({ current, children }: OfferTabsProps) => (
  <LinkTabs label="Ofertas" tabs={OFFER_TABS} current={current}>
    {children}
  </LinkTabs>
)
