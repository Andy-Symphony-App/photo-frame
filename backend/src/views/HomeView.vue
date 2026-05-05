<script setup lang="ts">
import { nextTick, onMounted, onUnmounted, reactive, ref, useTemplateRef, watch } from 'vue'
import type { ListedImage } from '../api'
import { deleteImage, fetchImages, rotateImage, uploadImage } from '../api'

const images = ref<ListedImage[]>([])
const loading = ref(true)
const error = ref<string | null>(null)
const uploading = ref(false)
const uploadMessage = ref<string | null>(null)
const dropActive = ref(false)
const fileInput = useTemplateRef<HTMLInputElement>('fileInput')
const deleting = ref<string | null>(null)
const removeCandidate = ref<ListedImage | null>(null)
const removeInProgress = ref(false)
const removeDialogPanel = useTemplateRef<HTMLElement>('removeDialogPanel')

const LIBRARY_POLL_MS = 30_000
let pollTimer: ReturnType<typeof setInterval> | null = null

/** Bust browser cache for `/data/...` after an in-place rotate. */
const imageBust = reactive<Record<string, number>>({})
const rotating = ref<string | null>(null)

function photoSrc(img: ListedImage): string {
  const b = imageBust[img.filename]
  return b ? `${img.url}${img.url.includes('?') ? '&' : '?'}v=${b}` : img.url
}

watch(removeCandidate, async (img) => {
  if (!img) return
  await nextTick()
  removeDialogPanel.value?.focus()
})

function isLikelyImageFile(file: File): boolean {
  if (file.type.startsWith('image/')) return true
  return /\.(jpe?g|png|gif|webp|bmp|svg|avif|hei[cf])$/i.test(file.name)
}

async function load() {
  loading.value = true
  error.value = null
  try {
    images.value = await fetchImages()
  } catch (e) {
    error.value = e instanceof Error ? e.message : 'Could not load library'
  } finally {
    loading.value = false
  }
}

async function refreshLibrarySilently() {
  try {
    images.value = await fetchImages()
  } catch {
    /* keep last list */
  }
}

function clearPollTimer() {
  if (pollTimer) {
    clearInterval(pollTimer)
    pollTimer = null
  }
}

function onVisibilityChange() {
  if (document.visibilityState !== 'visible') return
  void refreshLibrarySilently()
}

onMounted(() => {
  void load()
  pollTimer = setInterval(() => {
    void refreshLibrarySilently()
  }, LIBRARY_POLL_MS)
  document.addEventListener('visibilitychange', onVisibilityChange)
})

onUnmounted(() => {
  clearPollTimer()
  document.removeEventListener('visibilitychange', onVisibilityChange)
})

async function uploadFiles(files: File[]) {
  const list = files.filter(isLikelyImageFile)
  if (list.length === 0) {
    uploadMessage.value = 'No image files in that selection.'
    return
  }
  uploading.value = true
  uploadMessage.value = null
  let ok = 0
  const errors: string[] = []
  for (const file of list) {
    try {
      await uploadImage(file)
      ok++
    } catch (e) {
      errors.push(e instanceof Error ? e.message : 'Upload failed')
    }
  }
  if (ok > 0) await load()
  if (ok === list.length && errors.length === 0) {
    uploadMessage.value = ok === 1 ? 'Uploaded.' : `Uploaded ${ok} photos.`
  } else if (ok > 0) {
    uploadMessage.value = `Uploaded ${ok} of ${list.length}. ${errors[0] ?? ''}`.trim()
  } else {
    uploadMessage.value = errors[0] ?? 'Upload failed'
  }
  uploading.value = false
}

async function onFileChange(ev: Event) {
  const input = ev.target as HTMLInputElement
  const picked = input.files ? Array.from(input.files) : []
  input.value = ''
  if (picked.length === 0) return
  await uploadFiles(picked)
}

function onDragEnter(e: DragEvent) {
  e.preventDefault()
  e.stopPropagation()
  if (e.dataTransfer?.types?.includes('Files')) dropActive.value = true
}

function onDragOver(e: DragEvent) {
  e.preventDefault()
  e.stopPropagation()
  if (e.dataTransfer) e.dataTransfer.dropEffect = 'copy'
}

