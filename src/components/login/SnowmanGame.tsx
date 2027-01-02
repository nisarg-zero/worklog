"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { RotateCcw } from "lucide-react";
import { usePrefersReducedMotion } from "./usePrefersReducedMotion";
import { sceneVars } from "./sceneVars";

const ROLL_TARGET = 240;
const MAX_SNOWMEN = 4;
const KEY_ROLL_STEP = 24;

interface SnowmanGameProps {
  onStacked: (count: number) => void;
  onSantaCalled: () => void;
  onReset: () => void;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function SnowmanFigure() {
  return (
    <svg className="lg-snowman" viewBox="0 0 48 64" aria-hidden="true">
      <ellipse cx="24" cy="61" rx="15" ry="2.6" fill="rgba(15, 23, 42, 0.18)" />
      <path
        d="M14 32 L4 25 M12 30 L9 24 M34 32 L44 25 M36 30 L39 24"
        stroke="#7c4a2d"
        strokeWidth="1.8"
        strokeLinecap="round"
        fill="none"
      />
      <circle cx="24" cy="49" r="13" fill="#ffffff" stroke="#d4e3f5" strokeWidth="1.5" />
      <circle cx="24" cy="33" r="10" fill="#ffffff" stroke="#d4e3f5" strokeWidth="1.5" />
      <circle cx="24" cy="17" r="8.5" fill="#ffffff" stroke="#d4e3f5" strokeWidth="1.5" />
      <circle cx="24" cy="30" r="1.3" fill="#334155" />
      <circle cx="24" cy="35" r="1.3" fill="#334155" />
      <circle cx="24" cy="46" r="1.4" fill="#334155" />
      <circle cx="24" cy="52" r="1.4" fill="#334155" />
      <rect x="14.5" y="24.5" width="19" height="4.4" rx="2.2" fill="var(--accent, #10b981)" />
      <rect x="30" y="27" width="4" height="10" rx="2" fill="var(--accent, #10b981)" />
      <rect x="16.5" y="1.5" width="15" height="7.5" rx="1.6" fill="#1e293b" />
      <rect x="12" y="8" width="24" height="3.2" rx="1.6" fill="#1e293b" />
      <rect x="16.5" y="6.2" width="15" height="1.8" fill="var(--accent, #10b981)" />
      <circle cx="21" cy="16" r="1.2" fill="#1e293b" />
      <circle cx="27" cy="16" r="1.2" fill="#1e293b" />
      <polygon points="24,18 31.5,19.6 24,21" fill="#f97316" />
      <circle cx="19" cy="19.6" r="1.2" fill="rgba(251, 113, 133, 0.55)" />
      <circle cx="29" cy="19.6" r="1.2" fill="rgba(251, 113, 133, 0.55)" />
    </svg>
  );
}

function SantaSleigh() {
  return (
    <svg className="lg-santa-svg" viewBox="0 0 300 122" aria-hidden="true">
      <g>
        <path
          d="M226 68 L216 94 M236 68 L244 92 M258 68 L268 94 M268 68 L282 92"
          stroke="#92400e"
          strokeWidth="5"
          strokeLinecap="round"
        />
        <ellipse cx="246" cy="58" rx="28" ry="15" fill="#b45309" />
        <ellipse cx="250" cy="54" rx="18" ry="8" fill="#d97706" opacity="0.5" />
        <circle cx="218" cy="52" r="5" fill="#fef3c7" />
        <path d="M262 54 Q 272 46 278 38" stroke="#b45309" strokeWidth="11" strokeLinecap="round" />
        <ellipse cx="280" cy="38" rx="12" ry="9.5" fill="#b45309" transform="rotate(-14 280 38)" />
        <path
          d="M277 30 Q 274 18 266 12 M273 20 L 265 20 M272 14 L 278 8 M283 31 Q 284 18 290 10 M288 20 L 296 22 M286 14 L 280 8"
          stroke="#78350f"
          strokeWidth="2.6"
          strokeLinecap="round"
          fill="none"
        />
        <ellipse cx="273" cy="30" rx="4.5" ry="2.6" fill="#92400e" transform="rotate(-30 273 30)" />
        <circle cx="292" cy="40" r="3.6" fill="#ef4444" />
        <circle cx="283" cy="35" r="1.6" fill="#0f172a" />
        <circle cx="284" cy="34.4" r="0.6" fill="#ffffff" />
        <path d="M263 48 Q 272 54 282 50" stroke="#dc2626" strokeWidth="4" strokeLinecap="round" fill="none" />
        <circle cx="272" cy="55" r="3" fill="#fbbf24" />
      </g>

      <path
        d="M224 58 Q 196 70 172 64"
        stroke="#fbbf24"
        strokeWidth="2.2"
        strokeDasharray="1 5"
        strokeLinecap="round"
        fill="none"
      />

      <path d="M8 98 Q 110 112 186 92" stroke="#fbbf24" strokeWidth="5" fill="none" strokeLinecap="round" />
      <path d="M8 98 Q 2 92 12 86" stroke="#fbbf24" strokeWidth="5" fill="none" strokeLinecap="round" />
      <path d="M60 86 L 60 98 M152 84 L 152 98" stroke="#d97706" strokeWidth="4" strokeLinecap="round" />

      <path
        d="M16 52 Q 12 34 30 32 Q 50 32 52 52 Q 56 68 42 72 L 22 70 Q 12 66 16 52 Z"
        fill="#a16207"
      />
      <path d="M22 35 Q 34 44 48 37" stroke="#fde68a" strokeWidth="3" fill="none" strokeLinecap="round" />
      <path d="M36 32 L 30 20 L 42 24 L 48 14 L 50 28" fill="#fbbf24" />

      <path d="M40 56 Q 112 68 178 50 L 166 80 Q 108 94 52 84 Z" fill="#dc2626" />
      <path d="M40 56 Q 112 68 178 50 L 175 57 Q 114 74 45 64 Z" fill="#ef4444" />
      <path d="M52 84 Q 108 94 166 80" stroke="#fbbf24" strokeWidth="4" fill="none" strokeLinecap="round" />
      <path d="M172 50 Q 184 48 182 62 Q 180 72 168 70" stroke="#dc2626" strokeWidth="6" fill="none" strokeLinecap="round" />

      <rect x="52" y="46" width="15" height="15" rx="2.5" fill="#10b981" />
      <path d="M59.5 46 V 61 M52 53.5 H 67" stroke="#fde68a" strokeWidth="2.4" />
      <rect x="66" y="52" width="13" height="12" rx="2.5" fill="#3b82f6" />
      <path d="M72.5 52 V 64 M66 58 H 79" stroke="#fde68a" strokeWidth="2.2" />

      <g>
        <path d="M96 44 Q 94 24 108 20 Q 122 24 120 44 Z" fill="#dc2626" />
        <path d="M108 20 Q 116 12 124 20 Q 126 26 122 28" fill="#dc2626" />
        <rect x="97" y="28" width="22" height="6" rx="3" fill="#ffffff" />
        <circle cx="125" cy="24" r="4" fill="#ffffff" />
        <circle cx="111" cy="40" r="9" fill="#fed7aa" />
        <circle cx="108" cy="38" r="1.2" fill="#0f172a" />
        <circle cx="115" cy="38" r="1.2" fill="#0f172a" />
        <circle cx="106" cy="41" r="1.7" fill="#fb7185" opacity="0.55" />
        <circle cx="116.5" cy="41" r="1.7" fill="#fb7185" opacity="0.55" />
        <path d="M101 42 Q 111 52 121 42 Q 118 58 111 58 Q 104 58 101 42 Z" fill="#ffffff" />
        <path d="M104 50 Q 111 58 118 50" fill="none" stroke="#e2e8f0" strokeWidth="1.6" />
        <path d="M92 64 Q 92 54 103 54 L 120 54 Q 128 56 126 70 L 120 78 Q 106 82 94 76 Z" fill="#dc2626" />
        <path d="M94 74 Q 106 82 122 76" stroke="#ffffff" strokeWidth="5" fill="none" strokeLinecap="round" />
        <path d="M122 62 Q 140 66 158 62" stroke="#dc2626" strokeWidth="8" strokeLinecap="round" fill="none" />
        <circle cx="161" cy="62" r="5" fill="#10b981" />
      </g>
    </svg>
  );
}

export function SnowmanGame({ onStacked, onSantaCalled, onReset }: SnowmanGameProps) {
  const reducedMotion = usePrefersReducedMotion();
  const [count, setCount] = useState(0);
  const [phase, setPhase] = useState<"idle" | "flying" | "arrived">("idle");
  const [rollPx, setRollPx] = useState(0);
  const [pos, setPos] = useState(50);
  const [announcement, setAnnouncement] = useState("");

  const trackRef = useRef<HTMLDivElement | null>(null);
  const dragRef = useRef<{ pointerId: number; lastX: number } | null>(null);
  const rollRef = useRef(0);
  const stackingRef = useRef(false);
  const santaTimerRef = useRef<number | null>(null);
  const stackLockRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (santaTimerRef.current !== null) {
        window.clearTimeout(santaTimerRef.current);
      }
      if (stackLockRef.current !== null) {
        window.clearTimeout(stackLockRef.current);
      }
    };
  }, []);

  const addRoll = useCallback((delta: number) => {
    const next = Math.min(ROLL_TARGET, rollRef.current + delta);
    if (next === rollRef.current) return;
    rollRef.current = next;
    setRollPx(next);
  }, []);

  const resetGame = useCallback(() => {
    if (santaTimerRef.current !== null) {
      window.clearTimeout(santaTimerRef.current);
      santaTimerRef.current = null;
    }
    if (stackLockRef.current !== null) {
      window.clearTimeout(stackLockRef.current);
      stackLockRef.current = null;
    }
    dragRef.current = null;
    rollRef.current = 0;
    stackingRef.current = false;
    setRollPx(0);
    setPos(50);
    setCount(0);
    setPhase("idle");
    setAnnouncement("Snowman game reset.");
    onReset();
  }, [onReset]);

  const stackSnowman = useCallback(() => {
    if (stackingRef.current || rollRef.current < ROLL_TARGET) return;
    if (phase !== "idle" || count >= MAX_SNOWMEN) return;

    stackingRef.current = true;
    const nextCount = count + 1;

    rollRef.current = 0;
    setRollPx(0);
    setPos(50);
    setCount(nextCount);
    setAnnouncement(
      nextCount >= MAX_SNOWMEN
        ? "All four snowmen built! Santa is on his way."
        : `Snowman ${nextCount} of ${MAX_SNOWMEN} stacked. Keep rolling!`
    );
    onStacked(nextCount);

    if (nextCount >= MAX_SNOWMEN) {
      setPhase("flying");
      onSantaCalled();
      const delay = reducedMotion ? 1200 : 7200;
      santaTimerRef.current = window.setTimeout(() => {
        santaTimerRef.current = null;
        setPhase("arrived");
        setAnnouncement("Santa has arrived! You built all four snowmen.");
        stackingRef.current = false;
      }, delay);
    } else {
      stackLockRef.current = window.setTimeout(() => {
        stackLockRef.current = null;
        stackingRef.current = false;
      }, 300);
    }
  }, [count, onSantaCalled, onStacked, phase, reducedMotion]);

  const handlePointerDown = (event: React.PointerEvent<HTMLButtonElement>) => {
    if (phase !== "idle" || stackingRef.current) return;
    try {
      event.currentTarget.setPointerCapture(event.pointerId);
    } catch {
      /* Pointer capture is best-effort. */
    }
    dragRef.current = { pointerId: event.pointerId, lastX: event.clientX };
  };

  const handlePointerMove = (event: React.PointerEvent<HTMLButtonElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    const dx = event.clientX - drag.lastX;
    drag.lastX = event.clientX;
    if (dx === 0) return;

    const trackWidth = trackRef.current?.clientWidth ?? 240;
    const usable = Math.max(80, trackWidth - 62);
    setPos((previous) => clamp(previous + (dx / usable) * 100, 0, 100));
    addRoll(Math.abs(dx));
  };

  const finishDrag = (event: React.PointerEvent<HTMLButtonElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    dragRef.current = null;
    try {
      event.currentTarget.releasePointerCapture(event.pointerId);
    } catch {
      /* Ignore if capture was already released. */
    }
    if (rollRef.current >= ROLL_TARGET) {
      stackSnowman();
    }
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>) => {
    if (phase !== "idle" || stackingRef.current) return;
    if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
      event.preventDefault();
      const direction = event.key === "ArrowLeft" ? -1 : 1;
      setPos((previous) => clamp(previous + direction * 12, 0, 100));
      addRoll(KEY_ROLL_STEP);
    } else if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      if (rollRef.current >= ROLL_TARGET) {
        stackSnowman();
      }
    }
  };

  const progress = rollPx / ROLL_TARGET;
  const ready = progress >= 1;
  const ballSize = Math.round(30 + progress * 28);
  const hint = ready
    ? reducedMotion
      ? "Press Enter to stack!"
      : "Release to stack!"
    : progress > 0
      ? "Keep rolling!"
      : "Drag me!";

  return (
    <div className="lg-game">
      {phase === "flying" ? (
        <>
          <div className="lg-santa-track" aria-hidden="true">
            <span className="lg-santa-bob">
              <SantaSleigh />
            </span>
          </div>
          <div className="lg-chip lg-chip-accent lg-santa-pill">
            Santa is on his way…
          </div>
        </>
      ) : null}

      {phase === "arrived" ? (
        <div className="lg-santa-banner">
          <p className="text-[13px] font-bold leading-tight sm:text-sm">
            Ho Ho Ho! Santa&apos;s here!
          </p>
          <p className="mt-1 text-[11px] leading-snug opacity-80">
            You built all 4 snowmen. Nice rolling!
          </p>
          <button type="button" className="lg-santa-button mt-2.5" onClick={resetGame}>
            Play again
          </button>
        </div>
      ) : null}

      <div className="lg-snowmen" aria-hidden="true">
        {Array.from({ length: MAX_SNOWMEN }, (_, index) => (
          <div key={index} className="lg-snowman-slot">
            {index < count ? <SnowmanFigure /> : null}
          </div>
        ))}
      </div>

      {phase === "idle" && (count > 0 || rollPx > 0) ? (
        <button
          type="button"
          className="lg-game-reset"
          onClick={resetGame}
          aria-label="Reset snowmen and snowball"
        >
          <RotateCcw className="h-3 w-3" aria-hidden="true" />
          Start over
        </button>
      ) : null}

      {phase === "idle" ? (
        <div className="lg-snowball-track" ref={trackRef}>
          <button
            type="button"
            className={`lg-snowball${ready ? " is-ready" : ""}`}
            style={sceneVars({
              "--pos": `${(8 + pos * 0.82).toFixed(1)}%`,
              "--size": `${ballSize}px`,
            })}
            role="slider"
            aria-label="Roll the snowball left and right"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(progress * 100)}
            aria-valuetext={
              ready
                ? "Snowball is ready. Release or press Enter to stack a snowman."
                : `Snowball ${Math.round(progress * 100)} percent rolled. Drag left and right, or use the arrow keys.`
            }
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={finishDrag}
            onPointerCancel={finishDrag}
            onKeyDown={handleKeyDown}
          >
            <span className="lg-snowball-hint" aria-hidden="true">
              {hint}
            </span>
          </button>
        </div>
      ) : null}

      <p className="lg-sr-only" role="status" aria-live="polite" aria-atomic="true">
        {announcement}
      </p>
    </div>
  );
}
