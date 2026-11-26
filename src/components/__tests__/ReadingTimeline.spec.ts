import { mount } from '@vue/test-utils';
import { describe, expect, it } from 'vitest';
import ReadingTimeline from '../ReadingTimeline.vue';
import type { ReadingLog } from '@/types';

describe('ReadingTimeline.vue', () => {
  const sampleLogs: ReadingLog[] = [
    {
      id: 'log-1',
      book_id: 'book-1',
      previous_page: 0,
      current_page: 50,
      pages_read: 50,
      logged_at: '2026-11-01',
      created_at: '2026-11-01T10:00:00Z',
    },
    {
      id: 'log-2',
      book_id: 'book-1',
      previous_page: 50,
      current_page: 120,
      pages_read: 70,
      logged_at: '2026-11-10',
      created_at: '2026-11-10T15:00:00Z',
    },
  ];

  it('does not render if logs are empty', () => {
    const wrapper = mount(ReadingTimeline, {
      props: {
        logs: [],
        totalPages: 300,
      },
    });

    expect(wrapper.find('[data-testid="reading-timeline"]').exists()).toBe(false);
  });

  it('renders correct number of milestone points', () => {
    const wrapper = mount(ReadingTimeline, {
      props: {
        logs: sampleLogs,
        totalPages: 300,
        startedAt: '2026-11-01',
        finishedAt: '2026-11-20',
      },
    });

    expect(wrapper.find('[data-testid="reading-timeline"]').exists()).toBe(true);
    const points = wrapper.findAll('[data-testid="timeline-point"]');
    expect(points.length).toBe(2);
    expect(wrapper.text()).toContain('Roadmap de Leitura');
    expect(wrapper.text()).toContain('2 marcos');
  });

  it('opens tooltip when clicking a milestone point showing start and end pages', async () => {
    const wrapper = mount(ReadingTimeline, {
      props: {
        logs: sampleLogs,
        totalPages: 300,
        startedAt: '2026-11-01',
        finishedAt: '2026-11-20',
      },
    });

    // Tooltip should initially be closed
    expect(wrapper.find('[data-testid="timeline-tooltip"]').exists()).toBe(false);

    // Click the first point
    const points = wrapper.findAll('[data-testid="timeline-point"]');
    await points[0].trigger('click');

    // Tooltip should be visible
    const tooltip = wrapper.find('[data-testid="timeline-tooltip"]');
    expect(tooltip.exists()).toBe(true);
    expect(tooltip.text()).toContain('pág. 0');
    expect(tooltip.text()).toContain('pág. 50');
    expect(tooltip.text()).toContain('+50 págs');
    expect(tooltip.text()).toContain('17%'); // 50 / 300 = ~17%

    // Click again to close
    await points[0].trigger('click');
    expect(wrapper.find('[data-testid="timeline-tooltip"]').exists()).toBe(false);
  });

  it('shows second point info when clicked', async () => {
    const wrapper = mount(ReadingTimeline, {
      props: {
        logs: sampleLogs,
        totalPages: 300,
      },
    });

    const points = wrapper.findAll('[data-testid="timeline-point"]');
    await points[1].trigger('click');

    const tooltip = wrapper.find('[data-testid="timeline-tooltip"]');
    expect(tooltip.exists()).toBe(true);
    expect(tooltip.text()).toContain('pág. 50');
    expect(tooltip.text()).toContain('pág. 120');
    expect(tooltip.text()).toContain('+70 págs');
  });

  it('positions points proportionally to total book pages (e.g. 20 pages in 100 is at 20%)', () => {
    const wrapper = mount(ReadingTimeline, {
      props: {
        logs: [
          {
            id: 'log-percentage-test',
            book_id: 'book-1',
            previous_page: 0,
            current_page: 20,
            pages_read: 20,
            logged_at: '2026-11-01',
          },
        ],
        totalPages: 100,
      },
    });

    const pointContainers = wrapper.findAll('[data-testid="timeline-node"]');
    expect(pointContainers.length).toBe(1);
    expect(pointContainers[0].attributes('style')).toContain('left: 20%');
  });

  it('hides tooltip when mouse leaves the point', async () => {
    const wrapper = mount(ReadingTimeline, {
      props: {
        logs: sampleLogs,
        totalPages: 300,
      },
    });

    const points = wrapper.findAll('[data-testid="timeline-point"]');
    
    // Hovering opens tooltip
    await points[0].trigger('mouseenter');
    expect(wrapper.find('[data-testid="timeline-tooltip"]').exists()).toBe(true);

    // Mouse leave closes tooltip
    await points[0].trigger('mouseleave');
    expect(wrapper.find('[data-testid="timeline-tooltip"]').exists()).toBe(false);
  });
});
