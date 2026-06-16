# Stack — claude-knowledge-graph

See also: [[architecture.md]] [[conventions.md]]

## Languages & runtimes

- **Node.js ≥ 16** — runtime for both `setup.cjs` and the generated `serve.cjs`
- **JavaScript (CommonJS)** — `.cjs` extension required because most projects have `"type":"module"` in package.json, which would break a `.js` file using `require()`
- **Vanilla JS** — `graph.html` uses no framework, no build tool

## What's used in setup.cjs

Pure Node.js built-ins only:
- `fs` — read/write files
- `path` — cross-platform path handling

## What's used in serve.cjs (generated)

- `http` — local server
- `fs` — read markdown files at request time
- `path` — path traversal protection

## What's used in graph.html (generated)

- Canvas 2D API — rendering
- `fetch` — loads `/api/graph`
- No external scripts, no CDN, no bundler

## Why CommonJS not ESM

Projects with `"type":"module"` in package.json treat `.js` files as ES modules — `require` fails. Using `.cjs` extension forces CommonJS regardless of the project's module type. This was a real bug we hit.
