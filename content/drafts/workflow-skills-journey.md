---
title: "Wasting my time fighting harness"
description: "Weeks of agent workflow experiments taught me to trust the harness and ship sooner."
category: Engineering
tags: ["ai", "agents", "vibe-coding", "software-development"]
draft: true
---

I started with a few subagents to make AI coding better. By October, I
had model profiles, stack-specific workflows, vision checks, parallel runs,
and a product autopilot. I was spending time on workflows instead of the
software I wanted to ship.

## How the workflow grew

I paired ZCode's Flash agents with `z-workflow` and `z-liteflow`. Then I made
Flash and Pro variants, followed by workflows for GPUI, Tauri, and Rust. Each
one made sense on its own. Together, they meant more routing and more things
to keep current in a harness that already knew how to call agents.

I moved them onto a shared engine to reuse chains and workflow definitions.
The October 14 attempt at a dynamic, task-specific run is marked unverified;
its commit lists nine compile errors. After that came sizing, vision, parallel
areas, specialist prompts, planner agents, and mixed model tiers. Some of
those ideas are useful. They didn't all belong in one permanent system.

## Shipflow

Shipflow was my attempt to automate the product loop, from planning through
implementation and GitHub work. I built mocked GitHub checks and an
end-to-end scenario, but those exercised only parts of the system. I retired
Shipflow on October 19. The checks couldn't tell me if anyone wanted what it
built.

## V2 to V13

I took `z-workflow` through versions 2 to 13. V4 already called for independent
areas and optional checks. I rebuilt the engines, added composable phases, and
brought back a standalone chain engine in V13. I had turned a small helper
into a project of its own.

Eventually, I asked whether the harness was enough. The current `z-workflow`
uses its built-in `dynamic-workflows` capability to run independent areas in
parallel. It writes a fresh script for each task. Audits, tests, and vision
run only when the brief asks. Small tasks stay inline.

## I needed real feedback

In my experiments, repeated AI audits often gave me another list of findings.
They didn't tell me if anyone cared about the feature. I'd rather ship an MVP,
let people use it, and fix the problems they hit. Some changes need a test or
review. Those checks should answer a concrete question.

