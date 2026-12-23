<script setup lang="ts">
import { ref, onMounted, computed, watch } from 'vue';
import { RouterLink } from 'vue-router';
import { useWritingsStore } from '@/stores/writings';
import { useGlobalLoading } from '@/composables/useGlobalLoading';
import type { WritingEntry, WritingKind } from '@/types';
import DataTable, { type Column } from '@/components/DataTable.vue';
import PaginationControls from '@/components/PaginationControls.vue';
import VisibilityBadge from '@/components/VisibilityBadge.vue';
import {
  PenLine,
  Plus,
  Search,
  Flame,
  Calendar,
  BookOpen,
  Sparkles,
  FileText,
  Feather,
  Trash2,
  Edit2,
  Eye,
  AlertTriangle,
  Loader2,
  Tag as TagIcon,
  LayoutGrid,
  Table as TableIcon,
} from 'lucide-vue-next';

const writingsStore = useWritingsStore();
const { isGlobalLoading, withGlobalLoading } = useGlobalLoading();

const kindOptions: { value: WritingKind | 'all'; label: string; icon: any }[] = [
  { value: 'all', label: 'Todas', icon: Feather },
  { value: 'reflection', label: 'Reflexões', icon: Sparkles },
  { value: 'reading', label: 'Leituras', icon: BookOpen },
  { value: 'note', label: 'Anotações', icon: FileText },
  { value: 'free', label: 'Escrita Livre', icon: PenLine },
];

const viewMode = ref<'cards' | 'table'>('cards');
const itemToDelete = ref<WritingEntry | null>(null);
const isDeleting = ref(false);

const summary = computed(() => writingsStore.summary);
const entries = computed(() => writingsStore.entries);

const tableColumns: Column<WritingEntry>[] = [
  { key: 'kind', label: 'Tipo', class: 'w-28' },
  { key: 'title', label: 'Título / Fonte' },
  { key: 'entry_date', label: 'Data', class: 'text-center w-28' },
  { key: 'tags', label: 'Tags' },
];

let searchTimeout: any = null;
function handleSearchInput() {
  clearTimeout(searchTimeout);
  searchTimeout = setTimeout(() => {
    writingsStore.currentPage = 1;
    writingsStore.loadWritings(undefined, true);
  }, 300);
}

watch(
  () => writingsStore.filterKind,
  () => {
    writingsStore.currentPage = 1;
    writingsStore.loadWritings(undefined, true);
  }
);

onMounted(async () => {
  await Promise.all([writingsStore.loadSummary(), writingsStore.loadWritings()]);
});

function handlePageChange(newPage: number) {
  writingsStore.setPage(newPage);
}

function handlePerPageChange(newPerPage: number) {
  writingsStore.setPerPage(newPerPage);
}

function confirmDelete(entry: WritingEntry) {
  itemToDelete.value = entry;
}

async function handleDelete() {
  if (!itemToDelete.value || isDeleting.value || isGlobalLoading.value) return;
  isDeleting.value = true;
  try {
    await withGlobalLoading(async () => {
      await writingsStore.deleteWriting(itemToDelete.value!.id);
      itemToDelete.value = null;
    }, 'Excluindo escrita...');
  } catch (err) {
    console.error('Erro ao excluir escrita:', err);
  } finally {
    isDeleting.value = false;
  }
}

function getKindConfig(kind: WritingKind) {
  switch (kind) {
    case 'reflection':
      return {
        label: 'Reflexão',
        badge: 'bg-purple-100 text-purple-800 dark:bg-purple-950/60 dark:text-purple-300 border-purple-200 dark:border-purple-800/40',
        icon: Sparkles,
      };
    case 'reading':
      return {
        label: 'Leitura',
        badge: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800/40',
        icon: BookOpen,
      };
    case 'note':
      return {
        label: 'Anotação',
        badge: 'bg-blue-100 text-blue-800 dark:bg-blue-950/60 dark:text-blue-300 border-blue-200 dark:border-blue-800/40',
        icon: FileText,
      };
    case 'free':
    default:
      return {
        label: 'Escrita Livre',
        badge: 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 border-amber-200 dark:border-amber-800/40',
        icon: PenLine,
      };
  }
}

