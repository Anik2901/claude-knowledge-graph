# Architecture — claude-knowledge-graph

See also: [[stack.md]] [[conventions.md]] [[gotchas.md]]

## How it works

Single entry point: `setup.cjs`. User runs it from their project root. The script writes all files to disk and exits. No daemon, no watcher, no build step.

## Components

**setup.cjs** (what users run)
- Creates `.claude/` folder structure
- Writes `/primer` skill to `.claude/skills/primer.md`
- Writes `lessons.md`
- Writes 5 starter knowledge nodes + `_index.md`
- Writes `serve.cjs` as a string literal
- Writes `graph.html` as a string literal
- Patches or creates `CLAUDE.md`

**serve.cjs** (created in the user's project by setup.cjs)
- Node.js `http` server on port 4242
- `GET /api/graph` — reads all `.md` files from `.claude/knowledge/`, parses `[[wikilinks]]`, returns `{ nodes, links }` JSON
- `GET /` — serves `graph.html`
- Path traversal protection via `path.resolve` + `startsWith(__dirname)`

**graph.html** (created in the user's project by setup.cjs)
- Zero dependencies, no CDN
- Fetches `/api/graph` on load, runs 120 warmup physics ticks, then animates
- Canvas 2D force-directed graph: repulsion + spring attraction + center gravity
- Moving particles along edges, glow spheres per node
- Click node → side panel with description + connected-node chips
- Scroll to zoom, drag background to pan, drag individual nodes

## Data flow

```
user fills .claude/knowledge/*.md
  → serve.cjs reads + parses [[wikilinks]] on every request
  → /api/graph → { nodes, links }
  → graph.html fetches, runs physics, renders Canvas 2D
  → refresh = instant update, no rebuild needed
```

## Key decisions

- **Zero npm deps** — users run `node setup.cjs`, not `npm install && node setup.cjs`
- **Single file** — `serve.cjs` and `graph.html` are embedded as template literals inside `setup.cjs`
- **Runtime markdown parsing** — re-reads files on every `/api/graph` hit, so edits to knowledge nodes show up on refresh
- **Canvas 2D not WebGL** — no library needed, runs in every browser
