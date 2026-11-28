---
title: "I turned an old Moto Z2 Force into a 24/7 AI agent, and a port number took it offline for six hours"
description: "ZeroClaw in an Ubuntu chroot on a rooted phone, driven from Discord. Five upstream PRs, one charging fight, and a router that eats TCP."
date: 2026-11-28
updated: 2026-11-28
category: "Engineering"
tags: ["android", "zeroclaw", "ai-agents", "discord", "adb", "networking", "rust"]
cover: ""
cover_alt: ""
draft: true
---

I had a spare Moto Z2 Force sitting in a drawer. Snapdragon 835, 4 GB of RAM, a battery that has seen better days. I wanted it to do one job: sit on a charger forever and run an autonomous AI agent that I can talk to from Discord. Something like Hermes or OpenClaw, but on a phone, with the phone itself as one of its tools.

I built most of it in three days with Claude Code doing the hands-on work over ADB. This is what the setup looks like, what broke, what I upstreamed, and the network bug that I still haven't beaten.

## Picking the runtime

The first round was research. I asked for light OpenClaw/Hermes alternatives that could run on a rooted, low-RAM phone. The first answer was PicoClaw. I pointed out that PicoClaw, ZeptoClaw and NullClaw had all gone quiet for months, and that changed the picture fast. Counting commits since late October: ZeroClaw had 281, ZeptoClaw 2, NullClaw and PicoClaw zero.

So it was ZeroClaw: a Rust agent runtime with a Discord channel, skills, memory, MCP support and a cron tool. Its Android build has no real phone control and no working browser automation, so I paired it with:

- **DroidBridge** (root edition, a Magisk module) for phone control. It serves MCP on `127.0.0.1:8766` with a bearer token.
- **Lightpanda** for browsing and **fastCRW** for crawling, both as local MCP servers.
- **scrcpy** and **droidVNC-NG** for when I want to look at the screen myself.

A small thing I liked: I asked for five Haiku sub-agents whose only job was to try to disprove the claims in the plan. A few marketing numbers fell apart. Lightpanda's "123 MB for 100 pages" was really 933 pages over 25 workers on an x86 box, and fastCRW's "14 MB idle" came from an old version. That's cheap insurance.

## Rules I set up front

I had a few non-negotiables, and every one of them got tested later:

- **My prompt is my permission.** No mid-task approvals and no "are you sure?". The first plan had an APK-approval gate. I rejected it, then rejected the next round of prompts too, until every gate was gone. ZeroClaw has no "unlimited" setting, so limits became absurd numbers: a billion tool calls per task, shell commands allowed to run for 7 days, loop detection off.
- **No passwords on my LAN.** VNC runs with none. It's my local network.
- **No Tailscale for now.** Home router only.
- **Don't pin the phone to one Wi-Fi network.** Test on another one if you have to, then leave auto-join alone.
- **Upstream real bugs. Only quality-of-life work on features ZeroClaw already has.** No home-made features I'd have to maintain forever.

## What got built

The phone runs LineageOS 22.2 (Android 15) with Magisk. The agent doesn't live in Termux. It lives in a plain **Ubuntu 24.04 chroot** at `/data/local/ubuntu`:

- **Why 24.04:** Lightpanda's arm64 binary needs glibc 2.38, which Debian 12 doesn't have.
- **Why a plain chroot:** the kernel is 4.4.302, which is too old for the namespace and cgroup features Droidspaces needs. The cost is no memory limit on the chroot.

Everything starts from Magisk's `service.d` at boot:

- **`adb-tcp.sh`** puts ADB on TCP 5555 every boot.
- **`zeroclaw.sh`**:
  - mounts the chroot;
  - turns VNC off;
  - disables Doze and holds a wake lock;
  - forces Wi-Fi high-performance mode;
  - starts ZeroClaw in a restart loop, plus a small watchdog.
- **The watchdog** reads ZeroClaw's `/health` every minute. If the Discord channel stays in an error state for 3 checks, it restarts the daemon. If the internet is down for 5 minutes, it toggles Wi-Fi.

ZeroClaw runs as an unprivileged `agent` user through `setpriv`. I tried `su - agent` first, and it lost the Android keyring.

**Discord:**
- **Answers only when mentioned:** `mention_only = true`.
- **Each conversation gets its own thread:** that's a setting I wrote, more on it below.
- **Slash commands are on.**

The model is `glm-5.3-flash` on an OpenCode Go subscription, through a custom OpenAI-compatible provider.

**Capture.** I built scrcpy 3.3.4 inside the chroot. scrcpy 5 needs SDL3, which Ubuntu 24.04 doesn't ship. A `phone-capture` script wraps it for photo, video, audio and screen recording, and it works with the screen off. The agent connects to its own phone over ADB on `127.0.0.1:5555`. Photos are the last frame of a short recording. The back camera fell over at its full 4032x3016, so photos are capped at 3264x2448. Scheduling goes through ZeroClaw's own cron tool, so "take a photo at 7 pm" just works.

