<script setup lang="ts">
import { ref, onMounted, computed } from 'vue';
import { useRoute, useRouter, RouterLink } from 'vue-router';
import { useSeriesStore } from '@/stores/series';
import { seriesReviewsApi } from '@/api/seriesReviews';
import { useGlobalLoading } from '@/composables/useGlobalLoading';
import StarRating from '@/components/StarRating.vue';
import ProgressBar from '@/components/ProgressBar.vue';
import EpisodeTimeline from '@/components/EpisodeTimeline.vue';
import AuthImage from '@/components/AuthImage.vue';
import RichTextEditor from '@/components/RichTextEditor.vue';
import RichTextViewer from '@/components/RichTextViewer.vue';
import VisibilityToggle from '@/components/VisibilityToggle.vue';
import VisibilityBadge from '@/components/VisibilityBadge.vue';
import DetailLoadingState from '@/components/DetailLoadingState.vue';
import type { Season, SeriesStatus } from '@/types';
import {
  Upload,
  Edit2,
  Trash2,
  AlertTriangle,
  ArrowLeft,
  Eye,
  EyeOff,
  Plus,
  Tv,
  Star,
} from 'lucide-vue-next';

const seriesStore = useSeriesStore();
const route = useRoute();
const router = useRouter();
const { isGlobalLoading, withGlobalLoading } = useGlobalLoading();

const seriesId = route.params.id as string;
const series = computed(() => seriesStore.currentSeries);

// Series status state
const updatingStatus = ref(false);
const deletingSeries = ref(false);

// Poster upload
const fileInput = ref<HTMLInputElement | null>(null);
const uploadingPoster = ref(false);

// New/Edit season form state
const showNewSeasonForm = ref(false);
const editingSeasonId = ref<string | null>(null);
const seasonFormNumber = ref(1);
const seasonFormTitle = ref('');
const seasonFormEpisodes = ref(10);
const seasonFormYear = ref<number | null>(new Date().getFullYear());
const savingSeason = ref(false);

// Per-season episode progress editing state
const expandedProgressSeasonId = ref<string | null>(null);
const editEpisodeNumber = ref(0);
const editSeasonStatus = ref<SeriesStatus>('want_to_watch');
const editSeasonFinishedAt = ref('');
const savingProgress = ref(false);

// Per-season review editing state
const expandedReviewSeasonId = ref<string | null>(null);
const seasonReviewRating = ref(5.0);
const seasonReviewTitle = ref('');
const seasonReviewBody = ref('');
const seasonReviewSpoiler = ref(false);
const seasonReviewPublic = ref(false);
const savingSeasonReview = ref(false);
const revealedSeasonSpoilers = ref<Record<string, boolean>>({});

// Series general review editing state
const isWritingReview = ref(false);
const reviewRating = ref(5.0);
const reviewTitle = ref('');
const reviewBody = ref('');
const reviewSpoiler = ref(false);
const reviewPublic = ref(false);
const savingReview = ref(false);
const deletingReview = ref(false);
const showSpoiler = ref(false);

const statusOptions: { value: SeriesStatus; label: string }[] = [
  { value: 'want_to_watch', label: 'Quero assistir' },
  { value: 'watching', label: 'Assistindo' },
  { value: 'watched', label: 'Assistida' },
];

onMounted(async () => {
  await loadSeries();
});

async function loadSeries() {
  const loaded = await seriesStore.fetchOne(seriesId, { background: false });
  if (loaded?.review) {
    reviewRating.value = loaded.review.rating;
    reviewTitle.value = loaded.review.title || '';
    reviewBody.value = loaded.review.body || '';
    reviewSpoiler.value = loaded.review.has_spoiler;
    reviewPublic.value = loaded.review.is_public ?? false;
  } else {
    reviewRating.value = 5.0;
    reviewTitle.value = '';
    reviewBody.value = '';
    reviewSpoiler.value = false;
    reviewPublic.value = false;
  }
}

async function handleQuickStatusChange(newStatus: SeriesStatus) {
  if (updatingStatus.value || isGlobalLoading.value) return;
  updatingStatus.value = true;
  try {
    await withGlobalLoading(async () => {
      await seriesStore.updateStatus(seriesId, { status: newStatus });
    }, 'Atualizando status da série...');
  } finally {
    updatingStatus.value = false;
  }
}

function openNewSeasonForm() {
  const seasons = series.value?.seasons || [];
  const nextNumber = seasons.length > 0
    ? Math.max(...seasons.map((s) => s.season_number)) + 1
    : 1;
  editingSeasonId.value = null;
  seasonFormNumber.value = nextNumber;
  seasonFormTitle.value = '';
  seasonFormEpisodes.value = 10;
  seasonFormYear.value = new Date().getFullYear();
  showNewSeasonForm.value = true;
}

function openEditSeasonForm(season: Season) {
  editingSeasonId.value = season.id;
  seasonFormNumber.value = season.season_number;
  seasonFormTitle.value = season.title || '';
  seasonFormEpisodes.value = season.episodes_count;
  seasonFormYear.value = season.release_year;
  showNewSeasonForm.value = true;
}

