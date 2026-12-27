// ===== src/theme-tokens.js =====
const __m1_src_theme_tokens_js = (() => {
// Canonical values for the colour tokens declared in styles.css.
// test/contrast.test.js parses styles.css and fails when these drift apart,
// so this is the single source of truth for contrast checks and token exports.

const themeTokens = {
  light: {
    paper: '#faf9f5',
    'paper-2': '#f5f4ee',
    surface: '#ffffff',
    ink: '#1f1e1c',
    'ink-muted': '#56524a',
    accent: '#b03a0b',
    'accent-ink': '#ffffff',
    'accent-soft': '#f6e7df',
    teal: '#0f5b5b',
    success: '#1a6a3c',
    warning: '#8a5a00',
    danger: '#b42318',
    line: '#8f8b80',
    'focus-ring': '#b03a0b'
  },
  dark: {
    paper: '#1c1a17',
    'paper-2': '#262320',
    surface: '#2b2824',
    ink: '#f6f4ee',
    'ink-muted': '#bdb7ab',
    accent: '#e8997a',
    'accent-ink': '#1c1a17',
    'accent-soft': '#3a2c25',
    teal: '#5fc9c9',
    success: '#5fd08a',
    warning: '#e0b150',
    danger: '#f0857c',
    line: '#787266',
    'focus-ring': '#e8997a'
  }
};

// Every foreground/background pairing the components rely on. `min` is the
// WCAG 2.2 threshold: 4.5 for body text (1.4.3 AA), 3 for non-text UI (1.4.11).
const contrastPairs = [
  { name: 'Body text', foreground: 'ink', background: 'paper', min: 7 },
  { name: 'Card text', foreground: 'ink', background: 'surface', min: 4.5 },
  { name: 'Panel text', foreground: 'ink', background: 'paper-2', min: 4.5 },
  { name: 'Secondary text', foreground: 'ink-muted', background: 'paper', min: 4.5 },
  { name: 'Secondary text on card', foreground: 'ink-muted', background: 'surface', min: 4.5 },
  { name: 'Primary action', foreground: 'accent-ink', background: 'accent', min: 4.5 },
  { name: 'Tag text', foreground: 'accent', background: 'accent-soft', min: 4.5 },
  { name: 'Link text', foreground: 'teal', background: 'paper', min: 4.5 },
  { name: 'Success text', foreground: 'success', background: 'paper', min: 4.5 },
  { name: 'Warning text', foreground: 'warning', background: 'paper', min: 4.5 },
  { name: 'Error text', foreground: 'danger', background: 'paper', min: 4.5 },
  { name: 'Focus indicator', foreground: 'focus-ring', background: 'paper', min: 3 },
  { name: 'Focus indicator on card', foreground: 'focus-ring', background: 'surface', min: 3 },
  { name: 'Border and divider', foreground: 'line', background: 'paper', min: 3 }
];

const HEX_COLOR = /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i;

function normalizeHex(value) {
  if (typeof value !== 'string') {
    throw new TypeError(`Expected a hex colour string, received ${typeof value}`);
  }
  const hex = value.trim();
  if (!HEX_COLOR.test(hex)) {
    throw new Error(`Invalid hex colour: ${value}`);
  }
  const body = hex.slice(1);
  const full = body.length === 3
    ? body.split('').map((char) => char + char).join('')
    : body;
  return `#${full.toLowerCase()}`;
}

function linearChannel(channel) {
  return channel <= 0.03928
    ? channel / 12.92
    : Math.pow((channel + 0.055) / 1.055, 2.4);
}

function relativeLuminance(value) {
  const hex = normalizeHex(value);
  const channels = [1, 3, 5].map((offset) => parseInt(hex.slice(offset, offset + 2), 16) / 255);
  return 0.2126 * linearChannel(channels[0])
    + 0.7152 * linearChannel(channels[1])
    + 0.0722 * linearChannel(channels[2]);
}

function contrastRatio(a, b) {
  const first = relativeLuminance(a);
  const second = relativeLuminance(b);
  return (Math.max(first, second) + 0.05) / (Math.min(first, second) + 0.05);
}

function ratingFor(ratio, min = 4.5) {
  if (ratio >= 7) return 'AAA';
  if (ratio >= 4.5) return 'AA';
  if (ratio >= 3) return 'AA large';
  return ratio >= min ? 'AA' : 'Review';
}

function evaluateThemeContrast(theme, tokenSet = themeTokens[theme]) {
  if (!tokenSet) throw new Error(`Unknown theme: ${theme}`);

  return contrastPairs.map((pair) => {
    const foreground = tokenSet[pair.foreground];
    const background = tokenSet[pair.background];
    const raw = contrastRatio(foreground, background);
    return {
      theme,
      name: pair.name,
      foreground,
      background,
      ratio: Number(raw.toFixed(2)),
      min: pair.min,
      rating: ratingFor(raw, pair.min),
      passes: raw >= pair.min
    };
  });
}

function evaluateAllThemeContrast() {
  return ['light', 'dark'].flatMap((theme) => evaluateThemeContrast(theme));
}

return { themeTokens, contrastPairs, normalizeHex, relativeLuminance, contrastRatio, ratingFor, evaluateThemeContrast, evaluateAllThemeContrast };
})();

