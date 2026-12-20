"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { useRouter } from "next/navigation";
import { useGlobalPresentationController } from "./usePresentationMode";
import { playHoverTick } from "../fx/audio";

export { playHoverTick };

interface OriginPt {
  x: number;
  y: number;
}

interface LightspeedContextValue {
  jumpTo: (href: string, origin?: OriginPt) => void;
  warpAction: (onMidpoint: () => void, origin?: OriginPt) => void;
  blackHoleTo: (href: string) => void;
  isJumping: boolean;
}

const LightspeedContext = createContext<LightspeedContextValue>({
  jumpTo: () => {},
  warpAction: () => {},
  blackHoleTo: () => {},
  isJumping: false,
});

export function useLightspeed() {
  return useContext(LightspeedContext);
}

interface Star {
  angle: number;
  dist: number;
  speed: number;
  weight: number;
  isAccent: boolean;
}

interface BurstDot {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  life: number;
  isAccent: boolean;
}

interface AccretionParticle {
  angle: number;
  radius: number;
  angularSpeed: number;
  infallSpeed: number;
  size: number;
  tone: "accent" | "white" | "cyan" | "amber";
}

interface BlastParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  life: number;
  maxLife: number;
  tone: "accent" | "white" | "cyan";
}

export function LightspeedProvider({ children }: { children: ReactNode }) {
  useGlobalPresentationController();
  const router = useRouter();

  const [mode, setMode] = useState<"none" | "warp" | "blackhole">("none");
  const [collapsingDom, setCollapsingDom] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const phaseRef = useRef<
    "idle" | "accelerate" | "decelerate" | "bh-collapse" | "bh-hold" | "bh-blast"
  >("idle");
  const effectStartRef = useRef(0);
  const blastStartRef = useRef(0);

  const starsRef = useRef<Star[]>([]);
  const dotsRef = useRef<BurstDot[]>([]);
  const accretionRef = useRef<AccretionParticle[]>([]);
  const blastRef = useRef<BlastParticle[]>([]);
  const timersRef = useRef<ReturnType<typeof setTimeout>[]>([]);

  const clearTimers = () => {
    timersRef.current.forEach((t) => clearTimeout(t));
    timersRef.current = [];
  };

  const runWarp = useCallback((onMidpoint: () => void, origin?: OriginPt) => {
    clearTimers();
    setCollapsingDom(false);

    const ox = origin?.x ?? (typeof window !== "undefined" ? window.innerWidth * 0.5 : 720);
    const oy = origin?.y ?? (typeof window !== "undefined" ? window.innerHeight * 0.5 : 450);

    const stars: Star[] = [];
    const count = 110;
    for (let i = 0; i < count; i++) {
      const baseAngle = (i / count) * Math.PI * 2;
      stars.push({
        angle: baseAngle + (Math.random() - 0.5) * 0.06,
        dist: 36 + Math.random() * 480,
        speed: 0.85 + Math.random() * 0.95,
        weight: i % 5 === 0 ? 1.8 : 1.1,
        isAccent: i % 6 === 0,
      });
    }
    starsRef.current = stars;

    const dots: BurstDot[] = [];
    for (let i = 0; i < 32; i++) {
      const a = (i / 32) * Math.PI * 2 + Math.random() * 0.15;
      const sp = 140 + Math.random() * 280;
      dots.push({
        x: ox,
        y: oy,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp,
        size: i % 3 === 0 ? 3 : 2,
        life: 1.15 + Math.random() * 0.45,
        isAccent: i % 3 === 0,
      });
    }
    dotsRef.current = dots;

    phaseRef.current = "accelerate";
    setMode("warp");

    const t1 = setTimeout(() => {
      onMidpoint();
      phaseRef.current = "decelerate";
    }, 820);

    const t2 = setTimeout(() => {
      phaseRef.current = "idle";
      setMode("none");
    }, 1640);

    timersRef.current.push(t1, t2);
  }, []);

  const jumpTo = useCallback(
    (href: string, origin?: OriginPt) => {
      runWarp(() => router.push(href), origin);
    },
    [router, runWarp]
  );

  const warpAction = useCallback(
    (onMidpoint: () => void, origin?: OriginPt) => {
      runWarp(onMidpoint, origin);
    },
    [runWarp]
  );

  const blackHoleTo = useCallback(
    (href: string) => {
      clearTimers();
      const vw = typeof window !== "undefined" ? window.innerWidth : 1440;
      const vh = typeof window !== "undefined" ? window.innerHeight : 900;
      const maxR = Math.hypot(vw * 0.55, vh * 0.55);

      const tones: AccretionParticle["tone"][] = ["accent", "white", "cyan", "amber"];
      const acc: AccretionParticle[] = [];
      for (let i = 0; i < 420; i++) {
        acc.push({
          angle: Math.random() * Math.PI * 2,
          radius: 35 + Math.pow(Math.random(), 0.7) * maxR,
          angularSpeed: 1.8 + Math.random() * 3.4,
          infallSpeed: 0.58 + Math.random() * 0.65,
          size: i % 5 === 0 ? 3 : 2,
          tone: tones[i % tones.length],
        });
      }
      accretionRef.current = acc;
      blastRef.current = [];

      effectStartRef.current = performance.now();
      phaseRef.current = "bh-collapse";
      setCollapsingDom(true);
      setMode("blackhole");

      // 1.85s: Everything has been sucked into the event horizon -> brief 240ms singularity silence
      const tHold = setTimeout(() => {
        phaseRef.current = "bh-hold";
      }, 1850);

      // 2.09s: Singularity BLAST + route transition to Quiz!
      const tBlast = setTimeout(() => {
        setCollapsingDom(false);
        router.push(href);
        const cx = (typeof window !== "undefined" ? window.innerWidth : 1440) * 0.5;
        const cy = (typeof window !== "undefined" ? window.innerHeight : 900) * 0.5;
        const blast: BlastParticle[] = [];
        const bTones: BlastParticle["tone"][] = ["accent", "white", "cyan"];
        for (let i = 0; i < 380; i++) {
          const a = (i / 380) * Math.PI * 2 + (Math.random() - 0.5) * 0.08;
          const speed = 180 + Math.pow(Math.random(), 0.55) * 1250;
          const maxLife = 0.85 + Math.random() * 0.65;
          blast.push({
            x: cx,
            y: cy,
            vx: Math.cos(a) * speed,
            vy: Math.sin(a) * speed,
            size: i % 4 === 0 ? 3.5 : 2,
            life: maxLife,
            maxLife,
            tone: bTones[i % bTones.length],
          });
        }
        blastRef.current = blast;
        blastStartRef.current = performance.now();
        phaseRef.current = "bh-blast";
      }, 2090);

      // 3.55s: Blast dust clears completely
      const tEnd = setTimeout(() => {
        phaseRef.current = "idle";
        setMode("none");
      }, 3550);

      timersRef.current.push(tHold, tBlast, tEnd);
    },
    [router]
  );

  useEffect(() => {
    if (mode === "none") return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;

    let raf = 0;
    let warpPower = 0.1;
    let last = performance.now();
    const accent =
      getComputedStyle(document.documentElement).getPropertyValue("--accent").trim() || "#d4f73e";

    const draw = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const w = canvas.width;
      const h = canvas.height;
      const cx = w * 0.5;
      const cy = h * 0.5;

      if (mode === "warp") {
        if (phaseRef.current === "accelerate") {
          warpPower = Math.min(1, warpPower + dt * 1.25);
        } else if (phaseRef.current === "decelerate") {
          warpPower = Math.max(0, warpPower - dt * 1.3);
        }

        ctx.fillStyle = `rgba(3, 3, 4, ${phaseRef.current === "decelerate" ? 0.24 : 0.2})`;
        ctx.fillRect(0, 0, w, h);

        ctx.save();
        ctx.lineCap = "round";

        for (let i = 0; i < starsRef.current.length; i++) {
          const s = starsRef.current[i];
          const prevDist = s.dist;
          const easeWarp = warpPower * warpPower * (3 - 2 * warpPower);
          const step = (7 + s.dist * 0.065) * s.speed * (0.2 + easeWarp * 1.45);
          s.dist += step;

          const maxR = Math.hypot(cx, cy) + 60;
          if (s.dist > maxR) {
            s.dist = 24 + Math.random() * 48;
            continue;
          }

          const x1 = cx + Math.cos(s.angle) * prevDist;
          const y1 = cy + Math.sin(s.angle) * prevDist;
          const streakLen = Math.min(160, step * (1.1 + warpPower * 2.4));
          const x2 = cx + Math.cos(s.angle) * (s.dist + streakLen);
          const y2 = cy + Math.sin(s.angle) * (s.dist + streakLen);

          const grad = ctx.createLinearGradient(x1, y1, x2, y2);
          const headColor = s.isAccent ? accent : "rgba(255, 255, 255, 0.92)";
          grad.addColorStop(0, "rgba(3, 3, 4, 0)");
          grad.addColorStop(1, headColor);

          ctx.strokeStyle = grad;
          ctx.lineWidth = s.weight;
          ctx.globalAlpha = Math.min(0.9, 0.22 + warpPower * 0.68);
          ctx.beginPath();
          ctx.moveTo(x1, y1);
          ctx.lineTo(x2, y2);
          ctx.stroke();

          ctx.fillStyle = headColor;
          ctx.fillRect(Math.round(x2) - 1, Math.round(y2) - 1, 2, 2);
        }

        for (let i = dotsRef.current.length - 1; i >= 0; i--) {
          const d = dotsRef.current[i];
          d.x += d.vx * dt;
          d.y += d.vy * dt;
          d.vx *= 0.93;
          d.vy *= 0.93;
          d.life -= dt;
          if (d.life <= 0) {
            dotsRef.current.splice(i, 1);
            continue;
          }
          ctx.fillStyle = d.isAccent ? accent : "#ffffff";
          ctx.globalAlpha = Math.min(0.9, d.life * 1.4);
          ctx.fillRect(Math.round(d.x), Math.round(d.y), d.size, d.size);
        }

        ctx.restore();
      } else if (mode === "blackhole") {
        const elapsed = (now - effectStartRef.current) / 1000;

        if (phaseRef.current === "bh-collapse") {
          const p = Math.min(1, elapsed / 1.85);
          // Progressive darkening toward total void as the black hole consumes light
          ctx.fillStyle = `rgba(3, 3, 4, ${0.18 + p * 0.36})`;
          ctx.fillRect(0, 0, w, h);

          const horizonR = Math.max(4, 68 * (1 - Math.pow(p, 2.4)));

          // Spiraling accretion stream being pulled into event horizon
          ctx.save();
          for (let i = 0; i < accretionRef.current.length; i++) {
            const pt = accretionRef.current[i];
            const prevX = cx + Math.cos(pt.angle) * pt.radius;
            const prevY = cy + Math.sin(pt.angle) * pt.radius;

            // Orbital angular velocity spikes dramatically near the event horizon (Keplerian)
            const spinBoost = 1 + 220 / Math.max(18, pt.radius);
            pt.angle += pt.angularSpeed * spinBoost * dt * 0.55;
            pt.radius = Math.max(
              0,
              pt.radius - (95 + pt.radius * 1.75) * pt.infallSpeed * (0.45 + p * 1.35) * dt
            );

            if (pt.radius <= horizonR * 0.75) continue;

            const curX = cx + Math.cos(pt.angle) * pt.radius;
            const curY = cy + Math.sin(pt.angle) * pt.radius;

            const col =
              pt.tone === "accent"
                ? accent
                : pt.tone === "cyan"
                  ? "#93c5fd"
                  : pt.tone === "amber"
                    ? "#f59e0b"
                    : "#ffffff";

            ctx.strokeStyle = col;
            ctx.lineWidth = pt.size * 0.75;
            ctx.globalAlpha = Math.min(0.92, (1 - p * 0.25) * 0.82);
            ctx.beginPath();
            ctx.moveTo(prevX, prevY);
            ctx.lineTo(curX, curY);
            ctx.stroke();

            ctx.fillStyle = col;
            ctx.fillRect(Math.round(curX) - 1, Math.round(curY) - 1, pt.size, pt.size);
          }

          // Glowing relativistic photon ring + pitch-black event horizon core
          const glow = ctx.createRadialGradient(cx, cy, horizonR * 0.7, cx, cy, horizonR * 2.5);
          glow.addColorStop(0, "rgba(3, 3, 4, 1)");
          glow.addColorStop(0.42, accent);
          glow.addColorStop(0.7, "rgba(147, 197, 253, 0.32)");
          glow.addColorStop(1, "rgba(3, 3, 4, 0)");

          ctx.globalAlpha = 1 - Math.pow(p, 4) * 0.5;
          ctx.fillStyle = glow;
          ctx.beginPath();
          ctx.arc(cx, cy, horizonR * 2.5, 0, Math.PI * 2);
          ctx.fill();

          ctx.globalAlpha = 1;
          ctx.fillStyle = "#000000";
          ctx.beginPath();
          ctx.arc(cx, cy, horizonR, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        } else if (phaseRef.current === "bh-hold") {
          // Absolute void with a trembling pinpoint singularity before detonation
          ctx.fillStyle = "#030304";
          ctx.fillRect(0, 0, w, h);
          const jx = (Math.random() - 0.5) * 3;
          const jy = (Math.random() - 0.5) * 3;
          ctx.fillStyle = "#ffffff";
          ctx.fillRect(Math.round(cx + jx) - 2, Math.round(cy + jy) - 2, 4, 4);
        } else if (phaseRef.current === "bh-blast") {
          // Clear so incoming Quiz page progressively shines through as shockwave expands!
          const bElapsed = (now - blastStartRef.current) / 1000;
          const bp = Math.min(1, bElapsed / 1.46);
          ctx.clearRect(0, 0, w, h);

          // Fading dark veil + initial core flash
          const veilAlpha = Math.max(0, 1 - Math.pow(bp, 0.65) * 1.2);
          if (veilAlpha > 0.01) {
            ctx.fillStyle = `rgba(3, 3, 4, ${veilAlpha})`;
            ctx.fillRect(0, 0, w, h);
          }

          if (bElapsed < 0.28) {
            const flashAlpha = (1 - bElapsed / 0.28) * 0.88;
            const flashR = 60 + bElapsed * 1600;
            const fg = ctx.createRadialGradient(cx, cy, 0, cx, cy, flashR);
            fg.addColorStop(0, `rgba(255, 255, 255, ${flashAlpha})`);
            fg.addColorStop(0.35, `rgba(212, 247, 62, ${flashAlpha * 0.7})`);
            fg.addColorStop(1, "rgba(3, 3, 4, 0)");
            ctx.fillStyle = fg;
            ctx.fillRect(0, 0, w, h);
          }

          // Dual expanding relativistic shockwave rings
          const maxDiag = Math.hypot(cx, cy) * 1.25;
          const ring1R = (1 - Math.pow(1 - bp, 3)) * maxDiag;
          const ring2R = (1 - Math.pow(1 - Math.max(0, bp - 0.08), 3)) * maxDiag * 0.86;

          ctx.save();
          ctx.strokeStyle = accent;
          ctx.lineWidth = Math.max(1, (1 - bp) * 5);
          ctx.globalAlpha = Math.max(0, (1 - bp) * 0.85);
          ctx.beginPath();
          ctx.arc(cx, cy, ring1R, 0, Math.PI * 2);
          ctx.stroke();

          if (ring2R > 8) {
            ctx.strokeStyle = "#93c5fd";
            ctx.lineWidth = Math.max(1, (1 - bp) * 2.5);
            ctx.globalAlpha = Math.max(0, (1 - bp) * 0.6);
            ctx.beginPath();
            ctx.arc(cx, cy, ring2R, 0, Math.PI * 2);
            ctx.stroke();
          }

          // Outward singularity ejecta particles
          for (let i = blastRef.current.length - 1; i >= 0; i--) {
            const b = blastRef.current[i];
            const px = b.x;
            const py = b.y;
            b.x += b.vx * dt;
            b.y += b.vy * dt;
            b.vx *= Math.pow(0.22, dt);
            b.vy *= Math.pow(0.22, dt);
            b.life -= dt;
            if (b.life <= 0) {
              blastRef.current.splice(i, 1);
              continue;
            }
            const alpha = Math.min(1, (b.life / b.maxLife) * 1.25) * (1 - bp * 0.35);
            const col = b.tone === "accent" ? accent : b.tone === "cyan" ? "#93c5fd" : "#ffffff";
            ctx.strokeStyle = col;
            ctx.lineWidth = b.size * 0.7;
            ctx.globalAlpha = alpha * 0.75;
            ctx.beginPath();
            ctx.moveTo(px, py);
            ctx.lineTo(b.x, b.y);
            ctx.stroke();

            ctx.fillStyle = col;
            ctx.globalAlpha = alpha;
            ctx.fillRect(Math.round(b.x) - 1, Math.round(b.y) - 1, b.size, b.size);
          }
          ctx.restore();
        }
      }

      if (phaseRef.current !== "idle") {
        raf = requestAnimationFrame(draw);
      }
    };

    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [mode]);

  return (
    <LightspeedContext.Provider
      value={{ jumpTo, warpAction, blackHoleTo, isJumping: mode !== "none" }}
    >
      <div
        style={
          collapsingDom
            ? {
                width: "100vw",
                height: "100dvh",
                transformOrigin: "50% 50%",
                transform: "scale(0.008) rotate(-16deg)",
                filter: "blur(6px) brightness(1.35)",
                opacity: 0,
                transition:
                  "transform 1820ms cubic-bezier(0.6, 0.02, 0.92, 0.38), filter 1750ms ease-in, opacity 420ms ease 1420ms",
              }
            : {
                width: "100vw",
                height: "100dvh",
              }
        }
      >
        {children}
      </div>
      {mode !== "none" && (
        <canvas
          ref={canvasRef}
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 9999,
            width: "100vw",
            height: "100dvh",
            pointerEvents: "all",
          }}
        />
      )}
    </LightspeedContext.Provider>
  );
}
