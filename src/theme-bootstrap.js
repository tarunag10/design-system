// Applies the saved or system theme before first paint, so dark-mode users do
// not see a light flash while the module bundle loads. Classic script: no imports.
(function applyThemeBeforePaint() {
  var storageKey = 'open-access-uk:theme';
  var stored = null;

  try {
    stored = window.localStorage.getItem(storageKey);
  } catch (error) {
    stored = null;
  }

  var theme = stored === 'light' || stored === 'dark' ? stored : null;

  if (!theme) {
    try {
      theme = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    } catch (error) {
      theme = 'light';
    }
  }

  document.documentElement.setAttribute('data-theme', theme);
})();
