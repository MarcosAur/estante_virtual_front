<script setup lang="ts">
import { Lock, Globe } from 'lucide-vue-next';

/**
 * Selo que indica se um post seu está público (na Comunidade) ou privado.
 */
defineProps<{
  isPublic?: boolean;
}>();
</script>

<template>
  <span
    v-if="isPublic"
    data-testid="visibility-badge"
    title="Visível para todos na Comunidade"
    class="px-2 py-0.5 text-[11px] font-semibold rounded bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/40 inline-flex items-center gap-1"
  >
    <Globe class="w-3 h-3" />
    Público
  </span>
  <span
    v-else
    data-testid="visibility-badge"
    title="Só você vê"
    class="px-2 py-0.5 text-[11px] font-semibold rounded bg-slate-100 dark:bg-[#1e293b] text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-700/60 inline-flex items-center gap-1"
  >
    <Lock class="w-3 h-3" />
    Privado
  </span>
</template>
