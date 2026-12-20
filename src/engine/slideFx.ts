export type TransitionId =
  | "cut-typed"
  | "scan-wipe"
  | "cell-wipe"
  | "split-reveal"
  | "matrix-cascade"
  | "iris-aperture"
  | "sine-curtain"
  | "venetian-slats"
  | "particle-burst"
  | "diffusion"
  | "particle-morph"
  | "glitch-cut"
  | "ripple"
  | "warp"
  | "power-off"
  | "power-on";

export type VisualId =
  | "gauges"
  | "flood"
  | "stragglers"
  | "twin-terminals"
  | "o-pulse"
  | "o-stretch"
  | "n-slider"
  | "find-n"
  | "step-counter"
  | "doubling-bars"
  | "same-shape"
  | "sliver"
  | "name-scan"
  | "ladder"
  | "hooks"
  | "halving"
  | "linear-scan"
  | "merge-tree"
  | "handshake-web"
  | "call-tree-explode"
  | "conveyor"
  | "grid-fill"
  | "add-bars"
  | "call-tree"
  | "shift-wave"
  | "ghost-copies"
  | "live-bars"
  | "live-demo"
  | "memory-rings"
  | "cache-line"
  | "traversal-grids"
  | "tidy-vs-scattered"
  | "slot-table"
  | "loop-vs-trip"
  | "n-plus-one"
  | "query-counter"
  | "hit-rate-dial"
  | "amdahl-bar"
  | "gate-contention"
  | "virtual-swarm"
  | "waterfall"
  | "fan-out"
  | "fan-out-live"
  | "loop-cycle"
  | "flame-builder"
  | "vanishing-loop"
  | "ci-gate"
  | "burn-bar"
  | "dots-97-3"
  | "target-line"
  | "attack-funnel"
  | "input-stream"
  | "challenge-intro";

export type TextFxId =
  | "type"
  | "scramble"
  | "glitch"
  | "countUp"
  | "strikeReplace"
  | "highlightSweep";

export interface SlideFx {
  id: string;
  enter?: TransitionId;
  visual?: VisualId;
  textFx?: TextFxId;
  steps?: number;
  recipeStep?: 1 | 2 | 3 | 4 | 5;
  params?: Record<string, number | string | boolean>;
}

