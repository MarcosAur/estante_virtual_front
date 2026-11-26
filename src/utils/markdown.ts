/**
 * Utility to safely parse lightweight Markdown into HTML with strict XSS sanitization.
 */

export function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function renderSafeMarkdown(markdown: string): string {
  if (!markdown) return '';

  // 1. Escapar todo o conteúdo HTML para garantir imunidade absoluta contra XSS
  const escaped = escapeHtml(markdown);

  // Normalizar quebras de linha
  const lines = escaped.split(/\r?\n/);
  const result: string[] = [];

  let inUl = false;
  let inOl = false;
  let inBlockquote = false;

  const closeOpenLists = () => {
    if (inUl) {
      result.push('</ul>');
      inUl = false;
    }
    if (inOl) {
      result.push('</ol>');
      inOl = false;
    }
  };

  const closeBlockquote = () => {
    if (inBlockquote) {
      result.push('</blockquote>');
      inBlockquote = false;
    }
  };

  for (let i = 0; i < lines.length; i++) {
    let line = lines[i];
    const trimmed = line.trim();

    // Linha vazia fecha blocos de lista e citação
    if (!trimmed) {
      closeOpenLists();
      closeBlockquote();
      result.push('');
      continue;
    }

    // Blockquote (> texto)
    if (trimmed.startsWith('&gt; ')) {
      closeOpenLists();
      if (!inBlockquote) {
        result.push('<blockquote class="border-l-4 border-emerald-500/60 pl-3 my-2 text-slate-600 dark:text-slate-400 italic">');
        inBlockquote = true;
      }
      const quoteContent = formatInline(trimmed.substring(5).trim());
      result.push(`<p>${quoteContent}</p>`);
      continue;
    } else {
      closeBlockquote();
    }

    // Headings (### , ## , # )
    if (trimmed.startsWith('### ')) {
      closeOpenLists();
      const content = formatInline(trimmed.substring(4).trim());
      result.push(`<h4 class="text-sm font-bold text-slate-900 dark:text-white mt-3 mb-1">${content}</h4>`);
      continue;
    }
    if (trimmed.startsWith('## ')) {
      closeOpenLists();
      const content = formatInline(trimmed.substring(3).trim());
      result.push(`<h3 class="text-base font-bold text-slate-900 dark:text-white mt-4 mb-1.5">${content}</h3>`);
      continue;
    }
    if (trimmed.startsWith('# ')) {
      closeOpenLists();
      const content = formatInline(trimmed.substring(2).trim());
      result.push(`<h2 class="text-lg font-extrabold text-slate-900 dark:text-white mt-4 mb-2">${content}</h2>`);
      continue;
    }

    // Unordered List (- item ou * item)
    const ulMatch = line.match(/^(\s*)(?:-|\*)\s+(.+)$/);
    if (ulMatch) {
      if (inOl) {
        result.push('</ol>');
        inOl = false;
      }
      if (!inUl) {
        result.push('<ul class="list-disc list-inside space-y-1 my-2 text-slate-700 dark:text-slate-300">');
        inUl = true;
      }
      result.push(`<li>${formatInline(ulMatch[2].trim())}</li>`);
      continue;
    }

    // Ordered List (1. item)
    const olMatch = line.match(/^(\s*)\d+\.\s+(.+)$/);
    if (olMatch) {
      if (inUl) {
        result.push('</ul>');
        inUl = false;
      }
      if (!inOl) {
        result.push('<ol class="list-decimal list-inside space-y-1 my-2 text-slate-700 dark:text-slate-300">');
        inOl = true;
      }
      result.push(`<li>${formatInline(olMatch[2].trim())}</li>`);
      continue;
    }

    // Linha de texto comum
    closeOpenLists();
    result.push(`<p class="my-1 text-slate-700 dark:text-slate-300 leading-relaxed">${formatInline(trimmed)}</p>`);
  }

  closeOpenLists();
  closeBlockquote();

  return result.join('\n').trim();
}

/**
 * Formata marcações inline: Negrito, Itálico, Riscado, Código
 */
export function formatInline(text: string): string {
  return text
    // Código inline: `código`
    .replace(/`([^`]+)`/g, '<code class="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-[#1e293b] text-emerald-600 dark:text-emerald-400 font-mono text-xs border border-slate-200 dark:border-slate-800">$1</code>')
    // Negrito: **texto** ou __texto__
    .replace(/\*\*([^*]+)\*\*/g, '<strong class="font-bold text-slate-900 dark:text-white">$1</strong>')
    .replace(/__([^_]+)__/g, '<strong class="font-bold text-slate-900 dark:text-white">$1</strong>')
    // Riscado: ~~texto~~
    .replace(/~~([^~]+)~~/g, '<del class="line-through text-slate-400">$1</del>')
    // Itálico: *texto* ou _texto_
    .replace(/\*([^*]+)\*/g, '<em class="italic">$1</em>')
    .replace(/_([^_]+)_/g, '<em class="italic">$1</em>');
}