function formatDate(dateStr: string) {
  if (!dateStr) return '';
  const [year, month, day] = dateStr.split('-');
  return `${day}/${month}/${year}`;
}
</script>

<template>
  <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
    <!-- Header with Action -->
    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div>
        <h1 class="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-[#f8fafc] tracking-tight">
          Caderno de Escritas
        </h1>
        <p class="text-sm text-slate-500 dark:text-[#94a3b8] mt-1">
          Suas reflexões bíblicas, anotações de leitura e pensamentos em um só lugar
        </p>
      </div>

      <div class="flex items-center gap-2">
        <!-- View Mode Toggle -->
        <div class="inline-flex rounded-xl border border-slate-200 dark:border-[#1e293b] p-1 bg-white dark:bg-[#131b2e]">
          <button
            type="button"
            @click="viewMode = 'cards'"
            :class="viewMode === 'cards' ? 'bg-slate-100 dark:bg-[#1e293b] text-emerald-600 dark:text-emerald-400 font-bold' : 'text-slate-500'"
            class="p-1.5 rounded-lg text-xs transition-colors cursor-pointer"
            title="Visualização em Cards"
          >
            <LayoutGrid class="w-4 h-4" />
          </button>
          <button
            type="button"
            @click="viewMode = 'table'"
            :class="viewMode === 'table' ? 'bg-slate-100 dark:bg-[#1e293b] text-emerald-600 dark:text-emerald-400 font-bold' : 'text-slate-500'"
            class="p-1.5 rounded-lg text-xs transition-colors cursor-pointer"
            title="Visualização em Tabela"
          >
            <TableIcon class="w-4 h-4" />
          </button>
        </div>

        <RouterLink
          to="/escritas/nova"
          class="inline-flex items-center gap-2 px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 dark:bg-emerald-500 dark:hover:bg-emerald-600 text-white rounded-xl text-sm font-semibold shadow-sm transition-all"
        >
          <Plus class="w-4 h-4" />
          Nova Escrita
        </RouterLink>
      </div>
    </div>

    <!-- Summary Metrics Cards -->
    <div v-if="summary" class="grid grid-cols-2 lg:grid-cols-4 gap-4">
      <div class="bg-white dark:bg-[#131b2e] p-5 rounded-2xl border border-slate-200 dark:border-[#1e293b] shadow-xs flex items-center gap-4">
        <div class="w-12 h-12 rounded-xl bg-purple-50 dark:bg-purple-950/40 text-purple-600 dark:text-purple-400 flex items-center justify-center shrink-0">
          <Feather class="w-6 h-6" />
        </div>
        <div>
          <p class="text-xs font-medium text-slate-500 dark:text-[#94a3b8]">Total de Entradas</p>
          <p class="text-2xl font-bold text-slate-900 dark:text-[#f8fafc]">{{ summary.total }}</p>
        </div>
      </div>

      <div class="bg-white dark:bg-[#131b2e] p-5 rounded-2xl border border-slate-200 dark:border-[#1e293b] shadow-xs flex items-center gap-4">
        <div class="w-12 h-12 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
          <Calendar class="w-6 h-6" />
        </div>
        <div>
          <p class="text-xs font-medium text-slate-500 dark:text-[#94a3b8]">Neste Mês</p>
          <p class="text-2xl font-bold text-slate-900 dark:text-[#f8fafc]">{{ summary.entries_this_month }}</p>
        </div>
      </div>

      <div class="bg-white dark:bg-[#131b2e] p-5 rounded-2xl border border-slate-200 dark:border-[#1e293b] shadow-xs flex items-center gap-4">
        <div class="w-12 h-12 rounded-xl bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
          <Flame class="w-6 h-6" />
        </div>
        <div>
          <p class="text-xs font-medium text-slate-500 dark:text-[#94a3b8]">Sequência Atual</p>
          <p class="text-2xl font-bold text-slate-900 dark:text-[#f8fafc]">
            {{ summary.current_streak }} {{ summary.current_streak === 1 ? 'dia' : 'dias' }}
          </p>
        </div>
      </div>

      <div class="bg-white dark:bg-[#131b2e] p-5 rounded-2xl border border-slate-200 dark:border-[#1e293b] shadow-xs flex items-center gap-4">
        <div class="w-12 h-12 rounded-xl bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
          <Sparkles class="w-6 h-6" />
        </div>
        <div>
          <p class="text-xs font-medium text-slate-500 dark:text-[#94a3b8]">Maior Sequência</p>
          <p class="text-2xl font-bold text-slate-900 dark:text-[#f8fafc]">
            {{ summary.longest_streak }} {{ summary.longest_streak === 1 ? 'dia' : 'dias' }}
          </p>
        </div>
      </div>
    </div>

    <!-- Filters Bar -->
    <div class="space-y-4">
      <div class="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none">
        <button
          v-for="opt in kindOptions"
          :key="opt.value"
          type="button"
          @click="writingsStore.filterKind = opt.value"
          :class="
            writingsStore.filterKind === opt.value
              ? 'bg-emerald-600 dark:bg-emerald-500 text-white font-semibold shadow-xs'
              : 'bg-white dark:bg-[#131b2e] text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-[#1e293b] hover:bg-slate-50 dark:hover:bg-[#1e293b]'
          "
          class="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs whitespace-nowrap transition-all cursor-pointer"
        >
          <component :is="opt.icon" class="w-3.5 h-3.5" />
          <span>{{ opt.label }}</span>
          <span
            v-if="summary && opt.value !== 'all'"
            class="px-1.5 py-0.5 rounded-full text-[10px]"
            :class="
              writingsStore.filterKind === opt.value
                ? 'bg-emerald-700/60 text-white'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
            "
          >
            {{ summary.by_kind[opt.value] || 0 }}
          </span>
        </button>
      </div>

      <!-- Search Input -->
      <div class="relative">
        <Search class="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
        <input
          v-model="writingsStore.searchQuery"
          @input="handleSearchInput"
          type="text"
          placeholder="Buscar no título, texto ou livro/fonte de inspiração..."
          class="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 dark:border-[#1e293b] bg-white dark:bg-[#131b2e] text-sm text-slate-900 dark:text-[#f8fafc] placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500 transition-colors"
        />
      </div>
    </div>

    <!-- Table View Mode -->
    <div v-if="viewMode === 'table'">
      <DataTable
        :columns="tableColumns"
        :items="entries"
        :loading="writingsStore.loading"
        :meta="writingsStore.meta"
        :per-page-options="[10, 20, 50, 100]"
        empty-title="Nenhuma escrita encontrada"
        empty-message="Comece registrando o que leu ou refletiu hoje."
        @update:page="handlePageChange"
        @update:per-page="handlePerPageChange"
      >
        <template #cell(kind)="{ item }">
          <span
            class="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-full border"
            :class="getKindConfig(item.kind).badge"
          >
            <component :is="getKindConfig(item.kind).icon" class="w-3 h-3" />
            {{ getKindConfig(item.kind).label }}
          </span>
        </template>

        <template #cell(title)="{ item }">
          <div>
            <RouterLink
              :to="`/escritas/${item.id}`"
              class="font-bold text-slate-900 dark:text-white hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors line-clamp-1"
            >
              {{ item.title || 'Sem título' }}
            </RouterLink>
            <p v-if="item.source_label" class="text-xs text-slate-500 dark:text-slate-400 mt-0.5 line-clamp-1">
              Fonte: {{ item.source_label }}
            </p>
          </div>
        </template>

        <template #cell(entry_date)="{ item }">
          <span class="text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap">
            {{ formatDate(item.entry_date) }}
          </span>
        </template>

        <template #cell(tags)="{ item }">
          <div v-if="item.tags && item.tags.length > 0" class="flex flex-wrap gap-1">
            <span
              v-for="tag in item.tags"
              :key="tag.id"
              class="text-[11px] px-2 py-0.5 rounded-md bg-slate-100 dark:bg-[#1e293b] text-slate-600 dark:text-slate-300"
            >
              #{{ tag.name }}
            </span>
          </div>
          <span v-else class="text-xs text-slate-400">-</span>
        </template>

        <template #actions="{ item }">
          <div class="flex items-center justify-end gap-1.5">
            <RouterLink
              :to="`/escritas/${item.id}`"
              class="p-1.5 rounded-lg border border-slate-200 dark:border-[#31394d] text-slate-600 dark:text-slate-300 hover:text-emerald-600 dark:hover:text-emerald-400 hover:bg-slate-50 dark:hover:bg-[#1e293b]"
              title="Visualizar"
            >
              <Eye class="w-4 h-4" />
            </RouterLink>
            <RouterLink
              :to="`/escritas/${item.id}/editar`"
              class="p-1.5 rounded-lg border border-slate-200 dark:border-[#31394d] text-slate-600 dark:text-slate-300 hover:text-blue-600 hover:bg-slate-50 dark:hover:bg-[#1e293b]"
              title="Editar"
            >
              <Edit2 class="w-4 h-4" />
            </RouterLink>
            <button
              type="button"
              @click="confirmDelete(item)"
              class="p-1.5 rounded-lg border border-slate-200 dark:border-[#31394d] text-slate-600 dark:text-slate-300 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 cursor-pointer"
              title="Excluir"
            >
              <Trash2 class="w-4 h-4" />
            </button>
          </div>
        </template>
      </DataTable>
    </div>

    <!-- Cards View Mode -->
    <div v-else class="space-y-6">
      <div v-if="writingsStore.loading" class="space-y-4">
        <div v-for="i in 5" :key="i" class="animate-pulse bg-white dark:bg-[#131b2e] rounded-2xl p-6 h-36 border border-slate-200 dark:border-[#1e293b]"></div>
      </div>

      <div v-else-if="entries.length > 0" class="space-y-4">
        <article
          v-for="entry in entries"
          :key="entry.id"
          class="bg-white dark:bg-[#131b2e] rounded-2xl p-6 border border-slate-200 dark:border-[#1e293b] shadow-xs hover:border-emerald-500/40 dark:hover:border-emerald-500/40 transition-all space-y-4"
        >
          <div class="flex items-start justify-between gap-4">
            <div class="space-y-1.5 flex-1">
              <div class="flex flex-wrap items-center gap-2">
                <span
                  class="inline-flex items-center gap-1 px-2.5 py-0.5 text-xs font-semibold rounded-full border"
                  :class="getKindConfig(entry.kind).badge"
                >
                  <component :is="getKindConfig(entry.kind).icon" class="w-3 h-3" />
                  {{ getKindConfig(entry.kind).label }}
                </span>

                <span class="inline-flex items-center gap-1 text-xs text-slate-500 dark:text-[#94a3b8]">
                  <Calendar class="w-3 h-3" />
                  {{ formatDate(entry.entry_date) }}
                </span>

                <VisibilityBadge v-if="entry.is_public" :is-public="true" />
              </div>

              <RouterLink
                :to="`/escritas/${entry.id}`"
                class="block text-base font-bold text-slate-900 dark:text-[#f8fafc] hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors"
              >
                {{ entry.title || 'Sem título' }}
              </RouterLink>
            </div>

            <div class="flex items-center gap-1.5">
              <RouterLink
                :to="`/escritas/${entry.id}`"
                class="p-2 rounded-xl text-slate-500 hover:text-emerald-600 hover:bg-slate-100 dark:hover:bg-[#1e293b] transition-colors"
                title="Visualizar"
              >
                <Eye class="w-4 h-4" />
              </RouterLink>
              <RouterLink
                :to="`/escritas/${entry.id}/editar`"
                class="p-2 rounded-xl text-slate-500 hover:text-blue-600 hover:bg-slate-100 dark:hover:bg-[#1e293b] transition-colors"
                title="Editar"
              >
                <Edit2 class="w-4 h-4" />
              </RouterLink>
              <button
                type="button"
                @click="confirmDelete(entry)"
                class="p-2 rounded-xl text-slate-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors cursor-pointer"
                title="Excluir"
              >
                <Trash2 class="w-4 h-4" />
              </button>
            </div>
          </div>

          <p v-if="entry.body" class="text-xs sm:text-sm text-slate-600 dark:text-[#94a3b8] line-clamp-3 whitespace-pre-line leading-relaxed">
            {{ entry.body }}
          </p>

          <div v-if="entry.tags && entry.tags.length > 0" class="flex flex-wrap items-center gap-1.5 pt-1">
            <span
              v-for="tag in entry.tags"
              :key="tag.id"
              class="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-medium rounded-full bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700"
            >
              <TagIcon class="w-2.5 h-2.5" />
              {{ tag.name }}
            </span>
          </div>
        </article>
      </div>

      <div
        v-else
        class="bg-white dark:bg-[#131b2e] rounded-2xl p-12 border border-slate-200 dark:border-[#1e293b] text-center space-y-4"
      >
        <div class="w-12 h-12 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mx-auto">
          <PenLine class="w-6 h-6" />
        </div>
        <div>
          <h3 class="text-base font-bold text-slate-900 dark:text-[#f8fafc]">
            Nenhuma escrita encontrada
          </h3>
          <p class="text-xs text-slate-500 dark:text-[#94a3b8] max-w-sm mx-auto mt-1">
            Comece registrando o que leu ou refletiu hoje. Pode ser um versículo, um capítulo ou um pensamento solto.
          </p>
        </div>
        <RouterLink
          to="/escritas/nova"
          class="inline-flex items-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold shadow-xs transition-colors cursor-pointer"
        >
          <Plus class="w-4 h-4" />
          Escrever agora
        </RouterLink>
      </div>

      <!-- Pagination Controls for Cards Mode -->
      <PaginationControls
        v-if="entries.length > 0 && writingsStore.meta"
        :meta="writingsStore.meta"
        :loading="writingsStore.loading"
        :per-page-options="[10, 20, 50, 100]"
        @update:page="handlePageChange"
        @update:per-page="handlePerPageChange"
      />
    </div>

    <!-- Custom Delete Confirmation Modal -->
    <div
      v-if="itemToDelete"
      class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs transition-opacity"
      @click.self="itemToDelete = null"
    >
      <div
        class="w-full max-w-md bg-white dark:bg-[#131b2e] rounded-2xl shadow-xl border border-slate-200 dark:border-[#31394d] overflow-hidden p-6 space-y-4"
      >
        <div class="flex items-start gap-3">
          <div class="p-2.5 rounded-xl bg-rose-500/10 text-rose-600 dark:text-rose-400 shrink-0">
            <AlertTriangle class="w-6 h-6" />
          </div>
          <div class="space-y-1">
            <h3 class="text-base font-bold text-slate-900 dark:text-[#f8fafc] leading-snug">
              Excluir escrita?
            </h3>
            <p class="text-xs text-slate-500 dark:text-[#94a3b8] leading-relaxed">
              Tem certeza que deseja remover esta entrada? Ela deixará de constar no seu histórico de leituras e reflexões.
            </p>
          </div>
        </div>

        <div class="flex items-center justify-end gap-3 pt-3 border-t border-slate-100 dark:border-[#1e293b]">
          <button
            type="button"
            @click="itemToDelete = null"
            :disabled="isDeleting"
            class="px-4 py-2 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#1e293b] rounded-xl transition-colors cursor-pointer"
          >
            Cancelar
          </button>
          <button
            type="button"
            @click="handleDelete"
            :disabled="isDeleting"
            class="inline-flex items-center gap-1.5 px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold shadow-xs transition-colors cursor-pointer disabled:opacity-50"
          >
            <Loader2 v-if="isDeleting" class="w-3.5 h-3.5 animate-spin" />
            <Trash2 v-else class="w-3.5 h-3.5" />
            <span>{{ isDeleting ? 'Excluindo...' : 'Confirmar Exclusão' }}</span>
          </button>
        </div>
      </div>
    </div>
  </div>
</template>
