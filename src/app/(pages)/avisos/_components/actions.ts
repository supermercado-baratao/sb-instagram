'use server'

import { revalidatePath } from 'next/cache'

import { NOTICES_PATH } from '@/app/helpers/navigation'
import {
  type ActionError,
  runSaveAction,
  type SaveConflict
} from '@/entry/action'
import { database } from '@/infra/database/client'
import { noticeModel } from '@/models/notice/model'
import type { NoticeContent } from '@/models/notice/notice'
import type { SaveVersion } from '@/models/save-version/save-version'

export type SaveNoticeResult =
  | ActionError
  | SaveConflict
  | { status: 'saved'; content: NoticeContent; version: SaveVersion }

export const saveNoticeAction = async (
  content: unknown,
  version: unknown
): Promise<SaveNoticeResult> =>
  runSaveAction(
    {
      fallback: 'Não foi possível salvar o aviso. Tente de novo.',
      invalid:
        'Não foi possível salvar o aviso. Recarregue a página e tente de novo.'
    },
    () => {
      const saved = noticeModel.save(database, content, version)
      // A page keeps its old content for the browser's Back button, and saving that again would
      // undo this
      revalidatePath(NOTICES_PATH)
      return { status: 'saved' as const, ...saved }
    }
  )
