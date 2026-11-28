import { defineStore } from 'pinia';
import { ref } from 'vue';
import { moviesApi, type MovieFilterParams } from '@/api/movies';
import type { Movie, MovieStatus, PaginationMeta } from '@/types';

export const useMoviesStore = defineStore('movies', () => {
  const movies = ref<Movie[]>([]);
  const currentMovie = ref<Movie | null>(null);
  const loading = ref(false);
  const meta = ref<PaginationMeta | null>(null);
  const isLoaded = ref(false);
  const lastQueryKey = ref('');

  // In-memory cache for show details and zero-request back navigation
  const movieCache = ref<Map<string, Movie>>(new Map());

  async function fetchMovies(params?: MovieFilterParams, force = false) {
    const queryKey = JSON.stringify(params || {});
    if (!force && isLoaded.value && lastQueryKey.value === queryKey && movies.value.length > 0) {
      return { data: movies.value, meta: meta.value };
    }

    loading.value = true;
    try {
      const res = await moviesApi.getMovies(params);
      movies.value = res.data;
      meta.value = res.meta || null;
      lastQueryKey.value = queryKey;
      isLoaded.value = true;

      res.data.forEach((m) => {
        movieCache.value.set(m.id, { ...(movieCache.value.get(m.id) || {}), ...m });
      });

      return res;
    } finally {
      loading.value = false;
    }
  }

  async function fetchMovie(id: string, options: { background?: boolean } = { background: true }) {
    const cached = movieCache.value.get(id) || movies.value.find((m) => m.id === id);

    if (cached) {
      currentMovie.value = cached;

      if (options.background) {
        moviesApi.getMovie(id).then((fresh) => {
          movieCache.value.set(id, fresh);
          if (currentMovie.value?.id === id) {
            currentMovie.value = fresh;
          }
        }).catch(() => {});
      }
      return cached;
    }

    loading.value = true;
    try {
      const movie = await moviesApi.getMovie(id);
      currentMovie.value = movie;
      movieCache.value.set(id, movie);
      return movie;
    } finally {
      loading.value = false;
    }
  }

  async function createMovie(payload: Partial<Movie> & { tag_ids?: string[]; poster?: File; poster_url?: string }) {
    loading.value = true;
    try {
      const newMovie = await moviesApi.createMovie(payload);
      movies.value.unshift(newMovie);
      movieCache.value.set(newMovie.id, newMovie);
      isLoaded.value = false;
      return newMovie;
    } finally {
      loading.value = false;
    }
  }

  async function updateMovie(id: string, payload: Partial<Movie> & { tag_ids?: string[]; poster?: File; poster_url?: string }) {
    loading.value = true;
    try {
      const updated = await moviesApi.updateMovie(id, payload);
      const index = movies.value.findIndex((m) => m.id === id);
      if (index !== -1) {
        movies.value[index] = updated;
      }
      if (currentMovie.value?.id === id) {
        currentMovie.value = updated;
      }
      movieCache.value.set(id, updated);
      return updated;
    } finally {
      loading.value = false;
    }
  }

  async function deleteMovie(id: string) {
    loading.value = true;
    try {
      await moviesApi.deleteMovie(id);
      movies.value = movies.value.filter((m) => m.id !== id);
      movieCache.value.delete(id);
      if (currentMovie.value?.id === id) {
        currentMovie.value = null;
      }
      isLoaded.value = false;
    } finally {
      loading.value = false;
    }
  }

  async function updateStatus(id: string, data: { status: MovieStatus; watched_at?: string }) {
    const updated = await moviesApi.updateStatus(id, data);
    const index = movies.value.findIndex((m) => m.id === id);
    if (index !== -1) {
      movies.value[index] = updated;
    }
    if (currentMovie.value?.id === id) {
      currentMovie.value = updated;
    }
    movieCache.value.set(id, updated);
    return updated;
  }

  async function uploadPoster(id: string, file: File) {
    const updated = await moviesApi.uploadPoster(id, file);
    const index = movies.value.findIndex((m) => m.id === id);
    if (index !== -1) {
      movies.value[index] = updated;
    }
    if (currentMovie.value?.id === id) {
      currentMovie.value = updated;
    }
    movieCache.value.set(id, updated);
    return updated;
  }

  async function deletePoster(id: string) {
    const updated = await moviesApi.deletePoster(id);
    const index = movies.value.findIndex((m) => m.id === id);
    if (index !== -1) {
      movies.value[index] = updated;
    }
    if (currentMovie.value?.id === id) {
      currentMovie.value = updated;
    }
    movieCache.value.set(id, updated);
    return updated;
  }

  function resetState() {
    movies.value = [];
    currentMovie.value = null;
    meta.value = null;
    loading.value = false;
    isLoaded.value = false;
    lastQueryKey.value = '';
    movieCache.value.clear();
  }

  const reset = resetState;

  return {
    movies,
    currentMovie,
    loading,
    meta,
    isLoaded,
    fetchMovies,
    fetchMovie,
    createMovie,
    updateMovie,
    deleteMovie,
    updateStatus,
    uploadPoster,
    deletePoster,
    reset,
    resetState,
  };
});
