<script setup lang="ts">
import { computed, ref, useId } from 'vue';

const props = withDefaults(
  defineProps<{
    modelValue?: number;
    readonly?: boolean;
    size?: 'sm' | 'md' | 'lg';
    showScore?: boolean;
    ariaLabel?: string;
  }>(),
  {
    modelValue: 0,
    readonly: false,
    size: 'md',
    showScore: true,
  }
);

const emit = defineEmits<{
  (e: 'update:modelValue', value: number): void;
}>();

const uid = useId();
const hoverValue = ref<number | null>(null);

const currentVal = computed(() => {
  return hoverValue.value !== null ? hoverValue.value : (props.modelValue || 0);
});

const starSizeClasses = computed(() => {
  switch (props.size) {
    case 'sm':
      return 'w-4 h-4';
    case 'lg':
      return 'w-7 h-7';
    case 'md':
    default:
      return 'w-5 h-5';
  }
});

const scoreTextClasses = computed(() => {
  switch (props.size) {
    case 'sm':
      return 'text-xs';
    case 'lg':
      return 'text-base font-bold';
    case 'md':
    default:
      return 'text-xs font-semibold';
  }
});

function onHover(val: number) {
  if (props.readonly) return;
  hoverValue.value = val;
}

function onMouseLeave() {
  if (props.readonly) return;
  hoverValue.value = null;
}

function setRating(val: number) {
  if (props.readonly) return;
  // Ensure rating is clamped between 0.5 and 5.0 with step 0.5
  const clamped = Math.min(5.0, Math.max(0.5, Math.round(val * 2) / 2));
  emit('update:modelValue', clamped);
}

function handleKeyDown(event: KeyboardEvent) {
  if (props.readonly) return;
  const current = props.modelValue || 0;
  if (event.key === 'ArrowRight' || event.key === 'ArrowUp') {
    event.preventDefault();
    const next = current <= 0 ? 0.5 : Math.min(5.0, (Math.round(current * 2) + 1) / 2);
    setRating(next);
  } else if (event.key === 'ArrowLeft' || event.key === 'ArrowDown') {
    event.preventDefault();
    const next = Math.max(0.5, (Math.round(current * 2) - 1) / 2);
    setRating(next);
  } else if (event.key === 'Home') {
    event.preventDefault();
    setRating(0.5);
  } else if (event.key === 'End') {
    event.preventDefault();
    setRating(5.0);
  }
}
</script>

<template>
  <div
    class="inline-flex items-center gap-1 select-none focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 rounded"
    :class="{ 'cursor-pointer': !readonly }"
    :tabindex="readonly ? -1 : 0"
    role="slider"
    :aria-valuenow="modelValue"
    aria-valuemin="0.5"
    aria-valuemax="5"
    aria-valuestep="0.5"
    :aria-label="ariaLabel || 'Avaliação de 0,5 a 5 estrelas'"
    @keydown="handleKeyDown"
    @mouseleave="onMouseLeave"
  >
    <!-- Hidden SVG clip path definition for half-star rendering -->
    <svg class="absolute w-0 h-0 overflow-hidden pointer-events-none" aria-hidden="true" focusable="false">
      <defs>
        <clipPath :id="`star-half-clip-${uid}`" clipPathUnits="objectBoundingBox">
          <rect x="0" y="0" width="0.5" height="1" />
        </clipPath>
      </defs>
    </svg>

    <!-- 5 Star items -->
    <div
      v-for="star in 5"
      :key="star"
      class="relative flex items-center justify-center transition-transform"
      :class="[starSizeClasses, !readonly ? 'hover:scale-110' : '']"
    >
      <!-- Base empty star outline -->
      <svg
        class="w-full h-full text-slate-300 dark:text-slate-600 fill-none stroke-current stroke-2 transition-colors duration-150"
        viewBox="0 0 24 24"
        stroke-linecap="round"
        stroke-linejoin="round"
        aria-hidden="true"
      >
        <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
      </svg>

      <!-- Full filled star -->
      <svg
        v-if="currentVal >= star"
        class="absolute inset-0 w-full h-full text-amber-500 fill-amber-500 dark:text-amber-400 dark:fill-amber-400 stroke-amber-500 dark:stroke-amber-400 stroke-1 transition-colors duration-150 pointer-events-none"
        viewBox="0 0 24 24"
        aria-hidden="true"
      >
        <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
      </svg>

      <!-- Half-filled star -->
      <svg
        v-else-if="currentVal >= star - 0.5"
        :clip-path="`url(#star-half-clip-${uid})`"
        class="absolute inset-0 w-full h-full text-amber-500 fill-amber-500 dark:text-amber-400 dark:fill-amber-400 stroke-amber-500 dark:stroke-amber-400 stroke-1 transition-colors duration-150 pointer-events-none"
        style="clip-path: inset(0 50% 0 0);"
        viewBox="0 0 24 24"
        aria-hidden="true"
      >
        <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
      </svg>

      <!-- Interactive click & hover target: Left half (star - 0.5) -->
      <button
        v-if="!readonly"
        type="button"
        tabindex="-1"
        class="absolute inset-y-0 left-0 w-1/2 cursor-pointer z-10 focus:outline-none bg-transparent"
        :title="`${star - 0.5} estrelas`"
        @mouseenter="onHover(star - 0.5)"
        @click.stop="setRating(star - 0.5)"
      />

      <!-- Interactive click & hover target: Right half (star) -->
      <button
        v-if="!readonly"
        type="button"
        tabindex="-1"
        class="absolute inset-y-0 right-0 w-1/2 cursor-pointer z-10 focus:outline-none bg-transparent"
        :title="`${star} estrelas`"
        @mouseenter="onHover(star)"
        @click.stop="setRating(star)"
      />
    </div>

    <!-- Numeric score indicator -->
    <span
      v-if="showScore && currentVal > 0"
      class="text-slate-600 dark:text-slate-400 ml-1.5 tabular-nums"
      :class="scoreTextClasses"
    >
      {{ Number(currentVal).toFixed(1) }}
    </span>
  </div>
</template>
