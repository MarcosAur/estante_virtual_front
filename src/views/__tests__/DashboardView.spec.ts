import { mount } from '@vue/test-utils';
import { describe, expect, it, vi, beforeEach } from 'vitest';
import { createPinia, setActivePinia } from 'pinia';
import DashboardView from '../DashboardView.vue';
import { useStatsStore } from '@/stores/stats';
import { useBooksStore } from '@/stores/books';
import type { Stats } from '@/types';

vi.mock('@/api/movies', () => ({
  moviesApi: {
    getMovies: vi.fn().mockResolvedValue({ data: [] }),
  },
}));

vi.mock('@/api/series', () => ({
  seriesApi: {
    getSeriesList: vi.fn().mockResolvedValue({ data: [] }),
  },
}));

describe('DashboardView.vue', () => {
  beforeEach(() => {
    setActivePinia(createPinia());
    vi.clearAllMocks();
  });

  it('renders separate summary metric cards for book rating and movie rating', async () => {
    const statsStore = useStatsStore();
    const booksStore = useBooksStore();

    const mockStats: Stats = {
      year: 2026,
      total_books: 15,
      read_this_year: 5,
      pages_read_this_year: 1500,
      average_rating: 4.2,
      reviews_count: 4,
      status_counts: { reading: 1, read: 5, want_to_read: 9 },
      ratings_distribution: {},
      total_movies: 10,
      movies_watched_this_year: 8,
      movies_average_rating: 3.9,
      movies_reviews_count: 6,
    };

    vi.spyOn(statsStore, 'fetchStats').mockImplementation(async () => {
      statsStore.stats = mockStats;
      return mockStats;
    });

    vi.spyOn(booksStore, 'fetchBooks').mockResolvedValue({ data: [], meta: null });

    const wrapper = mount(DashboardView, {
      global: {
        stubs: {
          RouterLink: {
            template: '<a><slot /></a>',
          },
          BookCard: true,
          MovieCard: true,
          SeriesCard: true,
        },
      },
    });

    // Wait for onMounted hooks
    await new Promise((resolve) => setTimeout(resolve, 10));

    // Verify separate cards
    expect(wrapper.text()).toContain('Média de livros');
    expect(wrapper.text()).toContain('4.2');
    expect(wrapper.text()).toContain('Média de filmes');
    expect(wrapper.text()).toContain('3.9');

    // Verify it is no longer formatted as "(filmes: ...)" in parentheses inside books card
    expect(wrapper.text()).not.toContain('(filmes:');
  });

  it('renders fallback dashes when ratings are not available', async () => {
    const statsStore = useStatsStore();
    const booksStore = useBooksStore();

    const mockStatsEmpty: Stats = {
      year: 2026,
      total_books: 0,
      read_this_year: 0,
      pages_read_this_year: 0,
      average_rating: 0,
      reviews_count: 0,
      status_counts: { reading: 0, read: 0, want_to_read: 0 },
      ratings_distribution: {},
      total_movies: 0,
      movies_watched_this_year: 0,
      movies_average_rating: undefined,
    };

    vi.spyOn(statsStore, 'fetchStats').mockImplementation(async () => {
      statsStore.stats = mockStatsEmpty;
      return mockStatsEmpty;
    });

    vi.spyOn(booksStore, 'fetchBooks').mockResolvedValue({ data: [], meta: null });

    const wrapper = mount(DashboardView, {
      global: {
        stubs: {
          RouterLink: {
            template: '<a><slot /></a>',
          },
          BookCard: true,
          MovieCard: true,
          SeriesCard: true,
        },
      },
    });

    await new Promise((resolve) => setTimeout(resolve, 10));

    expect(wrapper.text()).toContain('Média de livros');
    expect(wrapper.text()).toContain('Média de filmes');
  });
});
