# Changelog

Every release of the blog, newest first. `/changelog` renders this file with `changelogPage` from `@hmziq/brand-core/changelog`, and the footer shows the newest version.

A release is a `## version` heading, a `YYYY-MM-DD · Title` line, then `### Added`, `### Changed`, `### Deprecated`, `### Removed`, `### Fixed` or `### Security` lists. Adding a new version heading on master is the release event: CI deploys web and API to production. Versions only move forward; fix a typo in a past release in place, it does not deploy.

## 0.0.3

2026-12-09 · The brand kit from npm, and this changelog in one file

### Changed

- The brand kit comes from npm (`@hmziq/brand-core`, `@hmziq/brand-astro` and `@hmziq/brand-check` 0.1.0) instead of a git submodule.
- LinkedIn shows its mark in the footer, the byline and the share bar.
- Spacing, corners and type follow the kit's scale on the about, newsletter, unsubscribe and tags pages.
- The changelog is one `CHANGELOG.md`, rendered with the kit's `changelogPage`; the footer version comes from it.
- A new version in `CHANGELOG.md` is what deploys a release, instead of a new `changelog/v*.md` file.

### Fixed

- The copy button on code blocks without a title no longer covers the code.
- Built-page brand checks respect the blog's exemptions.

## 0.0.2

2026-06-11 · Auto-generated API docs, theme fix, markdown endpoints

### Added

- Auto-generated OpenAPI 3.1 spec via import.meta.glob and Zod v4 schemas
- API documentation page at /api-docs powered by Scalar
- Raw markdown endpoints at /readme.md and /posts/{slug}.md
- JSON endpoint for README content at /api/readme.json

### Fixed

- Light/dark theme toggle caused by DaisyUI theme name mismatch

## 0.0.1

2026-05-07 · Initial release

### Added

- Astro 6 blog with Tailwind v4 + DaisyUI 5
- Content collections for posts, categories, tags, RSS, and sitemap
- Static pages for about, contact, privacy, terms, and changelog
- Expo native app
- Newsletter API (Hono Worker) with D1, Queues, KV rate limiting, and Turnstile
- Media pipeline with R2 upload and URL rewriting
- CI/CD with file-based deploy gates and staging/production environments
