# Conventions — claude-knowledge-graph

See also: [[architecture.md]] [[gotchas.md]]

## File structure

```
claude-knowledge-graph/
  setup.cjs          ← the only file users interact with
  package.json       ← minimal: name, version, license, bin, engines
  README.md          ← GitHub docs
  .claude/           ← this project's own knowledge graph
    knowledge/
    skills/
    lessons.md
```

## Naming rules

- Script files: `.cjs` extension always (never `.js`) — see [[stack.md]]
- Knowledge nodes: lowercase, no spaces (e.g. `architecture.md`, `gotchas.md`)
- Wikilinks: `[[filename.md]]` with extension — that's what the original `setup-knowledge-graph.cjs` uses, and the parser strips `.md` when building node IDs

## What to never do

- **Never add npm dependencies** — the whole point is zero installs. If you need something, use a Node.js built-in.
- **Never split into multiple files** — `setup.cjs` must remain a single file so users can run it with a full path from anywhere
- **Never use `.js` extension for CommonJS files** — will break in projects with `"type":"module"`
- **Never hardcode port** — keep it as a `PORT` constant at the top of `serve.cjs` so users can change it easily
- **Never use innerHTML with user content** — use `textContent` or DOM methods; `innerHTML=''` for clearing is fine as it's not user input
