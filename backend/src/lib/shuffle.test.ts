import { describe, expect, it } from 'vitest'
import { shuffleArray } from './shuffle'

describe('shuffleArray', () => {
  it('preserves length and multiset', () => {
    const input = ['a', 'b', 'b', 'c'] as const
    const out = shuffleArray(input)
    expect(out).toHaveLength(4)
    expect(out.sort()).toEqual([...input].sort())
  })
})
