'use client'

import { toast } from 'sonner'

import { GuardedLink } from '@/app/components/ui/custom/guarded-link'
import { buttonVariants } from '@/app/components/ui/shadcn/button'
import { STORE_SYSTEM_PATH } from '@/app/helpers/navigation'

const lastToast: { id?: string | number } = {}

// The store has to act on it, so it stays until closed and links to the settings. Each failure
// replaces the last one instead of updating it, so the text is announced again
export const showStoreSystemFailure = (
  message: string,
  kind: 'error' | 'warning'
) => {
  if (lastToast.id !== undefined) toast.dismiss(lastToast.id)
  lastToast.id = toast[kind](message, {
    duration: Infinity,
    action: (
      <div className="ml-auto shrink-0">
        <GuardedLink
          href={STORE_SYSTEM_PATH}
          className={buttonVariants({ variant: 'outline', size: 'sm' })}
          onLeave={() => toast.dismiss()}
        >
          Abrir configurações
        </GuardedLink>
      </div>
    )
  })
}
