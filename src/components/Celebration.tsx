"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { PartyPopper, X } from "lucide-react";
import {
  CELEBRATION_CARD_MS,
  CELEBRATION_EVENT,
  type CelebrationPayload,
} from "@/lib/celebrations";

const CONFETTI_DURATION_MS = 3000;
const CONFETTI_FADE_START_MS = 2300;
const CONFETTI_COLORS = [
  "#10b981",
  "#34d399",
  "#3b82f6",
  "#60a5fa",
  "#8b5cf6",
  "#f59e0b",
  "#ec4899",
  "#06b6d4",
];

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  rotation: number;
  spin: number;
  shape: "rect" | "circle";
  wobble: number;
  wobblePhase: number;
  wobbleSpeed: number;
}

function createParticles(width: number, height: number): Particle[] {
  const count = width < 480 ? 70 : 120;
  const origins = [
    {
      x: width * 0.12,
      y: height * 0.72,
      angle: -Math.PI / 3,
    },
    {
      x: width * 0.88,
      y: height * 0.72,
      angle: (-Math.PI * 2) / 3,
    },
  ];
  const particles: Particle[] = [];

  for (let i = 0; i < count; i++) {
    const origin = origins[i % origins.length];
    const angle = origin.angle + (Math.random() - 0.5) * 0.9;
    const speed = 9 + Math.random() * 9;
    particles.push({
      x: origin.x,
      y: origin.y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      size: 5 + Math.random() * 6,
      color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
      rotation: Math.random() * Math.PI * 2,
      spin: (Math.random() - 0.5) * 0.36,
      shape: Math.random() < 0.28 ? "circle" : "rect",
      wobble: 0.5 + Math.random() * 1.1,
      wobblePhase: Math.random() * Math.PI * 2,
      wobbleSpeed: 0.6 + Math.random() * 0.9,
    });
  }

  return particles;
}

function ConfettiBurst() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resizeCanvas = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resizeCanvas();
    const particles = createParticles(width, height);

    let rafId = 0;
    let startTime: number | null = null;
    let lastTime = 0;

    const drawFrame = (timestamp: number) => {
      if (startTime === null) {
        startTime = timestamp;
        lastTime = timestamp;
      }
      const elapsed = timestamp - startTime;
      const dt = Math.min(2.5, (timestamp - lastTime) / 16.6667);
      lastTime = timestamp;

      ctx.clearRect(0, 0, width, height);

      if (elapsed >= CONFETTI_DURATION_MS) return;

      const fade =
        elapsed > CONFETTI_FADE_START_MS
          ? Math.max(
              0,
              1 -
                (elapsed - CONFETTI_FADE_START_MS) /
                  (CONFETTI_DURATION_MS - CONFETTI_FADE_START_MS)
            )
          : 1;

      for (const particle of particles) {
        particle.vy += 0.28 * dt;
        particle.vx *= Math.pow(0.99, dt);
        const wobble =
          Math.sin(
            particle.wobblePhase +
              (elapsed / 1000) * particle.wobbleSpeed * Math.PI * 2
          ) * particle.wobble;
        particle.x += (particle.vx + wobble) * dt;
        particle.y += particle.vy * dt;
        particle.rotation += particle.spin * dt;

        if (particle.y > height + 40) continue;

        ctx.save();
        ctx.translate(particle.x, particle.y);
        ctx.rotate(particle.rotation);
        ctx.globalAlpha = fade;
        ctx.fillStyle = particle.color;
        if (particle.shape === "circle") {
          ctx.beginPath();
          ctx.arc(0, 0, particle.size * 0.42, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillRect(
            -particle.size / 2,
            -particle.size * 0.3,
            particle.size,
            particle.size * 0.6
          );
        }
        ctx.restore();
      }

      rafId = requestAnimationFrame(drawFrame);
    };

    rafId = requestAnimationFrame(drawFrame);
    window.addEventListener("resize", resizeCanvas);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resizeCanvas);
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[60]"
    />
  );
}

