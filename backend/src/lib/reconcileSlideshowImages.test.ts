import { describe, expect, it } from 'vitest'
import { reconcileSlideshowImages } from './reconcileSlideshowImages.js'

describe('reconcileSlideshowImages', () => {
  const a = { filename: 'a.jpg', url: '/data/a.jpg' }
  const b = { filename: 'b.jpg', url: '/data/b.jpg' }
  const c = { filename: 'c.jpg', url: '/data/c.jpg' }

  it('empty incoming yields index 0', () => {
    expect(reconcileSlideshowImages([a, b], 1, [])).toEqual({ images: [], nextIndex: 0 })
  })

  it('empty previous starts at 0', () => {
    expect(reconcileSlideshowImages([], 0, [b, a])).toEqual({ images: [b, a], nextIndex: 0 })
  })

  it('finds current file in shuffled list', () => {
    const prev = [a, b, c]
    const incoming = [c, a, b]
    expect(reconcileSlideshowImages(prev, 1, incoming)).toEqual({ images: incoming, nextIndex: 2 })
  })

  it('uses 0 when current file was removed', () => {
    const prev = [a, b]
    const incoming = [c, b]
    expect(reconcileSlideshowImages(prev, 0, incoming)).toEqual({ images: incoming, nextIndex: 0 })
  })

  it('normalizes negative previous index', () => {
    const incoming = [b, a]
    expect(reconcileSlideshowImages([a, b], -1, incoming)).toEqual({ images: incoming, nextIndex: 0 })
  })
})
