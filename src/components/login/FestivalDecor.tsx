"use client";

import type { FestivalTheme } from "@/lib/login/festivals";
import type { SceneLook } from "@/lib/login/scene-theme";
import type { WeatherCondition } from "@/lib/login/weather";
import { sceneVars } from "./sceneVars";

interface FestivalDecorProps {
  festival: FestivalTheme | null;
  look: SceneLook;
  weather: WeatherCondition;
}

const HEART_PATH =
  "M12 21s-7.2-4.4-9.9-8.2C.3 9.9 1.6 5.7 5.3 4.7 7.6 4.1 9.9 5 12 7.1c2.1-2.1 4.4-3 6.7-2.4 3.7 1 5 5.2 3.2 8.1C19.2 16.6 12 21 12 21Z";

const STAR_POINTS =
  "0,-7 2,-2.2 7,-2.2 3.2,0.8 4.6,5.8 0,2.8 -4.6,5.8 -3.2,0.8 -7,-2.2 -2,-2.2";

type GarlandVariant = "bulbs" | "hearts" | "marigold" | "stars" | "eggs";

const GARLAND_COLORS: Record<GarlandVariant, string[]> = {
  bulbs: ["#ef4444", "#fbbf24", "#22c55e", "#38bdf8", "#f472b6", "#f97316"],
  hearts: ["#fb7185", "#f472b6", "#f43f5e", "#fda4af"],
  marigold: ["#fb923c", "#f97316", "#fbbf24", "#f59e0b"],
  stars: ["#fde68a", "#fbbf24", "#fef3c7", "#f59e0b"],
  eggs: ["#fbcfe8", "#fde68a", "#bfdbfe", "#bbf7d0", "#ddd6fe"],
};

function swagBulbPositions(): { x: number; y: number }[] {
  const ts = [0.06, 0.2, 0.34, 0.48, 0.62, 0.76, 0.9];
  const points: { x: number; y: number }[] = [];
  for (const half of [0, 1]) {
    for (const t of ts) {
      const x = 4 + half * 296 + 296 * t;
      const y = (1 - t) * (1 - t) * 8 + 2 * (1 - t) * t * 68 + t * t * 8;
      points.push({ x, y });
    }
  }
  return points;
}

const GARLAND_POINTS = swagBulbPositions();

function Garland({
  variant,
  look,
}: {
  variant: GarlandVariant;
  look: SceneLook;
}) {
  const colors = GARLAND_COLORS[variant];
  const wire = look.ink === "light" ? "rgba(255,255,255,0.55)" : "rgba(15,23,42,0.35)";

  return (
    <svg
      className="lg-decor-item lg-garland"
      viewBox="0 0 600 74"
      aria-hidden="true"
      style={{ overflow: "visible" }}
    >
      <path
        d="M 4 8 Q 152 68 300 8 Q 448 68 596 8"
        fill="none"
        stroke={wire}
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      {GARLAND_POINTS.map((point, index) => {
        const color = colors[index % colors.length];
        const delay = `${-((index % 7) * 0.28).toFixed(2)}s`;
        const transform = `translate(${point.x} ${point.y})`;
        return (
          <g
            key={index}
            className="lg-bulb"
            style={sceneVars({ "--delay": delay })}
            transform={transform}
          >
            <line x1="0" y1="0" x2="0" y2="6" stroke={wire} strokeWidth="1.4" />
            {variant === "bulbs" ? (
              <>
                <circle cx="0" cy="16" r="11" fill={color} opacity="0.22" />
                <rect x="-3.5" y="5" width="7" height="4" rx="1.5" fill="#94a3b8" />
                <ellipse cx="0" cy="16" rx="6.5" ry="8" fill={color} />
                <ellipse cx="-2" cy="13" rx="1.8" ry="2.6" fill="rgba(255,255,255,0.55)" />
              </>
            ) : null}
            {variant === "hearts" ? (
              <path
                d={HEART_PATH}
                fill={color}
                transform="translate(-8.4 6) scale(0.7)"
              />
            ) : null}
            {variant === "marigold" ? (
              <>
                <circle cx="0" cy="14" r="9" fill={color} />
                <circle cx="0" cy="14" r="5.4" fill="#fde68a" opacity="0.8" />
                <circle cx="0" cy="14" r="2.2" fill="#ea580c" />
              </>
            ) : null}
            {variant === "stars" ? (
              <polygon
                points={STAR_POINTS}
                fill={color}
                transform="translate(0 14) scale(1.05)"
              />
            ) : null}
            {variant === "eggs" ? (
              <>
                <ellipse cx="0" cy="14" rx="7" ry="9.2" fill={color} />
                <path
                  d="M -6 12 L -2 15 L 2 11 L 6 14"
                  fill="none"
                  stroke="rgba(255,255,255,0.85)"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                />
              </>
            ) : null}
          </g>
        );
      })}
    </svg>
  );
}

