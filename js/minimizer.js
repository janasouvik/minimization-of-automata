// ════════════════════════════════════════════════════════════
// minimizer.js — Minimization Helpers, JFLAP Export & Section Hub
// ════════════════════════════════════════════════════════════

/**
 * Eliminates unreachable states via BFS prior to Table Filling minimization,
 * ensuring the resulting minimized DFA is minimal and language-equivalent
 * even when the input DFA contains disconnected/unreachable states.
 *
 * @param {Object} dfa
 * @param {Function} coreTableFillFn
 * @returns {Object}
 */
function minimizeWithReachability(dfa, coreTableFillFn) {
  const reached = reachableStates(dfa);
  const unreachable = dfa.states.filter(s => !reached.has(s));

  if (unreachable.length === 0) {
    const res = coreTableFillFn(dfa);
    res.tableStates = dfa.states;
    res.unreachableStates = [];
    return res;
  }

  const activeStates = dfa.states.filter(s => reached.has(s));
  const activeAccept = dfa.acceptStates.filter(s => reached.has(s));
  const activeTransitions = {};
  for (const s of activeStates) {
    activeTransitions[s] = {};
    for (const sym of dfa.alpha) {
      activeTransitions[s][sym] = dfa.transitions[s][sym];
    }
  }

  const activeDFA = {
    states: activeStates,
    alpha: dfa.alpha,
    startState: dfa.startState,
    acceptStates: activeAccept,
    transitions: activeTransitions
  };

  const res = coreTableFillFn(activeDFA);
  res.origDFA = dfa;
  res.tableStates = activeStates;
  res.unreachableStates = unreachable;
  res.steps.unshift({
    type: 'unreachable',
    text: `Reachability pre-check (BFS): eliminated ${unreachable.length} unreachable state(s): ${unreachable.join(', ')}.`,
    unreachable
  });

  // Update merge step text to reflect total reduction from original state count
  const mergeStep = res.steps.find(s => s.type === 'merge');
  if (mergeStep) {
    mergeStep.text = `Merging: ${dfa.states.length} original states (${activeStates.length} reachable) → ${res.minDFA.states.length} states`;
  }

  return res;
}

/**
 * Exports either the original or minimized DFA from the Minimizer tab as .jff.
 */
function exportMinimizerJFLAP(which) {
  if (!lastResult) {
    alert('Run minimization first before exporting.');
    return;
  }
  if (which === 'orig') {
    downloadJFLAP(lastResult.origDFA, 'original_dfa.jff');
  } else {
    downloadJFLAP(lastResult.minDFA, 'minimized_dfa.jff');
  }
}

// ── JFLAP Hub Tab State & Handlers ────────────────────────────
let inspectedJflapData = null;

function handleJflapInspectFile(event) {
  const file = event.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = e => {
    const out = document.getElementById('jflap-inspect-result');
    try {
      const xmlText = e.target.result;
      const { dfa, meta } = parseJFLAP(xmlText);
      inspectedJflapData = { dfa, meta, fileName: file.name, xmlText };
      renderJflapInspection(inspectedJflapData);
    } catch (err) {
      inspectedJflapData = null;
      if (out) {
        out.style.display = 'block';
        out.innerHTML = `<div class="error-msg">⚠ JFLAP Validation Error (${file.name})<br><span style="font-size:10px;font-weight:400">${err.message}</span></div>`;
      }
    }
    event.target.value = '';
  };
  reader.onerror = () => {
    alert('Failed to read .jff file.');
    event.target.value = '';
  };
  reader.readAsText(file);
}

