import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  contrastPairs,
  contrastRatio,
  evaluateAllThemeContrast,
  evaluateThemeContrast,
  normalizeHex,
  ratingFor,
  relativeLuminance,
  themeTokens
} from '../src/theme-tokens.js';

const css = readFileSync(new URL('../styles.css', import.meta.url), 'utf8');

function lastTokenBlock(selectorPattern) {
  const regex = new RegExp(`${selectorPattern}\\s*\\{([^}]*)\\}`, 'g');
  let body = null;
  let match;
  while ((match = regex.exec(css))) body = match[1];
  return body;
}

function parseCustomProperties(body) {
  const entries = [...body.matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)];
  return Object.fromEntries(entries.map(([, key, value]) => [key, value.trim()]));
}

const lightCss = parseCustomProperties(lastTokenBlock(":root,\\s*\\[data-theme='light'\\]"));
const darkCss = parseCustomProperties(lastTokenBlock("\\[data-theme='dark'\\]"));

// Independent WCAG 2.x implementation so the tests do not just trust the module.
function testLuminance(hex) {
  const value = normalizeHex(hex).slice(1);
  const channels = [0, 2, 4].map((offset) => parseInt(value.slice(offset, offset + 2), 16) / 255);
  const linear = channels.map((channel) => (channel <= 0.03928
    ? channel / 12.92
    : ((channel + 0.055) / 1.055) ** 2.4));
  return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2];
}

function testRatio(a, b) {
  const first = testLuminance(a);
  const second = testLuminance(b);
  return (Math.max(first, second) + 0.05) / (Math.min(first, second) + 0.05);
}

test('themeTokens.light matches the values declared in styles.css', () => {
  for (const [name, value] of Object.entries(themeTokens.light)) {
    assert.equal(lightCss[`--${name}`], value, `--${name} drifted from styles.css (light)`);
  }
});

test('themeTokens.dark matches the values declared in styles.css', () => {
  for (const [name, value] of Object.entries(themeTokens.dark)) {
    assert.equal(darkCss[`--${name}`], value, `--${name} drifted from styles.css (dark)`);
  }
});

test('every colour token used in CSS is declared, and every declared colour token is in the registry', () => {
  const used = new Set([...css.matchAll(/var\((--[\w-]+)/g)].map((match) => match[1]));
  const declared = new Set(Object.keys({ ...lightCss, ...darkCss }));

  const undefinedTokens = [...used].filter((token) => !declared.has(token));
  assert.deepEqual(undefinedTokens, [], `CSS uses undeclared tokens: ${undefinedTokens.join(', ')}`);

  const registry = new Set(Object.keys(themeTokens.light).map((name) => `--${name}`));
  const missingFromRegistry = [...registry].filter((token) => !declared.has(token));
  assert.deepEqual(missingFromRegistry, [], `registry tokens not in styles.css: ${missingFromRegistry.join(', ')}`);
});

test('dark theme overrides every colour token the light theme declares', () => {
  for (const name of Object.keys(themeTokens.light)) {
    assert.ok(darkCss[`--${name}`], `--${name} has no dark theme value`);
  }
});

test('declared contrasts match an independent WCAG calculation in both themes', () => {
  for (const theme of ['light', 'dark']) {
    const rows = evaluateThemeContrast(theme);
    assert.equal(rows.length, contrastPairs.length);
    for (const row of rows) {
      const expected = Number(testRatio(row.foreground, row.background).toFixed(2));
      assert.equal(row.ratio, expected, `${theme} ${row.name} ratio mismatch`);
      assert.ok(row.ratio >= row.min, `${theme} ${row.name} ${row.ratio}:1 below ${row.min}`);
      assert.equal(row.passes, true);
    }
  }
});

test('every declared token pair meets its WCAG AA/AAA threshold', () => {
  const failures = evaluateAllThemeContrast().filter((row) => !row.passes);
  assert.deepEqual(
    failures.map((row) => `${row.theme} ${row.name} ${row.ratio}:1 (min ${row.min})`),
    []
  );
});

test('body text pairs reach AAA in both themes', () => {
  for (const theme of ['light', 'dark']) {
    const body = evaluateThemeContrast(theme).find((row) => row.name === 'Body text');
    assert.equal(body.rating, 'AAA', `${theme} body text: ${body.ratio}:1`);
    assert.ok(body.ratio >= 7);
  }
});

test('tag and focus pairs keep AA after the palette fix', () => {
  const lightTag = evaluateThemeContrast('light').find((row) => row.name === 'Tag text');
  const darkTag = evaluateThemeContrast('dark').find((row) => row.name === 'Tag text');
  const lightFocus = evaluateThemeContrast('light').find((row) => row.name === 'Focus indicator');

  assert.ok(lightTag.ratio >= 4.5, `light tag text ${lightTag.ratio}:1`);
  assert.ok(darkTag.ratio >= 4.5, `dark tag text ${darkTag.ratio}:1`);
  assert.ok(lightFocus.ratio >= 3, `light focus ${lightFocus.ratio}:1`);
});

test('solid white on the dark theme teal badge was the failing pair', () => {
  // Regression guard for .gtm-strip span: it now uses --paper instead of #ffffff.
  assert.ok(testRatio('#ffffff', themeTokens.dark.teal) < 4.5);
  assert.ok(testRatio(themeTokens.dark.paper, themeTokens.dark.teal) >= 4.5);
  assert.ok(testRatio(themeTokens.light.paper, themeTokens.light.teal) >= 4.5);
});

test('normalizeHex accepts short and long hex and rejects invalid values', () => {
  assert.equal(normalizeHex('#FFF'), '#ffffff');
  assert.equal(normalizeHex('#AbC123'), '#abc123');
  assert.equal(normalizeHex(' #000000 '), '#000000');
  assert.throws(() => normalizeHex('#ff'), /Invalid hex colour/);
  assert.throws(() => normalizeHex('red'), /Invalid hex colour/);
  assert.throws(() => normalizeHex(null), /Expected a hex colour string/);
});

test('contrastRatio handles reference values and short hex', () => {
  assert.equal(Number(contrastRatio('#ffffff', '#000000').toFixed(2)), 21);
  assert.equal(Number(contrastRatio('#ffffff', '#ffffff').toFixed(2)), 1);
  assert.equal(contrastRatio('#fff', '#000'), contrastRatio('#ffffff', '#000000'));
  assert.equal(relativeLuminance('#fff'), 1);
  assert.equal(relativeLuminance('#000'), 0);
  assert.throws(() => contrastRatio('#12345', '#ffffff'), /Invalid hex colour/);
});

test('ratingFor reports AAA, AA, large-only and review bands', () => {
  assert.equal(ratingFor(7.1), 'AAA');
  assert.equal(ratingFor(7), 'AAA');
  assert.equal(ratingFor(4.5), 'AA');
  assert.equal(ratingFor(3.2), 'AA large');
  assert.equal(ratingFor(2.9), 'Review');
});

test('evaluateThemeContrast rejects an unknown theme', () => {
  assert.throws(() => evaluateThemeContrast('sepia'), /Unknown theme: sepia/);
});