async function handleSaveSeason() {
  if (savingSeason.value || isGlobalLoading.value) return;
  savingSeason.value = true;
  try {
    await withGlobalLoading(async () => {
      const payload = {
        season_number: seasonFormNumber.value,
        title: seasonFormTitle.value.trim() || null,
        episodes_count: seasonFormEpisodes.value,
        release_year: seasonFormYear.value || null,
      };
      if (editingSeasonId.value) {
        await seriesStore.updateSeason(seriesId, editingSeasonId.value, payload);
      } else {
        await seriesStore.createSeason(seriesId, payload);
      }
      showNewSeasonForm.value = false;
      editingSeasonId.value = null;
    }, editingSeasonId.value ? 'Atualizando temporada...' : 'Adicionando temporada...');
  } catch (err: any) {
    alert(err.response?.data?.message || 'Não foi possível salvar a temporada.');
  } finally {
    savingSeason.value = false;
  }
}

async function handleDeleteSeason(season: Season) {
  if (isGlobalLoading.value) return;
  if (!confirm(`Remover Temporada ${season.season_number}?`)) return;
  await withGlobalLoading(async () => {
    await seriesStore.deleteSeason(seriesId, season.id);
  }, 'Removendo temporada...');
}

function toggleProgressForm(season: Season) {
  if (expandedProgressSeasonId.value === season.id) {
    expandedProgressSeasonId.value = null;
    return;
  }
  expandedProgressSeasonId.value = season.id;
  editEpisodeNumber.value = season.current_episode;
  editSeasonStatus.value = season.status;
  editSeasonFinishedAt.value = season.finished_at || '';
}

async function saveSeasonProgress(season: Season) {
  if (savingProgress.value || isGlobalLoading.value) return;
  if (season.episodes_count > 0 && editEpisodeNumber.value > season.episodes_count) {
    alert(`O episódio atual não pode ser superior ao total da temporada (${season.episodes_count}).`);
    return;
  }
  savingProgress.value = true;
  try {
    await withGlobalLoading(async () => {
      await seriesStore.updateSeasonProgress(seriesId, season.id, {
        current_episode: editEpisodeNumber.value,
        status: editSeasonStatus.value,
        finished_at: editSeasonFinishedAt.value || undefined,
      });
      expandedProgressSeasonId.value = null;
    }, 'Atualizando progresso de episódios...');
  } finally {
    savingProgress.value = false;
  }
}

async function incrementEpisode(season: Season) {
  if (savingProgress.value || isGlobalLoading.value) return;
  if (season.current_episode >= season.episodes_count) return;
  savingProgress.value = true;
  try {
    await withGlobalLoading(async () => {
      await seriesStore.updateSeasonProgress(seriesId, season.id, {
        current_episode: season.current_episode + 1,
      });
    }, 'Registrando episódio assistido...');
  } finally {
    savingProgress.value = false;
  }
}

function openSeasonReviewForm(season: Season) {
  if (expandedReviewSeasonId.value === season.id) {
    expandedReviewSeasonId.value = null;
    return;
  }
  expandedReviewSeasonId.value = season.id;
  if (season.review) {
    seasonReviewRating.value = season.review.rating;
    seasonReviewTitle.value = season.review.title || '';
    seasonReviewBody.value = season.review.body || '';
    seasonReviewSpoiler.value = season.review.has_spoiler;
    seasonReviewPublic.value = season.review.is_public ?? false;
  } else {
    seasonReviewRating.value = 5.0;
    seasonReviewTitle.value = '';
    seasonReviewBody.value = '';
    seasonReviewSpoiler.value = false;
    seasonReviewPublic.value = false;
  }
}

async function handleSaveSeasonReview(season: Season) {
  if (savingSeasonReview.value || isGlobalLoading.value) return;
  savingSeasonReview.value = true;
  try {
    await withGlobalLoading(async () => {
      await seriesReviewsApi.saveSeasonReview(seriesId, season.id, {
        rating: seasonReviewRating.value,
        title: seasonReviewTitle.value || undefined,
        body: seasonReviewBody.value.trim() || null,
        has_spoiler: seasonReviewSpoiler.value,
        is_public: seasonReviewPublic.value,
      });
      expandedReviewSeasonId.value = null;
      await loadSeries();
    }, 'Salvando avaliação da temporada...');
  } finally {
    savingSeasonReview.value = false;
  }
}

async function handleDeleteSeasonReview(season: Season) {
  if (isGlobalLoading.value) return;
  if (!confirm(`Excluir a avaliação da Temporada ${season.season_number}?`)) return;
  await withGlobalLoading(async () => {
    await seriesReviewsApi.deleteSeasonReview(seriesId, season.id);
    await loadSeries();
  }, 'Excluindo avaliação...');
}

function triggerPosterUpload() {
  if (uploadingPoster.value || isGlobalLoading.value) return;
  fileInput.value?.click();
}