function Fireworks() {
  const bursts = [
    { left: "58%", top: "17%", size: 112, color: "#fbbf24", delay: "-0.6s" },
    { left: "78%", top: "29%", size: 94, color: "#f472b6", delay: "-2.4s" },
    { left: "44%", top: "12%", size: 84, color: "#38bdf8", delay: "-3.9s" },
  ];
  return (
    <>
      {bursts.map((burst, burstIndex) => (
        <div
          key={burstIndex}
          className="lg-firework"
          style={sceneVars({
            "--left": burst.left,
            "--top": burst.top,
            "--size": `${burst.size}px`,
            "--color": burst.color,
            "--delay": burst.delay,
          })}
          aria-hidden="true"
        >
          <svg viewBox="-50 -50 100 100">
            {Array.from({ length: 12 }, (_, ray) => {
              const angle = (ray * Math.PI * 2) / 12;
              const inner = 12;
              const outer = ray % 2 === 0 ? 44 : 34;
              return (
                <g key={ray}>
                  <line
                    x1={Math.cos(angle) * inner}
                    y1={Math.sin(angle) * inner}
                    x2={Math.cos(angle) * outer}
                    y2={Math.sin(angle) * outer}
                    stroke="currentColor"
                    strokeWidth="2.4"
                    strokeLinecap="round"
                  />
                  <circle
                    cx={Math.cos(angle) * (outer + 3)}
                    cy={Math.sin(angle) * (outer + 3)}
                    r="2.2"
                    fill="currentColor"
                  />
                </g>
              );
            })}
          </svg>
        </div>
      ))}
    </>
  );
}

function Kites() {
  const kites = [
    { left: "46%", top: "37%", size: 34, color: "#f97316", dur: "5.6s", delay: "-1s" },
    { left: "63%", top: "47%", size: 28, color: "#e11d48", dur: "6.4s", delay: "-3s" },
    { left: "78%", top: "35%", size: 38, color: "#0ea5e9", dur: "7s", delay: "-2s" },
    { left: "88%", top: "55%", size: 24, color: "#a855f7", dur: "5.2s", delay: "-4s" },
  ];
  return (
    <>
      {kites.map((kite, index) => (
        <div
          key={index}
          className="lg-kite"
          style={sceneVars({
            "--left": kite.left,
            "--top": kite.top,
            "--size": `${kite.size}px`,
            "--color": kite.color,
            "--dur": kite.dur,
            "--delay": kite.delay,
          })}
          aria-hidden="true"
        >
          <svg viewBox="0 0 44 86">
            <path
              d="M21 36 C 17 50, 28 58, 22 70 C 19 76, 26 80, 24 86"
              fill="none"
              stroke="rgba(255,255,255,0.85)"
              strokeWidth="1.4"
              strokeLinecap="round"
            />
            <polygon points="21,0 40,18 21,44 2,18" fill="currentColor" />
            <polygon points="21,0 40,18 21,44" fill="rgba(255,255,255,0.22)" />
            <path
              d="M21 0 V 44 M2 18 H 40"
              stroke="rgba(255,255,255,0.7)"
              strokeWidth="1.2"
            />
            <circle cx="20" cy="58" r="3" fill="#fde68a" />
            <circle cx="24" cy="72" r="2.6" fill="#fb7185" />
          </svg>
        </div>
      ))}
    </>
  );
}

