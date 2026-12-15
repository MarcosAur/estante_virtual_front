import { mount, flushPromises } from '@vue/test-utils';
import { describe, expect, it, vi, beforeEach } from 'vitest';
import { createPinia, setActivePinia } from 'pinia';
import MovieDetailView from '../MovieDetailView.vue';
import { useMoviesStore } from '@/stores/movies';
import { movieReviewsApi } from '@/api/movieReviews';
import type { Movie } from '@/types';

vi.mock('vue-router', () => ({
  useRoute: () => ({
    params: { id: 'movie-123' },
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

vi.mock('@/api/movieReviews', () => ({
  movieReviewsApi: {
    saveMovieReview: vi.fn(),
    deleteMovieReview: vi.fn(),
  },
}));

describe('MovieDetailView - Rating without review text', () => {
  const baseMovie: Movie = {
    id: 'movie-123',
    title: 'Interestelar',
    director: 'Christopher Nolan',
    year: 2014,
    runtime_minutes: 169,
    genre: 'Ficção Científica',
    synopsis: 'Exploradores viajam através de um buraco de minhoca.',
    tmdb_id: null,
    poster_path: null,
    poster_url: null,
    status: 'watched',
    watched_at: '2026-01-01',
    tags: [],
    review: null,
  };

  beforeEach(() => {
    setActivePinia(createPinia());
    vi.clearAllMocks();
  });

  it('allows saving rating without review text (only stars)', async () => {
    const store = useMoviesStore();
    store.currentMovie = { ...baseMovie };
    vi.spyOn(store, 'fetchMovie').mockResolvedValue({ ...baseMovie });

    const wrapper = mount(MovieDetailView, {
      global: {
        stubs: {
          RouterLink: { template: '<a><slot /></a>' },
          StarRating: {
            props: ['modelValue'],
            template: '<div class="star-rating-mock">{{ modelValue }}</div>',
          },
          RichTextEditor: {
            props: ['modelValue'],
            emits: ['update:modelValue'],
            template: '<textarea class="rich-editor-mock" :value="modelValue" @input="$emit(\'update:modelValue\', $event.target.value)"></textarea>',
          },
          RichTextViewer: true,
          AuthImage: true,
        },
      },
    });

    await flushPromises();

    // The review form should be visible since movie has no review
    const saveButton = wrapper.find('[data-testid="btn-save-review"]');
    expect(saveButton.exists()).toBe(true);
    expect(saveButton.attributes('disabled')).toBeUndefined();

    // Trigger save with rating only (empty body)
    await saveButton.trigger('click');
    await flushPromises();

    expect(movieReviewsApi.saveMovieReview).toHaveBeenCalledWith('movie-123', {
      rating: 5,
      title: undefined,
      body: null,
      has_spoiler: false,
      is_public: false,
    });
  });

  it('displays fallback message and allows adding review text to a rating-only review', async () => {
    const store = useMoviesStore();
    const movieWithRatingOnly: Movie = {
      ...baseMovie,
      review: {
        id: 'rev-1',
        movie_id: 'movie-123',
        rating: 4.5,
        title: null,
        body: null,
        has_spoiler: false,
        created_at: '2026-01-01T00:00:00Z',
        updated_at: '2026-01-01T00:00:00Z',
      },
    };
    store.currentMovie = movieWithRatingOnly;
    vi.spyOn(store, 'fetchMovie').mockResolvedValue(movieWithRatingOnly);

    const wrapper = mount(MovieDetailView, {
      global: {
        stubs: {
          RouterLink: { template: '<a><slot /></a>' },
          StarRating: true,
          RichTextEditor: {
            props: ['modelValue'],
            emits: ['update:modelValue'],
            template: '<textarea class="rich-editor-mock" :value="modelValue" @input="$emit(\'update:modelValue\', $event.target.value)"></textarea>',
          },
          RichTextViewer: true,
          AuthImage: true,
        },
      },
    });

    await flushPromises();

    // Fallback message shown
    const noReviewMessage = wrapper.find('[data-testid="no-review-text-message"]');
    expect(noReviewMessage.exists()).toBe(true);
    expect(noReviewMessage.text()).toContain('Avaliação registrada apenas por nota, sem resenha em texto');

    // Button should say "Adicionar Resenha"
    const editButton = wrapper.find('[data-testid="btn-edit-review"]');
    expect(editButton.exists()).toBe(true);
    expect(editButton.text()).toContain('Adicionar Resenha');

    // Click edit button to open form
    await editButton.trigger('click');
    await flushPromises();

    // Now form should be visible
    const saveButton = wrapper.find('[data-testid="btn-save-review"]');
    expect(saveButton.exists()).toBe(true);
    expect(saveButton.text()).toContain('Salvar Alterações');

    // Enter review text
    const textarea = wrapper.find('.rich-editor-mock');
    await textarea.setValue('Um filme espetacular com excelente trilha sonora.');

    // Save
    await saveButton.trigger('click');
    await flushPromises();

    expect(movieReviewsApi.saveMovieReview).toHaveBeenCalledWith('movie-123', {
      rating: 4.5,
      title: undefined,
      body: 'Um filme espetacular com excelente trilha sonora.',
      has_spoiler: false,
      is_public: false,
    });
  });

  it('sends is_public true when the review is marked as Público', async () => {
    const store = useMoviesStore();
    store.currentMovie = { ...baseMovie };
    vi.spyOn(store, 'fetchMovie').mockResolvedValue({ ...baseMovie });

    const wrapper = mount(MovieDetailView, {
      global: {
        stubs: {
          RouterLink: { template: '<a><slot /></a>' },
          StarRating: { props: ['modelValue'], template: '<div />' },
          RichTextEditor: true,
          RichTextViewer: true,
          AuthImage: true,
        },
      },
    });

    await flushPromises();

    // Padrão: privado
    expect(wrapper.find('[data-testid="visibility-private"]').attributes('aria-checked')).toBe('true');

    await wrapper.find('[data-testid="visibility-public"]').trigger('click');
    expect(wrapper.find('[data-testid="visibility-public"]').attributes('aria-checked')).toBe('true');

    await wrapper.find('[data-testid="btn-save-review"]').trigger('click');
    await flushPromises();

    expect(movieReviewsApi.saveMovieReview).toHaveBeenCalledWith(
      'movie-123',
      expect.objectContaining({ is_public: true })
    );
  });
});
