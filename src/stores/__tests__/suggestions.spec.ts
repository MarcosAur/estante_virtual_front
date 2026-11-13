import { describe, it, expect, beforeEach, vi } from 'vitest';
import { setActivePinia, createPinia } from 'pinia';
import { useSuggestionsStore } from '../suggestions';
import { suggestionsApi } from '@/api/suggestions';

vi.mock('@/api/suggestions', () => ({
  suggestionsApi: {
    getLatest: vi.fn(),
    generate: vi.fn(),
    importItem: vi.fn(),
    batchImport: vi.fn(),
    rejectItem: vi.fn(),
  },
}));

describe('useSuggestionsStore', () => {
  beforeEach(() => {
    setActivePinia(createPinia());
    vi.clearAllMocks();
  });

  it('generates suggestions with streaming services and updates store state', async () => {
    const store = useSuggestionsStore();
    const mockData: any = {
      id: 'sug-1',
      type: 'movie',
      prompt: 'Filme sci-fi',
      model: 'google/gemini-3.5-flash',
      streaming_services: ['Netflix', 'Prime Video'],
      media: [
        { id: 'm-1', title: 'Interestelar', status: 'suggested' },
        { id: 'm-2', title: 'A Chegada', status: 'suggested' },
      ],
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    vi.mocked(suggestionsApi.generate).mockResolvedValue(mockData);

    const result = await store.generate('movie', 'Filme sci-fi', true, ['Netflix', 'Prime Video']);

    expect(suggestionsApi.generate).toHaveBeenCalledWith({
      type: 'movie',
      prompt: 'Filme sci-fi',
      use_history: true,
      streaming_services: ['Netflix', 'Prime Video'],
    });

    expect(result).toEqual(mockData);
    expect(store.currentSuggestion?.media.length).toBe(2);
  });

  it('rejects an item and removes it from the current suggestion state', async () => {
    const store = useSuggestionsStore();
    store.currentType = 'movie';
    store.movieSuggestion = {
      id: 'sug-1',
      type: 'movie',
      prompt: 'Filme sci-fi',
      model: 'google/gemini-3.5-flash',
      media: [
        { id: 'm-1', title: 'Interestelar', status: 'suggested' },
        { id: 'm-2', title: 'A Chegada', status: 'suggested' },
      ],
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    } as any;

    vi.mocked(suggestionsApi.rejectItem).mockResolvedValue({ message: 'OK' });

    await store.rejectSingleItem('m-1');

    expect(suggestionsApi.rejectItem).toHaveBeenCalledWith('m-1');
    expect(store.currentSuggestion?.media.length).toBe(1);
    expect(store.currentSuggestion?.media[0].id).toBe('m-2');
  });
});
