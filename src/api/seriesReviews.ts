import { apiClient } from './client';
import type { SeasonReview, SeriesReview } from '@/types';

export const seriesReviewsApi = {
  async getReviews(params?: { page?: number; per_page?: number }) {
    const res = await apiClient.get<{ data: SeriesReview[]; meta?: any }>('/series-reviews', { params });
    return res.data;
  },

  async getSeriesReview(seriesId: string) {
    const res = await apiClient.get<{ data: SeriesReview }>(`/series/${seriesId}/review`);
    return res.data.data;
  },

  async saveSeriesReview(
    seriesId: string,
    data: { rating: number; title?: string; body?: string | null; has_spoiler?: boolean; is_public?: boolean }
  ) {
    const res = await apiClient.post<{ data: SeriesReview }>(`/series/${seriesId}/review`, data);
    return res.data.data;
  },

  async deleteSeriesReview(seriesId: string) {
    const res = await apiClient.delete<{ message: string }>(`/series/${seriesId}/review`);
    return res.data;
  },

  // Season Reviews
  async getSeasonReviews(params?: { page?: number; per_page?: number }) {
    const res = await apiClient.get<{ data: SeasonReview[]; meta?: any }>('/season-reviews', { params });
    return res.data;
  },

  async getSeasonReview(seriesId: string, seasonId: string) {
    const res = await apiClient.get<{ data: SeasonReview }>(`/series/${seriesId}/seasons/${seasonId}/review`);
    return res.data.data;
  },

  async saveSeasonReview(
    seriesId: string,
    seasonId: string,
    data: { rating: number; title?: string; body?: string | null; has_spoiler?: boolean; is_public?: boolean }
  ) {
    const res = await apiClient.post<{ data: SeasonReview }>(`/series/${seriesId}/seasons/${seasonId}/review`, data);
    return res.data.data;
  },

  async deleteSeasonReview(seriesId: string, seasonId: string) {
    const res = await apiClient.delete<{ message: string }>(`/series/${seriesId}/seasons/${seasonId}/review`);
    return res.data;
  },
};
