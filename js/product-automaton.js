// ════════════════════════════════════════════════════════════
// product-automaton.js — Product Automaton & Symmetric Difference
// ════════════════════════════════════════════════════════════

/**
 * Validates and parses DFA text fields into a standard DFA object.
 * Used by Equivalence Checking and shared validation.
 */
function parseStrictDFA({ statesText, alphaText, transText, startText, acceptText, label = 'DFA' }) {
  const states = statesText.split(',').map(s => s.trim()).filter(Boolean);
  const alpha = alphaText.split(',').map(s => s.trim()).filter(Boolean);
  const start = startText.trim();
  const accept = acceptText.split(',').map(s => s.trim()).filter(Boolean);

  if (!states.length) throw new Error(`${label}: State list is empty`);
  if (new Set(states).size !== states.length) {
    const dup = states.find((s, i) => states.indexOf(s) !== i);
    throw new Error(`${label}: Duplicate state name "${dup}"`);
  }
  if (!alpha.length) throw new Error(`${label}: Alphabet is empty`);
  if (new Set(alpha).size !== alpha.length) {
    const dup = alpha.find((a, i) => alpha.indexOf(a) !== i);
    throw new Error(`${label}: Duplicate alphabet symbol "${dup}"`);
  }
  if (!start) throw new Error(`${label}: Initial state is not specified`);
  if (!states.includes(start)) throw new Error(`${label}: Initial state "${start}" is not in the state list`);
  for (const a of accept) {
    if (!states.includes(a)) throw new Error(`${label}: Accept state "${a}" is not in the state list`);
  }

  const transitions = {};
  states.forEach(s => { transitions[s] = {}; });

  for (const line of transText.trim().split('\n')) {
    if (!line.trim()) continue;
    const m = line.match(/^([^,]+),([^=]+)=(.+)$/);
    if (!m) throw new Error(`${label}: Invalid transition format "${line}". Expected: state,symbol=target`);
    const [, from, sym, to] = m.map(x => x.trim());
    if (!states.includes(from)) throw new Error(`${label}: Undefined source state "${from}"`);
    if (!states.includes(to)) throw new Error(`${label}: Undefined target state "${to}"`);
    if (!alpha.includes(sym)) throw new Error(`${label}: Undefined symbol "${sym}"`);
    if (transitions[from][sym] !== undefined && transitions[from][sym] !== to) {
      throw new Error(`${label}: Non-deterministic transition for (${from}, ${sym}) → ${transitions[from][sym]} and ${to}`);
    }
    transitions[from][sym] = to;
  }

  // Verify total transition function over the DFA's own alphabet
  const missing = [];
  for (const s of states) {
    for (const sym of alpha) {
      if (transitions[s][sym] === undefined) {
        missing.push(`(${s}, ${sym})`);
      }
    }
  }
  if (missing.length) {
    const preview = missing.slice(0, 4).join(', ') + (missing.length > 4 ? ` … (+${missing.length - 4} more)` : '');
    throw new Error(`${label}: Missing transition(s) for ${preview}. A DFA transition function must be total.`);
  }

  return {
    states,
    alpha,
    startState: start,
    acceptStates: [...new Set(accept)],
    transitions
  };
}

/**
 * Normalizes a DFA over a unified alphabet by adding an explicit non-accepting
 * dead/trap state if any transitions for symbols in unionAlpha are missing.
 */
function normalizeDFAForAlphabet(dfa, unionAlpha) {
  let needsDead = false;
  for (const s of dfa.states) {
    for (const sym of unionAlpha) {
      if (!dfa.transitions[s] || dfa.transitions[s][sym] === undefined) {
        needsDead = true;
        break;
      }
    }
    if (needsDead) break;
  }

  const states = [...dfa.states];
  const transitions = {};
  for (const s of dfa.states) {
    transitions[s] = { ...(dfa.transitions[s] || {}) };
  }

  let deadStateName = null;
  if (needsDead) {
    deadStateName = 'DEAD';
    let idx = 1;
    while (states.includes(deadStateName)) {
      deadStateName = `DEAD_${idx++}`;
    }
    states.push(deadStateName);
    transitions[deadStateName] = {};
    for (const sym of unionAlpha) {
      transitions[deadStateName][sym] = deadStateName;
    }
    for (const s of states) {
      for (const sym of unionAlpha) {
        if (transitions[s][sym] === undefined) {
          transitions[s][sym] = deadStateName;
        }
      }
    }
  }

  return {
    dfa: {
      states,
      alpha: [...unionAlpha],
      startState: dfa.startState,
      acceptStates: [...dfa.acceptStates],
      transitions
    },
    addedDeadState: needsDead,
    deadStateName
  };
}

/**
 * Checks language equivalence of DFA A and DFA B using the Product Automaton
 * and Symmetric Difference BFS construction.
 */
