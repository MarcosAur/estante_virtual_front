import { describe, expect, it, beforeEach, vi } from 'vitest';
import { useTheme, THEME_STORAGE_KEY, LEGACY_THEME_STORAGE_KEY } from '../useTheme';

describe('useTheme composable', () => {
  beforeEach(() => {
    localStorage.clear();
    document.documentElement.classList.remove('dark');
    document.documentElement.removeAttribute('data-theme');
    vi.clearAllMocks();
  });

  it('uses EDITH storage key constant by default', () => {
    expect(THEME_STORAGE_KEY).toBe('edith_theme');
    expect(LEGACY_THEME_STORAGE_KEY).toBe('booktrack_theme');
  });

  it('toggles theme and updates document attributes and localStorage under edith_theme', () => {
    const { theme, toggleTheme } = useTheme();
    const initialTheme = theme.value;
    const targetTheme = initialTheme === 'dark' ? 'light' : 'dark';

    toggleTheme();

    expect(theme.value).toBe(targetTheme);
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe(targetTheme);
    expect(document.documentElement.getAttribute('data-theme')).toBe(targetTheme);
  });

  it('safely falls back without throwing when localStorage has legacy or invalid input', () => {
    const { setTheme, theme } = useTheme();

    // Attempt invalid type
    // @ts-expect-error test invalid string
    setTheme('invalid-script-injection');

    // Theme should retain a safe valid state
    expect(['light', 'dark']).toContain(theme.value);
  });
});
