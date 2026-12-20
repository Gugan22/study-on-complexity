"use client";

import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { DECK, useDeckStore } from "../engine/store";
import { createPresenterChannel } from "../engine/presenterSync";
import { useHashRouterSync } from "../engine/router";
import { useDeckKeyboardInput } from "../engine/input";
import { BackgroundWebGL } from "../fx/shaders/backgroundWebGL";
import { TransitionCoverWebGL } from "../fx/shaders/transitionCover";
import { AmbientScene } from "../fx/particles/ambient";
import { ParticlePool } from "../fx/particles/engine";
import {
  burstParticlePoolToTargets,
  morphParticlePoolToTargets,
  sampleTextPoints,
} from "../fx/text/textToParticles";
import { SvgDistortionDefs } from "../fx/shaders/svgDistortion";
import { SlideView } from "./SlideView";
import { useLightspeed } from "./LightspeedProvider";
import { Hud } from "./Hud";
import { Overlays } from "./Overlays";
import { CrtLayer } from "./CrtLayer";

function getThemeCssHex(theme: string): { bg: string; fg: string; accent: string; dim: string } {
  if (theme === "ember") {
    return { bg: "#040405", fg: "#f4f4f5", accent: "#f97316", dim: "#85858f" };
  }
  if (theme === "mono") {
    return { bg: "#000000", fg: "#ffffff", accent: "#ffffff", dim: "#8e8e96" };
  }
  return { bg: "#030304", fg: "#ffffff", accent: "#d4f73e", dim: "#868b96" };
}

function getTransitionDurationMs(id: string): number {
  switch (id) {
    case "cut-typed":
      return 920;
    case "scan-wipe":
      return 1120;
    case "cell-wipe":
      return 1180;
    case "split-reveal":
      return 1180;
    case "matrix-cascade":
      return 1260;
    case "iris-aperture":
      return 1220;
    case "sine-curtain":
      return 1220;
    case "venetian-slats":
      return 1160;
    case "particle-burst":
      return 1450;
    case "diffusion":
      return 1420;
    case "particle-morph":
      return 1380;
    case "glitch-cut":
      return 680;
    case "ripple":
      return 1280;
    case "warp":
      return 1550;
    case "power-off":
    case "power-on":
      return 1250;
    default:
      return 1150;
  }
}

function getSlideComplexityIndex(slideId: string, rawText: string): number {
  if (rawText.includes("O(1)") || slideId === "2.10") return 0;
  if (rawText.includes("O(log n)") || slideId === "2.11") return 1;
  if (rawText.includes("O(n log n)") || slideId === "2.13") return 3;
  if (rawText.includes("O(n²)") || rawText.includes("O(2ⁿ)") || slideId === "2.14" || slideId === "2.15") return 4;
  return 2;
}

