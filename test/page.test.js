import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';
import { fileURLToPath } from 'node:url';

const repoRoot = fileURLToPath(new URL('..', import.meta.url));
const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const indexHtml = read('index.html');
const { document } = new JSDOM(indexHtml).window;

test('demo page has one h1, unique ids, and resolvable in-page links', () => {
  assert.equal(document.querySelectorAll('h1').length, 1);
  assert.equal(document.documentElement.getAttribute('lang'), 'en');
  assert.ok(document.querySelector('meta[name="description"]')?.content.length > 20);

  const ids = [...document.querySelectorAll('[id]')].map((element) => element.id);
  assert.deepEqual(ids.filter((id, index) => ids.indexOf(id) !== index), []);

  const anchors = [...document.querySelectorAll('a[href^="#"]')].map((anchor) => anchor.getAttribute('href').slice(1));
  for (const id of anchors) {
    assert.ok(id === '' || document.getElementById(id), `missing anchor target #${id}`);
  }
});

test('aria-label sits on landmarks or elements with a role', () => {
  const landmarkTags = new Set(['SECTION', 'NAV', 'MAIN', 'HEADER', 'FOOTER', 'ASIDE', 'FORM', 'DIALOG']);
  const labelled = [...document.querySelectorAll('[aria-label]')];
  assert.ok(labelled.length > 0);

  for (const element of labelled) {
    const named = element.hasAttribute('role') || landmarkTags.has(element.tagName);
    assert.ok(named, `${element.tagName} "${element.getAttribute('aria-label')}" has no role`);
    assert.ok(element.getAttribute('aria-label').trim().length > 0);
  }
});

test('every form control has an associated label', () => {
  for (const control of document.querySelectorAll('input, select, textarea')) {
    const id = control.id;
    const labelled = (id && document.querySelector(`label[for="${id}"]`))
      || control.getAttribute('aria-label')
      || control.getAttribute('aria-labelledby');
    assert.ok(labelled, `unlabelled ${control.tagName.toLowerCase()}#${id}`);
  }
});

test('skip link targets a focusable main landmark', () => {
  const skipLink = document.querySelector('.skip-link');
  const target = document.querySelector(skipLink.getAttribute('href'));

  assert.equal(skipLink.getAttribute('href'), '#main-content');
  assert.equal(target.tagName, 'MAIN');
  assert.equal(target.getAttribute('tabindex'), '-1');
});

test('live region exists for copy feedback', () => {
  const status = document.querySelector('#copy-status');
  assert.equal(status.getAttribute('role'), 'status');
  assert.equal(status.getAttribute('aria-live'), 'polite');
  assert.equal(status.classList.contains('sr-only'), true);
});

test('theme bootstrap runs before the stylesheet and no inline script needs CSP unsafe-inline', () => {
  const head = document.head.innerHTML;
  assert.match(head, /<script src="src\/theme-bootstrap\.js"><\/script>\s*<link rel="stylesheet" href="styles\.css">/);
  assert.equal(document.querySelectorAll('script:not([src])').length, 0);
  assert.ok(existsSync(new URL('../src/theme-bootstrap.js', import.meta.url)));
});

test('local page assets exist and interactive demos keep keyboard focus styling', () => {
  for (const element of document.querySelectorAll('[src], link[href]')) {
    const url = element.getAttribute('src') || element.getAttribute('href');
    if (!url || url.startsWith('http')) continue;
    assert.ok(existsSync(new URL(`../${url}`, import.meta.url)), `missing asset ${url}`);
  }

  const css = read('styles.css');
  assert.match(css, /:focus-visible\s*\{/);
  assert.match(css, /@media print\s*\{/);
  assert.match(css, /prefers-reduced-motion:\s*reduce/);
  const focusVisible = css.match(/:focus-visible\s*\{([^}]*)\}/)[1];
  assert.match(focusVisible, /outline:\s*\d+px solid var\(--focus-ring\)/);
});

test('vercel headers set a strict CSP and hardening headers', () => {
  const config = JSON.parse(read('vercel.json'));
  const headers = Object.fromEntries(config.headers[0].headers.map(({ key, value }) => [key, value]));

  assert.match(headers['Content-Security-Policy'], /default-src 'self'/);
  assert.match(headers['Content-Security-Policy'], /script-src 'self'/);
  assert.match(headers['Content-Security-Policy'], /object-src 'none'/);
  assert.match(headers['Content-Security-Policy'], /frame-ancestors 'none'/);
  assert.match(headers['Content-Security-Policy'], /base-uri 'self'/);
  assert.match(headers['Content-Security-Policy'], /style-src 'self' 'unsafe-inline'/);
  assert.equal(headers['X-Content-Type-Options'], 'nosniff');
  assert.equal(headers['Referrer-Policy'], 'strict-origin-when-cross-origin');
  assert.match(headers['Permissions-Policy'], /camera=\(\)/);
  assert.equal(config.outputDirectory, '.');
  assert.equal(config.buildCommand, 'npm run build');
});

test('package scripts expose test, lint, check, build, and evals', () => {
  const pkg = JSON.parse(read('package.json'));
  for (const script of ['test', 'lint', 'check', 'build', 'evals']) {
    assert.ok(pkg.scripts[script], `missing npm script: ${script}`);
  }
  assert.equal(pkg.license, 'MIT');
});

test('CI workflow runs lint, tests, build, and the committed-bundle check', () => {
  const workflow = read('.github/workflows/ci.yml');
  assert.match(workflow, /pull_request:/);
  assert.match(workflow, /run: npm ci/);
  assert.match(workflow, /run: npm run lint/);
  assert.match(workflow, /run: npm test/);
  assert.match(workflow, /run: npm run build/);
  assert.match(workflow, /run: npm run evals/);
  assert.match(workflow, /git diff --exit-code/);
});

test('repository hygiene files exist', () => {
  const files = [
    'SECURITY.md',
    'AGENTS.md',
    'CODE_OF_CONDUCT.md',
    'CONTRIBUTING.md',
    'CHANGELOG.md',
    'ACCESSIBILITY.md',
    'README.md',
    '.editorconfig',
    '.github/dependabot.yml',
    '.github/pull_request_template.md',
    '.github/ISSUE_TEMPLATE/bug_report.yml',
    '.github/ISSUE_TEMPLATE/feature_request.yml'
  ];
  for (const file of files) {
    assert.ok(existsSync(new URL(`../${file}`, import.meta.url)), `missing ${file}`);
  }
});

test('LICENSE contains the complete MIT text', () => {
  const license = read('LICENSE');
  for (const phrase of [
    'MIT License',
    'Permission is hereby granted',
    'The above copyright notice and this permission notice shall be included',
    'THE SOFTWARE IS PROVIDED "AS IS"',
    'MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT',
    'AUTHORS OR COPYRIGHT HOLDERS BE LIABLE'
  ]) {
    assert.ok(license.includes(phrase), `LICENSE missing: ${phrase}`);
  }
});

test('deterministic evals pass against the golden fixture', () => {
  const result = spawnSync(process.execPath, ['scripts/run-evals.mjs'], {
    cwd: repoRoot,
    encoding: 'utf8'
  });
  assert.equal(result.status, 0, `${result.stdout}${result.stderr}`);
  assert.match(result.stdout, /Evals passed/);

  const golden = JSON.parse(read('evals/contrast.golden.json'));
  assert.equal(golden.themes.light.length, golden.pairs.length);
  assert.equal(golden.themes.dark.length, golden.pairs.length);
  assert.ok(golden.themes.light.every((row) => row.ratio >= row.min));
  assert.ok(golden.themes.dark.every((row) => row.ratio >= row.min));
});
