import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync
} from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const repoRoot = fileURLToPath(new URL('..', import.meta.url));
const buildScript = join(repoRoot, 'scripts', 'build-static.mjs');
const checkScript = join(repoRoot, 'scripts', 'check-static.mjs');

function runNode(script, args, cwd) {
  const result = spawnSync(process.execPath, [script, ...args], {
    cwd,
    encoding: 'utf8'
  });
  return {
    status: result.status,
    stdout: result.stdout,
    stderr: result.stderr,
    output: `${result.stdout}${result.stderr}`
  };
}

function write(file, contents) {
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, contents);
}

function createFixture({
  shared = true,
  css = "body { color: #18212f; }\n",
  app = "const theme = 'light';\ndocument.body.dataset.theme = theme;\n",
  index = '<!doctype html><html><body><main><label>Theme</label><div id="tokens"></div></main></body></html>\n'
} = {}) {
  const base = mkdtempSync(join(tmpdir(), 'design-system-build-'));
  const toolRoot = join(base, 'design-system');

  write(join(toolRoot, 'styles.css'), css);
  write(join(toolRoot, 'src', 'app.js'), app);
  if (index !== null) write(join(toolRoot, 'index.html'), index);

  if (shared) {
    write(
      join(base, 'shared', 'base.css'),
      ':root { --color-blue: #003078; }\n'
    );
    write(
      join(base, 'shared', 'theme', 'helpers.mjs'),
      "export function nextTheme(current) {\n  return current === 'dark' ? 'light' : 'dark';\n}\n"
    );
    write(
      join(base, 'shared', 'theme', 'index.mjs'),
      [
        "import { nextTheme } from './helpers.mjs';",
        "export const THEME_STORAGE_KEY = 'open-access-uk:theme';",
        "export function resolveInitialTheme({ stored, prefersDark } = {}) {",
        "  if (stored === 'light' || stored === 'dark') return stored;",
        "  return prefersDark ? 'dark' : 'light';",
        '}',
        'export function toggle(current) { return nextTheme(current); }',
        ''
      ].join('\n')
    );
  }

  return { base, toolRoot };
}

