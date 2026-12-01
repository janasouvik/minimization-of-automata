// ════════════════════════════════════════════════════════════
// data.js
// ════════════════════════════════════════════════════════════

// ── Sample Data & File Operations ──────────────────────────────
// ─────────────────────────────────────────────────────────────
// EXAMPLES
// ─────────────────────────────────────────────────────────────
const EXAMPLES = {
  1: {
    states: 'q0, q1, q2, q3, q4',
    alpha: 'a, b',
    trans: 'q0,a=q1\nq0,b=q2\nq1,a=q0\nq1,b=q3\nq2,a=q4\nq2,b=q0\nq3,a=q2\nq3,b=q4\nq4,a=q3\nq4,b=q1',
    start: 'q0',
    accept: 'q1, q2'
  },
  2: {
    states: 'a, b, c, d',
    alpha: '0, 1',
    trans: 'a,0=b\na,1=c\nb,0=a\nb,1=d\nc,0=d\nc,1=a\nd,0=c\nd,1=b',
    start: 'a',
    accept: 'a, d'
  },
  3: {
    states: 'q0, q1, q2, q3, q4, q5',
    alpha: 'a, b',
    trans: 'q0,a=q1\nq0,b=q3\nq1,a=q0\nq1,b=q2\nq2,a=q5\nq2,b=q4\nq3,a=q4\nq3,b=q5\nq4,a=q3\nq4,b=q0\nq5,a=q2\nq5,b=q1',
    start: 'q0',
    accept: 'q1, q2, q3'
  },
  4: {
    states: 'p, q, r, s, t, u',
    alpha: '0, 1',
    trans: 'p,0=q\np,1=u\nq,0=r\nq,1=t\nr,0=r\nr,1=r\ns,0=t\ns,1=u\nt,0=t\nt,1=t\nu,0=u\nu,1=u',
    start: 'p',
    accept: 'r, t, u'
  }
};

function loadExample(n) {
  const e = EXAMPLES[n];
  document.getElementById('inp-states').value = e.states;
  document.getElementById('inp-alpha').value = e.alpha;
  document.getElementById('inp-trans').value = e.trans;
  document.getElementById('inp-start').value = e.start;
  document.getElementById('inp-accept').value = e.accept;
}

function loadFile(event) {
  const file = event.target.files[0];
  if (!file) return;
  const r = new FileReader();
  r.onload = e => {
    try {
      if (file.name.toLowerCase().endsWith('.jff')) {
        const { dfa, meta } = parseJFLAP(e.target.result);
        const fields = dfaToFormFields(dfa);
        document.getElementById('inp-states').value = fields.states;
        document.getElementById('inp-alpha').value = fields.alpha;
        document.getElementById('inp-start').value = fields.start;
        document.getElementById('inp-accept').value = fields.accept;
        document.getElementById('inp-trans').value = fields.trans;
        const note = meta.addedDeadState
          ? `\nNote: Completed ${meta.completedTransitions} missing transition(s) using trap state "${meta.deadStateName}".`
          : '';
        alert('✓ JFLAP DFA loaded successfully: ' + file.name + note);
      } else {
        const dfa = JSON.parse(e.target.result);
        if (!dfa.states || !dfa.alphabet || !dfa.startState || !dfa.acceptStates || !dfa.transitions)
          throw new Error('Missing required fields: states, alphabet, startState, acceptStates, transitions');
        document.getElementById('inp-states').value = dfa.states.join(', ');
        document.getElementById('inp-alpha').value = dfa.alphabet.join(', ');
        document.getElementById('inp-start').value = dfa.startState;
        document.getElementById('inp-accept').value = dfa.acceptStates.join(', ');
        const lines = [];
        for (const st in dfa.transitions)
          for (const sym in dfa.transitions[st])
            lines.push(`${st},${sym}=${dfa.transitions[st][sym]}`);
        document.getElementById('inp-trans').value = lines.join('\n');
        alert('✓ DFA loaded successfully: ' + file.name);
      }
    } catch (err) { alert('Failed to load file: ' + err.message); }
    event.target.value = '';
  };
  r.onerror = () => { alert('Failed to read file.'); event.target.value = ''; };
  r.readAsText(file);
}

