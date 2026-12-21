import { describe, expect, it } from 'vitest'

import {
  COMMERCIAL_END_MS,
  COMMERCIAL_MIN_GAP_MS,
  formatAudioDuration,
  planCommercial
} from './commercial'

const short = { id: 'short', durationMs: 279_000, introMs: 9000 }
const long = { id: 'long', durationMs: 343_000, introMs: 20_000 }

describe('planCommercial', () => {
  it('starts at the intro and spreads the blocks with equal gaps', () => {
    const plan = planCommercial([short], [60_000, 50_000, 70_000])
    // 279 - 9 - 20 - 180 = 70 s left for two gaps
    expect(plan).toEqual({
      status: 'ready',
      trackId: 'short',
      startsMs: [9000, 104_000, 189_000]
    })
  })

  it('ends the last block 20 s before the track ends', () => {
    const plan = planCommercial([short], [60_000, 50_000, 70_000])
    if (plan.status !== 'ready') throw new Error('Expected a plan')
    expect(plan.startsMs.at(-1)! + 70_000).toBe(
      short.durationMs - COMMERCIAL_END_MS
    )
  })

  it('picks the shortest track the voice fits', () => {
    expect(planCommercial([long, short], [200_000])).toMatchObject({
      trackId: 'short'
    })
    // 9 + 240 + 5 + 20 = 274 s fits 279, but not with a third block
    expect(planCommercial([long, short], [120_000, 120_000])).toMatchObject({
      trackId: 'short'
    })
    expect(
      planCommercial([long, short], [85_000, 85_000, 85_000])
    ).toMatchObject({ trackId: 'long' })
  })

  it('keeps the minimum gap between blocks', () => {
    const plan = planCommercial(
      [
        {
          id: 'exact',
          durationMs:
            9000 + 30_000 + 2 * COMMERCIAL_MIN_GAP_MS + COMMERCIAL_END_MS,
          introMs: 9000
        }
      ],
      [10_000, 10_000, 10_000]
    )
    expect(plan).toEqual({
      status: 'ready',
      trackId: 'exact',
      startsMs: [9000, 24_000, 39_000]
    })
  })

  it('starts a single block at the intro', () => {
    expect(planCommercial([short], [30_000])).toEqual({
      status: 'ready',
      trackId: 'short',
      startsMs: [9000]
    })
  })

  it('says when the voice fits no track', () => {
    expect(planCommercial([short, long], [200_000, 200_000])).toEqual({
      status: 'too-long',
      voiceMs: 400_000,
      longestTrackMs: 343_000
    })
    expect(planCommercial([], [1000])).toMatchObject({ status: 'too-long' })
  })
})

describe('formatAudioDuration', () => {
  it('formats minutes and seconds', () => {
    expect(formatAudioDuration(279_066)).toBe('4:39')
    expect(formatAudioDuration(9000)).toBe('0:09')
  })
})
