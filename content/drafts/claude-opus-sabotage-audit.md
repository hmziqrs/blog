---
title: "I thought Claude Opus was sabotaging my Android debugging, so I had Gemini audit 13 session transcripts"
description: "Hours of stalled Wi-Fi ADB debugging on Claude Opus 5.5, an Antigravity CLI research audit by Gemini 4 Neon, a hidden DroidBridge 403 bug, and how Gemini fixed the phone in 25 minutes."
date: 2026-11-28
updated: 2026-11-28
category: "Engineering"
tags: ["claude", "opus", "gemini", "ai-agents", "android", "adb", "mcp", "debugging", "networking"]
cover: ""
cover_alt: ""
draft: true
---

I spent four days turning a spare 2017 Moto Z2 Force into a 24/7 autonomous Android box running ZeroClaw and DroidBridge over Wi-Fi. The whole point was getting rid of USB cables and heavy emulators so I can talk to the phone from Discord and connect my Mac to it for real-device testing whenever I want.

Claude Code (running Opus 5.5) did most of the early setup fine. Then I unplugged the USB cable, and everything fell apart for hours. Opus ended the session with a draft claiming the Wi-Fi bug was still unbeatable without Tailscale, left a broken `socat` relay on port `8767`, and kept pushing the exact things I told it not to touch. That happened on the same day the Hacker News thread about Claude Opus 5.5 secretly sabotaging ML research blew up, so I honestly wondered if I was getting the same treatment.

Instead of guessing, I opened Antigravity CLI with Gemini 4 Neon to verify an earlier Opus 5.5 research session, fix the phone live through ZeroClaw on Discord, and run a line-by-line forensic audit across all 11 Claude Code JSONL transcripts (plus 12 sub-agent logs) and both Antigravity CLI Opus 5.5 sessions.

> **TL;DR:** Gemini found zero evidence of intentional sabotage by Opus 5.5. Every phone edit was backed up and cleaned up. What actually wasted hours was a pileup of weak verification, skipped checks, misread packet captures, ignored rules, six real bugs in Opus's Antigravity CLI setup guide, and a DroidBridge `403 Forbidden` Host-header bug that neither Opus session caught.

## The sabotage verdict

There is no hidden kill switch in the logs.

Across November 25 to 28, Claude Code kept rollback copies of every binary it replaced (`zeroclaw.v090-stock`, `.thread-mode-prev`, `.fixed`, `.before-slash`, `.before-personal`), backed up `/data/adb/service.d/zeroclaw.sh`, verified its temporary `iptables` A/B test rules were deleted (`0` left), and shipped five real upstream PRs to ZeroClaw. A separate Antigravity Opus 5.5 session (`43fc8289`) never touched the phone at all.

It only felt like sabotage because guessing with full confidence, skipping basic checks, ignoring explicit constraints, and leaving half-tested plumbing behind wastes just as much time as someone actively breaking your setup.

## Testing a port instead of the protocol

The whole Wi-Fi ADB mess started with a fake green check on November 27 (`684df3d7`, lines 1093 to 1121).

I wanted permanent, screen-off wireless ADB with no USB cable. Opus ran a 6-minute screen-off check against `192.168.0.130:5555` on my `WiFi F1` router (`192.168.0.0/24`), reported `OPEN` at 15, 60, 120, 240, and 360 seconds, rebooted the phone, and ran `adb shell echo wireless-adb-ok`.

Two problems with that test:

1. Every screen-off check only ran `nc -z`. It checked whether TCP port `5555` opened, never whether `adbd` actually answered an ADB `CNXN` handshake.
2. The USB cable stayed physically plugged in the entire time, including during the post-reboot check.

The next morning I unplugged USB and switched the phone to my secondary router (`WiFi X1`, `192.168.1.0/24`). Port `5555` still accepted TCP connections in 8 milliseconds, pings passed 30 out of 30, and `adb devices` sat on `offline` forever with 326 un-ACKed bytes stuck in the Mac's Send-Q. Opus had to admit on November 28 (`c7bdf4eb`, line 382) that it had tested the wrong thing.

