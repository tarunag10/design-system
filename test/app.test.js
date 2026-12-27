import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';

const indexHtml = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const THEME_KEY = 'open-access-uk:theme';
const SHORTLIST_KEY = 'open-access-uk.component-shortlist';

let loadCount = 0;

const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

async function loadApp({
  storedTheme,
  storedShortlist,
  prefersDark = false,
  clipboard = 'ok',
  execCommand
} = {}) {
  const dom = new JSDOM(indexHtml, { url: 'https://example.test/' });
  const { window } = dom;
  const copied = [];
  const downloads = [];
  const revokes = [];

  window.matchMedia = () => ({
    matches: Boolean(prefersDark),
    addEventListener() {},
    removeEventListener() {}
  });
  if (clipboard === 'ok') {
    Object.defineProperty(window.navigator, 'clipboard', {
      value: {
        writeText: async (value) => {
          copied.push(value);
        }
      },
      configurable: true
    });
  } else if (clipboard === 'rejects') {
    Object.defineProperty(window.navigator, 'clipboard', {
      value: {
        writeText: async () => {
          throw new Error('clipboard permission denied');
        }
      },
      configurable: true
    });
  } else {
    Object.defineProperty(window.navigator, 'clipboard', { value: undefined, configurable: true });
  }
  if (execCommand !== undefined) {
    window.document.execCommand = () => Boolean(execCommand);
  }
  window.URL.createObjectURL = () => 'blob:mock-url';
  window.URL.revokeObjectURL = (url) => {
    revokes.push(url);
  };
  const nativeAnchorClick = window.HTMLAnchorElement.prototype.click;
  window.HTMLAnchorElement.prototype.click = function click() {
    if (this.hasAttribute('download')) {
      downloads.push({ download: this.download, href: this.href, isConnected: this.isConnected });
      return;
    }
    return nativeAnchorClick.call(this);
  };

  if (storedTheme !== undefined) window.localStorage.setItem(THEME_KEY, storedTheme);
  if (storedShortlist !== undefined) window.localStorage.setItem(SHORTLIST_KEY, storedShortlist);

  Object.defineProperty(globalThis, 'window', { value: window, configurable: true, writable: true });
  Object.defineProperty(globalThis, 'document', { value: window.document, configurable: true, writable: true });
  Object.defineProperty(globalThis, 'localStorage', {
    value: window.localStorage,
    configurable: true,
    writable: true
  });
  Object.defineProperty(globalThis, 'navigator', {
    value: window.navigator,
    configurable: true,
    writable: true
  });
  globalThis.URL.createObjectURL = window.URL.createObjectURL;
  globalThis.URL.revokeObjectURL = window.URL.revokeObjectURL;

  loadCount += 1;
  await import(`../src/app.js?case=${loadCount}`);

  return { dom, window, copied, downloads, revokes, document: window.document };
}

test('app renders tokens, contrast table, patterns, filters, and guidance', async () => {
  const { document, dom } = await loadApp();

  assert.equal(document.querySelectorAll('#tokens .token-card').length, 10);
  assert.equal(document.querySelectorAll('#tokens .token-actions button').length, 4);

  const contrastRows = [...document.querySelectorAll('#contrast tr')];
  assert.equal(contrastRows.length, 28);
  assert.deepEqual(
    [...new Set(contrastRows.map((row) => row.children[1].textContent))],
    ['light', 'dark']
  );
  const lightTagRow = contrastRows.find(
    (row) => row.children[0].textContent === 'Tag text' && row.children[1].textContent === 'light'
  );
  assert.ok(Number.parseFloat(lightTagRow.children[3].textContent) >= 4.5);
  assert.ok(contrastRows.every((row) => !/Review/.test(row.children[4].textContent)));

  const cards = document.querySelectorAll('#patterns .pattern-card');
  assert.equal(cards.length, 5);
  assert.match(cards[0].textContent, /Risk card/);
  assert.match(cards[0].outerHTML, /aria-pressed="false"/);
  // Snippets are escaped, not injected as live markup.
  assert.ok(cards[0].innerHTML.includes('&lt;article class="risk-card"'));

  const options = [...document.querySelectorAll('#pattern-type option')].map((option) => option.value);
  assert.deepEqual(options, ['all', 'risk', 'escalation', 'intake', 'document', 'timeline']);
  assert.equal(document.querySelectorAll('#current-guidance .card').length, 4);

  dom.window.close();
});

