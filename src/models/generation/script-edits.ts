import { z } from 'zod'

import type { RadioScript } from '@/models/radio-ad/radio-script'

import type { Generation } from './generation'

// The block of a generation recorded before the script was cut (#73): the whole text
export const WHOLE_SCRIPT_BLOCK = 0

// Far above any real round, only so a crafted request can't store an endless text
export const SCRIPT_EDIT_MAX_LENGTH = 20_000

// The store's text of one block (#188); the generated one stays in the script, so it can come
// back
const scriptEditSchema = z.object({
  block: z.number().int().nonnegative(),
  // Null once the original is restored, which still keeps editedAt: an audio of the edited text no
  // longer speaks the block
  text: z.string().max(SCRIPT_EDIT_MAX_LENGTH).nullable(),
  // Milliseconds, so an audio recorded before it shows outdated
  editedAt: z.number()
})

export const scriptEditsSchema = z.array(scriptEditSchema)

export type ScriptEdit = z.infer<typeof scriptEditSchema>

// The original text of a block, empty for one the script doesn't have
export const getOriginalBlockText = (script: RadioScript, block: number) => {
  if (!script.blocks) return block === WHOLE_SCRIPT_BLOCK ? script.script : ''
  return (
    script.blocks.find(({ pageNumber }) => pageNumber === block)?.text ?? ''
  )
}

// The script as the store left it, which the audios, the copy and roteiro.md all speak
export const getEditedRadioScript = (
  script: RadioScript,
  edits: ScriptEdit[]
): RadioScript => {
  if (edits.length === 0) return script
  const texts = new Map(
    edits.flatMap(({ block, text }) =>
      text === null ? [] : [[block, text] as const]
    )
  )
  if (!script.blocks) {
    return { ...script, script: texts.get(WHOLE_SCRIPT_BLOCK) ?? script.script }
  }
  const blocks = script.blocks.map((block) => ({
    ...block,
    text: texts.get(block.pageNumber) ?? block.text
  }))
  return {
    ...script,
    script: blocks.map(({ text }) => text).join('\n\n'),
    blocks
  }
}

export const getGenerationScript = ({
  radioScript,
  scriptEdits
}: Pick<Generation, 'radioScript' | 'scriptEdits'>) =>
  radioScript && getEditedRadioScript(radioScript, scriptEdits)

export const findScriptEdit = (edits: ScriptEdit[], block: number) =>
  edits.find((edit) => edit.block === block)

export const isBlockEdited = (edits: ScriptEdit[], block: number) =>
  typeof findScriptEdit(edits, block)?.text === 'string'

// A text equal to the original, or blank, restores the original. Answers undefined when the block
// already speaks that text, so nothing is saved
export const setScriptEdit = (
  edits: ScriptEdit[],
  original: string,
  { block, text, editedAt }: { block: number; text: string; editedAt: number }
): ScriptEdit[] | undefined => {
  const trimmed = text.trim()
  const next = trimmed === '' || trimmed === original.trim() ? null : trimmed
  const current = findScriptEdit(edits, block)
  if ((current?.text ?? null) === next) return undefined
  return [
    ...edits.filter((edit) => edit.block !== block),
    { block, text: next, editedAt }
  ].toSorted((first, second) => first.block - second.block)
}

// The audio speaks a text the store changed afterwards
export const isAudioBeforeEdit = (
  edits: ScriptEdit[],
  { block, createdAt }: { block: number; createdAt: number }
) => {
  const edit = findScriptEdit(edits, block)
  return edit !== undefined && edit.editedAt > createdAt
}
