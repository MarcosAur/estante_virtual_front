<script setup lang="ts">
import { ref, onMounted, onUnmounted, computed } from 'vue';
import { useRoute, useRouter, RouterLink } from 'vue-router';
import { tagsApi } from '@/api/tags';
import { useSeriesStore } from '@/stores/series';
import { useGlobalLoading } from '@/composables/useGlobalLoading';
import type { SeriesStatus, Tag } from '@/types';
import type { SeasonInput } from '@/api/series';
import { ArrowLeft, Check, Upload, Trash2, Plus } from 'lucide-vue-next';
import AuthImage from '@/components/AuthImage.vue';

const route = useRoute();
const router = useRouter();
const seriesStore = useSeriesStore();
const { isGlobalLoading, withGlobalLoading } = useGlobalLoading();

const isEditing = computed(() => !!route.params.id);
const seriesId = computed(() => route.params.id as string);

// Form fields
const title = ref('');
const director = ref('');
const genre = ref('');
const status = ref<SeriesStatus>('want_to_watch');
const synopsis = ref('');
const selectedTagIds = ref<string[]>([]);
const initialSeasons = ref<SeasonInput[]>([]);

// Poster upload state
const posterFile = ref<File | null>(null);
const posterPreviewUrl = ref<string | null>(null);
const existingPosterUrl = ref<string | null>(null);
const removePosterRequested = ref(false);
const fileInputRef = ref<HTMLInputElement | null>(null);
const posterError = ref('');
const isDragging = ref(false);

// Tags
const availableTags = ref<Tag[]>([]);
const newTagName = ref('');
const creatingTag = ref(false);

const saving = ref(false);
const error = ref('');

onMounted(async () => {
  try {
    availableTags.value = await tagsApi.getTags();
  } catch {}

  if (isEditing.value) {
    const series = await seriesStore.fetchOne(seriesId.value, { background: false });
    if (series) {
      title.value = series.title;
      director.value = series.director || '';
      genre.value = series.genre || '';
      status.value = series.status;
      synopsis.value = series.synopsis || '';
      selectedTagIds.value = series.tags?.map((t) => t.id) || [];
      if (series.poster_url) {
        existingPosterUrl.value = series.poster_url;
      }
    }
  }
});

onUnmounted(() => {
  if (posterPreviewUrl.value) {
    URL.revokeObjectURL(posterPreviewUrl.value);
  }
});

function addSeasonRow() {
  const nextNumber = initialSeasons.value.length > 0
    ? Math.max(...initialSeasons.value.map((s) => s.season_number)) + 1
    : 1;
  initialSeasons.value.push({
    season_number: nextNumber,
    title: '',
    episodes_count: 10,
    release_year: new Date().getFullYear(),
  });
}

function removeSeasonRow(index: number) {
  initialSeasons.value.splice(index, 1);
}

function handlePosterFileSelect(event: Event) {
  const target = event.target as HTMLInputElement;
  const file = target.files?.[0];
  if (file) {
    validateAndSetPosterFile(file);
  }
}

function handleDrop(e: DragEvent) {
  isDragging.value = false;
  const file = e.dataTransfer?.files?.[0];
  if (file) {
    validateAndSetPosterFile(file);
  }
}

function validateAndSetPosterFile(file: File) {
  posterError.value = '';
  const validTypes = ['image/png', 'image/jpeg', 'image/jpg'];
  const validExtensions = /\.(png|jpe?g)$/i;

  if (!validTypes.includes(file.type) && !validExtensions.test(file.name)) {
    posterError.value = 'Formato inválido. Apenas fotos em formato PNG, JPG ou JPEG são permitidas.';
    if (fileInputRef.value) fileInputRef.value.value = '';
    posterFile.value = null;
    return;
  }

  if (file.size > 5 * 1024 * 1024) {
    posterError.value = 'O arquivo selecionado excede o limite de 5 MB. Escolha uma foto de até 5 MB.';
    if (fileInputRef.value) fileInputRef.value.value = '';
    posterFile.value = null;
    return;
  }

  if (posterPreviewUrl.value) {
    URL.revokeObjectURL(posterPreviewUrl.value);
  }

  posterFile.value = file;
  posterPreviewUrl.value = URL.createObjectURL(file);
  removePosterRequested.value = false;
}

