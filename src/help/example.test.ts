import { expect, test } from 'vitest'
import { parseLife } from '../model/schema'
import { EXAMPLE_JSON } from './example'

test('the example on the help page can be opened', () => {
  expect(parseLife(EXAMPLE_JSON)).toMatchObject({ ok: true })
})
