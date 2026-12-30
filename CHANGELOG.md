# Changelog

All notable changes to this blog are documented in this file. It follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and [Semantic Versioning](https://semver.org/spec/v2.0.0.html). `/changelog` renders it with `changelogPage` from `@hmziqrs/brand-core/changelog`, and the footer shows the newest version. A new newest version is what deploys a release in CI; edits under `[Unreleased]` and typo fixes in past releases do not.

## [Unreleased]

### Added

- The 404 page lists the latest posts.
- The newsletter Worker reads the dead letter queue and records each delivery it gave up on as `failed`. `newsletter:admin` counts them.
- 301 redirects from `/sitemap.xml` to `/sitemap-index.xml` and from `/feed.xml` to `/rss.xml`.
- `Link` preload headers for the site stylesheet and the Latin font.
- Post pages link their Markdown copy, which now includes the title, description, dates and a link to all posts.

### Changed

- `@hmziqrs/brand-*` is 0.7.1, with the family header and footer from the `hmziq` preset. The footer shows the newest version as a badge.
- Home lists tags instead of category counts, and `/categories/` shows the latest posts in each category.
- Quotes and notes in posts use the kit's own look.
- The contact page lists X, email and Discord, with the website, GitHub and LinkedIn under Elsewhere.
- The sitemap, RSS, Atom, `robots.txt` and `llms.txt` files are built with the kit's helpers instead of `@astrojs/sitemap` and `@astrojs/rss`.
- TypeScript is 7.1 (`bun run typecheck`), and lint and format settings are in `bunfig.toml`.
- The API Worker is configured in `apps/api/cloudflare.config.ts` and deployed with the `cf` CLI.
- Site configuration moved to `packages/site/config.ts`, imported as `@blog/site/config`.
- Imports use `#src/*`, `#root/*` and `#brand/*` instead of `../`, and the shared TypeScript config is `tsconfig.base.json`, which replaces `packages/config`.
- Bun workspaces run the scripts instead of Turborepo.
- Installs skip package versions less than a day old, except `@hmziqrs/brand-*`.
- CI runs its checks in parallel.
- `effectiveDate` in `/api/privacy.json` and `/api/terms.json` is an ISO date.
- Post covers are served from the site as WebP, about half the size of the JPEGs in R2, and `cover.src` in the API is a path on the site.
- Share images are about half the size.
- New newsletter issues are emailed after the production site has deployed.
- The newsletter page, privacy page, share card, `llms.txt` and app say that emails are written and sent by hand, not one per post.

### Removed

- The social icons in the footer. The contact page and each post still link them.

### Fixed

- Atom entries of revised posts carry the revision date.
- Deployed builds include newsletter issues, so their pages, the archive and the sitemap entries are no longer missing.
- Post share images show the post's cover.
- Newsletter titles, subjects and post lists are read as YAML, so quotes and apostrophes no longer cut them short.
- A reader no longer gets an issue twice when recording its delivery fails.
- An email that keeps failing goes to the dead letter queue and never unsubscribes the reader.
- Content and releases from a push whose CI failed deploy with the next push that passes.
- `media:upload` keeps the record of a removed file it could not delete from R2 and tries again on the next run.
- Images from the media folders load in newsletter emails.
- CI fails when it cannot find the commit to compare with, instead of skipping the newsletter send.
- A failed staging deploy no longer leaves the staging queue without a consumer.
- Signup works against the local API.

## [0.0.8] - 2026-12-12

_Drop About page with 301 to Contact and complete BreadcrumbList SEO markup_

### Added

- `BreadcrumbList` JSON-LD structured data across Categories, Tags, category/tag archives, Changelog, Contact, Privacy, and Terms pages (with canonical trailing-slash URLs across all pages including posts).
- 301 redirect from `/about` and `/about/` to `/contact/` in `apps/web/public/_redirects`.

### Removed

- Removed `/about/` from site config, navigation, and footer.

## [0.0.7] - 2026-12-12

_Remove oversized footer signature wordmark_

### Removed

- Removed the oversized footer signature wordmark (`signature: false`).

## [0.0.6] - 2026-12-12

_No visible page ledes on utility pages_

### Changed

- Removed visible `lede` descriptions under page headings on About, Contact, Categories, Tags, category/tag archives, Newsletter, Unsubscribe, Privacy, and Terms pages; descriptions remain in `<head>` meta tags for SEO and social cards.

## [0.0.5] - 2026-12-12

_Cleaner footer and changelog header_

### Removed

- Removed the inline newsletter subscribe form from the site footer.
- Removed the release-count lede line from the changelog page.

## [0.0.4] - 2026-12-12

_Brand kit 0.2.4, Cloudflare Workers migration, CSP headers, and canonical trailing slashes_

### Added

- Static Cloudflare Workers deployment via `cf` (`hmziqblog-web` on `blog.hmziq.rs`, `hmziqblog-web-staging` on `blog-staging.hmziq.rs`).
- Content-Security-Policy, security headers, and `Cache-Control` rules in `apps/web/public/_headers` (with a dedicated `/api-docs*` block for Scalar).
- Shared post archive index, page card cache, and `NewsletterSignup` component reused across About and Newsletter pages.
- Nutter Tools promo card rendered through the kit's `PostArticle` `aside` and `before-newsletter` slots.
- Skip-to-content link, keyboard-scrollable Markdown tables, and deterministic per-page element IDs from `@hmziqrs/brand-*` 0.2.4.

### Changed

- Upgraded `@hmziqrs/brand-core`, `@hmziqrs/brand-astro`, and `@hmziqrs/brand-check` to `0.2.4` via the root workspace catalog.
- Aligned internal page routes and feeds to trailing-slash canonical URLs while keeping existing RSS GUIDs and Atom IDs stable.
- Derived web and native navigation from `site.config.ts` and aligned newsletter signup copy with immediate activation.
- Promoted the homepage lead post heading to the visible `<h1>` with high image fetch priority.
- Moved the OG card lab (`apps/web/og-lab`) out of the production build into a dev-only brand extension, cutting shipped JS significantly.

### Fixed

- Kept draft posts and their media assets out of production builds.
- Fixed `/api-docs` heading/description, light-mode link contrast, doubled slashes in `llms.txt` and JSON-LD, unsubscribe markup, and canonical links on error pages.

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

[Unreleased]: https://github.com/hmziqrs/blog/compare/95443c9...master
[0.0.8]: https://github.com/hmziqrs/blog/compare/853c4fe...95443c9
[0.0.7]: https://github.com/hmziqrs/blog/compare/9a2d0c3...853c4fe
[0.0.6]: https://github.com/hmziqrs/blog/compare/5ed2141...9a2d0c3
[0.0.5]: https://github.com/hmziqrs/blog/compare/bf1773e...5ed2141
[0.0.4]: https://github.com/hmziqrs/blog/compare/40264e0...bf1773e
[0.0.3]: https://github.com/hmziqrs/blog/compare/63ab62f...40264e0
[0.0.2]: https://github.com/hmziqrs/blog/compare/79bc9f0...63ab62f
[0.0.1]: https://github.com/hmziqrs/blog/commits/79bc9f0
