import type { SlideData } from "../content/types";
import { getSlideFx, type TransitionId } from "./slideFx";

export function getSlideMaxSteps(slide: SlideData): number {
  const fx = getSlideFx(slide.id);
  const base = slide.stepCount;
  if (fx.steps !== undefined) {
    return Math.max(base, fx.steps);
  }
  return base;
}

const FORWARD_TRANSITION_CYCLE: TransitionId[] = [
  "scan-wipe",
  "sine-curtain",
  "venetian-slats",
  "iris-aperture",
  "matrix-cascade",
  "diffusion",
];

export function selectTransition(
  fromSlide: SlideData | null,
  toSlide: SlideData,
  direction: "forward" | "backward",
  forwardToggle: number
): { id: TransitionId; reverse: boolean; scale: number } {
  const fx = getSlideFx(toSlide.id);
  const scale = direction === "backward" ? 0.82 : 1;
  const reverse = direction === "backward";

  if (fx.enter) {
    return { id: fx.enter, reverse, scale };
  }

  if (fromSlide && fromSlide.moduleId !== toSlide.moduleId) {
    return {
      id: "warp",
      reverse,
      scale,
    };
  }

  if (fromSlide?.isTitleSlide && toSlide.isTitleSlide) {
    return { id: "particle-morph", reverse, scale };
  }

  if (toSlide.tag === "DEEP") {
    return { id: "diffusion", reverse, scale };
  }

  if (toSlide.isDemo) {
    return { id: "split-reveal", reverse, scale };
  }

  if (toSlide.isTakeaway) {
    return { id: "particle-burst", reverse, scale };
  }

  if (toSlide.blocks[0]?.type === "table") {
    return { id: "cell-wipe", reverse, scale };
  }

  const cycled =
    FORWARD_TRANSITION_CYCLE[forwardToggle % FORWARD_TRANSITION_CYCLE.length];
  return { id: cycled, reverse, scale };
}
