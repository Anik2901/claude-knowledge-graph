#!/usr/bin/env node

const fs   = require('fs');
const path = require('path');

const ROOT  = process.cwd();
const DIR   = path.join(ROOT, '.claude');
const SKILL = path.join(DIR, 'skills');
const KNOW  = path.join(DIR, 'knowledge');
const NAME  = path.basename(ROOT);

[DIR, SKILL, KNOW].forEach(d => {
  if (!fs.existsSync(d)) { fs.mkdirSync(d, { recursive: true }); log('created', d); }
});

function log(...args) { console.log(' ', ...args); }

// ── PRIMER SKILL ──────────────────────────────────────────────────────────────
fs.writeFileSync(path.join(SKILL, 'primer.md'), `---
name: primer
description: Auto-loads full project context at session start — reads registry, git history, and lessons before touching anything
---

# Project Primer

Before doing ANYTHING else, run these steps in order:

## Step 1 — Read project registry
Read \`CLAUDE.md\` in the project root.

## Step 2 — Read recent git history
Run: \`git log --oneline -20\`

## Step 3 — Read the lessons file
Read \`.claude/lessons.md\`. Do not repeat past mistakes.

## Step 4 — Load relevant knowledge nodes
Read \`.claude/knowledge/_index.md\`, then load only the nodes relevant to the current task.

## Step 5 — Confirm ready
Say: "Primer loaded. I've read [list]. Ready."
`);
log('created .claude/skills/primer.md');

// ── LESSONS ───────────────────────────────────────────────────────────────────
const lessonsPath = path.join(DIR, 'lessons.md');
if (!fs.existsSync(lessonsPath)) {
  fs.writeFileSync(lessonsPath, `# Lessons — ${NAME}\n\nFormat: [date] — what went wrong — what to do instead.\n\n<!-- newest first -->\n`);
  log('created .claude/lessons.md');
} else {
  log('lessons.md already exists — skipped');
}

// ── KNOWLEDGE NODES ───────────────────────────────────────────────────────────
const nodes = {
  '_index.md': `# Knowledge Graph — ${NAME}\n\nEach node is a markdown file. Claude loads only what's relevant to the active task.\n\n## Nodes\n\n| File | What it covers |\n|------|----------------|\n| [[architecture.md]] | System design, how the pieces fit |\n| [[stack.md]] | Tech stack, versions, why each tool |\n| [[conventions.md]] | Naming, structure, code style |\n| [[integrations.md]] | External APIs, auth patterns |\n| [[gotchas.md]] | Edge cases, known bugs |\n\nAdd new nodes as the project grows. Link between nodes with [[filename.md]].\n`,
  'architecture.md': `# Architecture — ${NAME}\n\nSee also: [[stack.md]] [[integrations.md]] [[gotchas.md]]\n\n## Components\n\n> Fill this in.\n\n## Data flow\n\n> Fill this in.\n\n## Key decisions\n\n> Fill this in.\n`,
  'stack.md': `# Stack — ${NAME}\n\nSee also: [[architecture.md]] [[conventions.md]]\n\n## Languages & runtimes\n\n> Fill this in.\n\n## Frameworks\n\n> Fill this in.\n\n## Infrastructure\n\n> Fill this in.\n`,
  'conventions.md': `# Conventions — ${NAME}\n\nSee also: [[architecture.md]]\n\n## File structure\n\n> Fill this in.\n\n## Naming rules\n\n> Fill this in.\n\n## What to never do\n\n> Fill this in.\n`,
  'integrations.md': `# Integrations — ${NAME}\n\nSee also: [[gotchas.md]] [[architecture.md]]\n\n## APIs\n\n> Fill this in.\n\n## Auth patterns\n\n> Fill this in.\n\n## Env vars needed\n\n> Fill this in.\n`,
  'gotchas.md': `# Gotchas — ${NAME}\n\nSee also: [[integrations.md]]\n\n<!-- format: **What**: ... **Why**: ... **Fix**: ... -->\n`,
};

Object.entries(nodes).forEach(([file, content]) => {
  const p = path.join(KNOW, file);
  if (!fs.existsSync(p)) { fs.writeFileSync(p, content); log('created .claude/knowledge/' + file); }
  else log('.claude/knowledge/' + file + ' already exists — skipped');
});

