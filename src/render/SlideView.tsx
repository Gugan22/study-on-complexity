"use client";

import React from "react";
import type { InlineSegment, SlideBlock, SlideData } from "../content/types";
import { DECK, getVisibleSlides, useDeckStore } from "../engine/store";
import { getSlideFx } from "../engine/slideFx";
import { CodeWindow } from "./CodeWindow";
import { CountUpText } from "../fx/text/CountUpText";
import { GlitchText } from "../fx/text/GlitchText";
import { ScrambleText } from "../fx/text/ScrambleText";
import { TypeText } from "../fx/text/TypeText";
import {
  balanceRichSegmentsWidth,
  measureSlideContentFit,
  type SlidePretextFit,
} from "../fx/text/pretextLayout";
import { hasVisualForSlide, VisualPanel } from "../visuals/VisualOverlay";
import { ScorecardTable } from "../demos/ScorecardTable";
import { playHoverTick, useLightspeed } from "./LightspeedProvider";

const RECIPE_SHORT = [
  "FIND n",
  "LOOP TRIPS",
  "LINE COST",
  "INSIDE × / AFTER +",
  "DROP SMALL",
];

function renderSegments(
  segments: InlineSegment[],
  fxMode?: string
): React.ReactNode {
  return segments.map((seg, i) => {
    if (seg.kind === "cost") {
      return (
        <span key={i} className={`cost-badge cost-${seg.tier}`}>
          {seg.text}
        </span>
      );
    }
    if (seg.kind === "code") {
      if (seg.isPrompt) {
        return (
          <span key={i} style={{ color: "var(--fg-strong)", fontWeight: 700 }}>
            {"$ "}
            <span className="cursor-block">█</span>
          </span>
        );
      }
      return (
        <code key={i} className="inline-code">
          {seg.text}
        </code>
      );
    }
    if (fxMode === "countUp") {
      return <CountUpText key={i} text={seg.text} />;
    }
    return <React.Fragment key={i}>{seg.text}</React.Fragment>;
  });
}

