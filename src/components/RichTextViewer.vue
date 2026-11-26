<script setup lang="ts">
import { computed } from 'vue';
import { renderSafeMarkdown } from '@/utils/markdown';

interface Props {
  content?: string;
  clampLines?: number;
}

const props = withDefaults(defineProps<Props>(), {
  content: '',
  clampLines: undefined,
});

const formattedHtml = computed(() => {
  return renderSafeMarkdown(props.content || '');
});

const clampStyle = computed(() => {
  if (props.clampLines && props.clampLines > 0) {
    return {
      display: '-webkit-box',
      WebkitLineClamp: props.clampLines,
      WebkitBoxOrient: 'vertical',
      overflow: 'hidden',
    } as Record<string, string | number>;
  }
  return {};
});
</script>

<template>
  <div
    class="rich-text-viewer text-sm leading-relaxed text-slate-700 dark:text-slate-300 break-words"
    :style="clampStyle"
    v-html="formattedHtml"
  ></div>
</template>

<style scoped>
.rich-text-viewer :deep(h2),
.rich-text-viewer :deep(h3),
.rich-text-viewer :deep(h4) {
  margin-top: 0.75rem;
  margin-bottom: 0.25rem;
  font-weight: 700;
}

.rich-text-viewer :deep(p) {
  margin-bottom: 0.5rem;
}

.rich-text-viewer :deep(p:last-child) {
  margin-bottom: 0;
}

.rich-text-viewer :deep(ul),
.rich-text-viewer :deep(ol) {
  margin-top: 0.5rem;
  margin-bottom: 0.5rem;
  padding-left: 1.25rem;
}

.rich-text-viewer :deep(ul) {
  list-style-type: disc;
}

.rich-text-viewer :deep(ol) {
  list-style-type: decimal;
}

.rich-text-viewer :deep(li) {
  margin-bottom: 0.25rem;
}

.rich-text-viewer :deep(blockquote) {
  border-left-width: 4px;
  border-color: #10b981;
  padding-left: 0.75rem;
  margin-top: 0.5rem;
  margin-bottom: 0.5rem;
  font-style: italic;
  color: #64748b;
}

:global(.dark) .rich-text-viewer :deep(blockquote) {
  color: #94a3b8;
}
</style>
