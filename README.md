<div align="center">

<img src="assets/favicon-512.png" width="300" height="300" alt="DFA Minimizer Logo"/>

**DFA state minimization via the table filling algorithm**

[![Demo](https://img.shields.io/badge/demo-live-d4a72c?style=flat-square&logo=github)](https://YOUR_USERNAME.github.io/dfa-minimizer)
[![License](https://img.shields.io/badge/license-MIT-39d0c8?style=flat-square)](#)
[![Vanilla JS](https://img.shields.io/badge/vanilla-javascript-58a6ff?style=flat-square&logo=javascript&logoColor=white)](#)

</div>

---

## What is it?

A web application that takes a Deterministic Finite Automaton (DFA) and reduces it to an equivalent DFA with the minimum possible number of states using the **table filling (Mark)** algorithm. The minimization process is visualized step by step and the result is shown side-by-side with the original DFA on an interactive graph.

> Formal Languages and Automata — Project No: 2

---

## Demo

**→ [YOUR_USERNAME.github.io/dfa-minimizer](https://YOUR_USERNAME.github.io/dfa-minimizer)**

No installation required. You can also just open `index.html` directly in your browser.

---

## Features

| | |
|---|---|
| **Table filling algorithm** | Base marking + propagation iterations + Union-Find merging |
| **Step-by-step breakdown** | Every marked pair per iteration is listed with its reason |
| **Distinguishability table** | Full ✕ / ≡ matrix for all state pairs |
| **Graph visualization** | Original and minimized DFA drawn side-by-side on canvas |
| **String tester** | Test any input string on the minimized DFA; shows transition trace and accept/reject reason |
| **Reachability analysis** | BFS from the start state to detect unreachable states |
| **JSON support** | Load a DFA from file; download a ready-made example JSON |
| **4 built-in examples** | One-click example DFAs to get started immediately |

---

## Usage

### Manual Input

Enter the DFA definition in the left panel:

| Field | Format | Example |
|---|---|---|
| States | comma-separated | `q0, q1, q2, q3` |
| Alphabet | comma-separated | `a, b` |
| Transition Function | one rule per line | `q0,a=q1` |
| Start State | single state name | `q0` |
| Accept States | comma-separated | `q2, q3` |

Click **MİNİMİZE ET**. Results are available across five tabs: Summary, Distinguishability Table, Step-by-Step, Graph, and String Test.

### JSON Input

Download an example with the **⇓ Example** button, edit it, then load it with **⇑ Load JSON**.

```json
{
  "states":       ["q0", "q1", "q2", "q3"],
  "alphabet":     ["a", "b"],
  "startState":   "q0",
  "acceptStates": ["q2", "q3"],
  "transitions": {
    "q0": { "a": "q1", "b": "q0" },
    "q1": { "a": "q2", "b": "q0" },
    "q2": { "a": "q2", "b": "q3" },
    "q3": { "a": "q2", "b": "q0" }
  }
}
```

---

## Algorithm

The table filling algorithm runs in three phases:

1. **Base marking** — all pairs `(p, q)` where one is an accept state and the other is not are marked as distinguishable.
2. **Propagation** — for any symbol `a`, if `(δ(p,a), δ(q,a))` is already marked, then `(p, q)` is marked too. Repeats until no new pairs are marked.
3. **Merging** — unmarked pairs are equivalent. They are grouped via Union-Find and each group is represented as a single state in the minimized DFA.

---

## Project Structure

```
dfa-minimizer/
├── index.html          # HTML skeleton
├── assets/
│   └── favicon.svg     # Site icon
├── css/
│   └── style.css       # Styles
├── js/
│   └── app.js          # All application logic
└── README.md
```

---

## Tech Stack

- Vanilla JavaScript (ES6+) — zero dependencies
- HTML5 Canvas — DFA graph rendering
- IBM Plex Mono / IBM Plex Sans (Google Fonts)
