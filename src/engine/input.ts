"use client";

import { useEffect } from "react";
import { useDeckStore } from "./store";

export function useDeckKeyboardInput() {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isEditable =
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable);

      const state = useDeckStore.getState();

      if (e.key === "Escape") {
        if (state.overlay !== "none") {
          e.preventDefault();
          state.setOverlay("none");
        }
        return;
      }

      if (isEditable) return;

      // If an overlay is open, let overlay handle navigation or close on same toggle key
      if (state.overlay !== "none") {
        if (e.key === "m" && state.overlay === "modules") {
          e.preventDefault();
          state.setOverlay("none");
        } else if (e.key === "o" && state.overlay === "overview") {
          e.preventDefault();
          state.setOverlay("none");
        } else if (e.key === "?" && state.overlay === "help") {
          e.preventDefault();
          state.setOverlay("none");
        }
        return;
      }

      // Hidden presenter shortcut: Ctrl+Shift+P opens the /prompter window
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && (e.key === "P" || e.key === "p")) {
        e.preventDefault();
        const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
        window.open(`${basePath}/prompter`, "complexities_prompter", "width=1100,height=860");
        return;
      }

      if (e.metaKey || e.ctrlKey || e.altKey) return;

      switch (e.key) {
        case "ArrowRight":
        case " ":
        case "PageDown":
          e.preventDefault();
          state.next();
          break;
        case "ArrowLeft":
        case "PageUp":
          e.preventDefault();
          state.prev();
          break;
        case "Home":
          e.preventDefault();
          state.goFirst();
          break;
        case "End":
          e.preventDefault();
          state.goLast();
          break;
        case ":":
          e.preventDefault();
          state.setOverlay("command");
          break;
        case "m":
          e.preventDefault();
          state.setOverlay("modules");
          break;
        case "o":
          e.preventDefault();
          state.setOverlay("overview");
          break;
        case "d":
          e.preventDefault();
          state.toggleDeep();
          break;
        case "c":
          e.preventDefault();
          state.cycleTheme();
          break;
        case "e":
          e.preventDefault();
          state.cycleQuality();
          break;
        case "?":
          e.preventDefault();
          state.setOverlay("help");
          break;
        case "t":
          if (state.currentSlideId.startsWith("9.")) {
            e.preventDefault();
            state.toggleChallengeTimer();
          }
          break;
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);
}
