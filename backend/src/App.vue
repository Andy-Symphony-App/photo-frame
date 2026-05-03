<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { RouterLink, RouterView } from 'vue-router'

const route = useRoute()
const showChrome = computed(() => route.name !== 'slideshow')
</script>

<template>
  <div class="min-h-screen flex flex-col">
    <header v-if="showChrome" class="border-b border-slate-800 bg-slate-900/80 backdrop-blur">
      <div class="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3">
        <RouterLink to="/" class="text-lg font-semibold tracking-tight text-sky-300 hover:text-sky-200">
          Jones Family Photo Frame
        </RouterLink>
        <nav class="flex items-center gap-4 text-sm text-slate-300">
          <RouterLink to="/" class="hover:text-white" active-class="text-white font-medium">
            Library
          </RouterLink>
          <RouterLink to="/settings" class="hover:text-white" active-class="text-white font-medium">
            Settings
          </RouterLink>
          <RouterLink
            to="/slideshow"
            class="rounded-md bg-sky-600 px-3 py-1.5 font-medium text-white hover:bg-sky-500"
            active-class="!bg-sky-500"
          >
            Slideshow
          </RouterLink>
        </nav>
      </div>
    </header>
    <main :class="showChrome ? 'mx-auto w-full max-w-6xl flex-1 px-4 py-6' : 'flex-1'">
      <RouterView />
    </main>
  </div>
</template>
