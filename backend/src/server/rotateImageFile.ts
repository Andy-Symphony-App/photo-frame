import { readFile, writeFile } from 'node:fs/promises'
import sharp from 'sharp'
import { resolveDataImagePath } from './dataImagePath.js'

const rotateBlocked = new Set(['.svg'])

function fileExtLower(absPath: string): string {
  const lower = absPath.toLowerCase()
  const dot = lower.lastIndexOf('.')
  return dot === -1 ? '' : lower.slice(dot)
}

export type RotateImageResult =
  | { status: 'ok'; safeName: string }
  | { status: 'not_found' }
  | { status: 'unsupported' }

/** Overwrites the file in place. Clockwise 90° or counter-clockwise 90°. */
export async function rotateImageFile(
  dataDir: string,
  filenameParam: string,
  clockwise: boolean,
): Promise<RotateImageResult> {
  const resolved = resolveDataImagePath(dataDir, filenameParam)
  if (!resolved) throw new Error('Invalid filename')
  if (rotateBlocked.has(fileExtLower(resolved.absPath))) {
    return { status: 'unsupported' }
  }

  let buf: Buffer
  try {
    buf = await readFile(resolved.absPath)
  } catch (e: unknown) {
    const err = e as { code?: string }
    if (err.code === 'ENOENT') return { status: 'not_found' }
    throw e
  }

  const angle = clockwise ? 90 : 270
  try {
    const rotated = await sharp(buf, { failOn: 'none' }).rotate(angle).toBuffer()
    await writeFile(resolved.absPath, rotated)
  } catch {
    return { status: 'unsupported' }
  }
  return { status: 'ok', safeName: resolved.safeName }
}
