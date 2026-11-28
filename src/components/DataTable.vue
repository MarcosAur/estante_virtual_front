<script setup lang="ts">
import { computed } from 'vue';
import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight, Inbox, Loader2 } from 'lucide-vue-next';
import type { PaginationMeta } from '@/types';

export interface Column<T = any> {
  key: string;
  label: string;
  class?: string;
  headerClass?: string;
  formatter?: (value: any, item: T) => string;
}

const props = withDefaults(
  defineProps<{
    columns: Column[];
    items: any[];
    loading?: boolean;
    meta?: PaginationMeta | null;
    perPageOptions?: number[];
    emptyTitle?: string;
    emptyMessage?: string;
    rowKey?: string;
  }>(),
  {
    loading: false,
    meta: null,
    perPageOptions: () => [10, 20, 50, 100],
    emptyTitle: 'Nenhum registro encontrado',
    emptyMessage: 'Não foram encontrados dados para a consulta realizada.',
    rowKey: 'id',
  }
);

const emit = defineEmits<{
  (e: 'update:page', page: number): void;
  (e: 'update:perPage', perPage: number): void;
}>();

const currentPage = computed(() => props.meta?.current_page || 1);
const lastPage = computed(() => props.meta?.last_page || 1);
const total = computed(() => props.meta?.total || 0);
const perPage = computed(() => props.meta?.per_page || 10);
const from = computed(() => props.meta?.from ?? (total.value > 0 ? (currentPage.value - 1) * perPage.value + 1 : 0));
const to = computed(() => props.meta?.to ?? Math.min(currentPage.value * perPage.value, total.value));

function changePage(page: number) {
  if (page < 1 || page > lastPage.value || page === currentPage.value) return;
  emit('update:page', page);
}

function handlePerPageChange(event: Event) {
  const target = event.target as HTMLSelectElement;
  const newPerPage = Number(target.value);
  emit('update:perPage', newPerPage);
}

// Generate pagination page numbers with smart ellipsis
const visiblePages = computed(() => {
  const current = currentPage.value;
  const last = lastPage.value;
  const delta = 2;
  const range: number[] = [];
  const rangeWithDots: (number | string)[] = [];
  let l: number | undefined;

  for (let i = 1; i <= last; i++) {
    if (i === 1 || i === last || (i >= current - delta && i <= current + delta)) {
      range.push(i);
    }
  }

  for (const i of range) {
    if (l !== undefined) {
      if (i - l === 2) {
        rangeWithDots.push(l + 1);
      } else if (i - l !== 1) {
        rangeWithDots.push('...');
      }
    }
    rangeWithDots.push(i);
    l = i;
  }

  return rangeWithDots;
});
</script>

