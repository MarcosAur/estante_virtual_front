<script setup lang="ts">
import { ref, onMounted, watch } from 'vue';
import { useRoute, useRouter, RouterLink } from 'vue-router';
import { useBooksStore } from '@/stores/books';
import { useStatsStore } from '@/stores/stats';
import { tagsApi } from '@/api/tags';
import type { Tag, Book } from '@/types';
import BookCard from '@/components/BookCard.vue';
import ShelfTabs from '@/components/ShelfTabs.vue';
import DataTable, { type Column } from '@/components/DataTable.vue';
import PaginationControls from '@/components/PaginationControls.vue';
import AuthImage from '@/components/AuthImage.vue';
import { Search, Plus, BookOpen, LayoutGrid, Table as TableIcon } from 'lucide-vue-next';

const booksStore = useBooksStore();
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

let debounceTimer: any = null;

const tableColumns: Column<Book>[] = [
  { key: 'cover', label: 'Capa', class: 'w-16' },
  { key: 'title', label: 'Título / Autor' },
  { key: 'status', label: 'Status' },
  { key: 'progress', label: 'Progresso' },
  { key: 'year', label: 'Ano', class: 'text-center' },
];

async function loadBooks(force = false) {
  await booksStore.fetchBooks(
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
    loadBooks(),
    statsStore.fetchStats(),
    tagsApi.getTags().then((tags) => (availableTags.value = tags)).catch(() => {}),
  ]);
});

watch(activeTab, (newStatus) => {
  currentPage.value = 1;
  syncQuery();
  loadBooks(true);
});

watch([selectedTag, sortOrder], () => {
  currentPage.value = 1;
  syncQuery();
  loadBooks(true);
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
    loadBooks(true);
  }, 350);
}

function handlePageChange(newPage: number) {
  currentPage.value = newPage;
  syncQuery();
  loadBooks(true);
}

function handlePerPageChange(newPerPage: number) {
  perPage.value = newPerPage;
  currentPage.value = 1;
  syncQuery();
  loadBooks(true);
}

function clearFilters() {
  activeTab.value = '';
  searchQuery.value = '';
  selectedTag.value = '';
  sortOrder.value = 'recent';
  currentPage.value = 1;
  perPage.value = 10;
  syncQuery();
  loadBooks(true);
}