test('app initialises the theme from stored preference over prefersDark', async () => {
  const { document, dom } = await loadApp({ storedTheme: 'dark', prefersDark: false });
  const toggle = document.querySelector('#theme-toggle');

  assert.equal(document.documentElement.getAttribute('data-theme'), 'dark');
  assert.equal(toggle.getAttribute('aria-pressed'), 'true');
  assert.equal(toggle.textContent, 'Light theme');

  dom.window.close();
});

test('app honours prefersDark when no stored theme exists', async () => {
  const { document, dom } = await loadApp({ prefersDark: true });
  assert.equal(document.documentElement.getAttribute('data-theme'), 'dark');

  dom.window.close();

  const second = await loadApp({ prefersDark: false });
  assert.equal(second.document.documentElement.getAttribute('data-theme'), 'light');
  second.dom.window.close();
});

test('app ignores an invalid stored theme and falls back to prefersDark', async () => {
  const { document, dom } = await loadApp({ storedTheme: 'sepia', prefersDark: true });
  assert.equal(document.documentElement.getAttribute('data-theme'), 'dark');

  dom.window.close();

  const second = await loadApp({ storedTheme: 'sepia', prefersDark: false });
  assert.equal(second.document.documentElement.getAttribute('data-theme'), 'light');
  second.dom.window.close();
});

test('theme toggle cycles themes, updates the DOM, and persists to localStorage', async () => {
  const { document, window, dom } = await loadApp({ storedTheme: 'light', prefersDark: false });
  const toggle = document.querySelector('#theme-toggle');

  toggle.click();
  assert.equal(document.documentElement.getAttribute('data-theme'), 'dark');
  assert.equal(toggle.getAttribute('aria-pressed'), 'true');
  assert.equal(toggle.textContent, 'Light theme');
  assert.equal(window.localStorage.getItem(THEME_KEY), 'dark');

  toggle.click();
  assert.equal(document.documentElement.getAttribute('data-theme'), 'light');
  assert.equal(toggle.getAttribute('aria-pressed'), 'false');
  assert.equal(toggle.textContent, 'Dark theme');
  assert.equal(window.localStorage.getItem(THEME_KEY), 'light');

  dom.window.close();
});

test('shortlist survives corrupt localStorage without breaking rendering', async () => {
  const { document, dom } = await loadApp({ storedShortlist: '{broken' });

  assert.equal(document.querySelectorAll('#patterns .pattern-card').length, 5);
  assert.equal(document.querySelectorAll('#patterns .is-shortlisted').length, 0);
  assert.equal(document.querySelector('#patterns .toggle-shortlist').textContent, 'Save');

  dom.window.close();
});

test('shortlist ignores unknown stored component names', async () => {
  const { document, dom } = await loadApp({
    storedShortlist: JSON.stringify(['Risk card', 'Missing pattern'])
  });

  const cards = [...document.querySelectorAll('#patterns .pattern-card')];
  const shortlisted = cards.filter((card) => card.classList.contains('is-shortlisted'));
  assert.deepEqual(
    shortlisted.map((card) => card.querySelector('h2').textContent),
    ['Risk card']
  );

  dom.window.close();
});

test('shortlist toggle saves, re-renders, and removes entries', async () => {
  const { document, window, dom } = await loadApp();
  const firstToggle = document.querySelector('#patterns .toggle-shortlist');
  assert.equal(firstToggle.dataset.patternName, 'Risk card');

  firstToggle.click();
  assert.deepEqual(JSON.parse(window.localStorage.getItem(SHORTLIST_KEY)), ['Risk card']);
  assert.equal(document.querySelector('#patterns .pattern-card').classList.contains('is-shortlisted'), true);
  assert.equal(document.querySelector('#patterns .toggle-shortlist').textContent, 'Saved');
  assert.equal(document.querySelector('#patterns .toggle-shortlist').getAttribute('aria-pressed'), 'true');

  document.querySelector('#patterns .toggle-shortlist').click();
  assert.deepEqual(JSON.parse(window.localStorage.getItem(SHORTLIST_KEY)), []);
  assert.equal(document.querySelector('#patterns .pattern-card').classList.contains('is-shortlisted'), false);
  assert.equal(document.querySelector('#patterns .toggle-shortlist').textContent, 'Save');

  dom.window.close();
});

