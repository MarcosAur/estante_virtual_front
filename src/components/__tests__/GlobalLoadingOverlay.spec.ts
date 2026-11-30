import { mount } from '@vue/test-utils';
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { nextTick } from 'vue';
import GlobalLoadingOverlay from '../GlobalLoadingOverlay.vue';
import { useGlobalLoading, resetGlobalLoading } from '@/composables/useGlobalLoading';

describe('GlobalLoadingOverlay.vue', () => {
  beforeEach(() => {
    resetGlobalLoading();
  });

  afterEach(() => {
    resetGlobalLoading();
  });

  it('does not render overlay when no mutation is active', () => {
    const wrapper = mount(GlobalLoadingOverlay);
    expect(wrapper.find('[data-testid="global-loading-overlay"]').exists()).toBe(false);
  });

  it('renders blocking alertdialog overlay with message when loading is active', async () => {
    const { startGlobalLoading, stopGlobalLoading } = useGlobalLoading();
    const wrapper = mount(GlobalLoadingOverlay);

    startGlobalLoading('Salvando filme...');
    await nextTick();

    const overlay = wrapper.find('[data-testid="global-loading-overlay"]');
    expect(overlay.exists()).toBe(true);
    expect(overlay.attributes('role')).toBe('alertdialog');
    expect(overlay.attributes('aria-modal')).toBe('true');
    expect(overlay.attributes('aria-busy')).toBe('true');
    expect(overlay.text()).toContain('Salvando filme...');
    expect(overlay.text()).toContain('Nenhuma ação pode ser feita neste momento.');

    stopGlobalLoading();
    await nextTick();
    expect(wrapper.find('[data-testid="global-loading-overlay"]').exists()).toBe(false);
  });

  it('renders messages safely as plain text without HTML injection (XSS protection)', async () => {
    const { startGlobalLoading } = useGlobalLoading();
    const wrapper = mount(GlobalLoadingOverlay);

    startGlobalLoading('<img src=x onerror="alert(1)">');
    await nextTick();

    const overlay = wrapper.find('[data-testid="global-loading-overlay"]');
    expect(overlay.find('img').exists()).toBe(false);
    expect(overlay.text()).toContain('<img src=x onerror="alert(1)">');
  });

  it('blocks keyboard interactions while active and releases them when finished', async () => {
    const { startGlobalLoading, stopGlobalLoading } = useGlobalLoading();
    const wrapper = mount(GlobalLoadingOverlay);

    startGlobalLoading('Enviando pôster...');
    await nextTick();

    const blockedEvent = new KeyboardEvent('keydown', { key: 'Enter', cancelable: true });
    window.dispatchEvent(blockedEvent);
    expect(blockedEvent.defaultPrevented).toBe(true);

    stopGlobalLoading();
    await nextTick();

    const allowedEvent = new KeyboardEvent('keydown', { key: 'Enter', cancelable: true });
    window.dispatchEvent(allowedEvent);
    expect(allowedEvent.defaultPrevented).toBe(false);

    wrapper.unmount();
  });
});
