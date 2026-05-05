import { shuffleArray } from './shuffle.js'

/** New random order for the next slideshow cycle; avoids opening with the same file we just showed (when possible). */
export function shuffleSlideshowDeck<T extends { filename: string }>(
  items: readonly T[],
  avoidFollowingFilename: string | null,
): T[] {
  if (items.length <= 1) return [...items]
  let out = shuffleArray([...items])
  if (!avoidFollowingFilename || out[0]!.filename !== avoidFollowingFilename) {
    return out
  }
  const swapIdx = out.findIndex((x, i) => i > 0 && x.filename !== avoidFollowingFilename)
  if (swapIdx <= 0) return out
  const head = out[0]!
  out[0] = out[swapIdx]!
  out[swapIdx] = head
  return out
}
