import { mkdir, mkdtemp } from 'node:fs/promises'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { describe, expect, it } from 'vitest'
import { resolveDataImagePath } from './dataImagePath.js'

describe('resolveDataImagePath', () => {
  it('returns null for invalid names', async () => {
    const base = await mkdtemp(join(tmpdir(), 'photo-frame-path-'))
    const dataDir = join(base, 'data')
    await mkdir(dataDir, { recursive: true })
    expect(resolveDataImagePath(dataDir, '../evil.jpg')).toBeNull()
    expect(resolveDataImagePath(dataDir, 'not-an-image.txt')).toBeNull()
  })
})
