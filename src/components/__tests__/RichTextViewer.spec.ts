import { mount } from '@vue/test-utils';
import { describe, expect, it } from 'vitest';
import RichTextViewer from '../RichTextViewer.vue';

describe('RichTextViewer.vue', () => {
  it('renders plain text paragraphs properly', () => {
    const wrapper = mount(RichTextViewer, {
      props: {
        content: 'Minha resenha simples do livro.',
      },
    });

    expect(wrapper.text()).toContain('Minha resenha simples do livro.');
    expect(wrapper.find('p').exists()).toBe(true);
  });

  it('renders formatted elements (bold, italic, list)', () => {
    const wrapper = mount(RichTextViewer, {
      props: {
        content: 'Texto com **destaque** e lista:\n- Ponto A\n- Ponto B',
      },
    });

    expect(wrapper.find('strong').exists()).toBe(true);
    expect(wrapper.find('strong').text()).toBe('destaque');
    expect(wrapper.findAll('li').length).toBe(2);
  });

  it('safely neutralizes malicious XSS payload', () => {
    const wrapper = mount(RichTextViewer, {
      props: {
        content: '<script>alert("hacked")</script><img src="x" onerror="evil()">',
      },
    });

    // The script and img tags should be rendered as escaped text, not as DOM executable tags
    expect(wrapper.find('script').exists()).toBe(false);
    expect(wrapper.find('img').exists()).toBe(false);
    expect(wrapper.html()).toContain('&lt;script&gt;');
    expect(wrapper.html()).toContain('&lt;img');
  });

  it('applies line clamping styles when clampLines prop is provided', () => {
    const wrapper = mount(RichTextViewer, {
      props: {
        content: 'Um texto bem longo que deve ser cortado.',
        clampLines: 3,
      },
    });

    const el = wrapper.find('.rich-text-viewer').element as HTMLElement;
    expect(el.style.webkitLineClamp).toBe('3');
    expect(el.style.overflow).toBe('hidden');
  });
});