test('pattern filter re-renders filtered patterns', async () => {
  const { document, dom } = await loadApp();
  const select = document.querySelector('#pattern-type');

  select.value = 'document';
  select.dispatchEvent(new dom.window.Event('change', { bubbles: true }));

  const cards = document.querySelectorAll('#patterns .pattern-card');
  assert.equal(cards.length, 1);
  assert.equal(cards[0].querySelector('h2').textContent, 'Document upload');

  select.value = 'all';
  select.dispatchEvent(new dom.window.Event('change', { bubbles: true }));
  assert.equal(document.querySelectorAll('#patterns .pattern-card').length, 5);

  dom.window.close();
});

test('token copy actions write exports to the clipboard', async () => {
  const { document, window, copied, dom } = await loadApp();

  document.querySelector('#copy-css-tokens').click();
  await flush();
  assert.match(copied[0], /^:root \{/);
  assert.ok(copied[0].includes('--color-blue: #003078;'));
  assert.equal(document.querySelector('#copy-css-tokens').textContent, 'Copied');

  document.querySelector('#copy-design-handoff').click();
  await flush();
  assert.match(copied[1], /^# Open Access design system handoff/);
  assert.equal(document.querySelector('#copy-design-handoff').textContent, 'Copied');

  document.querySelector('#copy-local-action-pack').click();
  await flush();
  assert.match(copied[2], /local action pack/);
  assert.equal(document.querySelector('#copy-local-action-pack').textContent, 'Copied');

  dom.window.close();
});

test('pattern snippet and recipe copy buttons use the clicked pattern', async () => {
  const { document, window, copied, dom } = await loadApp();

  const snippetButton = document.querySelector('#patterns .copy-snippet');
  snippetButton.click();
  await flush();
  assert.ok(copied[0].includes('<article class="risk-card"'));
  assert.equal(snippetButton.textContent, 'Copied');

  const recipeButton = document.querySelector('#patterns .copy-recipe');
  recipeButton.click();
  await flush();
  assert.match(copied[1], /^# Risk card implementation recipe/);
  assert.equal(recipeButton.textContent, 'Copied');

  dom.window.close();
});

test('download JSON tokens triggers a JSON file download', async () => {
  const { document, downloads, revokes, dom } = await loadApp();

  document.querySelector('#download-json-tokens').click();
  await flush();

  assert.equal(downloads.length, 1);
  assert.equal(downloads[0].download, 'open-access-uk-tokens.json');
  // The anchor must be in the document when clicked (Safari/Firefox ignore detached anchors).
  assert.equal(downloads[0].isConnected, true);
  // No leftover anchor or element in the page.
  assert.equal(document.querySelectorAll('a[download]').length, 0);
  assert.equal(revokes.length, 1);

  dom.window.close();
});

test('token playground applies accent colour and radius preview values', async () => {
  const { document, window, dom } = await loadApp();
  const accent = document.querySelector('#pg-accent');
  const radius = document.querySelector('#pg-radius');
  const preview = document.querySelector('#pg-preview');

  accent.value = '#b42318';
  accent.dispatchEvent(new window.Event('input', { bubbles: true }));
  assert.equal(preview.style.getPropertyValue('--accent'), '#b42318');

  radius.value = '12';
  radius.dispatchEvent(new window.Event('input', { bubbles: true }));
  assert.equal(preview.style.getPropertyValue('--radius-md'), '12px');

  dom.window.close();
});

test('navigation toggle flips aria-expanded and menu class', async () => {
  const { document, dom } = await loadApp();
  const navToggle = document.querySelector('.nav-toggle');
  const nav = document.querySelector('#primary-nav');

  navToggle.click();
  assert.equal(navToggle.getAttribute('aria-expanded'), 'true');
  assert.equal(nav.classList.contains('is-open'), true);

  navToggle.click();
  assert.equal(navToggle.getAttribute('aria-expanded'), 'false');
  assert.equal(nav.classList.contains('is-open'), false);

  dom.window.close();
});

test('navigation closes on Escape and returns focus to the toggle', async () => {
  const { document, window, dom } = await loadApp();
  const navToggle = document.querySelector('.nav-toggle');
  const nav = document.querySelector('#primary-nav');

  navToggle.click();
  assert.equal(navToggle.getAttribute('aria-expanded'), 'true');

  document.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
  assert.equal(navToggle.getAttribute('aria-expanded'), 'false');
  assert.equal(nav.classList.contains('is-open'), false);
  assert.equal(document.activeElement, navToggle);

  dom.window.close();
});

test('navigation closes after choosing a link on narrow screens', async () => {
  const { document, dom } = await loadApp();
  const navToggle = document.querySelector('.nav-toggle');
  const nav = document.querySelector('#primary-nav');

  navToggle.click();
  nav.querySelector('a').click();

  assert.equal(navToggle.getAttribute('aria-expanded'), 'false');
  assert.equal(nav.classList.contains('is-open'), false);

  dom.window.close();
});

test('shortlist toggle keeps keyboard focus on the same pattern button', async () => {
  const { document, dom } = await loadApp();

  const firstToggle = document.querySelector('#patterns .toggle-shortlist');
  firstToggle.click();

  const restored = document.activeElement;
  assert.equal(restored.dataset.patternName, 'Risk card');
  assert.equal(restored.textContent, 'Saved');
  assert.equal(restored.getAttribute('aria-pressed'), 'true');

  dom.window.close();
});

test('shortlist toggle preserves the active pattern filter', async () => {
  const { document, dom } = await loadApp();
  const select = document.querySelector('#pattern-type');

  select.value = 'document';
  select.dispatchEvent(new dom.window.Event('change', { bubbles: true }));
  document.querySelector('#patterns .toggle-shortlist').click();

  const cards = document.querySelectorAll('#patterns .pattern-card');
  assert.equal(cards.length, 1);
  assert.equal(cards[0].querySelector('h2').textContent, 'Document upload');
  assert.equal(cards[0].classList.contains('is-shortlisted'), true);

  dom.window.close();
});

test('pattern action buttons carry pattern-specific accessible names', async () => {
  const { document, dom } = await loadApp();

  const card = document.querySelector('#patterns .pattern-card');
  assert.equal(card.querySelector('.copy-snippet').getAttribute('aria-label'), 'Copy Risk card snippet');
  assert.equal(card.querySelector('.copy-recipe').getAttribute('aria-label'), 'Copy Risk card implementation recipe');
  assert.equal(card.querySelector('.toggle-shortlist').getAttribute('aria-label'), 'Save Risk card to shortlist');

  dom.window.close();
});

test('copy reports success through the live region', async () => {
  const { document, dom } = await loadApp();

  document.querySelector('#copy-css-tokens').click();
  await flush();

  const status = document.querySelector('#copy-status');
  assert.equal(status.getAttribute('role'), 'status');
  assert.equal(status.textContent, 'Copied CSS tokens');

  dom.window.close();
});

test('copy falls back to execCommand when the clipboard API is missing', async () => {
  const { document, dom } = await loadApp({ clipboard: 'missing', execCommand: true });

  const button = document.querySelector('#copy-css-tokens');
  button.click();
  await flush();

  assert.equal(button.textContent, 'Copied');
  assert.equal(button.dataset.copyState, 'copied');
  // The temporary textarea used for the legacy fallback is cleaned up.
  assert.equal(document.querySelectorAll('textarea').length, 0);

  dom.window.close();
});

test('copy reports failure when neither clipboard path succeeds', async () => {
  const { document, dom } = await loadApp({ clipboard: 'missing', execCommand: false });

  const button = document.querySelector('#copy-css-tokens');
  button.click();
  await flush();

  assert.equal(button.textContent, 'Copy failed');
  assert.equal(button.dataset.copyState, 'failed');
  assert.equal(document.querySelector('#copy-status').textContent, 'Could not copy CSS tokens');

  dom.window.close();
});

test('copy retries the legacy path when clipboard.writeText rejects', async () => {
  const { document, dom } = await loadApp({ clipboard: 'rejects', execCommand: true });

  const button = document.querySelector('#copy-css-tokens');
  button.click();
  await flush();

  assert.equal(button.textContent, 'Copied');
  assert.equal(button.dataset.copyState, 'copied');

  dom.window.close();
});

test('skip link moves focus to the main content landmark', async () => {
  const { document, dom } = await loadApp();
  const skipLink = document.querySelector('.skip-link');
  const main = document.querySelector('#main-content');

  assert.equal(skipLink.getAttribute('href'), '#main-content');
  assert.equal(main.getAttribute('tabindex'), '-1');

  skipLink.click();

  assert.equal(document.activeElement, main);

  dom.window.close();
});