<template>
  <div class="w-full bg-white dark:bg-[#131b2e] rounded-2xl border border-slate-200 dark:border-[#1e293b] shadow-xs overflow-hidden transition-colors duration-200">
    <!-- Table Wrapper -->
    <div class="overflow-x-auto">
      <table class="w-full text-left border-collapse text-sm">
        <thead>
          <tr class="bg-slate-50 dark:bg-[#1e293b]/70 border-b border-slate-200 dark:border-[#1e293b]">
            <th
              v-for="col in columns"
              :key="col.key"
              class="py-3.5 px-4 text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider whitespace-nowrap"
              :class="col.headerClass || ''"
            >
              {{ col.label }}
            </th>
            <th v-if="$slots.actions" class="py-3.5 px-4 text-xs font-semibold text-right text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              Ações
            </th>
          </tr>
        </thead>

        <tbody class="divide-y divide-slate-100 dark:divide-[#1e293b]">
          <!-- Loading skeleton rows -->
          <template v-if="loading">
            <tr v-for="i in 5" :key="`skeleton-${i}`" class="animate-pulse">
              <td v-for="col in columns" :key="`skel-col-${col.key}`" class="py-4 px-4">
                <div class="h-4 bg-slate-200 dark:bg-[#1e293b] rounded-md w-3/4"></div>
              </td>
              <td v-if="$slots.actions" class="py-4 px-4 text-right">
                <div class="h-4 bg-slate-200 dark:bg-[#1e293b] rounded-md w-16 ml-auto"></div>
              </td>
            </tr>
          </template>

          <!-- Empty State -->
          <tr v-else-if="!items || items.length === 0">
            <td :colspan="columns.length + ($slots.actions ? 1 : 0)" class="py-12 px-4 text-center">
              <slot name="empty">
                <div class="flex flex-col items-center justify-center space-y-2 text-slate-400 dark:text-slate-500">
                  <Inbox class="w-10 h-10 stroke-1" />
                  <p class="font-semibold text-slate-700 dark:text-slate-200">{{ emptyTitle }}</p>
                  <p class="text-xs text-slate-500 dark:text-slate-400 max-w-sm">{{ emptyMessage }}</p>
                </div>
              </slot>
            </td>
          </tr>

          <!-- Data Rows -->
          <template v-else>
            <tr
              v-for="(item, index) in items"
              :key="item[rowKey] || index"
              class="hover:bg-slate-50/70 dark:hover:bg-[#1e293b]/40 transition-colors"
            >
              <td
                v-for="col in columns"
                :key="col.key"
                class="py-3.5 px-4 text-slate-700 dark:text-slate-200 align-middle"
                :class="col.class || ''"
              >
                <slot :name="`cell(${col.key})`" :item="item" :value="item[col.key]">
                  {{ col.formatter ? col.formatter(item[col.key], item) : item[col.key] }}
                </slot>
              </td>

              <!-- Row Actions Slot -->
              <td v-if="$slots.actions" class="py-3.5 px-4 text-right align-middle whitespace-nowrap">
                <slot name="actions" :item="item"></slot>
              </td>
            </tr>
          </template>
        </tbody>
      </table>
    </div>

    <!-- Pagination Footer -->
    <div
      v-if="meta || total > 0"
      class="px-4 py-3.5 border-t border-slate-200 dark:border-[#1e293b] bg-slate-50/50 dark:bg-[#131b2e] flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-600 dark:text-slate-400"
    >
      <!-- Left: Counter & Per Page Select -->
      <div class="flex flex-wrap items-center gap-3">
        <div class="flex items-center gap-2">
          <span>Itens por página:</span>
          <select
            :value="perPage"
            @change="handlePerPageChange"
            class="px-2.5 py-1.5 border border-slate-300 dark:border-[#31394d] rounded-lg text-xs bg-white dark:bg-[#1e293b] text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500 cursor-pointer font-medium"
          >
            <option v-for="opt in perPageOptions" :key="opt" :value="opt">
              {{ opt }}
            </option>
          </select>
        </div>

        <span class="text-slate-300 dark:text-slate-700">|</span>

        <div>
          Mostrando <strong class="text-slate-900 dark:text-white font-semibold">{{ from }}</strong> a
          <strong class="text-slate-900 dark:text-white font-semibold">{{ to }}</strong> de
          <strong class="text-slate-900 dark:text-white font-semibold">{{ total }}</strong> registros
        </div>
      </div>

      <!-- Right: Navigation Buttons -->
      <div class="flex items-center gap-1">
        <!-- First Page -->
        <button
          type="button"
          @click="changePage(1)"
          :disabled="currentPage <= 1 || loading"
          class="p-1.5 rounded-lg border border-slate-200 dark:border-[#31394d] hover:bg-slate-100 dark:hover:bg-[#1e293b] text-slate-600 dark:text-slate-300 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
          title="Primeira Página"
        >
          <ChevronsLeft class="w-4 h-4" />
        </button>

        <!-- Previous Page -->
        <button
          type="button"
          @click="changePage(currentPage - 1)"
          :disabled="currentPage <= 1 || loading"
          class="p-1.5 rounded-lg border border-slate-200 dark:border-[#31394d] hover:bg-slate-100 dark:hover:bg-[#1e293b] text-slate-600 dark:text-slate-300 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
          title="Página Anterior"
        >
          <ChevronLeft class="w-4 h-4" />
        </button>

        <!-- Numbered Page Pills -->
        <div class="flex items-center gap-1 mx-1">
          <template v-for="(page, idx) in visiblePages" :key="`p-${idx}`">
            <span v-if="page === '...'" class="px-2 text-slate-400">...</span>
            <button
              v-else
              type="button"
              @click="changePage(page as number)"
              :disabled="loading"
              class="min-w-8 h-8 px-2 rounded-lg text-xs font-semibold transition-all cursor-pointer flex items-center justify-center"
              :class="
                currentPage === page
                  ? 'bg-emerald-600 dark:bg-emerald-500 text-white shadow-xs'
                  : 'border border-slate-200 dark:border-[#31394d] text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#1e293b]'
              "
            >
              {{ page }}
            </button>
          </template>
        </div>

        <!-- Next Page -->
        <button
          type="button"
          @click="changePage(currentPage + 1)"
          :disabled="currentPage >= lastPage || loading"
          class="p-1.5 rounded-lg border border-slate-200 dark:border-[#31394d] hover:bg-slate-100 dark:hover:bg-[#1e293b] text-slate-600 dark:text-slate-300 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
          title="Próxima Página"
        >
          <ChevronRight class="w-4 h-4" />
        </button>

        <!-- Last Page -->
        <button
          type="button"
          @click="changePage(lastPage)"
          :disabled="currentPage >= lastPage || loading"
          class="p-1.5 rounded-lg border border-slate-200 dark:border-[#31394d] hover:bg-slate-100 dark:hover:bg-[#1e293b] text-slate-600 dark:text-slate-300 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
          title="Última Página"
        >
          <ChevronsRight class="w-4 h-4" />
        </button>
      </div>
    </div>
  </div>
</template>
