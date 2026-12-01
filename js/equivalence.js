// ════════════════════════════════════════════════════════════
// equivalence.js — Automata Equivalence UI & Sample Cases
// ════════════════════════════════════════════════════════════

const EQUIV_SAMPLES = {
  1: {
    name: 'Equivalent (Even number of a\'s — 4 states vs 2 states)',
    a: {
      states: 'q0, q1, q2, q3',
      alpha: 'a, b',
      trans: 'q0,a=q1\nq0,b=q2\nq1,a=q0\nq1,b=q3\nq2,a=q3\nq2,b=q0\nq3,a=q2\nq3,b=q1',
      start: 'q0',
      accept: 'q0, q2'
    },
    b: {
      states: 's0, s1',
      alpha: 'a, b',
      trans: 's0,a=s1\ns0,b=s0\ns1,a=s0\ns1,b=s1',
      start: 's0',
      accept: 's0'
    }
  },
  2: {
    name: 'Non-Equivalent (Ends in 01 vs Contains 01)',
    a: {
      states: 'q0, q1, q2',
      alpha: '0, 1',
      trans: 'q0,0=q1\nq0,1=q0\nq1,0=q1\nq1,1=q2\nq2,0=q1\nq2,1=q0',
      start: 'q0',
      accept: 'q2'
    },
    b: {
      states: 'p0, p1, p2',
      alpha: '0, 1',
      trans: 'p0,0=p1\np0,1=p0\np1,0=p1\np1,1=p2\np2,0=p2\np2,1=p2',
      start: 'p0',
      accept: 'p2'
    }
  },
  3: {
    name: 'Different Alphabets (Union Normalization: a+ over {a} vs {a, b})',
    a: {
      states: 'a0, a1',
      alpha: 'a',
      trans: 'a0,a=a1\na1,a=a1',
      start: 'a0',
      accept: 'a1'
    },
    b: {
      states: 'b0, b1, b2',
      alpha: 'a, b',
      trans: 'b0,a=b1\nb0,b=b2\nb1,a=b1\nb1,b=b2\nb2,a=b2\nb2,b=b2',
      start: 'b0',
      accept: 'b1'
    }
  }
};

let lastEquivResult = null;

function loadEquivSample(n) {
  const sample = EQUIV_SAMPLES[n];
  if (!sample) return;
  fillEquivSide('a', sample.a);
  fillEquivSide('b', sample.b);
}

function fillEquivSide(side, data) {
  document.getElementById(`eq-${side}-states`).value = data.states;
  document.getElementById(`eq-${side}-alpha`).value = data.alpha;
  document.getElementById(`eq-${side}-trans`).value = data.trans;
  document.getElementById(`eq-${side}-start`).value = data.start;
  document.getElementById(`eq-${side}-accept`).value = data.accept;
}

function parseEquivSide(side) {
  const label = side === 'a' ? 'DFA A' : 'DFA B';
  return parseStrictDFA({
    statesText: document.getElementById(`eq-${side}-states`).value,
    alphaText: document.getElementById(`eq-${side}-alpha`).value,
    transText: document.getElementById(`eq-${side}-trans`).value,
    startText: document.getElementById(`eq-${side}-start`).value,
    acceptText: document.getElementById(`eq-${side}-accept`).value,
    label
  });
}

