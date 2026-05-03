export type TransitionStyle = 'fade' | 'slide' | 'none'

export interface FrameSettings {
  photoIntervalSeconds: number
  transitionDurationMs: number
  transition: TransitionStyle
}

export const defaultFrameSettings: FrameSettings = {
  photoIntervalSeconds: 8,
  transitionDurationMs: 600,
  transition: 'fade',
}

export function isTransitionStyle(v: unknown): v is TransitionStyle {
  return v === 'fade' || v === 'slide' || v === 'none'
}

export function normalizeFrameSettings(input: unknown): FrameSettings {
  const base = { ...defaultFrameSettings }
  if (!input || typeof input !== 'object') return base
  const o = input as Record<string, unknown>

  if (typeof o.photoIntervalSeconds === 'number' && Number.isFinite(o.photoIntervalSeconds)) {
    base.photoIntervalSeconds = Math.min(3600, Math.max(1, Math.round(o.photoIntervalSeconds)))
  }
  if (typeof o.transitionDurationMs === 'number' && Number.isFinite(o.transitionDurationMs)) {
    base.transitionDurationMs = Math.min(10000, Math.max(0, Math.round(o.transitionDurationMs)))
  }
  if (isTransitionStyle(o.transition)) {
    base.transition = o.transition
  }
  return base
}
