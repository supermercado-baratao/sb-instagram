import { describe, expect, test } from 'vitest'

import {
  getGenerationPageFileName,
  getPagesArchiveName,
  hasGenerationFormat
} from './generation'

describe('getGenerationPageFileName', () => {
  test('keeps the feed name of the generations recorded before Stories', () => {
    expect(getGenerationPageFileName(3)).toBe('pagina-3.png')
    expect(getGenerationPageFileName(3, 'feed')).toBe('pagina-3.png')
  })

  test('names the Stories art apart', () => {
    expect(getGenerationPageFileName(3, 'story')).toBe('pagina-3-stories.png')
  })
})

describe('getPagesArchiveName', () => {
  test('names each format apart', () => {
    expect(getPagesArchiveName(12, 'feed')).toBe('oferta-12-artes.zip')
    expect(getPagesArchiveName(12, 'story')).toBe('oferta-12-artes-stories.zip')
  })
})

describe('hasGenerationFormat', () => {
  test('always has the feed and the Stories only when generated', () => {
    expect(hasGenerationFormat({ hasStories: false }, 'feed')).toBe(true)
    expect(hasGenerationFormat({ hasStories: false }, 'story')).toBe(false)
    expect(hasGenerationFormat({ hasStories: true }, 'story')).toBe(true)
  })
})
