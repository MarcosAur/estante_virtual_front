import { mount, flushPromises } from '@vue/test-utils';
import { describe, expect, it, vi, beforeEach } from 'vitest';
import CommunityView from '../CommunityView.vue';
import { feedApi } from '@/api/feed';
import type { FeedItem, FeedResponse } from '@/types';

vi.mock('@/api/feed', () => ({
  feedApi: {
    getFeed: vi.fn(),
  },
}));

const writing: FeedItem = {
  id: 'w-1',
  type: 'writing',
  title: 'Sobre paciência',
  body: 'A paciência é amarga, mas seu fruto é doce.',
  published_at: '2026-12-15T04:00:00.000000Z',
  author: { id: 2, name: 'Ana Souza' },
  is_mine: false,
  rating: null,
  has_spoiler: false,
  subject: null,
  writing: { kind: 'reflection', mood: 'paz', source_label: null, entry_date: '2026-12-15' },
};

const spoilerReview: FeedItem = {
  id: 'r-1',
  type: 'series_review',
  title: 'Final chocante',
  body: 'O protagonista morre no último episódio.',
  published_at: '2026-12-14T04:00:00.000000Z',
  author: { id: 1, name: 'Luan Mendes' },
  is_mine: true,
  rating: 4.5,
  has_spoiler: true,
  subject: { title: 'Dark', subtitle: 'Baran bo Odar' },
  writing: null,
};

function response(data: FeedItem[]): FeedResponse {
  return { data, meta: { current_page: 1, per_page: 10, total: data.length, last_page: 1 } };
}

const stubs = {
  RouterLink: { template: '<a><slot /></a>' },
  StarRating: { props: ['modelValue'], template: '<div class="stars">{{ modelValue }}</div>' },
};

describe('CommunityView', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('lists public posts with author, subject and hides spoilers until asked', async () => {
    vi.mocked(feedApi.getFeed).mockResolvedValue(response([writing, spoilerReview]));

    const wrapper = mount(CommunityView, { global: { stubs } });
    await flushPromises();

    expect(feedApi.getFeed).toHaveBeenCalledWith({ type: 'all', page: 1, per_page: 10 });
    expect(wrapper.text()).toContain('Ana Souza');
    expect(wrapper.text()).toContain('Sobre paciência');
    expect(wrapper.text()).toContain('Dark');
    expect(wrapper.text()).toContain('(você)');

    // Spoiler escondido
    expect(wrapper.text()).not.toContain('O protagonista morre');
    const reveal = wrapper.findAll('button').find((b) => b.text().includes('Ver mesmo assim'));
    await reveal!.trigger('click');
    expect(wrapper.text()).toContain('O protagonista morre');
  });

  it('reloads the feed when a filter tab is chosen', async () => {
    vi.mocked(feedApi.getFeed).mockResolvedValue(response([writing]));

    const wrapper = mount(CommunityView, { global: { stubs } });
    await flushPromises();

    const tab = wrapper.findAll('[role="tab"]').find((b) => b.text() === 'Resenhas');
    await tab!.trigger('click');
    await flushPromises();

    expect(feedApi.getFeed).toHaveBeenLastCalledWith({ type: 'reviews', page: 1, per_page: 10 });
  });

  it('shows an empty state explaining how to publish', async () => {
    vi.mocked(feedApi.getFeed).mockResolvedValue(response([]));

    const wrapper = mount(CommunityView, { global: { stubs } });
    await flushPromises();

    expect(wrapper.text()).toContain('Nada público por aqui ainda');
  });

  it('renders post text as text, never as HTML', async () => {
    vi.mocked(feedApi.getFeed).mockResolvedValue(
      response([{ ...writing, title: '<img src=x onerror=alert(1)>', body: '<script>alert(1)</script>' }])
    );

    const wrapper = mount(CommunityView, { global: { stubs } });
    await flushPromises();

    expect(wrapper.find('img').exists()).toBe(false);
    expect(wrapper.find('script').exists()).toBe(false);
    expect(wrapper.text()).toContain('<img src=x onerror=alert(1)>');
  });
});