function importFileToEquiv(side, event) {
  const file = event.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = e => {
    try {
      const content = e.target.result;
      if (file.name.toLowerCase().endsWith('.jff')) {
        const { dfa, meta } = parseJFLAP(content);
        fillEquivSide(side, dfaToFormFields(dfa));
        const note = meta.addedDeadState
          ? ` (Completed ${meta.completedTransitions} missing transition(s) using trap state "${meta.deadStateName}")`
          : '';
        alert(`✓ JFLAP DFA loaded into DFA ${side.toUpperCase()}: ${file.name}${note}`);
      } else {
        const dfa = JSON.parse(content);
        if (!dfa.states || !dfa.alphabet || !dfa.startState || !dfa.acceptStates || !dfa.transitions) {
          throw new Error('Missing required JSON fields: states, alphabet, startState, acceptStates, transitions');
        }
        const normalized = {
          states: dfa.states,
          alpha: dfa.alphabet,
          startState: dfa.startState,
          acceptStates: dfa.acceptStates,
          transitions: dfa.transitions
        };
        fillEquivSide(side, dfaToFormFields(normalized));
        alert(`✓ JSON DFA loaded into DFA ${side.toUpperCase()}: ${file.name}`);
      }
    } catch (err) {
      alert(`Failed to load DFA ${side.toUpperCase()}: ${err.message}`);
    }
    event.target.value = '';
  };
  reader.onerror = () => {
    alert('Failed to read file.');
    event.target.value = '';
  };
  reader.readAsText(file);
}

function exportEquivJFLAP(side) {
  try {
    const dfa = parseEquivSide(side);
    downloadJFLAP(dfa, `dfa_${side}.jff`);
  } catch (err) {
    alert(`Cannot export DFA ${side.toUpperCase()}: ${err.message}`);
  }
}

function switchEquivTab(btn, id) {
  document.querySelectorAll('#section-equivalence .eq-tab').forEach(t => t.classList.remove('active'));
  btn.classList.add('active');
  document.querySelectorAll('#section-equivalence .eq-tab-pane').forEach(p => { p.style.display = 'none'; });
  document.getElementById(id).style.display = 'block';

  if (id === 'eq-tab-graphs' && lastEquivResult) {
    renderEquivGraphs(lastEquivResult);
  }
}

function runEquivalence() {
  let dfaA, dfaB;
  try {
    dfaA = parseEquivSide('a');
    dfaB = parseEquivSide('b');
  } catch (err) {
    setVisible('eq-empty', false);
    document.getElementById('eq-result-body').style.display = 'block';
    document.getElementById('eq-result-body').innerHTML =
      `<div class="error-msg">⚠ Input Error<br><span style="font-size:10px;font-weight:400">${err.message}</span></div>`;
    return;
  }

  const res = checkDFAEquivalence(dfaA, dfaB);
  lastEquivResult = res;

  renderEquivSummary(res);
  renderEquivProduct(res);
  renderEquivSteps(res);

  setVisible('eq-empty', false);
  setVisible('eq-empty-product', false);
  setVisible('eq-empty-steps', false);
  setVisible('eq-empty-graphs', false);

  document.getElementById('eq-result-body').style.display = 'block';
  document.getElementById('eq-product-body').style.display = 'block';
  document.getElementById('eq-steps-body').style.display = 'block';
  document.getElementById('eq-graphs-body').style.display = 'block';

  if (document.getElementById('eq-tab-graphs').style.display !== 'none') {
    renderEquivGraphs(res);
  }
}

