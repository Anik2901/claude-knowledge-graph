# Integrations — claude-knowledge-graph

See also: [[architecture.md]]

## External dependencies

None. This project intentionally has zero runtime dependencies.

## Claude Code integration

The `/primer` skill this tool installs hooks into Claude Code's skill system:
- Skill file: `.claude/skills/primer.md`
- Triggered by: user typing `/primer` in a Claude Code session
- What it does: tells Claude to read `CLAUDE.md`, run `git log`, read `lessons.md`, load relevant knowledge nodes

## npm / npx

`package.json` has a `bin` entry pointing to `setup.cjs`. Once published:
- `npx claude-knowledge-graph` runs `setup.cjs` from the project root
- No global install needed

## What users need

- Node.js ≥ 16
- Claude Code (for the `/primer` skill to work)
- A project with a `.claude/knowledge/` folder they fill in
