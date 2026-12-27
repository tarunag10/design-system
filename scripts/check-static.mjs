// Static accessibility and integrity smoke check for the demo page.
// Runs in `npm run build` / `npm run check` and in CI, so structural
// regressions fail before deploy.
import { existsSync, readFileSync } from 'node:fs';

const html = readFileSync('index.html', 'utf8');
const errors = [];
const check = (condition, message) => {
  if (!condition) errors.push(message);
};

if (!html.includes('<main')) throw new Error('Missing <main landmark');
if (!html.includes('<label') && !html.includes('aria-label') && !html.includes('aria-labelledby')) {
  throw new Error('Missing accessible labelling marker');
}
if (!html.includes('aria-')) throw new Error('Missing ARIA marker for dynamic UI');

// Document-level basics.
check(/<html[^>]*\blang="[^"]+"/.test(html), 'Missing lang attribute on <html>');
check(/<meta[^>]*name="viewport"/.test(html), 'Missing viewport meta tag');
check((html.match(/<h1\b/g) || []).length === 1, 'Expected exactly one <h1>');

// Unique ids.
const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map((match) => match[1]);
const duplicateIds = ids.filter((id, index) => ids.indexOf(id) !== index);
check(duplicateIds.length === 0, `Duplicate ids: ${[...new Set(duplicateIds)].join(', ')}`);

// Every in-page anchor has a target, and the target can receive focus.
for (const [, href] of html.matchAll(/href="#([^"]*)"/g)) {
  if (!href) continue;
  check(ids.includes(href), `In-page link target missing: #${href}`);
}
const skipLink = html.match(/<a[^>]*class="skip-link"[^>]*href="#([^"]+)"[^>]*>/);
check(Boolean(skipLink), 'Missing skip link');
if (skipLink) {
  const targetTag = html.match(new RegExp(`<[^>]+id="${skipLink[1]}"[^>]*>`));
  check(Boolean(targetTag), `Skip link target missing: #${skipLink[1]}`);
  check(
    targetTag ? /tabindex="-1"/.test(targetTag[0]) : false,
    `Skip link target #${skipLink[1]} should have tabindex="-1" so focus can move to it`
  );
}

// aria-label on a plain element needs a role, otherwise assistive tech may ignore it.
const landmarkTags = new Set(['section', 'nav', 'main', 'header', 'footer', 'aside', 'form', 'dialog']);
for (const [, tag, attrs] of html.matchAll(/<([a-z][a-z0-9-]*)\b([^>]*)>/gi)) {
  if (!/\baria-label=/.test(attrs)) continue;
  const label = attrs.match(/\baria-label="([^"]*)"/);
  check(label ? label[1].trim().length > 0 : true, `Empty aria-label on <${tag}>`);
  check(
    landmarkTags.has(tag.toLowerCase()) || /\brole="/.test(attrs),
    `aria-label on <${tag}> without a role: ${attrs.trim()}`
  );
}

// Form controls need a label, either explicit (for=) or via aria.
const labelFor = new Set([...html.matchAll(/<label[^>]*\bfor="([^"]+)"/g)].map((match) => match[1]));
for (const [, tag, attrs] of html.matchAll(/<(input|select|textarea)\b([^>]*)>/gi)) {
  const id = attrs.match(/\bid="([^"]+)"/)?.[1];
  const labelled = (id && labelFor.has(id))
    || /\baria-label=/.test(attrs)
    || /\baria-labelledby=/.test(attrs);
  check(Boolean(labelled), `Unlabelled <${tag.toLowerCase()}> control: ${attrs.trim()}`);
}

// Images need alt text.
for (const [, attrs] of html.matchAll(/<img\b([^>]*)>/gi)) {
  check(/\balt=/.test(attrs), `Image missing alt text: ${attrs.trim()}`);
}

// Local assets referenced by the page must exist.
for (const [, url] of html.matchAll(/\b(?:href|src)="([^"#:]+)"/g)) {
  if (url.startsWith('//')) continue;
  check(existsSync(url), `Referenced file missing: ${url}`);
}

// New-tab links should not leak the opener.
for (const [, attrs] of html.matchAll(/<a\b([^>]*)>/gi)) {
  if (/target="_blank"/.test(attrs)) {
    check(/rel="[^"]*noopener/.test(attrs), `target="_blank" link without rel="noopener": ${attrs.trim()}`);
  }
}

if (errors.length) {
  for (const error of errors) console.error(`ERROR: ${error}`);
  process.exit(1);
}

console.log('Static accessibility smoke check passed');