function renderEquivSummary(r) {
  const { equivalent, origA, origB, normA, normB, productStates, mismatchPairs, firstMismatch, distinguishingString, traceA, traceB, unionAlpha, alphabetsDiffer } = r;

  let h = `<div class="stat-row stat-row-4">
    <div class="stat-card"><div class="val" style="color:var(--blue)">${origA.states.length}</div><div class="lbl">DFA A States</div></div>
    <div class="stat-card"><div class="val" style="color:var(--purple)">${origB.states.length}</div><div class="lbl">DFA B States</div></div>
    <div class="stat-card"><div class="val" style="color:var(--teal)">${productStates.length}</div><div class="lbl">Reachable Pairs</div></div>
    <div class="stat-card"><div class="val" style="color:${equivalent ? 'var(--green)' : 'var(--red)'}">${mismatchPairs.length}</div><div class="lbl">Mismatch Pairs</div></div>
  </div>`;

  if (equivalent) {
    h += `<div class="test-result accept" style="margin-bottom:14px">
      ✓ EQUIVALENT — L(DFA A) = L(DFA B)
      <div class="test-trace">All ${productStates.length} reachable state pair(s) in A × B agree on acceptance over Σ = {${unionAlpha.join(', ')}}.</div>
    </div>`;
  } else {
    const strDisplay = distinguishingString.length === 0 ? 'ε (empty string)' : `"${distinguishingString.join('')}"`;
    const aAcc = firstMismatch.isAcceptA ? 'ACCEPT' : 'REJECT';
    const bAcc = firstMismatch.isAcceptB ? 'ACCEPT' : 'REJECT';
    h += `<div class="test-result reject" style="margin-bottom:14px">
      ✗ NOT EQUIVALENT — L(DFA A) ≠ L(DFA B)
      <div class="test-trace">Shortest distinguishing string: <strong style="color:var(--amber2)">${strDisplay}</strong> at mismatch pair ${firstMismatch.key}</div>
      <div class="test-trace" style="margin-top:4px">DFA A: ${traceA.join(' → ')} (${aAcc}) &nbsp;|&nbsp; DFA B: ${traceB.join(' → ')} (${bAcc})</div>
    </div>`;
  }

  if (alphabetsDiffer) {
    h += `<div class="info-box">ℹ Alphabets were normalized by union: Σ = {${unionAlpha.join(', ')}}. Missing transitions were routed to an explicit non-accepting trap state.</div>`;
  }

  h += `<div class="eq-summary-grid">
    <div class="panel">
      <div class="panel-head">DFA A Summary</div>
      <div class="panel-body">
        <div style="font-size:11px;line-height:1.8">
          <div><span style="color:var(--muted)">States:</span> { ${origA.states.join(', ')} }</div>
          <div><span style="color:var(--muted)">Alphabet:</span> { ${origA.alpha.join(', ')} }</div>
          <div><span style="color:var(--muted)">Initial:</span> <span class="hl">${origA.startState}</span></div>
          <div><span style="color:var(--muted)">Accepting:</span> { ${origA.acceptStates.join(', ') || '∅'} }</div>
          ${r.normInfoA.addedDeadState ? `<div style="color:var(--amber2);font-size:10px">Normalized trap state added: ${r.normInfoA.deadStateName}</div>` : ''}
        </div>
      </div>
    </div>
    <div class="panel">
      <div class="panel-head">DFA B Summary</div>
      <div class="panel-body">
        <div style="font-size:11px;line-height:1.8">
          <div><span style="color:var(--muted)">States:</span> { ${origB.states.join(', ')} }</div>
          <div><span style="color:var(--muted)">Alphabet:</span> { ${origB.alpha.join(', ')} }</div>
          <div><span style="color:var(--muted)">Initial:</span> <span class="hl">${origB.startState}</span></div>
          <div><span style="color:var(--muted)">Accepting:</span> { ${origB.acceptStates.join(', ') || '∅'} }</div>
          ${r.normInfoB.addedDeadState ? `<div style="color:var(--amber2);font-size:10px">Normalized trap state added: ${r.normInfoB.deadStateName}</div>` : ''}
        </div>
      </div>
    </div>
  </div>`;

  if (mismatchPairs.length > 0) {
    h += `<div class="panel"><div class="panel-head">⚠ Symmetric Difference Accepting Mismatch States (L(A) ⊕ L(B))</div><div class="panel-body"><div class="chips">`;
    for (const mp of mismatchPairs) {
      const detail = mp.isAcceptA ? 'A∈F, B∉F' : 'A∉F, B∈F';
      h += `<span class="chip red">${mp.key} [${detail}]</span>`;
    }
    h += `</div></div></div>`;
  }

  document.getElementById('eq-result-body').innerHTML = h;
}

