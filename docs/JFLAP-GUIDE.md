# JFLAP Workflow & Verification Guide

This guide explains how to use the desktop **JFLAP** application alongside the **DFA Minimizer & Automata Equivalence** web tool for college lab demonstrations and independent verification.

> **Important Note:** This web application is not JFLAP itself; it provides full `.jff` XML compatibility so automata created in JFLAP can be imported, minimized, checked for equivalence, exported back to `.jff`, and verified inside JFLAP.

---

## 1. Opening JFLAP
1. Ensure Java (JRE 8 or newer) is installed on your system.
2. Launch `JFLAP7.1.jar` (double-click or run `java -jar JFLAP7.1.jar`).
3. From the JFLAP start menu, click **Finite Automaton**.

## 2. Creating a Finite Automaton in JFLAP
1. Select the **State Creator** tool (circle icon) and click on the canvas to place states (`q0`, `q1`, ...).
2. Right-click the start state and check **Initial**.
3. Right-click accepting state(s) and check **Final**.
4. Select the **Transition Creator** tool (arrow icon), drag between states (or click a state for a self-loop), and enter a single input symbol (e.g., `a` or `b`).
5. **If you built an NFA or used λ/ε transitions:** Click **Convert → Convert NFA to DFA** in JFLAP first, because minimization and product-automaton equivalence require Deterministic Finite Automata (DFAs).

## 3. Saving an Automaton as `.jff`
1. Click **File → Save As...** in JFLAP.
2. Save the file with a `.jff` extension (e.g., `my_dfa.jff`).
3. Ready-to-test sample files are also provided in the `examples/` directory:
   - `examples/equivalent-a.jff` (4-state DFA for even number of `a`s)
   - `examples/equivalent-b.jff` (2-state minimal equivalent DFA for even number of `a`s)
   - `examples/non-equivalent.jff` (2-state DFA accepting strings ending in `a`)

## 4. Importing `.jff` Files into This Application
- **Via JFLAP Import / Export tab:** Open **JFLAP Import / Export** in the top navigation bar, click **Choose .jff File**, inspect the parsed transition table, and click **Load into DFA Minimization**, **Load into Equivalence (DFA A)**, or **Load into Equivalence (DFA B)**.
- **Direct Import:** Click **⇑ Load JSON / .jff** in the **DFA Minimization** sidebar, or **⇑ Import** inside the **DFA A** / **DFA B** cards in **Automata Equivalence**.
- If a JFLAP DFA omits transitions to a dead/trap state, the importer automatically completes them using an explicit non-accepting `DEAD` state and displays a notice.
- If an NFA (λ-transition or branching transition) is uploaded, the validator explains why determinization in JFLAP is required first.

## 5. Performing Equivalence Checking
1. Open the **Automata Equivalence** tab in the top bar.
2. Load two DFAs into **DFA A** and **DFA B** (manually, from sample cases, or from `.jff`/`.json`).
3. Click **CHECK EQUIVALENCE**.
4. Review:
   - **Equivalence Result**: Verdict (`EQUIVALENT` or `NOT EQUIVALENT`), shortest distinguishing string (if different), and state traces for both DFAs.
   - **Product Automaton**: Complete reachable `(qA, qB)` transition table and symmetric-difference mismatch states.
   - **Step-by-Step**: Alphabet union normalization and BFS discovery levels.
   - **Graphs (A & B)**: Side-by-side state diagrams.

## 6. Minimizing a DFA
1. Open **DFA Minimization** in the top bar.
2. Load a DFA (built-in examples, manual entry, JSON, or `.jff`).
3. Click **MINIMIZE DFA**.
4. Inspect **Summary**, **Distinguishability Table**, **Step-by-Step**, **Graph**, and **String Test**.

## 7. Exporting the Minimized Automaton to `.jff`
- From the **Summary** tab of **DFA Minimization**, click **⇓ Export Minimized (.jff)** (or **⇓ Export Original (.jff)**).
- Or use the **JFLAP Import / Export** tab to export Original DFA, Minimized DFA, Equivalence DFA A, or Equivalence DFA B.

## 8. Reopening Exported `.jff` in JFLAP
1. Switch back to the desktop JFLAP window.
2. Click **File → Open...** and select the downloaded `minimized_dfa.jff`.
3. JFLAP renders the minimized states, initial/final markers, and transitions directly on its canvas.

## 9. Independently Verifying Results in JFLAP
- **Verify Minimization in JFLAP:** Open the original `.jff` in JFLAP and choose **Convert → Minimize DFA**. Compare the resulting minimum state count and transition structure with our app's **Summary** and **Distinguishability Table**.
- **Verify Equivalence in JFLAP:** Open both `equivalent-a.jff` and `equivalent-b.jff` (or your original and exported minimized `.jff` files) in separate JFLAP tabs, then choose **Test → Compare Equivalence** to confirm JFLAP reports them as equivalent.
