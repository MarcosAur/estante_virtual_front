import { mount } from '@vue/test-utils';
import { describe, expect, it, vi, beforeEach } from 'vitest';
import { createPinia, setActivePinia } from 'pinia';
import ReviewsView from '../ReviewsView.vue';
import { reviewsApi } from '@/api/reviews';
import { movieReviewsApi } from '@/api/movieReviews';

vi.mock('@/api/reviews', () => ({
  reviewsApi: {
    getReviews: vi.fn(),
  },
}));

vi.mock('@/api/movieReviews', () => ({
  movieReviewsApi: {
    getReviews: vi.fn(),
  },
}));

describe('ReviewsView.vue - Spoiler Toggle', () => {
  beforeEach(() => {
    setActivePinia(createPinia());
    vi.clearAllMocks();
  });

  const mockBookReviews = [
    {
      id: 'book-1',
      book_id: 'b-1',
      rating: 4.5,
      title: 'Resenha sem spoiler',
      body: 'Texto seguro sobre o livro',
      has_spoiler: false,
      created_at: '2026-01-01T10:00:00Z',
      book: { id: 'b-1', title: 'Dom Casmurro', author: 'Machado de Assis' },
    },
    {
      id: 'book-2',
      book_id: 'b-2',
      rating: 5,
      title: 'Resenha com spoiler de livro',
      body: 'Capitu traiu ou não traiu com spoiler secreto',
      has_spoiler: true,
      created_at: '2026-01-02T10:00:00Z',
      book: { id: 'b-2', title: 'Livro Secreto', author: 'Autor X' },
    },
  ];

  const mockMovieReviews = [
    {
      id: 'movie-1',
      movie_id: 'm-1',
      rating: 5,
      title: 'Resenha de filme com spoiler',
      body: 'O vilão era na verdade o protagonista!',
      has_spoiler: true,
      created_at: '2026-01-03T10:00:00Z',
      movie: { id: 'm-1', title: 'Interestelar', director: 'Christopher Nolan' },
    },
  ];

  it('renders review without spoiler directly, and hides spoiler review behind a toggle button', async () => {
    vi.mocked(reviewsApi.getReviews).mockResolvedValue({ data: mockBookReviews as any } as any);
    vi.mocked(movieReviewsApi.getReviews).mockResolvedValue({ data: [] } as any);

    const wrapper = mount(ReviewsView, {
      global: {
        stubs: {
          RouterLink: { template: '<a><slot /></a>' },
          StarRating: true,
          RichTextViewer: {
            props: ['content'],
            template: '<div class="rich-text-viewer">{{ content }}</div>',
          },
        },
      },
    });

    await new Promise((resolve) => setTimeout(resolve, 15));

    // Non-spoiler review body is rendered
    expect(wrapper.text()).toContain('Texto seguro sobre o livro');

    // Spoiler review body is hidden initially
    expect(wrapper.text()).not.toContain('Capitu traiu ou não traiu com spoiler secreto');
    expect(wrapper.text()).toContain('Esta resenha contém spoilers do enredo.');
    expect(wrapper.text()).toContain('Ver mesmo assim');
  });

  it('toggles spoiler visibility when clicking "Ver mesmo assim" and "Ocultar spoilers"', async () => {
    vi.mocked(reviewsApi.getReviews).mockResolvedValue({ data: [] } as any);
    vi.mocked(movieReviewsApi.getReviews).mockResolvedValue({ data: mockMovieReviews as any } as any);

    const wrapper = mount(ReviewsView, {
      global: {
        stubs: {
          RouterLink: { template: '<a><slot /></a>' },
          StarRating: true,
          RichTextViewer: {
            props: ['content'],
            template: '<div class="rich-text-viewer">{{ content }}</div>',
          },
        },
      },
    });

    await new Promise((resolve) => setTimeout(resolve, 15));

    // Initially hidden
    expect(wrapper.text()).not.toContain('O vilão era na verdade o protagonista!');

    // Click "Ver mesmo assim"
    const revealBtn = wrapper.findAll('button').find((b) => b.text().includes('Ver mesmo assim'));
    expect(revealBtn?.exists()).toBe(true);
    await revealBtn?.trigger('click');

    // Content should now be visible along with "Ocultar spoilers" button
    expect(wrapper.text()).toContain('O vilão era na verdade o protagonista!');
    expect(wrapper.text()).toContain('Ocultar spoilers');

    // Click "Ocultar spoilers"
    const hideBtn = wrapper.findAll('button').find((b) => b.text().includes('Ocultar spoilers'));
    expect(hideBtn?.exists()).toBe(true);
    await hideBtn?.trigger('click');

    // Content should be hidden again
    expect(wrapper.text()).not.toContain('O vilão era na verdade o protagonista!');
    expect(wrapper.text()).toContain('Ver mesmo assim');
  });

  it('isolates spoiler reveal state per review card', async () => {
    vi.mocked(reviewsApi.getReviews).mockResolvedValue({ data: [mockBookReviews[1]] as any } as any);
    vi.mocked(movieReviewsApi.getReviews).mockResolvedValue({ data: mockMovieReviews as any } as any);

    const wrapper = mount(ReviewsView, {
      global: {
        stubs: {
          RouterLink: { template: '<a><slot /></a>' },
          StarRating: true,
          RichTextViewer: {
            props: ['content'],
            template: '<div class="rich-text-viewer">{{ content }}</div>',
          },
        },
      },
    });

    await new Promise((resolve) => setTimeout(resolve, 15));

    // Find all "Ver mesmo assim" buttons (should be 2)
    const revealButtons = wrapper.findAll('button').filter((b) => b.text().includes('Ver mesmo assim'));
    expect(revealButtons.length).toBe(2);

    // Click only the first one (movie-1, which comes first because it has later date)
    await revealButtons[0].trigger('click');

    // Movie review revealed
    expect(wrapper.text()).toContain('O vilão era na verdade o protagonista!');
    // Book review still hidden
    expect(wrapper.text()).not.toContain('Capitu traiu ou não traiu com spoiler secreto');
  });
});
