"use client";

import { getSlideFx, type VisualId } from "../engine/slideFx";
import {
  FloodClockVisual,
  GaugesVisual,
  OPulseVisual,
  StragglersVisual,
  TwinTerminalsJavaVisual,
} from "./Module0to1Visuals";
import { Module2CanvasVisual } from "./Module2Visuals";
import { Module3to5Visual } from "./Module3to5Visuals";
import { Module6to10Visual } from "./Module6to10Visuals";
import { LiveSpreadDemo } from "../demos/LiveSpreadDemo";
import { LiveDataLoaderDemo } from "../demos/LiveDataLoaderDemo";
import { LiveWaterfallDemo } from "../demos/LiveWaterfallDemo";
import { LiveFanOutDemo } from "../demos/LiveFanOutDemo";

const MODULE_2_VISUALS = new Set<VisualId>([
  "o-stretch",
  "n-slider",
  "find-n",
  "step-counter",
  "doubling-bars",
  "same-shape",
  "sliver",
  "name-scan",
  "ladder",
  "hooks",
  "halving",
  "linear-scan",
  "merge-tree",
  "handshake-web",
  "call-tree-explode",
  "conveyor",
  "grid-fill",
  "add-bars",
  "call-tree",
  "shift-wave",
  "ghost-copies",
  "live-bars",
]);

const MODULE_3_TO_5_VISUALS = new Set<VisualId>([
  "memory-rings",
  "cache-line",
  "traversal-grids",
  "tidy-vs-scattered",
  "slot-table",
  "loop-vs-trip",
  "n-plus-one",
  "hit-rate-dial",
  "amdahl-bar",
  "gate-contention",
  "virtual-swarm",
]);

const MODULE_6_TO_10_VISUALS = new Set<VisualId>([
  "loop-cycle",
  "flame-builder",
  "vanishing-loop",
  "ci-gate",
  "burn-bar",
  "dots-97-3",
  "target-line",
  "attack-funnel",
  "input-stream",
  "challenge-intro",
]);

const CORE_AND_DEMO_VISUALS = new Set<VisualId>([
  "live-demo",
  "waterfall",
  "fan-out",
  "fan-out-live",
  "gauges",
  "flood",
  "stragglers",
  "twin-terminals",
  "o-pulse",
]);

export function hasVisualForSlide(slideId: string): boolean {
  if (slideId === "9.5") return false;
  const fx = getSlideFx(slideId);
  const visual = fx.visual;
  if (!visual) return false;
  if (visual === "query-counter") return fx.params?.mode === "ts";
  if (CORE_AND_DEMO_VISUALS.has(visual)) return true;

  const mod = Number(slideId.split(".")[0]);
  if (mod === 2) return MODULE_2_VISUALS.has(visual);
  if (mod >= 3 && mod <= 5) return MODULE_3_TO_5_VISUALS.has(visual);
  if (mod >= 6) return MODULE_6_TO_10_VISUALS.has(visual);
  return false;
}

export function VisualPanel({
  slideId,
  stepIndex,
}: {
  slideId: string;
  stepIndex: number;
}) {
  if (!hasVisualForSlide(slideId)) return null;
  const fx = getSlideFx(slideId);
  const visual = fx.visual!;

  if (visual === "live-demo") return <LiveSpreadDemo />;
  if (visual === "query-counter" && fx.params?.mode === "ts") {
    return <LiveDataLoaderDemo />;
  }
  if (visual === "waterfall") {
    return <LiveWaterfallDemo interactive={Boolean(fx.params?.interactive)} />;
  }
  if (visual === "fan-out") return <LiveFanOutDemo monteCarlo={false} />;
  if (visual === "fan-out-live") return <LiveFanOutDemo monteCarlo={true} />;

  if (visual === "gauges") return <GaugesVisual stepIndex={stepIndex} />;
  if (visual === "flood") return <FloodClockVisual stepIndex={stepIndex} />;
  if (visual === "stragglers") return <StragglersVisual stepIndex={stepIndex} />;
  if (visual === "twin-terminals") return <TwinTerminalsJavaVisual />;
  if (visual === "o-pulse") return <OPulseVisual />;

  const mod = Number(slideId.split(".")[0]);
  if (mod === 2) {
    return <Module2CanvasVisual visual={visual} stepIndex={stepIndex} />;
  }
  if (mod >= 3 && mod <= 5) {
    return <Module3to5Visual visual={visual} stepIndex={stepIndex} />;
  }
  if (mod >= 6) {
    return <Module6to10Visual visual={visual} stepIndex={stepIndex} />;
  }

  return null;
}