async function onFileSelected(e: Event) {
  if (uploadingPoster.value || isGlobalLoading.value) return;
  const target = e.target as HTMLInputElement;
  const files = target.files;
  if (!files || files.length === 0) return;
  const file = files[0];
  const validTypes = ['image/png', 'image/jpeg', 'image/jpg'];
  const validExtensions = /\.(png|jpe?g)$/i;

  if (!validTypes.includes(file.type) && !validExtensions.test(file.name)) {
    alert('Formato inválido. Apenas fotos em PNG, JPG ou JPEG são permitidas.');
    target.value = '';
    return;
  }

  if (file.size > 5 * 1024 * 1024) {
    alert('A foto deve ter tamanho máximo de 5 MB.');
    target.value = '';
    return;
  }

  uploadingPoster.value = true;
  try {
    await withGlobalLoading(async () => {
      await seriesStore.uploadPoster(seriesId, file);
      await loadSeries();
    }, 'Enviando pôster...');
  } finally {
    uploadingPoster.value = false;
    target.value = '';
  }
}

async function handleSaveReview() {
  if (savingReview.value || isGlobalLoading.value) return;
  savingReview.value = true;
  try {
    await withGlobalLoading(async () => {
      await seriesReviewsApi.saveSeriesReview(seriesId, {
        rating: reviewRating.value,
        title: reviewTitle.value || undefined,
        body: reviewBody.value.trim() || null,
        has_spoiler: reviewSpoiler.value,
        is_public: reviewPublic.value,
      });
      isWritingReview.value = false;
      await loadSeries();
    }, 'Salvando avaliação da série...');
  } finally {
    savingReview.value = false;
  }
}

async function handleDeleteReview() {
  if (deletingReview.value || isGlobalLoading.value) return;
  if (!confirm('Deseja realmente excluir sua avaliação da série?')) return;
  deletingReview.value = true;
  try {
    await withGlobalLoading(async () => {
      await seriesReviewsApi.deleteSeriesReview(seriesId);
      await loadSeries();
    }, 'Excluindo avaliação...');
  } finally {
    deletingReview.value = false;
  }
}

async function handleDeleteSeries() {
  if (deletingSeries.value || isGlobalLoading.value) return;
  if (!confirm('Tem certeza de que deseja remover esta série?')) return;
  deletingSeries.value = true;
  try {
    await withGlobalLoading(async () => {
      await seriesStore.deleteSeries(seriesId);
      router.push('/series');
    }, 'Excluindo série...');
  } finally {
    deletingSeries.value = false;
  }
}