function parseCelebrationPayload(detail: unknown): CelebrationPayload | null {
  if (!detail || typeof detail !== "object") return null;
  const raw = detail as {
    id?: unknown;
    kind?: unknown;
    message?: unknown;
  };
  if (typeof raw.message !== "string") return null;
  const message = raw.message.trim();
  if (!message) return null;
  const kind =
    raw.kind === "focus" || raw.kind === "project" || raw.kind === "custom"
      ? raw.kind
      : "custom";
  return {
    id:
      typeof raw.id === "string" && raw.id
        ? raw.id
        : `celebration-${Date.now()}-${Math.random().toString(36).slice(2)}`,
    kind,
    message,
  };
}

export function Celebration() {
  const [queue, setQueue] = useState<CelebrationPayload[]>([]);
  const [current, setCurrent] = useState<CelebrationPayload | null>(null);
  const [isVisible, setIsVisible] = useState(() =>
    typeof document === "undefined"
      ? true
      : document.visibilityState === "visible"
  );
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);

  useEffect(() => {
    const mediaQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setPrefersReducedMotion(mediaQuery.matches);
    update();
    if (typeof mediaQuery.addEventListener === "function") {
      mediaQuery.addEventListener("change", update);
      return () => mediaQuery.removeEventListener("change", update);
    }
    mediaQuery.addListener(update);
    return () => mediaQuery.removeListener(update);
  }, []);

  useEffect(() => {
    const update = () => setIsVisible(document.visibilityState === "visible");
    update();
    document.addEventListener("visibilitychange", update);
    return () => document.removeEventListener("visibilitychange", update);
  }, []);

  useEffect(() => {
    const handleCelebration = (event: Event) => {
      const payload = parseCelebrationPayload(
        (event as CustomEvent<unknown>).detail
      );
      if (!payload) return;
      setQueue((previous) => {
        if (previous.some((item) => item.id === payload.id)) return previous;
        return [...previous.slice(-19), payload];
      });
    };

    window.addEventListener(CELEBRATION_EVENT, handleCelebration);
    return () =>
      window.removeEventListener(CELEBRATION_EVENT, handleCelebration);
  }, []);

  // Only reveal a celebration while the tab is visible, so hidden tabs play
  // their confetti and message when the user returns.
  useEffect(() => {
    if (!isVisible || current !== null || queue.length === 0) return;
    const [next, ...rest] = queue;
    setQueue(rest);
    setCurrent(next);
  }, [isVisible, current, queue]);

  const dismiss = useCallback(() => {
    setCurrent(null);
  }, []);

  useEffect(() => {
    if (!current) return;
    const timer = window.setTimeout(() => {
      setCurrent((active) => (active?.id === current.id ? null : active));
    }, CELEBRATION_CARD_MS);
    return () => window.clearTimeout(timer);
  }, [current]);

  return (
    <>
      <div
        role="status"
        aria-live="polite"
        aria-atomic="true"
        className="sr-only"
      >
        {current ? current.message : ""}
      </div>

      {current && (
        <>
          {!prefersReducedMotion && <ConfettiBurst key={current.id} />}
          <div className="pointer-events-none fixed inset-x-4 bottom-[calc(4.75rem+env(safe-area-inset-bottom))] z-[70] sm:inset-x-auto sm:right-6 sm:bottom-6 sm:w-[22rem]">
            <div
              role="region"
              aria-label="Celebration"
              className="pointer-events-auto flex items-start gap-3 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-4 shadow-lg"
            >
              <span
                aria-hidden="true"
                className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400"
              >
                <PartyPopper className="h-4 w-4" />
              </span>
              <p className="min-w-0 flex-1 self-center text-sm font-medium leading-snug text-slate-900 dark:text-slate-100">
                {current.message}
              </p>
              <button
                type="button"
                onClick={dismiss}
                aria-label="Dismiss celebration"
                className="-mr-1 -mt-1 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-500 dark:text-slate-400 transition-colors hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-slate-100 cursor-pointer"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </>
      )}
    </>
  );
}
