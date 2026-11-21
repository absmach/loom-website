// Shared navigation. All interactions and search remain in this browser.
const menu = document.querySelector('.menu-toggle');
const nav = document.querySelector('#navigation');
function closeMenu() {
  menu.setAttribute('aria-expanded', 'false');
  menu.setAttribute('aria-label', 'Open navigation');
  nav.classList.remove('open');
}
menu.addEventListener('click', () => {
  const expanded = menu.getAttribute('aria-expanded') !== 'true';
  menu.setAttribute('aria-expanded', String(expanded));
  menu.setAttribute('aria-label', expanded ? 'Close navigation' : 'Open navigation');
  nav.classList.toggle('open', expanded);
});
nav.addEventListener('click', event => { if (event.target.closest('a')) closeMenu(); });
document.addEventListener('keydown', event => { if (event.key === 'Escape') closeMenu(); });

// Deterministic browser illustration of a custom workflow, not a live Loom Code run.
// It never calls a model, tool, engine, or provider.
const demo = document.querySelector('#workflow-demo');
if (demo) {
  const nodes = [...demo.querySelectorAll('[data-node]')];
  const bars = [...demo.querySelectorAll('[data-bar]')];
  const edges = [...demo.querySelectorAll('[data-edge]')];
  const graph = demo.querySelector('.wf-graph');
  const runButton = demo.querySelector('#run-demo');
  const resetButton = demo.querySelector('#reset-demo');
  const status = demo.querySelector('#demo-status');
  const records = new Map();
  const latest = {};
  const nodeState = {};
  let state = 'ready';
  let generation = 0;
  let selected = 'plan';
  let selectedBar = 'plan';
  let pending = null;
  let currentMessage = '';
  const stepBars = {plan:'plan', build:'build', validate:'fail', review:'review-first', approve:'approve'};
  const details = {
    plan: ['Plan the change', 'A small, reviewable scope for the agent.', 'plan.md retained'],
    build: ['The first candidate', 'A focused change in its own worktree.', 'Candidate v1 retained'],
    repair: ['Repair with evidence', 'Normalize whitespace, then check the new candidate.', 'Repair 1 of 2 · candidate v2'],
    fail: ['A check catches it', 'The whitespace case fails. Keep the result for repair.', 'Failed result retained'],
    validate: ['Check the repair', 'Run the same checks against candidate v2.', 'Passed · first failure retained'],
    'review-first': ['Review candidate v1', 'Inspect the diff while the behavior checks run.', 'Review bound to candidate v1'],
    review: ['Review the new diff', 'A new candidate gets a fresh review.', 'Review bound to candidate v2'],
    approve: ['Your final decision', 'Approve this candidate with its checks and review.', 'Human approval required']
  };
  const tool = text => `<div class="wf-tool"><svg class="icon" aria-hidden="true"><use href="#terminal"/></svg><span>${text}</span></div>`;
  const box = (title, body, tag = '') => `<div class="wf-evidence-box"><div class="wf-evidence-title">${title}<span>${tag}</span></div>${body}</div>`;
  function evidence(id) {
    if (id === 'plan') return box('plan.md', '<ul class="wf-checklist"><li>Add a search endpoint</li><li>Match case-insensitively</li><li>Cover empty & spaced queries</li></ul>') + tool('MCP · repository.read');
    if (id === 'build' || id === 'repair') {
      const repairing = id === 'repair';
      return box('search.py', `<pre class="wf-code"><code><span class="${repairing ? 'remove' : ''}">${repairing ? '− ' : '  '}query = query.lower()</span>${repairing ? '<span class="add">+ query = query.strip().lower()</span>' : ''}\n  return [item for item in items\n    if query in item.name.lower()]</code></pre>`, repairing ? 'v2' : 'v1') + tool('MCP · repository.apply_patch');
    }
    if (id === 'fail' || id === 'validate') {
      const failed = id === 'fail';
      return box('search tests', `<div class="wf-check-result ${failed ? 'failed' : ''}"><strong>${failed ? '4 passed · 1 failed' : '5 passed · 0 failed'}</strong><span>${failed ? '×' : '✓'} trims whitespace</span><span class="wf-dim">query: "  loom  "</span><span>expected: ["Loom"]</span><span>received: ${failed ? '[]' : '["Loom"]'}</span></div>`, failed ? 'v1' : 'v2') + tool('MCP · checks.run');
    }
    if (id === 'review-first' || id === 'review') return box('review.md', `<div class="wf-review-note">${id === 'review' ? 'Whitespace normalization is included. The change stays within the requested scope.' : 'Case-insensitive matching is in place. Behavior checks will determine whether this candidate can proceed.'}</div><ul class="wf-checklist"><li>Focused diff</li><li>No unrelated changes</li></ul>`, id === 'review' ? 'v2' : 'v1') + tool('Model API · review agent');
    const ready = state === 'approval' || state === 'complete';
    return box('candidate v2', `<div class="wf-candidate-count">1<span>file changed</span></div><ul class="wf-checklist"><li>${ready ? '5 behavior checks passed' : 'Requires passing checks'}</li><li>${ready ? 'Review attached to v2' : 'Requires candidate review'}</li><li>${state === 'complete' ? 'Your approval recorded' : 'Your approval required'}</li></ul>`) + tool('Decision bound to this candidate');
  }
  function renderInspection() {
    const id = selectedBar;
    const detail = details[id];
    nodes.forEach(node => {
      const active = node.dataset.node === selected;
      node.classList.toggle('selected', active);
      node.setAttribute('aria-pressed', String(active));
    });
    bars.forEach(bar => {
      const active = bar.dataset.bar === id;
      bar.classList.toggle('selected', active);
      bar.setAttribute('aria-pressed', String(active));
    });
    demo.querySelector('#inspector-title').textContent = detail[0];
    demo.querySelector('#inspector-description').textContent = detail[1];
    const record = records.get(id);
    demo.querySelector('#wf-inspector-state').textContent = record === 'running' ? (state === 'paused' ? 'Paused' : 'In progress') : record === 'waiting' ? 'Waiting for you' : record ? 'Recorded' : 'Preview';
    demo.querySelector('#inspector-value').textContent = !record ? 'Example artifact · not executed' : record === 'running' ? 'Attempt in progress' : (id === 'approve' && state === 'complete') ? 'Approval recorded · history retained' : detail[2];
    demo.querySelector('#wf-evidence').innerHTML = evidence(id);
  }
  function inspect(id, bar) {
    selected = id;
    selectedBar = bar || latest[id] || stepBars[id];
    renderInspection();
  }
  function setState(next) {
    state = next;
    demo.dataset.state = next;
    demo.querySelector('#wf-run-state').textContent = {ready:'Ready to run',running:'Running',paused:'Paused',approval:'Awaiting approval',complete:'Approved'}[next];
    runButton.textContent = {ready:'Run example',running:'Pause',paused:'Resume',approval:'Approve change',complete:'Replay example'}[next];
  }
  function setNode(id, value, label, artifact) {
    const node = nodes.find(item => item.dataset.node === id);
    node.classList.remove('active','complete','failed','waiting');
    if (value) node.classList.add(value);
    nodeState[id] = value;
    node.querySelector('.wf-node-status').textContent = label;
    if (artifact) node.querySelector('.wf-artifact').textContent = artifact;
    demo.querySelector('#wf-progress').textContent = `${Object.values(nodeState).filter(v => v === 'complete').length} / 5 stages complete`;
  }
  function recordBar(id, value) {
    records.set(id, value);
    const bar = bars.find(item => item.dataset.bar === id);
    bar.classList.add('visible');
    bar.classList.toggle('running', value === 'running');
    latest[bar.dataset.inspect] = id;
  }
  function flow(names) {
    edges.forEach(edge => edge.classList.toggle('flow', names.includes(edge.dataset.edge)));
  }
  function done(names) { edges.filter(edge => names.includes(edge.dataset.edge)).forEach(edge => edge.classList.add('done')); }
  function say(text) { currentMessage = text; status.textContent = text; }
  function armDelay() {
    const delay = pending;
    delay.started = performance.now();
    delay.timer = setTimeout(() => { pending = null; delay.resolve(); }, delay.remaining);
  }
  function wait(ms) { return new Promise(resolve => { pending = {remaining:ms,resolve}; armDelay(); }); }
  function pause() {
    if (state !== 'running') return;
    setState('paused');
    if (pending) {
      clearTimeout(pending.timer);
      pending.remaining = Math.max(0, pending.remaining - (performance.now() - pending.started));
    }
    status.textContent = 'Paused. Explore the evidence, then resume.';
    renderInspection();
  }
  function reset() {
    generation++;
    if (pending) { clearTimeout(pending.timer); pending.resolve(); pending = null; }
    setState('ready');
    records.clear();
    Object.keys(latest).forEach(key => delete latest[key]);
    Object.keys(nodeState).forEach(key => delete nodeState[key]);
    const artifacts = {plan:'plan.md',build:'search.py',validate:'test results',review:'review.md',approve:'candidate v2'};
    nodes.forEach(node => setNode(node.dataset.node, '', node.dataset.node === 'plan' ? 'Ready' : 'Queued', artifacts[node.dataset.node]));
    bars.forEach(bar => bar.classList.remove('visible','running','selected'));
    edges.forEach(edge => edge.classList.remove('flow','done','engaged'));
    demo.classList.remove('has-repair');
    demo.querySelector('#wf-loop-text').textContent = 'Bounded repair';
    resetButton.hidden = true;
    say('One failed check. One repair. Your final decision.');
    inspect('plan');
  }
  async function play() {
    reset();
    const run = generation;
    setState('running');
    resetButton.hidden = false;
    const stages = [
      {ms:1500,start(){setNode('plan','active','Planning');recordBar('plan','running');inspect('plan');say('Planning a focused change and the checks it needs.');},end(){setNode('plan','complete','Planned');recordBar('plan','complete');}},
      {ms:1900,start(){flow(['plan-build']);setNode('build','active','Building');recordBar('build','running');inspect('build');say('Building candidate v1 in a dedicated worktree.');},end(){done(['plan-build']);setNode('build','complete','Built','search.py · v1');recordBar('build','complete');}},
      {ms:2000,start(){flow(['build-validate','build-review']);setNode('validate','active','Testing');setNode('review','active','Reviewing');recordBar('fail','running');recordBar('review-first','running');inspect('validate');say('Tests and review run in parallel against the same candidate.');},end(){done(['build-validate','build-review']);setNode('validate','failed','1 failed','4 passed · 1 failed');setNode('review','complete','Reviewed v1');recordBar('fail','failed');recordBar('review-first','complete');flow([]);inspect('validate');say('The whitespace test failed. Its evidence goes back to the builder.');}},
      {ms:1000,start(){demo.classList.add('has-repair');edges.find(edge => edge.dataset.edge === 'repair').classList.add('engaged');},end(){}},
      {ms:1900,start(){flow(['repair']);setNode('build','active','Repairing','search.py · v2');setNode('review','','Recheck needed');recordBar('repair','running');demo.querySelector('#wf-loop-text').textContent = 'Repair 1 of 2';inspect('build');say('Repair 1 of 2: normalize whitespace. The first candidate stays in history.');},end(){setNode('build','complete','Repaired','search.py · v2');recordBar('repair','complete');}},
      {ms:2100,start(){flow(['build-validate','build-review']);setNode('validate','active','Retesting');setNode('review','active','Reviewing v2');recordBar('validate','running');recordBar('review','running');inspect('validate');say('Both checks run again for candidate v2. Earlier results stay inspectable.');},end(){setNode('validate','complete','5 passed','5 passed · 0 failed');setNode('review','complete','Reviewed v2','review.md · v2');recordBar('validate','complete');recordBar('review','complete');}},
    ];
    for (const stage of stages) {
      if (generation !== run) return;
      stage.start();
      await wait(stage.ms);
      if (generation !== run) return;
      stage.end();
      renderInspection();
    }
    flow([]);
    done(['validate-approve','review-approve']);
    setState('approval');
    setNode('approve','waiting','Your decision');
    recordBar('approve','waiting');
    inspect('approve');
    say('Candidate v2 is ready. Review its evidence, then approve the example.');
  }
  const scrollTo = target => {
    if (matchMedia('(max-width:899px)').matches) target.scrollIntoView({block:'start',behavior:matchMedia('(prefers-reduced-motion:reduce)').matches ? 'instant' : 'smooth'});
  };
  function userInspect(id, bar) {
    pause();
    inspect(id, bar);
    scrollTo(demo.querySelector('.wf-inspector'));
  }
  nodes.forEach(node => node.addEventListener('click', () => userInspect(node.dataset.node)));
  bars.forEach(bar => bar.addEventListener('click', () => userInspect(bar.dataset.inspect, bar.dataset.bar)));
  resetButton.addEventListener('click', reset);
  function framePlayback() {
    const bounds = demo.getBoundingClientRect();
    const headerHeight = document.querySelector('.site-header').getBoundingClientRect().height;
    if (innerWidth >= 900) {
      if (bounds.top < headerHeight || bounds.bottom > innerHeight) window.scrollTo({top:window.scrollY + bounds.top - headerHeight - 12,behavior:matchMedia('(prefers-reduced-motion:reduce)').matches ? 'instant' : 'smooth'});
    } else scrollTo(demo.querySelector('.wf-canvas'));
  }
  function controlPlayback() {
    if (state === 'running') return pause();
    if (state === 'paused') {
      setState('running');
      status.textContent = currentMessage;
      renderInspection();
      if (pending) armDelay();
      framePlayback();
      return;
    }
    if (state === 'approval') {
      setState('complete');
      recordBar('approve','complete');
      setNode('approve','complete','Approved');
      inspect('approve');
      say('Approved. The example is complete; every attempt and decision stays visible.');
      return;
    }
    play();
    framePlayback();
  }
  runButton.addEventListener('click', controlPlayback);
  // Route connections from the actual card positions, including the stacked mobile layout.
  function drawConnections() {
    const bounds = graph.getBoundingClientRect();
    const vertical = matchMedia('(max-width:700px)').matches;
    const rects = Object.fromEntries(nodes.map(node => {
      const r = node.getBoundingClientRect();
      return [node.dataset.node,{x:r.x-bounds.x,y:r.y-bounds.y,w:r.width,h:r.height}];
    }));
    edges.forEach(edge => {
      if (edge.dataset.edge === 'repair') {
        const a = rects.validate, b = rects.build;
        if (vertical) {
          const y1 = a.y + a.h/2, y2 = b.y + b.h/2;
          edge.setAttribute('d', `M ${a.x-3} ${y1} H 15 Q 8 ${y1} 8 ${y1-7} V ${y2+7} Q 8 ${y2} 15 ${y2} H ${b.x-4}`);
        } else {
          const x = a.x-16, y = bounds.height-35, bx = b.x+b.w/2;
          edge.setAttribute('d', `M ${a.x-3} ${a.y+a.h/2} H ${x+6} Q ${x} ${a.y+a.h/2} ${x} ${a.y+a.h/2+6} V ${y-10} Q ${x} ${y} ${x-10} ${y} H ${bx+10} Q ${bx} ${y} ${bx} ${y-10} V ${b.y+b.h+4}`);
        }
        return;
      }
      const [from,to] = edge.dataset.edge.split('-');
      const a = rects[from], b = rects[to];
      const sx = vertical ? a.x+a.w/2 : a.x+a.w+3;
      const sy = vertical ? a.y+a.h+3 : a.y+a.h/2;
      const tx = vertical ? b.x+b.w/2 : b.x-4;
      const ty = vertical ? b.y-4 : b.y+b.h/2;
      edge.setAttribute('d', vertical ? `M ${sx} ${sy} C ${sx} ${(sy+ty)/2}, ${tx} ${(sy+ty)/2}, ${tx} ${ty}` : `M ${sx} ${sy} C ${(sx+tx)/2} ${sy}, ${(sx+tx)/2} ${ty}, ${tx} ${ty}`);
    });
  }
  new ResizeObserver(drawConnections).observe(graph);
  document.fonts.ready.then(drawConnections);
  reset();
}