function onDragLeave(e: DragEvent) {
  e.preventDefault()
  e.stopPropagation()
  const el = e.currentTarget as HTMLElement
  const related = e.relatedTarget as Node | null
  if (related && el.contains(related)) return
  dropActive.value = false
}

async function onDrop(e: DragEvent) {
  e.preventDefault()
  e.stopPropagation()
  dropActive.value = false
  if (uploading.value) return
  const dt = e.dataTransfer
  if (!dt?.files?.length) return
  await uploadFiles(Array.from(dt.files))
}

function openFilePicker() {
  fileInput.value?.click()
}

async function rotatePhoto(img: ListedImage, direction: 'cw' | 'ccw') {
  if (uploading.value || removeCandidate.value || rotating.value || removeInProgress.value) return
  rotating.value = img.filename
  uploadMessage.value = null
  try {
    await rotateImage(img.filename, direction)
    imageBust[img.filename] = Date.now()
    uploadMessage.value = 'Photo rotated.'
  } catch (e) {
    uploadMessage.value = e instanceof Error ? e.message : 'Could not rotate photo'
  } finally {
    rotating.value = null
  }
}

function askRemove(img: ListedImage) {
  if (uploading.value || removeInProgress.value || rotating.value) return
  removeCandidate.value = img
}

function cancelRemove() {
  if (removeInProgress.value) return
  removeCandidate.value = null
}

async function executeRemove() {
  const img = removeCandidate.value
  if (!img || removeInProgress.value) return
  removeInProgress.value = true
  deleting.value = img.filename
  uploadMessage.value = null
  try {
    await deleteImage(img.filename)
    removeCandidate.value = null
    uploadMessage.value = 'Photo removed.'
    await load()
  } catch (e) {
    removeCandidate.value = null
    uploadMessage.value = e instanceof Error ? e.message : 'Could not remove photo'
  } finally {
    removeInProgress.value = false
    deleting.value = null
  }
}
</script>

