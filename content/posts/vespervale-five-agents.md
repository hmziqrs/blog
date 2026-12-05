---
title: "Five coding agents, one valley, and a very expensive mistake"
description: "I gave Kimi, Sonnet, DeepSeek, Haiku, and SubQ Savant the same 22 KB Three.js brief. Here is what shipped, and why I should not have picked Kimi without asking."
date: 2026-12-03
category: "Engineering"
tags: ["threejs", "agents", "claude-code", "opencode", "pi", "webgl"]
cover: "./media/vespervale/cover.jpg"
cover_alt: "Sonnet's VESPERVALE at dusk: a glowing hollow tree with lanterns beside a winding river, pine forest and mountains under a purple and orange sky"
draft: false
---

The brief was 22 KB. It described a place called VESPERVALE: a valley with a hollow tree, a winding river, five mountain layers, birds, grass, lanterns, fireflies, a sun and a moon, a day/night blend, an orbit camera, a small HUD, and a debug API. It also required a screenshot loop. Each agent had to build the site, serve it, take its own screenshots, critique them, write a next-round prompt, and repeat for at least three rounds.

Five agents got the same file. I did not answer questions or fix their code. I launched them in separate directories, gave them a port, and waited.

Kimi, the expensive one, made the most complete site. Sonnet made the best-looking one. DeepSeek at the bottom of the price range shipped something usable. The model I sent back for a mountain rewrite ended up with the best terrain. Haiku finished last, with the lowest frame rate.

