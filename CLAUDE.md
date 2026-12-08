# Blog

Bun monorepo. Astro 7 blog (SSG) + Expo native app. Cloudflare Pages.

## Stack

- **Runtime:** Bun, Node 22.12+
- **Monorepo:** Turborepo
- **Web:** Astro 7, static output, `apps/web/`
- **Native:** Expo, `apps/native/`
- **CSS:** Tailwind v4 via `@tailwindcss/vite` — config lives in CSS only, no JS config file
- **Lint/Fmt:** `hmziq-brand lint` / `hmziq-brand fmt` — oxlint with the `@hmziq/brand-check/oxlint` preset (`oxlint.config.ts`) and oxfmt (`.oxfmtrc.json`)
- **TS:** Strict, base config at `packages/config/tsconfig.base.json`

## Structure

```
apps/web/          Astro 7 blog (SSG)
apps/api/          Cloudflare Worker — newsletter API (Hono)
apps/native/       Expo app
site.config.ts     Concrete site identity, nav, and optional page content
packages/config/   Shared tsconfig
packages/site/     Shared config types, routes, and helpers
```

## Brand

- The design system is the `@hmziq/brand-core` and `@hmziq/brand-astro` npm packages. `#brand/*` maps to `@hmziq/brand-astro/*` via `apps/web/package.json` `imports`, which is what all the site's kit imports use.
- Read the kit's exports before any UI change: `#brand/components`, `#brand/blocks` and `@hmziq/brand-core/recipes`. Tokens only: no daisyUI, no `base-*`, no hex, no numbered Tailwind palette.
- Nothing sits above a page's `h1`: no small label, kicker, facts line or repeat of the page's name. Counts, dates and versions go in the lede or the body under it.
- Dark is the default (`<html class="dark">`); light mode must work. Nothing moves on hover/press/focus; feedback is color only.
- Containers: one page-level `Container size="wide"` (`max-w-[82rem] px-6`) per section, aligned to the header/footer. Reading text gets `max-w-[46rem]` on the text element, never on the page wrapper. Legal/contents pages use `lg:grid-cols-[12rem_minmax(0,46rem)] lg:gap-x-16`. Never nest containers.
- Full-page embeds inside `BaseLayout` (e.g. `/api-docs`) must use `min-height` rather than fixed `height: 100vh` so `SiteFooter` never overlaps overflowing content.
- Visually verify layout, spacing, typography weights, and dark/light modes across desktop and mobile after UI changes.
- Update the brand by bumping `@hmziq/brand-core`, `@hmziq/brand-astro` and `@hmziq/brand-check`, then re-run `bun install`.
- `brand.config.ts` holds the brand scopes: the web scope (source, built `dist`, stylesheet, `profile: "hmziq"`) and a repo-wide comments/suppressions scope. Comments and suppressions are ratcheted with `since`, so only new ones fail. `bun run brand:check` runs the rules; the Claude Code `PostToolUse` hook runs them on each edited file through `hmziq-brand hook`.

## Commands

```bash
bun run dev          # all apps
bun run dev:web      # astro only
bun run dev:api      # worker only
bun run dev:native   # expo only
bun run build        # turbo build
bun run check        # hmziq-brand lint && hmziq-brand fmt
bun run brand:check  # brand rules on source and built HTML
bun run qa           # lint + fmt:check + brand check + typecheck + test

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
