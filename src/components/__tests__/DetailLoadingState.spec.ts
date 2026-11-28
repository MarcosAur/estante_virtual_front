import { mount } from '@vue/test-utils';
import { describe, expect, it, vi } from 'vitest';
import DetailLoadingState from '../DetailLoadingState.vue';

const mockBack = vi.fn();
const mockPush = vi.fn();

vi.mock('vue-router', () => ({
  useRouter: () => ({
    back: mockBack,
    push: mockPush,
  }),
}));

describe('DetailLoadingState.vue', () => {
  it('renders loading title and message', () => {
    const wrapper = mount(DetailLoadingState, {
      props: {
        title: 'Carregando detalhes do livro...',
        message: 'Buscando informações em segundo plano.',
      },
    });

    expect(wrapper.text()).toContain('Carregando detalhes do livro...');
    expect(wrapper.text()).toContain('Buscando informações em segundo plano.');
    expect(wrapper.text()).toContain('Voltar para a página anterior');
  });

  it('navigates back when back button is clicked', async () => {
    const wrapper = mount(DetailLoadingState, {
      props: {
        fallbackRoute: '/estante',
      },
    });

    const backButton = wrapper.find('button');
    await backButton.trigger('click');

    expect(mockBack).toHaveBeenCalled();
  });
});
