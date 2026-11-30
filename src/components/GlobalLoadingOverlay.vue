<script setup lang="ts">
import { ref, watch, nextTick, onUnmounted } from 'vue';
import { Loader2 } from 'lucide-vue-next';
import { useGlobalLoading } from '@/composables/useGlobalLoading';

const { isGlobalLoading, globalLoadingMessage } = useGlobalLoading();
const overlayRef = ref<HTMLElement | null>(null);

function blockKeyboardInteraction(event: KeyboardEvent) {
  if (!isGlobalLoading.value) return;
  event.preventDefault();
  event.stopPropagation();
}

function attachKeyboardBlocker() {
  if (typeof window !== 'undefined') {
    window.addEventListener('keydown', blockKeyboardInteraction, true);
  }
}

function detachKeyboardBlocker() {
  if (typeof window !== 'undefined') {
    window.removeEventListener('keydown', blockKeyboardInteraction, true);
  }
}

watch(
  isGlobalLoading,
  async (loading) => {
    if (loading) {
      attachKeyboardBlocker();
      await nextTick();
      overlayRef.value?.focus();
    } else {
      detachKeyboardBlocker();
    }
  },
  { immediate: true }
);

onUnmounted(() => {
  detachKeyboardBlocker();
});
</script>

<template>
  <Transition
    enter-active-class="transition duration-150 ease-out"
    enter-from-class="opacity-0"
    enter-to-class="opacity-100"
    leave-active-class="transition duration-150 ease-in"
    leave-from-class="opacity-100"
    leave-to-class="opacity-0"
  >
    <div
      v-if="isGlobalLoading"
      ref="overlayRef"
      tabindex="-1"
      role="alertdialog"
      aria-modal="true"
      aria-busy="true"
      aria-live="assertive"
      aria-label="Processando requisição"
      data-testid="global-loading-overlay"
      class="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-slate-950/65 backdrop-blur-xs select-none cursor-wait pointer-events-auto focus:outline-none"
      @click.stop.prevent
      @mousedown.stop.prevent
      @touchstart.stop
    >
      <div class="w-full max-w-sm bg-white dark:bg-[#131b2e] rounded-2xl p-6 border border-slate-200 dark:border-[#31394d] shadow-2xl text-center space-y-4">
        <div class="mx-auto w-12 h-12 rounded-2xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
          <Loader2 class="w-7 h-7 animate-spin" />
        </div>
        <div class="space-y-1">
          <p class="text-base font-bold text-slate-900 dark:text-[#f8fafc]">
            {{ globalLoadingMessage }}
          </p>
          <p class="text-xs text-slate-500 dark:text-[#94a3b8]">
            Aguarde até a conclusão do processo. Nenhuma ação pode ser feita neste momento.
          </p>
        </div>
      </div>
    </div>
  </Transition>
</template>
