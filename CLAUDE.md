# claude-knowledge-graph

Open-source CLI tool that scaffolds a Claude Code knowledge graph in any project. One command creates the folder structure, starter nodes, primer skill, lessons log, a local HTTP server, and an interactive Canvas 2D force-directed visualization.

## Session start
Run /primer before touching anything. It loads project context, git history, and the lessons file.

## What this project is
- `setup.cjs` — the single script users run (or `npx claude-knowledge-graph`)
- `README.md` — GitHub docs
- `.claude/` — this project's own knowledge graph (dog-fooding the system)

## Key constraint
`setup.cjs` is fully self-contained — zero npm dependencies, pure Node.js built-ins only. `serve.cjs` and `graph.html` are written as string literals inside `setup.cjs` and created on disk when the user runs it.
