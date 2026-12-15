<script setup lang="ts">
import { ref, computed, watch, onMounted } from 'vue';
import { RouterLink } from 'vue-router';
import { feedApi } from '@/api/feed';
import StarRating from '@/components/StarRating.vue';
import RichTextViewer from '@/components/RichTextViewer.vue';
import PaginationControls from '@/components/PaginationControls.vue';
import type { FeedFilter, FeedItem, FeedItemType, PaginationMeta, WritingKind } from '@/types';
import {
  Users,
  BookOpen,
  Film,
  Tv,
  Feather,
  AlertTriangle,
  Eye,
  EyeOff,
  Globe,
  ChevronDown,
  ChevronUp,
} from 'lucide-vue-next';

/**
 * Comunidade: posts públicos (escritas e resenhas) de todos os usuários.
 * Só aparecem aqui os posts marcados como "Público".
 */

const items = ref<FeedItem[]>([]);
const meta = ref<PaginationMeta | null>(null);
const loading = ref(false);
const error = ref('');
const activeFilter = ref<FeedFilter>('all');
const currentPage = ref(1);
const perPage = ref(10);
const revealedSpoilers = ref<Record<string, boolean>>({});
const expanded = ref<Record<string, boolean>>({});

const filters: { value: FeedFilter; label: string }[] = [
  { value: 'all', label: 'Tudo' },
  { value: 'writings', label: 'Escritas' },
  { value: 'reviews', label: 'Resenhas' },
];

const typeConfig: Record<FeedItemType, { label: string; icon: typeof BookOpen; badge: string }> = {
  writing: {
    label: 'Escrita',
    icon: Feather,
    badge: 'bg-violet-50 dark:bg-violet-950/40 text-violet-700 dark:text-violet-300 border-violet-200 dark:border-violet-800/40',
  },
  book_review: {
    label: 'Livro',
    icon: BookOpen,
    badge: 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800/40',
  },
  movie_review: {
    label: 'Filme',
    icon: Film,
    badge: 'bg-sky-50 dark:bg-sky-950/40 text-sky-700 dark:text-sky-300 border-sky-200 dark:border-sky-800/40',
  },
  series_review: {
    label: 'Série',
    icon: Tv,
    badge: 'bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-800/40',
  },
  season_review: {
    label: 'Temporada',
    icon: Tv,
    badge: 'bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-800/40',
  },
};

const writingKindLabels: Record<WritingKind, string> = {
  reflection: 'Reflexão',
  reading: 'Leitura',
  note: 'Nota',
  free: 'Livre',
};

const isEmpty = computed(() => !loading.value && !error.value && items.value.length === 0);

async function loadFeed() {
  loading.value = true;
  error.value = '';
  try {
    const res = await feedApi.getFeed({
      type: activeFilter.value,
      page: currentPage.value,
      per_page: perPage.value,
    });
    items.value = res.data;
    meta.value = {
      ...res.meta,
      from: res.meta.total > 0 ? (res.meta.current_page - 1) * res.meta.per_page + 1 : null,
      to: res.meta.total > 0 ? (res.meta.current_page - 1) * res.meta.per_page + res.data.length : null,
    };
  } catch {
    error.value = 'Não foi possível carregar a Comunidade. Tente novamente.';
    items.value = [];
  } finally {
    loading.value = false;
  }
}

onMounted(loadFeed);

watch(activeFilter, () => {
  currentPage.value = 1;
  loadFeed();
});

function handlePageChange(page: number) {
  currentPage.value = page;
  loadFeed();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function handlePerPageChange(value: number) {
  perPage.value = value;
  currentPage.value = 1;
  loadFeed();
}

function itemKey(item: FeedItem): string {
  return `${item.type}-${item.id}`;
}

function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('');
}

function formatDate(iso: string | null): string {
  if (!iso) return '';
  return new Date(iso).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', year: 'numeric' });
}

function headline(item: FeedItem): string {
  if (item.type === 'writing') {
    return item.title || 'Escrita sem título';
  }
  return item.subject?.title || 'Item removido';
}

function isLong(item: FeedItem): boolean {
  return (item.body?.length ?? 0) > 400;
}
</script>

