/** Keeps the slideshow on the same photo after the library list is replaced (e.g. refetch), since `/api/images` order is shuffled each time. */
export function reconcileSlideshowImages<T extends { filename: string }>(
  previous: T[],
  previousIndex: number,
  incoming: T[],
): { images: T[]; nextIndex: number } {
  if (incoming.length === 0) {
    return { images: incoming, nextIndex: 0 }
  }
  if (previous.length === 0) {
    return { images: incoming, nextIndex: 0 }
  }
  const safePrev = ((previousIndex % previous.length) + previous.length) % previous.length
  const keepName = previous[safePrev]!.filename
  const idx = incoming.findIndex((i) => i.filename === keepName)
  if (idx >= 0) {
    return { images: incoming, nextIndex: idx }
  }
  return { images: incoming, nextIndex: 0 }
}
