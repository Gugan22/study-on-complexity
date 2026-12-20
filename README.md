# Study on Complexity

- **Live App (Vercel):** [https://study-on-complexity.vercel.app](https://study-on-complexity.vercel.app)
- **Live App (GitHub Pages):** [https://gugan22.github.io/study-on-complexity/](https://gugan22.github.io/study-on-complexity/)

An interactive software performance & algorithmic complexity experience built with **Next.js**, **WebGL2**, **Canvas 2D particle physics**, and **`@chenglou/pretext`** typography.

---

## What's Inside

- **Home (`/`)** — Obsidian terminal game menu opening with a once-per-session **Big Bang** particle & shockwave genesis sequence, keyboard navigation (`↑` `↓` `Enter`), and Fullscreen Presentation Mode (`F`).
- **Learn (`/learn`)** — 137 interactive slides across 10 topics:
  1. *Why performance matters* — latency budgets, queuing knee, tail latency, and real Java/TypeScript wins.
  2. *Big O, without the fear* — 5-step complexity recipe, interactive diagrams, hidden loop traps, and live browser `O(n²)` spread vs `O(n)` `Map` benchmarks.
  3. *Memory, cache, and layout* — CPU cache lines, row-major vs column-major traversal, pointer chasing, and allocation rates.
  4. *Waiting on the outside world (I/O)* — N+1 query storms, batching, live `DataLoader` query counter, pagination, and cache hit-rate math.
  5. *Doing things at the same time* — Amdahl's Law, lock contention, virtual threads, live async waterfall vs bounded concurrency, and fan-out tail-latency Monte Carlo simulation.
  6. *Measure, don't guess* — flame graphs, profiling loops, and dead-code elimination traps in microbenchmarks.
  7. *Budgets, regression tests, and CI* — p99 latency budgets and error-budget burn bars.
  8. *Tactics that pay off* — 97/3 hotspot rule, attack order funnel, and oracle-verified fast paths.
  9. *Hands-on challenge* — interactive optimization scorecard before collapsing into a **Black Hole** transition to the quiz.
- **Index (`/topics`)** — Interactive topic map and slide search with lightspeed warp transitions.
- **Quiz (`/quiz`)** — 3 rotating 20-question tricky interview & systems MCQ sets (60 verified questions with full explanations), particle burst feedback, and a **Binary Supernova Collision** score reveal.
- **Pac-Man (`/games`)** — Full-screen 5-stage widescreen terminal Pac-Man with hold-key controls.

---

## Tech Stack

- **Framework:** Next.js 16 (App Router, static export `output: "export"`) & React 19
- **Graphics & Transitions:** Custom WebGL2 dot-matrix shaders, 16 GLSL & particle slide transitions, and 60fps Canvas 2D diagrams
- **Typography & Layout:** `@chenglou/pretext` zero-DOM balanced multi-line measurement & headline particle sampling, `JetBrains Mono`
- **Code Highlighting & State:** Shiki syntax highlighter & Zustand state machine

---

## Running Locally

```bash
# Install dependencies
npm install

# Start the development server at http://localhost:3000
npm run dev

# Run strict TypeScript verification
npm run typecheck

# Build static production export into ./out
npm run build
```
