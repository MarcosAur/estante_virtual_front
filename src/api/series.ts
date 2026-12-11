import { apiClient } from './client';
import type { Season, Series, SeriesStatus } from '@/types';

export interface SeriesFilterParams {
  status?: string;
  q?: string;
  tag?: string;
  rating?: number;
  sort?: string;
  page?: number;
  per_page?: number;
}

export interface SeasonInput {
  season_number: number;
  title?: string | null;
  episodes_count: number;
  release_year?: number | null;
}

function buildSeriesFormData(
  data: Omit<Partial<Series>, 'seasons'> & { tag_ids?: string[]; poster?: File; seasons?: SeasonInput[] },
  isUpdate = false
): FormData {
  const formData = new FormData();
  Object.entries(data).forEach(([key, val]) => {
    if (key === 'poster' && val instanceof File) {
      formData.append('poster', val);
    } else if (key === 'tag_ids' && Array.isArray(val)) {
      val.forEach((id) => formData.append('tag_ids[]', String(id)));
    } else if (key === 'seasons' && Array.isArray(val)) {
      (val as SeasonInput[]).forEach((season, idx) => {
        formData.append(`seasons[${idx}][season_number]`, String(season.season_number));
        if (season.title) formData.append(`seasons[${idx}][title]`, season.title);
        formData.append(`seasons[${idx}][episodes_count]`, String(season.episodes_count));
        if (season.release_year !== undefined && season.release_year !== null) {
          formData.append(`seasons[${idx}][release_year]`, String(season.release_year));
        }
      });
    } else if (val !== undefined && val !== null) {
      formData.append(key, String(val));
    }
  });
  if (isUpdate) {
    formData.append('_method', 'PUT');
  }
  return formData;
}

export const seriesApi = {
  async getSeriesList(params?: SeriesFilterParams) {
    const res = await apiClient.get<{ data: Series[]; meta?: any; links?: any }>('/series', { params });
    return res.data;
  },

  async getSeries(id: string) {
    const res = await apiClient.get<{ data: Series }>(`/series/${id}`);
    return res.data.data;
  },

  async createSeries(data: Omit<Partial<Series>, 'seasons'> & { tag_ids?: string[]; poster?: File; seasons?: SeasonInput[] }) {
    if (data.poster) {
      const formData = buildSeriesFormData(data);
      const res = await apiClient.post<{ data: Series }>('/series', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      return res.data.data;
    }

    const res = await apiClient.post<{ data: Series }>('/series', data);
    return res.data.data;
  },

  async updateSeries(id: string, data: Partial<Series> & { tag_ids?: string[]; poster?: File }) {
    if (data.poster) {
      const formData = buildSeriesFormData(data, true);
      const res = await apiClient.post<{ data: Series }>(`/series/${id}`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      return res.data.data;
    }

    const res = await apiClient.put<{ data: Series }>(`/series/${id}`, data);
    return res.data.data;
  },

  async deleteSeries(id: string) {
    const res = await apiClient.delete<{ message: string }>(`/series/${id}`);
    return res.data;
  },

  async updateStatus(id: string, data: { status: SeriesStatus; finished_at?: string }) {
    const res = await apiClient.patch<{ data: Series }>(`/series/${id}/status`, data);
    return res.data.data;
  },

  async uploadPoster(id: string, file: File) {
    const formData = new FormData();
    formData.append('poster', file);
    const res = await apiClient.post<{ data: Series }>(`/series/${id}/poster`, formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return res.data.data;
  },

  async deletePoster(id: string) {
    const res = await apiClient.delete<{ data: Series }>(`/series/${id}/poster`);
    return res.data.data;
  },

  // Seasons (1:N under Series)
  async createSeason(seriesId: string, data: SeasonInput) {
    const res = await apiClient.post<{ data: Season }>(`/series/${seriesId}/seasons`, data);
    return res.data.data;
  },

  async updateSeason(seriesId: string, seasonId: string, data: Partial<SeasonInput>) {
    const res = await apiClient.put<{ data: Season }>(`/series/${seriesId}/seasons/${seasonId}`, data);
    return res.data.data;
  },

  async deleteSeason(seriesId: string, seasonId: string) {
    const res = await apiClient.delete<{ message: string }>(`/series/${seriesId}/seasons/${seasonId}`);
    return res.data;
  },

  async updateSeasonProgress(
    seriesId: string,
    seasonId: string,
    data: { current_episode: number; status?: SeriesStatus; finished_at?: string; logged_at?: string }
  ) {
    const res = await apiClient.patch<{ data: Season }>(`/series/${seriesId}/seasons/${seasonId}/progress`, data);
    return res.data.data;
  },
};
