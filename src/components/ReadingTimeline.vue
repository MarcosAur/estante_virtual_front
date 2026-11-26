<script setup lang="ts">
import { ref, computed } from 'vue';
import type { ReadingLog } from '@/types';

const props = withDefaults(
  defineProps<{
    logs?: ReadingLog[];
    totalPages?: number;
    startedAt?: string | null;
    finishedAt?: string | null;
  }>(),
  {
    logs: () => [],
    totalPages: 0,
    startedAt: null,
    finishedAt: null,
  }
);

const activeLogId = ref<string | null>(null);

function toggleLog(id: string) {
  activeLogId.value = activeLogId.value === id ? null : id;
}

function formatDate(dateStr?: string | null): string {
  if (!dateStr) return '';
  const parts = dateStr.split('-');
  if (parts.length === 3) {
    return `${parts[2]}/${parts[1]}/${parts[0]}`;
  }
  const date = new Date(dateStr);
  return isNaN(date.getTime()) ? dateStr : date.toLocaleDateString('pt-BR');
}

const sortedLogs = computed(() => {
  return [...props.logs].sort((a, b) => {
    const da = new Date(a.logged_at || a.created_at || '').getTime();
    const db = new Date(b.logged_at || b.created_at || '').getTime();
    return da - db;
  });
});

const timelineStart = computed(() => {
  if (props.startedAt) return props.startedAt;
  if (sortedLogs.value.length > 0 && sortedLogs.value[0].logged_at) {
    return sortedLogs.value[0].logged_at;
  }
  return null;
});

const timelineEnd = computed(() => {
  if (props.finishedAt) return props.finishedAt;
  return new Date().toISOString().split('T')[0];
});

function calculatePosition(log: ReadingLog, index: number, total: number): number {
  if (total <= 1) return 50;

  const startMs = timelineStart.value ? new Date(timelineStart.value).getTime() : 0;
  const endMs = timelineEnd.value ? new Date(timelineEnd.value).getTime() : 0;
  const currentMs = log.logged_at ? new Date(log.logged_at).getTime() : 0;

  if (startMs && endMs && endMs > startMs && currentMs >= startMs) {
    const ratio = (currentMs - startMs) / (endMs - startMs);
    // Clamp between 5% and 95% to keep nodes and tooltips visible inside container
    return Math.max(6, Math.min(94, Math.round(ratio * 100)));
  }

  // Fallback: distribute evenly
  return Math.round((index / (total - 1 || 1)) * 88 + 6);
}

function getProgressPercent(page: number): number {
  if (!props.totalPages || props.totalPages <= 0) return 0;
  return Math.min(100, Math.round((page / props.totalPages) * 100));
}
</script>

<template>
  <div v-if="logs && logs.length > 0" class="w-full mt-3 pt-3 border-t border-slate-200/70 dark:border-slate-700/60" data-testid="reading-timeline">
    <!-- Header info -->
    <div class="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 mb-2">
      <span class="font-semibold flex items-center gap-1.5 text-slate-700 dark:text-slate-300">
        <svg class="w-3.5 h-3.5 text-emerald-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
        Roadmap de Leitura
      </span>
      <span class="text-[11px] bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded-full font-medium">
        {{ logs.length }} {{ logs.length === 1 ? 'marco' : 'marcos' }}
      </span>
    </div>

    <!-- Timeline Track & Points -->
    <div class="relative py-6 px-3">
      <!-- Horizontal Base Line -->
      <div class="absolute left-3 right-3 top-1/2 -translate-y-1/2 h-1 bg-slate-200 dark:bg-slate-700 rounded-full"></div>

      <!-- Horizontal Active Fill -->
      <div
        class="absolute left-3 top-1/2 -translate-y-1/2 h-1 bg-emerald-500/80 rounded-full transition-all duration-300"
        :style="{
          width: sortedLogs.length > 0 ? `${calculatePosition(sortedLogs[sortedLogs.length - 1], sortedLogs.length - 1, sortedLogs.length)}%` : '0%'
        }"
      ></div>

      <!-- Nodes -->
      <div class="relative w-full h-4 flex items-center">
        <div
          v-for="(log, idx) in sortedLogs"
          :key="log.id || idx"
          class="absolute -translate-x-1/2"
          :style="{ left: `${calculatePosition(log, idx, sortedLogs.length)}%` }"
        >
          <!-- Point Button -->
          <button
            type="button"
            @click="toggleLog(log.id)"
            :aria-expanded="activeLogId === log.id"
            :title="`Ver detalhes de ${formatDate(log.logged_at)}`"
            data-testid="timeline-point"
            class="group relative flex items-center justify-center w-5 h-5 rounded-full bg-white dark:bg-slate-800 border-2 border-emerald-500 shadow-sm hover:scale-125 focus:scale-125 focus:ring-2 focus:ring-emerald-400 focus:outline-none transition-all duration-150 cursor-pointer"
          >
            <span class="w-2 h-2 rounded-full bg-emerald-600 dark:bg-emerald-400 transition-colors"></span>
          </button>

          <!-- Tooltip -->
          <div
            v-if="activeLogId === log.id"
            data-testid="timeline-tooltip"
            class="absolute bottom-7 left-1/2 -translate-x-1/2 z-40 w-48 p-2.5 bg-slate-900/95 dark:bg-slate-800 text-white rounded-xl shadow-xl border border-slate-700/80 text-xs backdrop-blur-xs animate-in fade-in zoom-in-95 duration-150"
          >
            <!-- Triangle indicator -->
            <div class="absolute top-full left-1/2 -translate-x-1/2 border-4 border-transparent border-t-slate-900/95 dark:border-t-slate-800"></div>

            <div class="flex items-center justify-between border-b border-slate-700 pb-1.5 mb-1.5">
              <span class="font-bold text-emerald-400 flex items-center gap-1">
                📅 {{ formatDate(log.logged_at) }}
              </span>
              <button
                type="button"
                @click.stop="activeLogId = null"
                class="text-slate-400 hover:text-white text-xs px-1"
                aria-label="Fechar"
              >
                ✕
              </button>
            </div>

            <div class="space-y-1 text-[11px] text-slate-200">
              <div class="flex justify-between items-center">
                <span class="text-slate-400">Comecei:</span>
                <span class="font-semibold text-white">pág. {{ log.previous_page }}</span>
              </div>
              <div class="flex justify-between items-center">
                <span class="text-slate-400">Parei em:</span>
                <span class="font-bold text-emerald-300">pág. {{ log.current_page }}</span>
              </div>
              <div class="flex justify-between items-center text-emerald-400 font-medium">
                <span>Leitura:</span>
                <span>+{{ log.pages_read }} págs</span>
              </div>
              <div v-if="totalPages > 0" class="flex justify-between items-center border-t border-slate-700/60 pt-1 text-slate-300">
                <span>Progresso:</span>
                <span class="font-bold">{{ getProgressPercent(log.current_page) }}%</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Timeline Range Dates -->
    <div class="flex justify-between items-center text-[10px] text-slate-400 dark:text-slate-500 px-1 -mt-1">
      <span>
        Início: <strong class="text-slate-600 dark:text-slate-300">{{ formatDate(timelineStart) || 'Sem data' }}</strong>
      </span>
      <span>
        {{ finishedAt ? 'Término' : 'Atual' }}:
        <strong class="text-slate-600 dark:text-slate-300">{{ formatDate(timelineEnd) }}</strong>
      </span>
    </div>
  </div>
</template>