// Copy visible examples, with a selection fallback on non-secure origins.
function bindCopy(button, code) {
  let resetTimer;
  button.addEventListener('click', async () => {
    clearTimeout(resetTimer);
    const text = code.textContent;
    try {
      await navigator.clipboard.writeText(text);
      button.textContent = 'Copied';
    } catch {
      const range = document.createRange();
      range.selectNodeContents(code);
      window.getSelection().removeAllRanges();
      window.getSelection().addRange(range);
      button.textContent = 'Selected';
      button.setAttribute('aria-label', 'Code selected. Use your browser copy command.');
    }
    resetTimer = setTimeout(() => { button.textContent = 'Copy'; button.setAttribute('aria-label', 'Copy code'); }, 2200);
  });
}
document.querySelectorAll('.code-example').forEach(example => bindCopy(example.querySelector('.copy-code'), example.querySelector('code')));
document.querySelectorAll('.prose pre').forEach(pre => {
  const code = pre.querySelector('code');
  if (!code) return;
  const button = document.createElement('button');
  button.className = 'copy-code';
  button.textContent = 'Copy';
  button.setAttribute('aria-label', 'Copy code');
  pre.prepend(button);
  bindCopy(button, code);
});

const docsMenu = document.querySelector('.docs-menu');
const docsNavigation = document.querySelector('#docs-navigation');
if (docsMenu) {
  const closeDocsMenu = () => { docsMenu.setAttribute('aria-expanded', 'false'); docsNavigation.classList.remove('open'); };
  docsMenu.addEventListener('click', () => {
    const expanded = docsMenu.getAttribute('aria-expanded') !== 'true';
    docsMenu.setAttribute('aria-expanded', String(expanded));
    docsNavigation.classList.toggle('open', expanded);
  });
  document.addEventListener('keydown', event => { if (event.key === 'Escape') closeDocsMenu(); });
  document.addEventListener('click', event => { if (!docsNavigation.contains(event.target) && !docsMenu.contains(event.target)) closeDocsMenu(); });
}

