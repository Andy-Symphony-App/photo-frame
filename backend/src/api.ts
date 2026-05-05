import type { FrameSettings } from './lib/frameSettings'
import { notifyLibraryChanged } from './lib/libraryRefreshChannel'
import { notifySettingsChanged } from './lib/settingsRefreshChannel'

export interface ListedImage {
  filename: string
  url: string
}

export async function fetchImages(): Promise<ListedImage[]> {
  const res = await fetch('/api/images')
  if (!res.ok) throw new Error('Failed to load images')
  const data = (await res.json()) as { images: ListedImage[] }
  return data.images
}

export async function fetchSettings(): Promise<FrameSettings> {
  const res = await fetch('/api/settings')
  if (!res.ok) throw new Error('Failed to load settings')
  const data = (await res.json()) as { settings: FrameSettings }
  return data.settings
}

export async function saveSettings(settings: FrameSettings): Promise<FrameSettings> {
  const res = await fetch('/api/settings', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(settings),
  })
  if (!res.ok) throw new Error('Failed to save settings')
  const data = (await res.json()) as { settings: FrameSettings }
  notifySettingsChanged()
  return data.settings
}

export async function uploadImage(file: File): Promise<ListedImage> {
  const fd = new FormData()
  fd.append('file', file)
  const res = await fetch('/api/upload', { method: 'POST', body: fd })
  if (!res.ok) {
    const err = (await res.json().catch(() => ({}))) as { error?: string }
    throw new Error(err.error ?? 'Upload failed')
  }
  const data = (await res.json()) as { image: ListedImage }
  notifyLibraryChanged()
  return data.image
}

export async function rotateImage(filename: string, direction: 'cw' | 'ccw'): Promise<void> {
  const res = await fetch(`/api/images/${encodeURIComponent(filename)}/rotate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ direction }),
  })
  if (res.status === 404) {
    const err = (await res.json().catch(() => ({}))) as { error?: string }
    throw new Error(err.error ?? 'Photo not found')
  }
  if (res.status === 400 || res.status === 415) {
    const err = (await res.json().catch(() => ({}))) as { error?: string }
    throw new Error(err.error ?? 'Could not rotate photo')
  }
  if (!res.ok) {
    const err = (await res.json().catch(() => ({}))) as { error?: string }
    throw new Error(err.error ?? 'Rotate failed')
  }
  notifyLibraryChanged()
}

export async function deleteImage(filename: string): Promise<void> {
  const res = await fetch(`/api/images/${encodeURIComponent(filename)}`, { method: 'DELETE' })
  if (res.status === 404) {
    const err = (await res.json().catch(() => ({}))) as { error?: string }
    throw new Error(err.error ?? 'Photo not found')
  }
  if (res.status === 400) {
    const err = (await res.json().catch(() => ({}))) as { error?: string }
    throw new Error(err.error ?? 'Invalid request')
  }
  if (!res.ok) {
    const err = (await res.json().catch(() => ({}))) as { error?: string }
    throw new Error(err.error ?? 'Delete failed')
  }
  notifyLibraryChanged()
}
