import { create } from "zustand";
import deckJson from "../data/slides.json";
import type { DeckData, SlideData } from "../content/types";
import { getSlideMaxSteps, selectTransition } from "./stepMachine";
import type { TransitionId } from "./slideFx";

export type ColorTheme = "obsidian" | "ember" | "mono";
export type EffectsQuality = "full" | "reduced" | "off";
export type ActiveOverlay = "none" | "command" | "modules" | "overview" | "help";

export interface ActiveTransition {
  key: number;
  id: TransitionId;
  reverse: boolean;
  scale: number;
  fromSlideId: string | null;
  toSlideId: string;
  originX: number;
  originY: number;
  snapRequested: boolean;
}

export const DECK: DeckData = deckJson as DeckData;

const STORAGE_SLIDE_KEY = "pc_deck_last_slide_v4";
const STORAGE_THEME_KEY = "pc_deck_theme_v2";
const STORAGE_QUALITY_KEY = "pc_deck_quality";
const STORAGE_DEEP_KEY = "pc_deck_show_deep";

export function getVisibleSlides(showDeep: boolean): SlideData[] {
  const base = showDeep
    ? DECK.slides
    : DECK.slides.filter((s) => s.tag === "CORE");
  return base.filter((s) => s.id !== "0.3");
}

export interface DeckState {
  currentSlideId: string;
  renderedSlideId: string;
  stepIndex: number;
  showDeep: boolean;
  theme: ColorTheme;
  quality: EffectsQuality;
  overlay: ActiveOverlay;
  transition: ActiveTransition | null;
  forwardCount: number;
  lastPointer: { x: number; y: number };
  challengeTimerSeconds: number;
  challengeTimerRunning: boolean;

  // Derived helpers
  getVisibleSlides: () => SlideData[];
  getCurrentSlide: () => SlideData;
  getRenderedSlide: () => SlideData;

  // Actions
  hydrateFromStorage: () => void;
  setPointer: (x: number, y: number) => void;
  next: () => void;
  prev: () => void;
  goFirst: () => void;
  goLast: () => void;
  goToSlide: (id: string, step?: number, direction?: "forward" | "backward") => boolean;
  commitRenderedSlide: (slideId: string) => void;
  finishTransition: (key: number) => void;
  toggleDeep: () => void;
  cycleTheme: () => void;
  cycleQuality: () => void;
  setOverlay: (overlay: ActiveOverlay) => void;
  toggleChallengeTimer: () => void;
  tickChallengeTimer: () => void;
  resetChallengeTimer: () => void;
}

let transitionSeq = 1;

