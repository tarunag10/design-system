## What changed

<!-- One or two sentences on what this PR does and why. -->

## Checklist

- [ ] `npm run lint && npm test && npm run evals && npm run build && git diff --exit-code` passes
- [ ] Regenerated `src/app.js` committed (edit `src/app.source.js`, then `npm run build`)
- [ ] Any new interactive element is keyboard reachable and has a visible focus style
- [ ] Colour changes keep WCAG AA contrast (evals updated if a golden changed)
- [ ] `CHANGELOG.md` updated under `[Unreleased]`
- [ ] No legal advice claims, no network calls, no inline scripts (CSP `script-src 'self'`)
