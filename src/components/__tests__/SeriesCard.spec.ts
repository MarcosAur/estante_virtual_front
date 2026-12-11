import { mount } from '@vue/test-utils';
import { describe, expect, it } from 'vitest';
import SeriesCard from '../SeriesCard.vue';
import type { Series } from '@/types';

describe('SeriesCard.vue', () => {
  const mockSeries: Series = {
    id: 's-1',
    title: 'Severance',
    director: 'Ben Stiller',
    genre: 'Sci-Fi',
    synopsis: 'Mistério corporativo.',
    poster_path: null,
    poster_url: null,
    status: 'watching',
    started_at: '2026-12-01',
    finished_at: null,
    seasons_count: 2,
    total_episodes: 19,
    watched_episodes: 9,
    progress_percentage: 47,
    review: {
      id: 'r-1',
      series_id: 's-1',
      rating: 4.5,
      title: 'Excelente',
      body: null,
      has_spoiler: false,
      created_at: '2026-12-01T00:00:00Z',
      updated_at: '2026-12-01T00:00:00Z',
    },
    tags: [{ id: 't-1', name: 'Mistério', color: '#10b981' }],
  };

  it('renders title, director, seasons badge, rating and episode progress bar', () => {
    const wrapper = mount(SeriesCard, {
      props: { series: mockSeries },
      global: {
        stubs: {
          RouterLink: { template: '<a><slot /></a>' },
          StarRating: { props: ['modelValue'], template: '<div class="stars">{{ modelValue }}</div>' },
        },
      },
    });

    expect(wrapper.text()).toContain('Severance');
    expect(wrapper.text()).toContain('Ben Stiller');
    expect(wrapper.text()).toContain('Assistindo');
    expect(wrapper.text()).toContain('2 temps.');
    expect(wrapper.text()).toContain('9 de 19 eps');
    expect(wrapper.text()).toContain('4.5');
    expect(wrapper.text()).toContain('#Mistério');
  });
});