// ── CLAUDE.md ─────────────────────────────────────────────────────────────────
const claudeMd = path.join(ROOT, 'CLAUDE.md');
if (!fs.existsSync(claudeMd)) {
  fs.writeFileSync(claudeMd, `# ${NAME}\n\n> Describe this project here.\n\n## Session start\nRun /primer before touching anything.\n`);
  log('created CLAUDE.md');
} else {
  const existing = fs.readFileSync(claudeMd, 'utf8');
  if (!existing.includes('/primer')) {
    fs.appendFileSync(claudeMd, '\n\n## Session start\nRun /primer before touching anything.\n');
    log('updated CLAUDE.md');
  } else {
    log('CLAUDE.md already has /primer — skipped');
  }
}

// ── SERVE.CJS ─────────────────────────────────────────────────────────────────
fs.writeFileSync(path.join(DIR, 'serve.cjs'), `/**
 * Knowledge graph server — auto-reads .claude/knowledge/*.md
 * Run: node .claude/serve.cjs
 * Open: http://localhost:4242
 */
const http = require('http');
const fs   = require('fs');
const path = require('path');

const KNOW    = path.join(__dirname, 'knowledge');
const PORT    = 4242;
const PALETTE = ['#6366f1','#a78bfa','#38bdf8','#34d399','#fb923c','#e879f9','#f59e0b','#64748b','#ec4899'];

function parseGraph() {
  const files = fs.readdirSync(KNOW).filter(f => f.endsWith('.md') && !f.startsWith('_'));
  const nodes = [], linkSet = new Set(), links = [];

  files.forEach((file, i) => {
    const id    = file.replace('.md', '');
    const raw   = fs.readFileSync(path.join(KNOW, file), 'utf8');
    const lines = raw.split('\\n');
    const titleLine = lines.find(l => l.startsWith('# '));
    const label = titleLine ? titleLine.replace(/^# /, '').split(' — ')[0].trim() : id;
    const desc  = lines.find(l => l && !l.startsWith('#') && !l.startsWith('See also')
      && !l.startsWith('|') && !l.startsWith('>') && !l.startsWith('!')
      && l.trim().length > 20) || '';
    nodes.push({ id, label, desc: desc.trim(), color: PALETTE[i % PALETTE.length] });

    const wikiRe = /\\[\\[([^\\]]+)\\]\\]/g;
    let m;
    while ((m = wikiRe.exec(raw)) !== null) {
      const target = m[1].replace('.md', '');
      const key = [id, target].sort().join('::');
      if (!linkSet.has(key) && target !== id) { linkSet.add(key); links.push({ source: id, target }); }
    }
  });

  const ids = new Set(nodes.map(n => n.id));
  return { nodes, links: links.filter(l => ids.has(l.source) && ids.has(l.target)) };
}

http.createServer((req, res) => {
  if (req.url === '/api/graph') {
    res.writeHead(200, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' });
    return res.end(JSON.stringify(parseGraph()));
  }
  const fp = path.resolve(__dirname, req.url === '/' ? 'graph.html' : req.url.slice(1));
  if (!fp.startsWith(__dirname + path.sep)) { res.writeHead(403); return res.end('forbidden'); }
  try {
    const body = fs.readFileSync(fp);
    const mime = fp.endsWith('.html') ? 'text/html' : fp.endsWith('.js') ? 'application/javascript' : 'text/plain';
    res.writeHead(200, { 'Content-Type': mime });
    res.end(body);
  } catch (e) { res.writeHead(404); res.end('not found'); }
}).listen(PORT, () => console.log('  Graph server →  http://localhost:' + PORT));
`);
log('created .claude/serve.cjs');

