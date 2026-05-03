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
  { value: 'fade', label: 'Crossfade' },
  { value: 'slide', label: 'Slide' },
  { value: 'none', label: 'None (instant)' },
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
    message.value = 'Saved.'
  } catch (e) {
    error.value = e instanceof Error ? e.message : 'Save failed'
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <div class="mx-auto max-w-lg space-y-6">
    <div>
      <h1 class="text-2xl font-semibold text-white">Slideshow settings</h1>
      <p class="mt-1 text-sm text-slate-400">Used by the fullscreen slideshow (for example on the Raspberry Pi browser).</p>
    </div>

    <p v-if="loading" class="text-slate-400">Loading…</p>
    <form v-else class="space-y-5 rounded-xl border border-slate-800 bg-slate-900/50 p-6" @submit.prevent="onSave">
      <div>
        <label class="block text-sm font-medium text-slate-300">Photo display time (seconds)</label>
        <input
          v-model.number="form.photoIntervalSeconds"
          type="number"
          min="1"
          max="3600"
          class="mt-1 w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-slate-100"
        />
      </div>
      <div>
        <label class="block text-sm font-medium text-slate-300">Transition style</label>
        <select
          v-model="form.transition"
          class="mt-1 w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-slate-100"
        >
          <option v-for="t in transitions" :key="t.value" :value="t.value">{{ t.label }}</option>
        </select>
      </div>
      <div>
        <label class="block text-sm font-medium text-slate-300">Transition duration (ms)</label>
        <input
          v-model.number="form.transitionDurationMs"
          type="number"
          min="0"
          max="10000"
          step="50"
          class="mt-1 w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-slate-100"
        />
        <p class="mt-1 text-xs text-slate-500">Ignored when transition is “None”.</p>
      </div>
      <div class="flex items-center gap-3">
        <button
          type="submit"
          class="rounded-lg bg-sky-600 px-4 py-2 text-sm font-semibold text-white hover:bg-sky-500 disabled:opacity-50"
          :disabled="saving"
        >
          {{ saving ? 'Saving…' : 'Save' }}
        </button>
        <span v-if="message" class="text-sm text-emerald-400">{{ message }}</span>
        <span v-if="error" class="text-sm text-red-400">{{ error }}</span>
      </div>
    </form>
  </div>
</template>