function Lanterns() {
  const lanterns = [
    { left: "13%", size: 34, dur: "5.2s", delay: "-1s" },
    { left: "32%", size: 42, dur: "6s", delay: "-3s" },
    { left: "55%", size: 32, dur: "5.6s", delay: "-2s" },
    { left: "74%", size: 40, dur: "6.4s", delay: "-4s" },
    { left: "90%", size: 30, dur: "5s", delay: "-0.5s" },
  ];
  return (
    <>
      {lanterns.map((lantern, index) => (
        <div
          key={index}
          className="lg-lantern"
          style={sceneVars({
            "--left": lantern.left,
            "--size": `${lantern.size}px`,
            "--dur": lantern.dur,
            "--delay": lantern.delay,
          })}
          aria-hidden="true"
        >
          <svg viewBox="0 0 40 96">
            <line x1="20" y1="0" x2="20" y2="20" stroke="#fbbf24" strokeWidth="1.6" />
            <rect x="12" y="19" width="16" height="5" rx="2" fill="#fbbf24" />
            <ellipse cx="20" cy="44" rx="16" ry="20" fill="#dc2626" />
            <ellipse cx="20" cy="44" rx="8" ry="20" fill="#ef4444" opacity="0.75" />
            <path
              d="M6 38 Q 20 30 34 38 M6 50 Q 20 58 34 50"
              fill="none"
              stroke="#fca5a5"
              strokeWidth="1.2"
              opacity="0.7"
            />
            <rect x="12" y="62" width="16" height="5" rx="2" fill="#fbbf24" />
            <line x1="16" y1="67" x2="15" y2="86" stroke="#fbbf24" strokeWidth="1.6" strokeLinecap="round" />
            <line x1="20" y1="67" x2="20" y2="90" stroke="#fbbf24" strokeWidth="1.6" strokeLinecap="round" />
            <line x1="24" y1="67" x2="25" y2="86" stroke="#fbbf24" strokeWidth="1.6" strokeLinecap="round" />
          </svg>
        </div>
      ))}
    </>
  );
}

function DiyaRow() {
  const delays = ["0s", "-0.6s", "-1.1s", "-0.3s", "-0.9s", "-1.4s", "-0.5s"];
  return (
    <div className="lg-diya-row" aria-hidden="true">
      {delays.map((delay, index) => (
        <span
          key={index}
          className="lg-diya"
          style={sceneVars({ "--delay": delay })}
        >
          <svg viewBox="0 0 44 36">
            <circle cx="22" cy="14" r="14" fill="rgba(251,191,36,0.3)" />
            <path d="M22 4 C 27 10, 27 16, 22 20 C 17 16, 17 10, 22 4 Z" fill="#fbbf24" />
            <path d="M22 9 C 24.5 12, 24.5 15, 22 18 C 19.5 15, 19.5 12, 22 9 Z" fill="#fef3c7" />
            <path d="M5 21 Q 22 28 39 21 L 34 31 Q 22 35 10 31 Z" fill="#c2410c" />
            <path d="M8 22 Q 22 27 36 22" fill="none" stroke="#fed7aa" strokeWidth="1.6" />
          </svg>
        </span>
      ))}
    </div>
  );
}

function Pumpkins() {
  const pumpkins = [
    { left: "58%", delay: "0s" },
    { left: "70%", delay: "-1.6s" },
    { left: "82%", delay: "-3s" },
  ];
  return (
    <>
      {pumpkins.map((pumpkin, index) => (
        <div
          key={index}
          className="lg-pumpkin"
          style={sceneVars({ "--left": pumpkin.left, "--delay": pumpkin.delay })}
          aria-hidden="true"
        >
          <svg viewBox="0 0 52 46">
            <path d="M26 10 C 25 5, 27 2, 31 2" fill="none" stroke="#4ade80" strokeWidth="3" strokeLinecap="round" />
            <ellipse cx="16" cy="29" rx="13" ry="15" fill="#ea580c" />
            <ellipse cx="36" cy="29" rx="13" ry="15" fill="#ea580c" />
            <ellipse cx="26" cy="29" rx="14" ry="16" fill="#f97316" />
            <ellipse cx="26" cy="29" rx="7" ry="16" fill="#fb923c" opacity="0.55" />
            <polygon points="15,24 22,27 15,29" fill="#fde68a" />
            <polygon points="37,24 30,27 37,29" fill="#fde68a" />
            <path d="M17 34 Q 26 42 35 34 Q 30 37 26 34 Q 22 37 17 34 Z" fill="#fde68a" />
          </svg>
        </div>
      ))}
    </>
  );
}