test('bundle mode inlines shared CSS and JS modules into self-contained files', (t) => {
  const { base, toolRoot } = createFixture({
    css: [
      "@import url('../shared/base.css');",
      '.token-card { color: #18212f; }',
      ''
    ].join('\n'),
    app: [
      "import { resolveInitialTheme, THEME_STORAGE_KEY, toggle } from '../../shared/theme/index.mjs';",
      '',
      "document.documentElement.dataset.theme = resolveInitialTheme({ stored: null, prefersDark: true });",
      'window.__themeKey = THEME_STORAGE_KEY;',
      'window.__next = toggle;',
      ''
    ].join('\n')
  });
  t.after(() => rmSync(base, { recursive: true, force: true }));

  const result = runNode(buildScript, [], toolRoot);

  assert.equal(result.status, 0, result.output);
  assert.match(result.stdout, /Bundled 3 JS files/);
  assert.match(result.stdout, /Building CSS bundle/);
  assert.match(result.stdout, /Build complete \(bundled output committed\)/);

  const css = readFileSync(join(toolRoot, 'styles.css'), 'utf8');
  assert.ok(css.includes('--color-blue: #003078;'));
  assert.ok(css.includes('.token-card { color: #18212f; }'));
  assert.ok(css.includes('/* ===== ../shared/base.css ===== */'));
  assert.doesNotMatch(css, /@import\s+url\(/);

  const js = readFileSync(join(toolRoot, 'src', 'app.js'), 'utf8');
  assert.ok(js.includes('function resolveInitialTheme'));
  assert.ok(js.includes('function nextTheme'));
  assert.ok(js.includes("THEME_STORAGE_KEY = 'open-access-uk:theme'"));
  assert.ok(js.includes('const { resolveInitialTheme: resolveInitialTheme'));
  assert.doesNotMatch(js, /^\s*import\s+/m);
  assert.ok(js.includes('// ===== src/app.js ====='));
  assert.ok(js.includes('__next = toggle'));
});

test('bundle mode leaves already-bundled input unchanged when no shared imports exist', (t) => {
  const { base, toolRoot } = createFixture({ shared: true });
  t.after(() => rmSync(base, { recursive: true, force: true }));

  const result = runNode(buildScript, ['js'], toolRoot);

  assert.equal(result.status, 0, result.output);
  assert.match(result.stdout, /Bundled 1 JS files/);
  const js = readFileSync(join(toolRoot, 'src', 'app.js'), 'utf8');
  assert.ok(js.includes("const theme = 'light';"));
  assert.doesNotMatch(js, /__m\d+_/);
});

test('verify mode succeeds on a clean committed bundle when shared/ is absent', (t) => {
  const { base, toolRoot } = createFixture({ shared: false });
  t.after(() => rmSync(base, { recursive: true, force: true }));

  const result = runNode(buildScript, [], toolRoot);

  assert.equal(result.status, 0, result.output);
  assert.match(result.stdout, /shared\/ not accessible - running in verify-only mode/);
  assert.match(result.stdout, /OK: styles\.css has no un-inlined shared imports/);
  assert.match(result.stdout, /OK: src\/app\.js has no un-inlined shared imports/);
  assert.match(result.stdout, /Build complete \(verified committed bundle\)/);
});

test('verify mode fails when committed CSS or JS still reference shared imports', (t) => {
  const { base, toolRoot } = createFixture({
    shared: false,
    css: "@import url('../shared/base.css');\nbody { color: #18212f; }\n",
    app: "import { resolveInitialTheme } from '../../shared/theme/index.mjs';\n"
  });
  t.after(() => rmSync(base, { recursive: true, force: true }));

  const result = runNode(buildScript, [], toolRoot);

  assert.equal(result.status, 1, result.output);
  assert.match(result.stderr, /ERROR: styles\.css has un-inlined @import url\("\.\.\/shared\/\.\.\."\) reference/);
  assert.match(result.stderr, /ERROR: src\/app\.js has un-inlined \.\.\/\.\.\/shared\/\.\.\. import/);
});

test('check-static passes on the repository index.html', () => {
  const result = runNode(checkScript, [], repoRoot);

  assert.equal(result.status, 0, result.output);
  assert.match(result.stdout, /Static accessibility smoke check passed/);
});

test('check-static fails when index.html or its landmarks are missing', (t) => {
  const missing = createFixture({ index: null });
  t.after(() => rmSync(missing.base, { recursive: true, force: true }));
  const missingResult = runNode(checkScript, [], missing.toolRoot);
  assert.equal(missingResult.status, 1, missingResult.output);
  assert.match(missingResult.stderr, /index\.html/);

  const noMain = createFixture({
    index: '<!doctype html><html><body><label>Theme</label><div aria-label="x"></div></body></html>\n'
  });
  t.after(() => rmSync(noMain.base, { recursive: true, force: true }));
  const noMainResult = runNode(checkScript, [], noMain.toolRoot);
  assert.equal(noMainResult.status, 1, noMainResult.output);
  assert.match(noMainResult.stderr, /Missing <main landmark/);

  const noAria = createFixture({
    index: '<!doctype html><html><body><main><label>Theme</label></main></body></html>\n'
  });
  t.after(() => rmSync(noAria.base, { recursive: true, force: true }));
  const noAriaResult = runNode(checkScript, [], noAria.toolRoot);
  assert.equal(noAriaResult.status, 1, noAriaResult.output);
  assert.match(noAriaResult.stderr, /Missing ARIA marker/);
});

test('repository index.html and committed bundle contain no raw placeholders or shared imports', () => {
  const html = readFileSync(join(repoRoot, 'index.html'), 'utf8');
  const js = readFileSync(join(repoRoot, 'src', 'app.js'), 'utf8');
  const css = readFileSync(join(repoRoot, 'styles.css'), 'utf8');

  assert.equal(existsSync(join(repoRoot, 'index.html')), true);
  assert.doesNotMatch(html, /\{\{[^}]+\}\}/);
  assert.ok(html.includes('id="tokens"'));
  assert.ok(html.includes('<script type="module" src="src/app.js"></script>'));
  assert.ok(html.includes('<main'));
  assert.doesNotMatch(js, /from\s+['"]\.\.\/\.\.\/shared/i);
  assert.doesNotMatch(css, /@import\s+url\(\s*['"]?\.\.\/shared/i);
});
