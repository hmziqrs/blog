# Follow-ups

Recorded on 2026-12-11 after the brand-kit integration work on `chore/brand-integration-hardening`. Part 1 lists decisions that were deferred, part 2 the smaller open items in this repo, part 3 the findings that have to be fixed in the kit (`hmziqrs/brand`) and released.

Kit paths are relative to `node_modules/@hmziqrs/` at version 0.2.2. Line numbers were read on the date above.

## Update on 2026-12-12

The blog now uses kit 0.2.4 (consistent oxide orange across themes and explicit light-mode contrast waivers). The findings below record the earlier 0.2.2 audit.

- Page routes include a trailing slash, including dotted tags. Feed links use the same routes. Existing RSS GUIDs and Atom IDs stay stable. The signup endpoint keeps its slashless POST path.
- The header and footer use the navigation in `site.config.ts`. The web adapter in `apps/web/src/site.ts` supplies the kit's unprefixed links, labels, and form messages. Signup reflects immediate activation.
- The homepage lead is the visible h1 and gets high image priority. Post promos use the article's aside and before-newsletter slots. About and Newsletter share a signup component.
- The archive index and page card map are reused during static builds. Development reloads them on request. Tags count each post once, even when frontmatter repeats a tag.

## 1. Deferred decisions

### 1.1 Trailing-slash policy

- Internal links have no trailing slash (`/about`, `/posts/<slug>`, `/tags/rust`), while canonical links, `og:url` and the sitemap use `/about/`. A static server answers `/about` with a 301, so every click and every visit from a feed costs a redirect.
- RSS `<link>`/`<guid>` and `llms.txt` have no slash and the Atom `<id>` has one, so one post has two identifiers.
- Where: `apps/web/astro.config.ts` sets no `trailingSlash`; `packages/site/index.ts:146` (`createRoutes`) emits paths without a slash; the kit's `site.link()` (`brand-core/src/paths.ts`) has no slash option.
- Options: (a) `trailingSlash: "always"` and slash-terminated routes, which keeps the canonical URLs already indexed; (b) `trailingSlash: "never"` with `build.format: "file"`, which changes every canonical URL.
- Recommended: (a). It also needs a `trailingSlash` option on the kit's `defineSite` so nav, footer, tag and topic links follow it.

### 1.2 Signup confirmation copy

- `apps/web/src/utils/newsletter.ts:8` says "Subscribed. Check your inbox to confirm." The footer form uses the kit default, "Almost there. Check your inbox and confirm your address." (`brand-core/src/strings.ts:151`).
- The API never sends that email: `apps/api/src/modules/newsletter/routes/subscribe.ts:80` inserts the subscriber as `'active'` and returns.
- Options: reword both messages to "You're subscribed.", or build double opt-in (a pending status, a confirmation email, a confirm route).

### 1.3 Newsletter email gaps

- No `List-Unsubscribe` or `List-Unsubscribe-Post` header and no text part: `apps/api/src/lib/mailer.ts:17` and `apps/api/src/modules/newsletter/queue-consumer.ts:55-60` send only `html`. Gmail and Yahoo expect one-click unsubscribe from bulk senders.
- A standard one-click request would fail: `apps/api/src/modules/newsletter/routes/unsubscribe.ts:8` requires a JSON body with `token`, and RFC 8058 sends a form-encoded POST to the header URL.
- No preheader, and the body HTML from `marked` is unstyled although `emailStyles` exists in `brand-core/src/email.ts`.
- `apps/newsletter-preview/src/lib/newsletter.ts` copies the parser from `scripts/newsletter-utils.ts` and hard-codes the site URL and an unsubscribe URL without a token.
- Needs: an API change (accept the token in the query string of a form-encoded POST, send the headers and a text part) and one shared parser. A kit `renderEmail() -> { html, text, headers }` would make this one call.

### 1.4 Dual site configs