<template>
  <div class="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
    <!-- Header -->
    <div class="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
      <div>
        <h1 class="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-[#f8fafc] tracking-tight flex items-center gap-2">
          <Users class="w-7 h-7 text-emerald-500" />
          Comunidade
        </h1>
        <p class="text-sm text-slate-500 dark:text-[#94a3b8]">
          Escritas e resenhas que os usuários escolheram deixar públicas
        </p>
      </div>

      <!-- Filter tabs -->
      <div
        class="flex items-center gap-1.5 p-1 bg-white dark:bg-[#131b2e] rounded-xl border border-slate-200 dark:border-[#1e293b] text-xs font-semibold"
        role="tablist"
      >
        <button
          v-for="f in filters"
          :key="f.value"
          type="button"
          role="tab"
          :aria-selected="activeFilter === f.value"
          @click="activeFilter = f.value"
          :class="activeFilter === f.value ? 'bg-emerald-600 text-white shadow-xs' : 'text-slate-600 dark:text-slate-300 hover:text-emerald-600'"
          class="px-3 py-1.5 rounded-lg transition-colors cursor-pointer"
        >
          {{ f.label }}
        </button>
      </div>
    </div>

    <!-- Loading -->
    <div v-if="loading" class="space-y-4">
      <div
        v-for="i in 3"
        :key="i"
        class="animate-pulse bg-white dark:bg-[#131b2e] rounded-2xl p-6 h-40 border border-slate-200 dark:border-[#1e293b]"
      ></div>
    </div>

    <!-- Error -->
    <div
      v-else-if="error"
      class="bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900/50 text-rose-700 dark:text-rose-300 rounded-xl p-4 text-sm flex items-center justify-between gap-3"
    >
      <span>{{ error }}</span>
      <button type="button" @click="loadFeed" class="font-semibold hover:underline cursor-pointer">Tentar de novo</button>
    </div>

    <!-- Feed -->
    <div v-else-if="items.length > 0" class="space-y-4">
      <article
        v-for="item in items"
        :key="itemKey(item)"
        :data-testid="`feed-item-${item.type}`"
        class="bg-white dark:bg-[#131b2e] rounded-2xl p-5 sm:p-6 border border-slate-200 dark:border-[#1e293b] shadow-xs space-y-4"
      >
        <!-- Author row -->
        <header class="flex items-center justify-between gap-3">
          <div class="flex items-center gap-3 min-w-0">
            <div
              class="w-9 h-9 shrink-0 rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 flex items-center justify-center text-xs font-bold"
              aria-hidden="true"
            >
              {{ initials(item.author.name) }}
            </div>
            <div class="min-w-0">
              <p class="text-sm font-semibold text-slate-900 dark:text-[#f8fafc] truncate">
                {{ item.author.name }}
                <span v-if="item.is_mine" class="text-xs font-normal text-emerald-600 dark:text-emerald-400">(você)</span>
              </p>
              <p class="text-xs text-slate-400">{{ formatDate(item.published_at) }}</p>
            </div>
          </div>

          <span
            class="inline-flex items-center gap-1 px-2.5 py-0.5 text-xs font-semibold rounded-full border shrink-0"
            :class="typeConfig[item.type].badge"
          >
            <component :is="typeConfig[item.type].icon" class="w-3 h-3" />
            {{ typeConfig[item.type].label }}
          </span>
        </header>

        <!-- Subject / title -->
        <div class="space-y-1">
          <div class="flex items-start justify-between gap-3">
            <div class="min-w-0">
              <h2 class="text-base font-bold text-slate-900 dark:text-[#f8fafc] leading-snug">
                {{ headline(item) }}
              </h2>
              <p v-if="item.subject?.subtitle" class="text-xs text-slate-500 dark:text-[#94a3b8]">
                {{ item.subject.subtitle }}
              </p>
              <p
                v-if="item.writing"
                class="text-xs text-slate-500 dark:text-[#94a3b8] flex flex-wrap gap-x-2"
              >
                <span>{{ writingKindLabels[item.writing.kind] ?? item.writing.kind }}</span>
                <span v-if="item.writing.source_label">· {{ item.writing.source_label }}</span>
                <span v-if="item.writing.mood">· Sentimento: {{ item.writing.mood }}</span>
              </p>
            </div>
            <StarRating
              v-if="item.rating !== null"
              :model-value="item.rating"
              :readonly="true"
              size="sm"
              class="shrink-0"
            />
          </div>
          <h3
            v-if="item.type !== 'writing' && item.title"
            class="font-semibold text-slate-800 dark:text-slate-200 text-sm pt-1"
          >
            {{ item.title }}
          </h3>
        </div>

        <!-- Body (with spoiler protection) -->
        <div v-if="item.body">
          <div
            v-if="item.has_spoiler && !revealedSpoilers[itemKey(item)]"
            class="bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/40 rounded-xl p-3 flex items-center justify-between gap-3"
          >
            <div class="flex items-center gap-2 text-amber-800 dark:text-amber-300 text-xs font-medium">
              <AlertTriangle class="w-4 h-4 shrink-0" />
              <span>Esta resenha contém spoilers.</span>
            </div>
            <button
              type="button"
              @click="revealedSpoilers[itemKey(item)] = true"
              class="text-xs font-bold text-amber-900 dark:text-amber-200 hover:underline flex items-center gap-1 cursor-pointer shrink-0"
            >
              <Eye class="w-3.5 h-3.5" />
              Ver mesmo assim
            </button>
          </div>

          <div v-else class="space-y-2">
            <RichTextViewer
              :content="item.body"
              :clamp-lines="isLong(item) && !expanded[itemKey(item)] ? 6 : undefined"
            />
            <div class="flex items-center gap-4">
              <button
                v-if="isLong(item)"
                type="button"
                @click="expanded[itemKey(item)] = !expanded[itemKey(item)]"
                class="text-xs font-semibold text-emerald-600 dark:text-emerald-400 hover:underline flex items-center gap-1 cursor-pointer"
              >
                <template v-if="expanded[itemKey(item)]">
                  <ChevronUp class="w-3.5 h-3.5" /> Mostrar menos
                </template>
                <template v-else>
                  <ChevronDown class="w-3.5 h-3.5" /> Ler mais
                </template>
              </button>
              <button
                v-if="item.has_spoiler"
                type="button"
                @click="revealedSpoilers[itemKey(item)] = false"
                class="text-[11px] text-slate-400 hover:text-slate-600 flex items-center gap-1 cursor-pointer"
              >
                <EyeOff class="w-3 h-3" />
                Ocultar spoilers
              </button>
            </div>
          </div>
        </div>
      </article>

      <PaginationControls
        :meta="meta"
        :per-page-options="[10, 20, 50]"
        @update:page="handlePageChange"
        @update:per-page="handlePerPageChange"
      />
    </div>

    <!-- Empty state -->
    <div
      v-else-if="isEmpty"
      class="bg-white dark:bg-[#131b2e] rounded-2xl p-12 border border-[#e2e8f0] dark:border-[#1e293b] text-center space-y-4 max-w-md mx-auto my-8"
    >
      <div class="inline-flex items-center justify-center p-4 bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 rounded-2xl">
        <Globe class="w-10 h-10" />
      </div>
      <div>
        <h3 class="text-lg font-bold text-slate-900 dark:text-[#f8fafc]">Nada público por aqui ainda</h3>
        <p class="text-sm text-slate-500 dark:text-[#94a3b8] mt-1">
          Ao escrever uma escrita ou resenha, escolha <strong>Público</strong> para ela aparecer aqui para todos.
        </p>
      </div>
      <div class="pt-2 flex justify-center gap-2">
        <RouterLink
          to="/escritas/nova"
          class="inline-flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white font-medium px-4 py-2 rounded-lg text-sm"
        >
          Nova escrita
        </RouterLink>
        <RouterLink
          to="/resenhas"
          class="inline-flex items-center gap-2 bg-slate-100 dark:bg-[#1e293b] hover:bg-slate-200 dark:hover:bg-[#31394d] text-slate-700 dark:text-slate-200 font-medium px-4 py-2 rounded-lg text-sm"
        >
          Minhas resenhas
        </RouterLink>
      </div>
    </div>
  </div>
</template>
