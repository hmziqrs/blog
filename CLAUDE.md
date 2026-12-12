# Blog

Bun monorepo. Astro 7 blog (SSG) + Expo native app. Cloudflare Workers.

## Stack

- **Runtime:** Bun, Node 22.23.4+ (`.nvmrc`): Astro 7's engine floor, which also covers the type stripping (22.18+) that `brand.config.ts` and `oxlint.config.ts` need
- **Monorepo:** Turborepo
- **Web:** Astro 7, static output, `apps/web/`
- **Native:** Expo, `apps/native/`
- **CSS:** Tailwind v4 via `@tailwindcss/vite` — config lives in CSS only, no JS config file
- **Lint/Fmt:** `hmziq-brand lint` / `hmziq-brand fmt` — oxlint with the `@hmziqrs/brand-check/oxlint` and `oxlint/type-aware` presets (`oxlint.config.ts`), and oxfmt with `.oxfmtrc.json`: the kit's `@hmziqrs/brand-check/oxfmt.json` (print width 120) plus the blog's ignore patterns. A local `.oxfmtrc.json` is merged on top of the shared config: its keys win, and its `ignorePatterns` are added to the shared ones
- **TS:** Strict. `packages/config/tsconfig.base.json` (root, `scripts`, `apps/api`, `apps/newsletter-preview`), `apps/web` and `apps/native` extend `@hmziqrs/brand-check/tsconfig.strict.json` after their own base

## Structure

```
apps/web/          Astro 7 blog (SSG)
apps/web/og-lab/   Dev-only OG card lab (/og-lab, /og-cards, /og-maker), wired by the ogLab() brand extension; outside src/ so astro build never sees it
apps/api/          Cloudflare Worker — newsletter API (Hono)
apps/native/       Expo app
site.config.ts     Concrete site identity, nav, and optional page content
packages/config/   Shared tsconfig
packages/site/     Shared config types, routes, and helpers
```

## Brand

- The design system comes from npm: `@hmziqrs/brand-core` and `@hmziqrs/brand-astro` in `apps/web`, `@hmziqrs/brand-check` (the `hmziq-brand` command) as a dev dependency. `#brand/*` maps to `@hmziqrs/brand-astro/*` via `apps/web/package.json` `imports`. Never edit files under `node_modules/@hmziqrs`; fix the kit in `hmziqrs/brand` and release it.
- Before UI work, read `node_modules/@hmziqrs/brand-astro/src/index.ts` (`#brand/index.ts`; pieces import as `#brand/components/*` and `#brand/blocks/*`) and `@hmziqrs/brand-core/recipes`, and compose the kit's components instead of writing markup. Tokens only: no daisyUI, no `base-*`, no hex, no numbered Tailwind palette, spacing on the kit's steps, radii by role (`rounded-control`, `rounded-card`, ...).
- `brand.config.ts` holds the brand scopes: the web scope (source, built `dist`, stylesheet, `profile: "hmziq"`, exemptions) and a repo-wide comments/suppressions scope. Comments and suppressions are ratcheted with `since`, so only new ones fail; a comment that must stay starts with `why:`. `bun run brand:check` runs the rules on source and the built pages; the Claude Code `PostToolUse` hook runs them on each edited file through `hmziq-brand hook`.
- Social cards render with `@hmziqrs/brand-core/social/*`, the fonts in `@hmziqrs/brand-core/assets/fonts/*`, and the tokens from `palette.css` + `system.css`. The icon pack and `site.webmanifest` are served by the brand integration, so `public/` holds no favicon files.
- Nothing sits above a page's `h1`: no small label, kicker, facts line or repeat of the page's name. Counts, dates and versions go in the lede or the body under it.
- Do not render visible `lede` / subtitle descriptions on standard or utility pages (`About`, `Contact`, `Categories`, `Tags`, `Changelog`, `Newsletter`, `Unsubscribe`, `Privacy`, `Terms`); keep page descriptions in `<head>` meta only. Only editorial articles (posts, newsletter issues) render a visible lede.
- Dark is the default (`<html class="dark">`); light mode must work. Nothing moves on hover/press/focus; feedback is color only.
- Containers: one page-level `Container size="wide"` (`max-w-[82rem] px-6`) per section, aligned to the header/footer. Reading text gets `max-w-[46rem]` on the text element, never on the page wrapper. Legal/contents pages use `lg:grid-cols-[12rem_minmax(0,46rem)] lg:gap-x-16`. Never nest containers.
- Full-page embeds inside `BaseLayout` (e.g. `/api-docs`) must use `min-height` rather than fixed `height: 100vh` so `SiteFooter` never overlaps overflowing content.
- Visually verify layout, spacing, typography weights, and dark/light modes across desktop and mobile after UI changes.
- Update the brand by changing the three `@hmziqrs/*` entries in the root `package.json` catalog together, run `bun install`, then run `bun run qa` and build `apps/web`.

## Commands

```bash
bun run dev          # all apps
bun run dev:web      # astro only
bun run dev:api      # worker only
bun run dev:native   # expo only
bun run build        # turbo build
bun run check        # hmziq-brand lint && hmziq-brand fmt
bun run brand:check  # brand rules on source and built HTML
bun run qa           # lint + fmt:check + web build + brand check + typecheck + test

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
