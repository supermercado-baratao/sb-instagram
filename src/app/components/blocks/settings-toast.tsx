'use client'

import { toast } from 'sonner'

import { GuardedLink } from '@/app/components/ui/custom/guarded-link'
import { buttonVariants } from '@/app/components/ui/shadcn/button'

type SettingsToast = {
  kind: 'error' | 'warning'
  message: string
  href: string
  label?: string
}

const lastToast: { id?: string | number } = {}

// The store has to act on it, so it stays until closed and links to where that is done. Each one
// replaces the last instead of updating it, so the text is announced again
export const showSettingsToast = ({
  kind,
  message,
  href,
  label = 'Abrir configurações'
}: SettingsToast) => {
  if (lastToast.id !== undefined) toast.dismiss(lastToast.id)
  lastToast.id = toast[kind](message, {
    duration: Infinity,
    action: (
      <div className="ml-auto shrink-0">
        <GuardedLink
          href={href}
          className={buttonVariants({ variant: 'outline', size: 'sm' })}
          onLeave={() => toast.dismiss()}
        >
          {label}
        </GuardedLink>
      </div>
    )
  })
}
