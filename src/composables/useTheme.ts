import { ref, watchEffect } from 'vue';

export const THEME_STORAGE_KEY = 'edith_theme';
export const LEGACY_THEME_STORAGE_KEY = 'booktrack_theme';

function applyThemeDomAndStorage(val: 'light' | 'dark') {
  if (typeof localStorage !== 'undefined') {
    localStorage.setItem(THEME_STORAGE_KEY, val);
  }
  if (typeof document !== 'undefined') {
    if (val === 'dark') {
      document.documentElement.setAttribute('data-theme', 'dark');
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.setAttribute('data-theme', 'light');
      document.documentElement.classList.remove('dark');
    }
  }
}

function getInitialTheme(): 'light' | 'dark' {
  if (typeof localStorage !== 'undefined') {
    const stored = localStorage.getItem(THEME_STORAGE_KEY) || localStorage.getItem(LEGACY_THEME_STORAGE_KEY);
    if (stored === 'dark' || stored === 'light') {
      return stored;
    }
  }
  const prefersDark = typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
  return prefersDark ? 'dark' : 'light';
}

const theme = ref<'light' | 'dark'>(getInitialTheme());

// Apply initially
applyThemeDomAndStorage(theme.value);

export function useTheme() {
  function toggleTheme() {
    const next = theme.value === 'dark' ? 'light' : 'dark';
    theme.value = next;
    applyThemeDomAndStorage(next);
  }

  function setTheme(val: 'light' | 'dark') {
    if (val === 'dark' || val === 'light') {
      theme.value = val;
      applyThemeDomAndStorage(val);
    }
  }

  watchEffect(() => {
    applyThemeDomAndStorage(theme.value);
  });

  return {
    theme,
    toggleTheme,
    setTheme,
  };
}
