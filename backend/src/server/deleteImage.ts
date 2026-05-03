import { unlink } from 'node:fs/promises'
import { join, relative, resolve } from 'node:path'
import { safeDataFilename } from './listImages.js'

function decodeFilename(raw: string): string {
  try {
    return decodeURIComponent(raw)
  } catch {
    return raw
  }
}

export async function deleteImageFile(dataDir: string, filenameFromRoute: string): Promise<'deleted' | 'not_found'> {
  const decoded = decodeFilename(filenameFromRoute)
  const safe = safeDataFilename(decoded)
  if (!safe) {
    throw new Error('Invalid filename')
  }
  const root = resolve(dataDir)
  const target = resolve(join(root, safe))
  const rel = relative(root, target)
  if (rel.startsWith('..') || rel === '') {
    throw new Error('Invalid path')
  }
  try {
    await unlink(target)
    return 'deleted'
  } catch (e: unknown) {
    const err = e as { code?: string }
    if (err.code === 'ENOENT') return 'not_found'
    throw e
  }
}
