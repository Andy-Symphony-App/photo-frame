import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { notifyLibraryChanged, subscribeLibraryChanges } from './libraryRefreshChannel.js'

describe('libraryRefreshChannel', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.restoreAllMocks()
    vi.useRealTimers()
  })

  it('debounces multiple notifyLibraryChanged calls into one postMessage', () => {
    const postMessage = vi.fn()
    const close = vi.fn()
    vi.stubGlobal(
      'BroadcastChannel',
      class {
        postMessage = postMessage
        close = close
      },
    )

    notifyLibraryChanged()
    notifyLibraryChanged()
    notifyLibraryChanged()
    vi.runAllTimers()

    expect(postMessage).toHaveBeenCalledTimes(1)
    expect(close).toHaveBeenCalledTimes(1)
  })

  it('subscribeLibraryChanges invokes callback and close unsubscribes', () => {
    const postMessage = vi.fn()
    const close = vi.fn()
    let storedHandler: ((ev: MessageEvent) => void) | null = null
    vi.stubGlobal(
      'BroadcastChannel',
      class {
        set onmessage(fn: ((ev: MessageEvent) => void) | null) {
          storedHandler = fn
        }
        get onmessage() {
          return storedHandler
        }
        postMessage = postMessage
        close = close
      },
    )

    const cb = vi.fn()
    const unsub = subscribeLibraryChanges(cb)
    expect(typeof storedHandler).toBe('function')
    ;(storedHandler as unknown as (ev: MessageEvent) => void)(new MessageEvent('message', { data: null }))
    expect(cb).toHaveBeenCalledTimes(1)
    unsub()
    expect(close).toHaveBeenCalled()
  })
})
