# CI/CD Plan

Single `master` branch. File-based deploy gates. Push anytime: staging always deploys, prod is gated on specific file changes.

> Status: implemented in `.github/workflows/ci.yml`.

## How it works

Every push to master deploys staging (full stack: web + api + migrations). Prod deploys only when specific files change in that push:

- `content/**` changed → web prod
- New newest version in `CHANGELOG.md` → web prod + api prod (release)

API code, migrations, and shared packages do **not** deploy to prod on path changes alone. They land on staging on every push and ship to prod only when `CHANGELOG.md` gains a new version. The changelog is the guard: it forces every API/code release through staging first.

PRs run QA only. No deploys from PRs. `workflow_dispatch` is the manual override.

## Content

Two independent content trees with the same structure:

```
content/           # production content
content-staging/   # staging content
```

Each environment renders its own tree. `content-staging/` is **not** a drafts area, WIP, or experiments folder. It exists so you can change staging content (test layouts, swap copy, seed sample data) without touching prod. Both trees stand on their own.

The build picks one via `CONTENT_DIR`:

| Env     | `CONTENT_DIR`     |
| ------- | ----------------- |
| prod    | `content`         |
| staging | `content-staging` |

`CONTENT_DIR` is the content root. `posts/`, `newsletters/`, `media/` resolve relative to it. One env var covers everything; `NEWSLETTER_DIR` and `MEDIA_DIR` are not used.

The Astro loader (`apps/web/src/content.config.ts`) currently reads `CONTENT_DIR` as the posts directory; it needs a small adjustment to treat it as the content root.

## Changelog

`CHANGELOG.md` at the repo root, in [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) format: a `## [Unreleased]` section on top, then one `## [x.y.z] - YYYY-MM-DD` heading per release, an italic title line (`_Title_`), then `### Added` / `### Changed` / `### Deprecated` / `### Removed` / `### Fixed` / `### Security` lists, newest first, with compare links at the bottom. Breaking items start with `**Breaking:**`. Items under `[Unreleased]` do not deploy. `/changelog` renders it with `changelogPage` from `@hmziqrs/brand-core/changelog`; the footer shows the newest version.

A new newest version is the release event: it deploys both web and API to prod. Fixing a typo in a past release does not.

## Deploy gates

Uses [dorny/paths-filter](https://github.com/dorny/paths-filter), which handles force-push and first-push cases that raw `git diff` does not.

| Gate         | Trigger                       | Deploys             |
| ------------ | ----------------------------- | ------------------- |
| `release`    | New newest version in `CHANGELOG.md` | web prod + api prod |
| `content`    | Any change under `content/**` | web prod            |
| _(implicit)_ | Every push to master          | staging always      |

`added`-only on `release` enforces immutability for deploy purposes: editing an existing version file does not trigger a redeploy.

## Newsletter

Auto-send via `.github/workflows/send-newsletter.yml`. Triggers on push to master when a new file is added under `content/newsletters/**`. The workflow detects the added slug with `git diff --diff-filter=A` and fires the send script against production.

Staging test sends run locally: `bun run newsletter:send`.

A newsletter file in `content/newsletters/` becomes a public archive page on the next prod web deploy regardless of whether the email has been sent.

## Rollback

- **Web or API code:** revert the offending commit, then add a new version to `CHANGELOG.md` describing the rollback. The new version is what triggers the redeploy. Versions only move forward.
- **Migrations:** forward-only. Write a new migration that reverses the change, then ship it via a new version in `CHANGELOG.md`.
- **Posts:** delete the file under `content/posts/`. The `content` gate redeploys without it.
- **Newsletter:** cannot unsend. To remove the public archive page, delete the file under `content/newsletters/`.

For emergencies, `workflow_dispatch` with an explicit env target bypasses the gates.

## Infrastructure

| Resource  | Staging                       | Production             |
| --------- | ----------------------------- | ---------------------- |
| D1        | `blog-db-staging`             | `blog-db`              |
| R2        | `blog-media-staging`          | `blog-media`           |
| Queue     | `newsletter-send-staging`     | `newsletter-send`      |
| DLQ       | `newsletter-dlq-staging`      | `newsletter-dlq`       |
| KV        | `RATE_LIMIT_KV` (staging)     | `RATE_LIMIT_KV` (prod) |
| Worker    | `hmziqblog-api-staging` (.workers.dev) | `hmziqblog-api` (route on zone) |
| Web Worker | `hmziqblog-web-staging`      | `hmziqblog-web` (no domain until cutover) |
| Turnstile | Test keys                     | Real keys              |
| URL       | `blog-staging.hmziq.rs`       | `blog.hmziq.rs` (Pages until cutover) |
| API       | `hmziqblog-api-staging.*.workers.dev` | `blog.hmziq.rs/api/*`  |

Two static-files-only Workers, both defined in `apps/web/cloudflare.config.ts` and deployed with `cf deploy`. The API Worker and D1 migrations use Wrangler. Until the cutover, `blog.hmziq.rs` is still served by the `hmziqblog` Pages project. Secrets are scoped via GitHub Environments (`stage` / `prod`) — same secret names in each, no prefix needed.

## CI workflow shape

```yaml
on:
  push:
    branches: [master]
  pull_request:
  workflow_dispatch:

concurrency:
  group: deploy-${{ github.ref }}
  cancel-in-progress: false

jobs:
  qa:
    # lint, fmt, typecheck, test — always

  detect:
    needs: qa
    outputs:
      release: ${{ steps.release.outputs.release == 'true' }}
      content: ${{ steps.f.outputs.content }}
    steps:
      - uses: dorny/paths-filter@v3
        id: f
        with:
          filters: |
            changelog:
              - 'CHANGELOG.md'
            content:
              - 'content/**'
      # release=true when the newest numbered version heading (`## [x.y.z] - date`, never `[Unreleased]`) differs from the push's base
      - id: release
        if: steps.f.outputs.changelog == 'true'

  deploy-staging:
    needs: qa
    if: github.ref == 'refs/heads/master' && github.event_name == 'push'
    environment: stage
    # bun run deploy:staging  (CONTENT_DIR=content-staging, full stack)

  deploy-web-prod:
    needs: [detect, deploy-staging]
    if: needs.detect.outputs.release == 'true' || needs.detect.outputs.content == 'true'
    environment: prod
    # bun run deploy:prod:web  (CONTENT_DIR=content)

  deploy-api-prod:
    needs: [detect, deploy-staging]
    if: needs.detect.outputs.release == 'true'
    environment: prod
    # wrangler deploy + apply migrations
```

`deploy-staging` is the smoke test for prod. If it fails, both prod jobs are blocked.

## FAQ

**Q: Why not tags?** A new version heading in `CHANGELOG.md` gives the same effect inline with the change, no extra command.

**Q: Deploy prod without a changelog or content change?** `workflow_dispatch` with an explicit env target. The gates are a safety net, not a cage.

## Related

- [Staging Environment Setup](./STAGING_SETUP.md)
- [Production Environment Setup](./PRODUCTION_SETUP.md)
- `apps/web/src/content.config.ts`: reads `CONTENT_DIR` (currently as posts dir, needs change to read as content root)
- `apps/api/wrangler.toml`: Worker + environment config
- `.github/workflows/ci.yml`: CI/CD workflow
