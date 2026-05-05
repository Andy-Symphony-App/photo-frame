import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('./shuffle.js', () => ({
  shuffleArray: vi.fn(),
}))

import { shuffleArray } from './shuffle.js'
import { shuffleSlideshowDeck } from './shuffleSlideshowDeck.js'

describe('shuffleSlideshowDeck', () => {
  const a = { filename: 'a.jpg' }
  const b = { filename: 'b.jpg' }
  const c = { filename: 'c.jpg' }

  beforeEach(() => {
    vi.mocked(shuffleArray).mockReset()
  })

  it('returns single item unchanged', () => {
    expect(shuffleSlideshowDeck([a], 'a.jpg')).toEqual([a])
  })

  it('returns empty unchanged', () => {
    expect(shuffleSlideshowDeck([], null)).toEqual([])
  })

  it('fixes when shuffle starts with avoided filename', () => {
    vi.mocked(shuffleArray).mockReturnValue([a, b])
    expect(shuffleSlideshowDeck([a, b], 'a.jpg')).toEqual([b, a])
  })

  it('leaves result when first file is already acceptable', () => {
    vi.mocked(shuffleArray).mockReturnValue([b, a])
    expect(shuffleSlideshowDeck([a, b], 'a.jpg')).toEqual([b, a])
  })

  it('swaps with a different file when three items and first matches avoid', () => {
    vi.mocked(shuffleArray).mockReturnValue([a, b, c])
    const out = shuffleSlideshowDeck([a, b, c], 'a.jpg')
    expect(out[0]!.filename).not.toBe('a.jpg')
    expect(out).toHaveLength(3)
    expect(new Set(out.map((x) => x.filename))).toEqual(new Set(['a.jpg', 'b.jpg', 'c.jpg']))
  })
})