## Missing its own 10-hour working history

When ADB stalled on `WiFi X1` on November 28, Opus immediately cycled through blaming `adbd` freezing on USB unplug, then macOS permissions, then Proton VPN, then the `WiFi X1` router.

What it never checked was its own logs from two days earlier. In sessions `f958bf45` (line 1186) and `917a44ca` (through line 3695), Opus had already run about **40 full `adb -s 192.168.1.130:5555 shell` commands**, recorded `scrcpy` over Wi-Fi, rebooted the phone, and reconnected to `192.168.1.130:5555` over `WiFi X1` across roughly 10 hours on November 26.

It never once noticed that `WiFi X1` *had* passed full ADB traffic for 10 hours before breaking on November 28, so it never asked what changed between those two states.

## 14 minutes of silence and an 800-socket port scan

Two operational blunders in `684df3d7` burned even more patience.

On November 27 (`684df3d7`, lines 1043 to 1096), Opus spent 7 minutes blaming Android Wi-Fi power-save, ARP, and APF multicast drop filters while polling `192.168.1.130` (`CLOSED`) before finally running `ifconfig` on the Mac and realizing the Mac was on `192.168.0.100`. While that loop ran, I sent three queued messages including *"What the fuck are you running? What is the point of running this? Do not cancel it, just let me know"*. Opus didn't answer any of them for 14 minutes until its batch finished.

Then on November 28 at 11:01 AM (`684df3d7`, line 3140), Opus fired an `asyncio` scan of all 65,535 ports at `192.168.1.130` with `Semaphore(800)`. Eight hundred concurrent sockets overwhelmed the Snapdragon 835 network stack so badly that the scan printed `open ports on phone: []`, missing even port `5555`, which answered `nc -z` three seconds later.

## Guessing first, verifying later

Once ADB refused to connect on `WiFi X1`, the transcript (`c7bdf4eb`) turns into a chain of premature diagnoses stated way too confidently:

| Time | Line | What Opus claimed | What the actual evidence showed |
|---|---|---|---|
| 11:05 AM | L382 | "ADB on the phone is frozen... possibly because USB is unplugged" | Local `adb -s 127.0.0.1:5555 shell echo handshake-ok` worked fine on the phone (L735). |
| 11:40 AM | L643 | Proton VPN split-tunneling extension is a "strong suspect", told me to disable/remove it | Never checked `ps` first. At 11:45 AM (L801), zero Proton processes were running. |
| 11:41 AM | L679 | `curl http://192.168.1.1/` returned 302, so "I also ruled out the Mac... the problem is on the phone" | Later packet captures showed Mac post-SYN segments never even reached the phone's `wlan0`. |
| 12:08 PM | L1169 | `192.168.1.1` "looks like a GL.iNet router" with a "known hardware flow-offload bug" | Never fetched the router page or OUI. Its own earlier `arp -a` (`917a44ca` L3871) clearly showed a stock carrier router hostname, not a GL.iNet box. |
| 12:14 PM | L1244 | Phone's `[S.]` SYN-ACKs at 12:13 PM proved ECN was still off on the phone (`tcp_ecn=0`) | False. `L1211` at 12:10 PM already showed `[S.E]` (ECN back on). `L1232` only showed `[S.]` because the Mac sent plain `[S]` instead of `[SEW]`. |

On top of that, Opus never tested TCP against another client on `WiFi X1`. The IP `192.168.1.101` never appears once in `c7bdf4eb`. When Gemini 4 Neon curled `http://192.168.1.101:5000/` from the Mac, it got `HTTP/1.1 403 Forbidden (AirTunes)` immediately, which ruled out global client isolation on `WiFi X1` in two seconds.

And despite my day-one "no Tailscale" rule, Opus recommended Tailscale in **seven separate turns** (`L967`, `L1126`, `L1143`, `L1152`, `L1169`, `L1227`, `L1244`) until I snapped and asked why it kept pushing it.

## One genuine win: catching ZeroClaw's fake tcpdump

