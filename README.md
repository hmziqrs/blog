<p align="center">
  <a href="https://blog.hmziq.rs">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/hmziqrs/blog/master/apps/web/icons/favicon.svg" />
      <source media="(prefers-color-scheme: light)" srcset="https://raw.githubusercontent.com/hmziqrs/blog/master/apps/web/icons/favicon-light.svg" />
      <img src="https://raw.githubusercontent.com/hmziqrs/blog/master/apps/web/icons/favicon.svg" alt="Hmziq blog" height="64" />
    </picture>
  </a>
</p>

<h1 align="center">Hmziq blog</h1>

<p align="center">
  <a href="https://github.com/hmziqrs/blog/actions/workflows/ci.yml"><img src="https://img.shields.io/github/actions/workflow/status/hmziqrs/blog/ci.yml?branch=master&label=ci" alt="CI status" /></a>
  <a href="https://blog.hmziq.rs"><img src="https://img.shields.io/badge/website-blog.hmziq.rs-f38230" alt="Website: blog.hmziq.rs" /></a>
</p>

The source of [blog.hmziq.rs](https://blog.hmziq.rs), where I write about software and tools. It holds the posts, the static site, the newsletter API and a mobile app. It is built for this one site: the name, domain and Cloudflare resource IDs are fixed in the code.

<p align="center">
  <a href="https://blog.hmziq.rs">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/hmziqrs/blog/master/.github/assets/home-dark.webp" />
      <source media="(prefers-color-scheme: light)" srcset="https://raw.githubusercontent.com/hmziqrs/blog/master/.github/assets/home-light.webp" />
      <img src="https://raw.githubusercontent.com/hmziqrs/blog/master/.github/assets/home-dark.webp" alt="The blog's home page, with the newest post and its cover at the top" width="100%" />
    </picture>
  </a>
</p>

- Web: Astro 7 and Tailwind CSS v4 with the [hmziq brand kit](https://brand.hmziq.rs)
- API: Hono on Cloudflare Workers with D1, KV, Queues and Email Sending
- Mobile: React Native with Expo

## Quick start

Install [Bun](https://bun.sh) 1.5, then:

```sh
git clone https://github.com/hmziqrs/blog
cd blog
bun install
bun run dev
```

The site runs at <http://localhost:4321> and shows the sample content in `content-staging/`.

## License

This repository has no license. Ask before you reuse the code or the posts.

<details>
<summary><b>Working on this repo</b></summary>

### Commands

```sh
bun run dev:web:prod                      # web app with the posts in content/
bun run dev:api                           # newsletter API on port 8788
bun run dev:native                        # Expo dev server
bun run dev:newsletter-preview            # email preview at http://localhost:4322

bun run check                             # lint and format check
bun run typecheck
bun run test
bun run qa                                # everything above, plus the web build, brand, i18n and doctor checks
```

Before the first `bun run dev:api`, copy `apps/api/.dev.vars.example` to `apps/api/.dev.vars` and run `bun run db:migrate:local`. Leave `PUBLIC_API_BASE` in `.env` empty so the web dev server calls the local API.

### Layout

| Path                      | Contents                                                                      |
| ------------------------- | ----------------------------------------------------------------------------- |
| `apps/web`                | The static site                                                               |
| `apps/api`                | The newsletter Worker                                                         |
| `apps/native`             | The mobile app                                                                |
| `apps/newsletter-preview` | Previews newsletter issues in email client frames                             |
| `packages/site`           | Site name, URLs, navigation, page text and the newsletter parser and template |
| `content`                 | Published posts and newsletter issues                                         |
| `content-staging`         | Sample content for development and staging                                    |
| `scripts`                 | Newsletter, media and CI scripts                                              |

### Writing

A post is a Markdown file in `content/posts/` with `title`, `description`, `date`, `category` and `tags` in its frontmatter. `updated`, `cover`, `cover_alt`, `cover_line_art` and `draft` are optional. A post with `draft: true` is left out of production builds. Images go in `content/posts/media/`. Covers are built into the site as WebP, and deploys upload the images used in the text to R2 and rewrite their links.

A newsletter issue is a Markdown file in `content/newsletters/`. **Pushing a new issue file to `master` emails it to every subscriber** once the site with that issue is live.

### Deploys

GitHub Actions checks every pull request and every push to `master`. When the checks on `master` pass:

- Staging ([blog-staging.hmziq.rs](https://blog-staging.hmziq.rs)) deploys.
- The production site deploys if anything in `content/` changed since the last run that passed.
- The production site and API deploy if `CHANGELOG.md` has a new newest version.

Cloudflare setup is in [docs/PRODUCTION_SETUP.md](https://github.com/hmziqrs/blog/blob/master/docs/PRODUCTION_SETUP.md) and [docs/STAGING_SETUP.md](https://github.com/hmziqrs/blog/blob/master/docs/STAGING_SETUP.md).

</details>
