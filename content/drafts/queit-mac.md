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
So I search manually and also had my Clankers come ip for possible optimization which can help reduce CPU which is main culprit.

## Spotlight
First most I crippled the Spotlight and stripped it down to absolute basic and disabled rest of the features like files/folder search, app store search and iPhone app search. In my 5 years of using MacBook 99.9% of time I've only used Spotlight for Apps. Never have I searching any files, folder or app store.

I meant only feature isn't my only reason. unfortunately doing continues usage and memory keeps balooning due to leaks in development cycles or whatever background process consuming stuff. so weekly restart is absolutely essential for keeping the system responsive. and after every restart Spotlight would be building indexes.

## Siri
For some reason I would see Siri come up after every start and would consume all sorts of usage, you know. 

## Appstorekit

