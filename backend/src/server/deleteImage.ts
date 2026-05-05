import { unlink } from 'node:fs/promises'
import { resolveDataImagePath } from './dataImagePath.js'

export async function deleteImageFile(dataDir: string, filenameFromRoute: string): Promise<'deleted' | 'not_found'> {
  const resolved = resolveDataImagePath(dataDir, filenameFromRoute)
  if (!resolved) {
    throw new Error('Invalid filename')
  }
  try {
    await unlink(resolved.absPath)
    return 'deleted'
  } catch (e: unknown) {
    const err = e as { code?: string }
    if (err.code === 'ENOENT') return 'not_found'
    throw e
  }
}