// ===== src/tokens.js =====
const __m2_src_tokens_js = (() => {
const { contrastRatio: contrastRatio } = __m1_src_theme_tokens_js;

const tokens = {
  color: {
    background: '#ffffff',
    text: '#18212f',
    muted: '#526071',
    line: '#cfd8e3',
    surface: '#f3f7fb',
    blue: '#003078',
    green: '#0b6b3a',
    amber: '#8a5a00',
    red: '#b42318',
    focus: '#ffdd00'
  },
  radius: { card: '8px', control: '6px', chip: '999px' },
  space: { xs: '4px', sm: '8px', md: '16px', lg: '24px', xl: '36px' },
  type: { body: '1rem', small: '0.9rem', h2: '1.45rem' },
  focus: { outline: '4px solid #ffdd00', offset: '2px' }
};

const currentGuidance = [
  {
    title: 'WCAG 2.2 AA is the current public-sector target',
    detail: 'GOV.UK accessibility guidance says public sector websites and apps should meet WCAG 2.2 level AA unless a valid exception applies.',
    source: 'GOV.UK accessibility requirements',
    url: 'https://www.gov.uk/guidance/accessibility-requirements-for-public-sector-websites-and-apps'
  },
  {
    title: 'Design systems still need service testing',
    detail: 'The GOV.UK Design System accessibility strategy says compliant components help, but the full service still needs accessible research, design, development and testing.',
    source: 'GOV.UK Design System accessibility strategy',
    url: 'https://design-system.service.gov.uk/accessibility/accessibility-strategy/'
  },
  {
    title: 'GOV.UK Frontend is actively maintained',
    detail: 'The GOV.UK Design System homepage notes GOV.UK Frontend v6.1.0 was released on 2 March 2026, useful context for teams checking dependency freshness.',
    source: 'GOV.UK Design System',
    url: 'https://design-system.service.gov.uk/'
  },
  {
    title: 'Contrast remains a named WCAG check',
    detail: 'GOV.UK colour guidance ties text and interactive element contrast to WCAG 2.2 success criterion 1.4.3 Contrast (Minimum), level AA.',
    source: 'GOV.UK Design System colour',
    url: 'https://design-system.service.gov.uk/styles/colour/'
  }
];

const contrastPair = contrastRatio;

function getContrastSummary() {
  return [
    { name: 'Body text', foreground: tokens.color.text, background: tokens.color.background },
    { name: 'Primary action', foreground: '#ffffff', background: tokens.color.blue },
    { name: 'Error text', foreground: tokens.color.red, background: tokens.color.background },
    { name: 'Success text', foreground: tokens.color.green, background: tokens.color.background },
    { name: 'Focus indicator', foreground: tokens.color.text, background: tokens.color.focus }
  ].map((item) => {
    const ratio = Number(contrastPair(item.foreground, item.background).toFixed(2));
    return { ...item, ratio, rating: ratio >= 7 ? 'AAA' : ratio >= 4.5 ? 'AA' : 'Review' };
  });
}

const componentPatterns = [
  {
    name: 'Risk card',
    status: 'High priority',
    types: ['risk', 'escalation'],
    detail: 'Summarises deadline, vulnerability, evidence gap, and next action without relying on colour alone.',
    usage: 'Use when a case or service journey needs a visible risk label, deadline, evidence gap, and next action.',
    snippet: '<article class="risk-card" aria-labelledby="risk-title"><h2 id="risk-title">High risk deadline</h2><p>Appeal by 14 June and upload medical evidence.</p></article>'
  },
  {
    name: 'Client intake',
    status: 'Form pattern',
    types: ['intake'],
    detail: 'Uses visible labels, optional communication needs, interpreter support, and safe-contact preferences.',
    usage: 'Capture only the minimum data needed, then ask safe-contact and accessibility questions before any free-text details.',
    snippet: '<fieldset><legend>Safe-contact preference</legend><label><input type="radio" name="safe-contact"> Phone is safe</label><label><input type="radio" name="safe-contact"> Email only</label></fieldset>'
  },
  {
    name: 'Document upload',
    status: 'Evidence flow',
    types: ['document'],
    detail: 'Shows file type, size, retention notice, upload state, and a non-digital fallback route.',
    usage: 'Pair upload controls with accepted formats, file size, retention wording, and a non-digital fallback.',
    snippet: '<label for="evidence-file">Upload evidence</label><p id="evidence-hint">PDF, JPG, PNG, or DOCX. Maximum 10 MB.</p><input id="evidence-file" type="file" aria-describedby="evidence-hint">'
  },
  {
    name: 'Complaint timeline',
    status: 'Case history',
    types: ['timeline'],
    detail: 'Presents dates, responsible organisation, current stage, and overdue markers in a keyboard-readable list.',
    usage: 'Use ordered lists for case history so dates, owners, stages, and overdue markers remain keyboard-readable.',
    snippet: '<ol class="timeline"><li><time datetime="2026-06-01">1 June 2026</time><strong>Complaint sent</strong><p>Council housing team received repair evidence.</p></li></ol>'
  },
  {
    name: 'Escalation panel',
    status: 'Advice handoff',
    types: ['escalation'],
    detail: 'Highlights review rights, deadlines, adviser notes, and safe signposting to emergency or regulated help.',
    usage: 'Show review rights, deadlines, and signposting together when the next step may require regulated or emergency help.',
    snippet: '<aside class="escalation-panel"><h2>Escalate this case</h2><p>Check review rights, deadline, and emergency support before sending.</p></aside>'
  }
];

function filterComponentInventory(components, filters = {}) {
  const type = filters.type && filters.type !== 'all' ? filters.type : null;
  return components.filter((component) => !type || (component.types || []).includes(type));
}

function flattenTokenEntries(tokenSet, prefix = []) {
  return Object.entries(tokenSet).flatMap(([key, value]) => {
    const path = [...prefix, key];
    if (value && typeof value === 'object' && !Array.isArray(value)) {
      return flattenTokenEntries(value, path);
    }

    return [{ name: `--${path.join('-')}`, value }];
  });
}

function createTokenExport(tokenSet = tokens) {
  const declarations = flattenTokenEntries(tokenSet)
    .map((item) => `  ${item.name}: ${item.value};`)
    .join('\n');

  return {
    filename: 'open-access-uk-tokens.json',
    css: `:root {\n${declarations}\n}\n`,
    json: `${JSON.stringify(tokenSet, null, 2)}\n`
  };
}

const baseAccessibilityRequirements = [
  'Use semantic HTML before adding ARIA.',
  'Keep visible labels, instructions, and error recovery next to the control or component.',
  'Preserve keyboard order and the visible focus indicator.'
];

const recipeRequirementsByName = {
  'Risk card': [
    'Do not rely on colour alone for risk level or deadline state.',
    'Use a heading that names the risk and include the next action in text.'
  ],
  'Client intake': [
    'Use fieldsets and legends for grouped safe-contact and consent questions.',
    'Ask communication needs before long free-text sections.'
  ],
  'Document upload': [
    'Connect the file input label, accepted formats, size limit, and error text with aria-describedby.',
    'Provide a non-digital fallback route before upload failure states.'
  ],
  'Complaint timeline': [
    'Use an ordered list and machine-readable time elements for dated events.',
    'Include responsible organisation and current stage in text.'
  ],
  'Escalation panel': [
    'Use an aside only when the panel supports the surrounding task.',
    'Include emergency or regulated-help signposting as plain text.'
  ]
};

function tokenNamesForRecipe(pattern = {}) {
  const shared = ['--color-text', '--color-background', '--color-line', '--focus-outline', '--focus-offset'];
  const byType = {
    risk: ['--color-red', '--color-amber'],
    escalation: ['--color-blue', '--color-red'],
    intake: ['--color-blue', '--space-md'],
    document: ['--color-blue', '--space-md'],
    timeline: ['--color-muted', '--space-lg']
  };
  const typed = (pattern.types || []).flatMap((type) => byType[type] || []);

  return [...new Set([...shared, ...typed, '--radius-card', '--radius-control'])];
}

function checklistForPattern(pattern = {}) {
  return [
    ...baseAccessibilityRequirements.map((text) => ({ category: 'Accessibility', text })),
    ...(recipeRequirementsByName[pattern.name] || []).map((text) => ({ category: 'Accessibility', text })),
    {
      category: 'Evidence and retention',
      text: 'Record keyboard, screen-reader, colour-contrast, and error-state evidence before release.'
    },
    {
      category: 'Evidence and retention',
      text: 'Name the retention policy for user evidence, how long it is kept, and the fallback route when digital evidence is unavailable.'
    },
    {
      category: 'Tokens',
      text: `Use token references ${tokenNamesForRecipe(pattern).join(', ')} instead of one-off component values.`
    }
  ];
}

function recipeSectionTitle(category) {
  if (category === 'Accessibility') return 'Accessibility requirements';
  if (category === 'Evidence and retention') return 'Evidence and retention';
  return 'Token references';
}

function groupChecklist(checklist) {
  return ['Accessibility', 'Evidence and retention', 'Tokens']
    .map((category) => ({
      category,
      heading: recipeSectionTitle(category),
      items: checklist.filter((item) => item.category === category)
    }))
    .filter((group) => group.items.length);
}

function formatRecipeMarkdown(title, pattern, groups, tokenReferences) {
  const lines = [
    `# ${title}`,
    '',
    pattern.usage || pattern.detail || '',
    ''
  ];

  for (const group of groups) {
    lines.push(`## ${group.heading}`);
    for (const item of group.items) {
      lines.push(`- [ ] ${item.text}`);
    }
    lines.push('');
  }

  lines.push('Token references:');
  tokenReferences.forEach((token) => lines.push(`- \`${token}\``));
  lines.push('', 'Starter snippet:', '```html', pattern.snippet || '', '```');

  return `${lines.join('\n').trimEnd()}\n`;
}

function formatRecipePlain(title, pattern, groups, tokenReferences) {
  const lines = [title, pattern.usage || pattern.detail || '', ''];

  for (const group of groups) {
    lines.push(group.heading);
    group.items.forEach((item, index) => lines.push(`${index + 1}. ${item.text}`));
    lines.push('');
  }

  lines.push(`Token references: ${tokenReferences.join(', ')}`);
  lines.push(`Starter snippet: ${pattern.snippet || ''}`);

  return `${lines.join('\n').trimEnd()}\n`;
}

function createComponentRecipe(pattern = {}) {
  const title = `${pattern.name || 'Component'} implementation recipe`;
  const checklist = checklistForPattern(pattern);
  const groups = groupChecklist(checklist);
  const tokenReferences = tokenNamesForRecipe(pattern);

  return {
    title,
    patternName: pattern.name || 'Component',
    checklist,
    groups,
    tokenReferences,
    markdown: formatRecipeMarkdown(title, pattern, groups, tokenReferences),
    plain: formatRecipePlain(title, pattern, groups, tokenReferences)
  };
}

function createDesignSystemHandoff(patterns = componentPatterns, tokenSet = tokens) {
  const exported = createTokenExport(tokenSet);
  const recipes = patterns.map((pattern) => createComponentRecipe(pattern));

  return {
    title: 'Open Access design system handoff',
    markdown: [
      '# Open Access design system handoff',
      '',
      'Generated locally in the browser. Nothing was sent to a server.',
      '',
      '## Release checks',
      '- [ ] Use semantic HTML before ARIA.',
      '- [ ] Verify keyboard focus, contrast, labels, errors, and reduced-motion behaviour.',
      '- [ ] Record evidence and retention notes for user-submitted documents.',
      '- [ ] Check current WCAG 2.2 AA expectations and publish/update an accessibility statement where required.',
      '',
      '## Current source notes',
      ...currentGuidance.map((item) => `- ${item.title}: ${item.detail} Source: ${item.url}`),
      '',
      '## CSS tokens',
      '```css',
      exported.css.trim(),
      '```',
      '',
      '## Component recipes',
      ...recipes.flatMap((recipe) => [
        `### ${recipe.patternName}`,
        ...recipe.groups.flatMap((group) => [
          `#### ${group.heading}`,
          ...group.items.map((item) => `- [ ] ${item.text}`)
        ]),
        `Tokens: ${recipe.tokenReferences.join(', ')}`,
        ''
      ])
    ].join('\n')
  };
}

function formatLocalActionPackMarkdown(title, sections, tokenReferences) {
  const lines = [
    `# ${title}`,
    '',
    'Generated locally in the browser. Nothing was sent to a server.',
    ''
  ];

  for (const section of sections) {
    lines.push(`## ${section.heading}`);
    section.items.forEach((item) => lines.push(`- [ ] ${item}`));
    lines.push('');
  }

  lines.push('## Token references');
  tokenReferences.forEach((token) => lines.push(`- \`${token}\``));

  return `${lines.join('\n').trimEnd()}\n`;
}

function createLocalActionPack(patterns = componentPatterns, selectedNames = [], options = {}) {
  const allowedNames = new Set(patterns.map((pattern) => pattern.name));
  const selected = [...new Set(selectedNames)]
    .filter((name) => allowedNames.has(name))
    .map((name) => patterns.find((pattern) => pattern.name === name));
  const packPatterns = selected.length ? selected : patterns.slice(0, 3);
  const serviceName = typeof options.service === 'string' && options.service.trim()
    ? options.service.trim()
    : 'Open Access service';
  const title = `${serviceName} local action pack`;
  const tokenReferences = [...new Set(packPatterns.flatMap(tokenNamesForRecipe))];
  const sections = [
    {
      heading: 'Pattern decisions',
      items: packPatterns.map((pattern) => `${pattern.name}: ${pattern.usage || pattern.detail}`)
    },
    {
      heading: 'Local handoff',
      items: [
        'Service owner: confirm the user journey, responsible team, emergency route, and regulated-advice boundary.',
        'Design reviewer: check the selected patterns against real content, narrow screens, and keyboard order.',
        'Developer: implement with shared tokens first, then record any one-off CSS as a release risk.',
        'Content reviewer: replace placeholder service wording with local eligibility, retention, and fallback-route copy.'
      ]
    },
    {
      heading: 'Review evidence',
      items: [
        'Keyboard and focus evidence for every selected pattern.',
        'Contrast evidence for text, status, error, and focus states.',
        'Screen-reader notes for labels, headings, ordered timelines, uploads, and escalation panels as applicable.',
        'Retention and non-digital fallback evidence for any pattern that collects or references documents.'
      ]
    }
  ];

  return {
    title,
    patternNames: packPatterns.map((pattern) => pattern.name),
    tokenReferences,
    sections,
    markdown: formatLocalActionPackMarkdown(title, sections, tokenReferences)
  };
}

function serializeSavedShortlist(names = []) {
  const uniqueNames = [...new Set(names.filter((name) => typeof name === 'string' && name.trim()))];
  return JSON.stringify(uniqueNames);
}

function parseSavedShortlist(value, components = componentPatterns) {
  try {
    const parsed = JSON.parse(value || '[]');
    if (!Array.isArray(parsed)) return [];

    const allowedNames = new Set(components.map((component) => component.name));
    return [...new Set(parsed.filter((name) => typeof name === 'string' && allowedNames.has(name)))];
  } catch {
    return [];
  }
}

return { tokens, currentGuidance, contrastPair, getContrastSummary, componentPatterns, filterComponentInventory, createTokenExport, createComponentRecipe, createDesignSystemHandoff, createLocalActionPack, serializeSavedShortlist, parseSavedShortlist };
})();

