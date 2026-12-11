<script setup lang="ts">
import { ref, onMounted, watch } from 'vue';
import { useRoute, useRouter, RouterLink } from 'vue-router';
import { useSeriesStore } from '@/stores/series';
import { useStatsStore } from '@/stores/stats';
import { tagsApi } from '@/api/tags';
import type { Tag, Series } from '@/types';
import SeriesCard from '@/components/SeriesCard.vue';
import ShelfTabs from '@/components/ShelfTabs.vue';
import DataTable, { type Column } from '@/components/DataTable.vue';
import PaginationControls from '@/components/PaginationControls.vue';
import AuthImage from '@/components/AuthImage.vue';
import { Search, Plus, Tv, LayoutGrid, Table as TableIcon } from 'lucide-vue-next';

const seriesStore = useSeriesStore();
const statsStore = useStatsStore();
const route = useRoute();
const router = useRouter();

const activeTab = ref((route.query.status as string) || '');
const searchQuery = ref((route.query.q as string) || '');
const selectedTag = ref((route.query.tag as string) || '');
const sortOrder = ref((route.query.sort as string) || 'recent');
const currentPage = ref(Number(route.query.page) || 1);
const perPage = ref(Number(route.query.per_page) || 10);
const viewMode = ref<'grid' | 'table'>('grid');
const availableTags = ref<Tag[]>([]);

const seriesTabs = [
  { key: '', label: 'Todos' },
  { key: 'watching', label: 'Assistindo' },
  { key: 'want_to_watch', label: 'Quero assistir' },
  { key: 'watched', label: 'Assistidas' },
];

let debounceTimer: any = null;

const tableColumns: Column<Series>[] = [
  { key: 'poster', label: 'Pôster', class: 'w-16' },
  { key: 'title', label: 'Título / Diretor' },
  { key: 'status', label: 'Status' },
  { key: 'seasons', label: 'Temporadas', class: 'text-center' },
  { key: 'progress', label: 'Episódios', class: 'text-center' },
];

async function loadSeries(force = false) {
  await seriesStore.fetchSeriesList(
    {
      status: activeTab.value || undefined,
      q: searchQuery.value || undefined,
      tag: selectedTag.value || undefined,
      sort: sortOrder.value || undefined,
      page: currentPage.value,
      per_page: perPage.value,
    },
    force
  );
}

onMounted(async () => {
  await Promise.all([
    loadSeries(),
    statsStore.fetchStats(),
    tagsApi.getTags().then((tags) => (availableTags.value = tags)).catch(() => {}),
  ]);
});

watch(activeTab, () => {
  currentPage.value = 1;
  syncQuery();
  loadSeries(true);
});

watch([selectedTag, sortOrder], () => {
  currentPage.value = 1;
  syncQuery();
  loadSeries(true);
});

function syncQuery() {
  router.replace({
    query: {
      ...route.query,
      status: activeTab.value || undefined,
      q: searchQuery.value || undefined,
      tag: selectedTag.value || undefined,
      sort: sortOrder.value !== 'recent' ? sortOrder.value : undefined,
      page: currentPage.value > 1 ? String(currentPage.value) : undefined,
      per_page: perPage.value !== 10 ? String(perPage.value) : undefined,
    },
  });
}

function handleSearchInput() {
  clearTimeout(debounceTimer);
  debounceTimer = setTimeout(() => {
    currentPage.value = 1;
    syncQuery();
    loadSeries(true);
  }, 350);
}

function handlePageChange(newPage: number) {
  currentPage.value = newPage;
  syncQuery();
  loadSeries(true);
}

function handlePerPageChange(newPerPage: number) {
  perPage.value = newPerPage;
  currentPage.value = 1;
  syncQuery();
  loadSeries(true);
}

function clearFilters() {
  activeTab.value = '';
  searchQuery.value = '';
  selectedTag.value = '';
  sortOrder.value = 'recent';
  currentPage.value = 1;
  perPage.value = 10;
  syncQuery();
  loadSeries(true);
}

