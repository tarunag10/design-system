import {
  componentPatterns,
  createComponentRecipe,
  createDesignSystemHandoff,
  createLocalActionPack,
  createTokenExport,
  currentGuidance,
  filterComponentInventory,
  parseSavedShortlist,
  serializeSavedShortlist,
  tokens
} from './tokens.js';
import { evaluateAllThemeContrast } from './theme-tokens.js';
import { initTheme } from './theme.js';

const tokensMount = document.querySelector('#tokens');
const patternMount = document.querySelector('#patterns');
const patternFiltersMount = document.querySelector('#pattern-filters');
const contrastMount = document.querySelector('#contrast');
const currentGuidanceMount = document.querySelector('#current-guidance');
const statusRegion = document.querySelector('#copy-status');
const shortlistStorageKey = 'open-access-uk.component-shortlist';
let savedShortlist = loadSavedShortlist();

function escapeHtml(value = '') {
  return String(value ?? '').replace(/[&<>"']/g, (char) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  })[char]);
}

function announce(message) {
  if (statusRegion) statusRegion.textContent = message;
}

tokensMount.innerHTML = `<div class="token-actions">
  <button type="button" class="secondary" id="copy-css-tokens">Copy CSS tokens</button>
  <button type="button" class="secondary" id="copy-design-handoff">Copy design handoff</button>
  <button type="button" class="secondary" id="copy-local-action-pack">Copy local action pack</button>
  <button type="button" class="secondary" id="download-json-tokens">Download JSON tokens</button>
</div>
${Object.entries(tokens.color).map(([name, value]) => `
    <article class="card token-card">
      <span class="swatch" style="background:${escapeHtml(value)}"></span>
      <h2>${escapeHtml(name)}</h2>
      <p><code>${escapeHtml(value)}</code></p>
    </article>
  `).join('')}`;

contrastMount.innerHTML = evaluateAllThemeContrast().map((item) => `
  <tr>
    <th scope="row">${escapeHtml(item.name)}</th>
    <td>${escapeHtml(item.theme)}</td>
    <td><code>${escapeHtml(item.foreground)}</code> on <code>${escapeHtml(item.background)}</code></td>
    <td>${item.ratio}:1</td>
    <td><span class="tag">${escapeHtml(item.rating)}</span></td>
  </tr>
`).join('');

function renderPatternFilters() {
  const types = ['all', ...new Set(componentPatterns.flatMap((pattern) => pattern.types))];
  patternFiltersMount.innerHTML = `<label for="pattern-type">Pattern type</label>
    <select id="pattern-type" name="pattern-type">
      ${types.map((type) => `<option value="${escapeHtml(type)}">${escapeHtml(type === 'all' ? 'All pattern types' : type)}</option>`).join('')}
    </select>`;
}

function renderPatterns({ focusPattern } = {}) {
  const type = document.querySelector('#pattern-type')?.value || 'all';
  const filtered = filterComponentInventory(componentPatterns, { type });

  patternMount.innerHTML = filtered.map((pattern) => {
    const recipe = createComponentRecipe(pattern);
    const isShortlisted = savedShortlist.includes(pattern.name);
    return `
    <article class="card pattern-card${isShortlisted ? ' is-shortlisted' : ''}">
      <div class="card-header">
        <h2>${escapeHtml(pattern.name)}</h2>
        <span class="tag">${escapeHtml(pattern.status)}</span>
      </div>
      <p>${escapeHtml(pattern.detail)}</p>
      <p><strong>Use:</strong> ${escapeHtml(pattern.usage)}</p>
      <p class="type-list">${pattern.types.map((item) => `<span class="tag">${escapeHtml(item)}</span>`).join('')}</p>
      <pre><code>${escapeHtml(pattern.snippet)}</code></pre>
      <details>
        <summary>Implementation recipe</summary>
        ${recipe.groups.map((group) => `<section class="recipe-group" aria-label="${escapeHtml(group.heading)}">
          <h3>${escapeHtml(group.heading)}</h3>
          <ul>${group.items.map((item) => `<li>${escapeHtml(item.text)}</li>`).join('')}</ul>
        </section>`).join('')}
        <p><strong>Tokens:</strong> ${recipe.tokenReferences.map((token) => `<code>${escapeHtml(token)}</code>`).join(', ')}</p>
      </details>
      <div class="pattern-actions">
        <button type="button" class="copy-snippet" data-snippet="${escapeHtml(pattern.snippet)}" aria-label="Copy ${escapeHtml(pattern.name)} snippet">Copy snippet</button>
        <button type="button" class="secondary copy-recipe" data-pattern-name="${escapeHtml(pattern.name)}" aria-label="Copy ${escapeHtml(pattern.name)} implementation recipe">Copy recipe</button>
        <button type="button" class="secondary toggle-shortlist" data-pattern-name="${escapeHtml(pattern.name)}" aria-pressed="${isShortlisted}" aria-label="Save ${escapeHtml(pattern.name)} to shortlist">${isShortlisted ? 'Saved' : 'Save'}</button>
      </div>
    </article>
  `;
  }).join('');

  if (focusPattern) {
    const restored = [...patternMount.querySelectorAll('.toggle-shortlist')]
      .find((button) => button.dataset.patternName === focusPattern);
    restored?.focus();
  }
}

function renderCurrentGuidance() {
  currentGuidanceMount.innerHTML = currentGuidance.map((item) => `<article class="card">
    <h3>${escapeHtml(item.title)}</h3>
    <p>${escapeHtml(item.detail)}</p>
    <a href="${escapeHtml(item.url)}" rel="noreferrer">${escapeHtml(item.source)}</a>
  </article>`).join('');
}

function loadSavedShortlist() {
  try {
    return parseSavedShortlist(localStorage.getItem(shortlistStorageKey), componentPatterns);
  } catch {
    return [];
  }
}

function saveShortlist() {
  try {
    localStorage.setItem(shortlistStorageKey, serializeSavedShortlist(savedShortlist));
  } catch {
    // Component shortlists are best-effort when localStorage is unavailable.
  }
}

function downloadJson(filename, json) {
  if (typeof URL?.createObjectURL !== 'function') return false;

  const url = URL.createObjectURL(new Blob([json], { type: 'application/json' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.rel = 'noopener';
  link.style.display = 'none';
  document.body.append(link);
  link.click();
  link.remove();

  // Revoke after the browser has had a chance to start the download.
  const view = document.defaultView;
  if (view?.setTimeout) {
    view.setTimeout(() => URL.revokeObjectURL(url), 0);
  } else {
    URL.revokeObjectURL(url);
  }

  return true;
}

async function copyText(value) {
  const text = String(value ?? '');

  if (navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Permission denied or insecure context: fall back to the legacy path.
    }
  }

  try {
    const field = document.createElement('textarea');
    field.value = text;
    field.setAttribute('readonly', '');
    field.style.position = 'fixed';
    field.style.left = '-9999px';
    document.body.append(field);
    field.select();
    const copied = typeof document.execCommand === 'function' ? document.execCommand('copy') : false;
    field.remove();
    return Boolean(copied);
  } catch {
    return false;
  }
}

function setCopyFeedback(button, copied, label) {
  if (!button) return;
  const idleLabel = button.dataset.idleLabel || button.textContent;
  button.dataset.idleLabel = idleLabel;
  button.dataset.copyState = copied ? 'copied' : 'failed';
  button.textContent = copied ? 'Copied' : 'Copy failed';
  announce(`${copied ? 'Copied' : 'Could not copy'} ${label || idleLabel}`.trim());

  const view = button.ownerDocument?.defaultView;
  if (view?.setTimeout) {
    view.setTimeout(() => {
      button.textContent = idleLabel;
      delete button.dataset.copyState;
    }, 2000);
  }
}

renderPatternFilters();
renderPatterns();
renderCurrentGuidance();
patternFiltersMount.addEventListener('change', () => renderPatterns());

tokensMount.addEventListener('click', async (event) => {
  const button = event.target.closest?.('button');
  if (!button || !tokensMount.contains(button)) return;

  const exported = createTokenExport(tokens);

  if (button.id === 'copy-css-tokens') {
    setCopyFeedback(button, await copyText(exported.css), 'CSS tokens');
  }

  if (button.id === 'download-json-tokens') {
    downloadJson(exported.filename, exported.json);
  }

  if (button.id === 'copy-design-handoff') {
    setCopyFeedback(
      button,
      await copyText(createDesignSystemHandoff(componentPatterns, tokens).markdown),
      'design handoff'
    );
  }

  if (button.id === 'copy-local-action-pack') {
    setCopyFeedback(
      button,
      await copyText(createLocalActionPack(componentPatterns, savedShortlist).markdown),
      'local action pack'
    );
  }
});

patternMount.addEventListener('click', async (event) => {
  const button = event.target.closest?.('button');
  if (!button) return;

  const patternName = button.dataset.patternName;

  if (button.classList.contains('toggle-shortlist')) {
    savedShortlist = savedShortlist.includes(patternName)
      ? savedShortlist.filter((name) => name !== patternName)
      : [...savedShortlist, patternName];
    saveShortlist();
    renderPatterns({ focusPattern: patternName });
    return;
  }

  if (button.classList.contains('copy-recipe')) {
    const pattern = componentPatterns.find((item) => item.name === patternName);
    if (!pattern) return;
    setCopyFeedback(button, await copyText(createComponentRecipe(pattern).markdown), `${pattern.name} recipe`);
    return;
  }

  if (button.classList.contains('copy-snippet')) {
    setCopyFeedback(button, await copyText(button.dataset.snippet), `${patternName || 'component'} snippet`);
  }
});

initTheme('#theme-toggle');

const skipLink = document.querySelector('.skip-link');
skipLink?.addEventListener('click', (event) => {
  const hash = skipLink.getAttribute('href') || '';
  if (!hash.startsWith('#')) return;
  const target = document.querySelector(hash);
  if (!target) return;

  event.preventDefault();
  if (typeof target.focus === 'function') target.focus();
  target.scrollIntoView?.();
  document.defaultView?.history?.replaceState?.(null, '', hash);
});

const pgAccent = document.querySelector('#pg-accent');
const pgRadius = document.querySelector('#pg-radius');
const pgPreview = document.querySelector('#pg-preview');

function applyPlayground() {
  if (!pgPreview) return;
  if (pgAccent) pgPreview.style.setProperty('--accent', pgAccent.value);
  if (pgRadius) pgPreview.style.setProperty('--radius-md', `${pgRadius.value}px`);
}

pgAccent?.addEventListener('input', applyPlayground);
pgRadius?.addEventListener('input', applyPlayground);
applyPlayground();

const navToggle = document.querySelector('.nav-toggle');
const primaryNav = document.querySelector('#primary-nav');

function setNavOpen(open) {
  navToggle?.setAttribute('aria-expanded', String(open));
  primaryNav?.classList.toggle('is-open', open);
}

navToggle?.addEventListener('click', () => {
  setNavOpen(navToggle.getAttribute('aria-expanded') !== 'true');
});

primaryNav?.addEventListener('click', (event) => {
  if (event.target.closest?.('a') && navToggle?.getAttribute('aria-expanded') === 'true') {
    setNavOpen(false);
  }
});

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && navToggle?.getAttribute('aria-expanded') === 'true') {
    setNavOpen(false);
    navToggle.focus();
  }
});
