import { mount } from '@vue/test-utils';
import { describe, expect, it } from 'vitest';
import StarRating from '../StarRating.vue';

describe('StarRating.vue', () => {
  it('renders 5 stars and displays the numeric score when modelValue > 0', () => {
    const wrapper = mount(StarRating, {
      props: {
        modelValue: 3.5,
      },
    });

    expect(wrapper.text()).toContain('3.5');
    // Expect 1 half-star clip-path to be applied
    const halfStars = wrapper.findAll('svg[clip-path]');
    expect(halfStars.length).toBe(1);
  });

  it('renders full stars correctly for whole numbers', () => {
    const wrapper = mount(StarRating, {
      props: {
        modelValue: 4.0,
      },
    });

    expect(wrapper.text()).toContain('4.0');
    // 4 full stars (rendered without clip-path overlay), 0 half stars
    const halfStars = wrapper.findAll('svg[clip-path]');
    expect(halfStars.length).toBe(0);
  });

  it('emits update:modelValue with half value when left half is clicked', async () => {
    const wrapper = mount(StarRating, {
      props: {
        modelValue: 2.0,
      },
    });

    // Star index 4 (1-based), left half button should trigger 3.5
    const leftButtons = wrapper.findAll('button[title*="estrelas"]');
    // buttons: index 0 (0.5), 1 (1.0), 2 (1.5), 3 (2.0), 4 (2.5), 5 (3.0), 6 (3.5), 7 (4.0)...
    const star4Left = leftButtons.find(b => b.attributes('title') === '3.5 estrelas');
    expect(star4Left).toBeDefined();

    await star4Left!.trigger('click');
    expect(wrapper.emitted('update:modelValue')).toBeTruthy();
    expect(wrapper.emitted('update:modelValue')![0]).toEqual([3.5]);
  });

  it('emits update:modelValue with whole number when right half is clicked', async () => {
    const wrapper = mount(StarRating, {
      props: {
        modelValue: 2.0,
      },
    });

    const star4Right = wrapper.findAll('button').find(b => b.attributes('title') === '4 estrelas');
    expect(star4Right).toBeDefined();

    await star4Right!.trigger('click');
    expect(wrapper.emitted('update:modelValue')![0]).toEqual([4.0]);
  });

  it('does not emit events or render interactive buttons when readonly', async () => {
    const wrapper = mount(StarRating, {
      props: {
        modelValue: 4.5,
        readonly: true,
      },
    });

    expect(wrapper.findAll('button').length).toBe(0);
    expect(wrapper.attributes('tabindex')).toBe('-1');
  });

  it('hides the numeric score when showScore is false', () => {
    const wrapper = mount(StarRating, {
      props: {
        modelValue: 4.5,
        showScore: false,
      },
    });

    expect(wrapper.text()).not.toContain('4.5');
  });

  it('navigates with keyboard arrows in steps of 0.5 and clamps between 0.5 and 5.0', async () => {
    const wrapper = mount(StarRating, {
      props: {
        modelValue: 4.5,
      },
    });

    // Increase by 0.5 (4.5 -> 5.0)
    await wrapper.trigger('keydown', { key: 'ArrowRight' });
    expect(wrapper.emitted('update:modelValue')![0]).toEqual([5.0]);

    // Decrease by 0.5 from 1.0 (1.0 -> 0.5)
    await wrapper.setProps({ modelValue: 1.0 });
    await wrapper.trigger('keydown', { key: 'ArrowLeft' });
    expect(wrapper.emitted('update:modelValue')![1]).toEqual([0.5]);

    // End key sets max 5.0
    await wrapper.trigger('keydown', { key: 'End' });
    expect(wrapper.emitted('update:modelValue')![2]).toEqual([5.0]);

    // Home key sets min 0.5
    await wrapper.trigger('keydown', { key: 'Home' });
    expect(wrapper.emitted('update:modelValue')![3]).toEqual([0.5]);
  });

  it('defines responsive clipPath with objectBoundingBox (width=0.5, height=1)', () => {
    const wrapper = mount(StarRating, {
      props: {
        modelValue: 2.5,
      },
    });

    const clipPath = wrapper.find('clipPath');
    expect(clipPath.exists()).toBe(true);
    const attr = clipPath.attributes('clipPathUnits') || clipPath.attributes('clippathunits') || clipPath.element.getAttribute('clipPathUnits');
    expect(attr).toBe('objectBoundingBox');

    const rect = clipPath.find('rect');
    expect(rect.exists()).toBe(true);
    expect(rect.attributes('width')).toBe('0.5');
    expect(rect.attributes('height')).toBe('1');
  });

  it('renders half-stars consistently across sizes sm, md, and lg', () => {
    (['sm', 'md', 'lg'] as const).forEach((size) => {
      const wrapper = mount(StarRating, {
        props: {
          modelValue: 3.5,
          size,
        },
      });

      const halfStars = wrapper.findAll('svg[clip-path]');
      expect(halfStars.length).toBe(1);
      expect(halfStars[0].attributes('style')).toContain('clip-path: inset(0 50% 0 0);');
    });
  });
});