const searchDialog = document.querySelector('#docs-search');
if (searchDialog) {
  const input = searchDialog.querySelector('#docs-query');
  const results = searchDialog.querySelector('#search-results');
  let index;
  let pending;
  function message(text) {
    const paragraph = document.createElement('p');
    paragraph.textContent = text;
    results.replaceChildren(paragraph);
  }
  function renderSearch() {
    if (!index) return;
    const query = input.value.trim().toLowerCase();
    if (!query) { message('Search guides, concepts, and API references.'); return; }
    const terms = query.split(/\s+/).filter(Boolean);
    const scored = index.map(item => {
      const title = item.title.toLowerCase();
      const section = item.section.toLowerCase();
      const body = item.text.toLowerCase();
      if (!terms.every(term => (title + ' ' + section + ' ' + body).includes(term))) return {item, score:0};
      const score = terms.reduce((sum, term) => sum + (title.includes(term) ? 10 : 0) + (section.includes(term) ? 8 : 0) + (body.includes(term) ? 1 : 0), 0);
      return {item, score};
    }).filter(result => result.score > 0).sort((a,b) => b.score-a.score).slice(0,12);
    if (!scored.length) { message(`No results for “${input.value.trim()}”. Try a concept such as workflow, approval, or worker.`); return; }
    results.replaceChildren();
    scored.forEach(({item}) => {
      const link = document.createElement('a');
      link.href = item.url;
      const title = document.createElement('strong');
      title.textContent = item.section === 'Overview' ? item.title : item.section;
      const parent = document.createElement('small');
      parent.textContent = item.title;
      const excerpt = document.createElement('p');
      const match = item.text.toLowerCase().indexOf(terms[0]);
      const start = Math.max(0, match - 60);
      excerpt.textContent = (start ? '…' : '') + item.text.slice(start, start + 170).trim() + '…';
      link.append(title, parent, excerpt);
      link.addEventListener('click', () => searchDialog.close());
      results.append(link);
    });
  }
  async function openSearch() {
    if (!searchDialog.open) searchDialog.showModal();
    input.focus();
    if (!index) {
      message('Loading local documentation index…');
      try {
        pending ||= fetch('/docs/search-index.json').then(response => { if (!response.ok) throw new Error('Index unavailable'); return response.json(); });
        index = await pending;
      } catch {
        pending = undefined;
        message('Search is unavailable. Close this window and use the documentation navigation.');
        return;
      }
    }
    renderSearch();
  }
  document.querySelectorAll('.search-open').forEach(button => button.addEventListener('click', openSearch));
  searchDialog.querySelector('.search-close').addEventListener('click', () => searchDialog.close());
  searchDialog.addEventListener('click', event => { if (event.target === searchDialog) { const rect=searchDialog.getBoundingClientRect(); if(event.clientX<rect.left || event.clientX>rect.right || event.clientY<rect.top || event.clientY>rect.bottom) searchDialog.close(); } });
  input.addEventListener('input', renderSearch);
  input.addEventListener('keydown', event => { if(event.key === 'ArrowDown') { event.preventDefault(); results.querySelector('a')?.focus(); } if(event.key === 'Enter') { const first=results.querySelector('a'); if(first) first.click(); } });
  document.addEventListener('keydown', event => { if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') { event.preventDefault(); openSearch(); } });
}

const systemMap = document.querySelector('.system-map');
if (systemMap) {
  const captions = {
    overview: 'Your application owns identity, providers, and tools. Loom coordinates execution and retains its history.',
    execution: 'API and MCP requests enter Loom. Your workers claim admitted work, call providers and tools, and return results.',
    control: 'Your host authenticates approvals. Loom binds decisions to candidates and retains durable state and execution evidence.'
  };
  systemMap.querySelectorAll('[data-system-view]').forEach(button => {
    button.addEventListener('click', () => {
      systemMap.dataset.focus = button.dataset.systemView;
      systemMap.querySelectorAll('[data-system-view]').forEach(item => item.setAttribute('aria-pressed', String(item === button)));
      systemMap.querySelector('#system-caption').textContent = captions[button.dataset.systemView];
    });
  });
  const canvas = systemMap.querySelector('.system-canvas');
  const paths = systemMap.querySelector('.system-paths');
  const svgNS = 'http://www.w3.org/2000/svg';
  function drawSystemConnections() {
    const bounds = canvas.getBoundingClientRect();
    if (!bounds.width) return;
    const stacked = window.matchMedia('(max-width:900px)').matches;
    const narrow = window.matchMedia('(max-width:600px)').matches;
    const rect = id => {
      const box = document.getElementById(`system-${id}`).getBoundingClientRect();
      return {x:box.left-bounds.left, y:box.top-bounds.top, w:box.width, h:box.height};
    };
    const point = (box, side, position=.5) => side === 'left' ? [box.x, box.y+box.h*position] : side === 'right' ? [box.x+box.w,box.y+box.h*position] : side === 'top' ? [box.x+box.w*position,box.y] : [box.x+box.w*position,box.y+box.h];
    const fragment = document.createDocumentFragment();
    const add = (d, group='execution') => {
      const path = document.createElementNS(svgNS,'path');
      path.setAttribute('d',d);
      path.dataset.systemPath = group;
      fragment.append(path);
    };
    const curve = (from,to,vertical=false,group='execution') => {
      const midpoint = vertical ? (from[1]+to[1])/2 : (from[0]+to[0])/2;
      add(vertical ? `M${from} C${from[0]},${midpoint} ${to[0]},${midpoint} ${to}` : `M${from} C${midpoint},${from[1]} ${midpoint},${to[1]} ${to}`,group);
    };
    const core = rect('core');
    const workers = rect('workers');
    ['app','agent','human'].forEach((name,index) => {
      const input = rect(name);
      const group = name === 'human' ? 'control' : 'execution';
      if (narrow) {
        const start = point(input,'right');
        const end = point(core,'top',.3+index*.2);
        const rail = bounds.width-10-index*4;
        const bend = core.y-16-index*6;
        add(`M${start} H${rail} V${bend} H${end[0]} V${end[1]}`,group);
      } else curve(point(input,stacked?'bottom':'right'),point(core,stacked?'top':'left',stacked?.2+index*.3:.25+index*.25),stacked,group);
    });
    curve(point(core,stacked?'bottom':'right',.35),point(workers,stacked?'top':'left',.35),stacked);
    curve(point(workers,stacked?'top':'left',.65),point(core,stacked?'bottom':'right',.65),stacked);
    ['models','tools'].forEach((name,index) => curve(point(workers,'bottom',index?.75:.25),point(rect(name),'top'),true));
    ['store','evidence'].forEach((name,index) => {
      const target = rect(name);
      if (stacked) {
        const start = point(core,index?'right':'left',.8);
        const end = point(target,index?'right':'left');
        const rail = index ? bounds.width-9 : 9;
        add(`M${start} H${rail} V${end[1]} H${end[0]}`,'control');
      } else curve(point(core,'bottom',index?.7:.3),point(target,'top'),true,'control');
    });
    paths.replaceChildren(fragment);
  }
  let drawFrame;
  const queueSystemDraw = () => {
    cancelAnimationFrame(drawFrame);
    drawFrame = requestAnimationFrame(drawSystemConnections);
  };
  new ResizeObserver(queueSystemDraw).observe(canvas);
  document.fonts.ready.then(queueSystemDraw);
  queueSystemDraw();
}

const captureLinks = document.querySelectorAll('.capture-open');
if (captureLinks.length) {
  const dialog = document.createElement('dialog');
  dialog.className = 'capture-dialog';
  dialog.setAttribute('aria-labelledby', 'capture-title');
  dialog.innerHTML = '<div class="capture-dialog-header"><h2 id="capture-title"></h2><button type="button" class="capture-zoom" aria-pressed="false">Full size</button><button type="button" class="capture-close" aria-label="Close screenshot">Close · Esc</button></div><div class="capture-dialog-body"><img alt=""></div>';
  document.body.append(dialog);
  const picture = dialog.querySelector('img');
  const zoom = dialog.querySelector('.capture-zoom');
  const scroller = dialog.querySelector('.capture-dialog-body');
  let opener;
  function setZoom(enabled) {
    dialog.dataset.zoom = String(enabled);
    zoom.setAttribute('aria-pressed', String(enabled));
    zoom.textContent = enabled ? 'Fit to window' : 'Full size';
    scroller.scrollTo(0, 0);
  }
  captureLinks.forEach(link => link.addEventListener('click', event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    opener = link;
    const thumbnail = link.querySelector('img');
    picture.src = link.href;
    picture.alt = thumbnail.alt;
    dialog.style.setProperty('--capture-width', (link.dataset.captureWidth || thumbnail.width) + 'px');
    dialog.querySelector('#capture-title').textContent = link.dataset.caption || thumbnail.alt;
    setZoom(false);
    dialog.showModal();
    document.body.classList.add('capture-dialog-open');
    dialog.querySelector('.capture-close').focus();
  }));
  zoom.addEventListener('click', () => setZoom(dialog.dataset.zoom !== 'true'));
  dialog.querySelector('.capture-close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return;
    const box = dialog.getBoundingClientRect();
    if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) dialog.close();
  });
  dialog.addEventListener('close', () => {
    document.body.classList.remove('capture-dialog-open');
    opener?.focus({preventScroll:true});
  });
}
