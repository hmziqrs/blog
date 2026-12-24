---
title: "How I optimized my Mac for better battery life"
description: "12 hours of daily power cuts on a 14-inch M3 Max led me to build quietmac: a SIP-safe Python tool that tracks real watt draw and reins in 200+ Apple background daemons and widgets."
date: 2026-11-01
updated: 2026-12-21
category: "Engineering"
tags: ["macos", "quietmac", "battery", "debloat", "python"]
cover: ""
cover_alt: ""
draft: true
---

> TL;DR: I live in a third world hell hole and have of 12 hours of electricity daily and my agents consumed to much power for my MacBook to last 4 hours. So I let opus slopped our a script for me. Update on Dec 21: turned it into [quietmac](https://github.com/hmziqrs/quietmac), fixed a power-bank bug where macOS and the guard both mistook an 8W USB brick for wall power, and expanded it to 213 watched Apple daemons and widget extensions (Siri/AI, App Store, Analytics/Ads, iPhone Mirroring, Safari sync, Photos sync, Contacts/Calendar, iCloud Drive, printing) plus desktop widgets off and apps-only Spotlight. Zero bloat daemons left at normal priority.

# Why
So I live in a third world hell hole. In third world hell holes basic living necessities like electricity, and running water are considered semi-luxury. So at my place we get a total of 12 hours of power cut off per day which are divided into sessions for 2-4 hours and we get 1 hour in between each power cut off session. And I've a 14" MacBook with M3 Max, so smaller battery and very power hungry chip. All of this is the recipe for a disaster and I've had my agents killed due to battery drain. Altough few of agents run remote on VPS but some I've to run on my MacBook for computer-use and emulator/simulator testing which aren't possible on VPS. I mean they kinda are but very expensive.

# RnD
So I searched about some processes manually and also had my Clankers come up with for possible optimization which can help reduce CPU.

## Spotlight
First most I crippled the Spotlight and stripped it down to absolute basic and disabled rest of the features like files/folder search, app store search and iPhone app search. In my 5 years of using MacBook 99.9% of time I've only used Spotlight for Apps. Never have I searching any files, folder or app store.

I meant only feature isn't my only reason. unfortunately doing continues usage and memory keeps ballooning due to leaks in development cycles or whatever background process consuming stuff. so weekly restart is absolutely essential for keeping the system responsive. and after every restart Spotlight would be building indexes.

## Siri and Siri Suggestions
I've never used Siri even to ask for weather or setting up reminders and all sorts of stuff. Also new MacOS 27 Update had Siri downloaded some local AI models which is absolute waste of storage. But for some reason I would see Siri come up after every reboot and consume CPU even though I've disabled it pretty much all of it's feature and just like the spotlight features and I've to manually exclude all of the apps from Siri.

## App Store
Yeah it might me hard to believe but this is one of the culprit as well. It keep lauching appstoreagent which launched an analytics process and they both happily consume CPU. I didn't discovered the that App Store was the reason for this it was discovered via Claude Opus after DeepSeek Flash v4.1 failed.

## Media analysis
- I've not took many photos in my iphone for few months as I've been running android as primary phone and Mac kept processing my months old images for whatever reasons.

## Shortcuts
- Never used it and it's processes kept creeping in for some reasons

## Widgets
They look nicer on iPhones as you unlock the screen and glance over the weather, photo moments or random health stat but in mac I barely see the desktop any time an app is opened on my desktop so I never get to see and apperantly widgets were consuming 340mb ram according to the opus findings.

## Continuity and wireless
Handoff, AirDrop, Universal Control and Bluetooth all keep running in the background looking for nearby devices, even when you're not using them. Turning them off in settings cut their CPU usage by about 90%. Killing these just makes them restart, so turning off the actual features is the way to go. Bluetooth stays off even after a restart.

## Cloudflare WARP
- WARP keeps a background service running all the time, even when the VPN is disconnected. It also adds itself back to login items every time you open it.
- So I made a tiny helper that only starts WARP's background service when I open the app, and shuts it down and removes the login item when I quit. Uses no CPU while waiting.

## Dev volume
Decided against it as I did some rust compiling on both dev and main volume the results we're justified enough to create a new volume and move all my projects there

# Solution

## The reaper
- The normal way to turn off a Mac background service doesn't work anymore on newer macOS. You "disable" it and it starts again anyway. The App Store one said disabled and still came back on every boot.
- So instead I have a small script that runs in the background and kills these processes the moment they start. It's very light, it checks every 5 seconds and barely uses any CPU itself.
- Some processes come right back a few seconds after you kill them, which is actually worse than leaving them alone. Those are on a "don't touch" list, and anything that keeps coming back only gets killed when it starts using a lot of CPU.

## Language choice
I really love rust I prefer to create all of my projects with it as much as possible because I like to keep my stack consistent and as minimum as possible. But I've been doing some IRL quality of life changes to improve mental health and one of step is to let go of my perfectionism so For this I decided to use python which I don't like it because for me it's difficult to read due to the lack of curly braces.

# Dec 21 update: power banks, fake analytics toggles, and 213 watched Apple daemons

The first version of [quietmac](https://github.com/hmziqrs/quietmac) only covered 9 Apple daemons (`appstoreagent`, `mediaanalysisd`, `photoanalysisd`, `visualintelligenced`, `sirittsd`, `siriknowledged`, `siriappintentsd`, `siriactionsd`, `duetexpertd`) plus app widgets. Adding `quietmac energy` (reading Apple's own SQLite power log without root) made one thing obvious right away: Apple's background daemons were only drawing about 0.05 W out of a 12.7 W average. Most of the real watt draw came from the screen, memory/fabric, active dev tools/VMs, and Activity Monitor's `sysmond` collector burning 30 to 50% of a core whenever I forgot to close it.

Even so, the point of quietmac for me was also just getting useless Apple junk off my machine. Every tiny daemon that wakes up on its own adds up over a week of uptime. I don't use Siri, Apple Intelligence, App Store auto-updates, Apple Analytics, iPhone Mirroring, desktop widgets, Photos sync, Safari, or Apple Classroom, and none of them have any business running in the background.

## The 8W power bank bug

During a power cut I plugged the MacBook into an 8W USB power bank (`5V 1.5A`, ~7.1 W actual input) to stretch battery while running long jobs with `caffeinate`.

Two annoying things happened as soon as it plugged in:

1. macOS saw `ExternalConnected = Yes` and immediately treated the 8W brick like wall power, firing queued AC-only maintenance jobs like `mlhostd` and `proactiveeventtrackerd`.
2. quietmac's own `runaway-guard` checked `IOPSGetTimeRemainingEstimate() != -2.0`, saw external power, and turned itself off even though the battery was draining at `-2.6 A`.

The `proactiveeventtrackerd` and `mlhostd` spikes confused me at first because I already had Share Mac Analytics turned off (`AutoSubmit = 0`, `allowDiagnosticSubmission = 0`). Looking at the actual plists and binaries on macOS 27.2 (`26B123`) explained why:

- `com.apple.proactiveeventtrackerd.plist` schedules `sendDaily` and `updateAssetMetadata` with `Allow Battery = false`. The binary checks `isDNUEnabled` (`DNU is disabled. Skip uploading`) only at the upload step, so it still launches, runs, and updates asset metadata before skipping the upload.
- `com.apple.mlhostd.plist` runs `com.apple.bg.system.task` plugins (`FedStatsMLHostPlugin`, `SiriLogProcessor`, `ODDIMetricsExtension`, `AssetMetrics`) with `RequiresExternalPower = true`, independent of the Mac Analytics toggle.

## What was still running with everything "off"

Even with Siri, Apple Intelligence, Analytics, Ads, Spotlight, Handoff, and Universal Control turned off, scanning every running user-owned Apple daemon on macOS 27.2 turned up dozens of processes I had never asked for, many sitting at normal or high scheduling priority:

```
Running Apple bloat daemons (68 total, 1272 MB RAM; 14 at normal/high priority, 54 at E-core bg)
  milod                              pri 31     12MB    16.2m  reap-consumer-bloat
  BiomeAgent                         pri 31     11MB    11.2m  reap-proactive
  SidecarRelay                       pri 46      3MB     4.6m  reap-consumer-bloat
  ContextStoreAgent                  pri 31     22MB     3.8m  reap-proactive
  replicatord                        pri 31     10MB     2.2m  reap-consumer-bloat
  assistantd                         pri 61     26MB     2.1m  reap-apple-intelligence
  linkd                              pri 31    104MB     1.8m  reap-proactive
  corespeechd                        pri 60     18MB      40s  reap-apple-intelligence
  gamecontrolleragentd               pri 20      4MB      29s  reap-consumer-bloat
  intelligencecontextd               pri 31     47MB      10s  reap-apple-intelligence
  GamePolicyAgent                    pri 31     25MB       4s  reap-consumer-bloat
  analyticsagent                     pri 31      8MB       2s  reap-telemetry
  intelligenceplatformd              pri 31      6MB       1s  reap-apple-intelligence
  feedbackd                          pri 37      3MB       1s  reap-telemetry
```

Digging past the first wave turned up even more junk quietly sitting in memory:

- Telemetry and ads: `promotedcontentd` (Apple's ad server), `amsengagementd` (Apple Media Services marketing), `storekitd` (~220 MB across instances), `ndoagent` (AppleCare upsell), `biomesyncd` (2,006 launchd starts), `inputanalyticsd`, `geoanalyticsd`, `metrickitd`.
- Apple Intelligence and Siri leftovers: `announced` (67 MB), `imageplaygroundd`, `privatecloudcomputed`, `ModelCatalogAgent`, `textunderstandingd`, `localspeechrecognition`.
- iPhone Mirroring, AirPlay, and Continuity: `remotecompositorclientd`, `appplaceholdersyncd`, `companiond`, `AirPlayUIAgent`, `UniversalControl` (`pri 47`), `StatusKitAgent` (`pri 37`), `WallpaperAerialsExtension` (`pri 54`), `SidecarRelay` (`pri 46`).
- Stock Apple apps I never open: `ThemeWidgetControlViewService` (94 MB), `contactsd` (80 MB), `photolibraryd` (62 MB), `callservicesd`, `facetimemessagestored`, `postersyncd`, `itunescloudd`, `AMP*` media agents, `PodcastContentService`, `BKAgentService`, `passd`, `maild`, `heard` (`pri 61`), `studentd` (Apple Classroom, 34 MB at `pri 37` on a dev laptop), `geocorrectiond` (40 MB), `avatarsd` (22 MB), `shazameventsd` (17 MB).
- Spotlight and Safari extras: `managedcorespotlightd` (74 MB), `hybridsearchd` (47 MB), `spotlightknowledged.updater` (9.5 minutes of CPU with Spotlight off), `com.apple.Safari.SafeBrowsing.Service`, `SafariBookmarksSyncAgent`, `PasswordBreachAgent`.

## What I added to quietmac

I expanded the repo from 9 targeted daemons to 185 named Apple daemons (213 watched targets total including widget extensions) across 13 new or expanded modules plus upstream switches, all reversible and SIP-on:

- Always-off bloat (`--preset debloat`): `reap-telemetry` (24), `reap-apple-intelligence` (31, leaving `Siri AI`, `siriinferenced`, and `intelligenceflowd` alone so launchd doesn't thrash), `reap-store-bloat` (9), `reap-proactive` (15, including `managedcorespotlightd`, `hybridsearchd`, `mdbulkimport`), `reap-mirroring` (13), `reap-safari-bloat` (8), `reap-apple-apps-bloat` (36), and `reap-consumer-bloat` (28).
- Opt-in modules for Apple features I don't use on this Mac: `reap-photos-sync` (`photolibraryd`, `cloudphotod`), `reap-pim-bloat` (`contactsd`, `calaccessd`, `remindd`, `dataaccessd`), `reap-icloud-sync` (`bird`, `syncdefaultsd`, `iCloudDriveFileProvider`), and `reap-print-scan` (`printtool`, `icdd`).
- `reap-corespotlight`: a gentle-only rule for `corespotlightd` (272 MB). It never kills `corespotlightd`, it only pins it to `pri 4` efficiency cores so app search keeps working without spiking P-cores.
- `desktop-widgets-off`: sets `StandardHideWidgets` and `StageManagerHideWidgets` in `com.apple.WindowManager` so desktop widgets stay hidden even before `reap-widgets` runs.
- `spotlight-apps-only`: locks `com.apple.spotlight orderedItems` so only `APPLICATIONS` is enabled, turning off every other Spotlight category (files, Mail, Siri Suggestions, web, tips, fonts, PDFs). Small macOS quirk here: `defaults write` rejects nested `-dict` inside `-array` and OpenStep `{"enabled" = 0;}` stores `"0"` as a truthy string, so the module passes XML plist `<dict>` entries directly to keep `enabled` as a real boolean.
- `appstore-updates-off` (`com.apple.commerce AutoUpdate = false`, `DisableSoftwareUpdateNotifications = true`) and `diagnostics-reporter-off`: `com.apple.DiagnosticsReporter` is one of the 70 labels in `/System/Library/Sandbox/com.apple.xpc.launchd.rootless.plist`, so `launchctl disable` + `bootout` actually sticks across reboots with SIP on and needs no root.
- `telemetry-flags-off`: overrides five `Enabled = true` flags in `/System/Library/FeatureFlags/Domain` (`AppleIntelligenceReporting/self_ingestor`, `AppStoreDaemon/ASDEnableBiomeForAppLaunches`, `AppStoreDaemon/ArcadeInSpotlight`, `SiriMetrics/enableFBFReporter`, `SiriInformation/siri_suggestions`).
- `spotlight-off --opt mode=disable` (`mdutil -a -d`), `low-power-on-ac` (`pmset -c`), and power-bank awareness in `daemon-reaper.py`: it now reads `AppleSmartBattery` for negative `InstantAmperage` or adapters under 30 W so `runaway-guard` stays active on a weak power bank, while `idle-sleep-on-battery` still respects `caffeinate`.
- `quietmac watts [--watch N]`: a rootless live view using `ioreg` and the latest PowerLog sample so I can see total watts, adapter input, P-core vs E-core draw, display nits, root VMs, and running Apple bloat without opening Activity Monitor or running `sudo powermetrics`.

I deliberately left iMessage (`imagent`), Find My, Crash Reporter (`ReportCrash`), Bluetooth, and my own `caffeinate` sessions untouched.

```sh
./bin/quietmac apply reap-appstore reap-siri-helpers reap-shortcuts \
  reap-media-analysis reap-photos-sync reap-telemetry reap-apple-intelligence \
  reap-store-bloat reap-proactive reap-mirroring reap-safari-bloat \
  reap-apple-apps-bloat reap-pim-bloat reap-icloud-sync reap-print-scan \
  reap-consumer-bloat reap-widgets --opt mode=kill --yes
./bin/quietmac apply reap-corespotlight desktop-widgets-off spotlight-apps-only \
  appstore-updates-off diagnostics-reporter-off airdrop-off --yes
./bin/quietmac watts
```

## After applying it on this Mac

`reaper.conf` now watches 213 rules. Right after the first pass, most of the list vanished and RAM dropped sharply. After plugging back into a 94W charger and letting macOS settle:

```
Running Apple bloat daemons (72 total, 1710 MB RAM; 0 at normal/high priority, 72 at E-core bg)
  duetexpertd                        pri  4     53MB    59.1m  reap-suggestions
  corespotlightd                     pri  4    272MB    44.2m  reap-corespotlight
  com.apple.Safari.SafeBrowsing.Serv pri  4      8MB     2.3m  reap-safari-bloat
  UsageTrackingAgent                 pri  4      7MB     1.0m  reap-consumer-bloat
  BiomeAgent                         pri  4     13MB      15s  reap-proactive
  ScreenTimeAgent                    pri  4     14MB      10s  reap-consumer-bloat
  linkd                              pri  4     39MB       8s  reap-proactive
  ... and 65 more (`quietmac watts --json` lists all)
```

Over a hundred targets stayed dead (`proactiveeventtrackerd`, `storekitd`, `appstoreagent`, `photolibraryd`, `cloudphotod`, `printtool`, `WeatherWidget`, `managedcorespotlightd`, `hybridsearchd`, `appplaceholdersyncd`, `WallpaperAerialsExtension`, `ndoagent`, `imageplaygroundd`, `milod`, `shazameventsd`, `tipsd`, `weatherd`, `geocorrectiond`, `avatarsd`, and most of the widget extensions). The stubborn ones that launchd insists on respawning hit the reaper's 6-kills-per-hour churn guard and got locked into watch mode at `pri 4` (efficiency cores only, killed if they burn 20 seconds above 10% CPU), alongside `corespotlightd` in gentle-only mode. Zero Apple bloat daemons left at normal or high priority.
