import { expect, test } from 'vitest'

import { userProfilesSchema } from './schema'

test('reads a profile saved before it had a voice, and drops a broken one alone', () => {
  const ana = { id: 'a', name: 'Ana', textFontId: null, numberFontId: null }

  expect(
    userProfilesSchema.parse({
      profiles: [ana, { id: 'b', name: '' }],
      currentId: 'a'
    })
  ).toEqual({
    profiles: [{ ...ana, voice: null, modelId: null }],
    currentId: 'a'
  })
})
