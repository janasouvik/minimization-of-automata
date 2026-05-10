// ════════════════════════════════════════════════════════════
// data.js
// ════════════════════════════════════════════════════════════

// ── Örnek Veriler & Dosya İşlemleri ──────────────────────────
// ─────────────────────────────────────────────────────────────
// ÖRNEKLER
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
      const dfa = JSON.parse(e.target.result);
      if (!dfa.states || !dfa.alphabet || !dfa.startState || !dfa.acceptStates || !dfa.transitions)
        throw new Error('Zorunlu alanlar eksik: states, alphabet, startState, acceptStates, transitions');
      document.getElementById('inp-states').value = dfa.states.join(', ');
      document.getElementById('inp-alpha').value = dfa.alphabet.join(', ');
      document.getElementById('inp-start').value = dfa.startState;
      document.getElementById('inp-accept').value = dfa.acceptStates.join(', ');
      const lines = [];
      for (const st in dfa.transitions)
        for (const sym in dfa.transitions[st])
          lines.push(`${st},${sym}=${dfa.transitions[st][sym]}`);
      document.getElementById('inp-trans').value = lines.join('\n');
      alert('✓ DFA basariyla yuklendi: ' + file.name);
    } catch (err) { alert('JSON okunamadi: ' + err.message); }
    event.target.value = '';
  };
  r.onerror = () => { alert('Dosya okunamadi.'); event.target.value = ''; };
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
  const a = Object.assign(document.createElement('a'), { href: url, download: 'ornek_dfa.json' });
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

// ─────────────────────────────────────────────────────────────
// SEKME
// ─────────────────────────────────────────────────────────────


// ════════════════════════════════════════════════════════════
// algorithm.js
// ════════════════════════════════════════════════════════════

// ── DFA Ayrıştırma & Minimizasyon Algoritması ────────────────
function parseDFA() {
  const states = document.getElementById('inp-states').value.split(',').map(s => s.trim()).filter(Boolean);
  const alpha = document.getElementById('inp-alpha').value.split(',').map(s => s.trim()).filter(Boolean);
  const start = document.getElementById('inp-start').value.trim();
  const accept = document.getElementById('inp-accept').value.split(',').map(s => s.trim()).filter(Boolean);

  if (!states.length) throw new Error('Durum listesi boş');
  if (!alpha.length) throw new Error('Alfabe boş');
  if (!start) throw new Error('Başlangıç durumu girilmedi');
  if (!states.includes(start)) throw new Error(`Başlangıç durumu "${start}" listede yok`);
  for (const a of accept)
    if (!states.includes(a)) throw new Error(`Kabul durumu "${a}" listede yok`);

  const transitions = {};
  states.forEach(s => { transitions[s] = {}; });

  for (const line of document.getElementById('inp-trans').value.trim().split('\n')) {
    if (!line.trim()) continue;
    const m = line.match(/^([^,]+),([^=]+)=(.+)$/);
    if (!m) throw new Error(`Geçiş formatı hatalı: "${line}"\nBeklenen: durum,sembol=hedef`);
    const [, from, sym, to] = m.map(x => x.trim());
    if (!states.includes(from)) throw new Error(`Tanımsız kaynak durum: "${from}"`);
    if (!states.includes(to)) throw new Error(`Tanımsız hedef durum: "${to}"`);
    if (!alpha.includes(sym)) throw new Error(`Tanımsız sembol: "${sym}"`);
    transitions[from][sym] = to;
  }

  return { states, alpha, startState: start, acceptStates: accept, transitions };
}

