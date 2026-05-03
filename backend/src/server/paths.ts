import { isAbsolute, join, resolve } from 'node:path'

/**
 * Backend package root. Must be the current working directory when you run
 * `npm run dev:api`, `tsx`, or `npm start` (run commands from the `backend/` folder).
 */
export function getBackendRoot(): string {
  return process.cwd()
}

/** Repository root (parent of `backend/`) */
export function getProjectRoot(): string {
  return join(getBackendRoot(), '..')
}

function resolveDataPath(value: string): string {
  const trimmed = value.trim()
  if (isAbsolute(trimmed)) return trimmed
  return resolve(getBackendRoot(), trimmed)
}

export function defaultDataDir(): string {
  const dirEnv = process.env.PHOTO_FRAME_DATA_DIR?.trim()
  if (dirEnv) return resolveDataPath(dirEnv)
  const legacy = process.env.PHOTO_FRAME_DATA?.trim()
  if (legacy) return resolveDataPath(legacy)
  return join(getProjectRoot(), 'data')
}

export function defaultSettingsPath(): string {
  return join(getBackendRoot(), 'settings.json')
}
