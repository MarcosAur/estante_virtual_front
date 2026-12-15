import { apiClient } from './client';
import type { FeedFilter, FeedResponse } from '@/types';

export interface FeedParams {
  type?: FeedFilter;
  page?: number;
  per_page?: number;
}

/**
 * Comunidade: posts públicos (escritas e resenhas) de todos os usuários.
 */
export const feedApi = {
  async getFeed(params?: FeedParams): Promise<FeedResponse> {
    const res = await apiClient.get<FeedResponse>('/feed', { params });
    return res.data;
  },
};
