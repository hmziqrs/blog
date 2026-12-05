# Blog

Bun monorepo. Astro 7 blog (SSG) + Expo native app. Cloudflare Pages.

## Stack

- **Runtime:** Bun, Node 22.12+
- **Monorepo:** Turborepo
- **Web:** Astro 7, static output, `apps/web/`
- **Native:** Expo, `apps/native/`
- **CSS:** Tailwind v4 via `@tailwindcss/vite` — config lives in CSS only, no JS config file
- **Lint/Fmt:** oxlint (`.oxlintrc.json`) + oxfmt (`.oxfmtrc.json`)
- **TS:** Strict, base config at `packages/config/tsconfig.base.json`

## Structure

```
apps/web/          Astro 7 blog (SSG)
apps/api/          Cloudflare Worker — newsletter API (Hono)
apps/native/       Expo app
site.config.ts     Concrete site identity, nav, and optional page content
packages/config/   Shared tsconfig
packages/site/     Shared config types, routes, and helpers
vendor/brand/      hmziq brand kit (git submodule, never edit here)
```

## Brand

- The design system lives in `vendor/brand` (public git submodule). `@hmziq/brand-core` and `@hmziq/brand-astro` are workspace dependencies; `#brand/*` maps to `@hmziq/brand-astro/*` via `apps/web/package.json` `imports`.
- `bun install` runs brand-core's `prepare` (tsup) and builds `dist/`; it is gitignored upstream, so never copy it in.
- Read `vendor/brand/BRAND.md` before any UI change. Tokens only: no daisyUI, no `base-*`, no hex, no numbered Tailwind palette.
- Nothing sits above a page's `h1`: no small label, kicker, facts line or repeat of the page's name. Counts, dates and versions go in the lede or the body under it.
- Dark is the default (`<html class="dark">`); light mode must work. Nothing moves on hover/press/focus; feedback is color only.
- Containers: one page-level `Container size="wide"` (`max-w-[82rem] px-6`) per section, aligned to the header/footer. Reading text gets `max-w-[46rem]` on the text element, never on the page wrapper. Legal/contents pages use `lg:grid-cols-[12rem_minmax(0,46rem)] lg:gap-x-16`. Never nest containers.
- Full-page embeds inside `BaseLayout` (e.g. `/api-docs`) must use `min-height` rather than fixed `height: 100vh` so `SiteFooter` never overlaps overflowing content.
- Visually verify layout, spacing, typography weights, and dark/light modes across desktop and mobile after UI changes.
- Update the brand with `git submodule update --remote vendor/brand`, then re-run `bun install`. CI checkouts use `submodules: recursive`.

## Commands

```bash
bun run dev          # all apps
bun run dev:web      # astro only
bun run dev:api      # worker only
bun run dev:native   # expo only
bun run build        # turbo build
bun run check        # oxlint && oxfmt --write
bun run qa           # lint + fmt + typecheck + test

# deploy
bun run deploy:staging  # migrate + api + web
bun run deploy:prod

# db
bun run db:migrate:local
bun run db:migrate:prod
bun run db:query --command "SELECT * FROM subscribers"

# newsletter
bun run newsletter:send
bun run newsletter:admin
```

## Newsletter API

The `apps/api/` Hono Worker owns `/api/newsletter/*` endpoints. Astro dev proxies these via Vite. Same-origin in production via Workers Routes.

## Astro 7 Rules

- No `Astro.glob()` — use `getCollection()` or `import.meta.glob()`
- Content Layer API only. No `type: 'content'`. Entries use `id` not `slug`
- `render()` imported from `astro:content`, not called on entry
- `<ClientRouter />` not `<ViewTransitions />`
- Zod 4 only

## Tailwind v4 Rules

- All config in CSS: `@import "tailwindcss"`, `@theme {}`
- No `tailwind.config` file. No `@astrojs/tailwind`