// ── GRAPH.HTML ────────────────────────────────────────────────────────────────
fs.writeFileSync(path.join(DIR, 'graph.html'), `<!DOCTYPE html>
<html>
<head>
<meta charset="UTF-8">
<title>Knowledge Graph</title>
<style>
*{margin:0;padding:0;box-sizing:border-box}
body{background:#030712;overflow:hidden;font-family:-apple-system,Inter,sans-serif}
#svg{display:block;width:100vw;height:100vh;cursor:grab}
#svg.panning{cursor:grabbing}

/* side panel */
#panel{
  position:fixed;top:0;right:0;bottom:0;width:280px;
  background:rgba(3,7,18,.96);border-left:1px solid rgba(255,255,255,.06);
  transform:translateX(100%);transition:transform .28s cubic-bezier(.16,1,.3,1);
  display:flex;flex-direction:column;padding:28px 20px;gap:0;z-index:10;
}
#panel.open{transform:translateX(0)}
#p-id{font-size:9px;font-weight:700;letter-spacing:.16em;text-transform:uppercase;margin-bottom:6px}
#p-name{font-size:20px;font-weight:700;color:#f8fafc;margin-bottom:12px;line-height:1.2}
#p-desc{font-size:11.5px;color:#475569;line-height:1.75;flex:1;overflow-y:auto}
#p-conn{margin-top:20px;padding-top:16px;border-top:1px solid rgba(255,255,255,.05)}
.sect-lbl{font-size:9px;font-weight:700;letter-spacing:.12em;text-transform:uppercase;color:#1e293b;margin-bottom:8px}
#p-chips{display:flex;flex-wrap:wrap;gap:5px}
.chip{font-size:10px;padding:3px 10px;border-radius:20px;background:rgba(255,255,255,.03);border:1px solid rgba(255,255,255,.07);color:#475569;cursor:pointer;transition:background .15s}
.chip:hover{background:rgba(255,255,255,.07)}
#close{
  position:fixed;top:16px;right:16px;width:28px;height:28px;z-index:20;
  background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.08);
  border-radius:50%;cursor:pointer;display:none;align-items:center;
  justify-content:center;color:rgba(255,255,255,.35);font-size:12px
}
#close.show{display:flex}

/* tooltip */
#tt{
  position:fixed;pointer-events:none;visibility:hidden;z-index:30;
  background:rgba(15,20,35,.95);border:1px solid rgba(255,255,255,.08);
  border-radius:8px;padding:9px 13px;font-size:11.5px;color:#cbd5e1;
  line-height:1.5;max-width:220px;
}
#tt strong{color:#f1f5f9;font-size:12px}

/* brand + hint */
#brand{position:fixed;top:20px;left:22px;font-size:10.5px;font-weight:600;letter-spacing:.14em;text-transform:uppercase;color:rgba(255,255,255,.12);pointer-events:none}
#hint{position:fixed;bottom:20px;left:22px;font-size:10px;color:rgba(255,255,255,.1);pointer-events:none}
#counter{position:fixed;bottom:20px;right:22px;font-size:10px;color:rgba(255,255,255,.1);pointer-events:none}
</style>
</head>
<body>
<svg id="svg">
  <defs>
    <filter id="glow-sm" x="-50%" y="-50%" width="200%" height="200%">
      <feGaussianBlur stdDeviation="3" result="blur"/>
      <feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge>
    </filter>
    <filter id="glow-md" x="-100%" y="-100%" width="300%" height="300%">
      <feGaussianBlur stdDeviation="8" result="blur"/>
      <feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge>
    </filter>
    <filter id="glow-lg" x="-150%" y="-150%" width="400%" height="400%">
      <feGaussianBlur stdDeviation="14" result="blur"/>
      <feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge>
    </filter>
  </defs>
  <g id="root">
    <g id="links-layer"></g>
    <g id="nodes-layer"></g>
  </g>
</svg>
<div id="brand">Knowledge Graph</div>
<div id="hint">scroll to zoom &middot; drag to pan &middot; click node to inspect</div>
<div id="counter"></div>
<div id="panel">
  <div id="p-id"></div>
  <div id="p-name"></div>
  <div id="p-desc"></div>
  <div id="p-conn"><div class="sect-lbl">Connected to</div><div id="p-chips"></div></div>
</div>
<div id="close">&#x2715;</div>
<div id="tt"></div>

<script>
const PALETTE=['#6366f1','#a78bfa','#38bdf8','#34d399','#fb923c','#e879f9','#f59e0b','#64748b','#ec4899','#14b8a6'];
const W=()=>window.innerWidth, H=()=>window.innerHeight;
const svg=document.getElementById('svg');
const root=document.getElementById('svg').querySelector('#root');
const linksL=document.getElementById('links-layer');
const nodesL=document.getElementById('nodes-layer');
const tt=document.getElementById('tt');

const ns='http://www.w3.org/2000/svg';
const mk=(tag,attrs={})=>{const el=document.createElementNS(ns,tag);Object.entries(attrs).forEach(([k,v])=>el.setAttribute(k,v));return el;};

// ── STATE ────────────────────────────────────────────────────────────────────
let NODES=[], LINKS=[], adj={}, byId={};
let selected=null;
let tx=0, ty=0, scale=1;          // viewport transform
let panning=false, px0=0, py0=0;  // pan state
let dragging=null, dx0=0, dy0=0;  // node drag state

// ── PHYSICS ──────────────────────────────────────────────────────────────────
function radius(n){ return Math.max(10, Math.min(36, 8 + Math.sqrt(n.connections||1)*4)); }

function tick(){
  const cx=W()/2, cy=H()/2;
  for(let i=0;i<NODES.length;i++){
    for(let j=i+1;j<NODES.length;j++){
      const a=NODES[i],b=NODES[j];
      const dx=a.x-b.x, dy=a.y-b.y, d2=dx*dx+dy*dy||1;
      const s=3200/d2;
      a.vx+=dx*s; a.vy+=dy*s;
      b.vx-=dx*s; b.vy-=dy*s;
    }
  }
  LINKS.forEach(l=>{
    const a=byId[l.source],b=byId[l.target];if(!a||!b)return;
    const dx=b.x-a.x,dy=b.y-a.y,d=Math.sqrt(dx*dx+dy*dy)||1;
    const f=(d-90)*0.008;
    a.vx+=dx/d*f; a.vy+=dy/d*f;
    b.vx-=dx/d*f; b.vy-=dy/d*f;
  });
  NODES.forEach(n=>{
    if(n===dragging)return;
    n.vx=(n.vx+(cx-n.x)*0.0008)*0.80;
    n.vy=(n.vy+(cy-n.y)*0.0008)*0.80;
    n.x+=n.vx; n.y+=n.vy;
  });
}

// ── SVG ELEMENTS ─────────────────────────────────────────────────────────────
let linkEls={}, nodeEls={};

function buildSVG(){
  while(linksL.firstChild)linksL.removeChild(linksL.firstChild);
  while(nodesL.firstChild)nodesL.removeChild(nodesL.firstChild);
  linkEls={}; nodeEls={};

  LINKS.forEach(l=>{
    const key=l.source+'::'+l.target;
    const line=mk('line',{stroke:'rgba(255,255,255,.12)','stroke-width':'1.5','stroke-linecap':'round'});
    linksL.appendChild(line);
    linkEls[key]=line;
  });

  NODES.forEach(n=>{
    const g=mk('g',{style:'cursor:pointer'});
    const r=radius(n);

    // outer glow circle
    const glow=mk('circle',{r:r*2.2,fill:n.color,opacity:'0.12',filter:'url(#glow-md)'});
    g.appendChild(glow);

    // main circle
    const circ=mk('circle',{r,fill:n.color,filter:'url(#glow-sm)'});
    g.appendChild(circ);

    // inner highlight
    const hi=mk('circle',{r:r*.38,fill:'rgba(255,255,255,.25)',cy:-r*.25});
    g.appendChild(hi);

    // label
    const lbl=mk('text',{
      'text-anchor':'middle',dy:r+14,
      fill:n.color,'font-size':'11','font-weight':'500',
      'font-family':'-apple-system,Inter,sans-serif',
      filter:'url(#glow-sm)'
    });
    lbl.textContent=n.label;
    g.appendChild(lbl);

    // hover / click
    g.addEventListener('mouseenter',e=>showTooltip(e,n));
    g.addEventListener('mousemove',moveTooltip);
    g.addEventListener('mouseleave',hideTooltip);
    g.addEventListener('mousedown',e=>startDrag(e,n));
    g.addEventListener('click',e=>{e.stopPropagation();selectNode(n);});

    nodesL.appendChild(g);
    nodeEls[n.id]={g,glow,circ,lbl,r};
  });
}

// ── RENDER LOOP ──────────────────────────────────────────────────────────────
let raf, frame=0;
function loop(){
  raf=requestAnimationFrame(loop);
  if(frame++%2===0)tick();

  // update link positions
  LINKS.forEach(l=>{
    const a=byId[l.source],b=byId[l.target];if(!a||!b)return;
    const key=l.source+'::'+l.target;
    const el=linkEls[key];if(!el)return;
    el.setAttribute('x1',a.x);el.setAttribute('y1',a.y);
    el.setAttribute('x2',b.x);el.setAttribute('y2',b.y);
  });

  // update node positions
  NODES.forEach(n=>{
    const e=nodeEls[n.id];if(!e)return;
    e.g.setAttribute('transform',\`translate(\${n.x},\${n.y})\`);
  });
}

// ── SELECTION ────────────────────────────────────────────────────────────────
function applySelection(){
  const selSet=selected?new Set([selected.id,...(adj[selected.id]||[])]):null;

  LINKS.forEach(l=>{
    const key=l.source+'::'+l.target;
    const el=linkEls[key];if(!el)return;
    if(!selSet){
      el.setAttribute('stroke','rgba(255,255,255,.12)');
      el.setAttribute('stroke-width','1.5');
      el.setAttribute('stroke-opacity','1');
    } else {
      const active=selSet.has(l.source)&&selSet.has(l.target);
      el.setAttribute('stroke',active?(byId[l.source]?.color||'#6366f1'):'rgba(255,255,255,.04)');
      el.setAttribute('stroke-width',active?'2.5':'1');
      el.setAttribute('stroke-opacity','1');
    }
  });

  NODES.forEach(n=>{
    const e=nodeEls[n.id];if(!e)return;
    const isSel=selected?.id===n.id;
    const isNbr=selSet&&selSet.has(n.id)&&!isSel;
    const isDim=selSet&&!selSet.has(n.id);
    e.circ.setAttribute('opacity',isDim?'0.15':'1');
    e.glow.setAttribute('opacity',isDim?'0.03':isSel?'0.35':isNbr?'0.2':'0.12');
    e.glow.setAttribute('filter',isSel?'url(#glow-lg)':'url(#glow-md)');
    e.circ.setAttribute('filter',isSel?'url(#glow-md)':'url(#glow-sm)');
    e.lbl.setAttribute('opacity',isDim?'0.15':'1');
    e.lbl.setAttribute('font-weight',isSel?'700':'500');
    e.lbl.setAttribute('font-size',isSel?'12':'11');
  });
}

function selectNode(n){
  selected=n;
  applySelection();
  openPanel(n);
}

function clearSelection(){
  selected=null;
  applySelection();
  closePanel();
}

// ── PANEL ────────────────────────────────────────────────────────────────────
function openPanel(n){
  document.getElementById('p-id').textContent=n.id;
  document.getElementById('p-id').style.color=n.color;
  document.getElementById('p-name').textContent=n.label;
  document.getElementById('p-name').style.color=n.color;
  document.getElementById('p-desc').textContent=n.desc||'No description.';
  const chips=document.getElementById('p-chips');
  while(chips.firstChild)chips.removeChild(chips.firstChild);
  (adj[n.id]||[]).forEach(id=>{
    const m=byId[id];if(!m)return;
    const c=document.createElement('span');c.className='chip';c.textContent=m.label;
    c.style.borderColor=m.color+'33';c.style.color=m.color+'bb';
    c.addEventListener('click',()=>selectNode(m));
    chips.appendChild(c);
  });
  document.getElementById('panel').classList.add('open');
  document.getElementById('close').classList.add('show');
}
function closePanel(){
  document.getElementById('panel').classList.remove('open');
  document.getElementById('close').classList.remove('show');
}

// ── TOOLTIP ──────────────────────────────────────────────────────────────────
function showTooltip(e,n){
  tt.innerHTML='<strong>'+n.label+'</strong><br>'+(n.connections||0)+' connection'+(n.connections===1?'':'s');
  tt.style.visibility='visible';
  moveTooltip(e);
}
function moveTooltip(e){
  tt.style.left=(e.clientX+14)+'px';
  tt.style.top=(e.clientY-10)+'px';
}
function hideTooltip(){tt.style.visibility='hidden';}

// ── DRAG ─────────────────────────────────────────────────────────────────────
function startDrag(e,n){
  e.stopPropagation();
  dragging=n;
  const[wx,wy]=screenToWorld(e.clientX,e.clientY);
  dx0=wx-n.x;dy0=wy-n.y;
}

// ── PAN & ZOOM ────────────────────────────────────────────────────────────────
function setTransform(){
  root.setAttribute('transform',\`translate(\${tx},\${ty}) scale(\${scale})\`);
}
function screenToWorld(sx,sy){return[(sx-tx)/scale,(sy-ty)/scale];}

svg.addEventListener('mousedown',e=>{
  if(e.target===svg||e.target===root||e.target.tagName==='g'&&e.target.parentElement===root){
    panning=true;px0=e.clientX-tx;py0=e.clientY-ty;svg.classList.add('panning');
  }
});
window.addEventListener('mousemove',e=>{
  if(dragging){
    const[wx,wy]=screenToWorld(e.clientX,e.clientY);
    dragging.x=wx-dx0;dragging.y=wy-dy0;dragging.vx=0;dragging.vy=0;
  } else if(panning){
    tx=e.clientX-px0;ty=e.clientY-py0;setTransform();
  }
});
window.addEventListener('mouseup',()=>{
  dragging=null;panning=false;svg.classList.remove('panning');
});
svg.addEventListener('click',e=>{
  if(e.target===svg||e.target.tagName==='line')clearSelection();
});
svg.addEventListener('wheel',e=>{
  e.preventDefault();
  const f=e.deltaY<0?1.12:.9;
  const[wx,wy]=screenToWorld(e.clientX,e.clientY);
  scale=Math.max(.08,Math.min(6,scale*f));
  tx=e.clientX-wx*scale;ty=e.clientY-wy*scale;
  setTransform();
},{passive:false});
document.getElementById('close').addEventListener('click',clearSelection);

// ── INIT ─────────────────────────────────────────────────────────────────────
fetch('/api/graph').then(r=>r.json()).then(data=>{
  NODES=data.nodes; LINKS=data.links;
  adj={}; NODES.forEach(n=>adj[n.id]=[]);
  LINKS.forEach(({source,target})=>{
    (adj[source]=adj[source]||[]).push(target);
    (adj[target]=adj[target]||[]).push(source);
  });
  byId={}; NODES.forEach(n=>byId[n.id]=n);

  // connection count drives node size
  NODES.forEach(n=>{ n.connections=(adj[n.id]||[]).length; });

  // initial ring positions
  const cx=W()/2, cy=H()/2;
  NODES.forEach((n,i)=>{
    const a=(i/NODES.length)*Math.PI*2-Math.PI/2;
    const r=140+(i%3)*55;
    n.x=cx+Math.cos(a)*r; n.y=cy+Math.sin(a)*r*.75;
    n.vx=0; n.vy=0;
  });

  buildSVG();
  for(let i=0;i<200;i++)tick();

  // auto-fit: calculate bounding box after warmup so everything is in frame
  const PAD=80;
  let x0=Infinity,y0=Infinity,x1=-Infinity,y1=-Infinity;
  NODES.forEach(n=>{const r=radius(n);x0=Math.min(x0,n.x-r);y0=Math.min(y0,n.y-r);x1=Math.max(x1,n.x+r);y1=Math.max(y1,n.y+r);});
  const gw=x1-x0+PAD*2, gh=y1-y0+PAD*2;
  scale=Math.min((W()-PAD*2)/gw, (H()-PAD*2)/gh, 1.2);
  tx=W()/2-(x0+x1)/2*scale;
  ty=H()/2-(y0+y1)/2*scale;
  setTransform();

  loop();

  document.getElementById('brand').textContent='Knowledge Graph · '+NODES.length+' nodes';
  document.getElementById('counter').textContent=LINKS.length+' connections';
}).catch(()=>{
  const d=document.createElement('div');
  d.style.cssText='position:fixed;top:50%;left:50%;transform:translate(-50%,-50%);color:#475569;font-size:13px;text-align:center;line-height:2.5';
  d.textContent='Run: node .claude/serve.cjs — then refresh';
  document.body.appendChild(d);
});
window.addEventListener('resize',()=>{
  svg.setAttribute('width',W());svg.setAttribute('height',H());
});
</script>
</body>
</html>
`);
log('created .claude/graph.html');

// ── DONE ──────────────────────────────────────────────────────────────────────
console.log(`
  ✓ Done — ${NAME}

  CLAUDE.md
  .claude/
    skills/primer.md        /primer skill
    lessons.md              mistake log
    serve.cjs               graph server
    graph.html              visualization
    knowledge/
      _index.md             + 5 starter nodes

  Next:
    1. Fill in .claude/knowledge/*.md with your project info
    2. node .claude/serve.cjs
    3. Open http://localhost:4242
`);
