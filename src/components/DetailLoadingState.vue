<script setup lang="ts">
import { useRouter } from 'vue-router';
import { ArrowLeft, Loader2 } from 'lucide-vue-next';

const props = withDefaults(
  defineProps<{
    title?: string;
    message?: string;
    fallbackRoute?: string;
  }>(),
  {
    title: 'Carregando detalhes...',
    message: 'Buscando informações em segundo plano.',
    fallbackRoute: '/',
  }
);

const router = useRouter();

function goBack() {
  router.back();
}
</script>

<template>
  <div class="max-w-4xl mx-auto px-4 py-12 space-y-6">
    <!-- Top back navigation button -->
    <div>
      <button
        type="button"
        @click="goBack"
        class="inline-flex items-center gap-2 px-3.5 py-2 text-sm font-semibold rounded-xl border border-slate-200 dark:border-[#1e293b] bg-white dark:bg-[#131b2e] text-slate-700 dark:text-slate-300 hover:text-emerald-600 dark:hover:text-emerald-400 hover:border-emerald-300 dark:hover:border-emerald-800 transition-all cursor-pointer shadow-xs"
      >
        <ArrowLeft class="w-4 h-4" />
        Voltar para a página anterior
      </button>
    </div>

    <!-- Main Loading Card -->
    <div class="bg-white dark:bg-[#131b2e] rounded-2xl p-8 sm:p-12 border border-slate-200 dark:border-[#1e293b] shadow-xs text-center space-y-6">
      <div class="relative flex justify-center">
        <div class="p-4 bg-emerald-50 dark:bg-emerald-950/50 rounded-2xl inline-flex text-emerald-600 dark:text-emerald-400">
          <Loader2 class="w-10 h-10 animate-spin" />
        </div>
      </div>

      <div class="space-y-2">
        <h3 class="text-xl font-bold text-slate-900 dark:text-[#f8fafc]">{{ title }}</h3>
        <p class="text-sm text-slate-500 dark:text-[#94a3b8] max-w-md mx-auto">{{ message }}</p>
      </div>

      <!-- Skeleton placeholders to hint content -->
      <div class="max-w-lg mx-auto pt-4 space-y-3">
        <div class="h-4 bg-slate-100 dark:bg-[#1e293b] rounded-lg animate-pulse w-3/4 mx-auto"></div>
        <div class="h-4 bg-slate-100 dark:bg-[#1e293b] rounded-lg animate-pulse w-1/2 mx-auto"></div>
      </div>

      <div class="pt-4">
        <button
          type="button"
          @click="goBack"
          class="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-xl bg-slate-100 dark:bg-[#1e293b] text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-[#283548] transition-colors cursor-pointer"
        >
          Cancelar e voltar
        </button>
      </div>
    </div>
  </div>
</template>
