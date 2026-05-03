import { describe, expect, it } from 'vitest'
import { defaultFrameSettings, normalizeFrameSettings } from './frameSettings'

describe('normalizeFrameSettings', () => {
  it('returns defaults for non-objects', () => {
    expect(normalizeFrameSettings(null)).toEqual(defaultFrameSettings)
    expect(normalizeFrameSettings('x')).toEqual(defaultFrameSettings)
  })

  it('clamps photo interval', () => {
    expect(normalizeFrameSettings({ photoIntervalSeconds: 0 }).photoIntervalSeconds).toBe(1)
    expect(normalizeFrameSettings({ photoIntervalSeconds: 99999 }).photoIntervalSeconds).toBe(3600)
    expect(normalizeFrameSettings({ photoIntervalSeconds: 12 }).photoIntervalSeconds).toBe(12)
  })

  it('clamps transition duration', () => {
    expect(normalizeFrameSettings({ transitionDurationMs: -1 }).transitionDurationMs).toBe(0)
    expect(normalizeFrameSettings({ transitionDurationMs: 999999 }).transitionDurationMs).toBe(10000)
  })

  it('accepts known transitions only', () => {
    expect(normalizeFrameSettings({ transition: 'fade' }).transition).toBe('fade')
    expect(normalizeFrameSettings({ transition: 'zoom' }).transition).toBe('fade')
  })
})