function checkDFAEquivalence(dfaA, dfaB) {
  const unionAlpha = Array.from(new Set([...dfaA.alpha, ...dfaB.alpha]));
  const alphabetsDiffer =
    dfaA.alpha.length !== dfaB.alpha.length ||
    dfaA.alpha.some(sym => !dfaB.alpha.includes(sym));

  const normInfoA = normalizeDFAForAlphabet(dfaA, unionAlpha);
  const normInfoB = normalizeDFAForAlphabet(dfaB, unionAlpha);
  const normA = normInfoA.dfa;
  const normB = normInfoB.dfa;

  const steps = [];
  if (alphabetsDiffer) {
    steps.push({
      type: 'norm',
      text: `Alphabets differ (ΣA = {${dfaA.alpha.join(', ')}}, ΣB = {${dfaB.alpha.join(', ')}}). Normalized to union Σ = {${unionAlpha.join(', ')}}` +
        (normInfoA.addedDeadState ? ` with trap state "${normInfoA.deadStateName}" in DFA A` : '') +
        (normInfoB.addedDeadState ? ` with trap state "${normInfoB.deadStateName}" in DFA B` : '') + '.'
    });
  } else {
    steps.push({
      type: 'norm',
      text: `Both DFAs share the same alphabet Σ = {${unionAlpha.join(', ')}}.`
    });
  }

  const pairKey = (qA, qB) => `(${qA}, ${qB})`;
  const startKey = pairKey(normA.startState, normB.startState);

  steps.push({
    type: 'init',
    text: `Initialize Product Automaton A × B at start pair ${startKey}. Symmetric difference accepts pairs where (qA ∈ FA) ⊕ (qB ∈ FB).`
  });

  const visited = new Map(); // key -> { key, qA, qB, isAcceptA, isAcceptB, isMismatch, isStart }
  const parent = new Map();  // key -> { prevKey, sym } | null
  const productTransitions = {};
  const productStates = [];
  const mismatchPairs = [];

  const createStateObj = (qA, qB) => {
    const isAcceptA = normA.acceptStates.includes(qA);
    const isAcceptB = normB.acceptStates.includes(qB);
    const key = pairKey(qA, qB);
    return {
      key,
      qA,
      qB,
      isAcceptA,
      isAcceptB,
      isMismatch: isAcceptA !== isAcceptB,
      isStart: key === startKey
    };
  };

  const queue = [];
  const startObj = createStateObj(normA.startState, normB.startState);
  visited.set(startKey, startObj);
  parent.set(startKey, null);
  productStates.push(startObj);
  queue.push(startObj);
  if (startObj.isMismatch) {
    mismatchPairs.push(startObj);
    steps.push({
      type: 'mismatch',
      text: `Accepting mismatch found immediately at start pair ${startKey}: ${startObj.qA} is ${startObj.isAcceptA ? 'accepting' : 'non-accepting'} in A, whereas ${startObj.qB} is ${startObj.isAcceptB ? 'accepting' : 'non-accepting'} in B.`
    });
  }

  let bfsLevel = 0;
  while (queue.length > 0) {
    const levelSize = queue.length;
    const discoveredInLevel = [];

    for (let i = 0; i < levelSize; i++) {
      const cur = queue.shift();
      productTransitions[cur.key] = {};

      for (const sym of unionAlpha) {
        const nextA = normA.transitions[cur.qA][sym];
        const nextB = normB.transitions[cur.qB][sym];
        const nextKey = pairKey(nextA, nextB);
        productTransitions[cur.key][sym] = nextKey;

        if (!visited.has(nextKey)) {
          const nextObj = createStateObj(nextA, nextB);
          visited.set(nextKey, nextObj);
          parent.set(nextKey, { prevKey: cur.key, sym });
          productStates.push(nextObj);
          queue.push(nextObj);
          discoveredInLevel.push({ from: cur.key, sym, to: nextKey, mismatch: nextObj.isMismatch });

          if (nextObj.isMismatch) {
            mismatchPairs.push(nextObj);
          }
        }
      }
    }

    if (discoveredInLevel.length > 0) {
      bfsLevel++;
      steps.push({
        type: 'bfs',
        level: bfsLevel,
        text: `BFS Depth ${bfsLevel}: discovered ${discoveredInLevel.length} reachable product state(s).`,
        transitions: discoveredInLevel
      });
    }
  }

  const equivalent = mismatchPairs.length === 0;
  let firstMismatch = null;
  let distinguishingString = null;
  let traceA = [];
  let traceB = [];

  if (!equivalent) {
    firstMismatch = mismatchPairs[0];
    // Reconstruct shortest distinguishing string via BFS parent pointers
    const chars = [];
    let cursor = firstMismatch.key;
    while (parent.get(cursor) !== null) {
      const edge = parent.get(cursor);
      chars.push(edge.sym);
      cursor = edge.prevKey;
    }
    chars.reverse();
    distinguishingString = chars;

    // Trace the distinguishing string through both normalized DFAs
    let curA = normA.startState;
    let curB = normB.startState;
    traceA = [curA];
    traceB = [curB];
    for (const sym of distinguishingString) {
      curA = normA.transitions[curA][sym];
      curB = normB.transitions[curB][sym];
      traceA.push(curA);
      traceB.push(curB);
    }

    const strLabel = distinguishingString.length === 0 ? 'ε (empty string)' : `"${distinguishingString.join('')}"`;
    steps.push({
      type: 'verdict',
      equivalent: false,
      text: `NOT EQUIVALENT — ${mismatchPairs.length} reachable symmetric-difference mismatch state(s) found. Shortest distinguishing string: ${strLabel}.`
    });
  } else {
    steps.push({
      type: 'verdict',
      equivalent: true,
      text: `EQUIVALENT — All ${productStates.length} reachable product state(s) agree on acceptance. L(A) = L(B).`
    });
  }

  return {
    equivalent,
    alphabetsDiffer,
    unionAlpha,
    origA: dfaA,
    origB: dfaB,
    normA,
    normB,
    normInfoA,
    normInfoB,
    productStates,
    productTransitions,
    mismatchPairs,
    firstMismatch,
    distinguishingString,
    traceA,
    traceB,
    steps
  };
}

window.parseStrictDFA = parseStrictDFA;
window.normalizeDFAForAlphabet = normalizeDFAForAlphabet;
window.checkDFAEquivalence = checkDFAEquivalence;