export const SlideView = React.memo(function SlideView({
  slide,
  stepIndex,
}: {
  slide: SlideData;
  stepIndex: number;
}) {
  const next = useDeckStore((s) => s.next);
  const goToSlide = useDeckStore((s) => s.goToSlide);
  const setOverlay = useDeckStore((s) => s.setOverlay);
  const showDeep = useDeckStore((s) => s.showDeep);
  const { warpAction, blackHoleTo } = useLightspeed();
  const linearSlides = getVisibleSlides(showDeep);
  const isFinalDeckSlide =
    linearSlides.length > 0 && linearSlides[linearSlides.length - 1].id === slide.id;
  const [zoomingTopic, setZoomingTopic] = React.useState<number | null>(null);
  const [highlightedStep, setHighlightedStep] = React.useState<number>(0);
  const prevSlideRef = React.useRef<{ id: string; step: number }>({
    id: slide.id,
    step: stepIndex,
  });

  React.useEffect(() => {
    const prev = prevSlideRef.current;
    const isNewSlideJumpAtEnd = prev.id !== slide.id && stepIndex > 1;
    prevSlideRef.current = { id: slide.id, step: stepIndex };

    if (stepIndex <= 0 || isNewSlideJumpAtEnd) {
      setHighlightedStep(0);
      return;
    }

    setHighlightedStep(stepIndex);
    const timer = window.setTimeout(() => {
      setHighlightedStep((cur) => (cur === stepIndex ? 0 : cur));
    }, 1850);

    return () => window.clearTimeout(timer);
  }, [slide.id, stepIndex]);
  const fx = getSlideFx(slide.id);
  const mod = DECK.modules.find((m) => m.id === slide.moduleId) ?? DECK.modules[0];
  const mod2Num = slide.moduleId === 2 ? Number(slide.id.split(".")[1]) : -1;
  const hasRecipeTracker = slide.moduleId === 2 && mod2Num >= 16 && mod2Num <= 34;
  const hasVisual = hasVisualForSlide(slide.id);

  const [viewport, setViewport] = React.useState<{ w: number; h: number; fontsReady: boolean }>({
    w: 1440,
    h: 900,
    fontsReady: false,
  });

  React.useEffect(() => {
    let active = true;
    const sync = () => {
      if (!active) return;
      setViewport((prev) => ({
        w: window.innerWidth,
        h: window.innerHeight,
        fontsReady: prev.fontsReady,
      }));
    };
    sync();
    document.fonts?.ready?.then(() => {
      if (active) {
        setViewport({
          w: window.innerWidth,
          h: window.innerHeight,
          fontsReady: true,
        });
      }
    });
    window.addEventListener("resize", sync);
    return () => {
      active = false;
      window.removeEventListener("resize", sync);
    };
  }, []);

  const pretextFit: SlidePretextFit | null = React.useMemo(() => {
    if (typeof window === "undefined" || !viewport.fontsReady) return null;
    return measureSlideContentFit(slide, hasVisual, viewport.w, viewport.h);
  }, [slide, hasVisual, viewport.w, viewport.h, viewport.fontsReady]);

  // Section Title Slide — pure Hick's Law & Figure-Ground focus
  if (slide.isTitleSlide) {
    const first = slide.blocks[0];
    const second = slide.blocks[1];
    const titleText = first?.type === "paragraph" ? first.raw : slide.title;
    const subText =
      second?.type === "paragraph" && !second.isPromptOnly ? second.raw : "";

    return (
      <div
        key={slide.id}
        className="slide-enter-anim"
        style={{
          flex: 1,
          width: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          gap: 28,
          maxWidth: 920,
        }}
      >
        {slide.tag === "DEEP" && (
          <div className="slide-eyebrow">
            <span className="slide-pill-accent">DEEP</span>
          </div>
        )}

        <h1
          className="slide-h1 stagger-1"
          data-pretext-headline="true"
          style={
            pretextFit?.balancedTitleMaxWidth
              ? { maxWidth: pretextFit.balancedTitleMaxWidth }
              : undefined
          }
        >
          {fx.textFx === "scramble" ? (
            <ScrambleText text={titleText} staggerMs={44} />
          ) : (
            titleText
          )}
        </h1>

        {subText && (
          <p
            className="slide-body stagger-2"
            style={{
              margin: 0,
              color: "var(--dim)",
              maxWidth: pretextFit?.balancedSubMaxWidth ?? "54ch",
            }}
          >
            <TypeText text={subText} charMs={26} />
          </p>
        )}

        <div className="stagger-3" style={{ display: "flex", alignItems: "center", gap: 12, marginTop: 8 }}>
          <button type="button" onClick={next} className="arch-btn-primary">
            CONTINUE →
          </button>
          <button
            type="button"
            onClick={() => setOverlay("modules")}
            className="arch-btn"
          >
            TOPICS ⌄
          </button>
        </div>

        {hasVisual && (
          <div style={{ maxWidth: 680, marginTop: 12 }}>
            <VisualPanel slideId={slide.id} stepIndex={stepIndex} />
          </div>
        )}
      </div>
    );
  }

  // Content Slide Layout — driven by Pretext layout measurement with SSR fallback
  const totalLines = slide.rawText.split("\n").length;
  const fallbackCompact =
    totalLines > 15 ||
    slide.blocks.some((b) => b.type === "code" && b.lines.length > 13);
  const compact = pretextFit ? pretextFit.compact : fallbackCompact;
  const hasWideTableOrLongCode = pretextFit
    ? pretextFit.forceSingleCol
    : slide.blocks.some((b) => b.type === "table" && b.rawHeaders.length >= 4) ||
      slide.blocks.some((b) => b.type === "code" && b.lines.length >= 17);

  let stepCursor = 0;

  const renderBlock = (block: SlideBlock, bIdx: number) => {
    if (block.type === "paragraph") {
      if (block.isPromptOnly) {
        return (
          <div
            key={bIdx}
            className="slide-body"
            style={{ color: "var(--fg-strong)", margin: "8px 0" }}
          >
            $ <span className="cursor-block">█</span>
          </div>
        );
      }
      if (block.isFootnote) {
        return (
          <p key={bIdx} className="slide-footnote" style={{ margin: "6px 0" }}>
            {renderSegments(block.segments)}
          </p>
        );
      }
      const balancedParaW = pretextFit
        ? balanceRichSegmentsWidth(
            block.segments,
            `${slide.id}:p:${bIdx}:${block.raw}`,
            pretextFit.bodyFontPx,
            Math.min(pretextFit.contentColWidth, pretextFit.bodyFontPx * 41)
          )
        : undefined;
      return (
        <p
          key={bIdx}
          className={compact ? "slide-body-compact" : "slide-body"}
          style={{
            margin: "6px 0",
            ...(balancedParaW ? { maxWidth: balancedParaW } : undefined),
          }}
        >
          {renderSegments(block.segments, fx.textFx)}
        </p>
      );
    }

    if (block.type === "list") {
      const startStep = stepCursor;
      const isAlwaysVisible = slide.id === "0.3";
      if (!isAlwaysVisible) {
        stepCursor += block.items.length;
      }
      const ListTag = block.ordered ? "ol" : "ul";
      return (
        <ListTag
          key={bIdx}
          className={`term-list ${compact ? "slide-body-compact" : "slide-body"}`}
          style={{ maxWidth: "100%" }}
        >
          {block.items.map((item, idx) => {
            const itemStep = startStep + idx + 1;
            const visible = isAlwaysVisible || stepIndex >= itemStep;
            const isLatest = !isAlwaysVisible && visible && highlightedStep === itemStep;
            const marker = block.ordered ? `${item.number ?? idx + 1}.` : "▸";

            const isMap = slide.id === "0.3";
            return (
              <li
                key={idx}
                onMouseEnter={() => {
                  if (isMap) playHoverTick();
                }}
                onClick={(e) => {
                  if (!isMap) return;
                  const targetMod = item.number ?? idx + 1;
                  setZoomingTopic(targetMod);
                  warpAction(() => goToSlide(`${targetMod}.1`), {
                    x: e.clientX,
                    y: e.clientY,
                  });
                }}
                className={`term-list-item step-item ${
                  isMap ? "topic-zoom-card" : ""
                } ${zoomingTopic === (item.number ?? idx + 1) && isMap ? "is-zooming" : ""} ${
                  visible ? "step-visible" : "step-hidden"
                } ${isLatest ? "is-latest-step" : ""}`}
                style={isMap ? { cursor: "pointer" } : undefined}
              >
                <span className="term-list-index">{marker}</span>
                <span
                  style={{
                    flex: 1,
                    ...(pretextFit
                      ? {
                          maxWidth: balanceRichSegmentsWidth(
                            item.segments,
                            `${slide.id}:li:${bIdx}:${idx}:${item.raw}`,
                            pretextFit.bodyFontPx,
                            Math.max(180, pretextFit.contentColWidth - 78)
                          ),
                        }
                      : undefined),
                  }}
                >
                  {fx.textFx === "scramble" && visible ? (
                    <ScrambleText text={item.raw} delayMs={idx * 35} />
                  ) : (
                    renderSegments(item.segments, visible ? fx.textFx : undefined)
                  )}
                </span>
              </li>
            );
          })}
        </ListTag>
      );
    }

    if (block.type === "table") {
      if (slide.id === "9.5") {
        stepCursor += block.rows.length;
        return <ScorecardTable key={bIdx} />;
      }

      const startStep = stepCursor;
      stepCursor += block.rows.length;
      return (
        <div key={bIdx} className="term-table-frame">
          <div className="term-table-bar">
            <span>COMPARISON</span>
            <span>{block.rows.length} ROWS</span>
          </div>
          <table className={`term-table ${compact ? "compact" : ""}`}>
            <thead>
              <tr>
                {block.headers.map((h, hi) => (
                  <th key={hi}>{renderSegments(h)}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {block.rows.map((row, rIdx) => {
                const rowStep = startStep + rIdx + 1;
                const visible = stepIndex >= rowStep;
                const isLatest = visible && highlightedStep === rowStep;
                return (
                  <tr
                    key={rIdx}
                    className={`step-item ${visible ? "step-visible" : "step-hidden"} ${
                      isLatest ? "is-latest-step" : ""
                    }`}
                  >
                    {row.cells.map((cell, cIdx) => (
                      <td key={cIdx}>
                        {renderSegments(cell, visible ? fx.textFx : undefined)}
                      </td>
                    ))}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      );
    }

    return (
      <CodeWindow
        key={bIdx}
        code={block.code}
        language={block.language}
        title={block.title}
        slideId={slide.id}
        compact={compact}
        highlightSweep={fx.textFx === "highlightSweep"}
        strikeReplace={fx.textFx === "strikeReplace"}
        stepIndex={stepIndex}
      />
    );
  };

  return (
    <div
      key={slide.id}
      className="slide-enter-anim"
      style={{
        width: "100%",
        display: "flex",
        flexDirection: "column",
        gap: compact ? 16 : 24,
      }}
    >
      {/* Clean Gestalt Header (Zero module/slide numbers) */}
      <div
        className="slide-header-rule"
        style={{
          display: "flex",
          flexDirection: "column",
          gap: 10,
          paddingBottom: compact ? 14 : 18,
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: 12,
          }}
        >
          <div className="slide-eyebrow">
            <span>{mod.title}</span>
            {slide.tag === "DEEP" && (
              <span className="slide-pill-accent">DEEP</span>
            )}
          </div>

          {hasRecipeTracker && (
            <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
              {RECIPE_SHORT.map((label, idx) => {
                const sNum = (idx + 1) as 1 | 2 | 3 | 4 | 5;
                const active = fx.recipeStep === sNum;
                return (
                  <span
                    key={label}
                    style={{
                      fontSize: 10,
                      letterSpacing: "0.1em",
                      padding: "3px 8px",
                      border: active
                        ? "1px solid var(--accent)"
                        : "1px solid var(--border)",
                      background: active ? "var(--accent)" : "transparent",
                      color: active ? "var(--accent-ink)" : "var(--dim)",
                      fontWeight: active ? 700 : 400,
                      transform: active ? "translateY(-2px) scale(1.05)" : "translateY(0) scale(1)",
                      boxShadow: active ? "0 4px 14px var(--accent-glow)" : "none",
                      transition: "all 480ms cubic-bezier(0.22, 1, 0.36, 1)",
                    }}
                  >
                    {label}
                  </span>
                );
              })}
            </div>
          )}
        </div>

        <h2
          className="slide-h2 stagger-1"
          data-pretext-headline="true"
          style={
            pretextFit?.balancedTitleMaxWidth
              ? { maxWidth: pretextFit.balancedTitleMaxWidth }
              : undefined
          }
        >
          {slide.tag === "DEEP" ? (
            <GlitchText triggerKey={slide.id}>{slide.title}</GlitchText>
          ) : (
            slide.title
          )}
        </h2>
      </div>

      {/* Responsive Architectural Content & Visual Split */}
      <div
        className={`slide-content-grid ${
          !hasVisual || hasWideTableOrLongCode ? "single-col" : ""
        }`}
      >
        <div className="stagger-2" style={{ display: "flex", flexDirection: "column", gap: 10, minWidth: 0 }}>
          {slide.blocks.map((block, idx) => renderBlock(block, idx))}
          {isFinalDeckSlide && (
            <div style={{ marginTop: 18, display: "flex", alignItems: "center", gap: 14, flexWrap: "wrap" }}>
              <button
                type="button"
                className="arch-btn-primary"
                onClick={() => blackHoleTo("/quiz")}
              >
                ◉ COMPLETE SESSION & LAUNCH QUIZ →
              </button>
              <span style={{ fontSize: 12, letterSpacing: "0.12em", color: "var(--dim)" }}>
                OR PRESS → / SPACE
              </span>
            </div>
          )}
        </div>

        {hasVisual && (
          <div className="stagger-3" style={{ minWidth: 0, width: "100%" }}>
            <VisualPanel slideId={slide.id} stepIndex={stepIndex} />
          </div>
        )}
      </div>
    </div>
  );
});
