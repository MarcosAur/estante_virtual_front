import { mount } from '@vue/test-utils';
import { describe, expect, it, vi, beforeEach } from 'vitest';
import { createPinia, setActivePinia } from 'pinia';
import SeriesDetailView from '../SeriesDetailView.vue';
import { useSeriesStore } from '@/stores/series';
import { seriesReviewsApi } from '@/api/seriesReviews';
import { seriesApi } from '@/api/series';
import type { Series } from '@/types';

vi.mock('vue-router', () => ({
  useRoute: () => ({ params: { id: 's-1' } }),
  useRouter: () => ({ push: vi.fn() }),
  RouterLink: { template: '<a><slot /></a>' },
}));

vi.mock('@/api/seriesReviews', () => ({
  seriesReviewsApi: {
    saveSeriesReview: vi.fn(),
    deleteSeriesReview: vi.fn(),
    saveSeasonReview: vi.fn(),
    deleteSeasonReview: vi.fn(),
  },
}));

vi.mock('@/api/series', () => ({
  seriesApi: {
    getSeries: vi.fn(),
    createSeason: vi.fn(),
    updateSeason: vi.fn(),
    deleteSeason: vi.fn(),
    updateSeasonProgress: vi.fn(),
  },
}));

describe('SeriesDetailView.vue', () => {
  beforeEach(() => {
    setActivePinia(createPinia());
    vi.clearAllMocks();
  });

  const mockSeries: Series = {
    id: 's-1',
    title: 'Dark',
    director: 'Baran bo Odar',
    genre: 'Ficção Científica',
    synopsis: 'Viagem no tempo em Winden.',
    poster_path: null,
    poster_url: null,
    status: 'watching',
    started_at: '2026-12-01',
    finished_at: null,
    seasons_count: 1,
    total_episodes: 10,
    watched_episodes: 4,
    progress_percentage: 40,
    seasons_average_rating: 5.0,
    seasons: [
      {
        id: 'sn-1',
        series_id: 's-1',
        season_number: 1,
        title: 'Ciclo 1',
        episodes_count: 10,
        release_year: 2017,
        current_episode: 4,
        progress_percentage: 40,
        status: 'watching',
        started_at: '2026-12-01',
        finished_at: null,
        review: {
          id: 'sr-sn-1',
          season_id: 'sn-1',
          rating: 5.0,
          title: 'Genial',
          body: 'Temporada inicial incrível.',
          has_spoiler: false,
          created_at: '2026-12-02T00:00:00Z',
          updated_at: '2026-12-02T00:00:00Z',
        },
        episode_logs: [],
      },
    ],
    review: null,
    tags: [],
  };

  it('displays series info, season episode progress, season rating and allows saving series review', async () => {
    const store = useSeriesStore();
    vi.spyOn(store, 'fetchOne').mockImplementation(async () => {
      store.currentSeries = mockSeries;
      return mockSeries;
    });
    vi.mocked(seriesReviewsApi.saveSeriesReview).mockResolvedValue({
      id: 'rev-1',
      series_id: 's-1',
      rating: 4.5,
      title: null,
      body: null,
      has_spoiler: false,
      created_at: '2026-12-05T00:00:00Z',
      updated_at: '2026-12-05T00:00:00Z',
    });

    const wrapper = mount(SeriesDetailView, {
      global: {
        stubs: {
          RouterLink: { template: '<a><slot /></a>' },
          AuthImage: true,
          RichTextEditor: { props: ['modelValue'], template: '<textarea />' },
          RichTextViewer: { props: ['content'], template: '<div>{{ content }}</div>' },
        },
      },
    });

    await new Promise((resolve) => setTimeout(resolve, 15));

    expect(wrapper.text()).toContain('Dark');
    expect(wrapper.text()).toContain('Baran bo Odar');
    expect(wrapper.text()).toContain('Temporada 1');
    expect(wrapper.text()).toContain('2017');
    expect(wrapper.text()).toContain('4 de 10 eps');
    expect(wrapper.text()).toContain('Média das temporadas: 5.0');

    // Save series review (body optional)
    const saveBtn = wrapper.findAll('button').find((b) => b.text().includes('Salvar Resenha'));
    expect(saveBtn?.exists()).toBe(true);
    await saveBtn?.trigger('click');

    expect(seriesReviewsApi.saveSeriesReview).toHaveBeenCalledWith('s-1', {
      rating: 5.0,
      title: undefined,
      body: null,
      has_spoiler: false,
      is_public: false,
    });
  });

  it('adds newly created season from POST response directly to state without refetching series', async () => {
    const store = useSeriesStore();
    store.currentSeries = {
      ...mockSeries,
      seasons: [...(mockSeries.seasons || [])],
    };

    const createdSeason = {
      id: 'sn-2',
      series_id: 's-1',
      season_number: 2,
      title: 'Ciclo 2',
      episodes_count: 8,
      release_year: 2019,
      current_episode: 0,
      progress_percentage: 0,
      status: 'want_to_watch' as const,
      started_at: null,
      finished_at: null,
      review: null,
      episode_logs: [],
    };

    vi.mocked(seriesApi.createSeason).mockResolvedValue(createdSeason);

    await store.createSeason('s-1', {
      season_number: 2,
      title: 'Ciclo 2',
      episodes_count: 8,
      release_year: 2019,
    });

    expect(seriesApi.createSeason).toHaveBeenCalledTimes(1);
    expect(seriesApi.getSeries).not.toHaveBeenCalled();
    expect(store.currentSeries?.seasons?.length).toBe(2);
    expect(store.currentSeries?.seasons?.[1].id).toBe('sn-2');
    expect(store.currentSeries?.seasons_count).toBe(2);
    expect(store.currentSeries?.total_episodes).toBe(18);
  });
});