function removePoster() {
  if (posterPreviewUrl.value) {
    URL.revokeObjectURL(posterPreviewUrl.value);
    posterPreviewUrl.value = null;
  }
  posterFile.value = null;
  if (fileInputRef.value) {
    fileInputRef.value.value = '';
  }
  if (existingPosterUrl.value) {
    removePosterRequested.value = true;
    existingPosterUrl.value = null;
  }
  posterError.value = '';
}

async function handleCreateTag() {
  if (!newTagName.value.trim() || creatingTag.value || isGlobalLoading.value) return;
  creatingTag.value = true;
  try {
    await withGlobalLoading(async () => {
      const created = await tagsApi.createTag({ name: newTagName.value.trim() });
      availableTags.value.push(created);
      selectedTagIds.value.push(created.id);
      newTagName.value = '';
    }, 'Criando tag...');
  } catch (err: any) {
    alert(err.response?.data?.message || 'Erro ao criar tag');
  } finally {
    creatingTag.value = false;
  }
}

function toggleTag(tagId: string) {
  const index = selectedTagIds.value.indexOf(tagId);
  if (index === -1) {
    selectedTagIds.value.push(tagId);
  } else {
    selectedTagIds.value.splice(index, 1);
  }
}

async function handleSubmit() {
  if (saving.value || isGlobalLoading.value) return;
  if (posterError.value) {
    error.value = posterError.value;
    return;
  }
  error.value = '';
  saving.value = true;
  try {
    const loadingMsg = isEditing.value ? 'Atualizando série...' : 'Salvando série...';
    await withGlobalLoading(async () => {
      const payload: any = {
        title: title.value,
        director: director.value || null,
        genre: genre.value || null,
        status: status.value,
        synopsis: synopsis.value || null,
        tag_ids: selectedTagIds.value,
      };

      if (posterFile.value) {
        payload.poster = posterFile.value;
      }

      if (!isEditing.value && initialSeasons.value.length > 0) {
        payload.seasons = initialSeasons.value.map((s) => ({
          season_number: s.season_number,
          title: s.title || null,
          episodes_count: s.episodes_count,
          release_year: s.release_year || null,
        }));
      }

      if (isEditing.value) {
        if (removePosterRequested.value && !posterFile.value) {
          await seriesStore.deletePoster(seriesId.value);
        }
        await seriesStore.updateSeries(seriesId.value, payload);
        router.push(`/series/${seriesId.value}`);
      } else {
        const created = await seriesStore.createSeries(payload);
        router.push(`/series/${created.id}`);
      }
    }, loadingMsg);
  } catch (err: any) {
    error.value =
      err.response?.data?.errors?.poster?.[0] ||
      err.response?.data?.message ||
      'Ocorreu um erro ao salvar a série. Verifique os dados informados.';
  } finally {
    saving.value = false;
  }
}
</script>