// ===== src/theme-helpers.js =====
const __m3_src_theme_helpers_js = (() => {
// Shared theme helpers, kept dependency-free so they can be unit tested
// without a browser or a parent shared/ directory.
const THEME_STORAGE_KEY = 'open-access-uk:theme';

const VALID_THEMES = new Set(['light', 'dark']);

function resolveInitialTheme({ stored, prefersDark } = {}) {
  if (VALID_THEMES.has(stored)) return stored;
  return prefersDark ? 'dark' : 'light';
}

function nextTheme(current) {
  return current === 'dark' ? 'light' : 'dark';
}

return { THEME_STORAGE_KEY, resolveInitialTheme, nextTheme };
})();

// ===== src/theme.js =====
const __m4_src_theme_js = (() => {
const { THEME_STORAGE_KEY: THEME_STORAGE_KEY, resolveInitialTheme: resolveInitialTheme, nextTheme: nextTheme } = __m3_src_theme_helpers_js;


function readStored() {
  try {
    return window.localStorage.getItem(THEME_STORAGE_KEY);
  } catch {
    return null;
  }
}

function writeStored(value) {
  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, value);
  } catch {
    /* private mode: theme still applies for this session */
  }
}

function apply(theme, toggle) {
  document.documentElement.setAttribute('data-theme', theme);
  if (toggle) {
    toggle.setAttribute('aria-pressed', String(theme === 'dark'));
    toggle.textContent = theme === 'dark' ? 'Light theme' : 'Dark theme';
  }
}

function initTheme(toggleSelector = '#theme-toggle') {
  const prefersDark = window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false;
  const toggle = document.querySelector(toggleSelector);
  let theme = resolveInitialTheme({ stored: readStored(), prefersDark });
  apply(theme, toggle);

  toggle?.addEventListener('click', () => {
    theme = nextTheme(theme);
    apply(theme, toggle);
    writeStored(theme);
  });
}

return { initTheme };
})();

// ===== src/app.source.js =====
const { componentPatterns: componentPatterns, createComponentRecipe: createComponentRecipe, createDesignSystemHandoff: createDesignSystemHandoff, createLocalActionPack: createLocalActionPack, createTokenExport: createTokenExport, currentGuidance: currentGuidance, filterComponentInventory: filterComponentInventory, parseSavedShortlist: parseSavedShortlist, serializeSavedShortlist: serializeSavedShortlist, tokens: tokens } = __m2_src_tokens_js;
const { evaluateAllThemeContrast: evaluateAllThemeContrast } = __m1_src_theme_tokens_js;
const { initTheme: initTheme } = __m4_src_theme_js;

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

