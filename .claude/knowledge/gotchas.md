# Gotchas — claude-knowledge-graph

See also: [[stack.md]] [[conventions.md]]

**What**: `require is not defined` error when running a `.js` file
**Why**: Project has `"type":"module"` in package.json — Node.js treats `.js` as ESM
**Fix**: Always use `.cjs` extension for CommonJS files. This is why `setup.cjs` and `serve.cjs` both use `.cjs`.

---

**What**: Canvas renders blank / nothing visible
**Why**: JS variable referenced before its `let` declaration (Temporal Dead Zone error). Specifically: a function defined before the `let` variable it uses will throw at runtime even though the function isn't called yet.
**Fix**: Declare ALL state variables (`let selected`, `let dragging`, etc.) BEFORE any function that references them.

---

**What**: Graph shows nodes but no edges
**Why**: Wikilink parser strips `.md` from node IDs (`architecture.md` → `architecture`), but the links array still references the raw string. Or the target node doesn't exist in the files list.
**Fix**: `links.filter(l => ids.has(l.source) && ids.has(l.target))` — filter out any link whose endpoint isn't a real node.

---

**What**: Background server process dies silently
**Why**: PowerShell background jobs swallow errors without output
**Fix**: Use `run_in_background: true` in Bash tool, or run `node .claude/serve.cjs` in a separate terminal and leave it open.

---

**What**: `path traversal` — user requests `../../etc/passwd`
**Why**: `req.url.slice(1)` gives a relative path that can escape the directory
**Fix**: `const fp = path.resolve(__dirname, file); if (!fp.startsWith(__dirname + path.sep)) { 403 }` — already implemented in serve.cjs.
