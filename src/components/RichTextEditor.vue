<script setup lang="ts">
import { ref, nextTick } from 'vue';
import {
  Bold,
  Italic,
  Heading2,
  List,
  ListOrdered,
  Quote,
  Code,
  Eye,
  Edit3,
} from 'lucide-vue-next';
import RichTextViewer from '@/components/RichTextViewer.vue';

interface Props {
  modelValue?: string;
  placeholder?: string;
  rows?: number;
  disabled?: boolean;
}

const props = withDefaults(defineProps<Props>(), {
  modelValue: '',
  placeholder: 'Escreva sua resenha formatada...',
  rows: 5,
  disabled: false,
});

const emit = defineEmits<{
  (e: 'update:modelValue', value: string): void;
}>();

const textareaRef = ref<HTMLTextAreaElement | null>(null);
const isPreviewMode = ref(false);

function updateValue(val: string) {
  emit('update:modelValue', val);
}

function insertFormatting(prefix: string, suffix: string = '', defaultPlaceholder: string = '') {
  if (props.disabled || isPreviewMode.value) return;

  const textarea = textareaRef.value;
  if (!textarea) return;

  const start = textarea.selectionStart;
  const end = textarea.selectionEnd;
  const currentVal = props.modelValue || '';

  const selectedText = currentVal.substring(start, end);
  const textToInsert = selectedText || defaultPlaceholder;
  const replacement = `${prefix}${textToInsert}${suffix}`;

  const newVal = currentVal.substring(0, start) + replacement + currentVal.substring(end);
  emit('update:modelValue', newVal);

  nextTick(() => {
    textarea.focus();
    const cursorStart = start + prefix.length;
    const cursorEnd = cursorStart + textToInsert.length;
    textarea.setSelectionRange(cursorStart, cursorEnd);
  });
}

function insertLinePrefix(prefix: string, defaultPlaceholder: string = '') {
  if (props.disabled || isPreviewMode.value) return;

  const textarea = textareaRef.value;
  if (!textarea) return;

  const start = textarea.selectionStart;
  const end = textarea.selectionEnd;
  const currentVal = props.modelValue || '';

  const selectedText = currentVal.substring(start, end);
  let replacement = '';

  if (!selectedText) {
    const isAtStartOrNewline = start === 0 || currentVal[start - 1] === '\n';
    const separator = isAtStartOrNewline ? '' : '\n';
    replacement = `${separator}${prefix}${defaultPlaceholder}`;
  } else {
    // Aplica o prefixo a cada linha selecionada
    const lines = selectedText.split('\n');
    replacement = lines.map(line => `${prefix}${line}`).join('\n');
  }

  const newVal = currentVal.substring(0, start) + replacement + currentVal.substring(end);
  emit('update:modelValue', newVal);

  nextTick(() => {
    textarea.focus();
    textarea.setSelectionRange(start, start + replacement.length);
  });
}
</script>

<template>
  <div class="rich-text-editor rounded-xl border border-slate-300 dark:border-[#31394d] bg-white dark:bg-[#131b2e] overflow-hidden focus-within:ring-2 focus-within:ring-emerald-500/50 focus-within:border-emerald-500 transition-all">
    <!-- Toolbar -->
    <div class="flex items-center justify-between border-b border-slate-200 dark:border-[#31394d] bg-slate-50/80 dark:bg-[#1a2337] px-2 py-1.5 flex-wrap gap-1">
      <div class="flex items-center gap-0.5 flex-wrap">
        <button
          type="button"
          :disabled="disabled || isPreviewMode"
          @click="insertFormatting('**', '**', 'negrito')"
          class="p-1.5 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-[#25304b] disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
          title="Negrito (**texto**)"
          data-testid="btn-bold"
        >
          <Bold class="w-3.5 h-3.5" />
        </button>

        <button
          type="button"
          :disabled="disabled || isPreviewMode"
          @click="insertFormatting('*', '*', 'itálico')"
          class="p-1.5 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-[#25304b] disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
          title="Itálico (*texto*)"
          data-testid="btn-italic"
        >
          <Italic class="w-3.5 h-3.5" />
        </button>

        <span class="w-px h-4 bg-slate-300 dark:bg-slate-700 mx-1"></span>

        <button
          type="button"
          :disabled="disabled || isPreviewMode"
          @click="insertLinePrefix('### ', 'Título')"
          class="p-1.5 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-[#25304b] disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
          title="Subtítulo (### Título)"
          data-testid="btn-heading"
        >
          <Heading2 class="w-3.5 h-3.5" />
        </button>

        <button
          type="button"
          :disabled="disabled || isPreviewMode"
          @click="insertLinePrefix('- ', 'Item da lista')"
          class="p-1.5 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-[#25304b] disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
          title="Lista com marcadores (- item)"
          data-testid="btn-ul"
        >
          <List class="w-3.5 h-3.5" />
        </button>

        <button
          type="button"
          :disabled="disabled || isPreviewMode"
          @click="insertLinePrefix('1. ', 'Item ordenado')"
          class="p-1.5 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-[#25304b] disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
          title="Lista numerada (1. item)"
          data-testid="btn-ol"
        >
          <ListOrdered class="w-3.5 h-3.5" />
        </button>

        <button
          type="button"
          :disabled="disabled || isPreviewMode"
          @click="insertLinePrefix('> ', 'Citação')"
          class="p-1.5 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-[#25304b] disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
          title="Citação (> citação)"
          data-testid="btn-quote"
        >
          <Quote class="w-3.5 h-3.5" />
        </button>

        <button
          type="button"
          :disabled="disabled || isPreviewMode"
          @click="insertFormatting('`', '`', 'código')"
          class="p-1.5 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-[#25304b] disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
          title="Código inline (`código`)"
          data-testid="btn-code"
        >
          <Code class="w-3.5 h-3.5" />
        </button>
      </div>

      <!-- Preview toggle -->
      <button
        type="button"
        @click="isPreviewMode = !isPreviewMode"
        class="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold rounded-lg transition-colors cursor-pointer"
        :class="isPreviewMode
          ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-700'
          : 'text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-[#25304b]'"
        data-testid="btn-preview-toggle"
      >
        <Edit3 v-if="isPreviewMode" class="w-3.5 h-3.5" />
        <Eye v-else class="w-3.5 h-3.5" />
        <span>{{ isPreviewMode ? 'Voltar a Escrever' : 'Pré-visualizar' }}</span>
      </button>
    </div>

    <!-- Edit Area or Preview Area -->
    <div class="relative">
      <textarea
        v-if="!isPreviewMode"
        ref="textareaRef"
        :value="modelValue"
        :rows="rows"
        :disabled="disabled"
        :placeholder="placeholder"
        @input="updateValue(($event.target as HTMLTextAreaElement).value)"
        class="w-full px-3.5 py-2.5 text-sm bg-transparent text-slate-900 dark:text-white placeholder-slate-400 focus:outline-hidden resize-y leading-relaxed"
      ></textarea>

      <!-- Preview Mode Display -->
      <div
        v-else
        class="p-4 min-h-[120px] bg-slate-50/50 dark:bg-[#0f172a]/40 text-slate-900 dark:text-white"
        data-testid="preview-container"
      >
        <RichTextViewer v-if="modelValue?.trim()" :content="modelValue" />
        <span v-else class="text-xs text-slate-400 italic">Nada para pré-visualizar ainda.</span>
      </div>
    </div>
  </div>
</template>
