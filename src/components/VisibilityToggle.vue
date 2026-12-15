<script setup lang="ts">
import { Lock, Globe } from 'lucide-vue-next';

/**
 * Seletor de visibilidade de um post (escrita ou resenha).
 * false = Privado (só o dono vê) | true = Público (aparece na Comunidade).
 */
const isPublic = defineModel<boolean>({ default: false });

defineProps<{
  disabled?: boolean;
}>();
</script>

<template>
  <fieldset class="space-y-1.5" :disabled="disabled">
    <legend class="text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">Quem pode ver</legend>
    <div class="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Visibilidade do post">
      <button
        type="button"
        role="radio"
        :aria-checked="!isPublic"
        data-testid="visibility-private"
        @click="isPublic = false"
        :class="[
          'flex items-start gap-2 p-2.5 rounded-lg border text-left transition-colors cursor-pointer disabled:cursor-not-allowed',
          !isPublic
            ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/30 ring-1 ring-emerald-500/40'
            : 'border-slate-200 dark:border-[#31394d] hover:bg-slate-50 dark:hover:bg-[#131b2e]',
        ]"
      >
        <Lock class="w-4 h-4 mt-0.5 shrink-0 text-slate-600 dark:text-slate-300" />
        <span>
          <span class="block text-xs font-bold text-slate-900 dark:text-white">Privado</span>
          <span class="block text-[11px] text-slate-500 dark:text-slate-400">Só você vê</span>
        </span>
      </button>

      <button
        type="button"
        role="radio"
        :aria-checked="isPublic"
        data-testid="visibility-public"
        @click="isPublic = true"
        :class="[
          'flex items-start gap-2 p-2.5 rounded-lg border text-left transition-colors cursor-pointer disabled:cursor-not-allowed',
          isPublic
            ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/30 ring-1 ring-emerald-500/40'
            : 'border-slate-200 dark:border-[#31394d] hover:bg-slate-50 dark:hover:bg-[#131b2e]',
        ]"
      >
        <Globe class="w-4 h-4 mt-0.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
        <span>
          <span class="block text-xs font-bold text-slate-900 dark:text-white">Público</span>
          <span class="block text-[11px] text-slate-500 dark:text-slate-400">Aparece na Comunidade</span>
        </span>
      </button>
    </div>
  </fieldset>
</template>
