# claude-knowledge-graph

One command to give any Claude Code project a persistent knowledge graph with an interactive visualization.

## What it does

Scaffolds a `.claude/knowledge/` folder in your project. You fill in markdown files describing your codebase. Claude loads only what's relevant each session. A local server reads the files and renders a live force-directed graph from your `[[wikilinks]]`.

## Setup

Clone the repo, then run `setup.cjs` from your project root:

```bash
git clone https://github.com/Anik2901/claude-knowledge-graph.git
node /path/to/claude-knowledge-graph/setup.cjs
```

Creates:

```
CLAUDE.md                     ← project registry
.claude/
  skills/primer.md            ← /primer skill (session boot)
  lessons.md                  ← mistake log
  serve.cjs                   ← graph server
  graph.html                  ← visualization
  knowledge/
    _index.md
    architecture.md
    stack.md
    conventions.md
    integrations.md
    gotchas.md
```

## Usage

1. Fill in `.claude/knowledge/*.md` with your project's context
2. Link between nodes with `[[filename.md]]` — these become graph edges
3. Start the server:

```bash
node .claude/serve.cjs
```

4. Open [http://localhost:4242](http://localhost:4242)

Add new nodes by creating any `.md` file in `.claude/knowledge/`. The graph updates on refresh.

## In Claude Code

At the start of every session:

```
/primer
```

Claude reads your registry, git history, lessons, and loads the relevant knowledge nodes before touching anything.

## License

MIT
