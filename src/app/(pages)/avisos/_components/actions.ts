'use server'

import { revalidatePath } from 'next/cache'

import { NOTICES_PATH } from '@/app/helpers/navigation'
import { type ActionError, runAction } from '@/entry/action'
import { database } from '@/infra/database/client'
import { noticeModel } from '@/models/notice/model'
import type { NoticeContent } from '@/models/notice/notice'

export type SaveNoticeResult =
  ActionError | { status: 'saved'; content: NoticeContent }

export const saveNoticeAction = async (
  content: unknown
): Promise<SaveNoticeResult> =>
  runAction(
    {
      fallback: 'Não foi possível salvar o aviso. Tente de novo.',
      invalid:
        'Não foi possível salvar o aviso. Recarregue a página e tente de novo.'
    },
    () => {
      const saved = noticeModel.save(database, content)
      // A page keeps its old content for the browser's Back button, and saving that again would
      // undo this
      revalidatePath(NOTICES_PATH)
      return { status: 'saved' as const, content: saved }
    }
  )
