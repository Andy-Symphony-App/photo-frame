import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { notifySettingsChanged, subscribeSettingsChanges } from './settingsRefreshChannel.js'

describe('settingsRefreshChannel', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.restoreAllMocks()
    vi.useRealTimers()
  })

  it('debounces multiple notifySettingsChanged calls into one postMessage', () => {
    const postMessage = vi.fn()
    const close = vi.fn()
    vi.stubGlobal(
      'BroadcastChannel',
      class {
        postMessage = postMessage
        close = close
      },
    )

    notifySettingsChanged()
    notifySettingsChanged()
    vi.runAllTimers()

    expect(postMessage).toHaveBeenCalledTimes(1)
    expect(close).toHaveBeenCalledTimes(1)
  })

  it('subscribeSettingsChanges invokes callback', () => {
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
        close = close
      },
    )

    const cb = vi.fn()
    const unsub = subscribeSettingsChanges(cb)
    expect(typeof storedHandler).toBe('function')
    ;(storedHandler as unknown as (ev: MessageEvent) => void)(new MessageEvent('message', { data: null }))
    expect(cb).toHaveBeenCalledTimes(1)
    unsub()
    expect(close).toHaveBeenCalled()
  })
})
