<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { RouterLink, RouterView } from 'vue-router'

const route = useRoute()
const showChrome = computed(() => route.name !== 'slideshow')
</script>

<template>
  <div class="min-h-screen flex flex-col">
    <header
      v-if="showChrome"
      class="border-b border-stone-200/80 bg-white/75 shadow-soft backdrop-blur-md"
    >
      <div class="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-4 sm:gap-4">
        <RouterLink
          to="/"
          class="text-lg font-bold tracking-tight text-teal-800 decoration-transparent transition hover:text-teal-700"
        >
          Jones Family Photo Frame
        </RouterLink>
        <nav class="flex flex-wrap items-center gap-2 text-sm font-medium sm:gap-3">
          <RouterLink
            to="/"
            class="rounded-full px-3 py-1.5 text-stone-600 transition hover:bg-stone-100 hover:text-stone-900"
            active-class="!bg-teal-100 !text-teal-900"
          >
            Library
          </RouterLink>
          <RouterLink
            to="/settings"
            class="rounded-full px-3 py-1.5 text-stone-600 transition hover:bg-stone-100 hover:text-stone-900"
            active-class="!bg-teal-100 !text-teal-900"
          >
            Settings
          </RouterLink>
          <RouterLink
            to="/slideshow"
            class="rounded-full bg-teal-600 px-4 py-2 font-semibold text-white shadow-soft transition hover:bg-teal-500 hover:shadow-soft-lg"
            active-class="!bg-teal-500"
          >
            Slideshow
          </RouterLink>
        </nav>
      </div>
    </header>
    <main :class="showChrome ? 'mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-5' : 'flex-1'">
      <RouterView />
    </main>
  </div>
</template>