export function Stage() {
  useHashRouterSync();
  useDeckKeyboardInput();
  const { blackHoleTo } = useLightspeed();

  const currentSlideId = useDeckStore((s) => s.currentSlideId);
  const renderedSlideId = useDeckStore((s) => s.renderedSlideId);
  const stepIndex = useDeckStore((s) => s.stepIndex);
  const showDeep = useDeckStore((s) => s.showDeep);
  const theme = useDeckStore((s) => s.theme);
  const quality = useDeckStore((s) => s.quality);
  const transition = useDeckStore((s) => s.transition);
  const setPointer = useDeckStore((s) => s.setPointer);
  const commitRenderedSlide = useDeckStore((s) => s.commitRenderedSlide);
  const finishTransition = useDeckStore((s) => s.finishTransition);
  const challengeTimerRunning = useDeckStore((s) => s.challengeTimerRunning);
  const tickChallengeTimer = useDeckStore((s) => s.tickChallengeTimer);

  const [svgFilterUrl, setSvgFilterUrl] = useState<string | undefined>(undefined);
  const [rippleState, setRippleState] = useState({ scale: 0, freq: 0.02, chroma: 0 });
  const [warpZoom, setWarpZoom] = useState(1);
  const [slideOpacity, setSlideOpacity] = useState(1);

  const bgCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const particleCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const coverCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const slideScrollRef = useRef<HTMLElement | null>(null);

  const bgGlRef = useRef<BackgroundWebGL | null>(null);
  const coverGlRef = useRef<TransitionCoverWebGL | null>(null);
  const ambientRef = useRef<AmbientScene | null>(null);
  const morphPoolRef = useRef<ParticlePool>(new ParticlePool(8000));
  const morphAlphaRef = useRef(0);
  const timelineRef = useRef<gsap.core.Timeline | null>(null);
  const viewportRef = useRef({ w: 1440, h: 900, dpr: 1 });
  const pointerRef = useRef({ x: 720, y: 450, nx: 0.5, ny: 0.5 });

  const slide = DECK.slides.find((s) => s.id === renderedSlideId) ?? DECK.slides[0];

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
  }, [theme]);

  useEffect(() => {
    if (slideScrollRef.current) {
      slideScrollRef.current.scrollTop = 0;
    }
  }, [renderedSlideId]);

  const presenterChRef = useRef<ReturnType<typeof createPresenterChannel> | null>(null);

  useEffect(() => {
    const ch = createPresenterChannel((msg) => {
      const st = useDeckStore.getState();
      if (msg.type === "request-state") {
        ch.send({
          type: "stage-state",
          slideId: st.currentSlideId,
          stepIndex: st.stepIndex,
          showDeep: st.showDeep,
          ts: Date.now(),
        });
      } else if (msg.type === "prompter-cmd") {
        if (msg.action === "next") st.next();
        else if (msg.action === "prev") st.prev();
        else if (msg.action === "first") st.goFirst();
        else if (msg.action === "last") st.goLast();
        else if (msg.action === "toggle-deep") st.toggleDeep();
        else if (msg.action === "goto" && msg.slideId) {
          st.goToSlide(msg.slideId, msg.stepIndex ?? 0);
        }
      }
    });
    presenterChRef.current = ch;
    const init = useDeckStore.getState();
    ch.send({
      type: "stage-state",
      slideId: init.currentSlideId,
      stepIndex: init.stepIndex,
      showDeep: init.showDeep,
      ts: Date.now(),
    });
    return () => {
      presenterChRef.current = null;
      ch.close();
    };
  }, []);

  useEffect(() => {
    presenterChRef.current?.send({
      type: "stage-state",
      slideId: currentSlideId,
      stepIndex,
      showDeep,
      ts: Date.now(),
    });
  }, [currentSlideId, stepIndex, showDeep]);

  useEffect(() => {
    const onComplete = () => {
      blackHoleTo("/quiz");
    };
    window.addEventListener("complexities:learn-complete", onComplete);
    return () => window.removeEventListener("complexities:learn-complete", onComplete);
  }, [blackHoleTo]);

  useEffect(() => {
    if (!challengeTimerRunning) return;
    const id = setInterval(() => tickChallengeTimer(), 1000);
    return () => clearInterval(id);
  }, [challengeTimerRunning, tickChallengeTimer]);

  // Dynamic full-bleed canvas sizing (100vw x 100dvh)
  useEffect(() => {
    const syncViewport = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      const dpr = Math.min(1.75, window.devicePixelRatio || 1);
      viewportRef.current = { w, h, dpr };

      if (bgCanvasRef.current) {
        bgCanvasRef.current.width = Math.floor(w * dpr);
        bgCanvasRef.current.height = Math.floor(h * dpr);
      }
      if (particleCanvasRef.current) {
        particleCanvasRef.current.width = w;
        particleCanvasRef.current.height = h;
      }
      if (coverCanvasRef.current) {
        coverCanvasRef.current.width = Math.floor(w * dpr);
        coverCanvasRef.current.height = Math.floor(h * dpr);
      }
      ambientRef.current?.resize(w, h);
    };

    syncViewport();
    window.addEventListener("resize", syncViewport);
    return () => window.removeEventListener("resize", syncViewport);
  }, []);

  // Subtle ambient swell on step reveal
  useEffect(() => {
    if (stepIndex > 0) {
      ambientRef.current?.triggerSwell();
    }
  }, [stepIndex]);

  // Main 60fps WebGL2 + Particle simulation loop
  useEffect(() => {
    if (bgCanvasRef.current && !bgGlRef.current) {
      const bg = new BackgroundWebGL();
      if (bg.init(bgCanvasRef.current)) bgGlRef.current = bg;
    }
    if (coverCanvasRef.current && !coverGlRef.current) {
      const cov = new TransitionCoverWebGL();
      if (cov.init(coverCanvasRef.current)) coverGlRef.current = cov;
    }
    if (!ambientRef.current) {
      ambientRef.current = new AmbientScene();
      ambientRef.current.resize(window.innerWidth, window.innerHeight);
    }

    const pCtx = particleCanvasRef.current?.getContext("2d") ?? null;
    let raf = 0;
    let last = performance.now();
    let acc = 0;
    const fixedDt = 1 / 60;

    const loop = (now: number) => {
      const state = useDeckStore.getState();
      const frameDt = Math.min(0.05, (now - last) / 1000);
      last = now;
      acc += frameDt;

      const curSlide =
        DECK.slides.find((s) => s.id === state.renderedSlideId) ?? DECK.slides[0];
      const colors = getThemeCssHex(state.theme);

      if (state.quality !== "off") {
        if (state.transition?.id === "warp") {
          ambientRef.current?.setKind("warp-stars");
        } else {
          ambientRef.current?.setKind("dust-field");
        }

        while (acc >= fixedDt) {
          acc -= fixedDt;
          ambientRef.current?.update(
            fixedDt,
            now / 1000,
            pointerRef.current.x,
            pointerRef.current.y
          );
          if (morphAlphaRef.current > 0.01) {
            morphPoolRef.current.stepSprings(fixedDt, 24, 7.5);
            morphPoolRef.current.applyPointerRepel(
              pointerRef.current.x,
              pointerRef.current.y,
              110,
              320,
              fixedDt
            );
          }
        }

        bgGlRef.current?.render(
          now / 1000,
          colors.bg,
          colors.accent,
          state.transition ? 1 : 0,
          getSlideComplexityIndex(curSlide.id, curSlide.rawText),
          pointerRef.current.nx,
          pointerRef.current.ny
        );

        if (pCtx) {
          ambientRef.current?.draw(
            pCtx,
            colors.accent,
            colors.fg,
            curSlide.isTitleSlide,
            pointerRef.current.x,
            pointerRef.current.y
          );

          if (morphAlphaRef.current > 0.01 && morphPoolRef.current.count > 0) {
            pCtx.save();
            const pool = morphPoolRef.current;
            for (let i = 0; i < pool.count; i++) {
              pCtx.fillStyle = pool.tint[i] > 0.5 ? colors.accent : colors.fg;
              pCtx.globalAlpha = morphAlphaRef.current * 0.85;
              pCtx.fillRect(Math.round(pool.x[i]), Math.round(pool.y[i]), 2, 2);
            }
            pCtx.restore();
          }
        }
      } else {
        pCtx?.clearRect(0, 0, viewportRef.current.w, viewportRef.current.h);
      }

      raf = requestAnimationFrame(loop);
    };

    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);

  // GSAP cover-and-reveal transition + Pretext headline particle morphing
  useEffect(() => {
    if (!transition) return;

    if (timelineRef.current) {
      timelineRef.current.kill();
      timelineRef.current = null;
    }

    const { key, id, scale: durScale, toSlideId } = transition;
    const colors = getThemeCssHex(useDeckStore.getState().theme);
    const qualityNow = useDeckStore.getState().quality;
    const totalMs =
      (qualityNow === "reduced" ? 160 : getTransitionDurationMs(id)) * durScale;
    const halfSec = totalMs / 2000;

    const originNormX = pointerRef.current.nx;
    const originNormY = pointerRef.current.ny;

    ambientRef.current?.triggerSwell();

    if (id === "diffusion") {
      coverGlRef.current?.seedDiffusion(originNormX, originNormY, key);
    }

    // Pretext-measured JIT headline particle morph / Takeaway burst across slide transitions
    if (qualityNow === "full") {
      const targetSlide = DECK.slides.find((s) => s.id === toSlideId);
      if (targetSlide) {
        const vw = viewportRef.current.w;
        const vh = viewportRef.current.h;
        const isHero = targetSlide.isTitleSlide;
        const isTakeawayBurst = id === "particle-burst";
        const text = isHero
          ? targetSlide.blocks[0]?.type === "paragraph"
            ? targetSlide.blocks[0].raw
            : targetSlide.title
          : targetSlide.title;
        const fontSize = isHero
          ? Math.round(Math.min(80, Math.max(40, vw * 0.05)))
          : Math.round(Math.min(44, Math.max(26, vw * 0.027)));
        const gutter = Math.min(96, Math.max(32, vw * 0.055));
        const anchorX = gutter;
        const anchorY = isHero ? Math.round(vh * 0.36) : 112;
        const maxWidth = isHero ? Math.min(780, vw - gutter * 2) : Math.min(960, vw - gutter * 2);

        sampleTextPoints(
          text,
          `700 ${fontSize}px "JetBrains Mono"`,
          maxWidth,
          Math.round(fontSize * (isHero ? 1.04 : 1.14)),
          anchorX,
          anchorY,
          isTakeawayBurst ? 3400 : isHero ? 2600 : 1400,
          "left",
          (isHero ? -0.035 : -0.025) * fontSize
        ).then((targets) => {
          if (isTakeawayBurst) {
            burstParticlePoolToTargets(morphPoolRef.current, targets.points, vw, vh, key);
            morphAlphaRef.current = 1.0;
            gsap.to(morphAlphaRef, {
              current: 0,
              duration: 0.95,
              delay: halfSec * 1.15,
              ease: "power2.out",
            });
          } else {
            morphParticlePoolToTargets(morphPoolRef.current, targets.points, key);
            morphAlphaRef.current = 0.92;
            gsap.to(morphAlphaRef, {
              current: 0,
              duration: 0.85,
              delay: halfSec * 0.95,
              ease: "power2.out",
            });
          }
        });
      }
    }

    const progressObj = { p: 0 };
    const tl = gsap.timeline({
      onComplete: () => {
        coverGlRef.current?.clear();
        setSvgFilterUrl(undefined);
        setWarpZoom(1);
        setSlideOpacity(1);
        finishTransition(key);
      },
    });
    timelineRef.current = tl;

    const coverMode =
      id === "scan-wipe" ||
      id === "cell-wipe" ||
      id === "split-reveal" ||
      id === "matrix-cascade" ||
      id === "iris-aperture" ||
      id === "sine-curtain" ||
      id === "venetian-slats" ||
      id === "diffusion" ||
      id === "ripple" ||
      id === "power-off" ||
      id === "power-on" ||
      id === "warp"
        ? id
        : "none";

    tl.to(progressObj, {
      p: 1,
      duration: halfSec,
      ease: "power2.inOut",
      onUpdate: () => {
        if (coverMode !== "none") {
          coverGlRef.current?.render(
            coverMode,
            "cover",
            progressObj.p,
            originNormX,
            originNormY,
            key,
            colors.bg,
            colors.accent
          );
        }
        if (id === "ripple" && qualityNow === "full") {
          setSvgFilterUrl("url(#fx-ripple-filter)");
          setRippleState({
            scale: progressObj.p * 18,
            freq: 0.015 + progressObj.p * 0.025,
            chroma: progressObj.p * 3,
          });
        } else if (id === "glitch-cut" && qualityNow === "full") {
          setSvgFilterUrl("url(#fx-ripple-filter)");
          setRippleState({ scale: 0, freq: 0.02, chroma: 4 });
        }
        if (id === "warp") {
          setWarpZoom(1 + progressObj.p * 0.05);
        } else if (id === "particle-burst") {
          setSlideOpacity(1 - progressObj.p);
        }
      },
    });

    tl.call(() => {
      commitRenderedSlide(toSlideId);
      progressObj.p = 0;
    });

    tl.to(progressObj, {
      p: 1,
      duration: halfSec,
      ease: "power3.out",
      onUpdate: () => {
        if (coverMode !== "none") {
          coverGlRef.current?.render(
            coverMode,
            "reveal",
            progressObj.p,
            originNormX,
            originNormY,
            key,
            colors.bg,
            colors.accent
          );
        }
        if (id === "ripple" && qualityNow === "full") {
          const inv = 1 - progressObj.p;
          setRippleState({
            scale: inv * 16,
            freq: 0.015 + inv * 0.02,
            chroma: inv * 3,
          });
        }
        if (id === "warp") {
          setWarpZoom(1.05 - progressObj.p * 0.05);
        } else if (id === "particle-burst") {
          setSlideOpacity(progressObj.p);
        }
      },
    });

    return () => {
      tl.kill();
    };
  }, [transition, commitRenderedSlide, finishTransition]);

  const activeSlideFilter = svgFilterUrl;

  return (
    <div
      className="stage-viewport"
      onPointerMove={(e) => {
        const w = Math.max(1, window.innerWidth);
        const h = Math.max(1, window.innerHeight);
        pointerRef.current = {
          x: e.clientX,
          y: e.clientY,
          nx: e.clientX / w,
          ny: e.clientY / h,
        };
        setPointer(e.clientX, e.clientY);
      }}
    >
      <SvgDistortionDefs
        rippleScale={rippleState.scale}
        rippleFreq={rippleState.freq}
        chromaOffset={rippleState.chroma}
      />

      <div className={`stage-root quality-${quality}`}>
        {/* Layer 0: Full-screen WebGL2 3D Dot-Matrix / Halftone Monolith & Terrain */}
        <canvas ref={bgCanvasRef} className="layer-canvas layer-bg" />

        {/* Layer 1: Full-screen Particle Streamlines & Pretext Particle Morphs */}
        <canvas ref={particleCanvasRef} className="layer-canvas layer-particles" />

        {/* Architectural Perimeter Hairlines & Registration Crosshairs (+) */}
        <div className="arch-frame" aria-hidden="true">
          <div className="arch-guide-v-left" />
          <div className="arch-guide-v-right" />
          <span className="arch-crosshair" style={{ left: "var(--gutter-x)", top: "var(--hud-top)" }}>
            +
          </span>
          <span
            className="arch-crosshair"
            style={{ left: "calc(100% - var(--gutter-x))", top: "var(--hud-top)" }}
          >
            +
          </span>
          <span
            className="arch-crosshair"
            style={{ left: "var(--gutter-x)", top: "calc(100% - var(--hud-bottom))" }}
          >
            +
          </span>
          <span
            className="arch-crosshair"
            style={{
              left: "calc(100% - var(--gutter-x))",
              top: "calc(100% - var(--hud-bottom))",
            }}
          >
            +
          </span>
        </div>

        {/* Layer 2: Edge-to-edge Live DOM Slide */}
        <main
          ref={slideScrollRef}
          className="layer-slide"
          style={{
            filter: activeSlideFilter,
            opacity: slideOpacity,
            transform: warpZoom !== 1 ? `scale(${warpZoom.toFixed(4)})` : undefined,
          }}
        >
          <SlideView slide={slide} stepIndex={stepIndex} />
        </main>

        {/* Layer 4: Full-screen WebGL2 Transition Cover */}
        <canvas ref={coverCanvasRef} className="layer-canvas layer-transition" />

        {/* Layer 5: Matte Vignette */}
        <CrtLayer />

        {/* Layer 6: Architectural HUD + Overlays */}
        <Hud />
        <Overlays />
      </div>
    </div>
  );
}
