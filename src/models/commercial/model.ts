import 'server-only'

import { AudioToolError, mixAudio, probeAudioDuration } from '@/infra/audio'
import type { Database } from '@/infra/database/relations'
import { AppError } from '@/infra/errors'
import { generationModel } from '@/models/generation/model'
import { getGenerationScript } from '@/models/generation/script-edits'
import {
  listVoiceBlocks,
  type VoiceCommercial
} from '@/models/generation/voice-audio'
import { trackModel } from '@/models/track/model'
import { MISSING_AUDIO_TOOL_MESSAGE } from '@/models/track/track'

import {
  COMMERCIAL_LEVELS,
  COMMERCIAL_RAMP_MS,
  formatAudioDuration,
  MISSING_TRACK_MESSAGE,
  planCommercial
} from './commercial'
import { assembleCommercialSchema } from './schema'

type CommercialOptions = { directory?: string; tracks?: string }

const probe = async (file: string) => {
  const duration = await probeAudioDuration(file)
  if (duration === undefined) {
    throw new AppError(
      'Um dos áudios da locução não pôde ser lido. Gere esse áudio de novo.'
    )
  }
  return duration
}

// Mixing takes a few seconds, so two clicks never mix the same commercial at once
const assembling = new Set<number>()

const assemble = async (
  database: Database,
  input: unknown,
  options: CommercialOptions = {}
): Promise<VoiceCommercial> => {
  const { generationId } = assembleCommercialSchema.parse(input)
  const generation = generationModel.findById(database, generationId)
  if (!generation) throw new AppError('Esta oferta gerada não existe mais.')
  const blocks = listVoiceBlocks(getGenerationScript(generation))
  const audios = blocks.map(({ block }) =>
    generation.voiceAudios.find((audio) => audio.block === block)
  )
  if (blocks.length === 0 || audios.includes(undefined)) {
    throw new AppError('Gere todos os áudios antes de montar o comercial.')
  }
  const tracks = trackModel.list(database)
  if (tracks.length === 0) throw new AppError(MISSING_TRACK_MESSAGE)

  if (assembling.has(generationId)) {
    throw new AppError('O comercial já está sendo montado. Espere terminar.')
  }
  assembling.add(generationId)
  const temporary = generationModel.getTemporaryCommercialPath(
    generation,
    options
  )
  try {
    const files = blocks.map(({ block }) =>
      generationModel.getVoiceAudioPath(generation, block, options)
    )
    const durations = await Promise.all(files.map((file) => probe(file)))
    const plan = planCommercial(tracks, durations)
    if (plan.status === 'too-long') {
      throw new AppError(
        `A locução tem ${formatAudioDuration(plan.voiceMs)} e não cabe em nenhuma trilha, com a abertura, os intervalos e o final só com música. A trilha mais longa tem ${formatAudioDuration(plan.longestTrackMs)}. Envie uma trilha mais longa.`
      )
    }
    const track = tracks.find(({ id }) => id === plan.trackId)!
    await mixAudio(
      {
        background: trackModel.getPath(track, options),
        voices: files.map((file, index) => ({
          file,
          startMs: plan.startsMs[index],
          durationMs: durations[index]
        })),
        ...COMMERCIAL_LEVELS,
        rampMs: COMMERCIAL_RAMP_MS
      },
      temporary.file
    )
    const commercial: VoiceCommercial = {
      trackName: track.name,
      audios: audios.flatMap((audio) =>
        audio ? [{ block: audio.block, createdAt: audio.createdAt }] : []
      ),
      createdAt: Date.now()
    }
    await generationModel.saveVoiceCommercial(
      database,
      generationId,
      commercial,
      temporary.fileName,
      options
    )
    return commercial
  } catch (error) {
    await generationModel.discardTemporaryCommercial(
      generationId,
      temporary.fileName,
      options
    )
    if (error instanceof AudioToolError) {
      if (error.missing) {
        throw new AppError(MISSING_AUDIO_TOOL_MESSAGE, { cause: error })
      }
      console.error(error)
      throw new AppError(
        'Não foi possível montar o comercial. Confira se a trilha e os áudios tocam e tente de novo.',
        { cause: error }
      )
    }
    throw error
  } finally {
    assembling.delete(generationId)
  }
}

export const commercialModel = {
  assemble
}
