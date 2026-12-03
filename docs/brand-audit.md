# Brand integration audit

Date: 2026-12-03. Blog at `master` with uncommitted brand work; kit at `vendor/brand` ea33acd.

Scope: every file in `apps/web/src`, `apps/web/public`, `scripts/sync-brand-assets.ts`, the root and web configs, plus the kit's `brand-astro`, `brand-core`, `assets/`, `boilerplates/`, `scripts/` and all of its docs (BRAND.md, AGENTS.md, docs/*.md, package READMEs).

What was run: `astro check` (0 errors), `astro build` (passes, 20 pages), `oxlint`, `oxfmt --check`, `bun test` (39 pass), and the kit's own `check-colors` and `check-motion` pointed at the blog (both pass). Output size and CSS usage were measured from `dist/`.

Note: `apps/web/src/utils/og-card.ts` was rewritten at 07:42 while this audit ran. Findings describe the file as it is now.

Kit paths below are relative to `vendor/brand/`. `B:n` means BRAND.md line n.

---

## 1. The worst problems

| # | Problem | Where | Fix belongs in |
|---|---|---|---|
| 1 | **9.3 MB of unused images ship with every build.** All 88 shader textures land in `dist/_astro`, and no page loads a single one. | `packages/brand-core/shader-posters.js` imports all 88 files with `?url`; `Wordmark` and `Mark` import it (`packages/brand-astro/src/components/wordmark.astro:5`, `mark.astro:6`). Any site with a logo pays for it. | Kit |
| 2 | **The kit breaks its own "nothing above the h1" rule** (B:735). Ea33acd says no page block puts a line above its h1 any more, but some still do. | `post-header.astro:57-64` (back link, topic, date, reading time above the post title; every post on the blog shows this), `legal-page.astro:58`, `not-found-page.astro:30`, `cv-page.astro:41`, `brand-hero.astro` (eyebrow slot) | Kit |
| 3 | **The kit breaks its own label rules** (B:734 no spaced uppercase labels, B:737 mono never for labels). The shared label style `font-mono text-[11px] tracking-[0.14em] uppercase` is in about 20 kit files. | `components/footer-ui.ts:2` (footer column titles, every blog page), `post-contents.astro:61` ("On this page", every post), `byline.astro`, `section-head.astro:44`, and 16 more. The blog copied it at `apps/web/src/layouts/PostLayout.astro:242` ("Written by"). | Kit first, then blog |
| 4 | **Rings on the social cards.** The rewritten `og-card.ts` draws hero rings on the site card and every post card. | `apps/web/src/utils/og-card.ts:59-94`, against docs/assets.md:20, :78, :88, :151 and B:848 ("not cover images"). The kit's own templates are ring-free on purpose. | Blog (or change the rule) |
| 5 | **Every cover inverts in light mode, photos included.** B:1061 says only line art inverts, flagged in frontmatter. | `apps/web/src/components/ThemedImage.astro:25` always adds `theme-invert-light`; no line-art field in `content.config.ts` | Blog, plus a kit `ThemedImage` |
| 6 | **Your email address is printed on the contact page.** B:1040 says the address never appears in the page text. | `apps/web/src/pages/[page].astro:177` renders `method.value` | Blog |
| 7 | **76% of the CSS is unused.** The 236 KB stylesheet (38 KB gzipped) has 2,410 class selectors; 568 appear in the output. | The blog has to `@source` the entire kit folder, app blocks included (`apps/web/src/styles/global.css:17`) | Kit (packaging) |
| 8 | **A submodule bump can leave a stale core build.** `brand:ensure` only checks that `dist/` exists, so updated kit source runs against an old build. CI `qa` doesn't run it. | root `package.json:68`, `.github/workflows/ci.yml:36-39` | Blog |
| 9 | **Kit changes have no versions.** Every package is `0.0.0`, there is no CHANGELOG, and three changesets sit unreleased. Ea33acd was "Breaking for sites that passed one"; the only notice was the commit message. | `.changeset/`, all `package.json` | Kit |