<template>
  <div class="space-y-8">
    <div
      class="w-full space-y-4 rounded-3xl border border-stone-200/90 bg-white/85 p-6 shadow-soft ring-1 ring-stone-100 sm:p-8"
    >
      <h1 class="text-xl font-bold text-stone-800 sm:text-2xl">How to use this page</h1>
      <p class="text-base leading-relaxed text-stone-600">
        Anything you add here also appears in the <strong class="font-semibold text-stone-800">Slideshow</strong> (open it
        from the menu at the top). The grid below shuffles each time you visit — that keeps things feeling fresh on the
        wall or the TV.
      </p>
      <ol class="list-none space-y-3 text-base text-stone-700">
        <li class="flex gap-3">
          <span
            class="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-teal-100 text-sm font-bold text-teal-800"
          >1</span>
          <span>
            <strong class="text-stone-900">Add photos</strong> — drag them onto the dashed box below, tap that box to
            browse, or use <strong class="text-stone-900">Choose photos</strong>. You can also copy image files into the
            <code class="rounded bg-stone-100 px-1.5 py-0.5 text-sm text-teal-900">data/</code> folder on the computer
            running this app.
          </span>
        </li>
        <li class="flex gap-3">
          <span
            class="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-teal-100 text-sm font-bold text-teal-800"
          >2</span>
          <span>
            <strong class="text-stone-900">Browse</strong> — scroll the thumbnails to see what’s in the collection.
          </span>
        </li>
        <li class="flex gap-3">
          <span
            class="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-teal-100 text-sm font-bold text-teal-800"
          >3</span>
          <span>
            <strong class="text-stone-900">Remove one</strong> — on any thumbnail, tap
            <strong class="text-stone-900">Remove</strong>. A small window will ask you to double-check before it’s gone
            for good.
          </span>
        </li>
      </ol>
    </div>

    <div class="flex flex-col items-stretch gap-2 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
      <a
        v-if="!loading && !error && images.length > 0"
        class="inline-flex w-full items-center justify-center rounded-2xl border border-stone-200 bg-white px-5 py-3 text-center text-sm font-semibold text-stone-700 shadow-soft ring-1 ring-stone-200/80 transition hover:bg-stone-50 hover:text-stone-900 sm:w-auto"
        href="/api/images/export.zip"
        download="photo-frame-library.zip"
      >
        Download all (ZIP)
      </a>
      <div class="flex flex-col items-stretch gap-2 sm:ml-auto sm:flex-row sm:items-center sm:justify-end">
        <label
          class="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl bg-white px-5 py-3 text-sm font-semibold text-teal-800 shadow-soft ring-1 ring-stone-200/80 transition hover:bg-teal-50 hover:ring-teal-200 disabled:pointer-events-none disabled:opacity-50 sm:w-auto"
        >
          <input
            ref="fileInput"
            type="file"
            accept="image/*"
            multiple
            class="hidden"
            :disabled="uploading"
            @change="onFileChange"
          />
          {{ uploading ? 'Uploading…' : 'Choose photos' }}
        </label>
        <p v-if="uploadMessage" class="text-center text-sm text-stone-500 sm:text-right">{{ uploadMessage }}</p>
      </div>
    </div>

    <div
      class="group relative flex min-h-[240px] cursor-pointer flex-col items-center justify-center gap-4 rounded-3xl border-2 border-dashed px-6 py-12 text-center transition-all duration-200"
      :class="
        dropActive
          ? 'border-teal-400 bg-teal-50/90 shadow-soft-lg ring-2 ring-teal-200/60'
          : 'border-stone-300/90 bg-white/60 shadow-soft hover:border-teal-300 hover:bg-amber-50/50'
      "
      role="button"
      tabindex="0"
      @click="openFilePicker"
      @keydown.enter.prevent="openFilePicker"
      @keydown.space.prevent="openFilePicker"
      @dragenter="onDragEnter"
      @dragover="onDragOver"
      @dragleave="onDragLeave"
      @drop="onDrop"
    >
      <div
        class="flex h-16 w-16 items-center justify-center rounded-full bg-teal-100 text-teal-700 ring-2 ring-teal-200/60 transition-transform duration-200 group-hover:scale-105"
        :class="dropActive ? 'scale-105 bg-teal-200 text-teal-800' : ''"
        aria-hidden="true"
      >
        <svg class="h-9 w-9" fill="none" stroke="currentColor" stroke-width="1.75" viewBox="0 0 24 24">
          <path
            stroke-linecap="round"
            stroke-linejoin="round"
            d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5m-13.5-9L12 3m0 0l4.5 4.5M12 3v13.5"
          />
        </svg>
      </div>
      <div class="max-w-md space-y-2">
        <p class="text-xl font-bold text-stone-800">Drop or tap here</p>
        <p class="text-base leading-relaxed text-stone-600">One photo or many — same as step 1 above.</p>
      </div>
      <p v-if="uploading" class="text-base font-semibold text-teal-700">Uploading your photos…</p>
    </div>

    <p v-if="loading" class="text-lg text-stone-500">Loading your library…</p>
    <p v-else-if="error" class="rounded-2xl bg-rose-50 px-4 py-3 text-rose-800 ring-1 ring-rose-200">{{ error }}</p>
    <template v-else>
      <p v-if="images.length === 0" class="rounded-2xl bg-white/70 px-4 py-6 text-center text-lg text-stone-600 shadow-soft ring-1 ring-stone-200/80">
        No photos yet. Drop some above, use <span class="font-semibold text-stone-800">Choose photos</span>, or add
        files to the data folder.
      </p>
      <template v-else>
        <p class="mb-4 text-center text-sm font-medium text-stone-500 sm:text-left" aria-live="polite">
          {{ images.length }} {{ images.length === 1 ? 'photo' : 'photos' }} in your library
        </p>
        <ul class="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
        <li
          v-for="img in images"
          :key="img.filename"
          class="overflow-hidden rounded-2xl border border-stone-200/90 bg-white shadow-soft ring-1 ring-stone-100"
        >
          <div class="relative aspect-square bg-stone-100">
            <img :src="photoSrc(img)" :alt="img.filename" class="h-full w-full object-cover" loading="lazy" />
            <div
              class="pointer-events-none absolute inset-0 bg-gradient-to-t from-stone-900/35 via-transparent to-transparent"
              aria-hidden="true"
            />
            <div class="absolute bottom-2.5 left-2.5 z-10 flex gap-1">
              <button
                type="button"
                class="rounded-lg border border-stone-200/90 bg-white/95 px-2 py-1 text-sm font-bold text-stone-700 shadow-soft backdrop-blur-sm transition hover:bg-stone-50 disabled:cursor-not-allowed disabled:opacity-50"
                title="Rotate 90° counter-clockwise"
                aria-label="Rotate 90 degrees counter-clockwise"
                :disabled="Boolean(uploading || removeCandidate || removeInProgress || rotating)"
                @click.stop="rotatePhoto(img, 'ccw')"
              >
                ↺
              </button>
              <button
                type="button"
                class="rounded-lg border border-stone-200/90 bg-white/95 px-2 py-1 text-sm font-bold text-stone-700 shadow-soft backdrop-blur-sm transition hover:bg-stone-50 disabled:cursor-not-allowed disabled:opacity-50"
                title="Rotate 90° clockwise"
                aria-label="Rotate 90 degrees clockwise"
                :disabled="Boolean(uploading || removeCandidate || removeInProgress || rotating)"
                @click.stop="rotatePhoto(img, 'cw')"
              >
                ↻
              </button>
            </div>
            <button
              type="button"
              class="absolute bottom-2.5 right-2.5 z-10 rounded-xl border border-rose-200/90 bg-white/95 px-3 py-1.5 text-xs font-bold text-rose-700 shadow-soft backdrop-blur-sm transition hover:bg-rose-50 hover:text-rose-800 disabled:cursor-not-allowed disabled:opacity-50"
              :disabled="Boolean(uploading || removeCandidate || removeInProgress || rotating)"
              @click.stop="askRemove(img)"
            >
              Remove
            </button>
          </div>
          <p class="truncate px-3 py-2.5 text-xs font-medium text-stone-500" :title="img.filename">{{ img.filename }}</p>
        </li>
        </ul>
      </template>
    </template>

    <Teleport to="body">
      <div
        v-if="removeCandidate"
        class="fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-6"
        role="presentation"
      >
        <button
          type="button"
          class="absolute inset-0 bg-stone-900/45 backdrop-blur-[2px] transition-opacity"
          aria-label="Close"
          @click="cancelRemove"
        />
        <div
          ref="removeDialogPanel"
          role="dialog"
          aria-modal="true"
          aria-labelledby="remove-dialog-title"
          tabindex="-1"
          class="relative z-10 w-full max-w-md rounded-3xl border border-stone-200/90 bg-white p-6 shadow-soft-lg ring-1 ring-stone-100 outline-none sm:p-8"
          @keydown.escape.prevent="cancelRemove"
        >
          <div class="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-rose-100 text-rose-600">
            <svg class="h-8 w-8" fill="none" stroke="currentColor" stroke-width="1.75" viewBox="0 0 24 24" aria-hidden="true">
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 00-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 013.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 00-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 00-7.5 0"
              />
            </svg>
          </div>
          <h2 id="remove-dialog-title" class="text-center text-xl font-bold text-stone-800 sm:text-2xl">
            Remove this photo?
          </h2>
          <p class="mt-3 text-center text-base leading-relaxed text-stone-600">
            <span class="break-all font-semibold text-stone-800">{{ removeCandidate.filename }}</span>
            will be taken out of your library and the slideshow. This can’t be undone.
          </p>
          <div class="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-center">
            <button
              type="button"
              class="rounded-2xl border border-stone-200 bg-white px-5 py-3 text-base font-semibold text-stone-700 shadow-sm transition hover:bg-stone-50 disabled:cursor-not-allowed disabled:opacity-50"
              :disabled="removeInProgress"
              @click="cancelRemove"
            >
              Keep photo
            </button>
            <button
              type="button"
              class="rounded-2xl bg-rose-600 px-5 py-3 text-base font-bold text-white shadow-soft transition hover:bg-rose-500 disabled:cursor-not-allowed disabled:opacity-60"
              :disabled="removeInProgress"
              @click="executeRemove"
            >
              {{ removeInProgress ? 'Removing…' : 'Yes, remove it' }}
            </button>
          </div>
        </div>
      </div>
    </Teleport>
  </div>
</template>