I made the same call with this blog: no admin panel for a site that starts
with Markdown files and Git. [I wrote about building it with Astro and
Cloudflare](/posts/vibe-coding-astro-cloudflare/#architecture).

## Appendix A: the full journey, step by step

The sections above are the short version. This is the whole arc, the way it
actually happened.

### September: two skills

`z-workflow` and `z-liteflow` set up an orchestration layer on top of the
harness, with dynamic skill discovery and opt-in plugins for vision and
testing. What I took from September: start from what the harness already
knows how to do, instead of hardcoding capabilities into the workflow.

### Mid-September: profiles and a domain workflow

`z-flashflow` dropped the router phase and standardized on the fast model.
`z-proflow` tried an all-premium loop. GPUI got its own workflow. Model and
domain differences are real, but every named profile is another thing to
install, select, and keep current.

### Late September: the shared engine

`zflow-engine` turned workflows into reusable chains and definitions, a real
version 1.0. Reuse felt good. Then the effort moved from writing runs to
maintaining the orchestration product itself. Tauri and Rust-optimization
workflows followed, each with its own routing and process. Domain expertise
belongs in the work. Not every domain needs its own orchestration system.

### October 14-23: capabilities piling up

A multi-agent refactor was supposed to replace the static chains with one
dynamic, task-specific run. Then the sizing dials arrived, then safe Git
rules, vision, browser and device testing lanes, parallel areas, specialist
personas, delegated planning, per-worker model pins. The October 14 commit is
refreshingly honest about how this went: marked unverified, nine compile
errors listed, "do not install."

### The Shipflow detour (October 14-19)

My prompt-only autopilot spanned issue triage, planning, implementation,
GitHub delivery, and feedback. The mocked checks exercised parts of the
system. They never answered the only question that mattered, and I retired
the whole thing on October 19. Simulating a product loop doesn't produce the
user's feedback. The loop starts when people use what you shipped.

### The numbered engines, V2 through V13 (October 21-22)

Two days, twelve numbered versions. V2 was heavy planning and verification:
fast scouts feeding a premium synthesizer, judge-and-fix loops chasing zero
findings. V3 collapsed that into one author. V4 had the best idea of the
whole family, independent areas advancing without waiting on each other,
with checks strictly optional. V5 through V7 were maintained engines: a
data-driven scheduler, tighter validation, worktree recovery. The V7 notes
admit the recovery analysis had stalled. V8 assembled typed, composable
pieces. V9 added authored plans and capture lanes for browser, TUI, and
devices. V10 moved plan-checking into the author. V11 tried a two-stage
early hand-off where only user-authorized repairs flowed back. V12 added
preflight and guarded bootstrapping. V13 circled back to a standalone chain
engine.

Each iteration taught me something about orchestration. Each one also
multiplied code, compatibility assumptions, and documentation. Version count
is not user value.

### October 22-23: the retirement

I retired the engines and the profile workflows. The current skill uses the
harness's own workflow capability, writes one fresh script per task, runs
independent areas in parallel with no global phase gates, and only verifies
what the brief asks for.

### What survived

- Delegate only when the work has independent areas. Small tasks stay
  inline.
- Let independent areas proceed without waiting at global gates.
- Keep verification proportional to the brief. An audit is not a proxy for
  user feedback.
- Prefer observable behavior and a usable MVP over polishing hypothetical
  bugs.
- Reach for ordinary harness capabilities first; add a layer only when a
  concrete problem justifies maintaining it.
- Treat model choice, specialist judgment, browser and device capture, and
  visual review as targeted tools, not mandatory ceremony.
- Make one disposable run per task, not a standing engine.

### The limits of this record

Git history tells me what was committed and when. It cannot tell me whether
any of it improved the experience of shipping software. These conclusions
mix the recorded design sequence with my own hindsight, which is exactly why
I'd rather ship and get real feedback than run one more audit.

## Appendix B: how I verified specialists inside workflows

After the retirement, one hard-won idea needed real proof: loading a
specialist agent into a workflow run, so the workflow's workers get expert
judgment instead of generic prompts. This is how I convinced myself it
actually works.

### The setup

My kit has specialist agents: several flavors of Rust engineer, Svelte,
Astro, TanStack, ElysiaJS, Cloudflare, Axum, Flutter, GPUI, Tauri, plus
auditors for security, FFI soundness, spec compliance, QA evidence, and
device verification. Each specialist is one Markdown file with its role,
its rules, and a routing table saying which skills to load for which kind
of work. Dispatched directly, they're excellent. Inside a workflow run,
the workers were generic.

### The first attempt, and the gap

I had the workflow's planner read the specialist's file and summarize it
into each worker's instructions. It worked, mostly. When I asked the
planner to account for every line it carried over, it confessed: the
summary quietly dropped the routing table, the part that makes the
specialist load the right skills at the right time. That was the part I
cared about most.

### The fix

Stop summarizing. The specialist's entire file becomes the worker's
instructions, loaded from disk while the run executes. Dispatch the agent
directly, or drop the same file into a workflow; you get the same judgment
either way, and a workflow script never carries a stale copy. A single
adapter line on top says: this is your contract for this piece of work, and
where it conflicts with your task brief, the brief wins.

### How I tested it

Over one day I ran twenty small workflows, never more than four at a time,
each mixing two or three niches. A Rust async worker beside an FFI
soundness review. A Svelte worker beside a TanStack worker. A Flutter state
model in pure Dart beside a GPUI-style entity store in Rust. A final
capstone running a Rust table, a Svelte accordion, and a security audit as
siblings in one run.

Implementers were gated by real commands: `cargo test`, `node --test`,
`dart run`. Reviewers got files with deliberately planted flaws and had to
name the classes to pass. A timing-unsafe token comparison. Unsound FFI
boundaries. A device log whose final step cuts off mid-sentence, one line
above a "PASS" verdict.

Twenty runs, twenty green. Every one of the nineteen specialists ran at
least twice.

### The verification problem

At first I proved the specialist's file reached each worker by searching
the workers' transcript logs for phrases unique to that file. Then I
discovered the platform deletes those logs when a run finishes. Two runs'
evidence evaporated in the seconds between my listing the files and
searching them.

### The trick that made every run self-proving

At the end of its task, each worker returns one sentence quoted
word-for-word from the instructions it ran under. The script checks that
the quote really is an exact substring of the file that was loaded. You
can't fabricate an exact substring of a document you never saw. Every run
after that carried its own proof, and I re-ran the niche pairs from the
evidence-loss runs so nothing rested on luck.

### Moments that made it worth it

Workers loading real skills mid-run because their contract told them to. A
TanStack worker pulled the query-key conventions; a Rust worker pulled the
best-practices chapters. Workers reporting, honestly, "no skills needed;
the task was fully specified." One worker implementing a formula bug of
mine exactly as written, because the brief wins, and flagging it instead
of silently fixing it. Another disclosing its own failed first compile
before showing me the green run.

### What I'd tell past me

Don't trust logs that get cleaned up. If you want specialists to use their
judgment, don't specify every API detail; fully predetermined tasks never
exercise the judgment you loaded. Your brief's bugs propagate verbatim, so
make the brief self-consistent. Agent definitions load once per session,
so pair kit updates with a restart. And the spec auditor's file is 65 KB.
Fine for one, worth budgeting when several fan out.
