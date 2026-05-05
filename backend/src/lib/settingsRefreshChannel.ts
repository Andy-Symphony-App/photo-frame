const CHANNEL_NAME = 'photo-frame-settings-changed'

const DEBOUNCE_MS = 50

let debounceTimer: ReturnType<typeof setTimeout> | null = null

function postSettingsChanged(): void {
  if (typeof globalThis.BroadcastChannel === 'undefined') return
  try {
    const bc = new BroadcastChannel(CHANNEL_NAME)
    bc.postMessage(null)
    bc.close()
  } catch {
    /* ignore */
  }
}

/** Tell other same-origin tabs (e.g. slideshow) to refetch settings after a save. */
export function notifySettingsChanged(): void {
  if (debounceTimer) clearTimeout(debounceTimer)
  debounceTimer = setTimeout(() => {
    debounceTimer = null
    postSettingsChanged()
  }, DEBOUNCE_MS)
}

export function subscribeSettingsChanges(onChange: () => void): () => void {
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
