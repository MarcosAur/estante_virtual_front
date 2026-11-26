import { mount } from '@vue/test-utils';
import { describe, expect, it } from 'vitest';
import MovieCard from '../MovieCard.vue';
import type { Movie } from '@/types';

const baseMovie: Movie = {
  id: 'movie-1',
  title: 'Velozes e Furiosos',
  director: 'Rob Cohen',
  year: 2001,
  runtime_minutes: 107,
  genre: 'Ação',
  synopsis: null,
  status: 'watched',
  poster_path: null,
  poster_url: null,
  tmdb_id: null,
  watched_at: null,
  created_at: '2026-01-01T00:00:00Z',
  updated_at: '2026-01-01T00:00:00Z',
};

describe('MovieCard.vue', () => {
  const mountComponent = (movieOverrides: Partial<Movie> = {}) => {
    return mount(MovieCard, {
      props: {
        movie: {
          ...baseMovie,
          ...movieOverrides,
        },
      },
      global: {
        stubs: {
          RouterLink: {
            template: '<a><slot /></a>',
          },
          AuthImage: {
            template: '<img />',
          },
          StarRating: {
            props: ['modelValue', 'readonly', 'size'],
            template: '<div class="star-rating-stub">Stars {{ modelValue }}</div>',
          },
        },
      },
    });
  };

  it('renders title, director, year and status', () => {
    const wrapper = mountComponent();
    expect(wrapper.text()).toContain('Velozes e Furiosos');
    expect(wrapper.text()).toContain('Rob Cohen • 2001');
    expect(wrapper.text()).toContain('Assistido');
  });

  it('formats runtime correctly for hours and minutes', () => {
    const wrapper = mountComponent({ runtime_minutes: 107 });
    expect(wrapper.text()).toContain('1h 47m');
  });

  it('formats runtime correctly for exact hours (no trailing space/artifacts)', () => {
    const wrapper = mountComponent({ runtime_minutes: 120 });
    expect(wrapper.text()).toContain('2h');
    expect(wrapper.text()).not.toContain('2h ');
  });

  it('formats runtime correctly for minutes only', () => {
    const wrapper = mountComponent({ runtime_minutes: 45 });
    expect(wrapper.text()).toContain('45 min');
  });

  it('does not render runtime badge when runtime is 0 or undefined', () => {
    const wrapper = mountComponent({ runtime_minutes: 0 });
    expect(wrapper.text()).not.toContain('min');
    expect(wrapper.text()).not.toContain('0h');
  });

  it('renders StarRating when review is present in card de analise without layout collision', () => {
    const wrapper = mountComponent({
      review: {
        id: 'review-1',
        movie_id: 'movie-1',
        rating: 3.5,
        title: 'Bom filme',
        body: 'Muita ação',
        has_spoiler: false,
        created_at: '2026-01-01T00:00:00Z',
        updated_at: '2026-01-01T00:00:00Z',
      },
    });

    expect(wrapper.find('.star-rating-stub').exists()).toBe(true);
    expect(wrapper.text()).toContain('Stars 3.5');
    expect(wrapper.text()).toContain('1h 47m');
    expect(wrapper.text()).not.toContain('Sem resenha');
  });

  it('renders "Sem resenha" fallback when movie has no review', () => {
    const wrapper = mountComponent({ review: undefined });
    expect(wrapper.find('.star-rating-stub').exists()).toBe(false);
    expect(wrapper.text()).toContain('Sem resenha');
  });

  it('renders status badge with high-contrast dark overlay background matching duration badge', () => {
    const wrapper = mountComponent({ status: 'watched' });
    const statusBadge = wrapper.find('.rounded-full');
    expect(statusBadge.exists()).toBe(true);
    expect(statusBadge.text()).toBe('Assistido');
    expect(statusBadge.classes()).toContain('bg-slate-900/85');
    expect(statusBadge.classes()).toContain('border-white/10');
    expect(statusBadge.classes()).toContain('text-emerald-400');
  });
});
