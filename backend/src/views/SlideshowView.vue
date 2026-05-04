<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import type { ListedImage } from '../api'
import { fetchImages, fetchSettings } from '../api'
import type { FrameSettings } from '../lib/frameSettings'
import { defaultFrameSettings } from '../lib/frameSettings'

const images = ref<ListedImage[]>([])
const settings = ref<FrameSettings>({ ...defaultFrameSettings })
const index = ref(0)
const loadError = ref<string | null>(null)
const loading = ref(true)

let timer: ReturnType<typeof setInterval> | null = null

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
    index.value = (index.value + 1) % images.value.length
  }, Math.max(1, sec) * 1000)
}

async function bootstrap() {
  loading.value = true
  loadError.value = null
  try {
    const [imgs, s] = await Promise.all([fetchImages(), fetchSettings()])
    images.value = imgs
    settings.value = s
    index.value = 0
  } catch (e) {
    loadError.value = e instanceof Error ? e.message : 'Could not start slideshow'
  } finally {
    loading.value = false
  }
}

onMounted(() => {
  void bootstrap()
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
