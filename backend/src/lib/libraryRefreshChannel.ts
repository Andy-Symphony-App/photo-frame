const CHANNEL_NAME = 'photo-frame-library-changed'

const DEBOUNCE_MS = 50

let debounceTimer: ReturnType<typeof setTimeout> | null = null

function postLibraryChanged(): void {
  if (typeof globalThis.BroadcastChannel === 'undefined') return
  try {
    const bc = new BroadcastChannel(CHANNEL_NAME)
    bc.postMessage(null)
    bc.close()
  } catch {
    /* ignore */
  }
}

/** Tell other same-origin tabs (e.g. fullscreen slideshow) to refetch the library. Coalesces bursts (multi-file upload). */
export function notifyLibraryChanged(): void {
  if (debounceTimer) clearTimeout(debounceTimer)
  debounceTimer = setTimeout(() => {
    debounceTimer = null
    postLibraryChanged()
  }, DEBOUNCE_MS)
}

export function subscribeLibraryChanges(onChange: () => void): () => void {
  if (typeof globalThis.BroadcastChannel === 'undefined') {
    return () => {}
  }
  try {
    const bc = new BroadcastChannel(CHANNEL_NAME)
    bc.onmessage = () => {
      onChange()
    }
    return () => {
      bc.close()
    }
  } catch {
    return () => {}
  }
}
