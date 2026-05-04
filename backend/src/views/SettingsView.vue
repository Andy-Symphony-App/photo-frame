<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue'
import type { FrameSettings, TransitionStyle } from '../lib/frameSettings'
import { defaultFrameSettings } from '../lib/frameSettings'
import { fetchSettings, saveSettings } from '../api'

const form = reactive<FrameSettings>({ ...defaultFrameSettings })
const loading = ref(true)
const saving = ref(false)
const message = ref<string | null>(null)
const error = ref<string | null>(null)

const transitions: { value: TransitionStyle; label: string }[] = [
  { value: 'fade', label: 'Gentle crossfade' },
  { value: 'slide', label: 'Soft slide' },
  { value: 'none', label: 'No transition (instant)' },
]

onMounted(async () => {
  loading.value = true
  error.value = null
  try {
    const s = await fetchSettings()
    form.photoIntervalSeconds = s.photoIntervalSeconds
    form.transitionDurationMs = s.transitionDurationMs
    form.transition = s.transition
  } catch (e) {
    error.value = e instanceof Error ? e.message : 'Failed to load settings'
  } finally {
    loading.value = false
  }
})

async function onSave() {
  saving.value = true
  message.value = null
  error.value = null
  try {
    const saved = await saveSettings({ ...form })
    form.photoIntervalSeconds = saved.photoIntervalSeconds
    form.transitionDurationMs = saved.transitionDurationMs
    form.transition = saved.transition
    message.value = 'Saved — you’re all set!'
  } catch (e) {
    error.value = e instanceof Error ? e.message : 'Save failed'
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <div class="mx-auto max-w-lg space-y-8">
    <div class="space-y-2">
      <h1 class="text-3xl font-bold text-stone-800">Slideshow</h1>
      <p class="text-base leading-relaxed text-stone-600">
        These options control the fullscreen slideshow — handy when you’re using a Raspberry Pi or a big screen in the
        living room.
      </p>
    </div>

    <p v-if="loading" class="text-lg text-stone-500">Loading settings…</p>
    <form
      v-else
      class="space-y-6 rounded-3xl border border-stone-200/90 bg-white/80 p-8 shadow-soft-lg ring-1 ring-stone-100"
      @submit.prevent="onSave"
    >
      <div>
        <label class="block text-sm font-bold text-stone-700">How long each photo stays (seconds)</label>
        <input
          v-model.number="form.photoIntervalSeconds"
          type="number"
          min="1"
          max="3600"
          class="mt-2 w-full rounded-2xl border border-stone-200 bg-stone-50/80 px-4 py-3 text-lg text-stone-800 shadow-inner outline-none ring-0 transition focus:border-teal-400 focus:bg-white focus:ring-4 focus:ring-teal-100"
        />
      </div>
      <div>
        <label class="block text-sm font-bold text-stone-700">Between photos, show…</label>
        <select
          v-model="form.transition"
          class="mt-2 w-full rounded-2xl border border-stone-200 bg-stone-50/80 px-4 py-3 text-lg text-stone-800 shadow-inner outline-none transition focus:border-teal-400 focus:bg-white focus:ring-4 focus:ring-teal-100"
        >
          <option v-for="t in transitions" :key="t.value" :value="t.value">{{ t.label }}</option>
        </select>
      </div>
      <div>
        <label class="block text-sm font-bold text-stone-700">Transition length (milliseconds)</label>
        <input
          v-model.number="form.transitionDurationMs"
          type="number"
          min="0"
          max="10000"
          step="50"
          class="mt-2 w-full rounded-2xl border border-stone-200 bg-stone-50/80 px-4 py-3 text-lg text-stone-800 shadow-inner outline-none transition focus:border-teal-400 focus:bg-white focus:ring-4 focus:ring-teal-100"
        />
        <p class="mt-2 text-sm text-stone-500">Not used when you pick “No transition”.</p>
      </div>
      <div class="flex flex-wrap items-center gap-4 pt-1">
        <button
          type="submit"
          class="rounded-2xl bg-teal-600 px-6 py-3 text-base font-bold text-white shadow-soft transition hover:bg-teal-500 hover:shadow-soft-lg disabled:opacity-50"
          :disabled="saving"
        >
          {{ saving ? 'Saving…' : 'Save settings' }}
        </button>
        <span v-if="message" class="text-base font-semibold text-teal-800">{{ message }}</span>
        <span v-if="error" class="text-base font-medium text-rose-700">{{ error }}</span>
      </div>
    </form>
  </div>
</template>
