# Changelog

All notable changes to this blog are documented in this file. It follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and [Semantic Versioning](https://semver.org/spec/v2.0.0.html). `/changelog` renders it with `changelogPage` from `@hmziqrs/brand-core/changelog`, and the footer shows the newest version. A new newest version is what deploys a release in CI; edits under `[Unreleased]` and typo fixes in past releases do not.

## [Unreleased]

## [0.0.3] - 2026-12-09

_The brand kit from npm, and this changelog in one file_

### Changed

- The brand kit comes from npm (`@hmziqrs/brand-core`, `@hmziqrs/brand-astro` and `@hmziqrs/brand-check` 0.1.0) instead of a git submodule.
- LinkedIn shows its mark in the footer, the byline and the share bar.
- Spacing, corners and type follow the kit's scale on the about, newsletter, unsubscribe and tags pages.
- The changelog is one `CHANGELOG.md`, rendered with the kit's `changelogPage`; the footer version comes from it.
- A new version in `CHANGELOG.md` is what deploys a release, instead of a new `changelog/v*.md` file.

### Fixed

- The copy button on code blocks without a title no longer covers the code.
- Built-page brand checks respect the blog's exemptions.

## [0.0.2] - 2026-06-11

_Auto-generated API docs, theme fix, markdown endpoints_

### Added

- Auto-generated OpenAPI 3.1 spec via import.meta.glob and Zod v4 schemas
- API documentation page at /api-docs powered by Scalar
- Raw markdown endpoints at /readme.md and /posts/{slug}.md
- JSON endpoint for README content at /api/readme.json

### Fixed

- Light/dark theme toggle caused by DaisyUI theme name mismatch

## [0.0.1] - 2026-05-07

_Initial release_

### Added

- Astro 6 blog with Tailwind v4 + DaisyUI 5
- Content collections for posts, categories, tags, RSS, and sitemap
- Static pages for about, contact, privacy, terms, and changelog
- Expo native app
- Newsletter API (Hono Worker) with D1, Queues, KV rate limiting, and Turnstile
- Media pipeline with R2 upload and URL rewriting
- CI/CD with file-based deploy gates and staging/production environments

[Unreleased]: https://github.com/hmziqrs/blog/compare/v0.0.3...HEAD
[0.0.3]: https://github.com/hmziqrs/blog/compare/v0.0.2...v0.0.3
[0.0.2]: https://github.com/hmziqrs/blog/compare/v0.0.1...v0.0.2
[0.0.1]: https://github.com/hmziqrs/blog/releases/tag/v0.0.1
