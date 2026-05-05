import { join, relative, resolve } from 'node:path'
import { safeDataFilename } from './listImages.js'

export interface ResolvedDataImage {
  absPath: string
  safeName: string
}

/** Resolve a single image under `dataDir` from a URL route segment (URL-encoded filename). */
export function resolveDataImagePath(dataDir: string, filenameFromRoute: string): ResolvedDataImage | null {
  let decoded: string
  try {
    decoded = decodeURIComponent(filenameFromRoute)
  } catch {
    decoded = filenameFromRoute
  }
  const safe = safeDataFilename(decoded)
  if (!safe) return null
  const root = resolve(dataDir)
  const target = resolve(join(root, safe))
  const rel = relative(root, target)
  if (rel.startsWith('..') || rel === '') return null
  return { absPath: target, safeName: safe }
}
