'use client'

import { showSettingsToast } from '@/app/components/blocks/settings-toast'
import { STORE_SYSTEM_PATH } from '@/app/helpers/navigation'

export const showStoreSystemFailure = (
  message: string,
  kind: 'error' | 'warning'
) => showSettingsToast({ kind, message, href: STORE_SYSTEM_PATH })

// What depends on the store system stays on screen before it is set up, so the store learns it
// exists (#182)
export const showStoreSystemSetup = () =>
  showSettingsToast({
    kind: 'warning',
    message:
      'Falta configurar o sistema da loja. Se o mercado não usa um, dá para esconder este botão lá.',
    href: STORE_SYSTEM_PATH
  })