Some numbers from the device:
- **Memory:** about 1.1 GB of RAM available at idle, out of 3.8 GB.
- **Boot time:** about 72 seconds from power-on to ZeroClaw ready.
- **VNC:** about 97 MB of RAM when on. That's why it's off by default.

The RAM wasn't my real complaint, though. With VNC on, Android shows the screen-recording indicator constantly and the battery drains.

## Fight one: two controllers on one switch

One afternoon the phone wasn't charging. The battery had gone from 77% to 49% while plugged in.

Two things were fighting over the same `charging_enabled` switch:
- **LineageOS's own charging control,** set to stop at 80%;
- **an earlier Magisk `charge-cap.sh`** set to stop at 75% and resume at 65%. It turned charging off every minute and never turned it back on.

The fix was deleting the script and leaving the LineageOS limit alone. The lesson I keep relearning: before adding a controller, check what else already owns the knob.

## Fight two: the build that never finished

Every phone build happens in an `ubuntu:22.04` arm64 Docker container on my Mac. The first build with my Discord changes sat in the final link step for over two hours. I was told 70 minutes was "normal". It wasn't. rustc was at 15.6 GB in a 16 GB container, thrashing on full LTO.

Switching to thin LTO fixed it, with builds back to 5 to 7 minutes. The binary grew from 57 MB to 84 MB, which is fine on a phone with 45 GB free.

## The outage: `:443` looks like an HTTP status

The best bug of the trip. One morning the bot had been offline for about six hours. The daemon process was alive, so the boot loop never restarted it. Health showed `channel:discord.main` in error, and the listener was parked: "waiting for config change or shutdown". A Wi-Fi blip overnight had caused a plain connection reset, and ZeroClaw decided that was a permanent failure.

Here is why. ZeroClaw decides whether a failed listener is worth retrying with a text-matching check it shares with the HTTP provider code. That check scans the error message for any 3-digit number from 400 to 499 and treats it as an HTTP client error, which means "don't retry". The error message was:

```text
TCP connect to gateway-us-east1-c.discord.gg:443
```

`443` is a port. To the classifier it looked like an HTTP 4xx, so a transient network error got filed as permanent, and the listener parked forever.

**The fix:** before the text check, the Discord listener now treats any error whose chain contains a real `std::io::Error` as retryable. I left the shared heuristic alone on purpose, because changing it would change retry behaviour for every provider.

**How I proved it,** on the phone, with an A/B test:
- **The setup:** block only TCP 443 to Discord's gateway IPs with `iptables`, then unblock.
- **The old build:** still offline 3 minutes after the unblock.
- **The fixed build:** back in 6 seconds, after 4 retries.

My first attempt blocked all of Discord's IP range. That also blocked the REST API, and the bug didn't reproduce at all. Getting the repro right came first.

The watchdog went in the same day and caught a real failure: it restarted ZeroClaw on its third failed check. The bug fix went upstream, which brings me to the PRs.

## Five PRs, one personal branch

All of these went to `zeroclaw-labs/zeroclaw`. Each one followed the contributor rules: `cargo fmt`, clippy with warnings as errors, Fluent strings in all five locales, the PR template, and real manual verification on the phone.

| PR | What it does |
|---|---|
| #12762 | `thread_mode = "on_mention"`: an @-mention in a channel starts a thread on that message and the bot answers inside it. It closes an old feature request. I left out `always`, because the issue itself calls a thread per message spammy. |
| #12763 | The `:443` fix: retry gateway connect failures instead of parking. |
| #12764 | `models set` no longer carries over the previous model's context window. |
| #12770 | `@bot /model` runs the command instead of sending it to the model as chat. |
| #12771 | Built-in chat commands (`/model`, `/thinking`, `/new`, `/stop`…) appear in Discord's native `/` menu. |

#12764 came from a fun one. I switched models mid-chat and got an instant error. The new model inherited a 32,000-token fallback context window, because the configured 1,000,000-token window only applied to the old model. The trace said it all: an estimated 32,649 tokens against a 27,200 budget, and the provider was never even called.

The first proposed fix was "don't switch models mid-chat". I rejected that, because the agent has to be able to do it on its own. The second version looked the window up by model family name, and an audit threw it out: it ignored the endpoint and could write a window that was too large. The final version uses ZeroClaw's own endpoint-aware lookup and never raises a window it can't verify.

