<script setup lang="ts">
import { ref, onMounted, computed, watch } from 'vue';
import { RouterLink } from 'vue-router';
import { reviewsApi } from '@/api/reviews';
import { movieReviewsApi } from '@/api/movieReviews';
import { seriesReviewsApi } from '@/api/seriesReviews';
import type { Review, MovieReview, SeriesReview, SeasonReview, PaginationMeta } from '@/types';
import StarRating from '@/components/StarRating.vue';
import RichTextViewer from '@/components/RichTextViewer.vue';
import PaginationControls from '@/components/PaginationControls.vue';
import VisibilityBadge from '@/components/VisibilityBadge.vue';
import { Star, AlertTriangle, ArrowRight, BookOpen, Film, Tv, Eye, EyeOff } from 'lucide-vue-next';

type CombinedReview = {
  type: 'book' | 'movie' | 'series' | 'season';
  id: string;
  rating: number;
  title: string | null;
  body: string | null;
  has_spoiler: boolean;
  is_public: boolean;
  created_at: string;
  targetId: string;
  targetTitle: string;
  targetSubtitle?: string | null;
};

const bookReviews = ref<Review[]>([]);
const movieReviews = ref<MovieReview[]>([]);
const seriesReviews = ref<SeriesReview[]>([]);
const seasonReviews = ref<SeasonReview[]>([]);
const activeFilter = ref<'all' | 'books' | 'movies' | 'series'>('all');
const loading = ref(false);
const revealedSpoilers = ref<Record<string, boolean>>({});

// Pagination state
const currentPage = ref(1);
const perPage = ref(10);

function toggleSpoiler(id: string, show: boolean) {
  revealedSpoilers.value[id] = show;
}

watch(activeFilter, () => {
  currentPage.value = 1;
});

onMounted(async () => {
  loading.value = true;
  try {
    const [bRes, mRes, srRes, ssRes] = await Promise.all([
      reviewsApi.getReviews({ per_page: 100 }).catch(() => ({ data: [] })),
      movieReviewsApi.getReviews({ per_page: 100 }).catch(() => ({ data: [] })),
      seriesReviewsApi.getReviews({ per_page: 100 }).catch(() => ({ data: [] })),
      seriesReviewsApi.getSeasonReviews({ per_page: 100 }).catch(() => ({ data: [] })),
    ]);
    bookReviews.value = bRes.data || [];
    movieReviews.value = mRes.data || [];
    seriesReviews.value = srRes.data || [];
    seasonReviews.value = ssRes.data || [];
  } finally {
    loading.value = false;
  }
});

const combinedReviews = computed<CombinedReview[]>(() => {
  const list: CombinedReview[] = [];

  if (activeFilter.value === 'all' || activeFilter.value === 'books') {
    bookReviews.value.forEach((r) => {
      list.push({
        type: 'book',
        id: `book-${r.id}`,
        rating: r.rating,
        title: r.title,
        body: r.body,
        has_spoiler: r.has_spoiler,
        is_public: r.is_public ?? false,
        created_at: r.created_at,
        targetId: r.book?.id || r.book_id,
        targetTitle: r.book?.title || 'Livro',
        targetSubtitle: r.book?.author,
      });
    });
  }

  if (activeFilter.value === 'all' || activeFilter.value === 'movies') {
    movieReviews.value.forEach((r) => {
      list.push({
        type: 'movie',
        id: `movie-${r.id}`,
        rating: r.rating,
        title: r.title,
        body: r.body,
        has_spoiler: r.has_spoiler,
        is_public: r.is_public ?? false,
        created_at: r.created_at,
        targetId: r.movie?.id || r.movie_id,
        targetTitle: r.movie?.title || 'Filme',
        targetSubtitle: r.movie?.director,
      });
    });
  }

  if (activeFilter.value === 'all' || activeFilter.value === 'series') {
    seriesReviews.value.forEach((r) => {
      list.push({
        type: 'series',
        id: `series-${r.id}`,
        rating: r.rating,
        title: r.title,
        body: r.body,
        has_spoiler: r.has_spoiler,
        is_public: r.is_public ?? false,
        created_at: r.created_at,
        targetId: r.series?.id || r.series_id,
        targetTitle: r.series?.title || 'Série',
        targetSubtitle: r.series?.director,
      });
    });

    seasonReviews.value.forEach((r) => {
      const seasonLabel = r.season
        ? `Temporada ${r.season.season_number}${r.season.title ? ` — ${r.season.title}` : ''}`
        : 'Temporada';
      list.push({
        type: 'season',
        id: `season-${r.id}`,
        rating: r.rating,
        title: r.title,
        body: r.body,
        has_spoiler: r.has_spoiler,
        is_public: r.is_public ?? false,
        created_at: r.created_at,
        targetId: r.season?.series_id || '',
        targetTitle: r.season?.series_title || 'Série',
        targetSubtitle: seasonLabel,
      });
    });
  }

  // Ordenar por data decrescente
  return list.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
});

