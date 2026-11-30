import { mount, flushPromises } from '@vue/test-utils';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { createPinia, setActivePinia } from 'pinia';
import MovieFormView from '../MovieFormView.vue';
import MovieDetailView from '../MovieDetailView.vue';
import { useMoviesStore } from '@/stores/movies';
import { useGlobalLoading, resetGlobalLoading } from '@/composables/useGlobalLoading';
import type { Movie } from '@/types';

let routeParams: Record<string, string> = {};
const pushMock = vi.fn();

vi.mock('vue-router', () => ({
  useRoute: () => ({
    params: routeParams,
  }),
  useRouter: () => ({
    push: pushMock,
  }),
  RouterLink: {
    props: ['to'],
    template: '<a :href="to"><slot /></a>',
  },
}));

vi.mock('@/api/movies', () => ({
  moviesApi: {
    getMovies: vi.fn().mockResolvedValue({ data: [] }),
    getMovie: vi.fn(),
    createMovie: vi.fn(),
    updateMovie: vi.fn(),
    uploadPoster: vi.fn(),
    deletePoster: vi.fn(),
    updateStatus: vi.fn(),
    deleteMovie: vi.fn(),
  },
}));

vi.mock('@/api/tags', () => ({
  tagsApi: {
    getTags: vi.fn().mockResolvedValue([]),
    createTag: vi.fn(),
  },
}));

vi.mock('@/api/movieReviews', () => ({
  movieReviewsApi: {
    saveMovieReview: vi.fn(),
    deleteMovieReview: vi.fn(),
  },
}));

describe('Global Loading & Duplicate Submission Prevention', () => {
  const sampleMovie: Movie = {
    id: 'movie-1',
    title: 'Matrix',
    director: 'Wachowskis',
    year: 1999,
    runtime_minutes: 136,
    genre: 'Sci-Fi',
    synopsis: 'A computer hacker learns the truth.',
    tmdb_id: null,
    poster_path: null,
    poster_url: null,
    status: 'want_to_watch',
    watched_at: null,
    tags: [],
    created_at: '2026-01-01T00:00:00Z',
    updated_at: '2026-01-01T00:00:00Z',
  };

  beforeEach(() => {
    setActivePinia(createPinia());
    resetGlobalLoading();
    routeParams = {};
    vi.clearAllMocks();
  });

  it('MovieFormView activates global loading on create and prevents duplicate POST submissions', async () => {
    const moviesStore = useMoviesStore();
    const { isGlobalLoading } = useGlobalLoading();

    let resolveCreate!: (value: Movie) => void;
    const createPromise = new Promise<Movie>((resolve) => {
      resolveCreate = resolve;
    });

    const createSpy = vi.spyOn(moviesStore, 'createMovie').mockReturnValue(createPromise);

    const wrapper = mount(MovieFormView, {
      global: {
        stubs: {
          RouterLink: true,
          AuthImage: true,
        },
      },
    });

    await flushPromises();

    await wrapper.find('input[placeholder="Ex: O Poderoso Chefão"]').setValue('Matrix');

    const form = wrapper.find('form');
    // Trigger submit twice rapidly
    const p1 = form.trigger('submit.prevent');
    const p2 = form.trigger('submit.prevent');
    await p1;
    await p2;

    expect(isGlobalLoading.value).toBe(true);
    expect(createSpy).toHaveBeenCalledTimes(1);

    resolveCreate(sampleMovie);
    await flushPromises();

    expect(isGlobalLoading.value).toBe(false);
    expect(pushMock).toHaveBeenCalledWith('/filmes/movie-1');
  });

  it('MovieDetailView activates global loading during poster upload and blocks concurrent actions', async () => {
    routeParams = { id: 'movie-1' };
    const moviesStore = useMoviesStore();
    const { isGlobalLoading } = useGlobalLoading();

    moviesStore.currentMovie = { ...sampleMovie };
    vi.spyOn(moviesStore, 'fetchMovie').mockResolvedValue({ ...sampleMovie });

    let resolveUpload!: (value: Movie) => void;
    const uploadPromise = new Promise<Movie>((resolve) => {
      resolveUpload = resolve;
    });
    const uploadSpy = vi.spyOn(moviesStore, 'uploadPoster').mockReturnValue(uploadPromise);
    const statusSpy = vi.spyOn(moviesStore, 'updateStatus');

    const wrapper = mount(MovieDetailView, {
      global: {
        stubs: {
          RouterLink: true,
          AuthImage: true,
          StarRating: true,
        },
      },
    });

    await flushPromises();

    const fileInput = wrapper.find<HTMLInputElement>('input[type="file"]');
    const validFile = new File(['poster-bytes'], 'poster.jpg', { type: 'image/jpeg' });
    Object.defineProperty(fileInput.element, 'files', {
      value: [validFile],
      configurable: true,
    });

    await fileInput.trigger('change');
    // Attempt a second upload and a status change while upload is in flight
    await fileInput.trigger('change');
    const watchedBtn = wrapper.findAll('button').find((b) => b.text().includes('Assistido'));
    expect(watchedBtn?.attributes('disabled')).toBeDefined();
    await watchedBtn?.trigger('click');

    expect(isGlobalLoading.value).toBe(true);
    expect(uploadSpy).toHaveBeenCalledTimes(1);
    expect(statusSpy).not.toHaveBeenCalled();

    resolveUpload({ ...sampleMovie, poster_path: 'posters/1.jpg' });
    await flushPromises();

    expect(isGlobalLoading.value).toBe(false);
  });

  it('MovieFormView resets global loading cleanly if API request fails', async () => {
    const moviesStore = useMoviesStore();
    const { isGlobalLoading } = useGlobalLoading();

    vi.spyOn(moviesStore, 'createMovie').mockRejectedValue({
      response: { data: { message: 'Erro de validação' } },
    });

    const wrapper = mount(MovieFormView, {
      global: {
        stubs: {
          RouterLink: true,
          AuthImage: true,
        },
      },
    });

    await flushPromises();
    await wrapper.find('input[placeholder="Ex: O Poderoso Chefão"]').setValue('Matrix');
    await wrapper.find('form').trigger('submit.prevent');
    await flushPromises();

    expect(isGlobalLoading.value).toBe(false);
    expect(wrapper.text()).toContain('Erro de validação');
  });
});