function getSeasonStatusBadge(status: SeriesStatus) {
  switch (status) {
    case 'watching':
      return { label: 'Assistindo', class: 'bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300 border-amber-200 dark:border-amber-800/40' };
    case 'watched':
      return { label: 'Assistida', class: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800/40' };
    case 'want_to_watch':
    default:
      return { label: 'Quero assistir', class: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300 border-slate-200 dark:border-slate-700' };
  }
}
</script>

<template>
  <div class="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
    <DetailLoadingState
      v-if="seriesStore.loading && !series"
      title="Carregando série..."
      message="Buscando detalhes da série e suas temporadas..."
      fallback-route="/series"
    />

    <div v-else-if="series" class="space-y-8">
      <!-- Back button -->
      <RouterLink
        to="/series"
        class="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 dark:text-[#94a3b8] hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors"
      >
        <ArrowLeft class="w-4 h-4" />
        Voltar para Minhas Séries
      </RouterLink>

      <!-- Main Series Banner -->
      <div class="bg-white dark:bg-[#131b2e] rounded-2xl p-6 sm:p-8 border border-[#e2e8f0] dark:border-[#1e293b] shadow-xs flex flex-col md:flex-row gap-8 transition-colors duration-200">
        <!-- Left: Poster + Upload -->
        <div class="w-full md:w-56 shrink-0 flex flex-col items-center">
          <div class="relative w-48 aspect-[2/3] rounded-xl overflow-hidden shadow-md bg-slate-100 dark:bg-[#1e293b] border border-[#e2e8f0] dark:border-[#1e293b]">
            <AuthImage
              v-if="series.poster_url"
              :src="series.poster_url"
              :alt="series.title"
              class="w-full h-full object-cover"
            />
            <div
              v-else
              class="w-full h-full p-4 flex flex-col justify-between bg-gradient-to-br from-[#0f172a] via-[#134e4a] to-[#090d16] text-white text-center"
            >
              <div class="text-[10px] uppercase tracking-wider text-emerald-300 font-medium">EDITH • Série</div>
              <div>
                <div class="font-bold text-base leading-snug line-clamp-4">{{ series.title }}</div>
                <div class="text-xs text-slate-300 mt-1 line-clamp-2">{{ series.director || '' }}</div>
              </div>
              <div class="text-[10px] text-emerald-400">
                {{ series.seasons_count > 0 ? `${series.seasons_count} temp.` : '' }}
              </div>
            </div>
          </div>

          <input
            ref="fileInput"
            type="file"
            accept=".png,.jpg,.jpeg,image/png,image/jpeg"
            class="hidden"
            @change="onFileSelected"
          />
          <button
            @click="triggerPosterUpload"
            :disabled="uploadingPoster"
            class="mt-3 text-xs font-semibold text-emerald-600 dark:text-emerald-400 hover:text-emerald-700 dark:hover:text-emerald-300 flex items-center gap-1.5 py-1 px-3 rounded-lg hover:bg-emerald-50 dark:hover:bg-emerald-950/40 transition-colors cursor-pointer"
          >
            <Upload class="w-3.5 h-3.5" />
            <span v-if="uploadingPoster">Enviando foto...</span>
            <span v-else>Alterar pôster (≤ 5MB)</span>
          </button>
        </div>

        <!-- Right: Series Info & Overall Progress -->
        <div class="flex-1 flex flex-col justify-between space-y-6">
          <div>
            <div class="flex justify-between items-start gap-4">
              <div>
                <h1 class="text-2xl sm:text-3xl font-black text-slate-900 dark:text-[#f8fafc] tracking-tight leading-tight">
                  {{ series.title }}
                </h1>
                <p v-if="series.director" class="text-base text-slate-600 dark:text-[#94a3b8] font-medium mt-1">
                  por {{ series.director }}
                </p>
              </div>

              <div class="flex items-center gap-2">
                <RouterLink
                  :to="`/series/${series.id}/editar`"
                  class="p-2 text-slate-500 dark:text-slate-400 hover:text-emerald-600 dark:hover:text-emerald-400 hover:bg-slate-100 dark:hover:bg-[#1e293b] rounded-lg transition-colors"
                  title="Editar série"
                >
                  <Edit2 class="w-4 h-4" />
                </RouterLink>
                <button
                  @click="handleDeleteSeries"
                  :disabled="deletingSeries || isGlobalLoading"
                  class="p-2 text-slate-500 dark:text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 rounded-lg transition-colors cursor-pointer disabled:opacity-50"
                  title="Remover série"
                >
                  <Trash2 class="w-4 h-4" />
                </button>
              </div>
            </div>

            <!-- Tags -->
            <div v-if="series.tags && series.tags.length > 0" class="flex flex-wrap gap-1.5 mt-3">
              <span
                v-for="tag in series.tags"
                :key="tag.id"
                class="px-2.5 py-1 text-xs font-medium rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-100 dark:border-emerald-800/40"
              >
                #{{ tag.name }}
              </span>
            </div>
          </div>

          <!-- Status Card -->
          <div class="bg-slate-50 dark:bg-[#1e293b]/70 rounded-xl p-4 border border-slate-200 dark:border-[#31394d] space-y-3">
            <div class="flex items-center justify-between">
              <label class="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Status da Série
              </label>
              <span v-if="series.status === 'watched' && series.finished_at" class="text-xs text-slate-500 dark:text-slate-400">
                Concluída em: <strong>{{ series.finished_at }}</strong>
              </span>
            </div>

            <div class="grid grid-cols-3 gap-2">
              <button
                v-for="opt in statusOptions"
                :key="opt.value"
                @click="handleQuickStatusChange(opt.value)"
                :disabled="updatingStatus || isGlobalLoading"
                type="button"
                class="py-2 px-3 text-xs sm:text-sm font-semibold rounded-xl border transition-all text-center cursor-pointer disabled:opacity-50"
                :class="[
                  series.status === opt.value
                    ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                    : 'bg-white dark:bg-[#1e293b] text-slate-700 dark:text-slate-300 border-slate-200 dark:border-[#31394d] hover:border-slate-300 dark:hover:border-slate-600'
                ]"
              >
                {{ opt.label }}
              </button>
            </div>
          </div>

          <!-- Consolidated Episodes Progress Card -->
          <div class="bg-slate-50 dark:bg-[#1e293b]/70 rounded-xl p-4 border border-slate-200 dark:border-[#31394d] space-y-2">
            <div class="flex items-center justify-between">
              <span class="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Progresso Geral da Série
              </span>
              <span v-if="series.seasons_average_rating" class="text-xs font-semibold text-amber-600 dark:text-amber-400 flex items-center gap-1">
                <Star class="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                Média das temporadas: {{ series.seasons_average_rating.toFixed(1) }}
              </span>
            </div>
            <div v-if="series.total_episodes > 0">
              <ProgressBar :current="series.watched_episodes" :total="series.total_episodes" unit="eps" />
            </div>
            <p v-else class="text-xs text-slate-400">
              Adicione temporadas abaixo para acompanhar seus episódios.
            </p>
          </div>

          <!-- Metadata details -->
          <div class="grid grid-cols-2 sm:grid-cols-3 gap-4 text-xs text-slate-600 dark:text-[#94a3b8] pt-2 border-t border-slate-100 dark:border-[#1e293b]">
            <div>
              <span class="text-slate-400 dark:text-[#64748b] block">Temporadas:</span>
              <span class="font-medium text-slate-800 dark:text-[#f8fafc]">{{ series.seasons_count }}</span>
            </div>
            <div>
              <span class="text-slate-400 dark:text-[#64748b] block">Total de Episódios:</span>
              <span class="font-medium text-slate-800 dark:text-[#f8fafc]">{{ series.total_episodes }}</span>
            </div>
            <div v-if="series.genre">
              <span class="text-slate-400 dark:text-[#64748b] block">Gênero:</span>
              <span class="font-medium text-slate-800 dark:text-[#f8fafc]">{{ series.genre }}</span>
            </div>
          </div>
        </div>
      </div>

      <!-- Seasons & Episode Tracking Section -->
      <div class="bg-white dark:bg-[#131b2e] rounded-2xl p-6 sm:p-8 border border-[#e2e8f0] dark:border-[#1e293b] shadow-xs space-y-6 transition-colors duration-200">
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 class="text-lg font-bold text-slate-900 dark:text-[#f8fafc] flex items-center gap-2">
              <Tv class="w-5 h-5 text-emerald-500" />
              Temporadas & Acompanhamento de Episódios
            </h2>
            <p class="text-xs text-slate-500 dark:text-[#94a3b8]">
              Gerencie episódios assistidos, datas e dê notas individuais para cada temporada
            </p>
          </div>

          <button
            type="button"
            @click="openNewSeasonForm"
            class="inline-flex items-center gap-1.5 px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-xl shadow-xs cursor-pointer self-start sm:self-auto"
          >
            <Plus class="w-4 h-4" />
            Nova Temporada
          </button>
        </div>

        <!-- Inline New / Edit Season Form -->
        <div
          v-if="showNewSeasonForm"
          class="bg-slate-50 dark:bg-[#1e293b]/70 p-4 rounded-xl border border-slate-200 dark:border-[#31394d] space-y-4"
        >
          <h3 class="text-sm font-bold text-slate-800 dark:text-[#f8fafc]">
            {{ editingSeasonId ? 'Editar Temporada' : 'Adicionar Nova Temporada' }}
          </h3>
          <div class="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <div>
              <label class="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">Temporada Nº *</label>
              <input
                v-model.number="seasonFormNumber"
                type="number"
                min="1"
                required
                class="w-full px-3 py-1.5 text-xs border border-slate-300 dark:border-[#31394d] rounded-lg bg-white dark:bg-[#131b2e] text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label class="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">Título (opcional)</label>
              <input
                v-model="seasonFormTitle"
                type="text"
                placeholder="Ex: Parte 1"
                class="w-full px-3 py-1.5 text-xs border border-slate-300 dark:border-[#31394d] rounded-lg bg-white dark:bg-[#131b2e] text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label class="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">Qtd. Episódios *</label>
              <input
                v-model.number="seasonFormEpisodes"
                type="number"
                min="1"
                required
                class="w-full px-3 py-1.5 text-xs border border-slate-300 dark:border-[#31394d] rounded-lg bg-white dark:bg-[#131b2e] text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label class="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">Ano de Lançamento</label>
              <input
                v-model.number="seasonFormYear"
                type="number"
                min="1900"
                max="2100"
                class="w-full px-3 py-1.5 text-xs border border-slate-300 dark:border-[#31394d] rounded-lg bg-white dark:bg-[#131b2e] text-slate-900 dark:text-white"
              />
            </div>
          </div>
          <div class="flex justify-end gap-2">
            <button
              type="button"
              @click="showNewSeasonForm = false"
              class="px-3 py-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-[#131b2e] rounded-lg cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="button"
              @click="handleSaveSeason"
              :disabled="savingSeason || isGlobalLoading"
              class="px-4 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-lg cursor-pointer disabled:opacity-50"
            >
              {{ savingSeason ? 'Salvando...' : 'Salvar Temporada' }}
            </button>
          </div>
        </div>

        <!-- Seasons List -->
        <div v-if="series.seasons && series.seasons.length > 0" class="space-y-4">
          <div
            v-for="season in series.seasons"
            :key="season.id"
            class="bg-slate-50 dark:bg-[#1e293b]/50 rounded-xl p-5 border border-slate-200 dark:border-[#31394d] space-y-4"
          >
            <!-- Season Header -->
            <div class="flex flex-wrap items-start justify-between gap-3">
              <div class="space-y-1">
                <div class="flex flex-wrap items-center gap-2">
                  <h3 class="text-base font-bold text-slate-900 dark:text-[#f8fafc]">
                    Temporada {{ season.season_number }}
                    <span v-if="season.title" class="font-medium text-slate-600 dark:text-slate-300">
                      — {{ season.title }}
                    </span>
                  </h3>
                  <span
                    v-if="season.release_year"
                    class="text-xs px-2 py-0.5 rounded-full bg-slate-200/70 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-medium"
                  >
                    {{ season.release_year }}
                  </span>
                  <span
                    class="px-2 py-0.5 text-[11px] font-semibold rounded-full border"
                    :class="getSeasonStatusBadge(season.status).class"
                  >
                    {{ getSeasonStatusBadge(season.status).label }}
                  </span>
                </div>

                <!-- Season Rating Preview -->
                <div v-if="season.review" class="flex items-center gap-2 pt-0.5">
                  <StarRating :model-value="season.review.rating" readonly size="sm" />
                  <span v-if="season.review.title" class="text-xs font-medium text-slate-600 dark:text-slate-300">
                    "{{ season.review.title }}"
                  </span>
                </div>
              </div>

              <!-- Season Actions -->
              <div class="flex flex-wrap items-center gap-2">
                <button
                  v-if="season.current_episode < season.episodes_count"
                  type="button"
                  @click="incrementEpisode(season)"
                  :disabled="savingProgress || isGlobalLoading"
                  class="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-lg cursor-pointer disabled:opacity-50"
                >
                  +1 ep
                </button>
                <button
                  type="button"
                  @click="toggleProgressForm(season)"
                  class="px-2.5 py-1 text-xs font-semibold text-emerald-600 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 rounded-lg cursor-pointer"
                >
                  {{ expandedProgressSeasonId === season.id ? 'Fechar progresso' : 'Atualizar ep.' }}
                </button>
                <button
                  type="button"
                  @click="openSeasonReviewForm(season)"
                  class="px-2.5 py-1 text-xs font-semibold text-amber-600 dark:text-amber-400 hover:bg-amber-50 dark:hover:bg-amber-950/40 rounded-lg cursor-pointer flex items-center gap-1"
                >
                  <Star class="w-3.5 h-3.5" />
                  {{ season.review ? 'Editar nota' : 'Avaliar temp.' }}
                </button>
                <button
                  type="button"
                  @click="openEditSeasonForm(season)"
                  class="p-1.5 text-slate-400 hover:text-emerald-600 rounded-lg cursor-pointer"
                  title="Editar temporada"
                >
                  <Edit2 class="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  @click="handleDeleteSeason(season)"
                  class="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg cursor-pointer"
                  title="Remover temporada"
                >
                  <Trash2 class="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <!-- Season Progress Bar -->
            <ProgressBar :current="season.current_episode" :total="season.episodes_count" unit="eps" />

            <!-- Season Episode Roadmap / Timeline -->
            <EpisodeTimeline
              :logs="season.episode_logs"
              :total-episodes="season.episodes_count"
              :started-at="season.started_at"
              :finished-at="season.finished_at"
            />

            <!-- Expandable Progress Form -->
            <div
              v-if="expandedProgressSeasonId === season.id"
              class="pt-3 border-t border-slate-200 dark:border-[#31394d] space-y-3"
            >
              <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label class="block text-xs font-medium text-slate-600 dark:text-slate-300">Episódio atual</label>
                  <input
                    v-model.number="editEpisodeNumber"
                    type="number"
                    min="0"
                    :max="season.episodes_count"
                    class="mt-1 w-full px-2.5 py-1.5 text-xs border border-slate-300 dark:border-[#31394d] rounded-lg bg-white dark:bg-[#131b2e] text-slate-900 dark:text-[#f8fafc]"
                  />
                </div>
                <div>
                  <label class="block text-xs font-medium text-slate-600 dark:text-slate-300">Status da temporada</label>
                  <select
                    v-model="editSeasonStatus"
                    class="mt-1 w-full px-2.5 py-1.5 text-xs border border-slate-300 dark:border-[#31394d] rounded-lg bg-white dark:bg-[#131b2e] text-slate-900 dark:text-[#f8fafc]"
                  >
                    <option value="want_to_watch">Quero assistir</option>
                    <option value="watching">Assistindo</option>
                    <option value="watched">Assistida</option>
                  </select>
                </div>
                <div>
                  <label class="block text-xs font-medium text-slate-600 dark:text-slate-300">Data de conclusão</label>
                  <input
                    v-model="editSeasonFinishedAt"
                    type="date"
                    class="mt-1 w-full px-2.5 py-1.5 text-xs border border-slate-300 dark:border-[#31394d] rounded-lg bg-white dark:bg-[#131b2e] text-slate-900 dark:text-[#f8fafc]"
                  />
                </div>
              </div>
              <div class="flex justify-end gap-2">
                <button
                  type="button"
                  @click="saveSeasonProgress(season)"
                  :disabled="savingProgress || isGlobalLoading"
                  class="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-semibold cursor-pointer disabled:opacity-50"
                >
                  {{ savingProgress ? 'Salvando...' : 'Salvar Progresso' }}
                </button>
              </div>
            </div>

            <!-- Season Review Existing Display (when not editing) -->
            <div
              v-if="season.review && expandedReviewSeasonId !== season.id && (season.review.body || season.review.title)"
              class="pt-3 border-t border-slate-200/70 dark:border-[#31394d] space-y-2"
            >
              <div class="flex items-center justify-between">
                <div class="flex items-center gap-2">
                  <span class="text-xs font-semibold text-slate-700 dark:text-slate-200">
                    Resenha da Temporada {{ season.season_number }}
                  </span>
                  <VisibilityBadge :is-public="season.review.is_public" />
                  <span
                    v-if="season.review.has_spoiler"
                    class="px-1.5 py-0.5 text-[10px] font-semibold rounded bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 flex items-center gap-1"
                  >
                    <AlertTriangle class="w-3 h-3" />
                    Spoiler
                  </span>
                </div>
                <button
                  type="button"
                  @click="handleDeleteSeasonReview(season)"
                  class="text-[11px] text-rose-500 hover:underline cursor-pointer"
                >
                  Excluir avaliação
                </button>
              </div>

              <div v-if="season.review.body">
                <div
                  v-if="season.review.has_spoiler && !revealedSeasonSpoilers[season.id]"
                  class="p-3 bg-amber-50/70 dark:bg-amber-950/20 rounded-lg border border-amber-200 dark:border-amber-900/40 flex items-center justify-between"
                >
                  <span class="text-xs text-amber-800 dark:text-amber-300">Contém spoilers da temporada.</span>
                  <button
                    type="button"
                    @click="revealedSeasonSpoilers[season.id] = true"
                    class="text-xs font-semibold text-emerald-600 dark:text-emerald-400 hover:underline flex items-center gap-1 cursor-pointer"
                  >
                    <Eye class="w-3.5 h-3.5" />
                    Exibir
                  </button>
                </div>
                <div v-else class="text-xs text-slate-600 dark:text-slate-300">
                  <RichTextViewer :content="season.review.body" />
                </div>
              </div>
            </div>

            <!-- Expandable Season Review Form -->
            <div
              v-if="expandedReviewSeasonId === season.id"
              class="pt-3 border-t border-slate-200 dark:border-[#31394d] space-y-3 bg-white dark:bg-[#131b2e] p-4 rounded-xl"
            >
              <div class="flex items-center justify-between">
                <h4 class="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-200">
                  Avaliar Temporada {{ season.season_number }}
                </h4>
                <button
                  v-if="season.review"
                  type="button"
                  @click="handleDeleteSeasonReview(season)"
                  class="text-xs text-rose-500 hover:underline cursor-pointer"
                >
                  Excluir nota
                </button>
              </div>

              <div>
                <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Nota da Temporada (0,5 a 5 estrelas)
                </label>
                <div class="flex items-center gap-3">
                  <StarRating v-model="seasonReviewRating" size="md" :show-score="false" />
                  <span class="text-sm font-bold text-slate-900 dark:text-white">{{ seasonReviewRating.toFixed(1) }} / 5.0</span>
                </div>
              </div>

              <div>
                <label class="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Título (opcional)</label>
                <input
                  v-model="seasonReviewTitle"
                  type="text"
                  placeholder="Ex: Melhor temporada até agora..."
                  class="w-full px-3 py-1.5 text-xs border border-slate-300 dark:border-[#31394d] rounded-lg bg-white dark:bg-[#1e293b] text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label class="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Comentário (opcional)</label>
                <RichTextEditor
                  v-model="seasonReviewBody"
                  placeholder="Impressões sobre esta temporada..."
                  :rows="3"
                />
              </div>

              <VisibilityToggle v-model="seasonReviewPublic" />

              <div class="flex items-center justify-between">
                <label class="text-xs text-slate-700 dark:text-slate-300 flex items-center gap-1.5 cursor-pointer">
                  <input
                    v-model="seasonReviewSpoiler"
                    type="checkbox"
                    class="rounded border-slate-300 dark:border-[#31394d] text-emerald-600 focus:ring-emerald-500"
                  />
                  <AlertTriangle class="w-3.5 h-3.5 text-amber-500" />
                  Contém spoilers
                </label>

                <div class="flex gap-2">
                  <button
                    type="button"
                    @click="expandedReviewSeasonId = null"
                    class="px-3 py-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#1e293b] rounded-lg cursor-pointer"
                  >
                    Cancelar
                  </button>
                  <button
                    type="button"
                    @click="handleSaveSeasonReview(season)"
                    :disabled="savingSeasonReview"
                    class="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-lg cursor-pointer disabled:opacity-50"
                  >
                    {{ savingSeasonReview ? 'Salvando...' : 'Salvar Avaliação' }}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>

        <p v-else class="text-sm text-slate-500 dark:text-slate-400 text-center py-6">
          Nenhuma temporada cadastrada ainda. Clique em <strong>Nova Temporada</strong> para começar a acompanhar os episódios.
        </p>
      </div>

      <!-- Synopsis Section -->
      <div v-if="series.synopsis" class="bg-white dark:bg-[#131b2e] rounded-2xl p-6 sm:p-8 border border-[#e2e8f0] dark:border-[#1e293b] shadow-xs space-y-3 transition-colors duration-200">
        <h2 class="text-lg font-bold text-slate-900 dark:text-[#f8fafc]">Sinopse</h2>
        <p class="text-sm text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-line">{{ series.synopsis }}</p>
      </div>

      <!-- Series General Review Section -->
      <div class="bg-white dark:bg-[#131b2e] rounded-2xl p-6 sm:p-8 border border-[#e2e8f0] dark:border-[#1e293b] shadow-xs space-y-6 transition-colors duration-200">
        <div class="flex justify-between items-center">
          <div>
            <h2 class="text-lg font-bold text-slate-900 dark:text-[#f8fafc]">Minha Resenha da Série</h2>
            <p class="text-xs text-slate-500 dark:text-[#94a3b8]">Avaliação geral da série • 100% privada</p>
          </div>

          <div v-if="series.review && !isWritingReview" class="flex items-center gap-2">
            <button
              @click="isWritingReview = true"
              class="px-3 py-1.5 text-xs font-semibold text-emerald-600 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 rounded-lg transition-colors cursor-pointer"
            >
              Editar Resenha
            </button>
            <button
              @click="handleDeleteReview"
              :disabled="deletingReview || isGlobalLoading"
              class="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg transition-colors cursor-pointer disabled:opacity-50"
              title="Excluir resenha"
            >
              <Trash2 class="w-4 h-4" />
            </button>
          </div>
        </div>

        <!-- Review Form -->
        <div v-if="isWritingReview || !series.review" class="space-y-4 bg-slate-50 dark:bg-[#1e293b]/70 p-5 rounded-xl border border-slate-200 dark:border-[#31394d]">
          <h3 class="text-sm font-bold text-slate-800 dark:text-[#f8fafc]">
            {{ series.review ? 'Editar Resenha' : 'Avaliar Série' }}
          </h3>

          <div>
            <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Sua Avaliação (0,5 a 5 estrelas)</label>
            <div class="flex items-center gap-3">
              <StarRating v-model="reviewRating" size="lg" :show-score="false" />
              <span class="text-lg font-bold text-slate-900 dark:text-[#f8fafc]">{{ reviewRating.toFixed(1) }} <span class="text-sm font-normal text-slate-400">/ 5.0</span></span>
            </div>
          </div>

          <div>
            <label class="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Título da resenha (opcional)</label>
            <input
              v-model="reviewTitle"
              type="text"
              placeholder="Ex: Uma série inesquecível..."
              class="w-full px-3 py-2 text-sm border border-slate-300 dark:border-[#31394d] rounded-lg bg-white dark:bg-[#131b2e] text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          <div>
            <label class="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Texto da resenha (opcional)</label>
            <RichTextEditor
              v-model="reviewBody"
              placeholder="Escreva suas impressões gerais sobre a série..."
              :rows="5"
            />
          </div>

          <div class="flex items-center gap-2">
            <input
              id="series-spoiler"
              v-model="reviewSpoiler"
              type="checkbox"
              class="rounded border-slate-300 dark:border-[#31394d] text-emerald-600 focus:ring-emerald-500"
            />
            <label for="series-spoiler" class="text-xs text-slate-700 dark:text-slate-300 flex items-center gap-1 cursor-pointer">
              <AlertTriangle class="w-3.5 h-3.5 text-amber-500" />
              Contém spoilers
            </label>
          </div>

          <VisibilityToggle v-model="reviewPublic" />

          <div class="flex justify-end gap-2 pt-2">
            <button
              v-if="series.review"
              @click="isWritingReview = false"
              class="px-4 py-2 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-[#131b2e] rounded-lg cursor-pointer"
            >
              Cancelar
            </button>
            <button
              @click="handleSaveReview"
              :disabled="savingReview"
              class="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-lg disabled:opacity-50 cursor-pointer"
            >
              <span v-if="savingReview">Salvando...</span>
              <span v-else>Salvar Resenha</span>
            </button>
          </div>
        </div>

        <!-- Existing Review Display -->
        <div v-else-if="series.review" class="space-y-4">
          <div class="flex items-center gap-3">
            <StarRating :model-value="series.review.rating" readonly size="md" />
            <VisibilityBadge :is-public="series.review.is_public" />
            <span
              v-if="series.review.has_spoiler"
              class="px-2 py-0.5 text-[11px] font-semibold rounded bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800/40 flex items-center gap-1"
            >
              <AlertTriangle class="w-3 h-3" />
              Contém Spoiler
            </span>
          </div>

          <h3 v-if="series.review.title" class="font-bold text-slate-900 dark:text-[#f8fafc] text-base">
            {{ series.review.title }}
          </h3>

          <div v-if="series.review.body">
            <div v-if="series.review.has_spoiler && !showSpoiler" class="p-4 bg-amber-50/60 dark:bg-amber-950/20 rounded-xl border border-amber-200 dark:border-amber-900/40 text-center space-y-2">
              <p class="text-xs text-amber-800 dark:text-amber-300 font-medium">Esta resenha contém spoilers ocultos para sua proteção.</p>
              <button
                @click="showSpoiler = true"
                class="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-600 dark:text-emerald-400 hover:underline cursor-pointer"
              >
                <Eye class="w-3.5 h-3.5" />
                Exibir resenha com spoilers
              </button>
            </div>

            <div v-else class="space-y-2">
              <RichTextViewer :content="series.review.body" />
              <button
                v-if="series.review.has_spoiler"
                @click="showSpoiler = false"
                class="text-xs text-slate-400 hover:text-slate-600 flex items-center gap-1 cursor-pointer"
              >
                <EyeOff class="w-3.5 h-3.5" />
                Ocultar spoilers
              </button>
            </div>
          </div>
          <p v-else class="text-xs text-slate-400 italic">
            Apenas nota registrada (sem texto de resenha).
          </p>
        </div>
      </div>
    </div>
  </div>
</template>