function downloadSampleJSON() {
  const sample = {
    states: ['q0', 'q1', 'q2', 'q3'],
    alphabet: ['a', 'b'],
    startState: 'q0',
    acceptStates: ['q2', 'q3'],
    transitions: {
      q0: { 'a': 'q1', 'b': 'q0' },
      q1: { 'a': 'q2', 'b': 'q0' },
      q2: { 'a': 'q2', 'b': 'q3' },
      q3: { 'a': 'q2', 'b': 'q0' }
    }
  };
  const blob = new Blob([JSON.stringify(sample, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = Object.assign(document.createElement('a'), { href: url, download: 'sample_dfa.json' });
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

// ─────────────────────────────────────────────────────────────
// TABS
// ─────────────────────────────────────────────────────────────


// ════════════════════════════════════════════════════════════
// algorithm.js
// ════════════════════════════════════════════════════════════

// ── DFA Parsing & Minimization Algorithm ──────────────────────
function parseDFA() {
  if (typeof parseStrictDFA === 'function') {
    return parseStrictDFA({
      statesText: document.getElementById('inp-states').value,
      alphaText: document.getElementById('inp-alpha').value,
      transText: document.getElementById('inp-trans').value,
      startText: document.getElementById('inp-start').value,
      acceptText: document.getElementById('inp-accept').value,
      label: 'DFA'
    });
  }

  const states = document.getElementById('inp-states').value.split(',').map(s => s.trim()).filter(Boolean);
  const alpha = document.getElementById('inp-alpha').value.split(',').map(s => s.trim()).filter(Boolean);
  const start = document.getElementById('inp-start').value.trim();
  const accept = document.getElementById('inp-accept').value.split(',').map(s => s.trim()).filter(Boolean);

  if (!states.length) throw new Error('State list is empty');
  if (!alpha.length) throw new Error('Alphabet is empty');
  if (!start) throw new Error('Initial state is not specified');
  if (!states.includes(start)) throw new Error(`Initial state "${start}" is not in the state list`);
  for (const a of accept)
    if (!states.includes(a)) throw new Error(`Accept state "${a}" is not in the state list`);

  const transitions = {};
  states.forEach(s => { transitions[s] = {}; });

  for (const line of document.getElementById('inp-trans').value.trim().split('\n')) {
    if (!line.trim()) continue;
    const m = line.match(/^([^,]+),([^=]+)=(.+)$/);
    if (!m) throw new Error(`Invalid transition format: "${line}"\nExpected: state,symbol=target`);
    const [, from, sym, to] = m.map(x => x.trim());
    if (!states.includes(from)) throw new Error(`Undefined source state: "${from}"`);
    if (!states.includes(to)) throw new Error(`Undefined target state: "${to}"`);
    if (!alpha.includes(sym)) throw new Error(`Undefined symbol: "${sym}"`);
    transitions[from][sym] = to;
  }

  return { states, alpha, startState: start, acceptStates: accept, transitions };
}

// ─────────────────────────────────────────────────────────────
// REACHABILITY (BFS)
// ─────────────────────────────────────────────────────────────
function reachableStates(dfa) {
  const visited = new Set([dfa.startState]);
  const queue = [dfa.startState];
  while (queue.length) {
    const s = queue.shift();
    for (const sym of dfa.alpha) {
      const t = dfa.transitions[s]?.[sym];
      if (t && !visited.has(t)) { visited.add(t); queue.push(t); }
    }
  }
  return visited;
}

// ─────────────────────────────────────────────────────────────
// TABLE FILLING MINIMIZATION
// ─────────────────────────────────────────────────────────────
function tableFillingMinimize(dfa) {
  const { states, alpha, acceptStates, transitions } = dfa;
  const n = states.length;
  const steps = [];

  const key = (i, j) => i < j ? `${i},${j}` : `${j},${i}`;
  const table = {};
  for (let i = 0; i < n; i++)
    for (let j = i + 1; j < n; j++)
      table[key(i, j)] = null;

  // Step 1 — Base marking
  steps.push({ type: 'init', text: 'Initializing table — all state pairs are initially assumed equivalent.' });
  const initPairs = [];
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      const iF = acceptStates.includes(states[i]);
      const jF = acceptStates.includes(states[j]);
      if (iF !== jF) { table[key(i, j)] = true; initPairs.push(`(${states[i]}, ${states[j]})`); }
    }
  }
  steps.push({ type: 'base', text: `Base marking: marked ${initPairs.length} pair(s) where one state is accepting and the other is non-accepting.`, pairs: initPairs });

  // Step 2 — Propagation
  let changed = true, iter = 0;
  while (changed) {
    changed = false; iter++;
    const iterPairs = [];
    for (let i = 0; i < n; i++) {
      for (let j = i + 1; j < n; j++) {
        if (table[key(i, j)] !== null) continue;
        for (const sym of alpha) {
          const ti = transitions[states[i]]?.[sym];
          const tj = transitions[states[j]]?.[sym];
          if (!ti || !tj || ti === tj) continue;
          const ii = states.indexOf(ti), ij = states.indexOf(tj);
          if (ii === ij) continue;
          if (table[key(ii, ij)] === true) {
            table[key(i, j)] = true; changed = true;
            iterPairs.push({ pair: `(${states[i]}, ${states[j]})`, sym, via: `(${ti}, ${tj})` });
            break;
          }
        }
      }
    }
    if (iterPairs.length)
      steps.push({ type: 'iter', iter, text: `Iteration ${iter}: marked ${iterPairs.length} new pair(s).`, pairs: iterPairs });
  }

  // Equivalent pairs
  const eqvPairs = [];
  for (let i = 0; i < n; i++)
    for (let j = i + 1; j < n; j++)
      if (table[key(i, j)] === null) { table[key(i, j)] = false; eqvPairs.push([states[i], states[j]]); }

  steps.push({
    type: 'equiv',
    text: eqvPairs.length
      ? `Equivalent pairs: ${eqvPairs.map(p => `(${p[0]}, ${p[1]})`).join(', ')}`
      : 'No equivalent pairs found — the DFA is already minimal.'
  });

  // Union-Find
  const parent = {};
  states.forEach(s => parent[s] = s);
  const find = x => parent[x] === x ? x : (parent[x] = find(parent[x]));
  const union = (x, y) => { parent[find(x)] = find(y); };
  for (const [a, b] of eqvPairs) union(a, b);

  const groups = {};
  for (const s of states) {
    const r = find(s);
    (groups[r] = groups[r] || []).push(s);
  }

  const nameMap = {};
  Object.keys(groups).forEach((root, idx) => {
    const nm = `m${idx}`;
    groups[root].forEach(s => { nameMap[s] = nm; });
  });

  const minStates = [...new Set(Object.values(nameMap))];
  const minStart = nameMap[dfa.startState];
  const minAccept = [...new Set(dfa.acceptStates.map(s => nameMap[s]))];
  const minTrans = {};
  minStates.forEach(ms => { minTrans[ms] = {}; });
  for (const s of states)
    for (const sym of alpha) {
      const t = transitions[s]?.[sym];
      if (t) minTrans[nameMap[s]][sym] = nameMap[t];
    }

  steps.push({ type: 'merge', text: `Merging: ${n} states → ${minStates.length} states`, groups, nameMap });

  return {
    origDFA: dfa,
    minDFA: { states: minStates, alpha, startState: minStart, acceptStates: minAccept, transitions: minTrans },
    table, steps, eqvPairs, groups, nameMap
  };
}

// ─────────────────────────────────────────────────────────────
// RUN
// ─────────────────────────────────────────────────────────────
let lastResult = null;



// ════════════════════════════════════════════════════════════
// ui.js
// ════════════════════════════════════════════════════════════

// ── UI Control & Minimization Runner ──────────────────────────
function switchTab(btn, id) {
  document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
  btn.classList.add('active');
  document.querySelectorAll('.content > div[id^="tab-"]').forEach(d => d.style.display = 'none');
  document.getElementById(id).style.display = 'block';

  // If results are already computed, also display the tab-specific inner panel
  if (lastResult) {
    const innerMap = {
      'tab-result': 'result-body',
      'tab-table': 'table-body',
      'tab-steps': 'steps-body',
      'tab-test': 'test-body',
      'tab-graph': 'graph-body',
    };
    if (innerMap[id]) {
      const inner = document.getElementById(innerMap[id]);
      if (inner) inner.style.display = 'block';
      // Hide empty-state
      const emptyMap = {
        'tab-result': 'empty-state',
        'tab-table': 'empty-table',
        'tab-steps': 'empty-steps',
        'tab-test': 'empty-test',
        'tab-graph': 'empty-graph',
      };
      if (emptyMap[id]) setVisible(emptyMap[id], false);
    }
  }

  if (id === 'tab-graph' && lastResult) renderGraph(lastResult);
}

// ─────────────────────────────────────────────────────────────
// PARSE
// ─────────────────────────────────────────────────────────────

// ─────────────────────────────────────────────────────────────
// REACHABILITY (BFS)
// ─────────────────────────────────────────────────────────────

// ─────────────────────────────────────────────────────────────
// TABLE FILLING MINIMIZATION
// ─────────────────────────────────────────────────────────────

// ─────────────────────────────────────────────────────────────
// RUN
// ─────────────────────────────────────────────────────────────

function runMinimization() {
  let dfa;
  try { dfa = parseDFA(); }
  catch (err) {
    ['empty-state', 'empty-table', 'empty-steps', 'empty-graph', 'empty-test'].forEach(id => setVisible(id, false));
    document.getElementById('result-body').style.display = 'block';
    document.getElementById('result-body').innerHTML = `<div class="error-msg">⚠ Input Error<br><span style="font-size:10px;font-weight:400">${err.message}</span></div>`;
    return;
  }

  const res = typeof minimizeWithReachability === 'function'
    ? minimizeWithReachability(dfa, tableFillingMinimize)
    : tableFillingMinimize(dfa);
  lastResult = res;

  renderOverview(res);
  renderDistTable(res);
  renderSteps(res);
  renderTestTab(res);

  ['empty-state', 'empty-table', 'empty-steps', 'empty-graph', 'empty-test'].forEach(id => setVisible(id, false));
  ['result-body', 'table-body', 'steps-body', 'test-body'].forEach(id => {
    document.getElementById(id).style.display = 'block';
  });
  document.getElementById('graph-body').style.display = 'block';
  setVisible('empty-graph', false);
  if (document.getElementById('tab-graph').style.display !== 'none') renderGraph(res);

  // If the active tab is String Test, also show test-body
  const activeTab = document.querySelector('.tab.active');
  if (activeTab) {
    const tabId = activeTab.getAttribute('onclick').match(/'([^']+)'/)?.[1];
    if (tabId === 'tab-test') setVisible('test-body', true);
  }
}

function setVisible(id, show) {
  const el = document.getElementById(id);
  if (el) el.style.display = show ? 'block' : 'none';
}

// ─────────────────────────────────────────────────────────────
// SUMMARY
// ─────────────────────────────────────────────────────────────


// ════════════════════════════════════════════════════════════
// render.js
// ════════════════════════════════════════════════════════════

// ── Result Render Functions & Graph ───────────────────────────
function renderOverview(r) {
  const { origDFA, minDFA, eqvPairs, groups, nameMap } = r;
  const reduced = origDFA.states.length - minDFA.states.length;

  let h = `<div class="stat-row">
    <div class="stat-card"><div class="val" style="color:var(--red)">${origDFA.states.length}</div><div class="lbl">Original States</div></div>
    <div class="stat-card"><div class="val" style="color:var(--teal)">${minDFA.states.length}</div><div class="lbl">Minimum States</div></div>
    <div class="stat-card"><div class="val" style="color:${reduced > 0 ? 'var(--amber2)' : 'var(--muted)'}">${reduced}</div><div class="lbl">States Reduced</div></div>
  </div>`;

  if (!reduced)
    h += `<div class="info-box">✓ This DFA is already minimal — no states could be merged.</div>`;

  if (r.unreachableStates && r.unreachableStates.length)
    h += `<div class="info-box">⚡ Eliminated ${r.unreachableStates.length} unreachable state(s) via BFS before table filling: <strong>${r.unreachableStates.join(', ')}</strong></div>`;

  if (eqvPairs.length) {
    h += `<div class="panel"><div class="panel-head">≡ Equivalent Pairs (Merged)</div><div class="panel-body"><div class="chips">`;
    for (const [a, b] of eqvPairs) h += `<span class="chip">${a} ≡ ${b}</span>`;
    h += `</div></div></div>`;
  }

  h += `<div class="panel"><div class="panel-head">⊞ State Groups</div><div class="panel-body"><div class="tbl-wrap">
    <table><thead><tr><th>New State</th><th>Original States</th><th>Role</th></tr></thead><tbody>`;
  for (const root in groups) {
    const nm = nameMap[root];
    const members = groups[root];
    const isStart = members.includes(origDFA.startState);
    const isAccept = members.some(m => origDFA.acceptStates.includes(m));
    let roles = '';
    if (isStart) roles += `<span class="chip" style="background:rgba(188,140,255,.1);border-color:rgba(188,140,255,.3);color:var(--purple)">→ initial</span> `;
    if (isAccept) roles += `<span class="chip" style="background:rgba(212,167,44,.1);border-color:rgba(212,167,44,.3);color:var(--amber2)">★ accepting</span>`;
    h += `<tr><td class="st">${nm}</td><td>{ ${members.join(', ')} }</td><td>${roles || '—'}</td></tr>`;
  }
  h += `</tbody></table></div></div></div>`;

  h += `<div class="panel"><div class="panel-head">δ Minimized DFA Transition Table</div><div class="panel-body"><div class="tbl-wrap">
    <table><thead><tr><th>δ</th>`;
  for (const sym of minDFA.alpha) h += `<th>${sym}</th>`;
  h += `</tr></thead><tbody>`;
  for (const st of minDFA.states) {
    const isSt = st === minDFA.startState;
    const isAc = minDFA.acceptStates.includes(st);
    const lbl = (isSt ? '→ ' : '') + st + (isAc ? ' ★' : '');
    h += `<tr><td class="st">${lbl}</td>`;
    for (const sym of minDFA.alpha) h += `<td>${minDFA.transitions[st]?.[sym] || '—'}</td>`;
    h += `</tr>`;
  }
  h += `</tbody></table></div></div></div>`;

  h += `<div class="jflap-export-bar">
    <button class="dl-btn" onclick="exportMinimizerJFLAP('orig')">⇓ Export Original (.jff)</button>
    <button class="dl-btn" onclick="exportMinimizerJFLAP('min')">⇓ Export Minimized (.jff)</button>
  </div>`;

  document.getElementById('result-body').innerHTML = h;
}

// ─────────────────────────────────────────────────────────────
// DISTINGUISHABILITY TABLE
// ─────────────────────────────────────────────────────────────
function renderDistTable(r) {
  const states = r.tableStates || r.origDFA.states;
  const n = states.length;
  const key = (i, j) => i < j ? `${i},${j}` : `${j},${i}`;

  let h = `<div class="panel"><div class="panel-head">
    ▦ Distinguishability Table
    <span style="color:var(--red);font-size:9px">✕ distinguishable</span>
    <span style="color:var(--teal);font-size:9px">≡ equivalent</span>
  </div><div class="panel-body"><div class="tbl-wrap"><table><thead><tr><th></th>`;
  for (let i = 0; i < n - 1; i++) h += `<th>${states[i]}</th>`;
  h += `</tr></thead><tbody>`;
  for (let j = 1; j < n; j++) {
    h += `<tr><td class="st">${states[j]}</td>`;
    for (let i = 0; i < n - 1; i++) {
      if (i >= j) { h += `<td class="cell-blank" style="background:rgba(0,0,0,.25)">·</td>`; continue; }
      const v = r.table[key(i, j)];
      if (v === true) h += `<td class="cell-x">✕</td>`;
      else if (v === false) h += `<td class="cell-e">≡</td>`;
      else h += `<td style="color:var(--muted)">?</td>`;
    }
    h += `</tr>`;
  }
  h += `</tbody></table></div></div></div>`;
  document.getElementById('table-body').innerHTML = h;
}

// ─────────────────────────────────────────────────────────────
// STEP-BY-STEP
// ─────────────────────────────────────────────────────────────
function renderSteps(r) {
  let h = `<div class="step-list">`;
  r.steps.forEach((step, idx) => {
    let body = '';
    if (step.type === 'init') {
      body = step.text;
    } else if (step.type === 'unreachable') {
      body = `<span class="hl">${step.text}</span>`;
    } else if (step.type === 'base') {
      const ps = step.pairs.length
        ? step.pairs.map(p => `<span class="hl2">${p}</span>`).join(' ')
        : '<span style="color:var(--muted)">none</span>';
      body = `${step.text}<div class="chips" style="margin-top:6px">${ps}</div>`;
    } else if (step.type === 'iter') {
      const rows = step.pairs.slice(0, 8).map(p =>
        `<span class="hl2">${p.pair}</span> <span style="color:var(--muted)">—[${p.sym}]→</span> <span class="hl">${p.via}</span>`
      ).join('<br>');
      const more = step.pairs.length > 8 ? `<br><span style="color:var(--muted);font-size:9px">… and ${step.pairs.length - 8} more pair(s)</span>` : '';
      body = `${step.text}<div style="margin-top:6px;font-size:10px;line-height:1.7">${rows}${more}</div>`;
    } else if (step.type === 'equiv') {
      body = `<span class="hl3">${step.text}</span>`;
    } else if (step.type === 'merge') {
      body = `<span class="hl3">${step.text}</span>`;
      for (const root in step.groups) {
        const nm = step.nameMap[root];
        body += `<div style="font-size:10px;color:var(--muted);margin-top:3px">{ ${step.groups[root].join(', ')} } → <span style="color:var(--teal)">${nm}</span></div>`;
      }
    }
    h += `<div class="step-item"><div class="step-num">${idx + 1}</div><div class="step-text">${body}</div></div>`;
  });
  h += `</div>`;
  document.getElementById('steps-body').innerHTML = h;
}

// ─────────────────────────────────────────────────────────────
// GRAPH
// ─────────────────────────────────────────────────────────────
function renderGraph(r) {
  const div = document.getElementById('graph-body');
  const n1 = r.origDFA.states.length;
  const n2 = r.minDFA.states.length;
  // Adjust canvas height based on number of states
  const h1 = Math.max(420, n1 * 110);
  const h2 = Math.max(380, n2 * 110);
  div.innerHTML = `
    <div class="graph-wrap">
      <h3>Original DFA <span class="badge before">${n1} states</span></h3>
      <canvas id="cv-orig" style="height:${h1}px"></canvas>
    </div>
    <div class="graph-wrap">
      <h3>Minimized DFA <span class="badge after">${n2} states</span></h3>
      <canvas id="cv-min" style="height:${h2}px"></canvas>
    </div>`;
  setTimeout(() => {
    drawDFA('cv-orig', r.origDFA);
    drawDFA('cv-min', r.minDFA);
  }, 60);
}

function drawDFA(cid, dfa) {
  const canvas = document.getElementById(cid);
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const dpr = window.devicePixelRatio || 1;
  const W = canvas.offsetWidth;
  const H = canvas.offsetHeight;
  canvas.width = W * dpr;
  canvas.height = H * dpr;
  ctx.scale(dpr, dpr);
  ctx.clearRect(0, 0, W, H);

  const n = dfa.states.length;
  const nodeR = 28;

  // ── Node positions ──────────────────────────────────────────
  const pos = {};
  const cx = W / 2, cy = H / 2;

  if (n === 1) {
    pos[dfa.states[0]] = { x: cx, y: cy };
  } else if (n === 2) {
    pos[dfa.states[0]] = { x: cx - 130, y: cy };
    pos[dfa.states[1]] = { x: cx + 130, y: cy };
  } else {
    // Minimum distance between nodes: nodeR * 3.2
    // Orbit radius that satisfies this:
    const minDist = nodeR * 3.2;
    const orbit = Math.max(
      minDist / (2 * Math.sin(Math.PI / n)),  // geometric minimum
      Math.min(cx, cy) - nodeR - 44           // maximum based on canvas bounds
    );
    dfa.states.forEach((s, i) => {
      const a = (2 * Math.PI * i / n) - Math.PI / 2;
      pos[s] = { x: cx + orbit * Math.cos(a), y: cy + orbit * Math.sin(a) };
    });
  }

  // ── Edge map ────────────────────────────────────────────────
  const edgeMap = {};
  for (const from of dfa.states) {
    for (const sym of dfa.alpha) {
      const to = dfa.transitions[from]?.[sym];
      if (!to) continue;
      const ek = `${from}§${to}`;
      if (!edgeMap[ek]) edgeMap[ek] = { from, to, syms: [] };
      edgeMap[ek].syms.push(sym);
    }
  }

  const C_EDGE = '#d4a72c';
  const C_START = '#39d0c8';
  const C_ACCEPT = '#3fb950';
  const C_NODE = '#58a6ff';
  const C_LABEL = '#c9d1d9';

  // ── Draw edges ──────────────────────────────────────────────
  ctx.font = `11px 'IBM Plex Mono', monospace`;

  for (const ek in edgeMap) {
    const { from, to, syms } = edgeMap[ek];
    const label = syms.join(', ');
    const p1 = pos[from], p2 = pos[to];

    // Self-loop: outward away from center
    if (from === to) {
      const dx = p1.x - cx, dy = p1.y - cy;
      const len = Math.sqrt(dx * dx + dy * dy) || 1;

      // Outward direction from node center
      const nx = dx / len;
      const ny = dy / len;

      // Controls size of self-loop and its distance from the node
      const loopR = nodeR * 0.75;
      const loopCx = p1.x + nx * (nodeR + loopR * 0.95);
      const loopCy = p1.y + ny * (nodeR + loopR * 0.95);

      // Draw an open arc on the outside instead of a full circle overlapping the node
      const baseAng = Math.atan2(p1.y - loopCy, p1.x - loopCx);
      const startAng = baseAng + 0.75;
      const endAng = baseAng + Math.PI * 2 - 0.75;

      ctx.strokeStyle = C_EDGE;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(loopCx, loopCy, loopR, startAng, endAng);
      ctx.stroke();

      // Place arrowhead at the end of the arc
      const tipX = loopCx + loopR * Math.cos(endAng);
      const tipY = loopCy + loopR * Math.sin(endAng);
      const arrowAng = endAng + Math.PI / 2;
      drawArrowHead(ctx, tipX, tipY, arrowAng, C_EDGE, 8);

      // Label
      ctx.fillStyle = C_LABEL;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, loopCx + nx * (loopR + 8), loopCy + ny * (loopR + 8));

      continue;
    }

    const dx = p2.x - p1.x, dy = p2.y - p1.y;
    const dist = Math.sqrt(dx * dx + dy * dy);
    const ux = dx / dist, uy = dy / dist;
    // Start arrow from node perimeter
    const sx = p1.x + ux * (nodeR + 1);
    const sy = p1.y + uy * (nodeR + 1);
    const ex = p2.x - ux * (nodeR + 1);
    const ey = p2.y - uy * (nodeR + 1);

    const hasReverse = !!edgeMap[`${to}§${from}`];
    // Curved for bidirectional edges, straight for unidirectional
    const bend = hasReverse ? 40 : 0;
    const mx = (sx + ex) / 2 - uy * bend;
    const my = (sy + ey) / 2 + ux * bend;

    ctx.strokeStyle = C_EDGE;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    if (hasReverse) {
      ctx.quadraticCurveTo(mx, my, ex, ey);
    } else {
      ctx.lineTo(ex, ey);
    }
    ctx.stroke();

    // Arrowhead
    const arrowAng = hasReverse
      ? Math.atan2(ey - my, ex - mx)
      : Math.atan2(dy, dx);
    drawArrowHead(ctx, ex, ey, arrowAng, C_EDGE, 9);

    // Label: at edge midpoint, offset perpendicular to the line
    const lx = hasReverse ? mx : (sx + ex) / 2;
    const ly = hasReverse ? my : (sy + ey) / 2;
    ctx.fillStyle = C_LABEL;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, lx - uy * 5, ly + ux * 5);
  }

  // ── Start arrow ─────────────────────────────────────────────
  const sp = pos[dfa.startState];
  // Start arrow always approaches the node from the outside
  const inAng = (n <= 2)
    ? Math.PI   // from the left
    : Math.atan2(cy - sp.y, cx - sp.x) + Math.PI; // away from center
  const arrowLen = 38;
  const ax0 = sp.x + Math.cos(inAng) * (nodeR + arrowLen);
  const ay0 = sp.y + Math.sin(inAng) * (nodeR + arrowLen);
  const ax1 = sp.x + Math.cos(inAng) * (nodeR + 2);
  const ay1 = sp.y + Math.sin(inAng) * (nodeR + 2);
  ctx.strokeStyle = C_START;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(ax0, ay0);
  ctx.lineTo(ax1, ay1);
  ctx.stroke();
  drawArrowHead(ctx, ax1, ay1, Math.atan2(ay1 - ay0, ax1 - ax0), C_START, 9);

  // ── Draw nodes (after edges so nodes stay on top) ───────────
  for (const s of dfa.states) {
    const p = pos[s];
    const isAc = dfa.acceptStates.includes(s);
    const isSt = s === dfa.startState;
    const col = isAc ? C_ACCEPT : C_NODE;

    ctx.beginPath();
    ctx.arc(p.x, p.y, nodeR, 0, Math.PI * 2);
    ctx.fillStyle = isAc ? 'rgba(63,185,80,.18)' : 'rgba(88,166,255,.12)';
    ctx.fill();
    ctx.strokeStyle = col;
    ctx.lineWidth = isSt ? 2.5 : 1.8;
    ctx.stroke();

    if (isAc) {
      ctx.beginPath();
      ctx.arc(p.x, p.y, nodeR - 5, 0, Math.PI * 2);
      ctx.strokeStyle = col;
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }

    ctx.font = `bold 12px 'IBM Plex Mono', monospace`;
    ctx.fillStyle = isAc ? C_ACCEPT : '#e6edf3';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(s, p.x, p.y);
  }
}