---

## 2. Why the integration takes so much glue

The kit documents exactly one way for an Astro site to adopt it: core from npm, plus the Astro kit copied in from a shadcn registry into `src/components/brand`. Neither exists yet: core is unpublished at `0.0.0`, and the registry URLs aren't live (B:33-38, docs/kits.md:517-530). The only working path, `new-project --local`, is for new sites. So the blog invented its own setup (a submodule plus aliases into the kit's source), and no doc covers it.

### 2.1 Packaging gaps in the kit

| Gap | Evidence | What it costs the blog |
|---|---|---|
| `brand-astro` has no `exports`, `imports` or `main` | `packages/brand-astro/package.json`; compare brand-svelte, which has both (`brand-svelte/package.json:29-35, 91-94`). Breaks the kit's own docs/structure.md:76. `src/index.ts:2-3` says you can import the package, but you can't. | Deep imports like `$brand/blocks/site/container.astro` everywhere |
| 513 internal `$brand/...` imports inside the kit | `packages/brand-astro/src/**` | Every consumer must define `$brand` in both Vite and tsconfig (`apps/web/astro.config.ts:69`, `apps/web/tsconfig.json:9`) |
| No public social card API | `assets/social/source/og.ts:28` `siteCard` and `post-cover.ts:15` `cover` aren't exported; only `render(ctx)`, which draws every roster site or the hardcoded sample post. `Ctx` is only built inside `scripts/render-assets.ts:96-108`. The source files reach into core by relative path (`parts.ts:8`), against docs/structure.md:79. | `$brand-assets` alias, a 166-line `og-card.ts`, the blog adding its own `@resvg/resvg-js` |
| Fonts folder not shipped | `assets/fonts/` is in no package's `files` or `exports` | the `BRAND_FONTS_DIR` define in `astro.config.ts:62-64` |
| No light favicon | B:809 says a black tile on light pages; the pack (`assets/logos/exports/blog/`) ships the dark tile only | `scripts/sync-brand-assets.ts:41-53` builds one by swapping hex fills |
| Manifest name can't be set | `site.webmanifest` takes the roster name "Blog" (`packages/brand-core/src/family.ts:11`); `--name` only applies to names outside the roster | `sync-brand-assets.ts:32-39` rewrites it |
| No theme init or toggle | Only in the boilerplate (`boilerplates/astro-app/src/components/`), with no registry item, and that copy loses the theme across ClientRouter swaps and doesn't swap the favicon or theme-color. `site-layout.astro:36` refers to "the app's toggle". | `ThemeInit.astro` + `ThemeToggle.astro`, 118 lines |
| Theme-color follows the OS, not the toggle | `site-head.astro:54-55` uses `prefers-color-scheme` media queries | Blog had to write its own |
| Kit dependencies listed again by hand | `@lucide/astro`, `@starwind-ui/astro`, `cn`, `shiki`, `simple-icons`, `tailwind-variants`, `@tailwindcss/forms` copied into `apps/web/package.json:34-48`. `@fontsource/doto` resolves only because brand-astro is a workspace member. brand-astro's devDeps (e.g. `@axe-core/playwright`) land in the blog's lockfile too. | Versions drift on every kit bump |
| Version skew | brand-astro dev `astro ^7.3.5` vs blog `^7.4.13`; `@astrojs/check` 0.9.10 vs 0.9.12; boilerplate pins `@astrojs/markdown-remark 7.3.1` vs blog `^7.3.1`; 72 registry items require unpublished `@hmziq/brand-core@0.0.0` | Silent mismatches |
| Rule checkers can't run on a site | `scripts/check-colors.ts`, `check-motion.ts` hardcode the kit's own folders and example paths | Nothing stops drift on the blog side (I ran patched copies: the blog passes both) |

### 2.2 Blog wiring that differs from the docs

