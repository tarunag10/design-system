# AGENTS.md — Open Access Design System

Guidance for coding agents working in this repository.

## What this repo is
Static, no-backend design system for Open Access UK: tokens (`src/tokens.js`,
`src/theme-tokens.js`, `src/theme-bootstrap.js`), component inventory metadata
(`src/app.source.js`), and a bundled browser entry point (`src/app.js`) built by
`scripts/build-static.mjs`. There is no framework and no runtime dependencies.

## Commands
- `npm ci` — install dev dependencies (jsdom only)
- `npm test` — node --test suite
- `npm run lint` — custom lint script (`scripts/lint.mjs`)
- `npm run check` — static checks (`scripts/check-static.mjs`)
- `npm run build` — regenerate `src/app.js` from sources, then run static checks
- `npm run evals` — contrast/token golden evals (`scripts/run-evals.mjs`)
- Full gate: `npm run lint && npm test && npm run evals && npm run build && git diff --exit-code`

## Rules
- `src/app.js` is **generated** — edit `src/app.source.js` (and the other `src/*.js`
  sources) and run `npm run build`; commit the regenerated bundle.
- Never inline scripts in `index.html`; CSP is `script-src 'self'` (see `vercel.json`).
- Keep colour pairings at WCAG AA or better; update `evals/contrast.golden.json`
  only via `npm run evals` after verifying the ratio math.
- Preserve semantic HTML and focus-visible styles: do not add `aria-label` to
  elements without a role; label every form control.
- Plain English only, no legal advice claims, no analytics/network calls.
- Add a test for every behaviour change; do not weaken an existing test.
- Changelog entries go under `[Unreleased]` in `CHANGELOG.md` (Keep a Changelog).
