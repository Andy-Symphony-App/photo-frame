<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import type { ListedImage } from '../api'
import { fetchImages, fetchSettings } from '../api'
import type { FrameSettings } from '../lib/frameSettings'
import { defaultFrameSettings } from '../lib/frameSettings'
import { reconcileSlideshowImages } from '../lib/reconcileSlideshowImages'
import { subscribeLibraryChanges } from '../lib/libraryRefreshChannel'
import { subscribeSettingsChanges } from '../lib/settingsRefreshChannel'
import { shuffleSlideshowDeck } from '../lib/shuffleSlideshowDeck'

const images = ref<ListedImage[]>([])
const settings = ref<FrameSettings>({ ...defaultFrameSettings })
const index = ref(0)
const loadError = ref<string | null>(null)
const loading = ref(true)

/** Refetch library so uploads / filesystem drops appear without reloading the page. */
const IMAGE_POLL_MS = 30_000

let timer: ReturnType<typeof setInterval> | null = null
let pollTimer: ReturnType<typeof setInterval> | null = null
let unsubscribeLibraryChannel: (() => void) | null = null
let unsubscribeSettingsChannel: (() => void) | null = null

const current = computed(() => {
  if (images.value.length === 0) return null
  return images.value[index.value % images.value.length]!
})

const transitionVars = computed(() => ({
  '--tx-ms': `${settings.value.transitionDurationMs}ms`,
}))

const transitionName = computed(() => {
  if (settings.value.transition === 'none') return 'tx-none'
  return settings.value.transition === 'slide' ? 'tx-slide' : 'tx-fade'
})

function clearTimer() {
  if (timer) {
    clearInterval(timer)
    timer = null
  }
}

function armTimer() {
  clearTimer()
  const sec = settings.value.photoIntervalSeconds
  timer = setInterval(() => {
    if (images.value.length === 0) return
    const n = images.value.length
    const leaving = images.value[index.value % n]!.filename
    const nextIdx = (index.value + 1) % n
    if (nextIdx === 0 && n > 1) {
      images.value = shuffleSlideshowDeck(images.value, leaving)
    }
    index.value = nextIdx
  }, Math.max(1, sec) * 1000)
}

async function bootstrap() {
  loading.value = true
  loadError.value = null
  try {
    const [imgs, s] = await Promise.all([fetchImages(), fetchSettings()])
    images.value = imgs
    settings.value = s
    index.value = imgs.length > 0 ? Math.floor(Math.random() * imgs.length) : 0
  } catch (e) {
    loadError.value = e instanceof Error ? e.message : 'Could not start slideshow'
  } finally {
    loading.value = false
  }
}

async function refreshLibraryFromServer() {
  try {
    const imgs = await fetchImages()
    const prev = images.value
    const prevIdx = index.value
    const { images: next, nextIndex } = reconcileSlideshowImages(prev, prevIdx, imgs)
    images.value = next
    index.value = nextIndex
  } catch {
    /* keep showing the last good list */
  }
}

async function refreshSettingsFromServer() {
  try {
    settings.value = await fetchSettings()
  } catch {
    /* unchanged */
  }
}

function onVisibilityChange() {
  if (document.visibilityState !== 'visible') return
  void refreshLibraryFromServer()
  void refreshSettingsFromServer()
}

function clearPollTimer() {
  if (pollTimer) {
    clearInterval(pollTimer)
    pollTimer = null
  }
}

function armPollTimer() {
  clearPollTimer()
  pollTimer = setInterval(() => {
    void refreshLibraryFromServer()
    void refreshSettingsFromServer()
  }, IMAGE_POLL_MS)
}

onMounted(() => {
  void bootstrap()
  armPollTimer()
  document.addEventListener('visibilitychange', onVisibilityChange)
  unsubscribeLibraryChannel = subscribeLibraryChanges(() => {
    void refreshLibraryFromServer()
  })
  unsubscribeSettingsChannel = subscribeSettingsChanges(() => {
    void refreshSettingsFromServer()
  })
})

watch(
  () => [settings.value.photoIntervalSeconds, images.value.length] as const,
  () => {
    armTimer()
  },
  { immediate: true },
)

onUnmounted(() => {
  clearTimer()
  clearPollTimer()
  document.removeEventListener('visibilitychange', onVisibilityChange)
  unsubscribeLibraryChannel?.()
  unsubscribeLibraryChannel = null
  unsubscribeSettingsChannel?.()
  unsubscribeSettingsChannel = null
})
</script>

<template>
  <div class="slideshow-root fixed inset-0 z-50 flex items-center justify-center bg-stone-950" :style="transitionVars">
    <div v-if="loading" class="text-lg text-stone-400">Starting your slideshow…</div>
    <div v-else-if="loadError" class="max-w-md rounded-2xl bg-rose-950/40 px-6 py-4 text-center text-lg text-rose-100 ring-1 ring-rose-800/50">
      {{ loadError }}
    </div>
    <div v-else-if="!current" class="max-w-md px-6 text-center text-lg text-stone-400">
      No photos yet. Add some to your library, then come back here.
    </div>
    <div v-else class="relative h-full w-full">
      <Transition :name="transitionName" mode="out-in">
        <img
          :key="current.url"
          :src="current.url"
          :alt="current.filename"
          class="absolute inset-0 h-full w-full object-contain"
        />
      </Transition>
      <p
        class="pointer-events-none absolute bottom-3 left-1/2 z-10 -translate-x-1/2 rounded-full bg-stone-950/50 px-3 py-1 text-xs font-medium text-stone-300 backdrop-blur-sm sm:bottom-4 sm:left-auto sm:right-4 sm:translate-x-0"
        aria-live="polite"
      >
        {{ images.length }} {{ images.length === 1 ? 'photo' : 'photos' }}
      </p>
    </div>
  </div>
</template>

<style scoped>
.slideshow-root {
  --tx-ms: 600ms;
}

.tx-fade-enter-active,
.tx-fade-leave-active {
  transition: opacity var(--tx-ms) ease;
}
.tx-fade-enter-from,
.tx-fade-leave-to {
  opacity: 0;
}

.tx-slide-enter-active,
.tx-slide-leave-active {
  transition:
    transform var(--tx-ms) ease,
    opacity var(--tx-ms) ease;
}
.tx-slide-enter-from {
  opacity: 0;
  transform: translateX(2.5%);
}
.tx-slide-leave-to {
  opacity: 0;
  transform: translateX(-2.5%);
}

.tx-none-enter-active,
.tx-none-leave-active {
  transition: none;
}
</style>
