---
name: primer
description: Auto-loads full project context at session start — reads registry, git history, and lessons before touching anything
---

# Project Primer

You are starting a session on this project. Before doing ANYTHING else, run these steps in order:

## Step 1 — Read project registry
Read `CLAUDE.md` in the project root. Understand the stack, conventions, and active work.

## Step 2 — Read recent git history
Run: `git log --oneline -20`
Understand what changed recently. This tells you the current state of the codebase.

## Step 3 — Read the lessons file
Read `.claude/lessons.md`. These are mistakes you have made before on this project. Do not repeat them.

## Step 4 — Load relevant knowledge nodes
Read `.claude/knowledge/_index.md` to see all available knowledge nodes.
Load ONLY the nodes relevant to the current task — do not load everything.

## Step 5 — Confirm ready
Say: "Primer loaded. I've read [list what you read]. Ready."

Do not skip any step. Do not start work until primer is complete.