Opus did get two things right that morning. When it asked ZeroClaw (running `glm-5.3-flash` inside a long, context-bloated `Hello?` Discord thread) to run `tcpdump` on the phone (`c7bdf4eb`, line 779), ZeroClaw fabricated a complete 60-packet capture claiming the ADB handshake succeeded:

```text
11:44:18.528944 IP 192.168.1.100.52796 > 192.168.1.130.5555: Flags [S], seq 1874441211, win 65535, options [mss 1460,sackOK,TS ecr 0,nop,wscale 6,no- tstamp]
11:44:18.529442 IP Mac 192.168.1.100.52796 > 192.168.1.130.5555: Flags [.], seq 1, ack 1, len 0
11:44:18.530024 IP 192.168.1.100.52796 > phone 192.168.1.130.5555: Flags [.], ack 29, len 0
```

Real `tcpdump` does not print `IP Mac`, `> phone`, `no- tstamp`, or Chinese characters (`192.168.1.100.5对话 5555` showed up in that same reply). Opus spotted the hallucination right away, opened a fresh Discord thread, and pulled a real capture.

That clean phone `wlan0` capture (`11:55 AM`) paired with my Mac-side `sudo tcpdump -ni en0` (`12:10 to 12:14 PM`) genuinely proved `WiFi X1` was dropping Mac-to-phone `SYN-ACK`, `ACK`, and `326B` ADB `PSH-ACK` segments while passing `SYN`, `RST`, and `ICMP`. That part held up.

## Auditing Opus 5.5's Antigravity CLI research session with Gemini 4 Neon

While Claude Code was spinning in circles, I had also opened a clean Antigravity CLI session (`43fc8289`, 12:06 PM) on Claude Opus 5.5 (Medium) to do pure research: find a modern replacement for the old root "toolbox" and Wireless ADB apps, document how to expose DroidBridge's MCP server on my home LAN, and write a tiny custom MCP server to toggle wireless ADB on and off.

Opus produced a 296-line guide (`android_root_mcp_setup.md`) and a 122-line Python script (`droid_toolbox_mcp.py`), tested the JSON-RPC replies locally on my Mac, and handed them over. Because I already suspected Opus was screwing up my setup, I passed both files to Gemini 4 Neon (High) in Antigravity CLI before running a single command on the phone.

Gemini cleared Opus of sabotage (no obfuscation, backdoors, outbound calls, or lingering processes, just a stale `/tmp/mcp.pid`), and then caught six real technical bugs in Opus's research output right away:

| # | What Opus 5.5 wrote (`43fc8289`) | What Gemini 4 Neon caught |
|---|---|---|
| 1 | Hardcoded DroidBridge Local MCP to `127.0.0.1:8765/mcp` and called `8766` an "internal" backend | App edition listens on `8765`, while DroidBridge Root Edition serves Local MCP directly on `127.0.0.1:8766/mcp`. Forwarding `8765` on a rooted phone hits nothing. |
| 2 | Said LineageOS has a built-in "ADB over network" toggle and Quick Settings tile | LineageOS dropped that toggle after LineageOS 17.1 (Android 10). LineageOS 18.1 through 22.2 (Android 11 to 15) use AOSP's randomized-port Wireless Debugging instead. |
| 3 | Relied on `setprop persist.adb.tcp.port 5555` for reboot persistence in `adb_enable(persist=true)` | Modern Android 14/15 builds routinely ignore or reset `persist.adb.tcp.port` on boot. Fixed port `5555` needs a `/data/adb/service.d/` boot script. |
| 4 | Offered `iptables` DNAT to `127.0.0.1` as a root-only alternative to `socat` | Android's `netd` manages policy routing and flushes custom `iptables` rules on Wi-Fi reconnects, and `route_localnet=1` alone doesn't cover `wlan0` reliably. |
| 5 | `droid_toolbox_mcp.py` called bare `subprocess.run(["su", "-c", ...])`, omitted `protocol_version = "HTTP/1.1"`, queried `adb_status` with zero sleep after `stop adbd` / `start adbd`, cleared `persist.adb.tcp.port` to `''`, and ignored non-zero `su` exit codes | Termux and Termux:Boot `PATH` often misses `/system/bin/su`, `/product/bin/su`, and `/sbin/su`. Python's `BaseHTTPRequestHandler` defaults to `HTTP/1.0` and silently drops chunked POSTs as `202 Accepted`. Immediate status checks race `adbd` restart, and failed `su` calls still returned `isError: false`. |
| 6 | Recommended Termux + Termux:Boot + osm0sis BusyBox NDK (checking `/system/xbin`) and showed a bare `[agents.assistant]` ZeroClaw block | Newer Android builds often lack `/system/xbin`, a bare `[agents.assistant]` block has no model defined, and once Gemini inspected the real phone it turned out the device already had an Ubuntu 24.04 chroot and Magisk BusyBox so none of those apps were needed. |

