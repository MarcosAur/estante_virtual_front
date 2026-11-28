import { defineStore } from 'pinia';
import { ref } from 'vue';
import { writingsApi, type WritingFilterParams, type WritingPayload } from '@/api/writings';
import type { WritingEntry, WritingSummary, WritingKind, PaginationMeta } from '@/types';

export const useWritingsStore = defineStore('writings', () => {
  const entries = ref<WritingEntry[]>([]);
  const summary = ref<WritingSummary | null>(null);
  const currentEntry = ref<WritingEntry | null>(null);
  const loading = ref(false);
  const error = ref<string | null>(null);
  const meta = ref<PaginationMeta | null>(null);
  const isLoaded = ref(false);
  const lastQueryKey = ref('');

  const filterKind = ref<WritingKind | 'all'>('all');
  const searchQuery = ref('');
  const selectedTag = ref<string | null>(null);
  const currentPage = ref(1);
  const perPage = ref(10);

  // In-memory cache
  const writingCache = ref<Map<string, WritingEntry>>(new Map());

  async function loadWritings(params?: WritingFilterParams, force = false) {
    const mergedParams: WritingFilterParams = {
      kind: filterKind.value !== 'all' ? (filterKind.value as WritingKind) : undefined,
      q: searchQuery.value.trim() || undefined,
      tag: selectedTag.value || undefined,
      page: currentPage.value,
      per_page: perPage.value,
      ...params,
    };

    const queryKey = JSON.stringify(mergedParams);
    if (!force && isLoaded.value && lastQueryKey.value === queryKey && entries.value.length > 0) {
      return { data: entries.value, meta: meta.value };
    }

    loading.value = true;
    error.value = null;
    try {
      const res = await writingsApi.getWritings(mergedParams);
      entries.value = res.data;
      meta.value = res.meta || null;
      lastQueryKey.value = queryKey;
      isLoaded.value = true;

      res.data.forEach((e) => {
        writingCache.value.set(e.id, { ...(writingCache.value.get(e.id) || {}), ...e });
      });

      return res;
    } catch (err: any) {
      error.value = err.response?.data?.message || 'Erro ao carregar escritas.';
    } finally {
      loading.value = false;
    }
  }

  async function loadSummary() {
    try {
      summary.value = await writingsApi.getSummary();
    } catch (err: any) {
      console.error('Erro ao carregar resumo de escritas:', err);
    }
  }

  async function fetchWriting(id: string, options: { background?: boolean } = { background: true }) {
    const cached = writingCache.value.get(id) || entries.value.find((e) => e.id === id);

    if (cached) {
      currentEntry.value = cached;

      if (options.background) {
        writingsApi.getWriting(id).then((fresh) => {
          writingCache.value.set(id, fresh);
          if (currentEntry.value?.id === id) {
            currentEntry.value = fresh;
          }
        }).catch(() => {});
      }
      return cached;
    }

    loading.value = true;
    error.value = null;
    try {
      currentEntry.value = await writingsApi.getWriting(id);
      writingCache.value.set(id, currentEntry.value);
      return currentEntry.value;
    } catch (err: any) {
      error.value = err.response?.data?.message || 'Escrita não encontrada.';
      throw err;
    } finally {
      loading.value = false;
    }
  }

  async function createWriting(payload: WritingPayload) {
    const created = await writingsApi.createWriting(payload);
    entries.value.unshift(created);
    writingCache.value.set(created.id, created);
    isLoaded.value = false;
    await loadSummary();
    return created;
  }

  async function updateWriting(id: string, payload: Partial<WritingPayload>) {
    const updated = await writingsApi.updateWriting(id, payload);
    const idx = entries.value.findIndex((e) => e.id === id);
    if (idx !== -1) {
      entries.value[idx] = updated;
    }
    if (currentEntry.value?.id === id) {
      currentEntry.value = updated;
    }
    writingCache.value.set(id, updated);
    await loadSummary();
    return updated;
  }

  async function deleteWriting(id: string) {
    await writingsApi.deleteWriting(id);
    entries.value = entries.value.filter((e) => e.id !== id);
    writingCache.value.delete(id);
    if (currentEntry.value?.id === id) {
      currentEntry.value = null;
    }
    isLoaded.value = false;
    await loadSummary();
  }

  function setPage(page: number) {
    currentPage.value = page;
    return loadWritings({ page });
  }

  function setPerPage(amount: number) {
    perPage.value = amount;
    currentPage.value = 1;
    return loadWritings({ page: 1, per_page: amount });
  }

  function reset() {
    entries.value = [];
    summary.value = null;
    currentEntry.value = null;
    loading.value = false;
    error.value = null;
    filterKind.value = 'all';
    searchQuery.value = '';
    selectedTag.value = null;
    currentPage.value = 1;
    perPage.value = 10;
    meta.value = null;
    isLoaded.value = false;
    lastQueryKey.value = '';
    writingCache.value.clear();
  }

  return {
    entries,
    summary,
    currentEntry,
    loading,
    error,
    meta,
    isLoaded,
    filterKind,
    searchQuery,
    selectedTag,
    currentPage,
    perPage,
    loadWritings,
    loadSummary,
    fetchWriting,
    createWriting,
    updateWriting,
    deleteWriting,
    setPage,
    setPerPage,
    reset,
  };
});