export const useDeckStore = create<DeckState>((set, get) => ({
  currentSlideId: DECK.slides[0]?.id ?? "1.1",
  renderedSlideId: DECK.slides[0]?.id ?? "1.1",
  stepIndex: 0,
  showDeep: false,
  theme: "obsidian",
  quality: "full",
  overlay: "none",
  transition: null,
  forwardCount: 0,
  lastPointer: { x: 960, y: 540 },
  challengeTimerSeconds: 15 * 60,
  challengeTimerRunning: false,

  getVisibleSlides: () => getVisibleSlides(get().showDeep),

  getCurrentSlide: () => {
    const id = get().currentSlideId;
    return DECK.slides.find((s) => s.id === id) ?? DECK.slides[0];
  },

  getRenderedSlide: () => {
    const id = get().renderedSlideId;
    return DECK.slides.find((s) => s.id === id) ?? DECK.slides[0];
  },

  hydrateFromStorage: () => {
    if (typeof window === "undefined") return;
    const savedTheme = localStorage.getItem(STORAGE_THEME_KEY) as ColorTheme | null;
    const savedQuality = localStorage.getItem(STORAGE_QUALITY_KEY) as EffectsQuality | null;
    const savedDeep = localStorage.getItem(STORAGE_DEEP_KEY);
    const hashId = window.location.hash.replace(/^#\/?/, "").trim();
    const savedSlide = localStorage.getItem(STORAGE_SLIDE_KEY);

    let showDeep = savedDeep === "true";
    const targetId = hashId || savedSlide || "1.1";
    const found = DECK.slides.find((s) => s.id === targetId);
    if (found && found.tag === "DEEP") {
      showDeep = true;
    }

    const slideId = found ? found.id : DECK.slides[0].id;
    set({
      theme:
        savedTheme && ["obsidian", "ember", "mono"].includes(savedTheme)
          ? savedTheme
          : "obsidian",
      quality: savedQuality && ["full", "reduced", "off"].includes(savedQuality) ? savedQuality : "full",
      showDeep,
      currentSlideId: slideId,
      renderedSlideId: slideId,
      stepIndex: 0,
    });
  },

  setPointer: (x, y) => {
    const lp = get().lastPointer;
    lp.x = x;
    lp.y = y;
  },

  next: () => {
    const state = get();
    const slide = state.getCurrentSlide();
    const maxSteps = getSlideMaxSteps(slide);

    if (state.stepIndex < maxSteps) {
      set({ stepIndex: state.stepIndex + 1 });
      return;
    }

    if (slide.id === "0.3") {
      state.goToSlide("1.1", 0, "forward");
      return;
    }

    const visible = getVisibleSlides(state.showDeep);
    const idx = visible.findIndex((s) => s.id === slide.id);
    if (idx >= 0 && idx < visible.length - 1) {
      state.goToSlide(visible[idx + 1].id, 0, "forward");
    } else if (idx === visible.length - 1 && typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent("complexities:learn-complete"));
    }
  },

  prev: () => {
    const state = get();
    const slide = state.getCurrentSlide();

    if (state.stepIndex > 0) {
      set({ stepIndex: state.stepIndex - 1 });
      return;
    }

    const visible = getVisibleSlides(state.showDeep);
    const idx = visible.findIndex((s) => s.id === slide.id);
    if (idx > 0) {
      const prevSlide = visible[idx - 1];
      state.goToSlide(prevSlide.id, getSlideMaxSteps(prevSlide), "backward");
    }
  },

  goFirst: () => {
    const state = get();
    const visible = getVisibleSlides(state.showDeep);
    if (visible.length > 0) {
      state.goToSlide(visible[0].id, 0, "backward");
    }
  },

  goLast: () => {
    const state = get();
    const visible = getVisibleSlides(state.showDeep);
    if (visible.length > 0) {
      const last = visible[visible.length - 1];
      state.goToSlide(last.id, getSlideMaxSteps(last), "forward");
    }
  },

  goToSlide: (id, step = 0, explicitDir) => {
    const target = DECK.slides.find((s) => s.id === id);
    if (!target) return false;

    const state = get();
    let showDeep = state.showDeep;
    if (target.tag === "DEEP" && !showDeep) {
      showDeep = true;
      if (typeof window !== "undefined") {
        localStorage.setItem(STORAGE_DEEP_KEY, "true");
      }
    }

    const current = state.getCurrentSlide();
    if (current.id === target.id && !state.transition) {
      set({
        stepIndex: Math.min(Math.max(0, step), getSlideMaxSteps(target)),
        overlay: "none",
        showDeep,
      });
      return true;
    }

    const curAllIdx = DECK.slides.findIndex((s) => s.id === current.id);
    const targetAllIdx = DECK.slides.findIndex((s) => s.id === target.id);
    const direction = explicitDir ?? (targetAllIdx >= curAllIdx ? "forward" : "backward");

    if (typeof window !== "undefined") {
      localStorage.setItem(STORAGE_SLIDE_KEY, target.id);
      if (window.location.hash !== `#/${target.id}`) {
        window.history.replaceState(null, "", `#/${target.id}`);
      }
    }

    const clampedStep = Math.min(Math.max(0, step), getSlideMaxSteps(target));

    if (state.quality === "off") {
      set({
        showDeep,
        currentSlideId: target.id,
        renderedSlideId: target.id,
        stepIndex: clampedStep,
        overlay: "none",
        transition: null,
      });
      return true;
    }

    const sel = selectTransition(current, target, direction, state.forwardCount);
    const key = transitionSeq++;

    set({
      showDeep,
      currentSlideId: target.id,
      stepIndex: clampedStep,
      overlay: "none",
      forwardCount: direction === "forward" ? state.forwardCount + 1 : state.forwardCount,
      transition: {
        key,
        id: sel.id,
        reverse: sel.reverse,
        scale: sel.scale,
        fromSlideId: current.id,
        toSlideId: target.id,
        originX: state.lastPointer.x,
        originY: state.lastPointer.y,
        snapRequested: state.transition !== null,
      },
    });
    return true;
  },

  commitRenderedSlide: (slideId) => {
    set({ renderedSlideId: slideId });
  },

  finishTransition: (key) => {
    const cur = get().transition;
    if (cur && cur.key === key) {
      set({
        transition: null,
        renderedSlideId: get().currentSlideId,
      });
    }
  },

  toggleDeep: () => {
    const state = get();
    const nextDeep = !state.showDeep;
    if (typeof window !== "undefined") {
      localStorage.setItem(STORAGE_DEEP_KEY, String(nextDeep));
    }
    if (!nextDeep) {
      const cur = state.getCurrentSlide();
      if (cur.tag === "DEEP") {
        const visible = getVisibleSlides(false);
        const curIdxAll = DECK.slides.findIndex((s) => s.id === cur.id);
        const fallback =
          visible.find((_, i) => DECK.slides.indexOf(visible[i]) >= curIdxAll) ??
          visible[visible.length - 1] ??
          DECK.slides[0];
        set({
          showDeep: false,
          currentSlideId: fallback.id,
          renderedSlideId: fallback.id,
          stepIndex: 0,
        });
        return;
      }
    }
    set({ showDeep: nextDeep });
  },

  cycleTheme: () => {
    const order: ColorTheme[] = ["obsidian", "ember", "mono"];
    const nextTheme = order[(order.indexOf(get().theme) + 1) % order.length];
    if (typeof window !== "undefined") {
      localStorage.setItem(STORAGE_THEME_KEY, nextTheme);
    }
    set({ theme: nextTheme });
  },

  cycleQuality: () => {
    const order: EffectsQuality[] = ["full", "reduced", "off"];
    const nextQuality = order[(order.indexOf(get().quality) + 1) % order.length];
    if (typeof window !== "undefined") {
      localStorage.setItem(STORAGE_QUALITY_KEY, nextQuality);
    }
    set({ quality: nextQuality });
  },

  setOverlay: (overlay) => set({ overlay }),

  toggleChallengeTimer: () => {
    const state = get();
    if (state.challengeTimerSeconds <= 0) {
      set({ challengeTimerSeconds: 15 * 60, challengeTimerRunning: true });
    } else {
      set({ challengeTimerRunning: !state.challengeTimerRunning });
    }
  },

  tickChallengeTimer: () => {
    const state = get();
    if (!state.challengeTimerRunning) return;
    if (state.challengeTimerSeconds <= 1) {
      set({ challengeTimerSeconds: 0, challengeTimerRunning: false });
    } else {
      set({ challengeTimerSeconds: state.challengeTimerSeconds - 1 });
    }
  },

  resetChallengeTimer: () => {
    set({ challengeTimerSeconds: 15 * 60, challengeTimerRunning: false });
  },
}));
