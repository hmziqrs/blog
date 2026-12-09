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
```

## Brand

- The design system comes from npm: `@hmziq/brand-core` and `@hmziq/brand-astro` in `apps/web`, `@hmziq/brand-check` (the `hmziq-brand` command) as a dev dependency. `#brand/*` maps to `@hmziq/brand-astro/*` via `apps/web/package.json` `imports`. Never edit files under `node_modules/@hmziq`; fix the kit in `hmziqrs/brand` and release it.
- Before UI work, read `node_modules/@hmziq/brand-astro/src/index.ts` and compose its components instead of writing markup. Tokens only: no daisyUI, no `base-*`, no hex, no numbered Tailwind palette, spacing on the kit's steps, radii by role (`rounded-control`, `rounded-card`, ...). `bun run brand:check` enforces it; exemptions live in `apps/web/package.json` `brand.check`.
- Social cards render with `@hmziq/brand-core/social-cards/*` and the fonts in `@hmziq/brand-core/fonts/*`. The icon pack and `site.webmanifest` are served by the brand integration, so `public/` holds no favicon files.
- Nothing sits above a page's `h1`: no small label, kicker, facts line or repeat of the page's name. Counts, dates and versions go in the lede or the body under it.
- Dark is the default (`<html class="dark">`); light mode must work. Nothing moves on hover/press/focus; feedback is color only.
- Containers: one page-level `Container size="wide"` (`max-w-[82rem] px-6`) per section, aligned to the header/footer. Reading text gets `max-w-[46rem]` on the text element, never on the page wrapper. Legal/contents pages use `lg:grid-cols-[12rem_minmax(0,46rem)] lg:gap-x-16`. Never nest containers.
- Full-page embeds inside `BaseLayout` (e.g. `/api-docs`) must use `min-height` rather than fixed `height: 100vh` so `SiteFooter` never overlaps overflowing content.
- Visually verify layout, spacing, typography weights, and dark/light modes across desktop and mobile after UI changes.
- Update the brand with `bun update @hmziq/brand-core @hmziq/brand-astro @hmziq/brand-check`, then run `bun run qa` and build `apps/web`.

## Commands

```bash
bun run dev          # all apps
bun run dev:web      # astro only
bun run dev:api      # worker only
bun run dev:native   # expo only
bun run build        # turbo build
bun run check        # oxlint && oxfmt --write
bun run qa           # lint + fmt + brand check + typecheck + test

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
