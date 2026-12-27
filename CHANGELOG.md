# Changelog

All notable changes to this project are documented here.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Fixed

- Light-theme tag text failed WCAG AA (4.29:1): `--accent` and `--focus-ring` are now `#b03a0b`, which passes 5.04:1 on `--accent-soft` and 6.08:1 for white text on accent.
- Dark-theme step badge used hard-coded white text on the light teal token (1.87:1); it now uses `--paper`, which passes in both themes.
- Copy buttons now report real success or failure: they fall back to `execCommand`, handle a rejected `clipboard.writeText`, show "Copy failed" when neither path works, and reset their label.
- Copy feedback is announced through a `role="status"` live region.
- JSON token download now appends the anchor before clicking and revokes the object URL afterwards.
- `contrastPair` no longer crashes or returns `NaN` on invalid or shorthand hex colours.
- Shortlist toggling keeps keyboard focus on the same pattern button and preserves the active filter.
- Navigation toggle closes on Escape and after following a link, returning focus to the toggle.
- Skip link moves focus to the main landmark, which is now `tabindex="-1"`.
- Generated bundle is deterministic, rebuilt from `src/app.source.js`, and no longer embeds absolute build-machine paths.
- Static CSS bundle no longer accumulates duplicate section markers.
- Complete MIT licence text (package metadata previously reported NOASSERTION).
- `aria-label` attributes moved onto landmarks or elements with roles; pattern buttons have pattern-specific accessible names.
- Broken `#contribute` navigation link now resolves to a Contribute section.

### Added

- `src/theme-tokens.js`: light and dark colour tokens mirroring `styles.css`, plus declared foreground/background pairs and WCAG evaluation helpers.
- Contrast helpers table now covers all declared pairs in both themes with computed ratios and ratings.
- `src/theme-bootstrap.js`: sets the saved or system theme before first paint.
- Contrast golden fixture (`evals/contrast.golden.json`), token schema contract (`evals/token-schema.json`), and `npm run evals`.
- `npm run lint` syntax/JSON check and `npm run check` HTML accessibility checks.
- Stricter `Content-Security-Policy`, `Permissions-Policy`, and `Cross-Origin-Opener-Policy` headers in `vercel.json`.
- Repo hygiene: `SECURITY.md`, `AGENTS.md`, `CODE_OF_CONDUCT.md`, `CHANGELOG.md`, `.editorconfig`, PR template, bug/feature issue forms, Dependabot config.
- Tests for contrast in both themes, CSS/token drift, page structure, bundle determinism, evals, and copy/download/focus behaviour.

## [0.1.0]

### Added

- Colour, spacing, radius, type, and focus tokens with contrast helpers.
- Component inventory, implementation recipes, design handoff, and local action packs.
- Local-only token playground, theme toggle, shortlist favourites, and copyable snippets.