function renderJflapInspection(data) {
  const { dfa, meta, fileName } = data;
  const out = document.getElementById('jflap-inspect-result');
  if (!out) return;
  out.style.display = 'block';

  let h = `<div class="test-result accept" style="margin-bottom:12px;text-align:left">
    ✓ Valid JFLAP DFA Imported: ${fileName}
    <div class="test-trace" style="color:var(--text)">
      States: ${dfa.states.length} &nbsp;|&nbsp; Alphabet: { ${dfa.alpha.join(', ')} } &nbsp;|&nbsp; Initial: ${dfa.startState} &nbsp;|&nbsp; Accepting: { ${dfa.acceptStates.join(', ') || '∅'} }
    </div>
    ${meta.addedDeadState ? `<div class="test-trace" style="color:var(--amber2);margin-top:4px">Note: Completed ${meta.completedTransitions} missing transition(s) using explicit trap state "${meta.deadStateName}".</div>` : ''}
  </div>`;

  h += `<div class="jflap-actions-row">
    <button class="test-btn" onclick="sendInspectedJflap('min')">→ Load into DFA Minimization</button>
    <button class="test-btn" onclick="sendInspectedJflap('eq-a')">→ Load into Equivalence (DFA A)</button>
    <button class="test-btn" onclick="sendInspectedJflap('eq-b')">→ Load into Equivalence (DFA B)</button>
    <button class="dl-btn" onclick="downloadJFLAP(inspectedJflapData.dfa, 'normalized_' + inspectedJflapData.fileName)">⇓ Export Normalized .jff</button>
  </div>`;

  h += `<div class="panel" style="margin-top:12px">
    <div class="panel-head">δ Parsed Transition Table</div>
    <div class="panel-body"><div class="tbl-wrap"><table><thead><tr><th>State</th>`;
  for (const sym of dfa.alpha) h += `<th>${sym}</th>`;
  h += `</tr></thead><tbody>`;
  for (const st of dfa.states) {
    const isSt = st === dfa.startState;
    const isAc = dfa.acceptStates.includes(st);
    const lbl = (isSt ? '→ ' : '') + st + (isAc ? ' ★' : '');
    h += `<tr><td class="st">${lbl}</td>`;
    for (const sym of dfa.alpha) h += `<td>${dfa.transitions[st]?.[sym] || '—'}</td>`;
    h += `</tr>`;
  }
  h += `</tbody></table></div></div></div>`;

  out.innerHTML = h;
}

function sendInspectedJflap(target) {
  if (!inspectedJflapData) return;
  const fields = dfaToFormFields(inspectedJflapData.dfa);
  if (target === 'min') {
    document.getElementById('inp-states').value = fields.states;
    document.getElementById('inp-alpha').value = fields.alpha;
    document.getElementById('inp-trans').value = fields.trans;
    document.getElementById('inp-start').value = fields.start;
    document.getElementById('inp-accept').value = fields.accept;
    switchSection('minimizer');
    runMinimization();
  } else if (target === 'eq-a') {
    fillEquivSide('a', fields);
    switchSection('equivalence');
  } else if (target === 'eq-b') {
    fillEquivSide('b', fields);
    switchSection('equivalence');
  }
}

function exportFromJflapHub(target) {
  if (target === 'min-orig') {
    try {
      const dfa = parseDFA();
      downloadJFLAP(dfa, 'original_dfa.jff');
    } catch (err) {
      alert('Cannot export Original DFA from Minimizer: ' + err.message);
    }
  } else if (target === 'min-result') {
    if (!lastResult) {
      alert('Run DFA Minimization first to generate a minimized DFA.');
      return;
    }
    downloadJFLAP(lastResult.minDFA, 'minimized_dfa.jff');
  } else if (target === 'eq-a') {
    exportEquivJFLAP('a');
  } else if (target === 'eq-b') {
    exportEquivJFLAP('b');
  }
}

/**
 * Switches top-level workspace sections:
 * 'minimizer' | 'equivalence' | 'jflap' | 'help'
 */
function switchSection(sectionId) {
  document.querySelectorAll('.nav-btn').forEach(b => {
    b.classList.toggle('active', b.dataset.section === sectionId);
  });
  document.querySelectorAll('.app-section').forEach(sec => {
    sec.style.display = sec.id === `section-${sectionId}` ? '' : 'none';
  });

  if (sectionId === 'minimizer' && lastResult) {
    const graphTab = document.getElementById('tab-graph');
    if (graphTab && graphTab.style.display !== 'none') {
      renderGraph(lastResult);
    }
  }
  if (sectionId === 'equivalence' && lastEquivResult) {
    const eqGraphTab = document.getElementById('eq-tab-graphs');
    if (eqGraphTab && eqGraphTab.style.display !== 'none') {
      renderEquivGraphs(lastEquivResult);
    }
  }
}

window.minimizeWithReachability = minimizeWithReachability;
window.exportMinimizerJFLAP = exportMinimizerJFLAP;
window.handleJflapInspectFile = handleJflapInspectFile;
window.sendInspectedJflap = sendInspectedJflap;
window.exportFromJflapHub = exportFromJflapHub;
window.switchSection = switchSection;