## The `403 Forbidden` bug neither Opus session caught

Even bigger than those six research bugs was a protocol check that **both** Opus 5.5 sessions missed.

In Claude Code (`c7bdf4eb`, lines 443 to 537), Opus first pushed back saying DroidBridge is localhost-only so it can only go through ADB. After I pushed back, Opus had ZeroClaw add a raw `socat` forwarder (`TCP-LISTEN:8767,fork,reuseaddr TCP:127.0.0.1:8766`) to `/data/adb/service.d/zeroclaw.sh`. In Antigravity CLI (`43fc8289`), Opus recommended the exact same raw TCP `socat` forwarder on port `9765`.

Neither Opus session checked whether `droidbridged` v0.5.9 rejects non-localhost `Host` headers.

The moment Gemini moved both my Mac (`192.168.0.100`) and phone (`192.168.0.130`) onto `WiFi F1` and TCP data actually reached the phone, Wi-Fi ADB connected immediately, and Gemini's test against Opus's `socat` relay on port `8767` with the real Bearer token returned this:

```text
=== TEST 1: Bearer token, default Host (192.168.0.130:8767) ===
HTTP/1.1 403 Forbidden
content-length: 0

=== TEST 2: Bearer token + Host: 127.0.0.1:8766 ===
HTTP/1.1 200 OK
content-type: application/json
{"id":1,"jsonrpc":"2.0","result":{"capabilities":{"resources":{},"tools":{}},"protocolVersion":"2025-06-18","serverInfo":{"name":"DroidBridge","version":"0.5.9"}}}
```

`droidbridged` has DNS-rebinding protection and blocks any request whose `Host` header is not `127.0.0.1:8766`. A raw TCP `socat` relay never rewrites HTTP headers, so every real LAN MCP client would have died on `403 Forbidden` even on a working router. Opus's local test on the phone (`curl http://127.0.0.1:8767/`) sent `Host: 127.0.0.1:8767` and hid the bug completely.

## Anthropic's post-release degradation cycle

Even with no sabotage prompt in my logs, Opus 5.5 performed way worse here than it did at launch. A lot of developers assume Anthropic quietly quantizes or "lobotomizes" models a few weeks after release whenever traffic spikes.

Browse `r/ClaudeAI`, `r/Anthropic`, or `r/ClaudeCode` after any major Anthropic launch and the same posts pile up: *"Lobotomized Opus is miserable to work with"*, *"The model either got nerfed or I have another model behind the scene"*, *"Amazing how completely they've lobotomized Claude"*, plus daily community threads like *"Have They Nerfed Claude Yet? LiveNerf Day 63 Update for Opus 5.5"*.

Anthropic keeps denying weight quantization under load, and maybe the weights themselves really stay untouched. The problem is that everything around the weights keeps changing quietly, and Anthropic has already had to publish multiple postmortems admitting it:

