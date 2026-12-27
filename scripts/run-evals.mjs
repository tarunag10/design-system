// Deterministic evals: recompute WCAG contrast ratios for every declared token
// pair in both themes and compare against the golden fixture, then validate the
// token export contract. No network, no LLM, runs in CI.
//
// Regenerate the golden fixture after an intentional palette change:
//   node scripts/run-evals.mjs --update
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { contrastPairs, evaluateAllThemeContrast, normalizeHex } from '../src/theme-tokens.js';
import { createTokenExport, getContrastSummary, tokens } from '../src/tokens.js';

const goldenPath = fileURLToPath(new URL('../evals/contrast.golden.json', import.meta.url));
const schemaPath = fileURLToPath(new URL('../evals/token-schema.json', import.meta.url));
const update = process.argv.includes('--update');
const failures = [];
const fail = (message) => failures.push(message);

const rows = evaluateAllThemeContrast();
const snapshot = {
  version: 1,
  source: 'src/theme-tokens.js (values must match styles.css)',
  pairs: contrastPairs.map(({ name, foreground, background, min }) => ({ name, foreground, background, min })),
  themes: {
    light: rows.filter((row) => row.theme === 'light').map(({ name, foreground, background, ratio, min, rating }) => ({
      name, foreground, background, ratio, min, rating
    })),
    dark: rows.filter((row) => row.theme === 'dark').map(({ name, foreground, background, ratio, min, rating }) => ({
      name, foreground, background, ratio, min, rating
    }))
  }
};

const serialized = `${JSON.stringify(snapshot, null, 2)}\n`;

if (update || !existsSync(goldenPath)) {
  writeFileSync(goldenPath, serialized);
  console.log(`${update ? 'Updated' : 'Wrote'} ${goldenPath}`);
}

const golden = JSON.parse(readFileSync(goldenPath, 'utf8'));
if (JSON.stringify(golden) !== JSON.stringify(snapshot)) {
  fail('contrast.golden.json is out of date: run `npm run evals -- --update` after an intentional palette change');
}

for (const row of rows) {
  if (!row.passes) {
    fail(`contrast below threshold: ${row.theme} / ${row.name} ${row.ratio}:1 (min ${row.min})`);
  }
}
for (const theme of ['light', 'dark']) {
  const expected = contrastPairs.length;
  if (snapshot.themes[theme].length !== expected) {
    fail(`${theme} theme covers ${snapshot.themes[theme].length} of ${expected} declared pairs`);
  }
}

// Token export contract.
const schema = JSON.parse(readFileSync(schemaPath, 'utf8'));
const exported = createTokenExport(tokens);
let exportedJson;
try {
  exportedJson = JSON.parse(exported.json);
} catch (error) {
  fail(`token export JSON does not parse: ${error.message}`);
}

if (exportedJson) {
  for (const group of schema.requiredGroups) {
    if (!exportedJson[group] || typeof exportedJson[group] !== 'object') {
      fail(`token export missing group: ${group}`);
    }
  }
  for (const key of schema.colorKeys) {
    const value = exportedJson.color?.[key];
    if (!value) {
      fail(`token export missing colour: ${key}`);
      continue;
    }
    try {
      normalizeHex(value);
    } catch {
      fail(`token export colour ${key} is not a hex value: ${value}`);
    }
  }

  const leafCount = Object.values(exportedJson)
    .flatMap((group) => Object.keys(group)).length;
  const declarationCount = exported.css.split('\n').filter((line) => /^\s+--/.test(line)).length;
  if (declarationCount !== leafCount) {
    fail(`token export CSS declares ${declarationCount} custom properties for ${leafCount} tokens`);
  }
  if (!exported.css.startsWith(':root {') || !exported.css.trimEnd().endsWith('}')) {
    fail('token export CSS is not wrapped in a :root block');
  }
}

for (const row of getContrastSummary()) {
  if (row.rating === 'Review') fail(`declared reference pair falls below AA: ${row.name} ${row.ratio}:1`);
}

if (failures.length) {
  for (const failure of failures) console.error(`EVAL FAILED: ${failure}`);
  process.exit(1);
}

console.log(`Evals passed: ${rows.length} contrast checks across 2 themes, ${schema.colorKeys.length} token colour checks`);
