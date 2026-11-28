---
title: "How I optimized my Mac for better battery life"
description: ""
date: 2026-11-01
updated: ""
category: ""
tags: [""]
cover: ""
cover_alt: ""
draft: true
---

> TL;DR: I live in a third world hell hole and have of 12 hours of electricity daily and my agents consumed to much power for my MacBook to last 4 hours. So I let opus slopped our a script for me.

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

## Apple Intelligence and privacy
- Instead of deleting system files, I used a configuration profile. It's Apple's own official way to switch things off. It turns off Apple Intelligence, the AI model downloads, Siri, Spotlight web results, analytics and personalized ads.
- Some popular scripts out there delete system files and re-run every 5 minutes. On a normal Mac most of that doesn't even work, and killing stuff on a timer just makes it keep restarting.

## Dev volume
Decided against it as I did some rust compiling on both dev and main volume the results we're justified enough to create a new volume and move all my projects there

#Solution


## The reaper
- The normal way to turn off a Mac background service doesn't work anymore on newer macOS. You "disable" it and it starts again anyway. The App Store one said disabled and still came back on every boot.
- So instead I have a small script that runs in the background and kills these processes the moment they start. It's very light, it checks every 5 seconds and barely uses any CPU itself.
- Some processes come right back a few seconds after you kill them, which is actually worse than leaving them alone. Those are on a "don't touch" list, and anything that keeps coming back only gets killed when it starts using a lot of CPU.

## Language choice
I really love rust I prefer to create all of my projects with it as much as possible because I like to keep my stack consistent and as minimum as possible. But I've been doing some IRL quality of life changes to improve mental health and one of step is to let go of my perfectionism so For this I decided to use python which I don't like it because for me it's difficult to read due to the lack of curly braces.
