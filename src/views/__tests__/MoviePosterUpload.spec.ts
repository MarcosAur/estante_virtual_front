import { mount, flushPromises } from '@vue/test-utils';
import { describe, expect, it, vi, beforeEach } from 'vitest';
import { createPinia, setActivePinia } from 'pinia';
import MovieDetailView from '../MovieDetailView.vue';
import MovieFormView from '../MovieFormView.vue';
import { useMoviesStore } from '@/stores/movies';
import type { Movie } from '@/types';

vi.mock('vue-router', () => ({
  useRoute: () => ({
    params: { id: 'test-movie-1' },
  }),
  useRouter: () => ({
    push: vi.fn(),
  }),
  RouterLink: {
    template: '<a><slot /></a>',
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

describe('Movie Poster Upload Error Handling', () => {
  const mockMovie: Movie = {
    id: 'test-movie-1',
    title: 'Matrix',
    director: 'Wachowskis',
    year: 1999,
    runtime_minutes: 136,
    genre: 'Sci-Fi',
    synopsis: 'A computer hacker learns about the true nature of reality.',
    tmdb_id: null,
    poster_path: null,
    poster_url: null,
    status: 'watched',
    watched_at: '2026-01-01',
    tags: [],
    created_at: '2026-01-01T00:00:00Z',
    updated_at: '2026-01-01T00:00:00Z',
  };

  beforeEach(() => {
    setActivePinia(createPinia());
    vi.clearAllMocks();
  });

  it('MovieDetailView: alerts error when poster exceeds 5MB without sending upload request', async () => {
    const alertMock = vi.spyOn(window, 'alert').mockImplementation(() => {});
    const moviesStore = useMoviesStore();
    const uploadSpy = vi.spyOn(moviesStore, 'uploadPoster');

    moviesStore.currentMovie = mockMovie;
    vi.spyOn(moviesStore, 'fetchMovie').mockResolvedValue(mockMovie);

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
    expect(fileInput.exists()).toBe(true);

    const largeFile = new File(['x'.repeat(6 * 1024 * 1024)], 'poster_grande.jpg', {
      type: 'image/jpeg',
    });

    Object.defineProperty(fileInput.element, 'files', {
      value: [largeFile],
      configurable: true,
    });

    await fileInput.trigger('change');

    expect(alertMock).toHaveBeenCalledWith('O pôster não pode ultrapassar o tamanho máximo de 5 MB.');
    expect(uploadSpy).not.toHaveBeenCalled();
  });

  it('MovieDetailView: alerts backend validation error when uploadPoster fails with 422', async () => {
    const alertMock = vi.spyOn(window, 'alert').mockImplementation(() => {});
    const moviesStore = useMoviesStore();

    moviesStore.currentMovie = mockMovie;
    vi.spyOn(moviesStore, 'fetchMovie').mockResolvedValue(mockMovie);
    vi.spyOn(moviesStore, 'uploadPoster').mockRejectedValue({
      response: {
        status: 422,
        data: {
          message: 'O pôster não pode ultrapassar o tamanho máximo de 5 MB.',
          errors: {
            poster: ['O pôster não pode ultrapassar o tamanho máximo de 5 MB.'],
          },
        },
      },
    });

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
    expect(fileInput.exists()).toBe(true);

    const validFile = new File(['image-content'], 'poster.jpg', { type: 'image/jpeg' });

    Object.defineProperty(fileInput.element, 'files', {
      value: [validFile],
      configurable: true,
    });

    await fileInput.trigger('change');
    await flushPromises();

    expect(alertMock).toHaveBeenCalledWith('O pôster não pode ultrapassar o tamanho máximo de 5 MB.');
  });

  it('MovieFormView: surfaces error when attempting to submit with an oversized poster', async () => {
    const moviesStore = useMoviesStore();
    vi.spyOn(moviesStore, 'fetchMovie').mockResolvedValue(mockMovie);
    const updateSpy = vi.spyOn(moviesStore, 'updateMovie');

    const wrapper = mount(MovieFormView, {
      global: {
        stubs: {
          RouterLink: true,
          AuthImage: true,
        },
      },
    });

    await flushPromises();

    const fileInput = wrapper.find<HTMLInputElement>('input[type="file"]');
    const largeFile = new File(['x'.repeat(6 * 1024 * 1024)], 'poster_grande.jpg', {
      type: 'image/jpeg',
    });

    Object.defineProperty(fileInput.element, 'files', {
      value: [largeFile],
      configurable: true,
    });

    await fileInput.trigger('change');

    expect(wrapper.text()).toContain('O arquivo selecionado excede o limite de 5 MB. Escolha uma foto de até 5 MB.');

    const form = wrapper.find('form');
    await form.trigger('submit.prevent');

    expect(updateSpy).not.toHaveBeenCalled();
    expect(wrapper.text()).toContain('O arquivo selecionado excede o limite de 5 MB. Escolha uma foto de até 5 MB.');
  });
});
