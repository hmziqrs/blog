---
title: "Gemini Neon sped up Native Shell up to 5,802x in Rust"
description: "I made Gemini Neon run a 28-hour multi model workflow on Native Shell with a simple prompt: 35 merged PRs, up to 5,802x faster, and a table-cache fix over Opus."
date: 2026-12-09
category: "Engineering"
tags: ["gemini", "opus", "deepseek", "rust", "nsh", "performance", "ai-agents", "benchmarks"]
draft: false
cover: "./media/gemini-neon-rust-optimization-native-shell.jpg"
cover_alt: "Monochrome line art of a glowing four-point star with fine streamlines bending around it on a dark background"
cover_line_art: true
---
> [!NOTE] TL;DR
> Simple prompt + private skill + **Herdr (`hc`)** running multiple CLI agents -> **35 merged PRs** on [`longbridge/nsh`](https://github.com/longbridge/nsh), up to **5,802x** faster. Opus nearly shipped a 96 ms freeze on [`#4960`](https://github.com/longbridge/nsh/pull/4960) and missed four bugs in its own fix, so Gemini Neon stepped in and turned it into a **948x** performance boost.

I started a 28-hour Rust optimization run with one lazy prompt:

> Can you do 100% performance optimization and improve code quality and also abstract duplicate code and use /[private] skill.

No crate names, no profiler traces, no targets. Just that prompt and my private skill. Gemini 4 Neon took 28 hours and shipped 35 PRs on `longbridge/nsh` a Web, Desktop and, Mobile cross-platform Rust UI runtime with QuickJS bridge.

## Running multiple agents with Herdr desktop app (`hc`)

Most agent setups stick you inside one CLI and one model family. With **Herdr** (`herdr-core`, CLI `hc`), the main Gemini session spawned and controlled different harnesses in parallel: `claude` with Opus, `opencode` with DeepSeek V4.1, `codex` Astra 6.2 and Sol 6.2, plus Gemini Pro and Gemini Flash subagents.

Every worker ran in its own git worktree and pinged back via `hc tell` when done. The main Gemini session kept `cargo build`, `cargo test`, `cargo clippy`, and release benchmarks single-threaded in one place so a dozen agents wouldn't fight over `target/`. Whenever one model got sloppy on a diff, we just threw a different model at the same code.

## Claude Opus broke `#4960`, Gemini fixed it

Claude Opus was the most expensive model in the swarm and shipped the worst bug of the whole run.

NSH has a strict rule: one surface is one engine, no global singletons. The `rich_editor` table code had a process-global `TableMap` cache. Opus ripped it out to follow the rule, benchmarked table placement, saw a 3.3x speedup, and opened [#4960](https://github.com/longbridge/nsh/pull/4960).

It never checked cell selection. Without that cache, `CellSelection::contains_cell` and nearby callers rebuilt the entire `TableMap` for every cell on every selection update. On a 128x8 table, the maintainer estimated ~200 ms per selection change. Our release benchmark on Opus's branch hit **80.750 ms** for a 2x2 cell selection and **96.100 ms** to select the whole table, dropping six 60 Hz frames on a single click.

I paused the run and told **Claude Opus (`xhigh`)** and **DeepSeek V4.1** to do fresh read-only audits on the broken PR. Both found the `O(N²)` loop and wrote rescue plans. Before letting either touch code, I sent a **Gemini Pro** subagent to read the actual `rich_editor` state and view code. Pro found four bugs both Opus `xhigh` and DeepSeek missed:

1. Putting the cache on `TableView` broke `PartialEq` checks and invalidated view memos every frame.
2. Putting a `OnceLock` cache on one state path missed drags, arrow keys, cursor moves, and the 7 to 9 toolbar `can()` polls fired per keystroke in `RichEditorDemo.tsx`.
3. `doc_blocks` and `controls` flushed in the wrong order, leaking stale table maps across state changes.
4. Holding `RefCell` borrows across view updates risked panics and `sel_rev` churn on NodeView slot keys.

Gemini Pro designed a fix scoping `TableMap` to `EditorState` and view memos with a cached `CellSelection`. **Gemini Flash** coded Pro's fix in 9 minutes, all **384/384** `rich_editor::` tests passed on the first run, and the PR merged with "No new findings."

| Benchmark (`#4960`, 128x8 table)        |   Broken Opus PR |       Gemini Pro + Flash Rescue |  Speedup |
| --------------------------------------- | ---------------: | ------------------------------: | -------: |
| Cell selection (2x2)                    |        80.750 ms |                   **85.222 µs** | **948x** |
| Whole table selection                   |        96.100 ms |                  **533.929 µs** | **180x** |
| Keystroke (`bench_table_map_keystroke`) |         1.039 ms |                   **416.01 µs** | **2.5x** |
| 9x toolbar `can()` polls                | 9x full rebuilds | **1.565 ms** (1 shared compute) |        - |

## Other bugs we caught before merge

The first Opus wave also dumped bug fixes, hot-path edits, refactors, a regression, and ~900 lines of unmeasured QuickJS FFI into one 29-file PR (`#4875`). The maintainer rejected it immediately. We reset it into three separate PRs ([#4875](https://github.com/longbridge/nsh/pull/4875), [#4916](https://github.com/longbridge/nsh/pull/4916), [#4917](https://github.com/longbridge/nsh/pull/4917)) and required release benchmarks on every PR. Whenever an agent claimed a speedup just from reading code, it was wrong at least a third of the time.

Two catches in `nsh-base` also saved us. On [#4959](https://github.com/longbridge/nsh/pull/4959), the first design put `OnceLock<Box<[usize]>>` directly on `Fragment`, doubling every fragment from 24 bytes to 48 bytes. Gemini Flash caught it and switched to `enum Storage { Small, Indexed }`, keeping small fragments small while hitting **114 ns/op** `O(log N)` resolve and **13.3x** faster `check_changed`. On [#4961](https://github.com/longbridge/nsh/pull/4961), a naive prefix `max_end` array fell back to `O(D)` as soon as one long decoration spanned the file. Flash split it into two buckets and got **142x** on 1,000,002 marks.

## All release benchmarks

Every number below is a release-mode Rust micro-benchmark recorded in the merged PR body. These measure targeted hot paths (15.1 MB rope search, 10,000 plot points, 1,000,002 editor marks, 100k style decodes, 64 MiB HTTP range reads) rather than cold app startup.

### Editor, rich text & streaming markdown

| PR                                                   | Change                                                      | Workload                                       |                                                            Before → After |                    Speedup |
| ---------------------------------------------------- | ----------------------------------------------------------- | ---------------------------------------------- | ------------------------------------------------------------------------: | -------------------------: |
| [#5017](https://github.com/longbridge/nsh/pull/5017) | Stream rope search (`regex-cursor`) + HIR line-local rescan | 15.1 MB, rare word find                        |                                                   8.465 ms → **1.459 µs** |                 **5,802×** |
| [#5017](https://github.com/longbridge/nsh/pull/5017) | Same PR, one-line regex                                     | 15.1 MB, one-line regex                        |                                                   9.457 ms → **4.667 µs** |                 **2,026×** |
| [#5017](https://github.com/longbridge/nsh/pull/5017) | Same PR, incremental type & find                            | 15.1 MB, common / whole word                   |                                           2.439 / 2.121 ms → **1.250 µs** |        **1,951× / 1,697×** |
| [#5017](https://github.com/longbridge/nsh/pull/5017) | Same PR, common word full find                              | 15.1 MB, common word                           |                                                   2.507 ms → **1.068 ms** |                   **2.3×** |
| [#4960](https://github.com/longbridge/nsh/pull/4960) | Scoped `TableMap` + cached `CellSelection`                  | 128×8 table, 2×2 / whole / keystroke           | 80.75 ms → **85.22 µs** / 96.10 ms → **533.9 µs** / 1.039 ms → **416 µs** |     **948× / 180× / 2.5×** |
| [#4961](https://github.com/longbridge/nsh/pull/4961) | Two-bucket decoration lookup                                | 1,000,002 marks / 10k rows                     |                                                 802.123 ms → **5.651 ms** |                   **142×** |
| [#5016](https://github.com/longbridge/nsh/pull/5016) | Borrow `Mapping` slices + hoist `word_at` UTF-16 len        | 2,000 maps `slice_from` / 4,000-word `word_at` |                             82.65 ms → **1.78 ms** / 237.5 → **221.0 µs** |          **46.5× / 1.07×** |
| [#4959](https://github.com/longbridge/nsh/pull/4959) | Indexed large `Fragment` + skip unchanged `check_content`   | `check_changed` / `resolve` (after-only)       |                                  59.633 µs → **4.491 µs** / **114 ns/op** |     **13.3× / `O(log N)`** |
| [#5018](https://github.com/longbridge/nsh/pull/5018) | Chunked streamed code + shared highlight tokens             | 1,000-line stream (1,758 updates)              |                        176.4 ms / 2.14M spans → **18.1 ms / 62.5k spans** | **9.7×** (34× fewer spans) |
| [#5018](https://github.com/longbridge/nsh/pull/5018) | Same PR, incremental append edits                           | 40 KB streaming doc (1,669 updates)            |                         13,395 ms (18.83 ms/u) → **2,442 ms (2.09 ms/u)** |       **5.5× / 9.0× tail** |
| [#4962](https://github.com/longbridge/nsh/pull/4962) | Plain `selectedText` in `O(1)`                              | 4,000-block doc (after-only)                   |                                                            **17 ns/call** |                     `O(1)` |

### Plot & charting (`#4963`)

Replacing `O(N²)` linear scans with indexed and binary-search lookups at `n = 10,000`:

| Chart / path | Linear scan | Indexed / binary search |  Speedup |
| ------------ | ----------: | ----------------------: | -------: |
| `bar`        |    13.92 ms |            **14.50 µs** | **960×** |
| `treemap`    |   228.46 ms |           **348.33 µs** | **656×** |
| `dot`        |    65.67 ms |           **124.46 µs** | **528×** |
| `hover`      |   418.44 ms |             **2.05 ms** | **204×** |
| `pie`        |    15.18 ms |           **116.04 µs** | **131×** |
| `sankey`     |    28.66 ms |           **620.04 µs** |  **46×** |

### Core runtime, engine & QuickJS bridge

| PR                                                   | Change                                                        | Workload                                                    |                                                             Before → After |                       Speedup |
| ---------------------------------------------------- | ------------------------------------------------------------- | ----------------------------------------------------------- | -------------------------------------------------------------------------: | ----------------------------: |
| [#5050](https://github.com/longbridge/nsh/pull/5050) | Direct fixed-shape `AnimationOp`s (no JS array round-trip)    | `set` op ×10k (end-to-end 40.9–60.2 ns/call)                |                                                    1.367 ms → **21.17 µs** |                     **64.6×** |
| [#5049](https://github.com/longbridge/nsh/pull/5049) | Intern GPU animated prop names + drop per-frame shader allocs | 1M frame writes / 1M prop changes                           |                                     85.4 → **11.3 ns** / 26.3 → **8.8 ns** |               **7.6× / 3.0×** |
| [#5048](https://github.com/longbridge/nsh/pull/5048) | Register fetch sockets once + lock-free cancel check          | Per read/write attach / cancel check                        |                                               16 → **3 ns** / 8 → **0 ns** |                      **5.3×** |
| [#5055](https://github.com/longbridge/nsh/pull/5055) | Direct `list cellIndex` + QuickJS atoms in `web::js::define`  | 64k cells / 500k keys                                       |                                    50.8 → **13.2 ns** / 59.9 → **48.1 ns** |              **3.8× / 1.25×** |
| [#4916](https://github.com/longbridge/nsh/pull/4916) | Pool reactive queues + fair list bind pacing                  | 1 / 32 / 1,024 observers; `bench_row_relayout`              | 64 → **40 ns**, 1,275 → **815 ns**, 38.6 → **28.2 µs**; 1.83 → **1.29 µs** | **−36% / −35% / −26% / −29%** |
| [#5051](https://github.com/longbridge/nsh/pull/5051) | Borrow style strings + QuickJS atoms for style keys           | 8-key row ×100k / 3-obj array ×100k                         |                                56.18 → **44.19 ms** / 73.68 → **60.64 ms** |             **1.27× / 1.22×** |
| [#5047](https://github.com/longbridge/nsh/pull/5047) | Bound `LocalEngine::pump` + reuse loop buffers                | 5×5,000 pumps (single run, zero regression)                 |                                           **1.46 µs median / 1.29 µs min** |                             - |
| [#5052](https://github.com/longbridge/nsh/pull/5052) | Borrow prop names + match spread/platform keys by atom        | 25k `prop` / 5k `spread` / 20k `ios` (single run)           |                                    **5.53 ms** / **7.08 ms** / **5.52 ms** |                             - |
| [#5054](https://github.com/longbridge/nsh/pull/5054) | Defer event payload objects + borrow `ContentSizeChange`      | 100k handled `focus` / `detentChange` / `contentSizeChange` |                                 **351.0** / **337.7** / **349.4 ns/event** |                             - |

The QuickJS atom work ([#5051](https://github.com/longbridge/nsh/pull/5051), [#5052](https://github.com/longbridge/nsh/pull/5052), [#5055](https://github.com/longbridge/nsh/pull/5055)) also caught three real NUL-byte truncation bugs where keys like `'opacity\0'` silently matched `opacity` or defined `""`.

### Platforms & dev server

| PR                                                   | Change                                             | Workload                                                 |                                                             Before → After |                   Speedup |
| ---------------------------------------------------- | -------------------------------------------------- | -------------------------------------------------------- | -------------------------------------------------------------------------: | ------------------------: |
| [#5023](https://github.com/longbridge/nsh/pull/5023) | Web indexed class-instance table + method dispatch | 40k keeps of 20k instances                               |                                        155.10 ms → **294.83 µs** (7 ns/op) |                  **526×** |
| [#5024](https://github.com/longbridge/nsh/pull/5024) | Shared HTTP `Range` reader + single TSX parse      | 64 MiB `bytes=0-1` / 1 MiB range / 318 TSX parses        | 20.0-20.8 ms → **309-470 µs** / **681-800 µs** / 99.3-104 → **86.5-87 ms** | **~55x / ~28x / -13-16%** |
| [#5020](https://github.com/longbridge/nsh/pull/5020) | Apple hot font cache + reuse iOS measuring frames  | 2,000 frames (macOS) / 200 paragraphs ×20 (iOS Catalyst) |           3,200 fonts (6.56 s) → **2,024 (4.12 s)** / 471.2 → **238.5 ms** |          **-37% / 1.98x** |

## All 35 merged PRs

- **Core & runtime**: [#4875](https://github.com/longbridge/nsh/pull/4875), [#4916](https://github.com/longbridge/nsh/pull/4916), [#4917](https://github.com/longbridge/nsh/pull/4917)
- **Engine (`nsh-engine`)**: [#4933](https://github.com/longbridge/nsh/pull/4933), [#4934](https://github.com/longbridge/nsh/pull/4934), [#5047](https://github.com/longbridge/nsh/pull/5047), [#5048](https://github.com/longbridge/nsh/pull/5048), [#5049](https://github.com/longbridge/nsh/pull/5049)
- **QuickJS bridge (`nsh-js`)**: [#4935](https://github.com/longbridge/nsh/pull/4935), [#5050](https://github.com/longbridge/nsh/pull/5050), [#5051](https://github.com/longbridge/nsh/pull/5051), [#5052](https://github.com/longbridge/nsh/pull/5052), [#5054](https://github.com/longbridge/nsh/pull/5054), [#5055](https://github.com/longbridge/nsh/pull/5055)
- **Base components (`nsh-base`)**: [#4941](https://github.com/longbridge/nsh/pull/4941), [#4942](https://github.com/longbridge/nsh/pull/4942), [#4943](https://github.com/longbridge/nsh/pull/4943), [#4959](https://github.com/longbridge/nsh/pull/4959), [#4960](https://github.com/longbridge/nsh/pull/4960), [#4961](https://github.com/longbridge/nsh/pull/4961), [#4962](https://github.com/longbridge/nsh/pull/4962), [#4963](https://github.com/longbridge/nsh/pull/4963), [#4964](https://github.com/longbridge/nsh/pull/4964), [#5016](https://github.com/longbridge/nsh/pull/5016), [#5017](https://github.com/longbridge/nsh/pull/5017), [#5018](https://github.com/longbridge/nsh/pull/5018), [#5019](https://github.com/longbridge/nsh/pull/5019)
- **Platforms (Web, Apple, Linux, Windows, Android)**: [#4940](https://github.com/longbridge/nsh/pull/4940), [#5014](https://github.com/longbridge/nsh/pull/5014), [#5020](https://github.com/longbridge/nsh/pull/5020), [#5021](https://github.com/longbridge/nsh/pull/5021), [#5022](https://github.com/longbridge/nsh/pull/5022), [#5023](https://github.com/longbridge/nsh/pull/5023)
- **CLI & dev server**: [#5015](https://github.com/longbridge/nsh/pull/5015), [#5024](https://github.com/longbridge/nsh/pull/5024)