const paginatedReviews = computed<CombinedReview[]>(() => {
  const start = (currentPage.value - 1) * perPage.value;
  return combinedReviews.value.slice(start, start + perPage.value);
});

const paginationMeta = computed<PaginationMeta>(() => {
  const total = combinedReviews.value.length;
  const last_page = Math.ceil(total / perPage.value) || 1;
  const from = total > 0 ? (currentPage.value - 1) * perPage.value + 1 : 0;
  const to = Math.min(currentPage.value * perPage.value, total);

  return {
    current_page: currentPage.value,
    last_page,
    per_page: perPage.value,
    total,
    from,
    to,
  };
});

function handlePageChange(newPage: number) {
  currentPage.value = newPage;
}

function handlePerPageChange(newPerPage: number) {
  perPage.value = newPerPage;
  currentPage.value = 1;
}
</script>

<template>
  <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
    <!-- Header -->
    <div class="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
      <div>
        <h1 class="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-[#f8fafc] tracking-tight">
          Minhas Resenhas
        </h1>
        <p class="text-sm text-slate-500 dark:text-[#94a3b8]">
          Todas as suas impressões e avaliações de livros, filmes e séries
        </p>
      </div>

      <!-- Filter tabs -->
      <div class="flex flex-wrap items-center gap-1.5 p-1 bg-white dark:bg-[#131b2e] rounded-xl border border-slate-200 dark:border-[#1e293b] text-xs font-semibold">
        <button
          type="button"
          @click="activeFilter = 'all'"
          :class="activeFilter === 'all' ? 'bg-emerald-600 text-white shadow-xs' : 'text-slate-600 dark:text-slate-300 hover:text-emerald-600'"
          class="px-3 py-1.5 rounded-lg transition-colors cursor-pointer"
        >
          Todas ({{ bookReviews.length + movieReviews.length + seriesReviews.length + seasonReviews.length }})
        </button>
        <button
          type="button"
          @click="activeFilter = 'books'"
          :class="activeFilter === 'books' ? 'bg-emerald-600 text-white shadow-xs' : 'text-slate-600 dark:text-slate-300 hover:text-emerald-600'"
          class="px-3 py-1.5 rounded-lg transition-colors cursor-pointer flex items-center gap-1.5"
        >
          <BookOpen class="w-3.5 h-3.5" />
          Livros ({{ bookReviews.length }})
        </button>
        <button
          type="button"
          @click="activeFilter = 'movies'"
          :class="activeFilter === 'movies' ? 'bg-emerald-600 text-white shadow-xs' : 'text-slate-600 dark:text-slate-300 hover:text-emerald-600'"
          class="px-3 py-1.5 rounded-lg transition-colors cursor-pointer flex items-center gap-1.5"
        >
          <Film class="w-3.5 h-3.5" />
          Filmes ({{ movieReviews.length }})
        </button>
        <button
          type="button"
          @click="activeFilter = 'series'"
          :class="activeFilter === 'series' ? 'bg-emerald-600 text-white shadow-xs' : 'text-slate-600 dark:text-slate-300 hover:text-emerald-600'"
          class="px-3 py-1.5 rounded-lg transition-colors cursor-pointer flex items-center gap-1.5"
        >
          <Tv class="w-3.5 h-3.5" />
          Séries ({{ seriesReviews.length + seasonReviews.length }})
        </button>
      </div>
    </div>

    <!-- Reviews listing -->
    <div v-if="loading" class="grid grid-cols-1 md:grid-cols-2 gap-4">
      <div v-for="i in 4" :key="i" class="animate-pulse bg-white dark:bg-[#131b2e] rounded-2xl p-6 h-48 border border-slate-200 dark:border-[#1e293b]"></div>
    </div>

    <div v-else-if="paginatedReviews.length > 0" class="space-y-6">
      <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div
          v-for="review in paginatedReviews"
          :key="review.id"
          class="bg-white dark:bg-[#131b2e] rounded-2xl p-6 border border-slate-200 dark:border-[#1e293b] shadow-xs flex flex-col justify-between space-y-4 hover:border-emerald-500/40 dark:hover:border-emerald-500/40 transition-colors"
        >
          <div class="space-y-3">
            <!-- Header: media title + rating -->
            <div class="flex items-start justify-between gap-4">
              <div>
                <div class="flex items-center gap-2">
                  <span
                    class="inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-bold rounded-md uppercase"
                    :class="
                      review.type === 'book'
                        ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                        : review.type === 'movie'
                          ? 'bg-sky-100 text-sky-800 dark:bg-sky-950/60 dark:text-sky-300'
                          : 'bg-teal-100 text-teal-800 dark:bg-teal-950/60 dark:text-teal-300'
                    "
                  >
                    <BookOpen v-if="review.type === 'book'" class="w-3 h-3" />
                    <Film v-else-if="review.type === 'movie'" class="w-3 h-3" />
                    <Tv v-else class="w-3 h-3" />
                    {{
                      review.type === 'book'
                        ? 'Livro'
                        : review.type === 'movie'
                          ? 'Filme'
                          : review.type === 'season'
                            ? 'Temporada'
                            : 'Série'
                    }}
                  </span>
                  <span class="text-xs text-slate-400">
                    {{ new Date(review.created_at).toLocaleDateString('pt-BR') }}
                  </span>
                  <VisibilityBadge v-if="review.is_public" :is-public="true" />
                </div>

                <RouterLink
                  :to="
                    review.type === 'book'
                      ? `/livros/${review.targetId}`
                      : review.type === 'movie'
                        ? `/filmes/${review.targetId}`
                        : `/series/${review.targetId}`
                  "
                  class="block text-base font-bold text-slate-900 dark:text-[#f8fafc] hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors mt-1"
                >
                  {{ review.targetTitle }}
                </RouterLink>
                <p v-if="review.targetSubtitle" class="text-xs text-slate-500 dark:text-[#94a3b8]">
                  {{ review.targetSubtitle }}
                </p>
              </div>

              <div class="shrink-0">
                <StarRating :model-value="review.rating" :readonly="true" size="sm" />
              </div>
            </div>

            <!-- Review Title -->
            <h4 v-if="review.title" class="font-semibold text-slate-800 dark:text-slate-200 text-sm">
              {{ review.title }}
            </h4>

            <!-- Review body or Spoiler blocker -->
            <div v-if="review.body">
              <div
                v-if="review.has_spoiler && !revealedSpoilers[review.id]"
                class="bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/40 rounded-xl p-3 flex items-center justify-between"
              >
                <div class="flex items-center gap-2 text-amber-800 dark:text-amber-300 text-xs font-medium">
                  <AlertTriangle class="w-4 h-4 shrink-0" />
                  <span>Esta resenha contém spoilers do enredo.</span>
                </div>
                <button
                  type="button"
                  @click="toggleSpoiler(review.id, true)"
                  class="text-xs font-bold text-amber-900 dark:text-amber-200 hover:underline flex items-center gap-1 cursor-pointer"
                >
                  <Eye class="w-3.5 h-3.5" />
                  Ver mesmo assim
                </button>
              </div>

              <div v-else class="relative space-y-2">
                <div class="text-xs sm:text-sm text-slate-600 dark:text-[#94a3b8] line-clamp-4">
                  <RichTextViewer :content="review.body" />
                </div>
                <button
                  v-if="review.has_spoiler"
                  type="button"
                  @click="toggleSpoiler(review.id, false)"
                  class="text-[11px] text-slate-400 hover:text-slate-600 flex items-center gap-1 cursor-pointer"
                >
                  <EyeOff class="w-3 h-3" />
                  Ocultar spoilers
                </button>
              </div>
            </div>
          </div>

          <!-- Bottom link -->
          <div class="pt-2 border-t border-slate-100 dark:border-[#1e293b] flex items-center justify-end">
            <RouterLink
              :to="
                review.type === 'book'
                  ? `/livros/${review.targetId}`
                  : review.type === 'movie'
                    ? `/filmes/${review.targetId}`
                    : `/series/${review.targetId}`
              "
              class="text-xs font-semibold text-emerald-600 dark:text-emerald-400 hover:underline flex items-center gap-1"
            >
              Ver detalhes
              <ArrowRight class="w-3.5 h-3.5" />
            </RouterLink>
          </div>
        </div>
      </div>

      <!-- Pagination Controls -->
      <PaginationControls
        :meta="paginationMeta"
        :per-page-options="[10, 20, 50, 100]"
        @update:page="handlePageChange"
        @update:per-page="handlePerPageChange"
      />
    </div>

    <!-- Empty state -->
    <div v-else class="bg-white dark:bg-[#131b2e] rounded-2xl p-12 border border-[#e2e8f0] dark:border-[#1e293b] text-center space-y-4 max-w-md mx-auto my-8 transition-colors duration-200">
      <div class="inline-flex items-center justify-center p-4 bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 rounded-2xl">
        <Star class="w-10 h-10" />
      </div>
      <div>
        <h3 class="text-lg font-bold text-slate-900 dark:text-[#f8fafc]">Nenhuma resenha encontrada</h3>
        <p class="text-sm text-slate-500 dark:text-[#94a3b8] mt-1">
          Ao terminar de ler um livro ou assistir um filme, registre suas avaliações e impressões.
        </p>
      </div>
      <div class="pt-2 flex justify-center gap-2">
        <RouterLink
          to="/estante"
          class="inline-flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white font-medium px-4 py-2 rounded-lg text-sm"
        >
          Livros
        </RouterLink>
        <RouterLink
          to="/filmes"
          class="inline-flex items-center gap-2 bg-sky-600 hover:bg-sky-700 text-white font-medium px-4 py-2 rounded-lg text-sm"
        >
          Filmes
        </RouterLink>
      </div>
    </div>
  </div>
</template>