function getStatusBadge(status: string) {
  switch (status) {
    case 'watching':
      return { label: 'Assistindo', class: 'bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300 border-amber-200 dark:border-amber-800/40' };
    case 'watched':
      return { label: 'Assistida', class: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800/40' };
    case 'want_to_watch':
    default:
      return { label: 'Quero assistir', class: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300 border-slate-200 dark:border-slate-700' };
  }
}
</script>

<template>
  <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
    <!-- Header with title & Add button -->
    <div class="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
      <div>
        <h1 class="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-[#f8fafc] tracking-tight">
          Minhas Séries
        </h1>
        <p class="text-sm text-slate-500 dark:text-[#94a3b8]">
          Acompanhe temporadas, episódios assistidos e suas avaliações
        </p>
      </div>

      <div class="flex items-center gap-2">
        <div class="inline-flex rounded-xl border border-slate-200 dark:border-[#1e293b] p-1 bg-white dark:bg-[#131b2e]">
          <button
            type="button"
            @click="viewMode = 'grid'"
            :class="viewMode === 'grid' ? 'bg-slate-100 dark:bg-[#1e293b] text-emerald-600 dark:text-emerald-400 font-bold' : 'text-slate-500'"
            class="p-1.5 rounded-lg text-xs transition-colors cursor-pointer"
            title="Visualização em Grade"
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
          to="/series/nova"
          class="inline-flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 dark:bg-emerald-500 dark:hover:bg-emerald-600 text-white font-semibold px-4 py-2.5 rounded-xl text-sm shadow-sm transition-all"
        >
          <Plus class="w-4 h-4" />
          Adicionar Série
        </RouterLink>
      </div>
    </div>

    <!-- Shelf Tabs for Series -->
    <ShelfTabs
      v-model:active-tab="activeTab"
      :tabs="seriesTabs"
      :counts="{
        total: statsStore.stats?.total_series,
        watching: statsStore.stats?.series_status_counts?.watching,
        want_to_watch: statsStore.stats?.series_status_counts?.want_to_watch,
        watched: statsStore.stats?.series_status_counts?.watched,
      }"
    />

    <!-- Filters & Search Bar -->
    <div class="bg-white dark:bg-[#131b2e] p-4 rounded-xl border border-[#e2e8f0] dark:border-[#1e293b] shadow-xs flex flex-col md:flex-row items-center gap-3 transition-colors duration-200">
      <div class="relative flex-1 w-full">
        <Search class="w-4 h-4 text-slate-400 absolute left-3 top-3" />
        <input
          v-model="searchQuery"
          @input="handleSearchInput"
          type="text"
          placeholder="Buscar por título, diretor ou gênero..."
          class="w-full pl-9 pr-4 py-2 border border-slate-300 dark:border-[#31394d] rounded-lg text-sm bg-white dark:bg-[#1e293b] text-slate-900 dark:text-[#f8fafc] placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
        />
      </div>

      <div v-if="availableTags.length > 0" class="w-full md:w-48">
        <select
          v-model="selectedTag"
          class="w-full px-3 py-2 border border-slate-300 dark:border-[#31394d] rounded-lg text-sm bg-white dark:bg-[#1e293b] text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500"
        >
          <option value="">Todas as tags</option>
          <option v-for="tag in availableTags" :key="tag.id" :value="tag.id">
            #{{ tag.name }}
          </option>
        </select>
      </div>

      <div class="w-full md:w-48">
        <select
          v-model="sortOrder"
          class="w-full px-3 py-2 border border-slate-300 dark:border-[#31394d] rounded-lg text-sm bg-white dark:bg-[#1e293b] text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500"
        >
          <option value="recent">Mais recentes</option>
          <option value="title_asc">Título (A-Z)</option>
          <option value="title_desc">Título (Z-A)</option>
          <option value="director">Diretor</option>
        </select>
      </div>
    </div>

    <!-- Table View Mode -->
    <div v-if="viewMode === 'table'">
      <DataTable
        :columns="tableColumns"
        :items="seriesStore.seriesList"
        :loading="seriesStore.loading"
        :meta="seriesStore.meta"
        :per-page-options="[10, 20, 50, 100]"
        empty-title="Nenhuma série encontrada"
        empty-message="Não encontramos séries com os filtros aplicados."
        @update:page="handlePageChange"
        @update:per-page="handlePerPageChange"
      >
        <template #cell(poster)="{ item }">
          <div class="w-10 h-14 rounded-md overflow-hidden bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-[#1e293b] shrink-0">
            <AuthImage
              v-if="item.poster_url"
              :src="item.poster_url"
              :alt="item.title"
              class="w-full h-full object-cover"
            />
            <div v-else class="w-full h-full flex items-center justify-center bg-slate-200 dark:bg-slate-800 text-[10px] text-slate-400 font-bold">
              SEM
            </div>
          </div>
        </template>

        <template #cell(title)="{ item }">
          <div>
            <RouterLink
              :to="`/series/${item.id}`"
              class="font-bold text-slate-900 dark:text-white hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors line-clamp-1"
            >
              {{ item.title }}
            </RouterLink>
            <p class="text-xs text-slate-500 dark:text-slate-400 mt-0.5 line-clamp-1">{{ item.director || 'Diretor não informado' }}</p>
          </div>
        </template>

        <template #cell(status)="{ item }">
          <span
            class="px-2.5 py-1 text-xs font-semibold rounded-full border inline-block"
            :class="getStatusBadge(item.status).class"
          >
            {{ getStatusBadge(item.status).label }}
          </span>
        </template>

        <template #cell(seasons)="{ item }">
          <span class="text-xs text-slate-600 dark:text-slate-300">{{ item.seasons_count }}</span>
        </template>

        <template #cell(progress)="{ item }">
          <span class="text-xs text-slate-500 dark:text-slate-400">
            {{ item.watched_episodes }} / {{ item.total_episodes }} eps
          </span>
        </template>

        <template #actions="{ item }">
          <RouterLink
            :to="`/series/${item.id}`"
            class="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-[#31394d] text-xs font-medium text-slate-700 dark:text-slate-300 hover:text-emerald-600 dark:hover:text-emerald-400 hover:bg-slate-50 dark:hover:bg-[#1e293b] transition-colors"
          >
            Ver Detalhes
          </RouterLink>
        </template>
      </DataTable>
    </div>

    <!-- Grid View Mode -->
    <div v-else class="space-y-6">
      <div v-if="seriesStore.loading" class="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-5">
        <div v-for="i in 10" :key="i" class="animate-pulse bg-slate-200 dark:bg-[#1e293b] rounded-xl aspect-[2/3]"></div>
      </div>

      <div v-else-if="seriesStore.seriesList.length > 0" class="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-5">
        <SeriesCard v-for="series in seriesStore.seriesList" :key="series.id" :series="series" />
      </div>

      <!-- Empty State -->
      <div v-else class="bg-white dark:bg-[#131b2e] rounded-2xl p-12 border border-[#e2e8f0] dark:border-[#1e293b] text-center space-y-4 max-w-md mx-auto my-8 transition-colors duration-200">
        <div class="inline-flex items-center justify-center p-4 bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 rounded-2xl">
          <Tv class="w-10 h-10" />
        </div>
        <div>
          <h3 class="text-lg font-bold text-slate-900 dark:text-[#f8fafc]">Nenhuma série encontrada</h3>
          <p class="text-sm text-slate-500 dark:text-[#94a3b8] mt-1">
            <span v-if="searchQuery || selectedTag || activeTab">
              Não encontramos séries com os filtros aplicados.
            </span>
            <span v-else>
              Você ainda não cadastrou séries! Comece adicionando sua primeira série.
            </span>
          </p>
        </div>
        <div class="pt-2 flex justify-center gap-3">
          <button
            v-if="searchQuery || selectedTag || activeTab"
            @click="clearFilters"
            class="px-4 py-2 border border-slate-300 dark:border-[#31394d] rounded-lg text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-[#1e293b]"
          >
            Limpar Filtros
          </button>
          <RouterLink
            to="/series/nova"
            class="inline-flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 dark:bg-emerald-500 dark:hover:bg-emerald-600 text-white font-medium px-4 py-2 rounded-lg text-sm"
          >
            <Plus class="w-4 h-4" />
            Adicionar Série
          </RouterLink>
        </div>
      </div>

      <PaginationControls
        v-if="seriesStore.seriesList.length > 0 && seriesStore.meta"
        :meta="seriesStore.meta"
        :loading="seriesStore.loading"
        :per-page-options="[10, 20, 50, 100]"
        @update:page="handlePageChange"
        @update:per-page="handlePerPageChange"
      />
    </div>
  </div>
</template>
