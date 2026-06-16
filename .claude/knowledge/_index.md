# Knowledge Graph — claude-knowledge-graph

Each node is a markdown file. Claude loads only what's relevant to the active task.

## Nodes

| File | What it covers |
|------|----------------|
| [[architecture.md]] | How setup.cjs, serve.cjs, and graph.html fit together + data flow |
| [[stack.md]] | Node.js, CommonJS, Canvas 2D — why each was chosen |
| [[conventions.md]] | File structure, naming rules, what to never do |
| [[integrations.md]] | Claude Code skill system, npx, zero-dep philosophy |
| [[gotchas.md]] | TDZ bug, blank canvas, CommonJS vs ESM, path traversal |

## Key connections

[[architecture.md]] is the center — everything else explains a decision made there.

[[gotchas.md]] explains the bugs we hit while building [[architecture.md]].

[[stack.md]] explains why `.cjs` — relevant whenever touching file extensions in [[conventions.md]].

[[integrations.md]] explains how this plugs into Claude Code — read before changing the primer skill format.