function drawArrowHead(ctx, x, y, angle, color, size) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x - size * Math.cos(angle - 0.38), y - size * Math.sin(angle - 0.38));
  ctx.lineTo(x - size * Math.cos(angle + 0.38), y - size * Math.sin(angle + 0.38));
  ctx.closePath();
  ctx.fill();
}

// ─────────────────────────────────────────────────────────────
// STRING TEST
// ─────────────────────────────────────────────────────────────


// ════════════════════════════════════════════════════════════
// test.js
// ════════════════════════════════════════════════════════════

// ── String Test & Reachability Analysis ───────────────────────
function renderTestTab(r) {
  // Reachability analysis
  const reached = reachableStates(r.origDFA);
  let accessHTML = `<div class="tbl-wrap"><table><thead><tr><th>State</th><th>Reachable?</th></tr></thead><tbody>`;
  for (const s of r.origDFA.states) {
    const yes = reached.has(s);
    accessHTML += `<tr><td class="st">${s}</td><td class="${yes ? 'access-badge-yes' : 'access-badge-no'}">${yes ? '✓ Yes' : '✗ No'}</td></tr>`;
  }
  accessHTML += `</tbody></table></div>`;
  document.getElementById('access-body').innerHTML = accessHTML;
}

function testString() {
  if (!lastResult) return;
  const dfa = lastResult.minDFA;
  const raw = document.getElementById('test-inp').value;
  const str = raw === 'ε' || raw === '' ? [] : raw.split('');
  const res = document.getElementById('test-result');

  let cur = dfa.startState;
  const trace = [cur];
  let deadReason = null;

  for (const ch of str) {
    const next = dfa.transitions[cur]?.[ch];
    if (next === undefined) {
      deadReason = `No transition defined from state ${cur} for symbol "${ch}"`;
      break;
    }
    cur = next;
    trace.push(cur);
  }

  const accepted = !deadReason && dfa.acceptStates.includes(cur);
  const traceStr = str.length === 0 ? 'ε (empty string)' : `"${raw}"`;
  const rejectReason = deadReason
    ? deadReason
    : `Final state ${cur} is not an accept state`;

  res.className = `test-result ${accepted ? 'accept' : 'reject'}`;
  res.style.display = 'block';
  res.innerHTML = `${accepted ? '✓ ACCEPTED' : '✗ REJECTED'}
    <div class="test-trace">${traceStr} → ${trace.join(' → ')}</div>
    ${!accepted ? `<div class="test-trace" style="color:rgba(255,100,100,.7);margin-top:2px">Reason: ${rejectReason}</div>` : ''}`;
}

// ─────────────────────────────────────────────────────────────
// INITIALIZATION
// ─────────────────────────────────────────────────────────────


// ══════════════════════════════════════════════════════════════
// Global exports — required for inline onclick= handlers
// ══════════════════════════════════════════════════════════════

window.loadExample = loadExample;
window.loadFile = loadFile;
window.downloadSampleJSON = downloadSampleJSON;
window.switchTab = switchTab;
window.runMinimization = runMinimization;
window.testString = testString;

// Initialization
loadExample(1);
if (typeof loadEquivSample === 'function') loadEquivSample(1);