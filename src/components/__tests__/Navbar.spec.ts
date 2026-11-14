import { mount } from '@vue/test-utils';
import { describe, expect, it, beforeEach } from 'vitest';
import { createPinia, setActivePinia } from 'pinia';
import Navbar from '../Navbar.vue';

describe('Navbar.vue - Branding EDITH', () => {
  beforeEach(() => {
    setActivePinia(createPinia());
  });

  it('renders the brand title as EDITH', () => {
    const wrapper = mount(Navbar, {
      global: {
        stubs: {
          RouterLink: {
            template: '<a><slot /></a>',
          },
        },
      },
    });

    expect(wrapper.text()).toContain('EDITH');
    expect(wrapper.text()).not.toContain('BookTrack');
  });
});
