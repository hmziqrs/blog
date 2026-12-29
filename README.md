# Hmziq blog

The source of [blog.hmziq.rs](https://blog.hmziq.rs): a static blog, a newsletter API and a mobile app in one Bun workspace.

- Web: Astro 7 and Tailwind CSS v4 with the [hmziq brand kit](https://brand.hmziq.rs) (`@hmziqrs/brand-*`)
- API: Hono on Cloudflare Workers with D1, KV, Queues and Email Sending
- Mobile: React Native with Expo
- Tooling: Bun 1.5 and TypeScript 7.1 (`bun check`)

## Setup

Install [Bun](https://bun.sh) 1.5, then:

```sh
git clone https://github.com/hmziqrs/blog
cd blog
bun install
bun run dev
```

The site runs at <http://localhost:4321> and shows the sample content in `content-staging/`.

## Commands

```sh
bun run dev:web:prod                      # web app with the posts in content/
bun run dev:api                           # newsletter API on port 8788, proxied by the web dev server
bun run dev:native                        # Expo dev server
bun run dev:newsletter-preview            # email preview at http://localhost:4322

bun run check                             # lint and format check
bun run typecheck
bun run test
bun run qa                                # everything above, plus the web build, brand, i18n and doctor checks
```

## Layout

| Path                      | Contents                                                        |
| ------------------------- | --------------------------------------------------------------- |
| `apps/web`                | The static site                                                 |
| `apps/api`                | The newsletter Worker                                           |
| `apps/native`             | The mobile app                                                  |
| `apps/newsletter-preview` | Previews newsletter issues in email client frames               |
| `packages/site`           | Site name, URLs, navigation and page text (`config.ts`), routes |
| `content`                 | Published posts and newsletter issues                           |
| `content-staging`         | Sample content for development and staging                      |
| `scripts`                 | Newsletter, media and CI scripts                                |

## Writing

A post is a Markdown file in `content/posts/` with `title`, `description`, `date`, `category` and `tags` in its frontmatter. `updated`, `cover`, `cover_alt`, `cover_line_art` and `draft` are optional. A post with `draft: true` is left out of production builds. Images go in `content/posts/media/`; deploys upload them to R2 and rewrite the links.

A newsletter issue is a Markdown file in `content/newsletters/`. **Pushing a new issue file to `master` emails it to every subscriber.**

## Deploys

GitHub Actions checks every pull request and every push to `master`. When the checks on `master` pass:

- Staging ([blog-staging.hmziq.rs](https://blog-staging.hmziq.rs)) deploys.
- The production site deploys if anything in `content/` changed.
- The production site and API deploy if `CHANGELOG.md` has a new newest version.

Cloudflare setup is in [docs/PRODUCTION_SETUP.md](https://github.com/hmziqrs/blog/blob/master/docs/PRODUCTION_SETUP.md) and [docs/STAGING_SETUP.md](https://github.com/hmziqrs/blog/blob/master/docs/STAGING_SETUP.md).
