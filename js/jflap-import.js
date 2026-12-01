// ════════════════════════════════════════════════════════════
// jflap-import.js — JFLAP (.jff) XML Parser & Validator
// ════════════════════════════════════════════════════════════

/**
 * Parses a JFLAP .jff XML string into the application's internal DFA format.
 * Validates structure, enforces determinism, and completes partial DFAs
 * with an explicit trap state if needed.
 *
 * @param {string} xmlText
 * @returns {{ dfa: Object, meta: Object }}
 */
function parseJFLAP(xmlText) {
  if (!xmlText || !xmlText.trim()) {
    throw new Error('The .jff file is empty.');
  }

  const parser = new DOMParser();
  const doc = parser.parseFromString(xmlText, 'application/xml');
  const parseErr = doc.querySelector('parsererror');
  if (parseErr) {
    throw new Error('Invalid XML syntax in .jff file.');
  }

  const structure = doc.querySelector('structure');
  if (!structure) {
    throw new Error('Invalid JFLAP file: missing <structure> root element.');
  }

  const typeEl = structure.querySelector(':scope > type');
  const typeVal = typeEl ? typeEl.textContent.trim().toLowerCase() : '';
  if (typeVal !== 'fa') {
    throw new Error(
      typeVal
        ? `Unsupported JFLAP automaton type "${typeVal}". Only Finite Automata (<type>fa</type>) are supported.`
        : 'Invalid JFLAP file: missing <type>fa</type> declaration.'
    );
  }

  const automaton = structure.querySelector(':scope > automaton');
  if (!automaton) {
    throw new Error('Invalid JFLAP file: missing <automaton> element.');
  }

  const stateEls = Array.from(automaton.querySelectorAll(':scope > state'));
  if (!stateEls.length) {
    throw new Error('The JFLAP automaton contains no <state> elements.');
  }

  const idToName = {};
  const states = [];
  const seenNames = new Set();
  const initialStates = [];
  const acceptStates = [];

  for (const stEl of stateEls) {
    const id = stEl.getAttribute('id');
    if (id === null || id === '') {
      throw new Error('A <state> element is missing its required "id" attribute.');
    }
    if (Object.prototype.hasOwnProperty.call(idToName, id)) {
      throw new Error(`Duplicate state id "${id}" in .jff file.`);
    }

    const rawName = (stEl.getAttribute('name') || `q${id}`).trim();
    if (!rawName) {
      throw new Error(`State id "${id}" has an empty name.`);
    }
    if (seenNames.has(rawName)) {
      throw new Error(`Duplicate state name "${rawName}" in .jff file. State names must be unique.`);
    }

    seenNames.add(rawName);
    idToName[id] = rawName;
    states.push(rawName);

    if (stEl.querySelector(':scope > initial')) {
      initialStates.push(rawName);
    }
    if (stEl.querySelector(':scope > final')) {
      acceptStates.push(rawName);
    }
  }

  if (initialStates.length === 0) {
    throw new Error('No initial state found in .jff file (missing <initial/> tag).');
  }
  if (initialStates.length > 1) {
    throw new Error(
      `Multiple initial states found (${initialStates.join(', ')}). Only deterministic finite automata with a single initial state are supported.`
    );
  }

  const startState = initialStates[0];
  const transEls = Array.from(automaton.querySelectorAll(':scope > transition'));
  if (!transEls.length) {
    throw new Error('No transitions found in .jff file. At least one transition is required to determine the input alphabet.');
  }

  const transitions = {};
  states.forEach(s => { transitions[s] = {}; });
  const alphaSet = new Set();

  for (const trEl of transEls) {
    const fromId = trEl.querySelector(':scope > from')?.textContent.trim();
    const toId = trEl.querySelector(':scope > to')?.textContent.trim();
    const readEl = trEl.querySelector(':scope > read');
    const sym = readEl ? readEl.textContent.trim() : '';

    if (!fromId || !Object.prototype.hasOwnProperty.call(idToName, fromId)) {
      throw new Error(`Transition references unknown source state id "${fromId || ''}".`);
    }
    if (!toId || !Object.prototype.hasOwnProperty.call(idToName, toId)) {
      throw new Error(`Transition references unknown target state id "${toId || ''}".`);
    }

    const fromName = idToName[fromId];
    const toName = idToName[toId];

    if (!sym) {
      throw new Error(
        `Epsilon (λ/ε) transition detected from "${fromName}" to "${toName}". This automaton is an NFA — please determinize it in JFLAP (Convert → Convert NFA to DFA) before importing.`
      );
    }
    if (sym.includes(',') || sym.includes('=')) {
      throw new Error(`Unsupported transition label "${sym}". Labels must not contain "," or "=".`);
    }

    if (Object.prototype.hasOwnProperty.call(transitions[fromName], sym)) {
      const existing = transitions[fromName][sym];
      if (existing !== toName) {
        throw new Error(
          `Non-deterministic transition detected: state "${fromName}" has multiple transitions on "${sym}" (to "${existing}" and "${toName}"). Determinization is required before DFA minimization or equivalence checking.`
        );
      }
      // Duplicate identical transition; ignore safely
      continue;
    }

    transitions[fromName][sym] = toName;
    alphaSet.add(sym);
  }

  const alpha = Array.from(alphaSet);

  // Check if any (state, symbol) transitions are missing (partial DFA in JFLAP)
  const missingPairs = [];
  for (const s of states) {
    for (const sym of alpha) {
      if (!transitions[s][sym]) {
        missingPairs.push(`(${s}, ${sym})`);
      }
    }
  }

  let addedDeadState = false;
  let deadStateName = null;

  if (missingPairs.length > 0) {
    deadStateName = 'DEAD';
    let suffix = 1;
    while (seenNames.has(deadStateName)) {
      deadStateName = `DEAD_${suffix++}`;
    }
    states.push(deadStateName);
    transitions[deadStateName] = {};
    for (const sym of alpha) {
      transitions[deadStateName][sym] = deadStateName;
    }
    for (const s of states) {
      for (const sym of alpha) {
        if (!transitions[s][sym]) {
          transitions[s][sym] = deadStateName;
        }
      }
    }
    addedDeadState = true;
  }

  return {
    dfa: {
      states,
      alpha,
      startState,
      acceptStates,
      transitions
    },
    meta: {
      originalStateCount: stateEls.length,
      transitionCount: transEls.length,
      addedDeadState,
      deadStateName,
      completedTransitions: missingPairs.length
    }
  };
}

/**
 * Formats an internal DFA object back into the sidebar text-field representation.
 *
 * @param {Object} dfa
 * @returns {{ states: string, alpha: string, trans: string, start: string, accept: string }}
 */
function dfaToFormFields(dfa) {
  const lines = [];
  for (const st of dfa.states) {
    for (const sym of dfa.alpha) {
      const target = dfa.transitions[st]?.[sym];
      if (target !== undefined) {
        lines.push(`${st},${sym}=${target}`);
      }
    }
  }
  return {
    states: dfa.states.join(', '),
    alpha: dfa.alpha.join(', '),
    trans: lines.join('\n'),
    start: dfa.startState,
    accept: dfa.acceptStates.join(', ')
  };
}

window.parseJFLAP = parseJFLAP;
window.dfaToFormFields = dfaToFormFields;