<template>
  <div class="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
    <!-- Header -->
    <div class="flex items-center gap-3">
      <RouterLink
        :to="isEditing ? `/series/${seriesId}` : '/series'"
        class="p-2 text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-[#f8fafc] rounded-lg hover:bg-slate-100 dark:hover:bg-[#1e293b] transition-colors"
      >
        <ArrowLeft class="w-5 h-5" />
      </RouterLink>
      <div>
        <h1 class="text-2xl font-bold text-slate-900 dark:text-[#f8fafc]">
          {{ isEditing ? 'Editar Série' : 'Adicionar Série' }}
        </h1>
        <p class="text-sm text-slate-500 dark:text-[#94a3b8]">
          {{ isEditing ? 'Atualize as informações da série' : 'Cadastre uma série e suas temporadas' }}
        </p>
      </div>
    </div>

    <!-- Error notice -->
    <div v-if="error" class="p-4 rounded-xl bg-rose-50 text-rose-700 text-sm font-medium border border-rose-200">
      {{ error }}
    </div>

    <!-- Main Form -->
    <form @submit.prevent="handleSubmit" class="bg-white dark:bg-[#131b2e] p-6 sm:p-8 rounded-2xl border border-[#e2e8f0] dark:border-[#1e293b] shadow-xs space-y-6 transition-colors duration-200">
      <div class="space-y-4">
        <!-- Title -->
        <div>
          <label class="block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1">
            Título da Série <span class="text-rose-500">*</span>
          </label>
          <input
            v-model="title"
            type="text"
            required
            placeholder="Ex: Breaking Bad"
            class="w-full px-3.5 py-2 border border-slate-300 dark:border-[#31394d] rounded-lg text-sm bg-white dark:bg-[#1e293b] text-slate-900 dark:text-[#f8fafc] focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />
        </div>

        <!-- Director & Genre -->
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label class="block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1">
              Diretor / Criador
            </label>
            <input
              v-model="director"
              type="text"
              placeholder="Ex: Vince Gilligan"
              class="w-full px-3.5 py-2 border border-slate-300 dark:border-[#31394d] rounded-lg text-sm bg-white dark:bg-[#1e293b] text-slate-900 dark:text-[#f8fafc] focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          <div>
            <label class="block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1">
              Gênero
            </label>
            <input
              v-model="genre"
              type="text"
              placeholder="Ex: Drama, Suspense"
              class="w-full px-3.5 py-2 border border-slate-300 dark:border-[#31394d] rounded-lg text-sm bg-white dark:bg-[#1e293b] text-slate-900 dark:text-[#f8fafc] focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>
        </div>

        <!-- Status -->
        <div>
          <label class="block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1">
            Status
          </label>
          <select
            v-model="status"
            class="w-full px-3.5 py-2 border border-slate-300 dark:border-[#31394d] rounded-lg text-sm bg-white dark:bg-[#1e293b] text-slate-900 dark:text-[#f8fafc] focus:outline-none focus:ring-2 focus:ring-emerald-500"
          >
            <option value="want_to_watch">Quero assistir</option>
            <option value="watching">Assistindo</option>
            <option value="watched">Assistida</option>
          </select>
        </div>

        <!-- Initial Seasons (only on create; in edit mode seasons are managed in SeriesDetailView) -->
        <div v-if="!isEditing" class="space-y-3 pt-2 border-t border-slate-100 dark:border-[#1e293b]">
          <div class="flex items-center justify-between">
            <div>
              <label class="block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                Temporadas (opcional)
              </label>
              <p class="text-[11px] text-slate-400">Você também poderá adicionar ou editar temporadas depois na página da série.</p>
            </div>
            <button
              type="button"
              @click="addSeasonRow"
              class="inline-flex items-center gap-1 text-xs font-semibold text-emerald-600 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 px-2.5 py-1.5 rounded-lg transition-colors cursor-pointer"
            >
              <Plus class="w-3.5 h-3.5" />
              Adicionar Temporada
            </button>
          </div>

          <div v-if="initialSeasons.length > 0" class="space-y-2.5">
            <div
              v-for="(season, idx) in initialSeasons"
              :key="idx"
              class="grid grid-cols-12 gap-2 items-end p-3 rounded-xl bg-slate-50 dark:bg-[#182338] border border-slate-200 dark:border-[#31394d]"
            >
              <div class="col-span-3 sm:col-span-2">
                <label class="block text-[11px] font-medium text-slate-600 dark:text-slate-300 mb-1">Temp. Nº</label>
                <input
                  v-model.number="season.season_number"
                  type="number"
                  min="1"
                  required
                  class="w-full px-2 py-1.5 text-xs border border-slate-300 dark:border-[#31394d] rounded-lg bg-white dark:bg-[#131b2e] text-slate-900 dark:text-white"
                />
              </div>
              <div class="col-span-9 sm:col-span-4">
                <label class="block text-[11px] font-medium text-slate-600 dark:text-slate-300 mb-1">Título (opcional)</label>
                <input
                  v-model="season.title"
                  type="text"
                  placeholder="Ex: Temporada 1"
                  class="w-full px-2 py-1.5 text-xs border border-slate-300 dark:border-[#31394d] rounded-lg bg-white dark:bg-[#131b2e] text-slate-900 dark:text-white"
                />
              </div>
              <div class="col-span-5 sm:col-span-3">
                <label class="block text-[11px] font-medium text-slate-600 dark:text-slate-300 mb-1">Episódios *</label>
                <input
                  v-model.number="season.episodes_count"
                  type="number"
                  min="1"
                  required
                  class="w-full px-2 py-1.5 text-xs border border-slate-300 dark:border-[#31394d] rounded-lg bg-white dark:bg-[#131b2e] text-slate-900 dark:text-white"
                />
              </div>
              <div class="col-span-5 sm:col-span-2">
                <label class="block text-[11px] font-medium text-slate-600 dark:text-slate-300 mb-1">Ano</label>
                <input
                  v-model.number="season.release_year"
                  type="number"
                  min="1900"
                  max="2100"
                  class="w-full px-2 py-1.5 text-xs border border-slate-300 dark:border-[#31394d] rounded-lg bg-white dark:bg-[#131b2e] text-slate-900 dark:text-white"
                />
              </div>
              <div class="col-span-2 sm:col-span-1 flex justify-end">
                <button
                  type="button"
                  @click="removeSeasonRow(idx)"
                  class="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg cursor-pointer"
                  title="Remover temporada"
                >
                  <Trash2 class="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        </div>

        <!-- Poster Upload / Preview -->
        <div>
          <label class="block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1">
            Pôster da Série (máx. 5 MB - PNG, JPG, JPEG)
          </label>

          <div v-if="posterPreviewUrl || existingPosterUrl" class="flex flex-col sm:flex-row items-center sm:items-start gap-4 p-4 border border-slate-200 dark:border-[#31394d] rounded-xl bg-slate-50 dark:bg-[#182338]">
            <div class="relative w-24 aspect-[2/3] rounded-lg overflow-hidden shadow-xs border border-slate-200 dark:border-[#31394d] bg-slate-100 dark:bg-[#131b2e] shrink-0">
              <img
                v-if="posterPreviewUrl"
                :src="posterPreviewUrl"
                alt="Prévia do pôster"
                class="w-full h-full object-cover"
              />
              <AuthImage
                v-else-if="existingPosterUrl"
                :src="existingPosterUrl"
                alt="Pôster atual"
                class="w-full h-full object-cover"
              />
            </div>

            <div class="flex flex-col justify-between gap-2 text-center sm:text-left">
              <div class="text-xs text-slate-600 dark:text-slate-300 font-medium">
                <span v-if="posterFile">{{ posterFile.name }} ({{ (posterFile.size / 1024 / 1024).toFixed(2) }} MB)</span>
                <span v-else>Pôster atual da série</span>
              </div>
              <div class="flex items-center justify-center sm:justify-start gap-2 pt-1">
                <button
                  type="button"
                  @click="fileInputRef?.click()"
                  class="px-3 py-1.5 text-xs font-semibold bg-white dark:bg-[#131b2e] border border-slate-300 dark:border-[#31394d] text-slate-700 dark:text-slate-200 rounded-lg hover:bg-slate-100 dark:hover:bg-[#1e293b] transition-colors cursor-pointer flex items-center gap-1.5"
                >
                  <Upload class="w-3.5 h-3.5" />
                  Trocar foto
                </button>
                <button
                  type="button"
                  @click="removePoster"
                  class="px-3 py-1.5 text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-lg transition-colors cursor-pointer flex items-center gap-1"
                >
                  <Trash2 class="w-3.5 h-3.5" />
                  Remover
                </button>
              </div>
            </div>
          </div>

          <div
            v-else
            @dragover.prevent="isDragging = true"
            @dragleave.prevent="isDragging = false"
            @drop.prevent="handleDrop"
            @click="fileInputRef?.click()"
            :class="[
              isDragging
                ? 'border-emerald-500 bg-emerald-50/50 dark:bg-emerald-950/30'
                : 'border-slate-300 dark:border-[#31394d] hover:border-emerald-400 dark:hover:border-emerald-500 bg-slate-50/50 dark:bg-[#1e293b]/50'
            ]"
            class="mt-1 border-2 border-dashed rounded-xl p-6 text-center cursor-pointer transition-colors"
          >
            <div class="flex flex-col items-center gap-2">
              <div class="p-2.5 bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 rounded-full">
                <Upload class="w-5 h-5" />
              </div>
              <div class="text-xs font-semibold text-slate-700 dark:text-slate-200">
                Clique ou arraste uma imagem para o pôster
              </div>
              <div class="text-[11px] text-slate-400">
                PNG, JPG ou JPEG (Máximo 5 MB)
              </div>
            </div>
          </div>

          <input
            ref="fileInputRef"
            type="file"
            accept=".png,.jpg,.jpeg,image/png,image/jpeg"
            class="hidden"
            @change="handlePosterFileSelect"
          />

          <p v-if="posterError" class="mt-1.5 text-xs text-rose-600 dark:text-rose-400 font-medium">
            {{ posterError }}
          </p>
        </div>

        <!-- Synopsis -->
        <div>
          <label class="block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1">
            Sinopse
          </label>
          <textarea
            v-model="synopsis"
            rows="4"
            placeholder="Resumo ou descrição sobre a série..."
            class="w-full px-3.5 py-2 border border-slate-300 dark:border-[#31394d] rounded-lg text-sm bg-white dark:bg-[#1e293b] text-slate-900 dark:text-[#f8fafc] focus:outline-none focus:ring-2 focus:ring-emerald-500"
          ></textarea>
        </div>

        <!-- Tags Section -->
        <div class="pt-2 border-t border-slate-100 dark:border-[#1e293b] space-y-3">
          <label class="block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
            Tags / Categorias
          </label>

          <div v-if="availableTags.length > 0" class="flex flex-wrap gap-2">
            <button
              v-for="tag in availableTags"
              :key="tag.id"
              type="button"
              @click="toggleTag(tag.id)"
              class="px-3 py-1 rounded-full text-xs font-semibold border transition-all flex items-center gap-1 cursor-pointer"
              :class="[
                selectedTagIds.includes(tag.id)
                  ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                  : 'bg-slate-50 dark:bg-[#1e293b] text-slate-600 dark:text-slate-300 border-slate-200 dark:border-[#31394d] hover:border-slate-300 dark:hover:border-slate-600'
              ]"
            >
              <Check v-if="selectedTagIds.includes(tag.id)" class="w-3 h-3" />
              <span>#{{ tag.name }}</span>
            </button>
          </div>

          <div class="flex gap-2 max-w-sm">
            <input
              v-model="newTagName"
              type="text"
              placeholder="Nova tag (ex: Suspense)"
              @keyup.enter.prevent="handleCreateTag"
              class="flex-1 px-3 py-1.5 text-xs border border-slate-300 dark:border-[#31394d] rounded-lg bg-white dark:bg-[#1e293b] text-slate-900 dark:text-[#f8fafc]"
            />
            <button
              type="button"
              @click="handleCreateTag"
              :disabled="!newTagName.trim() || creatingTag"
              class="px-3 py-1.5 text-xs font-semibold bg-slate-100 dark:bg-[#1e293b] hover:bg-slate-200 dark:hover:bg-[#31394d] text-slate-700 dark:text-slate-200 rounded-lg cursor-pointer"
            >
              Criar Tag
            </button>
          </div>
        </div>
      </div>

      <!-- Submit Buttons -->
      <div class="pt-4 border-t border-slate-100 dark:border-[#1e293b] flex justify-end gap-3">
        <RouterLink
          :to="isEditing ? `/series/${seriesId}` : '/series'"
          class="px-4 py-2 text-sm font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#1e293b] rounded-xl"
        >
          Cancelar
        </RouterLink>
        <button
          type="submit"
          :disabled="saving || isGlobalLoading"
          class="px-6 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold rounded-xl shadow-xs disabled:opacity-50 cursor-pointer"
        >
          {{ saving ? 'Salvando...' : (isEditing ? 'Salvar Alterações' : 'Adicionar Série') }}
        </button>
      </div>
    </form>
  </div>
</template>
