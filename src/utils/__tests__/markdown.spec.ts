import { describe, expect, it } from 'vitest';
import { escapeHtml, renderSafeMarkdown, formatInline } from '../markdown';

describe('markdown utility & XSS sanitizer', () => {
  describe('escapeHtml', () => {
    it('escapes &, <, >, ", and \'', () => {
      const input = '<div class="alert" data-val=\'test\'>Rock & Roll</div>';
      const expected = '&lt;div class=&quot;alert&quot; data-val=&#39;test&#39;&gt;Rock &amp; Roll&lt;/div&gt;';
      expect(escapeHtml(input)).toBe(expected);
    });
  });

  describe('renderSafeMarkdown - XSS immunity', () => {
    it('neutralizes <script> tags', () => {
      const malicious = '<script>alert("XSS")</script>';
      const result = renderSafeMarkdown(malicious);
      expect(result).not.toContain('<script>');
      expect(result).toContain('&lt;script&gt;');
    });

    it('neutralizes onerror attributes and malicious tags like <img> or <iframe>', () => {
      const malicious = '<img src="x" onerror="alert(1)"> <iframe src="evil.com"></iframe>';
      const result = renderSafeMarkdown(malicious);
      expect(result).not.toContain('<img');
      expect(result).not.toContain('<iframe');
      expect(result).toContain('&lt;img');
      expect(result).toContain('&lt;iframe');
    });

    it('handles empty or null inputs gracefully', () => {
      expect(renderSafeMarkdown('')).toBe('');
      expect(renderSafeMarkdown(null as any)).toBe('');
      expect(renderSafeMarkdown(undefined as any)).toBe('');
    });
  });

  describe('renderSafeMarkdown - Formatting syntax', () => {
    it('renders bold and italic formatting', () => {
      const md = 'Este é um **texto em negrito** e este é *itálico*.';
      const result = renderSafeMarkdown(md);
      expect(result).toContain('<strong class="font-bold text-slate-900 dark:text-white">texto em negrito</strong>');
      expect(result).toContain('<em class="italic">itálico</em>');
    });

    it('renders headings (###, ##, #)', () => {
      const h3 = '### Título Nível 3';
      expect(renderSafeMarkdown(h3)).toContain('<h4 class="text-sm font-bold text-slate-900 dark:text-white mt-3 mb-1">Título Nível 3</h4>');

      const h2 = '## Título Nível 2';
      expect(renderSafeMarkdown(h2)).toContain('<h3 class="text-base font-bold text-slate-900 dark:text-white mt-4 mb-1.5">Título Nível 2</h3>');

      const h1 = '# Título Nível 1';
      expect(renderSafeMarkdown(h1)).toContain('<h2 class="text-lg font-extrabold text-slate-900 dark:text-white mt-4 mb-2">Título Nível 1</h2>');
    });

    it('renders unordered lists', () => {
      const md = '- Item 1\n- Item 2\n- Item 3';
      const result = renderSafeMarkdown(md);
      expect(result).toContain('<ul class="list-disc list-inside space-y-1 my-2 text-slate-700 dark:text-slate-300">');
      expect(result).toContain('<li>Item 1</li>');
      expect(result).toContain('<li>Item 2</li>');
      expect(result).toContain('<li>Item 3</li>');
      expect(result).toContain('</ul>');
    });

    it('renders ordered lists', () => {
      const md = '1. Primeiro passo\n2. Segundo passo';
      const result = renderSafeMarkdown(md);
      expect(result).toContain('<ol class="list-decimal list-inside space-y-1 my-2 text-slate-700 dark:text-slate-300">');
      expect(result).toContain('<li>Primeiro passo</li>');
      expect(result).toContain('<li>Segundo passo</li>');
      expect(result).toContain('</ol>');
    });

    it('renders blockquotes', () => {
      const md = '> Esta é uma citação importante.';
      const result = renderSafeMarkdown(md);
      expect(result).toContain('<blockquote class="border-l-4 border-emerald-500/60 pl-3 my-2 text-slate-600 dark:text-slate-400 italic">');
      expect(result).toContain('Esta é uma citação importante.');
      expect(result).toContain('</blockquote>');
    });

    it('renders inline code and strikethrough', () => {
      const md = 'Veja o código `npm run test` e ~~removido~~.';
      const result = renderSafeMarkdown(md);
      expect(result).toContain('<code class="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-[#1e293b] text-emerald-600 dark:text-emerald-400 font-mono text-xs border border-slate-200 dark:border-slate-800">npm run test</code>');
      expect(result).toContain('<del class="line-through text-slate-400">removido</del>');
    });
  });
});