- `site.config.ts` + `packages/site` (shared with the Expo app, the feeds, the JSON API and the tests) and `apps/web/src/site.ts` (the kit's `defineSite`) both describe the site.
- Navigation is declared twice and differs: `site.config.ts:23` (`footerNav`) against `apps/web/src/site.ts:37` (`nav`) and its `footer.columns`.
- `packages/site` duplicates kit helpers (`withBasePath`, `toAbsoluteUrl` against `brand-core/paths`).
- Options: make `apps/web/src/site.ts` the only source for the web and derive the feeds and API from it, or generate the kit config from `site.config.ts`. Either way the Expo app needs a config it can import without Astro.

### 1.5 Home page h1

- Asked for: the lead post title as the page's h1 with no visual change. That cannot pass the brand rule: the lead card prints the category tag and the date above its title, and `above-h1` reports both (`/index.html [above-h1] (tag)` and `(post-meta)`). The build now fails on brand findings.
- Done instead: `apps/web/src/pages/index.astro` opens with a screen-reader-only `<h1>` holding `siteConfig.blog.homeTitle`; the lead title stays an h2. Layout measurements are identical before and after.
- To make the lead title the visible h1, the facts line has to move below the title. That needs a `PictureCard`/`PostList` option in the kit (`brand-astro/src/components/picture-card.astro:89` always renders the `head` slot before the title).
- `/api-docs` still has no h1 and reuses the home description (`apps/web/src/pages/api-docs.astro`).

### 1.6 Content-Security-Policy

- The policy in `apps/web/public/_headers` was verified with `wrangler pages dev` and a headless browser, not on the Cloudflare edge. Check staging once in a real browser, including after accepting the analytics banner (Google Signals can add `*.g.doubleclick.net` and `www.google.com`) and the "try it" requests on `/api-docs`.
- `_headers` is one static file, so the staging API origin (`https://hmziqblog-api-staging.hmziq.workers.dev`) is also allowed in production's `connect-src`. Removing it needs a per-environment `_headers` written at build time, or a staging API on a same-origin route.
- The root `.env` on the development machine sets `PUBLIC_API_BASE` to `https://api-staging.hmziq.workers.dev`, which answers 404; the staging worker is `hmziqblog-api-staging` (`apps/api/wrangler.toml:41`). `deploy:web:staging` now passes the right value inline, which wins over `.env`. A plain local `bun run build` still bakes in the stale host.

## 2. Open items in this repo

### 2.1 Copy and strings

- Kit strings are overridden per call site instead of once in `apps/web/src/site.ts` (`strings`): `apps/web/src/layouts/PostLayout.astro:86` ("Related Posts"), `PostLayout.astro:111` and `apps/web/src/pages/index.astro:65` ("Subscribe to the Newsletter"), `apps/web/src/layouts/BaseLayout.astro:72-73` (consent lede and labels), and `newsletterMessages` passed by hand to each form.
- Result: two forms on one page validate with different words ("Enter a valid email address." and "Enter an email address like you@example.com."), and headings mix title case and sentence case.
- `inLanguage: "en-US"` is hard-coded at `apps/web/src/pages/index.astro:31,37` and `apps/web/src/layouts/PostLayout.astro:52`. The kit's `site.locale` is `en_US`, which is not a valid `inLanguage` value, so there is nothing to read it from yet.

### 2.2 Markup the kit already covers

- Signup card built by hand twice: `apps/web/src/components/pages/AboutPage.astro:72` and `apps/web/src/pages/newsletter.astro:28`.
- `border border-border` cards (`AboutPage.astro:42,72`, `newsletter.astro:28`, `apps/web/src/pages/newsletter/unsubscribe.astro:17`) where every kit card uses `ring-1 ring-foreground/10`; `OutlineCard` fits.
- `apps/web/src/pages/tags/index.astro:51` builds tag links with `siteConfig.routes.tag` where `site.tagHref` exists.
- `apps/web/src/pages/newsletter.astro:35` uses `text-primary` for an inline link, which is 2.6:1 in light mode (see 3.4).

### 2.3 Brand rules that do not reach every app

- `brand.config.ts` runs only comments and suppressions on `apps/native` and `apps/newsletter-preview/src`. Running the color rules on them gives 44 findings (15 native, 29 newsletter-preview).
- `apps/native/global.css:10-20` defines `--color-base-*` tokens and a blue `--color-primary` (line 14), radii of `1.5rem` (line 16) and system fonts; `apps/native/app/+not-found.tsx` puts a `PageKicker` above the title. The app imports no `@hmziqrs` package.
- `qa` and CI run the built-HTML rules twice (inside the build, then in `bun run brand:check`). `hmziq-brand check --no-html` would leave the build as the only HTML gate.

### 2.4 Performance

- Covers ship as one 1600px webp with no `srcset`/`sizes`, and the home lead image has no `fetchpriority="high"` (the kit's `PostList` does not pass one through).
- `/og/*`, `/promo/*` and the icons have no `Cache-Control`; their names are not hashed, so they need a short lifetime, not `immutable`.

### 2.5 Workarounds waiting on the kit

- `apps/web/src/components/PostPromo.astro:15` positions itself with `left-[calc(100%+4rem+46rem+3rem)]` (no second rail slot in `PostArticle`).
- `apps/web/src/layouts/BaseLayout.astro:53-61` re-implements the footer `legal` slot to add the version link and "Built with".
- `apps/web/src/styles/global.css:30-48` restyles prose blockquotes and recolors info callouts through `:has(.lucide-info)`.
- `apps/web/src/utils/og-card.ts:4-28` wires Resvg, fonts and a theme by hand and finds itself with `hmziqSites.find`.
- `pictureClass` is repeated on every `PostList` (`index.astro:52,58`, `category/[category].astro:56`, `tags/[tag].astro:56`), and `site.topicHref?.(topic) ?? site.link("/categories")` at `index.astro:62` and `categories.astro:41`.
- `apps/web/og-lab/extension.ts` lists `SignedCard.astro` as a source by hand because the tracer only walks `srcDir`.

## 3. Kit findings (`hmziqrs/brand`)

### 3.1 The root export ships a build with missing CSS

- `brand-astro/package.json` exports `"."`, but `brand-astro/integration/import-graph.ts:129` only resolves specifiers starting with `@hmziqrs/brand-astro/`. A page importing from the bare package name traces 23 files (the same as an empty site); dev looks right because `integration/sources.ts:66` adds files as they load.
- Importing from `#brand/index.ts` traces all 346 files, which turns `css: "auto"` into `"all"`.
- The README says there is no `"."` export.
- Fix: read `src/index.ts` into a name-to-file map and add only the imported names, and fail the build on a non-empty `missingSources()` when `check: "error"`.

### 3.2 The site module loads in the wrong mode, without `.env`

- `brand-astro/integration/load-site.ts:30` calls `vite.runnerImport(file, { root, logLevel: "silent" })` with no `mode` and no `envDir`: during `astro build` the module sees `MODE = "development"` and no `.env` values.
- `load-site.ts:47-50` logs a load failure at info level and returns `site: null`, after which `integration.ts:36` skips `base` and the icon routes disappear.
- `integration/types.ts:5` types `site` as required, `integration/options.ts:11` makes it optional, and `load-site.ts:35` falls back to an example site.
- This is why `apps/web/src/site.ts:9` reads `import.meta.env?.X ?? process.env.X`.
- Fix: pass `mode` and `envDir`, throw in a build, make `site` required.

### 3.3 `brandTextures()` ignores its `path` option

- `brand-core/src/vite.ts:233` computes `texturesPath` and line 240 defines `__BRAND_TEXTURES_PATH__`, but the dev middleware (lines 250, 256) and `generateBundle` (line 280) use the constant `TEXTURES_PATH`. `dist/vite.js:187,193,217` is the same.
- Fix: use `texturesPath` in all three places.

### 3.4 Light-mode links fail contrast and `contrast` prints "ok"

- `hmziq-brand contrast` prints `ok  Brand links on the page  dark 7.6  light 2.6  (min 4.5)`. The pair is waived in `brand-core/src/color.ts:281-304` and the text output prints "ok" for a waived row (`brand-check/dist/bin/hmziq-brand.js:2003`).
- The pair measures `--brand-ink`, while `brand-core/prose.css:148-149` paints every post link with `var(--primary)`.
- Fix: prose links in `var(--brand-ink)`, an AA `--brand-ink` for light mode, print "waived", and add `--strict`.

### 3.5 Tables lose alignment and cannot be scrolled by keyboard

- `brand-core/src/markdown/table.ts:29` deletes `cell.properties.align`, so `---:` columns render left-aligned.
- `table.ts:39` wraps the table in an `overflow-x-auto` div with no `tabindex`, `role` or label. On a phone the tables are 574 to 785px wide in a 342px box.
- Fix: map `align` to `text-right`/`text-center`; give the wrapper `tabindex="0" role="region" aria-label` and a focus ring.

### 3.6 The import tracer

- `brand-astro/integration/import-graph.ts:17-27` (`specifiersOf`) matches imports inside comments, misses template-string imports and `import.meta.glob`, and follows `import type`, which pulls `cv-page`, `donate/chains`, `docs-reference` and `live-carousel` into the blog's sources. About half of the stylesheet's 1,148 class selectors appear in built HTML.
- `import-graph.ts:165` walks only `srcDir`.
- `integration/sources.ts:16,34-39` never prunes files added in dev.
- `sources.ts:54` compares forward-slash Vite ids with `kitSrc + sep`; on Windows that never matches (read from the code, not run).
- Fix: parse with `es-module-lexer` on comment-stripped text, skip type-only imports, expand literal globs, normalise paths with `vite.normalizePath`.

### 3.7 Builds are not reproducible

- `brand-astro/src/components/consent-banner.astro:32` builds its id from `Math.random()`, so two builds of the same commit differ on every page.
- Fix: derive the id from the site id or a counter.

### 3.8 The footer animation never stops

- `brand-core/src/motion/canvas.ts:100,113,116`: the IntersectionObserver only flips a flag and the loop schedules another `requestAnimationFrame` each frame. The footer hatch is on every page.
- Fix: cancel the frame when off screen or when `document.hidden`.

### 3.9 No skip link

- `brand-astro/src/blocks/site/site-layout.astro:70` renders `<main>` with no id and no skip link before the nav bar; a post page has more than 140 tab stops.

### 3.10 404 art is clipped

- `brand-astro/src/components/rings.astro` uses `viewBox="0 0 520 440"` with `cx: 440` and radii up to 374; `brand-astro/src/blocks/content/not-found-page.astro:47` centres it with `mx-auto`, so the hard edge lands inside the container.

### 3.11 Fonts

- No font is preloaded; Onest latin is found only after the stylesheet is parsed.
- Post pages fetch `onest-symbols` (18 KB) only for "→" (U+2192); the latin subset has U+2191 and U+2193.

### 3.12 Heading and layout rules the checker lacks

- `brand-check/dist/index.js` has no rule for "exactly one h1" (the home page shipped without one), nested containers, `h-screen`/`100vh`, or reading width on a page wrapper.
- `type Profile = "hmziq" | "core"` (`brand-check/dist/index.d.ts`) and the spacing steps are hard-coded (`dist/index.js:958`), so another brand cannot describe its scale.
- JSON output has no column and there is no `--format github`.
- `hmziq-brand hook` returns before oxlint for a file in no scope (`dist/bin/hmziq-brand.js:2463-2465`).

### 3.13 `fmt` and `lint` write into the repo root

- `brand-check/dist/bin/hmziq-brand.js:2213-2217` writes `.hmziq-brand-oxfmt-<pid>.json`, and line 2333 `.hmziq-brand-oxlint-<pid>.mjs`, into the working directory, even for `--check`. An interrupted run leaves the file behind (this repo now ignores `.hmziq-brand-*`).
- The merge also hides that an editor reading `.oxfmtrc.json` formats at oxfmt's default width of 100, not the preset's 120. This repo now repeats the preset's options in `.oxfmtrc.json`.
- Fix: write to `os.tmpdir()`, or have `init` write the merged file and `fmt` fail when the local file differs from the preset.

### 3.14 Theming stops at colors

- `brand-core/system.css` puts `--font-sans`, `--font-mono` and `--text-*` in `@theme inline`, so they compile to literals and cannot be overridden. `--radius` is defined and read by nothing.

### 3.15 Package size and shape

- `brand-core` is 22 MB installed: 9.6 MB of shader textures that also ship as `src/shaders/textures.json`, `dist/shaders/index.js` and its map (about 1.1 MB each), 3.8 MB of icon packs for other sites, and 2.12 MB of source maps (128 files).
- `dist/social.js:2` imports 17 icons from `simple-icons` (25 MB). The API worker installs all of it for one `email` import.
- No `sideEffects` field.
- `brand-astro/package.json` maps `"./*"` to `./src/*`, which makes every source file public API.
- The author's identity lives in core (`presets/hmziq`, the site roster, per-site icon packs).
- Proposed split: core (no dependencies), brand-markdown (shiki), brand-motion (three, textures), brand-hmziq (presets, icons, donate). Independent of the split: inline the 17 icons, delete `textures.json`, add `"sideEffects": ["*.css"]`, drop the maps.

### 3.16 Versions

- `brand-astro` depends on `@hmziqrs/brand-core: ^0.2.2` although `integration/import-graph.ts:15,68` hard-codes core's file layout. Publish exact versions inside the group and warn on a mismatch.
- `brand-astro` pins `@astrojs/markdown-remark: 7.3.1` as a dependency; Astro declares it an optional peer `^7.3.0`. `integration/markdown.ts:28-32` replaces Astro's default processor without logging it.
- CHANGELOG link references stop at `[0.1.0]`.

### 3.17 Pieces and strings

- 28 of 202 pieces forward no `class` (for example `components/inline-code.astro`, `components/command.astro`, KindTag, PastReleases, RichText, TerminalLine, CalmFooter).
- English outside `KitStrings`: `topic-chips.astro:13`, `docs-pager.astro:16`, `docs-nav.astro:15`, `scene.astro:37`, `shader-material.astro:103`, `personal-hero.astro:30`, `cv-page.astro:42`, `comment-thread.astro:60`.
- `components/copy-button.astro` imports the Tooltip runtime: 47 KB of a post page's 98 KB of JS.
- `components/site-footer.astro:109-115` prints an RSS sentence under the footer form whenever `feeds.rss` is set, on top of any RSS link in `socials` or the columns.
- Missing helpers the blog writes itself: a count/plural helper, `readingTime()`, a link recipe, a term index block, a newsletter card with a captcha field, feed builders (`rssFeed`, `atomFeed`, `jsonFeed`), a site-aware social card renderer, `webSite()`/`blog()` with distinct `@id` values (`brand-core/src/structured-data.ts:175-195`).

### 3.18 Dead files and documentation

- `brand-astro/integration/copy.ts` is referenced by nothing and imports `@tailwindcss/vite` at load.
- `integration/icons.ts:43` injects 8 route files that read icons with `node:fs` at prerender time.
- The brand-astro README is wrong in at least six places (no `"."` export, "plain ESM + JSDoc", "stays private", files that are not shipped, scripts that do not exist, "ships no JS") and has no quickstart.