const SLIDE_FX_LIST: SlideFx[] = [
  // Module 0 ("The map")
  { id: "0.3", textFx: "scramble" },

  // Module 1
  { id: "1.1", visual: "gauges" },
  { id: "1.2", visual: "flood", textFx: "countUp" },
  { id: "1.3", visual: "stragglers" },
  { id: "1.4", visual: "twin-terminals", textFx: "countUp" },
  { id: "1.5", enter: "particle-burst", visual: "o-pulse" },

  // Module 2 Part A
  { id: "2.1", visual: "o-stretch", textFx: "scramble" },
  { id: "2.2", visual: "n-slider" },
  { id: "2.3", visual: "find-n" },
  { id: "2.4", visual: "step-counter" },
  { id: "2.5", visual: "doubling-bars" },
  { id: "2.6", visual: "same-shape" },
  { id: "2.7", visual: "sliver" },
  { id: "2.8", visual: "name-scan" },

  // Module 2 Part B
  { id: "2.9", visual: "ladder", textFx: "countUp" },
  { id: "2.10", visual: "hooks" },
  { id: "2.11", visual: "halving", steps: 4 },
  { id: "2.12", visual: "linear-scan" },
  { id: "2.13", visual: "merge-tree" },
  { id: "2.14", visual: "handshake-web" },
  { id: "2.15", enter: "ripple", visual: "call-tree-explode" },

  // Module 2 Part C (Recipe 2.16..2.34)
  { id: "2.17", recipeStep: 3, steps: 3 },
  { id: "2.18", visual: "conveyor", recipeStep: 2 },
  { id: "2.19", visual: "grid-fill", recipeStep: 4 },
  { id: "2.20", visual: "add-bars", recipeStep: 4 },
  { id: "2.21", recipeStep: 4 },
  { id: "2.22", recipeStep: 2 },
  { id: "2.23", recipeStep: 2 },
  { id: "2.24", recipeStep: 3 },
  { id: "2.25", recipeStep: 3 },
  { id: "2.26", recipeStep: 5 },
  { id: "2.27", recipeStep: 1 },
  { id: "2.28", visual: "call-tree", recipeStep: 2 },
  { id: "2.29", recipeStep: 2 },
  { id: "2.30", recipeStep: 3 },
  { id: "2.31", recipeStep: 1 },
  { id: "2.32", textFx: "highlightSweep", recipeStep: 3, steps: 5 },
  { id: "2.33", textFx: "highlightSweep", recipeStep: 4, steps: 5 },
  { id: "2.34", textFx: "highlightSweep", recipeStep: 5, steps: 5 },

  // Module 2 Part D & E
  { id: "2.36", textFx: "strikeReplace" },
  { id: "2.37", visual: "shift-wave", textFx: "strikeReplace" },
  { id: "2.38", visual: "ghost-copies", textFx: "strikeReplace" },
  { id: "2.42", visual: "live-bars" },
  { id: "2.43", visual: "live-demo" },

  // Module 3
  { id: "3.1", textFx: "scramble" },
  { id: "3.3", visual: "memory-rings" },
  { id: "3.4", visual: "cache-line" },
  { id: "3.5", visual: "traversal-grids" },
  { id: "3.6", visual: "tidy-vs-scattered" },
  { id: "3.8", textFx: "strikeReplace" },
  { id: "3.11", textFx: "countUp" },
  { id: "3.12", visual: "slot-table" },
  { id: "3.13", visual: "twin-terminals" },

  // Module 4
  { id: "4.1", textFx: "scramble" },
  { id: "4.3", visual: "loop-vs-trip" },
  { id: "4.4", enter: "ripple", visual: "n-plus-one" },
  { id: "4.7", textFx: "strikeReplace" },
  { id: "4.8", textFx: "strikeReplace" },
  { id: "4.10", visual: "query-counter", params: { mode: "ts" } },
  { id: "4.16", visual: "hit-rate-dial", textFx: "countUp" },

  // Module 5
  { id: "5.1", textFx: "scramble" },
  { id: "5.3", visual: "amdahl-bar" },
  { id: "5.4", visual: "gate-contention" },
  { id: "5.7", visual: "virtual-swarm" },
  { id: "5.8", textFx: "strikeReplace" },
  { id: "5.9", visual: "waterfall", params: { interactive: false } },
  { id: "5.10", visual: "waterfall", params: { interactive: true } },
  { id: "5.11", visual: "fan-out" },
  { id: "5.13", visual: "fan-out-live" },

  // Module 6
  { id: "6.1", textFx: "scramble" },
  { id: "6.2", visual: "loop-cycle" },
  { id: "6.4", visual: "flame-builder" },
  { id: "6.8", visual: "vanishing-loop", textFx: "glitch" },

  // Module 7
  { id: "7.1", textFx: "scramble" },
  { id: "7.4", visual: "ci-gate" },
  { id: "7.5", visual: "burn-bar" },

  // Module 8
  { id: "8.1", textFx: "scramble" },
  { id: "8.2", visual: "dots-97-3" },
  { id: "8.3", visual: "target-line" },
  { id: "8.4", visual: "attack-funnel" },
  { id: "8.6", visual: "input-stream" },

  // Module 9
  { id: "9.1", visual: "challenge-intro", textFx: "scramble" },
  { id: "9.2", visual: "challenge-intro" },
  { id: "9.3", visual: "challenge-intro" },
  { id: "9.4", visual: "challenge-intro" },
];

export const SLIDE_FX: Record<string, SlideFx> = Object.fromEntries(
  SLIDE_FX_LIST.map((fx) => [fx.id, fx])
);

export function getSlideFx(id: string): SlideFx {
  return SLIDE_FX[id] ?? { id };
}