function Flowers() {
  const flowers = [
    { left: "14%", color: "#f472b6", size: 15 },
    { left: "26%", color: "#fbbf24", size: 12 },
    { left: "40%", color: "#a78bfa", size: 14 },
    { left: "56%", color: "#fb7185", size: 13 },
    { left: "72%", color: "#fde68a", size: 15 },
    { left: "86%", color: "#f9a8d4", size: 12 },
  ];
  return (
    <>
      {flowers.map((flower, index) => (
        <span
          key={index}
          className="lg-flower"
          style={sceneVars({
            "--left": flower.left,
            "--color": flower.color,
            "--size": `${flower.size}px`,
          })}
          aria-hidden="true"
        />
      ))}
    </>
  );
}

function Ornaments() {
  const ornaments = [
    { left: "45%", size: 22, color: "#fbbf24", dur: "5.4s", delay: "-1s" },
    { left: "86%", size: 26, color: "#ef4444", dur: "6.2s", delay: "-2.6s" },
    { left: "94%", size: 18, color: "#38bdf8", dur: "5.8s", delay: "-3.4s" },
  ];
  return (
    <>
      {ornaments.map((ornament, index) => (
        <div
          key={index}
          className="lg-hanging-ornament"
          style={sceneVars({
            "--left": ornament.left,
            "--size": `${ornament.size}px`,
            "--dur": ornament.dur,
            "--delay": ornament.delay,
          })}
          aria-hidden="true"
        >
          <svg viewBox="0 0 30 78">
            <line x1="15" y1="0" x2="15" y2="28" stroke="rgba(255,255,255,0.65)" strokeWidth="1.4" />
            <rect x="11" y="27" width="8" height="5" rx="2" fill="#e2e8f0" />
            <circle cx="15" cy="48" r="14" fill={ornament.color} />
            <circle cx="10" cy="43" r="4" fill="rgba(255,255,255,0.45)" />
            <path d="M8 48 Q 15 54 22 48" fill="none" stroke="rgba(255,255,255,0.55)" strokeWidth="1.8" />
          </svg>
        </div>
      ))}
    </>
  );
}

export function FestivalDecor({ festival, look }: FestivalDecorProps) {
  if (!festival) return null;

  switch (festival.id) {
    case "new-year":
      return (
        <div className="lg-decor" aria-hidden="true">
          <Garland variant="stars" look={look} />
          <Fireworks />
        </div>
      );
    case "sankranti":
      return (
        <div className="lg-decor" aria-hidden="true">
          <Garland variant="marigold" look={look} />
          <Kites />
        </div>
      );
    case "valentines":
      return (
        <div className="lg-decor" aria-hidden="true">
          <Garland variant="hearts" look={look} />
        </div>
      );
    case "holi":
      return (
        <div className="lg-decor" aria-hidden="true">
          <Flowers />
        </div>
      );
    case "easter":
      return (
        <div className="lg-decor" aria-hidden="true">
          <Garland variant="eggs" look={look} />
          <Flowers />
        </div>
      );
    case "halloween":
      return (
        <div className="lg-decor" aria-hidden="true">
          <Pumpkins />
        </div>
      );
    case "diwali":
      return (
        <div className="lg-decor" aria-hidden="true">
          <Garland variant="marigold" look={look} />
          <DiyaRow />
        </div>
      );
    case "christmas":
      return (
        <div className="lg-decor" aria-hidden="true">
          <Garland variant="bulbs" look={look} />
          <Ornaments />
        </div>
      );
    case "lunar-new-year":
      return (
        <div className="lg-decor" aria-hidden="true">
          <Lanterns />
        </div>
      );
  }
}