// ─────────────────────────────────────────────────────────────
// ERİŞİLEBİLİRLİK (BFS)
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
// TABLO DOLDURMA MİNİMİZASYON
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

  // Adım 1 — Temel işaretleme
  steps.push({ type: 'init', text: 'Tablo başlatılıyor — tüm çiftler başlangıçta eşdeğer kabul edilir.' });
  const initPairs = [];
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      const iF = acceptStates.includes(states[i]);
      const jF = acceptStates.includes(states[j]);
      if (iF !== jF) { table[key(i, j)] = true; initPairs.push(`(${states[i]}, ${states[j]})`); }
    }
  }
  steps.push({ type: 'base', text: `Temel ayrım: biri kabul, diğeri kabul-olmayan ${initPairs.length} çift işaretlendi.`, pairs: initPairs });

  // Adım 2 — Yayılım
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
      steps.push({ type: 'iter', iter, text: `İterasyon ${iter}: ${iterPairs.length} yeni çift işaretlendi.`, pairs: iterPairs });
  }

  // Eşdeğer çiftler
  const eqvPairs = [];
  for (let i = 0; i < n; i++)
    for (let j = i + 1; j < n; j++)
      if (table[key(i, j)] === null) { table[key(i, j)] = false; eqvPairs.push([states[i], states[j]]); }

  steps.push({
    type: 'equiv',
    text: eqvPairs.length
      ? `Eşdeğer çiftler: ${eqvPairs.map(p => `(${p[0]}, ${p[1]})`).join(', ')}`
      : 'Eşdeğer çift bulunamadı — DFA zaten minimal.'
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

  steps.push({ type: 'merge', text: `Birleştirme: ${n} durum → ${minStates.length} durum`, groups, nameMap });

  return {
    origDFA: dfa,
    minDFA: { states: minStates, alpha, startState: minStart, acceptStates: minAccept, transitions: minTrans },
    table, steps, eqvPairs, groups, nameMap
  };
}

// ─────────────────────────────────────────────────────────────
// ÇALIŞTIR
// ─────────────────────────────────────────────────────────────
let lastResult = null;



// ════════════════════════════════════════════════════════════
// ui.js
// ════════════════════════════════════════════════════════════

// ── Arayüz Kontrolü & Minimizasyon Çalıştırıcı ──────────────
function switchTab(btn, id) {
  document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
  btn.classList.add('active');
  document.querySelectorAll('.content > div[id^="tab-"]').forEach(d => d.style.display = 'none');
  document.getElementById(id).style.display = 'block';

  // Eğer sonuçlar zaten hesaplandıysa, sekmeye özel iç paneli de göster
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
      // empty-state'i gizle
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
// ERİŞİLEBİLİRLİK (BFS)
// ─────────────────────────────────────────────────────────────

// ─────────────────────────────────────────────────────────────
// TABLO DOLDURMA MİNİMİZASYON
// ─────────────────────────────────────────────────────────────

// ─────────────────────────────────────────────────────────────
// ÇALIŞTIR
// ─────────────────────────────────────────────────────────────

function runMinimization() {
  let dfa;
  try { dfa = parseDFA(); }
  catch (err) {
    ['empty-state', 'empty-table', 'empty-steps', 'empty-graph', 'empty-test'].forEach(id => setVisible(id, false));
    document.getElementById('result-body').style.display = 'block';
    document.getElementById('result-body').innerHTML = `<div class="error-msg">⚠ Giriş Hatası<br><span style="font-size:10px;font-weight:400">${err.message}</span></div>`;
    return;
  }

  const res = tableFillingMinimize(dfa);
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

  // Aktif sekme dizi testi ise test-body'yi de göster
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
// ÖZET
// ─────────────────────────────────────────────────────────────


// ════════════════════════════════════════════════════════════
// render.js
// ════════════════════════════════════════════════════════════

// ── Sonuç Render Fonksiyonları & Grafik ──────────────────────
function renderOverview(r) {
  const { origDFA, minDFA, eqvPairs, groups, nameMap } = r;
  const reduced = origDFA.states.length - minDFA.states.length;

  let h = `<div class="stat-row">
    <div class="stat-card"><div class="val" style="color:var(--red)">${origDFA.states.length}</div><div class="lbl">Orijinal Durum</div></div>
    <div class="stat-card"><div class="val" style="color:var(--teal)">${minDFA.states.length}</div><div class="lbl">Minimum Durum</div></div>
    <div class="stat-card"><div class="val" style="color:${reduced > 0 ? 'var(--amber2)' : 'var(--muted)'}">${reduced}</div><div class="lbl">Azaltılan</div></div>
  </div>`;

  if (!reduced)
    h += `<div class="info-box">✓ Bu DFA zaten minimal — hiçbir durum birleştirilemedi.</div>`;

  if (eqvPairs.length) {
    h += `<div class="panel"><div class="panel-head">≡ Eşdeğer Çiftler (Birleştirilen)</div><div class="panel-body"><div class="chips">`;
    for (const [a, b] of eqvPairs) h += `<span class="chip">${a} ≡ ${b}</span>`;
    h += `</div></div></div>`;
  }

  h += `<div class="panel"><div class="panel-head">⊞ Durum Grupları</div><div class="panel-body"><div class="tbl-wrap">
    <table><thead><tr><th>Yeni Durum</th><th>Orijinal Durumlar</th><th>Rol</th></tr></thead><tbody>`;
  for (const root in groups) {
    const nm = nameMap[root];
    const members = groups[root];
    const isStart = members.includes(origDFA.startState);
    const isAccept = members.some(m => origDFA.acceptStates.includes(m));
    let roles = '';
    if (isStart) roles += `<span class="chip" style="background:rgba(188,140,255,.1);border-color:rgba(188,140,255,.3);color:var(--purple)">→ başlangıç</span> `;
    if (isAccept) roles += `<span class="chip" style="background:rgba(212,167,44,.1);border-color:rgba(212,167,44,.3);color:var(--amber2)">★ kabul</span>`;
    h += `<tr><td class="st">${nm}</td><td>{ ${members.join(', ')} }</td><td>${roles || '—'}</td></tr>`;
  }
  h += `</tbody></table></div></div></div>`;

  h += `<div class="panel"><div class="panel-head">δ Minimum DFA Geçiş Tablosu</div><div class="panel-body"><div class="tbl-wrap">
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

  document.getElementById('result-body').innerHTML = h;
}

// ─────────────────────────────────────────────────────────────
// AYRIM TABLOSU
// ─────────────────────────────────────────────────────────────
function renderDistTable(r) {
  const states = r.origDFA.states;
  const n = states.length;
  const key = (i, j) => i < j ? `${i},${j}` : `${j},${i}`;

  let h = `<div class="panel"><div class="panel-head">
    ▦ Ayırt Edilebilirlik Tablosu
    <span style="color:var(--red);font-size:9px">✕ ayrışır</span>
    <span style="color:var(--teal);font-size:9px">≡ eşdeğer</span>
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
// ADIM ADIM
// ─────────────────────────────────────────────────────────────
function renderSteps(r) {
  let h = `<div class="step-list">`;
  r.steps.forEach((step, idx) => {
    let body = '';
    if (step.type === 'init') {
      body = step.text;
    } else if (step.type === 'base') {
      const ps = step.pairs.length
        ? step.pairs.map(p => `<span class="hl2">${p}</span>`).join(' ')
        : '<span style="color:var(--muted)">yok</span>';
      body = `${step.text}<div class="chips" style="margin-top:6px">${ps}</div>`;
    } else if (step.type === 'iter') {
      const rows = step.pairs.slice(0, 8).map(p =>
        `<span class="hl2">${p.pair}</span> <span style="color:var(--muted)">—[${p.sym}]→</span> <span class="hl">${p.via}</span>`
      ).join('<br>');
      const more = step.pairs.length > 8 ? `<br><span style="color:var(--muted);font-size:9px">… ve ${step.pairs.length - 8} çift daha</span>` : '';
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
// GRAFİK
// ─────────────────────────────────────────────────────────────
function renderGraph(r) {
  const div = document.getElementById('graph-body');
  const n1 = r.origDFA.states.length;
  const n2 = r.minDFA.states.length;
  // Durum sayısına göre canvas yüksekliğini ayarla
  const h1 = Math.max(420, n1 * 110);
  const h2 = Math.max(380, n2 * 110);
  div.innerHTML = `
    <div class="graph-wrap">
      <h3>Orijinal DFA <span class="badge before">${n1} durum</span></h3>
      <canvas id="cv-orig" style="height:${h1}px"></canvas>
    </div>
    <div class="graph-wrap">
      <h3>Minimum DFA <span class="badge after">${n2} durum</span></h3>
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

  // ── Düğüm pozisyonları ──────────────────────────────────────
  const pos = {};
  const cx = W / 2, cy = H / 2;

  if (n === 1) {
    pos[dfa.states[0]] = { x: cx, y: cy };
  } else if (n === 2) {
    pos[dfa.states[0]] = { x: cx - 130, y: cy };
    pos[dfa.states[1]] = { x: cx + 130, y: cy };
  } else {
    // Düğümler arası minimum mesafe: nodeR * 3.2
    // Bunu sağlayan orbit yarıçapı:
    const minDist = nodeR * 3.2;
    const orbit = Math.max(
      minDist / (2 * Math.sin(Math.PI / n)),  // geometrik minimum
      Math.min(cx, cy) - nodeR - 44           // canvas sınırına göre maksimum
    );
    dfa.states.forEach((s, i) => {
      const a = (2 * Math.PI * i / n) - Math.PI / 2;
      pos[s] = { x: cx + orbit * Math.cos(a), y: cy + orbit * Math.sin(a) };
    });
  }

  // ── Kenar haritası ──────────────────────────────────────────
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

  // ── Kenarları çiz ───────────────────────────────────────────
  ctx.font = `11px 'IBM Plex Mono', monospace`;

  for (const ek in edgeMap) {
    const { from, to, syms } = edgeMap[ek];
    const label = syms.join(', ');
    const p1 = pos[from], p2 = pos[to];

    // Self-loop: merkeze karşı dışa
    if (from === to) {
      const dx = p1.x - cx, dy = p1.y - cy;
      const len = Math.sqrt(dx * dx + dy * dy) || 1;

      // Node merkezinden dışarı doğru yön
      const nx = dx / len;
      const ny = dy / len;

      // Bu değerler self-loop'un boyutunu ve node'a uzaklığını ayarlar
      const loopR = nodeR * 0.75;
      const loopCx = p1.x + nx * (nodeR + loopR * 0.95);
      const loopCy = p1.y + ny * (nodeR + loopR * 0.95);

      // Node'a binen tam daire yerine dış tarafta açık yay çiziyoruz
      const baseAng = Math.atan2(p1.y - loopCy, p1.x - loopCx);
      const startAng = baseAng + 0.75;
      const endAng = baseAng + Math.PI * 2 - 0.75;

      ctx.strokeStyle = C_EDGE;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(loopCx, loopCy, loopR, startAng, endAng);
      ctx.stroke();

      // Ok ucunu yayın bitiş noktasına koy
      const tipX = loopCx + loopR * Math.cos(endAng);
      const tipY = loopCy + loopR * Math.sin(endAng);
      const arrowAng = endAng + Math.PI / 2;
      drawArrowHead(ctx, tipX, tipY, arrowAng, C_EDGE, 8);

      // Etiket
      ctx.fillStyle = C_LABEL;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, loopCx + nx * (loopR + 8), loopCy + ny * (loopR + 8));

      continue;
    }

    const dx = p2.x - p1.x, dy = p2.y - p1.y;
    const dist = Math.sqrt(dx * dx + dy * dy);
    const ux = dx / dist, uy = dy / dist;
    // Ok düğüm kenarından başlasın
    const sx = p1.x + ux * (nodeR + 1);
    const sy = p1.y + uy * (nodeR + 1);
    const ex = p2.x - ux * (nodeR + 1);
    const ey = p2.y - uy * (nodeR + 1);

    const hasReverse = !!edgeMap[`${to}§${from}`];
    // Çift yönlü kenarlarda eğri, tek yönlüde düz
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

    // Ok ucu
    const arrowAng = hasReverse
      ? Math.atan2(ey - my, ex - mx)
      : Math.atan2(dy, dx);
    drawArrowHead(ctx, ex, ey, arrowAng, C_EDGE, 9);

    // Etiket: kenar ortasında, çizgiye dik 14px offset
    const lx = hasReverse ? mx : (sx + ex) / 2;
    const ly = hasReverse ? my : (sy + ey) / 2;
    ctx.fillStyle = C_LABEL;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, lx - uy * 5, ly + ux * 5);
  }

  // ── Başlangıç oku ───────────────────────────────────────────
  const sp = pos[dfa.startState];
  // Başlangıç oku her zaman düğümün dışarıdan gelen yönünden
  const inAng = (n <= 2)
    ? Math.PI   // soldan
    : Math.atan2(cy - sp.y, cx - sp.x) + Math.PI; // merkezden uzak yön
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

  // ── Düğümleri çiz (kenarlara sonra çiz, üstte kalsın) ───────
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
// DİZİ TESTİ
// ─────────────────────────────────────────────────────────────


// ════════════════════════════════════════════════════════════
// test.js
// ════════════════════════════════════════════════════════════

// ── Dizi Testi & Erişilebilirlik Analizi ─────────────────────
function renderTestTab(r) {
  // Erişilebilirlik analizi
  const reached = reachableStates(r.origDFA);
  let accessHTML = `<div class="tbl-wrap"><table><thead><tr><th>Durum</th><th>Erişilebilir?</th></tr></thead><tbody>`;
  for (const s of r.origDFA.states) {
    const yes = reached.has(s);
    accessHTML += `<tr><td class="st">${s}</td><td class="${yes ? 'access-badge-yes' : 'access-badge-no'}">${yes ? '✓ Evet' : '✗ Hayır'}</td></tr>`;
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
      deadReason = `"${ch}" sembolü için ${cur} durumundan geçiş tanımlı değil`;
      break;
    }
    cur = next;
    trace.push(cur);
  }

  const accepted = !deadReason && dfa.acceptStates.includes(cur);
  const traceStr = str.length === 0 ? 'ε (boş dizi)' : `"${raw}"`;
  const rejectReason = deadReason
    ? deadReason
    : `Son durum ${cur} kabul durumu değil`;

  res.className = `test-result ${accepted ? 'accept' : 'reject'}`;
  res.style.display = 'block';
  res.innerHTML = `${accepted ? '✓ KABUL' : '✗ RED'}
    <div class="test-trace">${traceStr} → ${trace.join(' → ')}</div>
    ${!accepted ? `<div class="test-trace" style="color:rgba(255,100,100,.7);margin-top:2px">Neden: ${rejectReason}</div>` : ''}`;
}

// ─────────────────────────────────────────────────────────────
// BAŞLANGIÇ
// ─────────────────────────────────────────────────────────────


// ══════════════════════════════════════════════════════════════
// Global exports — inline onclick= handlers için gerekli
// ══════════════════════════════════════════════════════════════

window.loadExample = loadExample;
window.loadFile = loadFile;
window.downloadSampleJSON = downloadSampleJSON;
window.switchTab = switchTab;
window.runMinimization = runMinimization;
window.testString = testString;

// Başlangıç
loadExample(1);