function getStatusBadge(status: string) {
  switch (status) {
    case 'reading':
      return { label: 'Lendo', class: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800/40' };
    case 'read':
      return { label: 'Lido', class: 'bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300 border-blue-200 dark:border-blue-800/40' };
    case 'want_to_read':
    default:
      return { label: 'Quero ler', class: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300 border-slate-200 dark:border-slate-700' };
  }
}
</script>

<template>
  <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
    <!-- Header with title & Add button -->
    <div class="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
      <div>
        <h1 class="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-[#f8fafc] tracking-tight">Minha Estante</h1>
        <p class="text-sm text-slate-500 dark:text-[#94a3b8]">Todos os seus livros organizados em um só lugar</p>
      </div>

      <div class="flex items-center gap-2">
        <!-- View mode toggle -->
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
          to="/livros/novo"
          class="inline-flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 dark:bg-emerald-500 dark:hover:bg-emerald-600 text-white font-semibold px-4 py-2.5 rounded-xl text-sm shadow-sm transition-all"
        >
          <Plus class="w-4 h-4" />
          Adicionar Livro
        </RouterLink>
      </div>
    </div>

    <!-- Shelf Tabs -->
    <ShelfTabs
      v-model:active-tab="activeTab"
      :counts="{
        total: statsStore.stats?.total_books,
        reading: statsStore.stats?.status_counts?.reading,
        want_to_read: statsStore.stats?.status_counts?.want_to_read,
        read: statsStore.stats?.status_counts?.read,
      }"
    />

    <!-- Filters & Search Bar -->
    <div class="bg-white dark:bg-[#131b2e] p-4 rounded-xl border border-[#e2e8f0] dark:border-[#1e293b] shadow-xs flex flex-col md:flex-row items-center gap-3 transition-colors duration-200">
      <!-- Search input -->
      <div class="relative flex-1 w-full">
        <Search class="w-4 h-4 text-slate-400 absolute left-3 top-3" />
        <input
          v-model="searchQuery"
          @input="handleSearchInput"
          type="text"
          placeholder="Buscar por título, autor ou ISBN..."
          class="w-full pl-9 pr-4 py-2 border border-slate-300 dark:border-[#31394d] rounded-lg text-sm bg-white dark:bg-[#1e293b] text-slate-900 dark:text-[#f8fafc] placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
        />
      </div>

      <!-- Tag filter -->
      <div v-if="availableTags.length > 0" class="w-full md:w-48">
        <select
          v-model="selectedTag"
          class="w-full px-3 py-2 border border-slate-300 dark:border-[#31394d] rounded-lg text-sm bg-white dark:bg-[#1e293b] text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500"
        >
          <option value="">Todas as tags</option>
          <option v-for="tag in availableTags" :key="tag.id" :value="tag.id">
            #{{ tag.name }} ({{ tag.books_count || 0 }})
          </option>
        </select>
      </div>

      <!-- Sort order -->
      <div class="w-full md:w-48">
        <select
          v-model="sortOrder"
          class="w-full px-3 py-2 border border-slate-300 dark:border-[#31394d] rounded-lg text-sm bg-white dark:bg-[#1e293b] text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500"
        >
          <option value="recent">Mais recentes</option>
          <option value="title_asc">Título (A-Z)</option>
          <option value="title_desc">Título (Z-A)</option>
          <option value="author">Autor</option>
          <option value="year">Ano de publicação</option>
          <option value="pages">Nº de páginas</option>
        </select>
      </div>
    </div>

    <!-- Table View Mode -->
    <div v-if="viewMode === 'table'">
      <DataTable
        :columns="tableColumns"
        :items="booksStore.books"
        :loading="booksStore.loading"
        :meta="booksStore.meta"
        :per-page-options="[10, 20, 50, 100]"
        empty-title="Nenhum livro encontrado"
        empty-message="Não encontramos livros com os filtros aplicados."
        @update:page="handlePageChange"
        @update:per-page="handlePerPageChange"
      >
        <!-- Custom Cover cell -->
        <template #cell(cover)="{ item }">
          <div class="w-10 h-14 rounded-md overflow-hidden bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-[#1e293b] shrink-0">
            <AuthImage
              v-if="item.cover_url"
              :src="item.cover_url"
              :alt="item.title"
              class="w-full h-full object-cover"
            />
            <div v-else class="w-full h-full flex items-center justify-center bg-slate-200 dark:bg-slate-800 text-[10px] text-slate-400 font-bold">
              SEM
            </div>
          </div>
        </template>

        <!-- Custom Title cell -->
        <template #cell(title)="{ item }">
          <div>
            <RouterLink
              :to="`/livros/${item.id}`"
              class="font-bold text-slate-900 dark:text-white hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors line-clamp-1"
            >
              {{ item.title }}
            </RouterLink>
            <p class="text-xs text-slate-500 dark:text-slate-400 mt-0.5 line-clamp-1">{{ item.author }}</p>
          </div>
        </template>

        <!-- Custom Status cell -->
        <template #cell(status)="{ item }">
          <span
            class="px-2.5 py-1 text-xs font-semibold rounded-full border inline-block"
            :class="getStatusBadge(item.status).class"
          >
            {{ getStatusBadge(item.status).label }}
          </span>
        </template>

        <!-- Custom Progress cell -->
        <template #cell(progress)="{ item }">
          <div class="space-y-1 max-w-[140px]">
            <div class="flex justify-between text-xs text-slate-500">
              <span>{{ item.current_page || 0 }} / {{ item.pages || 0 }}</span>
              <span>{{ item.progress_percentage || 0 }}%</span>
            </div>
            <div class="h-1.5 w-full bg-slate-200 dark:bg-[#1e293b] rounded-full overflow-hidden">
              <div
                class="h-full bg-emerald-500 rounded-full transition-all"
                :style="{ width: `${item.progress_percentage || 0}%` }"
              ></div>
            </div>
          </div>
        </template>

        <!-- Custom Year cell -->
        <template #cell(year)="{ item }">
          <span class="text-xs text-slate-500 dark:text-slate-400">{{ item.year || '-' }}</span>
        </template>

        <!-- Row actions -->
        <template #actions="{ item }">
          <RouterLink
            :to="`/livros/${item.id}`"
            class="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-[#31394d] text-xs font-medium text-slate-700 dark:text-slate-300 hover:text-emerald-600 dark:hover:text-emerald-400 hover:bg-slate-50 dark:hover:bg-[#1e293b] transition-colors"
          >
            Ver Detalhes
          </RouterLink>
        </template>
      </DataTable>
    </div>

    <!-- Grid View Mode -->
    <div v-else class="space-y-6">
      <div v-if="booksStore.loading" class="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-5">
        <div v-for="i in 10" :key="i" class="animate-pulse bg-slate-200 dark:bg-[#1e293b] rounded-xl aspect-[2/3]"></div>
      </div>

      <div v-else-if="booksStore.books.length > 0" class="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-5">
        <BookCard v-for="book in booksStore.books" :key="book.id" :book="book" />
      </div>

      <!-- Empty State -->
      <div v-else class="bg-white dark:bg-[#131b2e] rounded-2xl p-12 border border-[#e2e8f0] dark:border-[#1e293b] text-center space-y-4 max-w-md mx-auto my-8 transition-colors duration-200">
        <div class="inline-flex items-center justify-center p-4 bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 rounded-2xl">
          <BookOpen class="w-10 h-10" />
        </div>
        <div>
          <h3 class="text-lg font-bold text-slate-900 dark:text-[#f8fafc]">Nenhum livro encontrado</h3>
          <p class="text-sm text-slate-500 dark:text-[#94a3b8] mt-1">
            <span v-if="searchQuery || selectedTag || activeTab">
              Não encontramos livros com os filtros aplicados.
            </span>
            <span v-else>
              Sua estante ainda está vazia! Comece adicionando seu primeiro livro.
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
            to="/livros/novo"
            class="inline-flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 dark:bg-emerald-500 dark:hover:bg-emerald-600 text-white font-medium px-4 py-2 rounded-lg text-sm"
          >
            <Plus class="w-4 h-4" />
            Adicionar Livro
          </RouterLink>
        </div>
      </div>

      <!-- Pagination for Grid Mode -->
      <PaginationControls
        v-if="booksStore.books.length > 0 && booksStore.meta"
        :meta="booksStore.meta"
        :loading="booksStore.loading"
        :per-page-options="[10, 20, 50, 100]"
        @update:page="handlePageChange"
        @update:per-page="handlePerPageChange"
      />
    </div>
  </div>
</template>
