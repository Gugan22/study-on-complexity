"use client";

import { useCallback, useEffect, useState } from "react";

type FullscreenDoc = Document & {
  webkitFullscreenElement?: Element | null;
  webkitExitFullscreen?: () => Promise<void> | void;
};

type FullscreenEl = HTMLElement & {
  webkitRequestFullscreen?: () => Promise<void> | void;
};

export function getIsFullscreen(): boolean {
  if (typeof document === "undefined") return false;
  const doc = document as FullscreenDoc;
  return Boolean(doc.fullscreenElement || doc.webkitFullscreenElement);
}

export async function enterFullscreenMode(): Promise<void> {
  if (typeof document === "undefined" || getIsFullscreen()) return;
  const el = document.documentElement as FullscreenEl;
  try {
    if (el.requestFullscreen) {
      await el.requestFullscreen();
    } else if (el.webkitRequestFullscreen) {
      await el.webkitRequestFullscreen();
    }
  } catch {
    // Ignore browser gesture rejections
  }
}

export async function exitFullscreenMode(): Promise<void> {
  if (typeof document === "undefined" || !getIsFullscreen()) return;
  const doc = document as FullscreenDoc;
  try {
    if (doc.exitFullscreen) {
      await doc.exitFullscreen();
    } else if (doc.webkitExitFullscreen) {
      await doc.webkitExitFullscreen();
    }
  } catch {
    // Ignore
  }
}

export async function toggleFullscreenMode(): Promise<void> {
  if (getIsFullscreen()) {
    await exitFullscreenMode();
  } else {
    await enterFullscreenMode();
  }
}

export function usePresentationMode() {
  const [isPresenting, setIsPresenting] = useState(false);

  useEffect(() => {
    const sync = () => {
      const active = getIsFullscreen();
      setIsPresenting(active);
      document.documentElement.toggleAttribute("data-presenting", active);
      if (!active) {
        document.documentElement.removeAttribute("data-presenting-idle");
      }
    };

    sync();
    document.addEventListener("fullscreenchange", sync);
    document.addEventListener("webkitfullscreenchange", sync);
    return () => {
      document.removeEventListener("fullscreenchange", sync);
      document.removeEventListener("webkitfullscreenchange", sync);
    };
  }, []);

  const enterPresentation = useCallback(() => {
    void enterFullscreenMode();
  }, []);

  const exitPresentation = useCallback(() => {
    void exitFullscreenMode();
  }, []);

  const togglePresentation = useCallback(() => {
    void toggleFullscreenMode();
  }, []);

  return {
    isPresenting,
    enterPresentation,
    exitPresentation,
    togglePresentation,
  };
}

/**
 * Mounted once at root (`LightspeedProvider`) to handle:
 * 1. Global `F` keyboard shortcut to toggle Fullscreen Presentation Mode on any page
 * 2. Auto-hiding idle cursor + HUD chrome after 2.4s of pointer inactivity while presenting
 */
export function useGlobalPresentationController() {
  useEffect(() => {
    let idleTimer = 0;

    const resetIdle = () => {
      document.documentElement.removeAttribute("data-presenting-idle");
      window.clearTimeout(idleTimer);
      if (getIsFullscreen()) {
        idleTimer = window.setTimeout(() => {
          if (getIsFullscreen()) {
            document.documentElement.setAttribute("data-presenting-idle", "true");
          }
        }, 2400);
      }
    };

    const onKeyDown = (e: KeyboardEvent) => {
      resetIdle();
      const target = e.target as HTMLElement | null;
      const isEditable =
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable);
      if (isEditable) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;

      if (e.key === "f" || e.key === "F") {
        e.preventDefault();
        void toggleFullscreenMode();
      }
    };

    const onFullscreenChange = () => {
      const active = getIsFullscreen();
      document.documentElement.toggleAttribute("data-presenting", active);
      if (active) {
        resetIdle();
      } else {
        window.clearTimeout(idleTimer);
        document.documentElement.removeAttribute("data-presenting-idle");
      }
    };

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("pointermove", resetIdle, { passive: true });
    window.addEventListener("pointerdown", resetIdle, { passive: true });
    document.addEventListener("fullscreenchange", onFullscreenChange);
    document.addEventListener("webkitfullscreenchange", onFullscreenChange);

    return () => {
      window.clearTimeout(idleTimer);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("pointermove", resetIdle);
      window.removeEventListener("pointerdown", resetIdle);
      document.removeEventListener("fullscreenchange", onFullscreenChange);
      document.removeEventListener("webkitfullscreenchange", onFullscreenChange);
    };
  }, []);
}
