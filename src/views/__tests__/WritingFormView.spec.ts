import { mount } from '@vue/test-utils';
import { describe, expect, it, vi, beforeEach } from 'vitest';
import { createPinia, setActivePinia } from 'pinia';
import WritingFormView from '../WritingFormView.vue';
import { useWritingsStore } from '@/stores/writings';

vi.mock('@/api/tags', () => ({
  tagsApi: {
    getTags: vi.fn().mockResolvedValue([
      { id: 'tag-1', name: 'filosofia', user_id: 'user-1' },
      { id: 'tag-2', name: 'estudos', user_id: 'user-1' },
    ]),
    createTag: vi.fn().mockImplementation(async ({ name }) => ({
      id: 'tag-new',
      name,
      user_id: 'user-1',
    })),
  },
}));

vi.mock('vue-router', () => ({
  useRoute: vi.fn(() => ({
    params: {},
    query: {},
  })),
  useRouter: vi.fn(() => ({
    push: vi.fn(),
  })),
  RouterLink: {
    props: ['to'],
    template: '<a :href="to"><slot /></a>',
  },
}));

describe('WritingFormView.vue - Responsiveness and Functionality', () => {
  beforeEach(() => {
    setActivePinia(createPinia());
    vi.clearAllMocks();
  });

  it('renders with standard responsive outer padding and inset (sangria)', async () => {
    const wrapper = mount(WritingFormView, {
      global: {
        stubs: {
          RouterLink: {
            props: ['to'],
            template: '<a :href="to"><slot /></a>',
          },
        },
      },
    });

    await new Promise((r) => setTimeout(r, 10));

    // Outer container has responsive gutters / sangria
    const outerContainer = wrapper.find('div.max-w-3xl');
    expect(outerContainer.exists()).toBe(true);
    expect(outerContainer.classes()).toContain('px-4');
    expect(outerContainer.classes()).toContain('sm:px-6');
    expect(outerContainer.classes()).toContain('lg:px-8');

    // Bottom action buttons container is responsive
    const borderDivs = wrapper.findAll('form div.border-t');
    const buttonRow = borderDivs[borderDivs.length - 1];
    expect(buttonRow.exists()).toBe(true);
    expect(buttonRow.classes()).toContain('flex-col-reverse');
    expect(buttonRow.classes()).toContain('sm:flex-row');

    // Action buttons have responsive sizing (w-full sm:w-auto)
    const submitBtn = wrapper.find('button[type="submit"]');
    expect(submitBtn.exists()).toBe(true);
    expect(submitBtn.classes()).toContain('w-full');
    expect(submitBtn.classes()).toContain('sm:w-auto');
  });

  it('disables submit button when body is empty and enables when filled', async () => {
    const wrapper = mount(WritingFormView, {
      global: {
        stubs: {
          RouterLink: {
            props: ['to'],
            template: '<a :href="to"><slot /></a>',
          },
        },
      },
    });

    await new Promise((r) => setTimeout(r, 10));

    const submitBtn = wrapper.find('button[type="submit"]');
    expect((submitBtn.element as HTMLButtonElement).disabled).toBe(true);

    const textarea = wrapper.find('textarea');
    const sampleText = 'Reflexão do dia sobre arquitetura limpa.';
    await textarea.setValue(sampleText);

    expect((submitBtn.element as HTMLButtonElement).disabled).toBe(false);
    expect(wrapper.text()).toContain(`${sampleText.length} / 20.000 caracteres`);
  });

  it('allows selecting writing kinds', async () => {
    const wrapper = mount(WritingFormView, {
      global: {
        stubs: {
          RouterLink: {
            props: ['to'],
            template: '<a :href="to"><slot /></a>',
          },
        },
      },
    });

    await new Promise((r) => setTimeout(r, 10));

    const kindButtons = wrapper.findAll('button[type="button"]');
    // Click on "Leitura" option
    const leituraBtn = kindButtons.find((btn) => btn.text().includes('Leitura'));
    expect(leituraBtn).toBeDefined();
    await leituraBtn?.trigger('click');

    expect(leituraBtn?.classes()).toContain('border-emerald-500');
  });

  it('submits valid entry with sanitized payload', async () => {
    const writingsStore = useWritingsStore();
    const createSpy = vi.spyOn(writingsStore, 'createWriting').mockResolvedValue({
      id: 'entry-123',
      kind: 'reflection',
      title: 'Título de teste',
      body: 'Texto da reflexão',
      source_label: null,
      mood: null,
      entry_date: '2026-11-25',
      created_at: '2026-11-25T00:00:00Z',
      updated_at: '2026-11-25T00:00:00Z',
    });

    const wrapper = mount(WritingFormView, {
      global: {
        stubs: {
          RouterLink: {
            props: ['to'],
            template: '<a :href="to"><slot /></a>',
          },
        },
      },
    });

    await new Promise((r) => setTimeout(r, 10));

    const textarea = wrapper.find('textarea');
    await textarea.setValue('Texto da reflexão');

    const form = wrapper.find('form');
    await form.trigger('submit.prevent');

    expect(createSpy).toHaveBeenCalledTimes(1);
    expect(createSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        kind: 'reflection',
        body: 'Texto da reflexão',
      })
    );
  });
});
