import { defineStore } from 'pinia';
import { ref } from 'vue';
import { booksApi, type BookFilterParams } from '@/api/books';
import type { Book, PaginationMeta } from '@/types';

export const useBooksStore = defineStore('books', () => {
  const books = ref<Book[]>([]);
  const currentBook = ref<Book | null>(null);
  const loading = ref(false);
  const meta = ref<PaginationMeta | null>(null);
  const isLoaded = ref(false);
  const lastQueryKey = ref('');

  // In-memory cache for fast show page access and zero-request back navigation
  const bookCache = ref<Map<string, Book>>(new Map());

  async function fetchBooks(params?: BookFilterParams, force = false) {
    const queryKey = JSON.stringify(params || {});
    if (!force && isLoaded.value && lastQueryKey.value === queryKey && books.value.length > 0) {
      // Reutiliza dados em memória sem refazer a requisição
      return { data: books.value, meta: meta.value };
    }

    loading.value = true;
    try {
      const res = await booksApi.getBooks(params);
      books.value = res.data;
      meta.value = res.meta || null;
      lastQueryKey.value = queryKey;
      isLoaded.value = true;

      // Alimenta o cache com os livros retornados
      res.data.forEach((b) => {
        bookCache.value.set(b.id, { ...(bookCache.value.get(b.id) || {}), ...b });
      });

      return res;
    } finally {
      loading.value = false;
    }
  }

  async function fetchBook(id: string, options: { background?: boolean } = { background: true }) {
    // 1. Verificar se já temos em cache
    const cached = bookCache.value.get(id) || books.value.find((b) => b.id === id);

    if (cached) {
      currentBook.value = cached;

      // Se solicitado background fetch, busca detalhes complementares em segundo plano
      if (options.background) {
        booksApi.getBook(id).then((fresh) => {
          bookCache.value.set(id, fresh);
          if (currentBook.value?.id === id) {
            currentBook.value = fresh;
          }
        }).catch(() => {});
      }
      return cached;
    }

    // 2. Se não estiver no cache, carrega com estado de loading
    loading.value = true;
    try {
      const book = await booksApi.getBook(id);
      currentBook.value = book;
      bookCache.value.set(id, book);
      return book;
    } finally {
      loading.value = false;
    }
  }

  async function createBook(payload: Partial<Book> & { tag_ids?: string[] }) {
    loading.value = true;
    try {
      const newBook = await booksApi.createBook(payload);
      books.value.unshift(newBook);
      bookCache.value.set(newBook.id, newBook);
      isLoaded.value = false; // Invalida para refletir nos filtros
      return newBook;
    } finally {
      loading.value = false;
    }
  }

  async function updateBook(id: string, payload: Partial<Book> & { tag_ids?: string[] }) {
    loading.value = true;
    try {
      const updated = await booksApi.updateBook(id, payload);
      const index = books.value.findIndex((b) => b.id === id);
      if (index !== -1) {
        books.value[index] = updated;
      }
      if (currentBook.value?.id === id) {
        currentBook.value = updated;
      }
      bookCache.value.set(id, updated);
      return updated;
    } finally {
      loading.value = false;
    }
  }

  async function deleteBook(id: string) {
    loading.value = true;
    try {
      await booksApi.deleteBook(id);
      books.value = books.value.filter((b) => b.id !== id);
      bookCache.value.delete(id);
      if (currentBook.value?.id === id) {
        currentBook.value = null;
      }
      isLoaded.value = false;
    } finally {
      loading.value = false;
    }
  }

  async function updateProgress(id: string, data: { current_page: number; status?: string; finished_at?: string }) {
    const updated = await booksApi.updateProgress(id, data);
    const index = books.value.findIndex((b) => b.id === id);
    if (index !== -1) {
      books.value[index] = updated;
    }
    if (currentBook.value?.id === id) {
      currentBook.value = updated;
    }
    bookCache.value.set(id, updated);
    return updated;
  }

  async function uploadCover(id: string, file: File) {
    const updated = await booksApi.uploadCover(id, file);
    const index = books.value.findIndex((b) => b.id === id);
    if (index !== -1) {
      books.value[index] = updated;
    }
    if (currentBook.value?.id === id) {
      currentBook.value = updated;
    }
    bookCache.value.set(id, updated);
    return updated;
  }

  async function deleteCover(id: string) {
    const updated = await booksApi.deleteCover(id);
    const index = books.value.findIndex((b) => b.id === id);
    if (index !== -1) {
      books.value[index] = updated;
    }
    if (currentBook.value?.id === id) {
      currentBook.value = updated;
    }
    bookCache.value.set(id, updated);
    return updated;
  }

  function resetState() {
    books.value = [];
    currentBook.value = null;
    meta.value = null;
    loading.value = false;
    isLoaded.value = false;
    lastQueryKey.value = '';
    bookCache.value.clear();
  }

  const reset = resetState;

  return {
    books,
    currentBook,
    loading,
    meta,
    isLoaded,
    fetchBooks,
    fetchBook,
    createBook,
    updateBook,
    deleteBook,
    updateProgress,
    uploadCover,
    deleteCover,
    reset,
    resetState,
  };
});
