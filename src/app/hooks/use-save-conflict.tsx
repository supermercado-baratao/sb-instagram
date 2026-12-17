import { type ReactNode, useEffect, useState } from 'react'

import { SaveConflictDialog } from '@/app/components/blocks/save-conflict-dialog'

// The form passes `dirty && !reloading` to useUnsavedChangesWarning, so the reload the store chose
// doesn't ask again: React runs every effect's cleanup before the next effects, which drops the
// tab's warning before the reload below
export const useSaveConflict = (
  record: string
): {
  reloading: boolean
  showConflict: (savedAt: number) => void
  conflictDialog: ReactNode
} => {
  const [savedAt, setSavedAt] = useState<number>()
  const [open, setOpen] = useState(false)
  const [reloading, setReloading] = useState(false)

  useEffect(() => {
    if (reloading) location.reload()
  }, [reloading])

  return {
    reloading,
    showConflict: (time) => {
      setSavedAt(time)
      setOpen(true)
    },
    conflictDialog: (
      <SaveConflictDialog
        record={record}
        open={open}
        savedAt={savedAt}
        onClose={() => setOpen(false)}
        onReload={() => setReloading(true)}
      />
    )
  }
}