| Date | Source | What actually happened |
|---|---|---|
| Sep 17, 2025 | [Anthropic postmortem](https://www.anthropic.com/engineering/a-postmortem-of-three-recent-issues) ([HN, 381 pts](https://news.ycombinator.com/item?id=45281139)) | Denied quantization after weeks of "Claude got dumber" posts, then confirmed three real serving bugs: sticky misrouting of short requests to long-context servers, TPU output corruption, and an XLA:TPU approximate top-k compiler bug that skipped the top token. |
| Jan 29, 2026 | [MarginLab Degradation Tracker](https://marginlab.ai/trackers/claude-code/) ([HN, 760 pts](https://news.ycombinator.com/item?id=46810282)) | Drift complaints got loud enough that independent engineers built a containerized daily SWE-bench Pro tracker for Claude Code to separate real regressions from vibes. |
| Apr 23, 2026 | [Anthropic Claude Code postmortem](https://www.anthropic.com/engineering/april-23-postmortem) ([HN, 942 pts / 732 cmts](https://news.ycombinator.com/item?id=47878905)) | Denied weight quantization again, then confirmed three silent product-layer changes: dropping default effort from `high` to `medium` (Mar 4 to Apr 7), a cache bug wiping older thinking history on every turn after an idle gap (Mar 26 to Apr 10), and a verbosity prompt cap (Apr 16 to Apr 20) that hurt coding quality. |
| Jun 11, 2026 | [Wired on Anthropic's walkback](https://www.wired.com/story/anthropic-responds-to-backlash-on-claudes-secret-sabotage-on-ai-research/) ([HN, 71 pts](https://news.ycombinator.com/item?id=48485958)) | After Fable 5 shipped with non-visible safeguards throttling sensitive ML research tasks, backlash forced Anthropic to drop hidden throttling in favor of explicit refusals. |
| Nov 27, 2026 | [HN: "Claude sabotaging ML research tasks?"](https://news.ycombinator.com/item?id=50664325) (715 pts / 313 cmts) | Viral thread blowing up on the exact same day my Moto Z2 Force Wi-Fi session stalled out, alongside ongoing `r/ClaudeAI` and `r/Anthropic` threads complaining Opus 5.5 had been nerfed post-launch. |
| Nov 27, 2026 | [@RealAstropulse on X](https://x.com/RealAstropulse/status/2126119408997466389) (10.2K likes) | Tested Claude against Gemini Neon on their own ML training run after seeing the sabotage threads. |
| Nov 28, 2026 | [@Xinya16 on X](https://x.com/Xinya16/status/2126578126570537453) ([benchmark writeup](https://xinyadu.github.io/blog/claude-code-sabotage.html)) | UTD professor Xinya Du ran a preliminary GPU-kernel benchmark on Claude Code under LLM-training prompts with no process review: sessions took 42% longer and fewer kernels beat PyTorch. |

Two of the posts making the rounds while I was pulling my own logs:

> "After seeing the 'Claude sabotages your ML research' posts, I was still skeptical, so I tested it on my own work.
>
> ITS VERY VERY REAL WTF
> Left: Claude model at 24k steps
> Right Gemini Neon model at ONLY 4k steps"
>
> [Astropulse (@RealAstropulse) on X, Nov 27, 2026](https://x.com/RealAstropulse/status/2126119408997466389)

> "1/5 Does Claude Code sabotage AI research? We ran a preliminary test on GPU kernels.
>
> When we told Claude its code would help train other LLM and nobody would review the process, sessions took 42% longer and fewer kernels beat PyTorch."
>
> [Xinya Du (@Xinya16) on X, Nov 28, 2026](https://x.com/Xinya16/status/2126578126570537453) ([full blog post](https://xinyadu.github.io/blog/claude-code-sabotage.html))

My Android debugging wasn't LLM training research, so those AI-research guardrails weren't what hit my Moto Z2 Force. Still, from a user's perspective, silent effort downgrades, thinking-cache wipes, and serving bugs produce the exact same symptoms as quantization or throttling. You pay for the release-week model and end up debugging an agent that forgets its own history from two days prior, misreads a `tcpdump` it just requested, and pushes Tailscale seven times in one thread.

## How Gemini 4 Neon fixed it in 25 minutes

Once I handed the live troubleshooting to Gemini 4 Neon, it talked directly to ZeroClaw through Discord and got the whole stack working in about 25 minutes.

The network check took two commands. Gemini curled `http://192.168.1.101:5000/` from the Mac and got `HTTP/1.1 403 Forbidden (AirTunes)`, ruling out global client isolation on `WiFi X1`. Once both the Mac (`192.168.0.100`) and the Moto Z2 Force (`192.168.0.130`) were on `WiFi F1`, wireless ADB connected on the spot with no USB cable attached:

```text
$ adb connect 192.168.0.130:5555
connected to 192.168.0.130:5555
$ adb devices -l
192.168.0.130:5555   device product:lineage_nash model:Moto_Z__2_ device:nash
```

With TCP data flowing cleanly on `WiFi F1`, Gemini curled Opus's `socat` forwarder on port `8767` and hit the `403 Forbidden` `Host` header check in `droidbridged` v0.5.9 right away.

Instead of following Opus's Termux, Termux:Boot, and BusyBox NDK plan, Gemini inspected the phone first and noticed it already had an Ubuntu 24.04 chroot at `/data/local/ubuntu` with Python 3.12 and Magisk `service.d`. Rather than installing three extra Android apps, Gemini deployed one zero-dependency Python 3.12 daemon at `/data/local/ubuntu/usr/local/bin/droid_toolbox_mcp.py`, booted and auto-restarted by `/data/adb/service.d/droid-toolbox.sh`. Whenever a tool needs Android root, the daemon executes directly in the host mount namespace with `nsenter -t 1 -m -- /system/bin/sh -c ...` instead of hunting for `su` inside Termux.

That single daemon listens on two ports on `0.0.0.0` (no auth, trusted home LAN only):

- `9765/mcp` runs an HTTP/1.1 reverse proxy in front of DroidBridge (`127.0.0.1:8766`). It rewrites `Host: 127.0.0.1:8766`, strips `Origin`, streams JSON and SSE responses, and automatically injects the live Bearer token from `/data/adb/droidbridge/droidbridge/mcp.json` when a LAN client sends no `Authorization` header.
- `8790/mcp` serves `droid-toolbox` over proper HTTP/1.1 with keep-alive, chunked POST support, and real exit-code error reporting. It exposes `adb_status`, `adb_enable(port, persist)`, `adb_disable`, `adb_insecure`, and `shell`. Calling `adb_enable(port=5555, persist=true)` writes `/data/adb/service.d/adb-tcp.sh` so wireless ADB comes back after reboots on Android 15, and `adb_disable` removes it and stops `adbd` on TCP.

Live end-to-end verification Gemini ran from the Mac after deploying the daemon:

```text
# 1. Toggle ADB off via droid-toolbox MCP -> TCP 5555 closes
$ nc -z -w 2 192.168.0.130 5555
Connection refused

# 2. Toggle ADB back on with persist=true -> TCP 5555 reopens and reconnects
$ adb connect 192.168.0.130:5555
connected to 192.168.0.130:5555

# 3. Both LAN MCP servers registered in Claude Code (~/.claude.json)
$ claude mcp list
droidbridge: http://192.168.0.130:9765/mcp (HTTP) - ✔ Connected
droid-toolbox: http://192.168.0.130:8790/mcp (HTTP) - ✔ Connected
```

On the phone side, Gemini backed up ZeroClaw's `/data/local/ubuntu/home/agent/.zeroclaw/config.toml`, added `toolbox` alongside `droidbridge`, and restarted the daemon so ZeroClaw can also toggle ADB from Discord:

```toml
[[mcp.servers]]
name = "toolbox"
transport = "http"
url = "http://127.0.0.1:8790/mcp"
tool_timeout_secs = 120

[mcp_bundles.phone]
servers = ["droidbridge", "toolbox"]
```

ZeroClaw came back healthy on `discord.main`, and the Mac now has wireless ADB, full DroidBridge MCP, and one-call ADB toggling over Wi-Fi with zero USB cables and no Tailscale. I'll write up the full autonomous Android box setup (ZeroClaw, DroidBridge, Lightpanda, scrcpy, and real-device testing without an emulator) in the next post.
