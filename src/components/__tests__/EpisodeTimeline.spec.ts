import { mount } from '@vue/test-utils';
import { describe, expect, it } from 'vitest';
import EpisodeTimeline from '../EpisodeTimeline.vue';
import type { EpisodeLog } from '@/types';

describe('EpisodeTimeline.vue', () => {
  const sampleLogs: EpisodeLog[] = [
    {
      id: 'log-1',
      series_id: 's-1',
      season_id: 'sn-1',
      previous_episode: 0,
      current_episode: 3,
      episodes_watched: 3,
      logged_at: '2026-12-01',
    },
    {
      id: 'log-2',
      series_id: 's-1',
      season_id: 'sn-1',
      previous_episode: 3,
      current_episode: 8,
      episodes_watched: 5,
      logged_at: '2026-12-05',
    },
  ];

  it('renders timeline nodes proportionally and shows tooltip details on click', async () => {
    const wrapper = mount(EpisodeTimeline, {
      props: {
        logs: sampleLogs,
        totalEpisodes: 10,
        startedAt: '2026-12-01',
      },
    });

    expect(wrapper.text()).toContain('Roadmap de Episódios');
    expect(wrapper.text()).toContain('2 marcos');

    const points = wrapper.findAll('[data-testid="timeline-point"]');
    expect(points.length).toBe(2);

    await points[0].trigger('click');
    const tooltip = wrapper.find('[data-testid="timeline-tooltip"]');
    expect(tooltip.exists()).toBe(true);
    expect(tooltip.text()).toContain('ep. 0');
    expect(tooltip.text()).toContain('ep. 3');
    expect(tooltip.text()).toContain('+3 eps');
    expect(tooltip.text()).toContain('30%');
  });
});
