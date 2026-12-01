# Equivalence and Minimization of Automata Using JFLAP Tool

<div align="center">

<img src="assets/favicon-512.png" width="180" height="180" alt="DFA Minimizer Logo"/>

**Formal Languages & Automata Theory — Undergraduate Computer Science Project**

[![Live Site](https://img.shields.io/badge/GitHub%20Pages-live-d4a72c?style=flat-square&logo=github)](https://janasouvik.github.io/minimization-of-automata/)
[![Vanilla JS](https://img.shields.io/badge/vanilla-javascript-58a6ff?style=flat-square&logo=javascript&logoColor=white)](#)
[![JFLAP Compatible](https://img.shields.io/badge/JFLAP-.jff%20compatible-39d0c8?style=flat-square)](#)
[![Zero Dependencies](https://img.shields.io/badge/dependencies-none-3fb950?style=flat-square)](#)

**Live Deployment:** [https://janasouvik.github.io/minimization-of-automata/](https://janasouvik.github.io/minimization-of-automata/)

</div>

---

## 1. Project Title
**Equivalence and Minimization of Automata Using JFLAP Tool**

## 2. Abstract
This project presents an interactive, browser-based educational and analytical tool built upon the existing DFA Minimizer foundation to demonstrate **Deterministic Finite Automaton (DFA) Minimization** and **DFA Language Equivalence Checking**, integrated with **JFLAP (`.jff`)** XML import and export compatibility. The application implements the **Table Filling (Myhill–Nerode) Algorithm** with BFS reachability pre-filtering and Union-Find state merging for minimization, alongside the **Product Automaton and Symmetric Difference BFS Algorithm** for equivalence checking and shortest distinguishing string generation. Students and faculty can design automata visually in desktop JFLAP, import `.jff` files directly into the web application for step-by-step inspection, export minimized or test automata back to `.jff`, and independently cross-verify results inside JFLAP.

## 3. Introduction
Deterministic Finite Automata (DFAs) form the mathematical backbone of lexical analysis, pattern matching, protocol verification, and digital circuit design. In practice, automata constructed manually or derived from regular expressions and NFAs frequently contain redundant equivalent states or unreachable states. Minimizing a DFA yields a canonical minimal automaton with the fewest possible states accepting the exact same regular language. Similarly, deciding whether two distinct DFAs recognize the same language is a fundamental decision problem in Formal Languages and Automata Theory. While **JFLAP** is widely used for drawing and simulating automata, it does not always expose every intermediate iteration of distinguishability marking or product-automaton BFS discovery in an interactive web format. This project bridges that gap while preserving full `.jff` file interoperability with JFLAP.

## 4. Problem Statement
Given one or two Deterministic Finite Automata $M = (Q, \Sigma, \delta, q_0, F)$ (entered manually, loaded as JSON, or imported from JFLAP `.jff` files):
1. Determine and construct an equivalent minimal DFA $M_{\min}$ with the minimum number of states, eliminating unreachable states and merging indistinguishable state pairs step by step.
2. Decide whether two DFAs $M_A$ and $M_B$ recognize the exact same language ($L(M_A) = L(M_B)$), even when they have different state counts, different state structures, or different input alphabets, and produce a shortest distinguishing string whenever $L(M_A) \neq L(M_B)$.
3. Provide bidirectional `.jff` XML compatibility with JFLAP for educational workflow integration and independent verification.

## 5. Objectives
- Preserve and translate the existing DFA Minimizer interface completely into clear, professional English using standard Automata Theory terminology.
- Implement BFS reachability elimination prior to Table Filling so DFAs with unreachable states reduce to true minimal form.
- Implement **Automata Equivalence Checking** via the **Product Automaton ($M_A \times M_B$)** and **Symmetric Difference ($L(A) \oplus L(B)$)** method.
- Support alphabet union normalization using explicit non-accepting trap (`DEAD`) states when comparing DFAs with differing alphabets.
- Provide **JFLAP `.jff` XML import and export**, validating determinism and clearly explaining when NFA determinization is required.
- Visualize original, minimized, and compared automata on HTML5 Canvas alongside step-by-step algorithmic traces.

## 6. Software and Hardware Requirements
### Software Requirements
- **Operating System:** macOS, Linux, or Windows
- **Web Browser:** Any modern browser (Google Chrome, Safari, Firefox, Edge) with HTML5 Canvas and ES6+ JavaScript support
- **Optional Local HTTP Server:** Python 3 (`python3 -m http.server`) — or open `index.html` directly
- **JFLAP (for external creation/verification):** JFLAP 7.1 (`JFLAP7.1.jar`) with Java Runtime Environment (JRE 8+)

### Hardware Requirements
- Standard desktop or laptop (e.g., MacBook with 4 GB+ RAM, 50 MB free disk space)

## 7. Technologies Used
- **HTML5** — Semantic workspace layout and HTML5 Canvas for state-transition graph rendering
- **CSS3** — Dark-themed responsive grid/flexbox UI (`IBM Plex Mono` & `IBM Plex Sans`)
- **Vanilla JavaScript (ES6+)** — Zero external runtime frameworks or npm dependencies
- **Browser `DOMParser` & `Blob` / `FileReader` APIs** — Client-side `.jff` XML and `.json` parsing/exporting

## 8. Theory of Finite Automata
A **Deterministic Finite Automaton (DFA)** is formally defined as a 5-tuple:
$$M = (Q, \Sigma, \delta, q_0, F)$$
where:
- $Q$ is a finite, non-empty set of states,
- $\Sigma$ is a finite input alphabet,
- $\delta : Q \times \Sigma \to Q$ is a total transition function,
- $q_0 \in Q$ is the initial (start) state, and
- $F \subseteq Q$ is the set of accepting (final) states.

The extended transition function $\hat{\delta}(q, w)$ processes a string $w \in \Sigma^*$ symbol by symbol. The language accepted by $M$ is $L(M) = \{ w \in \Sigma^* \mid \hat{\delta}(q_0, w) \in F \}$.

## 9. Equivalence of Automata
Two DFAs $M_A$ and $M_B$ are **language-equivalent** if and only if $L(M_A) = L(M_B)$. Equivalently, their symmetric difference language is empty:
$$L(M_A) \oplus L(M_B) = \big(L(M_A) \setminus L(M_B)\big) \cup \big(L(M_B) \setminus L(M_A)\big) = \emptyset$$
If $L(M_A) \neq L(M_B)$, there exists at least one **distinguishing string** $w \in \Sigma^*$ accepted by one automaton and rejected by the other.

## 10. Minimization of DFA
By the **Myhill–Nerode Theorem**, every regular language has a unique minimal DFA (up to isomorphism). Two states $p, q \in Q$ are **equivalent** ($p \equiv q$) if for every string $w \in \Sigma^*$, $\hat{\delta}(p, w) \in F \iff \hat{\delta}(q, w) \in F$. Minimization removes all states unreachable from $q_0$ and collapses each equivalence class $[q]$ into a single merged state.

## 11. Table Filling Algorithm
The **Table Filling (Mark) Algorithm** implemented in `js/app.js` and `js/minimizer.js` executes in four stages:
1. **Reachability Pre-Check (BFS):** Unreachable states from $q_0$ are identified via `reachableStates` and eliminated prior to table construction.
2. **Base Marking:** Every unordered pair $\{p, q\}$ where $p \in F$ and $q \notin F$ (or vice versa) is marked distinguishable (`✕`), as the empty string $\varepsilon$ distinguishes them.
3. **Iterative Propagation:** Unmarked pairs $\{p, q\}$ are repeatedly checked across every symbol $a \in \Sigma$. If $\{\delta(p, a), \delta(q, a)\}$ is already marked distinguishable, $\{p, q\}$ is marked distinguishable. This repeats until a full pass marks no new pairs.
4. **State Merging (Union-Find):** All remaining unmarked pairs are equivalent (`≡`). Disjoint-set Union-Find groups equivalent states into new states $m_0, m_1, \dots$ and constructs the minimized transition function.

## 12. Product Automaton Algorithm
The **Equivalence Checker** (`js/product-automaton.js`) constructs the **Product Automaton** $M_{A \times B}$:
1. **Alphabet Union Normalization:** Compute $\Sigma = \Sigma_A \cup \Sigma_B$. If either DFA lacks transitions on any symbol in $\Sigma$, add an explicit non-accepting `DEAD` trap state so both automata are total over $\Sigma$.
2. **Start Pair:** Begin BFS at $(q_{0A}, q_{0B})$.
3. **BFS Exploration:** For each reachable pair $(p, q)$ and each $a \in \Sigma$, transition to $(\delta_A(p, a), \delta_B(q, a))$, recording BFS parent edges.
4. **Symmetric Difference Check:** A reachable pair $(p, q)$ is a **mismatch state** if $(p \in F_A) \oplus (q \in F_B)$ (one accepts while the other rejects).
5. **Verdict & Shortest Distinguishing String:**
   - If any mismatch pair is reachable, BFS guarantees the first one discovered yields a **shortest distinguishing string** $w$ via parent-pointer backtracking, proving $L(M_A) \neq L(M_B)$.
   - If all reachable pairs agree on acceptance, $L(M_A) = L(M_B)$.

## 13. JFLAP Integration and Workflow
- **Importing (`.jff`):** `js/jflap-import.js` parses JFLAP XML (`<type>fa</type>`), extracts `<state>` (`id`, `name`, `<initial/>`, `<final/>`) and `<transition>` (`<from>`, `<to>`, `<read>`), rejects NFAs (ε-transitions or branching transitions) with clear determinization guidance, and completes partial JFLAP DFAs using an explicit `DEAD` trap state.
- **Exporting (`.jff`):** `js/jflap-export.js` serializes Original DFA, Minimized DFA, Equivalence DFA A, and Equivalence DFA B into JFLAP-compatible `.jff` XML with circular state coordinates.
- Detailed lab and demonstration steps are available in [docs/JFLAP-GUIDE.md](docs/JFLAP-GUIDE.md) and the in-app **Help / Instructions** section.

## 14. System Architecture
```text
dfa-minimizer/
├── index.html                  # Main shell with 4 top-level sections & dark-theme layout
├── assets/
│   ├── favicon.png
│   └── favicon-512.png
├── css/
│   └── style.css               # Dark theme, responsive grid, canvas, table & badge styles
├── js/
│   ├── jflap-import.js         # JFLAP .jff XML parser, NFA detector & dead-state completion
│   ├── jflap-export.js         # JFLAP .jff XML generator & downloader
│   ├── product-automaton.js    # Strict DFA validation, alphabet normalization & BFS product engine
│   ├── equivalence.js          # Equivalence UI controller, samples & result/graph renderers
│   ├── minimizer.js            # BFS reachability wrapper, JFLAP hub & section navigation
│   └── app.js                  # Core Table Filling minimizer, Canvas graph renderer & string tester
├── examples/
│   ├── equivalent-a.jff        # Sample 4-state JFLAP DFA (even number of a's)
│   ├── equivalent-b.jff        # Sample 2-state minimal JFLAP DFA (even number of a's)
│   └── non-equivalent.jff      # Sample 2-state JFLAP DFA (strings ending in 'a')
├── docs/
│   └── JFLAP-GUIDE.md          # Step-by-step JFLAP lab & verification guide
└── README.md
```

## 15. How to Run and Deploy the Application
### Live Website (GitHub Pages)
- **Public URL:** [https://janasouvik.github.io/minimization-of-automata/](https://janasouvik.github.io/minimization-of-automata/)

### GitHub Pages Deployment Setup
This project is a 100% static client-side web application (HTML, CSS, Vanilla JS) with relative asset paths and zero backend dependencies:
1. Push the repository to GitHub (`main` branch, with `index.html` at the repository root).
2. Open the repository on GitHub: `https://github.com/janasouvik/minimization-of-automata/`.
3. Go to **Settings → Pages**.
4. Under **Build and deployment → Source**, select **Deploy from a branch**.
5. Under **Branch**, select **`main`** and folder **`/ (root)`**, then click **Save**.
6. Wait 1–2 minutes for GitHub Pages to publish, then open `https://janasouvik.github.io/minimization-of-automata/`.

### Option A: Lightweight Local HTTP Server
```bash
cd /Users/souvik/Desktop/dfa-minimizer
python3 -m http.server 8000 --bind 127.0.0.1
```
Then open `http://127.0.0.1:8000/` in your browser.

### Option B: Direct File Execution
Double-click `index.html` (or open `file:///Users/souvik/Desktop/dfa-minimizer/index.html` in any browser). No build step or installation is needed.

## 16. Sample Inputs and Outputs
### Minimization Samples (Built-in)
| Example | Input States | Alphabet | Result |
|---|---|---|---|
| **Example 1** | 5 (`q0..q4`) | `a, b` | 5 states (already minimal, 0 reduced) |
| **Example 2** | 4 (`a..d`) | `0, 1` | 2 states (`{a, d}`, `{b, c}` — 2 reduced) |
| **Example 3** | 6 (`q0..q5`) | `a, b` | 6 states (already minimal, 0 reduced) |
| **Example 4** | 6 (`p, q, r, s, t, u`) | `0, 1` | 3 states (`s` eliminated as unreachable; `{r, t, u}` merged) |

### Equivalence Samples (Built-in & `.jff`)
| Case | DFA A | DFA B | Verdict | Output Details |
|---|---|---|---|---|
| **Sample 1** | 4-state even-`a`s | 2-state even-`a`s | **EQUIVALENT** | 4 reachable product pairs, 0 mismatches |
| **Sample 2** | Ends in `01` | Contains `01` | **NOT EQUIVALENT** | Distinguishing string: `"010"` |
| **Sample 3** | `a+` over `{a}` | `a+` over `{a, b}` | **EQUIVALENT** | Alphabet normalized to `{a, b}` with `DEAD` state |
| **`examples/*.jff`** | `equivalent-a.jff` | `equivalent-b.jff` | **EQUIVALENT** | 4 reachable pairs, 0 mismatches |
| **`examples/*.jff`** | `equivalent-a.jff` | `non-equivalent.jff` | **NOT EQUIVALENT** | Distinguishing string: `ε` (empty string) |

## 17. Testing
An automated 16-case verification suite (`node` VM + Python `xml.etree.ElementTree` XML validation) was executed against the application modules:
- **Minimization (6 cases):** Verified Examples 1–4, elimination of a distinct unreachable accepting state (`2 → 1`), and collapse of an all-accepting 3-state DFA to a single state (`3 → 1`).
- **Equivalence (4 cases):** Verified Sample 1 (equivalent 4 vs 2 states), Sample 2 (non-equivalent with distinguishing string `"010"`), Sample 3 (alphabet union `{a}` vs `{a, b}`), and identical DFA self-equivalence.
- **JFLAP Import/Export (5 cases):** Verified well-formed XML on all `examples/*.jff` files, `.jff` equivalence & non-equivalence checks, export → re-import round-trip equivalence, NFA/PDA rejection messages, and partial DFA `DEAD`-state completion.
- **Input Validation (1 combined suite):** Verified errors for duplicate state names, missing transitions, empty input, undefined symbols, and malformed transition lines.

## 18. Results
All 16 automated test cases passed, confirming:
- Identical mathematical results to the original Table Filling implementation on connected DFAs and accurate minimal reduction when unreachable states are present.
- Accurate Product Automaton symmetric-difference equivalence verdicts and shortest distinguishing string reconstruction.
- Reliable bidirectional `.jff` serialization and strict DFA validation.

## 19. Limitations
- **DFAs Only:** Minimization and Product Automaton equivalence require Deterministic Finite Automata. NFAs and ε-NFAs must first be determinized in JFLAP (`Convert → Convert NFA to DFA`) before importing.
- **Single-Character String Tester Splitting:** The interactive string tester splits input strings character-by-character (`raw.split('')`); multi-character transition symbols are best tested using single-character symbols (`a`, `b`, `0`, `1`).
- **Offline Font Fallback:** Google Fonts (`IBM Plex Mono` / `IBM Plex Sans`) gracefully fall back to system monospace/sans fonts if run offline.

## 20. Conclusion
This project successfully extends a lightweight DFA Minimizer into a complete, JFLAP-compatible **Equivalence and Minimization of Automata** academic tool. By combining the Table Filling Algorithm, BFS reachability elimination, Product Automaton symmetric-difference equivalence checking, HTML5 Canvas visualization, and `.jff` XML interoperability in a zero-dependency web application, it provides an accessible platform for studying and demonstrating core Automata Theory concepts.

## 21. References
1. Hopcroft, J. E., Motwani, R., & Ullman, J. D. *Introduction to Automata Theory, Languages, and Computation* (3rd Edition), Pearson.
2. Linz, P. *An Introduction to Formal Languages and Automata* (6th Edition), Jones & Bartlett Learning.
3. Rodger, S. H., & Finley, T. W. *JFLAP: An Interactive Formal Languages and Automata Package*, Duke University ([https://www.jflap.org/](https://www.jflap.org/)).
