<script setup lang="ts">
import { onMounted, ref, useTemplateRef } from 'vue'
import type { ListedImage } from '../api'
import { deleteImage, fetchImages, uploadImage } from '../api'

const images = ref<ListedImage[]>([])
const loading = ref(true)
const error = ref<string | null>(null)
const uploading = ref(false)
const uploadMessage = ref<string | null>(null)
const dropActive = ref(false)
const fileInput = useTemplateRef<HTMLInputElement>('fileInput')
const deleting = ref<string | null>(null)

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

onMounted(load)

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

async function confirmDelete(img: ListedImage) {
  const ok = window.confirm(`Delete “${img.filename}” from the library? This cannot be undone.`)
  if (!ok) return
  deleting.value = img.filename
  uploadMessage.value = null
  try {
    await deleteImage(img.filename)
    uploadMessage.value = 'Photo deleted.'
    await load()
  } catch (e) {
    uploadMessage.value = e instanceof Error ? e.message : 'Delete failed'
  } finally {
    deleting.value = null
  }
}
</script>

<template>
  <div class="space-y-6">
    <div class="flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 class="text-2xl font-semibold text-white">Photo library</h1>
        <p class="mt-1 text-sm text-slate-400">
          Every image in <code class="text-sky-300/90">data/</code> appears here and in the slideshow (random order each time you load). Add files on disk, drop them below, or use the button. You can remove photos with Delete on each card.
        </p>
      </div>
      <div class="flex flex-col items-end gap-2">
        <label
          class="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-slate-800 px-4 py-2 text-sm font-medium text-slate-100 ring-1 ring-slate-700 hover:bg-slate-700 disabled:pointer-events-none disabled:opacity-50"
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
          {{ uploading ? 'Uploading…' : 'Choose files' }}
        </label>
        <p v-if="uploadMessage" class="max-w-xs text-right text-xs text-slate-400">{{ uploadMessage }}</p>
      </div>
    </div>

    <div
      class="group relative flex min-h-[220px] cursor-pointer flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed px-6 py-10 text-center transition-colors"
      :class="
        dropActive
          ? 'border-sky-400 bg-sky-950/40 ring-2 ring-sky-500/40'
          : 'border-slate-600 bg-slate-900/40 hover:border-slate-500 hover:bg-slate-900/70'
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
        class="flex h-14 w-14 items-center justify-center rounded-full bg-slate-800 text-slate-300 ring-1 ring-slate-700 transition-colors group-hover:bg-slate-800/90 group-hover:text-sky-200"
        :class="dropActive ? 'bg-sky-900/80 text-sky-200 ring-sky-600' : ''"
        aria-hidden="true"
      >
        <svg class="h-8 w-8" fill="none" stroke="currentColor" stroke-width="1.5" viewBox="0 0 24 24">
          <path
            stroke-linecap="round"
            stroke-linejoin="round"
            d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5m-13.5-9L12 3m0 0l4.5 4.5M12 3v13.5"
          />
        </svg>
      </div>
      <div class="space-y-1">
        <p class="text-lg font-medium text-slate-100">Drop photos here</p>
        <p class="max-w-md text-sm text-slate-400">
          Drag one or many images from your computer, or click this area to browse. Works with the same formats as the
          <code class="text-sky-300/80">data/</code> folder.
        </p>
      </div>
      <p v-if="uploading" class="text-sm font-medium text-sky-300">Uploading…</p>
    </div>

    <p v-if="loading" class="text-slate-400">Loading…</p>
    <p v-else-if="error" class="text-red-400">{{ error }}</p>
    <template v-else>
      <p v-if="images.length === 0" class="text-slate-400">
        No images in the library yet. Drop files above, use Choose files, or copy images into the data folder.
      </p>
      <ul
        v-else
        class="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5"
      >
        <li
          v-for="img in images"
          :key="img.filename"
          class="overflow-hidden rounded-lg border border-slate-800 bg-slate-900 shadow-sm"
        >
          <div class="relative aspect-square bg-slate-950">
            <img :src="img.url" :alt="img.filename" class="h-full w-full object-cover" loading="lazy" />
            <div
              class="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent"
              aria-hidden="true"
            />
            <button
              type="button"
              class="absolute bottom-2 right-2 z-10 rounded-md bg-black/55 px-2.5 py-1 text-xs font-semibold text-red-200 shadow-lg ring-1 ring-white/15 backdrop-blur hover:bg-red-600/90 hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
              :disabled="deleting === img.filename || Boolean(uploading)"
              @click.stop="confirmDelete(img)"
            >
              {{ deleting === img.filename ? 'Deleting…' : 'Delete' }}
            </button>
          </div>
          <p class="truncate px-2 py-1.5 text-xs text-slate-400" :title="img.filename">{{ img.filename }}</p>
        </li>
      </ul>
    </template>
  </div>
</template>
