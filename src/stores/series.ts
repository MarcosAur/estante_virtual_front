import { defineStore } from 'pinia';
import { ref } from 'vue';
import { seriesApi, type SeasonInput, type SeriesFilterParams } from '@/api/series';
import type { PaginationMeta, Season, Series, SeriesStatus } from '@/types';

export const useSeriesStore = defineStore('series', () => {
  const seriesList = ref<Series[]>([]);
  const currentSeries = ref<Series | null>(null);
  const loading = ref(false);
  const meta = ref<PaginationMeta | null>(null);
  const isLoaded = ref(false);
  const lastQueryKey = ref('');

  const seriesCache = ref<Map<string, Series>>(new Map());

  function syncItemInCaches(updated: Series) {
    const index = seriesList.value.findIndex((s) => s.id === updated.id);
    if (index !== -1) {
      seriesList.value[index] = updated;
    }
    if (currentSeries.value?.id === updated.id) {
      currentSeries.value = updated;
    }
    seriesCache.value.set(updated.id, updated);
  }

  async function fetchSeriesList(params?: SeriesFilterParams, force = false) {
    const queryKey = JSON.stringify(params || {});
    if (!force && isLoaded.value && lastQueryKey.value === queryKey && seriesList.value.length > 0) {
      return { data: seriesList.value, meta: meta.value };
    }

    loading.value = true;
    try {
      const res = await seriesApi.getSeriesList(params);
      seriesList.value = res.data;
      meta.value = res.meta || null;
      lastQueryKey.value = queryKey;
      isLoaded.value = true;

      res.data.forEach((s) => {
        seriesCache.value.set(s.id, { ...(seriesCache.value.get(s.id) || {}), ...s });
      });

      return res;
    } finally {
      loading.value = false;
    }
  }

  async function fetchOne(id: string, options: { background?: boolean } = { background: true }) {
    const cached = seriesCache.value.get(id) || seriesList.value.find((s) => s.id === id);

    if (cached && cached.seasons !== undefined) {
      currentSeries.value = cached;

      if (options.background) {
        seriesApi
          .getSeries(id)
          .then((fresh) => {
            seriesCache.value.set(id, fresh);
            if (currentSeries.value?.id === id) {
              currentSeries.value = fresh;
            }
          })
          .catch(() => {});
      }
      return cached;
    }

    loading.value = true;
    try {
      const series = await seriesApi.getSeries(id);
      currentSeries.value = series;
      seriesCache.value.set(id, series);
      return series;
    } finally {
      loading.value = false;
    }
  }

  async function createSeries(payload: Omit<Partial<Series>, 'seasons'> & { tag_ids?: string[]; poster?: File; seasons?: SeasonInput[] }) {
    loading.value = true;
    try {
      const created = await seriesApi.createSeries(payload);
      seriesList.value.unshift(created);
      seriesCache.value.set(created.id, created);
      isLoaded.value = false;
      return created;
    } finally {
      loading.value = false;
    }
  }

  async function updateSeries(id: string, payload: Partial<Series> & { tag_ids?: string[]; poster?: File }) {
    loading.value = true;
    try {
      const updated = await seriesApi.updateSeries(id, payload);
      syncItemInCaches(updated);
      return updated;
    } finally {
      loading.value = false;
    }
  }

  async function deleteSeries(id: string) {
    loading.value = true;
    try {
      await seriesApi.deleteSeries(id);
      seriesList.value = seriesList.value.filter((s) => s.id !== id);
      seriesCache.value.delete(id);
      if (currentSeries.value?.id === id) {
        currentSeries.value = null;
      }
      isLoaded.value = false;
    } finally {
      loading.value = false;
    }
  }

  async function updateStatus(id: string, data: { status: SeriesStatus; finished_at?: string }) {
    const updated = await seriesApi.updateStatus(id, data);
    syncItemInCaches(updated);
    return updated;
  }

  async function uploadPoster(id: string, file: File) {
    const updated = await seriesApi.uploadPoster(id, file);
    syncItemInCaches(updated);
    return updated;
  }

  async function deletePoster(id: string) {
    const updated = await seriesApi.deletePoster(id);
    syncItemInCaches(updated);
    return updated;
  }

  function applySeasonsUpdate(seriesId: string, updatedSeasons: Season[]) {
    const sorted = [...updatedSeasons].sort((a, b) => a.season_number - b.season_number);
    const totalEpisodes = sorted.reduce((sum, s) => sum + (s.episodes_count || 0), 0);
    const watchedEpisodes = sorted.reduce((sum, s) => sum + (s.current_episode || 0), 0);
    const progressPercentage = totalEpisodes > 0
      ? Math.min(100, Math.round((watchedEpisodes / totalEpisodes) * 100))
      : 0;

    const target = (currentSeries.value?.id === seriesId ? currentSeries.value : null)
      || seriesCache.value.get(seriesId)
      || seriesList.value.find((s) => s.id === seriesId);

    if (target) {
      const updatedSeries: Series = {
        ...target,
        seasons: sorted,
        seasons_count: sorted.length,
        total_episodes: totalEpisodes,
        watched_episodes: watchedEpisodes,
        progress_percentage: progressPercentage,
      };
      syncItemInCaches(updatedSeries);
    }
  }

  async function createSeason(seriesId: string, data: SeasonInput) {
    const created = await seriesApi.createSeason(seriesId, data);
    const target = (currentSeries.value?.id === seriesId ? currentSeries.value : null)
      || seriesCache.value.get(seriesId)
      || seriesList.value.find((s) => s.id === seriesId);

    const existingSeasons = target?.seasons || [];
    const nextSeasons = [
      ...existingSeasons.filter((s) => s.id !== created.id),
      created,
    ];
    applySeasonsUpdate(seriesId, nextSeasons);

    return created;
  }

  async function updateSeason(seriesId: string, seasonId: string, data: Partial<SeasonInput>) {
    await seriesApi.updateSeason(seriesId, seasonId, data);
    return await fetchOne(seriesId, { background: false });
  }

  async function deleteSeason(seriesId: string, seasonId: string) {
    await seriesApi.deleteSeason(seriesId, seasonId);
    return await fetchOne(seriesId, { background: false });
  }

  async function updateSeasonProgress(
    seriesId: string,
    seasonId: string,
    data: { current_episode: number; status?: SeriesStatus; finished_at?: string; logged_at?: string }
  ) {
    const season = await seriesApi.updateSeasonProgress(seriesId, seasonId, data);
    const fresh = await seriesApi.getSeries(seriesId);
    syncItemInCaches(fresh);
    return season;
  }

  function resetState() {
    seriesList.value = [];
    currentSeries.value = null;
    meta.value = null;
    loading.value = false;
    isLoaded.value = false;
    lastQueryKey.value = '';
    seriesCache.value.clear();
  }

  const reset = resetState;

  return {
    seriesList,
    currentSeries,
    loading,
    meta,
    isLoaded,
    fetchSeriesList,
    fetchOne,
    createSeries,
    updateSeries,
    deleteSeries,
    updateStatus,
    uploadPoster,
    deletePoster,
    createSeason,
    updateSeason,
    deleteSeason,
    updateSeasonProgress,
    reset,
    resetState,
  };
});
