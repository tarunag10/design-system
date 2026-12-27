# Security Policy

## Supported versions

The `main` branch is the deployed demo. There are no tagged releases yet.

## Reporting a vulnerability

Please report suspected vulnerabilities privately through GitHub:
[open a security advisory](https://github.com/tarunag10/design-system/security/advisories/new)
or email the maintainers via the contact on the repository profile.

Include the affected file or component, the steps to reproduce, and the impact.
Please do not open a public issue with exploit details before a fix is available.

We aim to acknowledge reports within 7 days and to publish a fix or mitigation
within 30 days for confirmed issues in scope.

## Scope

The project is a no-backend static site and a set of dependency-free modules:

- `index.html`, `styles.css`, `src/app.js` (generated bundle)
- `src/app.source.js`, `src/tokens.js`, `src/theme.js`, `src/theme-helpers.js`, `src/theme-tokens.js`
- `src/theme-bootstrap.js`

In scope:

- Cross-site scripting through rendered token, pattern, guidance, or snippet data
- Clipboard or download handling that leaks or loses data
- Unsafe HTML injection in `innerHTML` templates
- CSP or security header regressions in `vercel.json`
- Dependency vulnerabilities in `jsdom` used by tests

Out of scope:

- Content accuracy of linked GOV.UK guidance (report as a normal issue)
- Browser extensions, third-party embeds, or the hosting provider's own service
- Theoretical issues that require a compromised browser or local machine

## Handling user data

The demo stores only a theme preference and a component shortlist in
`localStorage`. Nothing is sent to a server and no personal data should be added
without updating this policy and the privacy note in the README.
