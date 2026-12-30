# AGENTS.md

Bun workspace: `apps/web` (Astro 7, static), `apps/api` (Hono Worker for `/api/newsletter/*`), `apps/native` (Expo), `apps/newsletter-preview` (Vite and React), `packages/site` (site config and routes, imported as `@blog/site` and `@blog/site/config`). Shared TypeScript config is `tsconfig.base.json`. `apps/web/og-lab` is a dev-only OG card lab outside `src/`.

## Danger

- Never add a file under `content/newsletters/` unless every subscriber should get it: CI emails each new file pushed to `master` after the production site deploys. `bun run newsletter:send` also sends real email.
- A push to `master` deploys the production site if `content/` changed since the last CI run on `master` that passed. A new newest version heading in `CHANGELOG.md` deploys the production site and API. Put notes under `[Unreleased]`.
- Every root `db:*` script except `db:migrate:local` and every `deploy:*` script reaches live Cloudflare resources. The `ci:*` scripts start deploys.

## Commands

- Bun only (`bun`, `bunx`). Never npm, npx, yarn, pnpm or node.
- `bun run lint` after edits. `bun run qa` before you finish: lint, format check, typecheck, web build, brand check, i18n check, doctor and tests. Never pass `--fix` or `--write` to a check.
- TypeScript 7.1 is `npm:tsrs` through `bun check`. Do not install Microsoft's `typescript` or `@astrojs/check`.
- Lint and format settings are in `bunfig.toml`, which also holds back package versions less than a day old (`@hmziqrs/brand-*` excepted).
- Local API: `bun run db:migrate:local`, then `bun run dev:api` (port 8788, proxied by the web dev server). Signup returns 503 locally: `apps/api/cloudflare.config.ts` declares no secret bindings, so `.dev.vars` is not bound, and the API accepts Cloudflare's Turnstile test keys only when `ENVIRONMENT` is `staging`.

## Code

- Load the `code-comments` skill before writing, editing, or reviewing code.
- No `../` imports in apps. Use `#src/*`, `#root/*` (the web app folder), `@root/*` (the repo root, web only), `#brand/*`, `@blog/site`, `@hmziqrs/*`, and `@/*` in `apps/native`.
- Astro: `getCollection()` or `import.meta.glob()`, never `Astro.glob()`. Content Layer only (entries have `id`, not `slug`; `render()` comes from `astro:content`). `<ClientRouter />`, not `<ViewTransitions />`. Zod 4.
- Tailwind v4: all config is CSS (`@import "tailwindcss"`, `@theme {}`). No `tailwind.config` file and no `@astrojs/tailwind`.

## Brand

- Before building UI run `bunx hmziq-brand find "<need>" --compact`; compose the primitive and driver it names. Run `bunx hmziq-brand families --compact` before adding any component.
- Never add a component that only presets another component's prop: use the family recipe `bunx hmziq-brand show <Name> --section recipes` lists instead.
- Every new shared component needs a family or a job and a docs entry; run `bunx hmziq-brand find` first so it does not copy a kit piece.
- Framework: astro (auto-detected by hmziq-brand find/show).
- Load the `brand-ui` skill before UI work. Import kit pieces from `#brand/components/*` and `#brand/blocks/*`, and classes from `@hmziqrs/brand-core/recipes`. Never edit `node_modules/@hmziqrs`; fix the kit in `hmziqrs/brand` and release it.
- Tokens only in `apps/web` (the native app has its own palette in `apps/native/global.css`): no daisyUI, no `base-*`, no hex, no numbered Tailwind palette. Spacing on the kit's steps, radii by role (`rounded-control`, `rounded-card`).
- Upgrade the kit by setting the four `@hmziqrs/brand-*` catalog entries in the root `package.json` to one exact version, then `bun install` and `bun run qa`.
- `brand.config.ts` has three scopes: `web` (source, built `dist`, stylesheet), `repo` (comments and suppressions) and `i18n`. There is no `since` ratchet.
- Social cards render with `@hmziqrs/brand-core/social/*`, its fonts, and the tokens in `palette.css` and `system.css`. The brand integration serves the icons in `apps/web/icons/` and `site.webmanifest`, so `public/` has no favicons.
- Brand copy overrides are in `apps/web/messages/brand/en.json`. Paraglide compiles them to the gitignored `apps/web/src/paraglide/`; check with `bun run i18n:check`.

## Visual rules

- Nothing sits above a page's `h1`: no label, kicker, facts line or repeat of the page name. Counts, dates and versions go below it.
- Utility pages (Contact, Categories, Tags, Changelog, Newsletter, Unsubscribe, Privacy, Terms) show no lede; the description stays in `<head>`. Only posts, newsletter issues and error pages show one.
- Dark is the default and light mode must work. Nothing moves on hover, press or focus; feedback is color only.
- One `Container size="wide"` per section, aligned with the header and footer, never nested. Reading width (`max-w-[46rem]`) goes on the text element, not the page wrapper.
- Full-page embeds in `BaseLayout` (such as `/api-docs`) use `min-height`, never a fixed `100vh`, so the footer does not overlap them.
- After UI changes, look at the page on desktop and mobile in both themes.
