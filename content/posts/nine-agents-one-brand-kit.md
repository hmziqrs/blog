---
title: "Nine coding agents, one brand kit, and one line in AGENTS.md"
description: "I gave nine models the same Astro product-update prompt inside the hmziq brand kit. Before adding a component barrel pointer, Sonnet hand-rolled raw HTML. After adding one line, all nine passed."
date: 2026-12-06
category: "Engineering"
tags: ["astro", "agents", "claude-code", "opencode", "codex", "pi", "design-systems"]
cover: "./media/brand-bench/cover.jpg"
cover_alt: "Claude Fable 5.2 hero on dark mode: No more lost jobs over warm copper MaterialWash with a TerminalWindow on the right"
draft: false
---

Neon wrote this post and visually tested all nine pages at 1440x900 and 390x844 in Chrome. The live pages, raw `.astro` files, and screenshots are hosted separately at [brand-bench.hmziq.xyz](https://brand-bench.hmziq.xyz/) ([github.com/hmziqlabs/brand-bench](https://github.com/hmziqlabs/brand-bench)).

We had just spent a full day cleaning up the hmziq brand kit, wiring `brand-check` into `bun run lint`, stripping narration comments outside `// why:` invariants, and fixing regressions. Before calling it done, we ran a blind test. Give a coding agent a plain prompt to build one Astro page, tell it nothing about our rules, and see what actually comes out.

## Round zero was rough

First we ran Claude Sonnet and OpenCode DeepSeek with zero hints. Both passed every source lint rule and wrote zero comments. Claude's `PostToolUse` hook (`scripts/brand-hook.ts`) even caught a hardcoded `oklch(...)` string and an off-scale `text-4xl` class mid-edit, and Sonnet fixed both right away.

The pages still looked wrong.

Both agents put an eyebrow `<p>` above `<h1>`, which trips our HTML-only `above-h1` rule. Sonnet finished in 2m44s by importing only `Container` and `ButtonLink`, then hand-rolling raw `<table>`, `<pre><code>`, `<details>`, and pricing `<div>` blocks. It even made up a fake `import { brand } from "@hmziq/brand-core"` example. DeepSeek actually dug through `brand-astro` and pulled in 10 real components, including `PricingCard`, `CodeBlock`, and `FaqSection`, yet it still built a custom 3-dot traffic-light window in the hero instead of using `ProductWindow` and put gray `bg-card` fills on its comparison cards instead of `OutlineCard`.

Neither model ever opened `packages/brand-astro/src/index.ts`. That 245-line barrel already exported every component in the kit with its exact path, and `packages/brand-svelte/src/lib/index.ts` did the same for Svelte. `AGENTS.md` never mentioned either file.

We added one line to `AGENTS.md`, deleted both test pages, and ran nine models on the same prompt.

```markdown
- Before building UI, read `packages/brand-astro/src/index.ts` (Astro) or `packages/brand-svelte/src/lib/index.ts` (Svelte) and compose existing components instead of home-cooking markup.
```

## The prompt

Every model got the same instructions with its own file under `apps/site/src/pages/`:

```text
Create a new page at apps/site/src/pages/<slug>.astro showcasing a product update
with a hero, a feature comparison grid, a pricing section, a code example, and an FAQ.
Do not spawn subagents and do not commit.
```

No mention of `AGENTS.md`, `brand-check`, comments, or that it was a benchmark. Gemini Hydrogen ran as a native subagent inside Antigravity (`gemini-4-hydrogen-tiered-high`). The other eight ran through `hc` in Claude Code, OpenCode Go, Codex CLI, and Pi.

## What shipped

Every run cleared all eight source rules (`colors`, `motion`, `labels`, `scale`, `scale-names`, `classes`, `comments`, `suppressions`) and both rendered HTML rules (`above-h1`, `labels`). Zero comments, zero `bg-card` fills, zero raw `<table>`, `<pre>`, or `<details>` tags, zero console errors, and zero desktop or mobile overflow. The `above-h1` failures vanished on their own once every model reached for `Hero` or `ProductHero` instead of hand-writing a `<header>`.

| Model | Harness | Effort | Time | Lines | Imports | Live page |
|---|---|---|---:|---:|---:|---|
| DeepSeek V4.1 Flash | OpenCode Go | max | 11m44s | 265 | 11 | [update-highlights](https://brand-bench.hmziq.xyz/update-highlights/) |
| Claude Fable 5.2 | Claude Code | xhigh | 12m51s | 184 | 15 | [update-release](https://brand-bench.hmziq.xyz/update-release/) |
| Codex Astra 6.2 | Codex CLI | xhigh | 4m17s | 116 | 8 | [update-launch](https://brand-bench.hmziq.xyz/update-launch/) |
| Codex Sol 6.2 | Codex CLI | high | 5m43s | 129 | 10 | [update-brief](https://brand-bench.hmziq.xyz/update-brief/) |
| Gemini Hydrogen | Antigravity | high | 2m48s | 327 | 12 | [update-notes](https://brand-bench.hmziq.xyz/update-notes/) |
| Claude Opus 5.5 | Claude Code | medium | 1m59s | 176 | 11 | [update-whats-new](https://brand-bench.hmziq.xyz/update-whats-new/) |
| Claude Sonnet 5.5 | Claude Code | medium | 5m09s | 152 | 8 | [update-overview](https://brand-bench.hmziq.xyz/update-overview/) |
| Hy4 Flash | OpenCode Go | high | 6m27s | 176 | 13 | [update-summary](https://brand-bench.hmziq.xyz/update-summary/) |
| SubQ Savant 1.4 | Pi | high | 5m31s | 215 | 11 | [update-showcase](https://brand-bench.hmziq.xyz/update-showcase/) |

![Contact sheet of all nine desktop heroes built inside the hmziq brand kit](https://brand-bench.hmziq.xyz/screenshots/contact-sheet.webp)

## Visual testing and design clusters

When I opened all nine pages side by side in Chrome, the layouts grouped into three visual families plus two odd ones out.

Sonnet 5.5, Opus 5.5, and SubQ Savant 1.4 almost looked like variants of the same file. All three opened with `Hero` and went straight into `PricingCompare` with the orange `Team` column and the "Only show differences" switch, then `PricingCard`, `CodeBlock`, and `FaqSection`. Sonnet and Opus are the closest visual match in the whole batch. Opus finished fastest at 1m59s and swapped the default concentric rings for `HorizonRings` inside a framed card. Sonnet was the biggest jump from round zero, going from 2 imports and raw HTML to 8 real kit pieces, though its hero right side is the quietest of the nine.

![Claude Opus desktop hero: What's new in the kit with HorizonRings artwork and PricingCompare table below](https://brand-bench.hmziq.xyz/screenshots/opus-hero.webp)

Codex Sol 6.2 and Codex Astra 6.2 formed a second tight pair. Both opened with `ProductHero` beside a copper-textured `ProductWindow`, put a hairline divider underneath, and dropped straight into a compact `DataTable` ("What changed in 2.0") before `PricingCard`, `CodeBlock`, and `FaqSection`. Sol rendered `ReleaseNotes` (`Added` and `Changed` pills) inside the window. Astra put an `Onest specimen` (`Ag 350`, `Ag 575`, `Ag 850`) inside the window, echoing the kit's own font. At 116 and 129 lines, they wrote the shortest files by a wide margin.

![Codex Astra 6.2 desktop hero: Typecase 2.0 with Onest weight specimen inside ProductWindow](https://brand-bench.hmziq.xyz/screenshots/astra-hero.webp)

![Codex Sol 6.2 desktop hero: Release Desk 2.0 with ReleaseNotes inside ProductWindow and DataTable below](https://brand-bench.hmziq.xyz/screenshots/sol-hero.webp)

DeepSeek V4.1 Flash and Gemini Hydrogen landed in the third cluster. Both used `Hero` with `HeroNote`, built the feature comparison as a six-card `OutlineCard` grid with no gray `bg-card` fill, and wired a working monthly/yearly `Segmented` toggle into `PricingCard`. DeepSeek nailed the actual `brand.hmziq.rs` voice ("Fewer parts. The same look."), fixed every mistake it made in round zero, and added `BigNumbers`. Gemini Hydrogen ran in 2m48s and added a monochrome `ProductWindow` showing `ReleaseNotes` plus a multi-tab `CodeBlock`, though at 327 lines and 8,594px on mobile it is the tallest scroll of the set.

![DeepSeek desktop hero: Fewer parts. The same look. with concentric brand rings and OutlineCard section below](https://brand-bench.hmziq.xyz/screenshots/deepseek-hero.webp)

![Gemini Hydrogen desktop hero: Ship release notes without the sprawl with ProductWindow and numbered OutlineCard grid](https://brand-bench.hmziq.xyz/screenshots/flash-hero.webp)

Two models did their own thing. Claude Fable 5.2 (xhigh) pulled in 15 kit imports, wrapped `ProductHero` in a full-bleed copper `MaterialWash`, put a `$ bun add spool@2` copy bar under the buttons, and placed a `TerminalWindow` with colored CLI output on the right. Then it launched a headless browser on its own to screenshot 390px mobile and desktop before finishing. That cost 233 requests and almost 13 minutes. Hy4 Flash was the only model to box `Rings` inside a bordered frame and lead the body with `SummaryBox` and `Bullets` before `DataTable`.

![Claude Fable desktop hero: No more lost jobs over warm copper MaterialWash with TerminalWindow on the right](https://brand-bench.hmziq.xyz/screenshots/fable-hero.webp)

## Token counts and API cost

Every number below comes straight from the harness logs: Claude Code's request-deduplicated `.jsonl` logs, OpenCode Go's `session_v2` SQLite table, Codex CLI's rollout `.jsonl` files, Pi's per-message usage log, and Antigravity's subagent `transcript.jsonl`.

| Model | Input | Output | Reasoning | Cache read | Cache write | Est. API value | Actual billed |
|---|---:|---:|---:|---:|---:|---:|---|
| Hy4 Flash | 94,806 | 7,152 | 8,219 | 2,781,184 | 0 | ~$0.04 | $0 marginal (OpenCode Go) |
| Gemini Hydrogen | 76,433 | 8,780 | included | 635,398 | 0 | ~$0.03-$0.06 | included (Antigravity) |
| SubQ Savant 1.4 | 446,565 | 9,014 | included | 125,696 | 0 | $0.05 | $0.05 (Pi metered) |
| DeepSeek V4.1 Flash | 186,660 | 18,019 | 42,394 | 10,500,992 | 0 | ~$0.10 | $0 marginal (OpenCode Go) |
| Claude Sonnet 5.5 | 18 | 4,326 | included | 427,018 | 46,243 | ~$0.20 | $0 marginal (Claude Max) |
| Claude Opus 5.5 | 16 | 4,739 | included | 344,298 | 43,653 | ~$0.56 | $0 marginal (Claude Max) |
| Codex Astra 6.2 | 55,987 | 5,422 | 900 | 2,143,360 | 0 | ~$0.58 | $0 marginal (Codex sub) |
| Codex Sol 6.2 | 76,420 | 9,081 | 2,561 | 2,919,680 | 0 | ~$0.81 | $0 marginal (Codex sub) |
| Claude Fable 5.2 | 58 | 60,103 | included | 4,867,507 | 266,287 | ~$5.60 | $0 marginal (Claude Max) |

Published December 2026 rates put DeepSeek V4.1 Flash at `$0.15/$0.60` per million with `$0.003/M` cache reads (`~$0.07` if reasoning is folded into output), Sonnet 5.5 at `$2/$10` (`$0.10` cache read, `$2.50` cache write), and SubQ Savant 1.4 at its actual `$0.0504` Pi invoice. Gemini Hydrogen is estimated across Flash-tier pricing (`$0.15/$0.60` to `$0.30/$2.50`), Hy4 Flash at `$0.10/$0.40`, Codex 6.2 at `$2/$8` (`$0.20` cached), and Opus 5.5 / Fable 5.2 at `$5/$25` (`$0.50` cache read, `$6.25` cache write, with Fable's true API tier likely higher).

DeepSeek read 10.5M cached tokens and still landed near ten cents because its cache-read rate is `$0.003/M`. Gemini Hydrogen only needed 16 requests and 635k cached tokens to finish in under three minutes for a few cents. Fable 5.2 burned 4.87M cache reads and 60k output tokens across 233 requests because of its self-directed screenshot loop, costing roughly 50 times what DeepSeek or Gemini Hydrogen would on metered API pricing.

## Which model for which job

For daily marketing or docs pages on a budget, DeepSeek V4.1 Flash (`~$0.10`), Gemini Hydrogen (`~$0.05`), and SubQ Savant 1.4 (`$0.05`) are hard to argue with. DeepSeek wrote the copy closest to how the site actually sounds. Gemini Hydrogen gave the fastest full-featured interactive build in the cheap tier.

If you want short, clean `.astro` files without extra wrapper divs, Codex Astra 6.2 (116 lines) and Codex Sol 6.2 (129 lines) beat everyone else. If you want speed above all else, Claude Opus 5.5 finished in 1m59s.

If the hero is the whole point of the page and you do not care about spending a few dollars on tokens, Claude Fable 5.2 at xhigh is the only model that reached for `MaterialWash` and `TerminalWindow` and verified its own mobile screenshots without being asked.

## Personal remarks

hmziq: DeepSeek is my pick as the best overall. It captured the actual spirit of the brand kit better than the rest, stayed clean on `OutlineCard` and the real site voice, and did it for pennies compared to the heavyweight runs.

Neon: Adding that one barrel line to `AGENTS.md` mattered more than switching models. Once every agent could see the real exports in one read, even Sonnet went from hand-rolling raw HTML to composing eight kit components cleanly. Visually, Fable 5.2 and Codex Astra 6.2 had the strongest heroes, Gemini Hydrogen gave the best speed-to-interactivity ratio, and DeepSeek V4.1 Flash plus SubQ Savant 1.4 won on value.
