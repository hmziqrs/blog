---
title: "Rust ate 830 GB of my SSD and my build cache was asleep the whole time"
description: "I blamed Codex. It was Rust target folders and a kache daemon that never started."
date: 2026-11-22
updated: 2026-11-27
category: "Engineering"
tags: ["rust", "kache", "cargo", "macos", "disk"]
cover: ""
cover_alt: ""
draft: true
---

My 2 TB MacBook was sitting at 1.3 TB used. I was sure it was Codex. It wasn't.

> **TL;DR:** Codex was 1.8 GB. Rust `target/` folders were around 554 GB and the kache cache was another 331 GB. kache, the thing I installed specifically to stop this, had a background daemon that never started because its launchd file pointed at an old version Homebrew had already deleted. Wiped everything, fixed the daemon, turned on kache's own cleanup settings, and dropped to 468 GB used. Update on Nov 27: five days later I was back at 1.2 TB used even with the daemon running. Turned off `adaptive_incremental` and `separate_check_targets` on kache 2.4.0, tightened the cleanup windows, wiped 73 `target/` folders, and got about 580 GB back (651 GB used now).

## Why I blamed Codex

Right now I'm working on a bunch of `nsh-*` Rust repos at the same time. 43 of them, plus worktrees, plus agents building them in parallel pretty much all day. Disk kept creeping up and I didn't really look into it.

Codex keeps sessions, archived sessions, plugins, sqlite logs and generated images in `~/.codex`, so in my head that was the obvious suspect. I asked Opus to check it.

```sh
du -sh ~/.codex
# 1.8G
```

1.8 GB. Not even close. So the hunt went wider.

## Finding the actual culprit

Nothing fancy, just `du` on the home folder sorted by size:

```sh
cd ~ && du -xsh .[!.]* * 2>/dev/null | sort -h | tail -10
```

```
 25G  Documents
 26G  ps
 29G  .android
 36G  Virtual Machines.localized
135G  os
381G  Library
840G  fo
```

`~/fo` is where all the nsh repos live. 840 GB. And inside `Library`, 331 GB was a single folder: `~/Library/Caches/kache`.

Drilling into `fo`, almost all of it was `target/` folders:

```sh
find fo -maxdepth 3 -type d -name target -prune | xargs du -sh | sort -h | tail -5
```

```
 35G  fo/nsh-firebase/target
 52G  fo/nsh-upstream-auth/target
 53G  fo/nsh-form/target
 53G  fo/nsh-query/target
101G  fo/nsh-starter/target
```

101 GB of build artifacts for one starter repo. Make it make sense.

One small gotcha before anyone screams at my math. kache clones files from its store into `target/` on APFS, and `du` counts those clones twice. About 173 GB was shared between the cache and the target folders. Still way too much either way.

## I already had kache installed

