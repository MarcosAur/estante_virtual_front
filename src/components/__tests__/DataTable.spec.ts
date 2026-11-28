import { mount } from '@vue/test-utils';
import { describe, expect, it } from 'vitest';
import DataTable from '../DataTable.vue';

describe('DataTable.vue', () => {
  const columns = [
    { key: 'title', label: 'Título' },
    { key: 'author', label: 'Autor' },
  ];

  const items = [
    { id: '1', title: 'Dom Casmurro', author: 'Machado de Assis' },
    { id: '2', title: 'O Alquimista', author: 'Paulo Coelho' },
  ];

  const meta = {
    current_page: 1,
    last_page: 3,
    per_page: 10,
    total: 25,
    from: 1,
    to: 10,
  };

  it('renders columns and data rows correctly', () => {
    const wrapper = mount(DataTable, {
      props: {
        columns,
        items,
        meta,
      },
    });

    expect(wrapper.text()).toContain('Título');
    expect(wrapper.text()).toContain('Autor');
    expect(wrapper.text()).toContain('Dom Casmurro');
    expect(wrapper.text()).toContain('Machado de Assis');
    expect(wrapper.text()).toContain('O Alquimista');
  });

  it('shows empty state when items array is empty', () => {
    const wrapper = mount(DataTable, {
      props: {
        columns,
        items: [],
        emptyTitle: 'Nenhum livro encontrado',
      },
    });

    expect(wrapper.text()).toContain('Nenhum livro encontrado');
  });

  it('displays pagination information correctly', () => {
    const wrapper = mount(DataTable, {
      props: {
        columns,
        items,
        meta,
      },
    });

    expect(wrapper.text()).toContain('Mostrando 1 a 10 de 25 registros');
    expect(wrapper.text()).toContain('Itens por página:');
  });

  it('emits update:page when page button is clicked', async () => {
    const wrapper = mount(DataTable, {
      props: {
        columns,
        items,
        meta,
      },
    });

    const pageButtons = wrapper.findAll('button');
    // Find button for page 2
    const page2Button = pageButtons.find((btn) => btn.text() === '2');
    expect(page2Button).toBeDefined();

    await page2Button?.trigger('click');
    expect(wrapper.emitted('update:page')).toBeTruthy();
    expect(wrapper.emitted('update:page')?.[0]).toEqual([2]);
  });

  it('emits update:perPage when select value changes', async () => {
    const wrapper = mount(DataTable, {
      props: {
        columns,
        items,
        meta,
        perPageOptions: [10, 20, 50, 100],
      },
    });

    const select = wrapper.find('select');
    expect(select.exists()).toBe(true);

    await select.setValue('20');
    expect(wrapper.emitted('update:perPage')).toBeTruthy();
    expect(wrapper.emitted('update:perPage')?.[0]).toEqual([20]);
  });
});