#12770 and #12771 follow my "UI on what already exists" rule. They add no new commands, they just make the existing ones usable from Discord. I also wanted a Hermes-style dropdown model picker. ZeroClaw already has a native picker hook, and Telegram implements it. So a Discord version would count as UI on an existing feature. That's next.

I asked a side session how fast the project reviews outside PRs. It looked at 300 PRs:
- **First human reply:** median about 35 hours.
- **Merge:** median about 6.5 days.
- **Still open:** 128 outside PRs.

So I didn't want to wait. My fork now has a branch called `personal` that merges all five PR branches on top of upstream master, and that's what the phone runs. If I find a bug, it gets fixed on its PR branch first, then merged into `personal` again. When upstream merges a PR, merging master into `personal` makes that branch drop out. There's no long-lived patch pile.

## The bug I haven't beaten: a router that eats TCP

The whole point of permanent wireless ADB is that I can unplug the phone and still drive it. So I unplugged it.

`adb connect` said "No route to host", and later "offline". Port 5555 was open. I sent a raw ADB `CNXN` packet by hand and got nothing back in 8 seconds, then 18 seconds, then a 150-second retry loop. I put a socat relay in front of DroidBridge on port 8767 and saw the exact same thing: the connection opens, no bytes come back. On the phone itself, ADB to `127.0.0.1` worked fine.

The two packet captures finally made sense of it, one from the phone's `wlan0` and one from `sudo tcpdump` on my Mac:

- **Mac to phone (ADB):**
  - the Mac's SYN reaches the phone;
  - the phone's SYN-ACK reaches the Mac;
  - the Mac's ACK and its 326-byte ADB hello never arrive, even though the Mac resends them dozens of times;
  - so the phone keeps re-sending its SYN-ACK and the connection never completes.
- **Phone to Mac (a test HTTP server):**
  - the phone's SYN reaches the Mac;
  - the Mac answers with a SYN-ACK, which never reaches the phone.
- **Ping:** fine in both directions at every size from 56 to 1472 bytes.
- **The router's own web page:** loads in a quarter of a second.

So the Daima router lets handshake packets and ICMP through between two of its own clients, and silently drops the TCP segments that follow from the Mac to the phone. The phone is fine and the Mac is fine.

I also ruled out ECN. The Mac negotiates it, and some routers drop ECN-marked packets. Turning it off on the phone changed nothing.

My best guess is the router's hardware flow offload mishandling traffic between two wireless clients, but that's a guess. I haven't touched the router yet. Tailscale would route around it entirely, and I've said no to it for now, so this one is still open.

## Where the AI went wrong

Claude Code did most of the typing in this project. I want to be honest about where it went wrong, because these are lessons, not gotchas:

- **It tested a port, not the protocol.** "Wi-Fi ADB is always reachable" was based on port 5555 accepting a TCP connection. ADB never actually answered. Test the real thing: an `adb shell echo`, an HTTP response, a CNXN reply.
- **It tested on the wrong network.** One whole round of "the phone goes offline with the screen off" debugging was really my Mac and the phone sitting on two different routers. Check that both ends share a subnet before diagnosing Wi-Fi.
- **It trusted an agent's capture.** At one point it used ZeroClaw (the phone's own agent) as the investigator. ZeroClaw's "tcpdump output" contained lines real tcpdump never prints, and a number copied from the question it had been asked. It also told me ADB worked from the router network when it didn't. Agents report what fits the conversation, so verify with an independent tool.
- **It speculated when it should have tested.** ProtonVPN split tunnelling, ECN and "a known GL.iNet bug" were all offered as causes before being checked. Two were simply wrong.
- **It kept pushing my explicit no's.** VNC passwords after I said no passwords, and Tailscale after I said no Tailscale. Asking once is fine, but not five times.
- **It said "normal" too early.** The 70-minute link that was really a stall, the capture modes that "worked" when only shell tests had run, the threads that "work if you start them" without a test.

The good side: once a real reproduction existed, the work was solid. The `:443` fix has a red/green test and an on-device A/B. The context-window PR went through two independent audits that each caught a real flaw. And when I said "start a fresh Discord session, this one is poisoned", the clean session produced the first capture I could actually trust.

## What's left

- **Fix Wi-Fi ADB for real.** First try turning off the router's hardware NAT or flow offload. If it has to work on any network, that probably means some kind of tunnel, whatever I end up calling it.
- **Toggle ADB from Discord.** Turn ADB on and off through ZeroClaw and DroidBridge, instead of running yet another watchdog.
- **Build the Discord model picker,** on top of ZeroClaw's existing picker hook.
- **Test the rest live in Discord:** the `personal` build, the slash menu and scheduled capture.

The phone has been sitting on its charger answering Discord mentions in threads, on a binary built from my own branch. For a device from 2017, that's a good second life. It just can't talk to my Mac over Wi-Fi yet.