function renderEquivProduct(r) {
  const { productStates, productTransitions, unionAlpha } = r;

  let h = `<div class="panel">
    <div class="panel-head">
      ⊗ Product Automaton A × B (Reachable BFS States)
      <span style="color:var(--green);font-size:9px">✓ agree</span>
      <span style="color:var(--red);font-size:9px">✕ mismatch (L(A) ⊕ L(B))</span>
    </div>
    <div class="panel-body"><div class="tbl-wrap"><table><thead><tr>
      <th>Product State</th><th>A ∈ FA?</th><th>B ∈ FB?</th><th>Status</th>`;
  for (const sym of unionAlpha) h += `<th>δ(${sym})</th>`;
  h += `</tr></thead><tbody>`;

  for (const st of productStates) {
    const lbl = (st.isStart ? '→ ' : '') + st.key + (st.isMismatch ? ' ★' : '');
    const statusBadge = st.isMismatch
      ? `<span class="access-badge-no">✕ Mismatch</span>`
      : `<span class="access-badge-yes">✓ Agree</span>`;
    h += `<tr>
      <td class="st">${lbl}</td>
      <td>${st.isAcceptA ? 'Yes' : 'No'}</td>
      <td>${st.isAcceptB ? 'Yes' : 'No'}</td>
      <td>${statusBadge}</td>`;
    for (const sym of unionAlpha) {
      h += `<td>${productTransitions[st.key]?.[sym] || '—'}</td>`;
    }
    h += `</tr>`;
  }

  h += `</tbody></table></div></div></div>`;
  document.getElementById('eq-product-body').innerHTML = h;
}

function renderEquivSteps(r) {
  let h = `<div class="step-list">`;
  r.steps.forEach((step, idx) => {
    let body = '';
    if (step.type === 'norm' || step.type === 'init') {
      body = step.text;
    } else if (step.type === 'mismatch') {
      body = `<span style="color:var(--red)">${step.text}</span>`;
    } else if (step.type === 'bfs') {
      const rows = step.transitions.slice(0, 10).map(t =>
        `<span class="hl2">${t.from}</span> <span style="color:var(--muted)">—[${t.sym}]→</span> <span class="${t.mismatch ? 'hl' : 'hl2'}" style="${t.mismatch ? 'color:var(--red)' : ''}">${t.to}${t.mismatch ? ' (mismatch)' : ''}</span>`
      ).join('<br>');
      const more = step.transitions.length > 10 ? `<br><span style="color:var(--muted);font-size:9px">… and ${step.transitions.length - 10} more pair(s)</span>` : '';
      body = `${step.text}<div style="margin-top:6px;font-size:10px;line-height:1.7">${rows}${more}</div>`;
    } else if (step.type === 'verdict') {
      body = `<span style="color:${step.equivalent ? 'var(--green)' : 'var(--red)'};font-weight:700">${step.text}</span>`;
    }
    h += `<div class="step-item"><div class="step-num">${idx + 1}</div><div class="step-text">${body}</div></div>`;
  });
  h += `</div>`;
  document.getElementById('eq-steps-body').innerHTML = h;
}

function renderEquivGraphs(r) {
  const div = document.getElementById('eq-graphs-body');
  const n1 = r.normA.states.length;
  const n2 = r.normB.states.length;
  const h1 = Math.max(380, n1 * 100);
  const h2 = Math.max(380, n2 * 100);

  div.innerHTML = `
    <div class="graph-wrap">
      <h3>DFA A ${r.normInfoA.addedDeadState ? '(Normalized)' : ''} <span class="badge before">${n1} states</span></h3>
      <canvas id="cv-eq-a" style="height:${h1}px"></canvas>
    </div>
    <div class="graph-wrap">
      <h3>DFA B ${r.normInfoB.addedDeadState ? '(Normalized)' : ''} <span class="badge after">${n2} states</span></h3>
      <canvas id="cv-eq-b" style="height:${h2}px"></canvas>
    </div>`;

  setTimeout(() => {
    drawDFA('cv-eq-a', r.normA);
    drawDFA('cv-eq-b', r.normB);
  }, 60);
}

window.EQUIV_SAMPLES = EQUIV_SAMPLES;
window.loadEquivSample = loadEquivSample;
window.importFileToEquiv = importFileToEquiv;
window.exportEquivJFLAP = exportEquivJFLAP;
window.switchEquivTab = switchEquivTab;
window.runEquivalence = runEquivalence;
window.lastEquivResult = lastEquivResult;