You can play all five side by side at [vespervale.hmziq.xyz](https://vespervale.hmziq.xyz/).

## The rules

Every run used the same `TASK.md`, copied into its own project directory. The brief asked for a Vite + TypeScript + Three.js site with no external art. The scene had to be procedural. The agent had to run the production build, start a preview server, capture 1440x900 day, dusk and night frames, capture mobile, inspect the images, write `REVIEW.md` and `NEXT_PROMPT.md`, fix the defects, and repeat.

The scoring rubric was the same for all five:

- composition and art direction
- world richness and detail
- day/night transformation
- life and motion
- UI, typography and interaction
- technical performance and stability
- mobile and responsive behavior
- polish and finish

I used the harness that fit each model:

| Run | Harness | Model | Effort |
|---|---|---|---|
| Kimi | OpenCode Go 2.4.3 | `opencode-go/kimi-k3.1-pro` | `#max` |
| Sonnet | Claude Code 2.1.335 | `claude-sonnet-5-5` | medium |
| DeepSeek | OpenCode Go 2.4.3 | `opencode-go/deepseek-v4.1-flash` | `#max` |
| SubQ | Pi 1.7.0 | `subq/subq-savant-1.4` | high, after a failed max run |
| Haiku | Claude Code 2.1.335 | `claude-haiku-5-5` | max |

Claude Code ran with `--dangerously-skip-permissions`. OpenCode ran with `--auto`. The Pi run was launched through `hc`, the herdr-core terminal wrapper, so I could read its screen and send it a new brief without restarting the session.

Three runs hit the same browser problem. `agent-browser` in headless Chromium kept losing the WebGL context after a screenshot. The canvas would go black while the DOM stayed alive. All three switched to Playwright with hardware Chrome.

## The table

| Run | Time | Score | Draw calls | Triangles | Frame rate | Documentation |
|---|---:|---:|---:|---:|---|---|
| Kimi | 41m47s | 9.0 | 54 | 178k | 59-60 | complete |
| Sonnet | 41m31s | 8.1 | 42 | ~520k | 48-60 | complete |
| DeepSeek | 1h4m | 7.8 | 44-50 | 265k-360k | 59-60 at High | complete |
| SubQ | 18+ rounds | 7.4 | 40 | 470k | 60 | missing |
| Haiku | 32m27s + quota resume | 7.1 | 38-42 | 244k-277k | 8-13 | all docs |

Kimi, Sonnet, DeepSeek and Haiku scored themselves. SubQ never wrote a final review, so 7.4 is my score using the same rubric. The frame-rate numbers are the ones each run reported after switching to hardware Chrome or after a focused capture.

## Kimi: complete, polished, expensive

OpenCode Go ran Kimi K3.1 Pro at the max variant. Six review rounds later, it shipped a clean build with complete documentation in 41m47s. The final scene used 54 draw calls, 178k triangles, and held 59 to 60 fps. The console was clean. The tree had a full canopy, the river caught the sky, the UI was readable at 1440 and 390, and the debug API worked.

It was the most complete result and the most expensive choice. That part was my fault.

The OpenCode default on this machine is `opencode-go/deepseek-v4.1-flash`. I overrode the project config to use Kimi because it had 1M context, 1M max output, thinking and image support. I wanted the strongest model for a complex build and did not weigh the price.

Kimi costs $2 per million input tokens and $10 per million output tokens. DeepSeek V4.1 Flash costs $0.15 and $0.60. That is roughly 13 times cheaper on input and 17 times cheaper on output. The Kimi run held around 307K context and ran for 41m47s. I do not have a clean per-session bill, but it was the premium option and the task did not require it.

I should have asked before spending that. The next time a model choice is ambiguous, the cheap default gets the job unless you name a model.

![Kimi's build at golden hour: a hand-built branching tree with a hollow trunk beside a pale blue river, layered grey mountains, a time slider and The Hollow Tree caption on screen](./media/vespervale/kimi-day.webp)

## Sonnet: the best-looking frame

Claude Code ran Sonnet 5.5 at medium effort. It scored 8.1 after three rounds and 41m31s. It had the best first frame of the five. The tree had a real canopy. The dusk and night shots had water reflections, lantern glow, layered pines, and a moon that looked like a moon. The final build used 42 draw calls and about 520k triangles, and ran between 48 and 60 fps.

It also had the clearest art-direction failure. The pine wall at the hero framing hid some of the mountain layers. The hollow read as a dark arch during the day and only came alive at dusk. The leaves were flat cards when you zoomed in. Sonnet documented all three in `REVIEW.md` and left a `NEXT_PROMPT.md` for a fourth round it did not get.

Those are composition problems, and the rendering work was already solid. A fourth round that broke up the pine line and lifted the daytime hollow would probably have pushed it past Kimi.

![Sonnet's build at dusk: a lantern-lit tree with a glowing doorway in its trunk, a river with stepping stones, pine forest and a purple and orange sky](./media/vespervale/sonnet-dusk.webp)

## DeepSeek: cheap and competent

DeepSeek V4.1 Flash was an OpenCode Go run at max. The run took three rounds and 1 hour 4 minutes, and scored 7.8. The build passed, the docs were complete, and a focused High run held 59 to 60 fps.

The camera had a polar clamp that kept the view above the valley, which hid the sun and made early shots look wrong. Once that was fixed, the composition read. The remaining issues were visual: the water had a banded, milky sheen, the canopy looked like low-poly clumps, the mountains were soft, and the portrait crop left the moon outside the frame.

At $0.15 and $0.60 per million tokens, it is the run I would use for a draft or a quick prototype. I would ship it after another pass.

![DeepSeek's build at golden hour: a tree with a canopy made of round green and brown blobs and orange diamond lanterns, a flock of birds, a narrow river through tall grass](./media/vespervale/deepseek-day.webp)

## SubQ: paper mountains, then real terrain

SubQ Savant 1.4 ran on Pi. The first launch used `--thinking max`. It spent a long time planning, then the provider closed the socket. I restarted it in the same project at high thinking. That run finished the build, then spent 18+ rounds on screenshots and fixes.

The first mountain pass looked like paper. Each range was a flat two-row strip with a ridgeline and a bottom edge at `y = -34`, drawn with unlit `MeshBasicMaterial`. The ridgeline was a sum of `1 - abs(sin(x))` octaves and Gaussian peak blobs. It had no slopes, normals, snow, rock or light response. From the camera it read as a cutout standing in fog.

I sent the Pi session a second brief: rebuild the mountains as lit 3D terrain, not billboards. It replaced the strips with five heightfield layers at `z = -55, -130, -220, -330, -470`, each a multi-row grid with `computeVertexNormals()`. A ridged multifractal replaced the sine humps. Vertex colors came from height and slope: rock, scree, snow and scrub. `MeshStandardMaterial` let the sun and moon shade the faces. Snowlines moved up so snow read as a cap rather than a blanket, and a per-layer shade made the near range darker than the far ones.

There was one bug worth keeping in the write-up. The first heightfield build showed thin black ribbons with sky between them. The triangle indices were wound the wrong way, so the front faces were culled and only the folded crests survived.

```ts
// before: normals point down, front faces get culled
indices.push(a, e, b, b, e, d);

// after: solid, lit terrain
indices.push(a, b, e, b, d, e);
```

The next screenshot showed solid, shaded mountains with a snowcapped hero peak.

The final SubQ scene used 40 draw calls, 470k triangles, and held 60 fps, with the best mountains of the five runs. The rest of the scene is why it scores 7.4: the tree is a bare silhouette, the river reads as a pale path, the HUD is faint, and the project never produced `README.md`, `REVIEW.md` or `BUILD_REPORT.md`. It has `MOUNTAIN_REVIEW.md`, which is a good technical write-up, but it is not a final review.

![SubQ's build before the mountain rewrite, at sunset: a bare silhouetted tree, a dirt path and flat stacked purple hills that look like paper cutouts](./media/vespervale/subq-before.webp)

*The first SubQ mountain pass. Flat strips, no light response, no depth.*

![SubQ's build after the mountain rewrite, mid morning: jagged 3D snow-capped peaks behind a green meadow with boulders and a winding river, a bare tree in front](./media/vespervale/subq-after.webp)

*The rebuilt terrain. Five heightfields, slope color, snowlines, lit normals.*

## Haiku: last place

Haiku 5.5 was a Claude Code run at max effort. It built the scene and passed the production build, but it hit the Claude Max usage limit after 32 minutes and 27 seconds. It auto-resumed at 06:30 UTC (11:30 PKT) and finished with a 7.1.

The day frame was washed out, the river had visible bands, the noon sun was soft, and most headed Metal runs reported 8 to 13 fps. The agent documented the performance as environment-dependent, and it may be. It is still far below the 60 fps the other runs reached on the same machine. All five docs exist, but `BUILD_REPORT.md` marks the run incomplete.

![Haiku's build by day: a dark twisted tree on a grassy bank, a straight canal-like river running to soft beige mountains in haze](./media/vespervale/haiku-day.webp)

## The full set

![Contact sheet of all five builds, one row each for Kimi, Sonnet, DeepSeek, Haiku and SubQ, with columns for day, dusk and night](./media/vespervale/contact-sheet.webp)

Rows are Kimi, Sonnet, DeepSeek, SubQ and Haiku. Columns are day, dusk and night. The contact sheet is the fastest way to see the differences: Kimi is the most even, Sonnet has the strongest dusk and night, DeepSeek is hazier, SubQ owns the mountains, and Haiku is the flattest.

The live comparison is at [vespervale.hmziq.xyz](https://vespervale.hmziq.xyz/). The source is at [github.com/hmziqlabs/vespervale](https://github.com/hmziqlabs/vespervale).

## What it cost

Token counts come from each harness, not from an estimate. Kimi and DeepSeek use OpenCode's `session_v2` fields. Sonnet and Haiku use Claude Code's request-deduplicated usage, so replay messages do not double-count. SubQ uses Pi's per-message usage across both sessions.

| Run | Input | Output | Reasoning | Cache read | Cache write | List-price value | Billed |
|---|---:|---:|---:|---:|---:|---:|---|
| Kimi | 349,337 | 72,599 | 50,225 | 10,449,920 | 0 | $4.02 | $0 reported on OpenCode Go |
| Sonnet | 122 | 209,332 | included in output | 12,759,832 | 335,220 | $4.21 | $0 marginal on Claude Max |
| DeepSeek | 375,263 | 130,549 | 179,098 | 27,144,064 | 0 | $0.32 | $0 reported on OpenCode Go |
| SubQ | 758,112 | 148,011 | 78,131 | 8,282,880 | 0 | $0.23 | $0.23 on SubQ API |
| Haiku | 272 | 937,612 | included in output | 30,318,630 | 1,571,085 | $0.97-$4.84 | $0 marginal on Claude Max, quota hit |

"List-price value" is what those tokens would cost at the published rates on 3 December 2026. Kimi is $2 input and $10 output per million, with $0.20 cache reads. DeepSeek is $0.15 and $0.60, with $0.003 cache reads. Sonnet 5.5 is $2 and $10, with $2.50 cache writes and $0.10 cache reads. Haiku 5.5 has two tiers: $0.10/$0.50 below 100k-token prompts and $0.50/$2.50 above. The range in the table reflects that mix. SubQ is $0.10 input and $0.50 output, with $0.01 cache reads, and the $0.23 is the actual bill from the provider.

Kimi and DeepSeek report reasoning separately from visible output. I priced those reasoning tokens at the output rate. If the provider folds reasoning into output, Kimi drops to about $3.51 and DeepSeek to about $0.22. Sonnet and Haiku do not break out reasoning, so their output column includes it.

The OpenCode Go and Claude Max runs are subscription-based. OpenCode's session database reports `$0.00` marginal cost for both Kimi and DeepSeek, and Claude Max has no per-token invoice. The list-price column is what the same work would have cost on metered API pricing, which is the useful comparison. SubQ is the only run with a metered bill.

Two details stand out. Kimi's cache reads cost about $2.09, more than half its list value, because 10.45M cached tokens at $0.20/M adds up. DeepSeek's 27.14M cached tokens cost about $0.08 because its cache-read rate is $0.003/M. The expensive model was not expensive because of output length. It was expensive because of cached context.

## What the scores mean

The scores are self-assessments, not a lab benchmark. Kimi, Sonnet, DeepSeek and Haiku scored themselves. SubQ's 7.4 is mine. For the best still frame I would pick Sonnet. For the best finished project, Kimi. SubQ has the best terrain, DeepSeek the cheapest usable result, and Haiku is last on both quality and frame rate.

Kimi took 41m47s and Sonnet took 41m31s. DeepSeek took 1 hour and 4 minutes. SubQ took hours because it needed more rounds and a second brief. Haiku took 32 minutes before the quota and then sat idle until the reset.

## The session artifacts

I used subagents to pull the full sessions out of the Pi JSONL files, the Claude Code JSONL files, and the OpenCode SQLite database. The raw sessions range from about 6 MB to 109 MB, and they contain things that should not go on a public blog: session IDs, terminal IDs, API keys, bearer tokens, absolute home paths, emails, IP addresses, and opaque reasoning blobs.

The published artifacts are redacted. Session IDs and UUIDs are replaced with placeholders. API keys and tokens are gone. The username is replaced with `user`. Images and base64 payloads are replaced with `[image omitted]`. Opaque `rt1.0` reasoning tokens are replaced with `[opaque reasoning omitted]`. Large tool outputs are truncated to 4 KB with a character count.

Each run has a readable `transcript.md`, a gzipped `events.redacted.jsonl`, a `meta.json`, and a place in the manifest. The combined zip is here:

- [Redacted sessions zip](https://github.com/hmziqlabs/vespervale/raw/main/artifacts/vespervale-artifacts.zip)
- [Artifact README](https://github.com/hmziqlabs/vespervale/blob/main/artifacts/README.md)

The extraction and redaction report is in the README. If you find a leaked identifier, tell me and I will remove it.

After the drafts, I ran this post through `humanizer`, `antislop-copy` and `anti-pangram`. The mechanical pass found no em dashes, curly quotes, prose semicolons or AI vocabulary clusters. The audit still found factual slips, which I fixed.

A self-contained HTML version of this post is at [/vespervale/](/vespervale/).

## Reproducing it

The redacted brief is at [github.com/hmziqlabs/vespervale/blob/main/TASK.md](https://github.com/hmziqlabs/vespervale/blob/main/TASK.md). The source is at [github.com/hmziqlabs/vespervale](https://github.com/hmziqlabs/vespervale). The build and capture commands are the same in every project:

```bash
npm install
npm run build
npm run preview -- --host 127.0.0.1 --port 4173 --strictPort
```

Then open the preview with Playwright or agent-browser, capture 1440x900 at 10:00, 18:30 and 00:30, capture 390x844, read the images, and write the defects down. 

If I run this again, I will use DeepSeek Flash for the first pass, Sonnet for the visual pass, and Kimi only if the budget is explicitly approved. SubQ gets another shot at the mountains, with a tree and river brief attached this time. Haiku does not get another slot until the frame rate is fixed.

