import { describe, expect, it } from 'vitest'

import {
  formatIntroSeconds,
  getTrackFormat,
  getTrackName,
  parseIntroSeconds
} from './track'

describe('getTrackName', () => {
  it('takes the file name without its extension', () => {
    expect(getTrackName('Açucena e Djanira - Faixa dupla.MP3')).toBe(
      'Açucena e Djanira - Faixa dupla'
    )
    expect(getTrackName('.mp3')).toBe('Trilha')
  })
})

describe('getTrackFormat', () => {
  it('accepts only the audio formats it knows', () => {
    expect(getTrackFormat('faixa.wav')?.contentType).toBe('audio/wav')
    expect(getTrackFormat('faixa.mp3.exe')).toBeUndefined()
  })
})

describe('parseIntroSeconds', () => {
  it('reads seconds with a comma or a dot', () => {
    expect(parseIntroSeconds('9')).toBe(9000)
    expect(parseIntroSeconds(' 8,6 ')).toBe(8600)
    expect(parseIntroSeconds('20.25')).toBe(20_250)
  })

  it('refuses anything else', () => {
    expect(parseIntroSeconds('')).toBeUndefined()
    expect(parseIntroSeconds('-1')).toBeUndefined()
    expect(parseIntroSeconds('0:09')).toBeUndefined()
  })
})

describe('formatIntroSeconds', () => {
  it('writes seconds with a comma', () => {
    expect(formatIntroSeconds(8600)).toBe('8,6')
    expect(formatIntroSeconds(9000)).toBe('9')
  })
})
