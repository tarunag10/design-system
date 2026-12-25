// Shared theme helpers, kept dependency-free so they can be unit tested
// without a browser or a parent shared/ directory.
export const THEME_STORAGE_KEY = 'open-access-uk:theme';

const VALID_THEMES = new Set(['light', 'dark']);

export function resolveInitialTheme({ stored, prefersDark } = {}) {
  if (VALID_THEMES.has(stored)) return stored;
  return prefersDark ? 'dark' : 'light';
}

export function nextTheme(current) {
  return current === 'dark' ? 'light' : 'dark';
}
