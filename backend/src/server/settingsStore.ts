import { readFile, writeFile } from 'node:fs/promises'
import type { FrameSettings } from '../lib/frameSettings.js'
import { defaultFrameSettings, normalizeFrameSettings } from '../lib/frameSettings.js'

export async function readSettings(filePath: string): Promise<FrameSettings> {
  try {
    const raw = await readFile(filePath, 'utf8')
    const parsed: unknown = JSON.parse(raw)
    return normalizeFrameSettings(parsed)
  } catch (e: unknown) {
    const err = e as { code?: string }
    if (err.code === 'ENOENT') return { ...defaultFrameSettings }
    throw e
  }
}

export async function writeSettings(filePath: string, settings: FrameSettings): Promise<void> {
  const body = `${JSON.stringify(settings, null, 2)}\n`
  await writeFile(filePath, body, 'utf8')
}
