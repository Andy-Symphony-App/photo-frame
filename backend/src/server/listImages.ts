import { readdir } from 'node:fs/promises'
import { join } from 'node:path'
import { isImageFilename } from './imageExtensions.js'

export interface ListedImage {
  filename: string
  url: string
}

export async function listImagesInDataDir(dataDir: string): Promise<ListedImage[]> {
  let names: string[]
  try {
    names = await readdir(dataDir)
  } catch (e: unknown) {
    const err = e as { code?: string }
    if (err.code === 'ENOENT') return []
    throw e
  }
  return names
    .filter((n) => isImageFilename(n))
    .sort((a, b) => a.localeCompare(b, undefined, { sensitivity: 'base' }))
    .map((filename) => ({
      filename,
      url: `/data/${encodeURIComponent(filename)}`,
    }))
}

export function safeDataFilename(name: string): string | null {
  const trimmed = name.trim()
  if (!trimmed || trimmed !== name) return null
  if (trimmed.includes('/') || trimmed.includes('\\')) return null
  if (trimmed === '.' || trimmed === '..') return null
  if (!isImageFilename(trimmed)) return null
  return trimmed
}

export function pathForUploadedFile(dataDir: string, safeName: string): string {
  return join(dataDir, safeName)
}
