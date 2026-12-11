<script setup lang="ts">
import { ref, computed } from 'vue';
import type { EpisodeLog } from '@/types';

const props = withDefaults(
  defineProps<{
    logs?: EpisodeLog[];
    totalEpisodes?: number;
    startedAt?: string | null;
    finishedAt?: string | null;
  }>(),
  {
    logs: () => [],
    totalEpisodes: 0,
    startedAt: null,
    finishedAt: null,
  }
);

const activeLogId = ref<string | null>(null);

function toggleLog(id: string) {
  activeLogId.value = activeLogId.value === id ? null : id;
}

function showLog(id: string) {
  activeLogId.value = id;
}

function hideLog() {
  activeLogId.value = null;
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
    if (da !== db) return da - db;
    return a.current_episode - b.current_episode;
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

function calculatePosition(log: EpisodeLog, index: number, total: number): number {
  if (props.totalEpisodes && props.totalEpisodes > 0) {
    const ratio = Math.max(0, Math.min(1, log.current_episode / props.totalEpisodes));
    return Math.round(ratio * 100);
  }

  if (total <= 1) return 50;
  return Math.round((index / (total - 1 || 1)) * 100);
}

const activeProgressWidth = computed(() => {
  if (sortedLogs.value.length === 0) return '0%';
  const latestLog = sortedLogs.value[sortedLogs.value.length - 1];
  const pos = calculatePosition(latestLog, sortedLogs.value.length - 1, sortedLogs.value.length);
  return `${pos}%`;
});

function getProgressPercent(episode: number): number {
  if (!props.totalEpisodes || props.totalEpisodes <= 0) return 0;
  return Math.min(100, Math.round((episode / props.totalEpisodes) * 100));
}
</script>

<template>
  <div v-if="logs && logs.length > 0" class="w-full mt-3 pt-3 border-t border-slate-200/70 dark:border-slate-700/60" data-testid="episode-timeline">
    <!-- Header info -->
    <div class="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 mb-2">
      <span class="font-semibold flex items-center gap-1.5 text-slate-700 dark:text-slate-300">
        <svg class="w-3.5 h-3.5 text-emerald-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
        Roadmap de Episódios
      </span>
      <span class="text-[11px] bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded-full font-medium">
        {{ logs.length }} {{ logs.length === 1 ? 'marco' : 'marcos' }}
      </span>
    </div>

    <!-- Timeline Track & Points -->
    <div class="relative py-6 px-3">
      <div class="relative w-full h-4 flex items-center">
        <!-- Horizontal Base Line -->
        <div class="absolute inset-x-0 top-1/2 -translate-y-1/2 h-1 bg-slate-200 dark:bg-slate-700 rounded-full"></div>

        <!-- Horizontal Active Fill -->
        <div
          class="absolute left-0 top-1/2 -translate-y-1/2 h-1 bg-emerald-500/80 rounded-full transition-all duration-300"
          :style="{ width: activeProgressWidth }"
        ></div>

        <!-- Nodes -->
        <div
          v-for="(log, idx) in sortedLogs"
          :key="log.id || idx"
          data-testid="timeline-node"
          class="absolute -translate-x-1/2"
          :style="{ left: `${calculatePosition(log, idx, sortedLogs.length)}%` }"
          @mouseleave="hideLog"
        >
          <!-- Point Button -->
          <button
            type="button"
            @click="toggleLog(log.id)"
            @mouseenter="showLog(log.id)"
            @mouseleave="hideLog"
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
            class="absolute bottom-7 left-1/2 -translate-x-1/2 z-40 w-48 p-2.5 bg-slate-900/95 dark:bg-slate-800 text-white rounded-xl shadow-xl border border-slate-700/80 text-xs backdrop-blur-xs animate-in fade-in zoom-in-95 duration-150 pointer-events-auto"
          >
            <!-- Triangle indicator -->
            <div class="absolute top-full left-1/2 -translate-x-1/2 border-4 border-transparent border-t-slate-900/95 dark:border-t-slate-800"></div>

            <div class="flex items-center justify-between border-b border-slate-700 pb-1.5 mb-1.5">
              <span class="font-bold text-emerald-400 flex items-center gap-1">
                📅 {{ formatDate(log.logged_at) }}
              </span>
              <button
                type="button"
                @click.stop="hideLog"
                class="text-slate-400 hover:text-white text-xs px-1"
                aria-label="Fechar"
              >
                ✕
              </button>
            </div>

            <div class="space-y-1 text-[11px] text-slate-200">
              <div class="flex justify-between items-center">
                <span class="text-slate-400">Comecei:</span>
                <span class="font-semibold text-white">ep. {{ log.previous_episode }}</span>
              </div>
              <div class="flex justify-between items-center">
                <span class="text-slate-400">Parei em:</span>
                <span class="font-bold text-emerald-300">ep. {{ log.current_episode }}</span>
              </div>
              <div class="flex justify-between items-center text-emerald-400 font-medium">
                <span>Assistido:</span>
                <span>+{{ log.episodes_watched }} eps</span>
              </div>
              <div v-if="totalEpisodes > 0" class="flex justify-between items-center border-t border-slate-700/60 pt-1 text-slate-300">
                <span>Progresso:</span>
                <span class="font-bold">{{ getProgressPercent(log.current_episode) }}%</span>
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
