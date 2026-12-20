"use client";

import { getVisibleSlides, useDeckStore } from "../engine/store";
import { getSlideMaxSteps } from "../engine/stepMachine";
import { useLightspeed } from "./LightspeedProvider";
import { usePresentationMode } from "./usePresentationMode";

export function Hud() {
  const currentSlideId = useDeckStore((s) => s.currentSlideId);
  const stepIndex = useDeckStore((s) => s.stepIndex);
  const showDeep = useDeckStore((s) => s.showDeep);
  const setOverlay = useDeckStore((s) => s.setOverlay);
  const next = useDeckStore((s) => s.next);
  const prev = useDeckStore((s) => s.prev);
  const { jumpTo } = useLightspeed();
  const { isPresenting, togglePresentation } = usePresentationMode();

  const visible = getVisibleSlides(showDeep);
  const slideIdx = Math.max(
    0,
    visible.findIndex((s) => s.id === currentSlideId)
  );
  const total = Math.max(1, visible.length);
  const ratio = (slideIdx + 1) / total;
  const curSlide = visible[slideIdx];
  const isFinalStepOfDeck =
    slideIdx === total - 1 && curSlide !== undefined && stepIndex >= getSlideMaxSteps(curSlide);

  return (
    <div className="layer-hud">
      {/* Bigger Fitts's Law corner controls inside the right gutter */}
      <div className="minimal-corner-nav interactive">
        <button
          type="button"
          className="minimal-icon-btn"
          onClick={() => jumpTo("/")}
          title="Home"
          aria-label="Home"
        >
          ⌂
        </button>
        <button
          type="button"
          className="minimal-icon-btn"
          onClick={() => setOverlay("modules")}
          title="Topics (m)"
          aria-label="Topics menu"
        >
          ≡
        </button>
        <button
          type="button"
          className={`minimal-icon-btn ${isPresenting ? "is-active" : ""}`}
          onClick={togglePresentation}
          title={
            isPresenting
              ? "Exit Presentation Mode (F / Esc)"
              : "Presentation Mode — Fullscreen (F)"
          }
          aria-label={
            isPresenting ? "Exit Presentation Mode" : "Enter Presentation Mode"
          }
        >
          {isPresenting ? "⊠" : "⛶"}
        </button>
        <button
          type="button"
          className="minimal-icon-btn"
          onClick={prev}
          title="Previous (Left Arrow)"
          aria-label="Previous"
        >
          ←
        </button>
        <button
          type="button"
          className={`minimal-icon-btn ${isFinalStepOfDeck ? "is-active" : ""}`}
          onClick={next}
          title={
            isFinalStepOfDeck
              ? "Complete Learn & Blast to Quiz (Right Arrow / Space)"
              : "Next (Right Arrow / Space)"
          }
          aria-label="Next"
        >
          {isFinalStepOfDeck ? "◉" : "→"}
        </button>
      </div>

      {/* Whisper-thin 2px bottom edge progress hairline */}
      <div
        style={{
          position: "absolute",
          bottom: 0,
          left: 0,
          right: 0,
          height: 2,
          background: "rgba(255, 255, 255, 0.04)",
        }}
      >
        <div
          style={{
            height: "100%",
            width: `${(ratio * 100).toFixed(2)}%`,
            background: "var(--accent)",
            boxShadow: "0 0 10px var(--accent-glow)",
            transition: "width 280ms cubic-bezier(0.16, 1, 0.3, 1)",
          }}
        />
      </div>
    </div>
  );
}