- `global.css:12` imports kit.css by `../../../../vendor/...`; the documented `@import "$brand/styles/kit.css"` would work through the existing alias.
- `global.css:19-24` re-declares `--font-sans` and `--font-mono` with the same values core already sets (core `theme.css:266-268`). B:89 says don't redefine tokens per site. Delete it.
- Only `ssr.noExternal` is set; the boilerplate also sets `environments.prerender.resolve.noExternal` (`boilerplates/astro-app/astro.config.ts:23-24`). Untested for static builds.
- Root `package.json:16` adds `tsup`, which core already pins as its own devDep.

---

## 3. Kit components the blog had to rebuild

Per the duplication map, roughly 1,900 of the blog's ~2,900 lines of `.astro`/CSS/utils exist because a kit piece couldn't be used as is. Those line counts are the reader's estimates; the reasons below were checked against the kit source.

| Blog file (lines) | Kit piece | Why it couldn't be used | Kit change |
|---|---|---|---|
| `layouts/BaseLayout.astro` head (~60) | `SiteHead` | no basePath (icon paths hardcoded at `site-head.astro:50-53`), no light favicon, `og:type` always website, one image for OG and X, no image size/type/alt, no robots, no `article:*` times, no twitter handle, no feeds, no JSON-LD, no extra-tags slot | add those as props; `favicon: {dark, light}`, `xImage`, `type`, `published`, `modified`, `noindex`, `feeds`, `structuredData`, `base` |
| `components/SiteHeader.astro` (117) | `NavBar` | bar is `h-16` (the blog's cover math depends on `h-14`), CTA always shows on desktop, `extra` slot comes before the end links, caller has to compute `current` itself, no theme toggle exists to put in it | `size`, `ctaOn: "both" \| "phone"`, `currentPath` + `match[]`, slot order, ship ThemeToggle |
| `components/SiteFooter.astro` (135) | `CalmFooter` | its form can't submit (`calm-footer.astro:54` `onsubmit="return false"`, no action or name), no signature, `legal` is a plain string | `newsletter: {action, method, name} \| false`, `signature`, a `legal` slot |
| `ThemeInit` + `ThemeToggle` (118) | none | see 2.1 | ship both |
| `components/PostCard.astro` (108) | `PictureCard` + `PostMeta` | PictureCard takes line art only, no image; picture always first; no row size | `image`, `picture: "start" \| "end"`, `size: "row"` |
| `components/PageHeader.astro` (38) | `PageIntro` | slots only, `max-w-xl` wrapper, different lede type | `title`, `lede`, `note` props, width option |
| `components/NewsletterForm.astro` (170) | none (only fake forms) | | `NewsletterForm` + `NewsletterBand` |
| `components/ConsentBanner.astro` (81) | none | | `ConsentBanner` |
| `components/ThemedImage.astro` (26) + `global.css:43-56` | inline only in `post-header.astro:110` | | `ThemedImage` with `invert`, plus utilities in kit.css |
| `components/ContactPlatformIcon.astro` (34) | four separate label-to-logo maps in kit + blog | | one exported `socialIcon(label)` |
| `layouts/PostLayout.astro` (485) | `PostArticle`, `PostHeader`, `Byline` | PostArticle only renders structured `sections`, no slot for `<Content/>`; PostHeader wide ignores `cover` and forces column 2 (blog overrides with global CSS at 403-412); Byline requires a 2-letter mark, no avatar, only knows X and GitHub | PostArticle default slot + `toc`; PostHeader `align`, `cover` in wide, sticky-cover mode; Byline `avatar`, `href` |
| `pages/index.astro` (182) | `Hero`, `TopicCards`, `AccentTitle`, `SectionHead` | Hero container width fixed; TopicCards are filter buttons, not links | Hero `size`; TopicCards `href(topic)`. AccentTitle and SectionHead are usable today |
| `pages/[page].astro` legal (~150) | `LegalPage` | tabs for several docs, own Container, kicker above h1, GitHub-specific closing rail, dies after ClientRouter navigation | single-document `LegalDocument`. `PostContents variant="rail"` can replace the hand-rolled rail and 45-line scroll-spy today |
| `pages/[page].astro` contact | `ContactChannels` | list variant hides the handle and doesn't open external links in a new tab | parity with the cards variant |
| `pages/changelog.astro` (107) | `ReleaseTimelinePage` | own Container + h1, "Latest v..." line, Deprecated/Security kinds grey | `bare`, `latestLine={false}`, full Keep-a-Changelog kinds |
| `category/[category]`, `tags/[tag]` (~60) | `PostList` | cards variant forces a featured card with no image; crashes on empty list | `variant="pictures"`, fix crash, standalone `BackLink` |
| `newsletter/unsubscribe.astro` (122) | `EmptyState` | title is a `<p>` | `as: "h1" \| "h2" \| "p"` |
| `404.astro`, `500.astro` | `NotFoundPage` | kicker above h1, `docs`/`hint`/`next` all required | make them optional, `art` choice |
| `utils/brand.ts` (40) | none | `toneFor`, `artFor`, long-month dates missing from core | `toneFor(name)` in tones, `artFor(seed)` in line-art, `formatDate` in format |
| `styles/global.css` `.prose` (~110) | `Prose` | kit Prose has no styles for the output of core's own markdown plugins (bullets, ol, tables, callouts, code, h3/h4, blockquote) | ship `prose.css` matched to core's plugins |
| `utils/og-card.ts` (166) | social templates | not exported (2.1) | `renderSiteCard()` / `renderPostCover()` from a package entry |

Kit pieces usable today with no change: `PostMeta`, `AccentTitle`, `SectionHead`, `PostContents` for the legal rail, `PostList variant="list"` on the newsletter page.

---

## 4. Kit bugs (verified in source)

1. `post-list.astro:66`: `cards` variant renders `posts[0]` unconditionally; an empty list crashes the build in `post-card.astro`.
2. `site-layout.astro:71, 80, 117`: brand, nav and footer links are all `href="#"`; `nav` and footer links are `string[]`, so there's nowhere to pass a URL. Wrapper is `min-h-screen` but not flex, so the footer floats on short pages. Even the kit's boilerplate skips this block.
3. `site-layout.astro:55`, `site-footer.astro:56`: filter the family by `name` only; `footer-family.astro:19` checks id and name. Passing an id lists the site in its own "More from hmziq".
4. `post-header.astro`: `cover` is ignored in `layout="wide"`, `back`/`tags`/`art` ignored in narrow. Narrow cover hardcodes `width={1200} height={675}` (line 110).
5. `site-footer.astro:73`, `calm-footer.astro:54`: newsletter forms with `onsubmit="return false"`, no action, no input name.
6. `© 2026 hmziq` hardcoded in `site-layout.astro:56`, `site-footer.astro:50`, `calm-footer.astro:40` and six section footers.
7. `share-icons.ts:40`: `&via=hmziqrs` hardcoded; `share-bar.astro:51`: "Or share on" hardcoded.
8. `legal-page.astro`, `faq-page`, `docs-reference`: scripts run once, never on `astro:page-load`, so they stop working after a ClientRouter navigation.
9. `nav-bar-actions.astro:17-19`: `site`, `maker`, `href` declared, never used. Current-page color differs between desktop (`text-foreground`) and phone menu (`text-primary`).
10. `empty-note.astro` has no Props and drops `class` (blog's `index.astro:106` passes one). `outline-card.astro:25` drops `...rest` when `href` is set.
11. `blocks/content/types.ts:86-95`: dead `LegalDoc` type that clashes with core's exported `LegalDoc`.
12. `kindTone` (`types.ts:81`) and core `KIND_ORDER` miss Deprecated and Security.
13. `big-numbers.astro:14`: 2 items get 3 columns.
14. `post-article.astro:79` caps reading at `40rem`, `legal-page.astro:63` uses 13rem at lg and 12rem at xl; the project rule is 46rem and 12rem.
15. Boilerplate `lib/app/theme.ts:16` stores "system" by removing the key, which theme-init then reads as dark.

### Prop naming is inconsistent across similar blocks

- Intro text: `lede` (PageIntro, SectionHead, MagazineIndex), `summary` (PostHeader), `dek` (PictureCard), `tagline` (footers), `description` (SiteHead, EmptyState).
- `tone`: a function in PostMeta, PostCard, TopicChips; a value in Tag, KindTag.
- `signature`: `{name, size}` in SiteLayout, `string | false` in SiteFooter.
- `legal`: a slot in SiteLayout, a string in the footers.
- `layout`: "landing"/"page", "narrow"/"wide" or "stack"/"split" depending on the block.
- `site`: a display name in NavBar and footers, a family id in SiteHead.

---

## 5. Blog violations of BRAND.md

### Clear

1. `layouts/PostLayout.astro:146-159`: meta above the post h1 (B:735). Comes from kit `PostHeader`; see 1.2.
2. `components/ThemedImage.astro:25`: every cover inverts (B:1061).
3. `pages/[page].astro:177`: email address shown in the page text (B:1040).
4. `pages/[page].astro:230`: legal section numbers in `font-mono` (B:737). Kit `LegalSection` uses `font-medium tabular-nums`.
5. `layouts/PostLayout.astro:242`: "Written by" mono uppercase label (B:734).
6. `components/ConsentBanner.astro:16-23`: hand-pasted SVG with its own stroke width instead of Lucide `Cookie` (B:744, B:748).
7. `components/ConsentBanner.astro:15`: icon tile is `size-8`/`size-4`; the recipe is `size-9`/`size-4.5` (B:1131). Use `IconTile`.
8. `components/SiteHeader.astro:36-37`: header has a bottom line and is `h-14`; B:959 says no line, `h-19`. `--nav-h` in `PostLayout.astro:382` depends on it.
9. `components/SiteHeader.astro:40`: maker line `text-[0.72em]`, should be `0.78em` (B:801).
10. `components/SiteHeader.astro:74`: nested `Container` in the phone menu (CLAUDE.md).
11. `pages/newsletter/unsubscribe.astro:15`: `Container size="narrow"` as the page wrapper (CLAUDE.md).
12. `pages/newsletter/unsubscribe.astro:18, 33`: h1s at `text-section`; page h1 is `text-title` (B:712).
13. `components/PageHeader.astro:25` via `newsletter/[slug].astro`: issue title at `text-title`, should be `text-headline` (B:713).
14. Title case where the rule is sentence case (B:1115): "Related Posts" (`PostLayout.astro:322`), "Subscribe to the Newsletter" (`PostLayout.astro:349`, `index.astro:162`), "Successfully Unsubscribed" (`unsubscribe.astro:34`). Casing only; wording stays yours.
15. No focus ring (B:1117): `SiteHeader.astro:60, 90`, `ConsentBanner.astro:30-41`, `unsubscribe.astro:40-77`, `index.astro:99`.
16. Wrong focus ring: `ring-ring/30` at `SiteFooter.astro:82`, `NewsletterForm.astro:36`; `/60` at `PostCard.astro:73`; missing `outline-none` at `SiteFooter.astro:84`, `PostLayout.astro:355, 361`, `index.astro:166, 172`.
17. `utils/og-card.ts:59-94`: rings on social cards (docs/assets.md:20, :88; B:848).

### Likely

- `PostCard.astro:73`: `bg-muted` fill behind pictures; kit frames use `bg-background` (B:1109).
- `PostCard.astro:56-57`: card title `text-[1.35rem]` with tracking; card titles are `text-lg` (B:723).
- h2s at `text-2xl ... tracking-[-0.02em]` in `[page].astro:100, 120, 136`, `newsletter.astro:31, 48`; h2 is `text-section`, no tracking (B:722, B:707).
- `PostLayout.astro:182, 191`: gradient scrims and blur on the cover (B:701, B:1218).
- `PostLayout.astro:203, 222`: grid `12rem_minmax(0,1fr)` and reading column `max-w-[40rem]`; the rule is `12rem_minmax(0,46rem)` with 46rem on the text.
- `SiteHeader.astro:43-63`: no primary `sm` button on desktop; nav links aren't ghost `sm` buttons (B:959); GitHub is icon-only, B:980 wants an outline button with a label.
- `ThemeToggle.astro:29-30`: lone header icon is `size-4`; should be `size-5` (B:755).
- `PostLayout.astro:273`: social logos `size-4`; logos are `size-3.5` (B:746).
- `PostLayout.astro:236-240`: author avatar is an illustration, not the author's Mark (B:807). `public/author-light.svg` is also referenced without basePath.
- `utils/brand.ts:10`: category tones include red, yellow and green, which carry status meaning (B:610).
- `ConsentBanner.astro:9`: entry animation ignores reduced motion (B:1156).
- `unsubscribe.astro:96, 114`: error text doesn't say how to fix it (B:1172).
- Hand-built buttons and inputs instead of Starwind `Button`/`Input` in `SiteHeader.astro:88-93` (also `h-11`, off the height scale), `SiteFooter.astro:75-89`, `NewsletterForm.astro:28-48`, `PostLayout.astro:355-366`, `index.astro:166-177`, `ConsentBanner.astro:30-41`, `unsubscribe.astro:40-77`.
- `SiteFooter.astro` is a hand copy of `CalmFooter` that has drifted (hatch opacity 30 vs 35, grid 1.05fr vs 1.1fr, maker classes).

### Judgment calls

- Ledes (`PageHeader.astro:31`, `index.astro:66`) use `leading-snug`, `md:text-xl`, `max-w-[44ch]`, and the home lede is `text-foreground`; B:724 says `text-lg leading-relaxed text-muted-foreground max-w-prose`. They copy kit blocks.
- `global.css:113-115`: orange italic blockquote; the brand piece is `PullQuote` (B:584).
- `SiteFooter.astro:107-129`: small print adds a version and "Built with" line; B:974 ends at `© 2026 hmziq.`
- `PostLayout.astro:442-470`: scroll-driven cover parallax. Not a hover effect and respects reduced motion, but no kit piece does it.
- `PostCard.astro:96`: title is a `<span>`, not a heading (B:1120).
- `PostCard.astro:74-75`: `rounded-lg`/`rounded-2xl` frames; cards are `rounded-xl` (B:1111).
- Pixel sizes `text-[15px]`, `text-[13px]` in the footer and tags index (copied from the kit footer).
- Contact: no "who replies" card (B:943); `ArrowUpRight` on the mailto row (B:770).
- `src/icons/sun.svg`, `moon.svg`: unused, not Lucide. Delete.
- `unsubscribe.astro`: two h1s in the DOM, one hidden at a time.
- "Hmziq blog" vs the brand's lowercase `hmziq`. Flag only; the copy is yours.

### Not brand, found on the way

- `[page].astro:241-242`: "contact page ." stray space.
- `api-docs.astro:42`: `calc(100vh - 4rem)` but the header is `h-14`.
- `PostLayout.astro`: `articleBody` in the JSON-LD is the description; the breadcrumb builds `/category/` by hand instead of `routes.category()`.
- `NewsletterForm.astro:54`: `import { isEmail } from "validator"` pulls the whole library; the script is 124 KB.
- `changelog.astro:18-19`: comment says the kit's "Latest" line sits above the h1; it renders under the lede now.

---

## 6. Kit docs that are stale or contradict the code

1. BRAND.md:69-73 and README.md:60, 68 say to import `shadcn/tailwind.css` and install `lucide-react`; the Astro README and boilerplate don't, while claiming to match "BRAND.md section 2".
2. BRAND.md:102 says `"style": "base-vega"`; `new-project` writes `new-york` for Astro (`scripts/new-project.ts:262`).
3. `brand-astro/src/index.ts:2-3` describes importing the package; it has no exports and is "never published".
4. docs/assets.md:9-16 lists fonts under "Input (in brand-core)"; they're at the repo root.
5. `post-cover.ts:3-4` and docs/assets.md:88 say covers render per post; the code only renders the sample.
6. docs/structure.md:76 (every package has explicit exports) and :79 (no imports around package exports) are broken by brand-astro and `assets/social/source`.
7. BRAND.md:809 (black tile on light pages) vs BRAND.md:819 and the pack (dark tile only).
8. BRAND.md:51 says existing sites get components from the registry; BRAND.md:33-38 says it isn't live, and `--local` only covers new projects.
9. `brand-astro/README.md:5, 17, 163-177` and docs/kits.md still point to `apps/lab`, which was deleted.
10. BRAND.md:734 and :737 (no mono uppercase labels) vs the kit's `footerLabel`, `SectionHead` kicker and 18 other files. B:735 allows a kicker over an h2, which itself contradicts :734 as the kit draws it.

---

## 7. What passes

- No hex colors, numbered palette, `base-*`, daisyUI or `bg-white`/`bg-black` in `apps/web/src` (kit `check-colors` passes).
- Nothing moves on hover, press or focus (kit `check-motion` passes).
- Weights are `font-medium` throughout; `font-semibold` only on the footer signature.
- No em dashes in user-facing copy.
- Dark by default, applied before first paint, survives ClientRouter, favicon and theme-color swap with the toggle.
- Icon pack: correct Bl mark, radius, orange square, maskable, apple, ico; byte-identical to the kit's exports.
- Head output is complete and consistent on every page checked (home, post, about, 404).
- Markdown: `syntaxHighlight: false` plus core's four rehype plugins.
- Prose bullets are hollow ring markers in `text-primary`.
- One orange band per page, each with arcs. `text-display` once on home, `text-title` on inner pages, `text-headline` on posts.
- Legal grid matches the project rule; `SummaryBox` carries "The short version".
- Typecheck, build, lint, format and tests all pass.

---

## 8. Suggested order

**Kit, first pass (unblocks everything else)**
1. Fix the 9.3 MB texture leak: make `Wordmark`/`Mark` look up only the material they draw, or load posters lazily.
2. Fix the kit's own rule breaks: PostHeader meta under the title; drop the kickers in LegalPage, NotFoundPage, CvPage; replace the mono uppercase label style everywhere with sentence-case `text-sm text-muted-foreground`.
3. Packaging: `"imports": {"#brand/*"}` in place of `$brand`, real `exports` on brand-astro, one `styles.css` entry, and an Astro integration (`brand({ site })`) that sets markdown, `@source` (scoped to what the site uses), noExternal and fonts.
4. Ship `ThemeInit`/`ThemeToggle`, widen `SiteHead`, ship the light favicon and per-site manifest names, export `renderSiteCard`/`renderPostCover`.
5. Start versioning: release core with changesets so breaking changes come with a changelog.

**Kit, second pass**
6. The component props in section 3, the bugs in section 4, and one naming scheme for props across blocks.
7. A `brand check <dir>` command so sites run the color, motion and label checks on themselves.

**Blog (can start now, no kit change needed)**
8. Section 5 clear items: ThemedImage invert flag, hide the email, mono numbers, "Written by", ConsentBanner icon and tile, nested container, unsubscribe container and h1, focus rings, sentence case.
9. Decide on rings in `og-card.ts` (remove, or change the rule in the kit).
10. Make `brand:ensure` compare the build against the source, not just check that `dist/` exists.
11. Swap in the kit pieces usable today: `PostMeta`, `AccentTitle`, `SectionHead`, `PostContents` for the legal rail.