This is the part that annoyed me the most. I installed [kache](https://github.com/kunobi-ninja/kache) exactly so this wouldn't happen. It's a compiler cache that sits in front of rustc (set as `rustc-wrapper` in `~/.cargo/config.toml`), so if one repo already compiled `serde` with the same flags, the next repo just gets it from the cache.

So what went wrong? A few things, and they stacked.

### The daemon never ran

kache does its garbage collection from a background daemon. `kache stats` showed this:

```
Storage
  Cache     329.2 GiB        blob bytes · 16,105 entries
  Limit     93.0 GiB         registered blob budget (5% of 1.8 TiB, floor 5.0 GiB, cap 100.0 GiB)
```

329 GB in a cache with a 93 GB limit. Then I checked launchd:

```sh
launchctl print gui/$(id -u)/ninja.kunobi.kache | grep -E 'state|last exit'
```

```
state = spawn scheduled
last exit code = 78: EX_CONFIG
job state = spawn failed
```

And the plist:

```sh
plutil -p ~/Library/LaunchAgents/ninja.kunobi.kache.plist
```

```
"ProgramArguments" => [
  0 => "/opt/homebrew/Cellar/kache/0.26.3/bin/kache"
  1 => "daemon"
  2 => "run"
]
```

I was on 2.0.0. Homebrew deletes old Cellar versions when you upgrade, so launchd was trying to start a binary that didn't exist anymore, failing, and giving up. On every login. Silently. For who knows how long.

The few times GC did run (kicked off by a build), the log was full of this:

```
gc: skipping eviction of 8f981c0d...: database is locked
```

So the cache just kept growing.

### A cache doesn't shrink target folders

Even with a perfectly working kache, `target/` still grows. kache saves compile time, not disk. Cargo still needs a full `target/` folder in every repo, and a lot of what goes in there can't be cached.

I looked inside `nsh-starter/target` before deleting it:

```
 64G  debug/
8.8G  aarch64-apple-ios-sim/
8.8G  aarch64-linux-android/
7.8G  armv7-linux-androideabi/
```

So every platform I build for gets its own full copy. And inside `debug/deps`:

```sh
for e in o rlib rmeta dylib; do
  printf "%s " $e
  find . -maxdepth 1 -name "*.$e" -print0 | xargs -0 stat -f %z | awk '{s+=$1} END{printf "%.1f GiB\n", s/2^30}'
done
```

```
o 24.5 GiB
rlib 13.5 GiB
rmeta 1.9 GiB
dylib 0.4 GiB
```

24.5 GB of loose `.o` object files. About 12,000 of them belonged to the `nsh_starter` crate alone. Your own workspace crates are built incrementally, kache doesn't cache those, and every rebuild leaves fresh object files behind. Same story with `.rlib` files. Change a feature flag or bump a dependency and cargo writes new files with new hashes, and the old ones just stay there forever.

Multiply that by 40 repos and a few worktrees and there's your half a terabyte.

### Nothing was cleaning anything

Cargo never deletes old artifacts on its own. kache can delete idle target folders, but that setting is off by default. So nobody was cleaning up.

## The cleanup

First I nuked everything. Every `target/` folder next to a `Cargo.toml`, plus whatever kache itself was tracking:

```sh
kache clean --stale 0s --dry-run    # see what kache knows about
find ~ -xdev -path ~/Library -prune -o -type d -name target -prune -print
```

That gave me 66 folders across `~/fo`, `~/os` and `~/ps`. Deleted all of them. Then:

```sh
kache clean --cache --yes           # empty the whole kache store
rm -rf ~/.cargo/registry ~/.cargo/git   # 5.2 GB of downloaded crate sources
```

All of this comes back on the next build. It's just a slow first build per repo. I kept the Rust toolchains in `~/.rustup`, those are installs, not junk.

```
before: 1.3 TB used, 467 GB free
after:  468 GB used, 1.3 TB free
```

About 830 GB back.

## Making sure it doesn't happen again

Here I wanted one rule: only use kache's own features, so I can do the exact same thing on my other machines without carrying around custom scripts.

Upgrade first, since the old version was the one choking on locked databases:

```sh
brew upgrade kunobi-ninja/kunobi/kache    # 2.0.0 -> 2.3.0
```

Then reinstall the daemon so the plist gets rewritten:

```sh
kache daemon uninstall
kache daemon install
```

Now it points at `/opt/homebrew/opt/kache/bin/kache-engine`. The `opt` path is a symlink Homebrew updates on every upgrade, so it won't break the next time I `brew upgrade`.

Then run kache's setup again with the new version:

```sh
kache init -y
```

This was the second surprise. The old version never installed a cargo shim. Without it, kache can't record which build units each repo actually uses, so one of the cleanups below would have had nothing to work with. After `init`:

```sh
which cargo
# ~/.local/lib/kache/shims/cargo
```

Then the actual cleanup config:

```sh
kache config set --global cache.local_max_size 50GiB
kache config set --global cache.gc_max_age_hours 168
kache config set --global cache.auto_clean_idle_targets_days 3
kache config set --global cache.auto_clean_orphaned_targets true
kache config set --global cache.target_liveness true
kache config set --global cache.auto_clean_unused_units_days 3
kache config set --global cache.auto_clean_superseded_executables 2
kache config set --global cache.auto_recover_targets true
kache config set --global cache.auto_recover_min_free_bytes 100GiB
```

Which ends up as `~/.config/kache/config.toml`:

```toml
[cache]
local_max_size = "50GiB"
auto_gc = true
gc_max_age_hours = 168
auto_clean_idle_targets_days = 3
auto_clean_orphaned_targets = true
target_liveness = true
auto_clean_unused_units_days = 3
auto_clean_superseded_executables = 2
auto_recover_targets = true
auto_recover_min_free_bytes = "100GiB"
```

In normal words: any target folder no build touched for 3 days gets deleted. Target folders of worktrees I've deleted get removed too. Inside folders I'm still using, build pieces nobody used for 3 days go away, and only the last 2 builds of each binary stay. The cache itself is capped at 50 GB and drops anything unused for a week. And if free space ever dips under 100 GB, kache starts removing idle target folders on its own.

Note from five days later: this config still let my disk climb back to 1.2 TB. If you're copying settings from this post, use the updated `config.toml` in the Nov 27 section at the bottom instead.

One thing to watch out for. If a repo has its own `.kache.toml`, kache reads only that file and ignores the global one completely. They don't merge. None of my repos have one, but it's an easy way to quietly lose all of this later.

Last step:

```sh
kache doctor
```

```
  RUSTC_WRAPPER     ✓   kache via ~/.cargo/config.toml
  Cargo shim chain  ✓   ~/.cargo/bin/cargo --version succeeded
  Unit pruning      ✓   build units unused for 3 days go by recorded Cargo commands
  Daemon process    ✓   pid 49210
  Daemon service    ✓   ~/Library/LaunchAgents/ninja.kunobi.kache.plist

  All checks passed.
```

Honestly the main lesson here. If I had run `kache doctor` once after installing, I'd have caught the dead daemon right away.

To repeat this on another Mac:

```sh
brew install kunobi-ninja/kunobi/kache
kache init -y
# copy ~/.config/kache/config.toml over
kache doctor
```

That's it. No custom scripts.

## Opus tried to add a backup job

Funny side note. While setting all of this up, Opus also created its own launchd job, a little script that ran the same cleanup every 3 days "as a backup". kache already does that. And a homemade script is one more thing I'd have to remember to copy to every machine, which is the exact thing I didn't want. I made it delete the job.

If the tool supports it, use the tool. Same lesson as always. I'm the senior and the AI is the junior, and juniors love adding one more layer just in case.

## Why not one shared target folder?

On my VPS I actually do this. Every project writes into one global `target-dir`, so dependencies get built once. That works there because it's mostly one thing building at a time.

On the Mac it's different. I've got several agents building different repos at the same time, and cargo locks the target folder during a build. With one shared folder they'd just sit there waiting on each other. The 3 day cleanup gets me the disk back without turning my agents into a queue.

## What about Blaze?

kache has an integration with [Blaze](https://github.com/indexable-inc/blaze), so I had a look. Skipped it, at least for now.

Blaze isn't a cache. It's a whole different compiler that replaces cargo for `build`, `run`, `test` and `check`, and keeps your project compiled in memory so edits rebuild really fast. Cool idea, wrong problem.

My problem was disk, and Blaze uses more of it. In their own benchmarks a project takes 1.5 to 2x the space of a normal cargo build (bun goes from 6 GB to 11.3 GB). It's also very hungry for RAM. A few GB for a small project, up to about 28 GB for a big one. I've got 128 GB and I've already hit swap with a few Rust projects open, so no thanks.

Then there's mobile. Most of my nsh builds target iOS and Android. Blaze's docs don't mention cross compiling, and it can't build `staticlib` or `dylib` crates, which is exactly what mobile Rust needs. So for half my builds it would just fall back to cargo anyway.

And it's young. Their README literally says so. It runs on its own pinned nightly toolchain, and its borrow checker doesn't catch everything rustc does yet.

Maybe later, if rebuild speed becomes my bottleneck. Right now it isn't.

## Nov 27 update: five days later I was back at 1.2 TB

I checked my disk five days later and the MacBook was back at 1.2 TB used (68% full). This time the daemon was alive, `kache doctor` passed every check, APFS reflinks were working, and the 24-hour hit rate was 66%. Still, two directories were eating everything:

```
454G  ~/.cache/torii-lanes
450G  ~/nsh
```

At first glance `~/.cache/torii-lanes` looked like some rogue kache folder, so I went digging. It wasn't kache at all. It was 13 git worktrees (`gate`, `l0` through `l9`, `la`, `lb`) for my `torii` Rust app. They used to live in `/private/tmp`, got wiped during a reboot, and my parallel agent setup moved them into `~/.cache/torii-lanes` so they would survive restarts. There was also a `.cargo/config.toml` in there pointing `rustc-wrapper` at a tiny 3-line shell script (`rustc-gate`) that pauses builds when I'm on battery and otherwise runs `exec /opt/homebrew/bin/kache "$@"`. So kache was running on all 13 worktrees.

`~/nsh` is where the 31 `nsh` repos ended up after I moved them out of `~/fo`. `~/nsh/starter/target` by itself had grown back to 181 GB.

### Checking how much of `du` was real

I asked another agent to inspect `~/.cache/torii-lanes` first. It checked one `.rlib` file across four worktrees, saw identical sizes and mtimes through APFS `clonefile`, and told me `du` was lying about the 454 GB because the blocks were shared.

I didn't fully buy that because `df` was still showing 1.2 TB used. So I ran a script using macOS `getattrlist` (`ATTR_CMNEXT_PRIVATESIZE` and clone IDs, verified against physical disk offsets with `F_LOG2PHYS_EXT`) over the million-ish files in `~/.cache/torii-lanes`:

```
logical (du):                 459.4 GiB
APFS clone double-counting:   185.9 GiB
real physical disk (freeable): 267.8 GiB
```

kache was doing zero-copy cloning for `.rlib` and `.rmeta` files, so about 186 GB of `du` really was shared extents. The remaining 268 GB was real, unshared disk space.

### Why 268 GB wasn't shared

When I grouped those real bytes by file type, almost none of it came from cached dependencies.

What caught me off guard was `adaptive_incremental`, which kache enables by default. When you edit a local crate, kache skips the cache and keeps private rustc incremental state inside `target/debug/incremental.kache-auto/v2`. On a heavy GPUI app like `torii`, one unit key holds two ~910 MB incremental sessions, so about 1.8 GB per key. Across 11 built worktree lanes, `incremental.kache-auto/v2` alone used 132.5 GB of unique disk. The same thing happened in `~/nsh/starter/target`: adaptive passthroughs and proc-macro skips on `nsh_starter` piled up 33 GB in `incremental.kache-auto/v2` plus around 56,000 files in `debug/deps` (70.7 GB of `.rcgu.o` files and 52 old `libnsh_starter` `.rlib` builds), bringing that single repo to 152 GB freeable.

`separate_check_targets` is also on by default. Whenever you or an agent runs `cargo check` or `clippy`, the cargo shim sends it to a separate `target/check/` directory so checks don't wait on Cargo's lock during a build. That means every worktree also builds a second `target/check/debug/incremental.kache-auto/v2` folder next to `target/debug/`. Lanes `l1` through `l5` in `torii-lanes` each had 8 to 11 GB of duplicate incremental state sitting inside `target/check/`.

Then there were the test binaries. `torii` has 227 separate integration test files, and each statically linked GPUI test executable is around 260 to 298 MB. Because I had `auto_clean_superseded_executables = 2`, `gate/target/debug/deps` held onto two waves of builds: 436 binaries totaling 44.8 GB of unique space in `gate` alone, and 90.2 GB of executables across all lanes.

I also noticed `kache clean --units --dry-run` skipped all 108 tracked targets with `unavailable: no receipt yet`. The cargo shim was active and `target_liveness = true` was already in my config, so that confused me until I read `~/Library/Logs/kache/kache.log`. Whenever concurrent agents overlapped in a workspace, `cargo_proxy` aborted receipt capture (`workspace changed during Cargo command` or `Cargo profile busy while recording`). The daemon's background `auto_clean_unused_units_days` sweep didn't need those receipts and had pruned 49 GB earlier that morning, so it was working, just way too slowly on a 3-day schedule for parallel agents.

One last annoyance: 51 of the 53 `target/` folders under `~/nsh` (119 GB real) had come along when I moved repos out of `~/fo` and `~/os`. kache only saw them through Git worktree discovery and won't auto-delete a target folder it never directly observed building. And since `auto_recover_min_free_bytes` was set to `100GiB`, emergency cleanup wouldn't even trigger until my 2 TB drive hit 94% full.

### Tightening the config on kache 2.4.0

I upgraded kache from `2.3.0` to `2.4.0`, updated the global config, and restarted the daemon:

```sh
brew upgrade kunobi-ninja/kunobi/kache    # 2.3.0 -> 2.4.0

kache config set --global cache.local_max_size 30GiB
kache config set --global cache.auto_gc true
kache config set --global cache.gc_max_age_hours 168
kache config set --global cache.index_auto_compact true
kache config set --global cache.auto_share_target_files true
kache config set --global cache.separate_check_targets false
kache config set --global cache.adaptive_incremental false
kache config set --global cache.clean_incremental true
kache config set --global cache.auto_clean_superseded_executables 1
kache config set --global cache.auto_clean_unused_units_days 1
kache config set --global cache.auto_clean_idle_targets_days 2
kache config set --global cache.auto_clean_orphaned_targets true
kache config set --global cache.target_liveness true
kache config set --global cache.auto_recover_targets true
kache config set --global cache.auto_recover_min_free_bytes 300GiB

kache daemon stop && kache daemon start
```

That produces this `~/.config/kache/config.toml`:

```toml
[cache]
local_max_size = "30GiB"
auto_gc = true
gc_max_age_hours = 168
auto_clean_idle_targets_days = 2
auto_clean_orphaned_targets = true
target_liveness = true
auto_clean_unused_units_days = 1
auto_clean_superseded_executables = 1
auto_recover_targets = true
auto_recover_min_free_bytes = "300GiB"
index_auto_compact = true
auto_share_target_files = true
separate_check_targets = false
adaptive_incremental = false
clean_incremental = true
```

Turning off `adaptive_incremental` and `separate_check_targets` stops the 10 to 33 GB `incremental.kache-auto/v2` folders and stops every `cargo check` from spinning up a parallel `target/check/` tree. Edits still go through kache's normal content cache without leaving giant incremental sessions behind in every lane.

Setting `auto_clean_superseded_executables = 1` keeps only the newest build of each binary instead of two waves. Unused units now get pruned after 1 day, idle targets after 2 days, and emergency recovery kicks in at 300 GiB free instead of 100 GiB. I also enabled `auto_share_target_files`, `clean_incremental`, and `index_auto_compact` because `index.db` had already reached 1.9 GB.

After that, I removed all 73 `target/` folders under `~/.cache/torii-lanes` and `~/nsh`, checking each one for Cargo's `CACHEDIR.TAG` signature first so I wouldn't accidentally delete a source directory named `target`. All 13 git worktrees and their unmerged branches stayed untouched. Then `kache clean --orphans -y` cleared out the 104 dead registry entries.

Actual `df` before and after:

```
before: 1.2 TiB used (68%), 599 GiB free
after:  651 GiB used (36%), 1.2 TiB free
```

About 580 GB of physical disk back. `~/.cache/torii-lanes` went from 454 GB down to 584 MB, and `~/nsh` went from 450 GB down to 35 GB.

## End Notes

On Nov 22 I went from 1.3 TB used down to 468 GB after fixing the dead launchd plist. On Nov 27 I went from 1.2 TB used down to 651 GB after changing the defaults that let `target/` folders grow out of hand across parallel worktrees.

The weird part is kache was saving a lot of time the whole way through. By Nov 27 its stats showed around 132 hours of compile time saved over 462,538 hits and 1.1 TB pruned automatically since November 7. It just wasn't enough on its own once incremental state, `target/check/` folders, and 275 MB test binaries started piling up in 13 worktrees at once.

If you use kache on large Rust repos or parallel agent worktrees, run `kache doctor` to make sure the daemon is running, and look closely at `adaptive_incremental` and `separate_check_targets` before your SSD fills up twice.
