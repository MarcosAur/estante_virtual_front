import { mount } from '@vue/test-utils';
import { describe, expect, it } from 'vitest';
import RichTextEditor from '../RichTextEditor.vue';

describe('RichTextEditor.vue', () => {
  it('renders textarea with modelValue and placeholder', () => {
    const wrapper = mount(RichTextEditor, {
      props: {
        modelValue: 'Texto inicial',
        placeholder: 'Digite sua resenha...',
      },
    });

    const textarea = wrapper.find('textarea');
    expect(textarea.exists()).toBe(true);
    expect(textarea.element.value).toBe('Texto inicial');
    expect(textarea.attributes('placeholder')).toBe('Digite sua resenha...');
  });

  it('emits update:modelValue on textarea input', async () => {
    const wrapper = mount(RichTextEditor, {
      props: {
        modelValue: '',
      },
    });

    const textarea = wrapper.find('textarea');
    await textarea.setValue('Nova resenha digitada');

    expect(wrapper.emitted('update:modelValue')).toBeTruthy();
    expect(wrapper.emitted('update:modelValue')![0]).toEqual(['Nova resenha digitada']);
  });

  it('inserts bold formatting on bold button click', async () => {
    const wrapper = mount(RichTextEditor, {
      props: {
        modelValue: '',
      },
    });

    const btnBold = wrapper.find('[data-testid="btn-bold"]');
    expect(btnBold.exists()).toBe(true);
    await btnBold.trigger('click');

    expect(wrapper.emitted('update:modelValue')).toBeTruthy();
    expect(wrapper.emitted('update:modelValue')![0]).toEqual(['**negrito**']);
  });

  it('inserts unordered list prefix on list button click', async () => {
    const wrapper = mount(RichTextEditor, {
      props: {
        modelValue: '',
      },
    });

    const btnUl = wrapper.find('[data-testid="btn-ul"]');
    expect(btnUl.exists()).toBe(true);
    await btnUl.trigger('click');

    expect(wrapper.emitted('update:modelValue')).toBeTruthy();
    expect(wrapper.emitted('update:modelValue')![0]).toEqual(['- Item da lista']);
  });

  it('toggles preview mode when preview button is clicked', async () => {
    const wrapper = mount(RichTextEditor, {
      props: {
        modelValue: '**Texto de teste**',
      },
    });

    expect(wrapper.find('textarea').exists()).toBe(true);
    expect(wrapper.find('[data-testid="preview-container"]').exists()).toBe(false);

    const toggleBtn = wrapper.find('[data-testid="btn-preview-toggle"]');
    await toggleBtn.trigger('click');

    expect(wrapper.find('textarea').exists()).toBe(false);
    expect(wrapper.find('[data-testid="preview-container"]').exists()).toBe(true);
    expect(wrapper.find('strong').text()).toBe('Texto de teste');

    // Toggle back to editor
    await toggleBtn.trigger('click');
    expect(wrapper.find('textarea').exists()).toBe(true);
  });
});
