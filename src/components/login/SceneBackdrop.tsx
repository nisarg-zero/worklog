"use client";

import type { CSSProperties } from "react";
import type { SceneLook } from "@/lib/login/scene-theme";
import { celestialOpacity } from "@/lib/login/scene-theme";
import type { TimeOfDay, WeatherCondition } from "@/lib/login/weather";

interface SceneBackdropProps {
  look: SceneLook;
  timeOfDay: TimeOfDay;
  weather: WeatherCondition;
  mounted: boolean;
}

function seeded(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

const starRandom = seeded(1337);
const STARS = Array.from({ length: 30 }, (_, index) => ({
  id: index,
  left: +(starRandom() * 100).toFixed(2),
  top: +(starRandom() * 62).toFixed(2),
  size: +(1.5 + starRandom() * 2.4).toFixed(1),
  delay: +(-starRandom() * 4).toFixed(2),
  dur: +(2.4 + starRandom() * 2.8).toFixed(2),
}));

interface CloudConfig {
  top: string;
  width: number;
  dur: number;
  delay: number;
  opacity: number;
  flip?: boolean;
}

const CLOUD_SLOTS: CloudConfig[] = [
  { top: "9%", width: 168, dur: 86, delay: -30, opacity: 0.9 },
  { top: "21%", width: 120, dur: 70, delay: -58, opacity: 0.75, flip: true },
  { top: "32%", width: 190, dur: 98, delay: -12, opacity: 0.8 },
  { top: "15%", width: 132, dur: 76, delay: -66, opacity: 0.7, flip: true },
  { top: "40%", width: 150, dur: 92, delay: -44, opacity: 0.65 },
];

function cloudCount(weather: WeatherCondition): number {
  switch (weather) {
    case "clear":
      return 1;
    case "fog":
      return 2;
    case "snow":
      return 3;
    case "cloudy":
      return 4;
    case "rain":
      return 4;
    case "storm":
      return 5;
  }
}

function cloudColor(look: SceneLook, weather: WeatherCondition): string {
  if (weather === "storm") return "rgba(71, 85, 105, 0.72)";
  if (weather === "rain") return "rgba(100, 116, 139, 0.6)";
  if (look.ink === "light") return "rgba(226, 232, 240, 0.42)";
  return "rgba(255, 255, 255, 0.88)";
}

const CELESTIAL_POSITION: Record<TimeOfDay, { top: string; right: string }> = {
  morning: { top: "22%", right: "13%" },
  day: { top: "16%", right: "11%" },
  evening: { top: "31%", right: "10%" },
  night: { top: "15%", right: "12%" },
};

function CelestialCube({
  kind,
  timeOfDay,
}: {
  kind: "sun" | "moon";
  timeOfDay: TimeOfDay;
}) {
  const palette =
    kind === "moon"
      ? {
          top: "#fffbeb",
          left: "#fef3c7",
          right: "#fde68a",
          stroke: "#fef3c7",
          glow: "rgba(254, 243, 199, 0.5)",
        }
      : timeOfDay === "evening"
        ? {
            top: "#ffedd5",
            left: "#fdba74",
            right: "#fb923c",
            stroke: "#fdba74",
            glow: "rgba(249, 115, 22, 0.55)",
          }
        : timeOfDay === "morning"
          ? {
              top: "#fefce8",
              left: "#fde68a",
              right: "#fbbf24",
              stroke: "#fde68a",
              glow: "rgba(250, 204, 21, 0.5)",
            }
          : {
              top: "#fefce8",
              left: "#fef08a",
              right: "#facc15",
              stroke: "#fef08a",
              glow: "rgba(250, 204, 21, 0.55)",
            };

  return (
    <svg className="lg-celestial-svg" viewBox="0 0 140 140" aria-hidden="true">
      <circle
        cx="70"
        cy="72"
        r="48"
        fill={palette.glow}
        style={{ filter: "blur(14px)" }}
      />
      {kind === "sun" ? (
        <g className="lg-sun-rays" stroke={palette.left} strokeWidth="4" strokeLinecap="round" opacity="0.85">
          {Array.from({ length: 8 }, (_, index) => {
            const angle = (index * Math.PI) / 4;
            const x1 = 70 + Math.cos(angle) * 54;
            const y1 = 72 + Math.sin(angle) * 54;
            const x2 = 70 + Math.cos(angle) * 66;
            const y2 = 72 + Math.sin(angle) * 66;
            return <line key={index} x1={x1} y1={y1} x2={x2} y2={y2} />;
          })}
        </g>
      ) : null}
      <g strokeLinejoin="round" strokeWidth="7" stroke={palette.stroke}>
        <polygon points="70,26 112,48 70,70 28,48" fill={palette.top} />
        <polygon points="28,48 70,70 70,118 28,96" fill={palette.left} />
        <polygon points="112,48 70,70 70,118 112,96" fill={palette.right} />
      </g>
      {kind === "moon" ? (
        <g fill="rgba(180, 140, 60, 0.28)">
          <circle cx="46" cy="72" r="5" />
          <circle cx="88" cy="84" r="7" />
          <circle cx="94" cy="64" r="3.5" />
          <circle cx="58" cy="95" r="3.5" />
        </g>
      ) : (
        <g fill="rgba(255, 255, 255, 0.5)">
          <ellipse cx="48" cy="66" rx="6" ry="3.5" />
          <ellipse cx="88" cy="76" rx="4.5" ry="2.8" />
        </g>
      )}
    </svg>
  );
}

function Tree({
  x,
  y,
  scale,
  tree,
}: {
  x: number;
  y: number;
  scale: number;
  tree: string;
}) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`} fill={tree}>
      <rect x="-2.5" y="0" width="5" height="16" rx="2" />
      <polygon points="0,-52 -17,-18 17,-18" />
      <polygon points="0,-38 -21,0 21,0" />
      <polygon points="0,-22 -24,12 24,12" />
    </g>
  );
}

export function SceneBackdrop({ look, weather, timeOfDay, mounted }: SceneBackdropProps) {
  const clouds = mounted ? CLOUD_SLOTS.slice(0, cloudCount(weather)) : CLOUD_SLOTS.slice(0, 2);
  const color = cloudColor(look, weather);
  const isDark = look.ink === "light";
  const celestialTopPosition = CELESTIAL_POSITION[timeOfDay];

  return (
    <>
      <div className="lg-sky" style={{ background: look.sky }} aria-hidden="true" />
      {look.overlay ? (
        <div
          className="lg-sky-overlay"
          style={{ background: look.overlay, opacity: look.overlayOpacity }}
          aria-hidden="true"
        />
      ) : null}

      <div className="lg-stars" style={{ opacity: look.stars }} aria-hidden="true">
        {look.stars > 0.03
          ? STARS.map((star) => (
              <span
                key={star.id}
                className="lg-star"
                style={
                  {
                    left: `${star.left}%`,
                    top: `${star.top}%`,
                    width: star.size,
                    height: star.size,
                    "--delay": `${star.delay}s`,
                    "--dur": `${star.dur}s`,
                  } as CSSProperties
                }
              />
            ))
          : null}
      </div>

      <div
        className="lg-celestial"
        aria-hidden="true"
        style={{
          ...celestialTopPosition,
          opacity: celestialOpacity(weather),
        }}
      >
        <CelestialCube kind={look.celestial} timeOfDay={timeOfDay} />
      </div>

      <div
        className="lg-cloud-layer"
        aria-hidden="true"
        style={{ "--cloud-color": color } as CSSProperties}
      >
        {clouds.map((cloud, index) => (
          <div
            key={index}
            className="lg-cloud"
            style={
              {
                "--top": cloud.top,
                "--w": `${cloud.width}px`,
                "--dur": `${cloud.dur}s`,
                "--delay": `${cloud.delay}s`,
                "--opacity": cloud.opacity,
              } as CSSProperties
            }
          >
            <svg
              viewBox="0 0 200 72"
              aria-hidden="true"
              style={cloud.flip ? { transform: "scaleX(-1)" } : undefined}
            >
              <g>
                <ellipse cx="52" cy="48" rx="36" ry="20" />
                <ellipse cx="98" cy="35" rx="42" ry="26" />
                <ellipse cx="146" cy="46" rx="36" ry="22" />
                <rect x="28" y="44" width="146" height="24" rx="12" />
              </g>
            </svg>
          </div>
        ))}
      </div>

      {weather === "storm" ? (
        <div className="lg-lightning" aria-hidden="true" />
      ) : null}

      {weather === "fog" ? (
        <div className="lg-fog-layer" aria-hidden="true">
          <div className="lg-fog-band" style={{ "--top": "26%", "--dur": "17s", "--delay": "0s" } as CSSProperties} />
          <div className="lg-fog-band" style={{ "--top": "48%", "--dur": "22s", "--delay": "-6s", opacity: 0.8 } as CSSProperties} />
          <div className="lg-fog-band" style={{ "--top": "64%", "--dur": "19s", "--delay": "-11s", opacity: 0.65 } as CSSProperties} />
        </div>
      ) : null}

      <div className="lg-landscape" aria-hidden="true">
        <svg viewBox="0 0 800 420" preserveAspectRatio="xMidYMax slice">
          <path
            d="M0 214 C 108 150, 188 162, 268 194 C 356 228, 432 148, 540 168 C 640 186, 712 148, 800 190 L 800 420 L 0 420 Z"
            fill="var(--hill-far)"
          />
          <path
            d="M0 222 C 108 158, 188 170, 268 202 C 356 236, 432 156, 540 176 C 640 194, 712 156, 800 198 L 800 236 C 712 198, 640 212, 540 200 C 432 186, 356 252, 268 224 C 188 198, 108 194, 0 244 Z"
            fill="rgba(255,255,255,0.16)"
          />
          <path
            d="M0 278 C 118 226, 212 234, 320 266 C 422 296, 502 226, 620 242 C 700 252, 760 264, 800 256 L 800 420 L 0 420 Z"
            fill="var(--hill-mid)"
          />
          <Tree x={112} y={246} scale={0.95} tree="var(--tree)" />
          <Tree x={156} y={260} scale={0.68} tree="var(--tree)" />
          <Tree x={664} y={238} scale={1.05} tree="var(--tree)" />
          <Tree x={716} y={256} scale={0.76} tree="var(--tree)" />
          <Tree x={598} y={256} scale={0.58} tree="var(--tree)" />
          <g transform="translate(462 262) scale(0.82)">
            <rect x="37" y="-52" width="7" height="18" rx="2" fill="#4b3a3a" />
            <rect x="0" y="-32" width="48" height="32" rx="3" fill="#6b4a3a" />
            <polygon points="-6,-32 24,-54 54,-32" fill="#3f2a2a" />
            <rect x="18" y="-24" width="13" height="13" rx="2" fill="#fde68a" opacity={isDark ? 0.95 : 0.72} />
            <path d="M24.5 -24 V -11 M18 -17.5 H31" stroke="#6b4a3a" strokeWidth="1.4" />
            <rect x="4" y="-20" width="9" height="20" rx="2" fill="#3f2a2a" />
          </g>
          <path
            d="M0 336 C 148 296, 278 304, 400 326 C 522 348, 650 302, 800 314 L 800 420 L 0 420 Z"
            fill="var(--hill-near)"
          />
          <path
            d="M0 336 C 148 296, 278 304, 400 326 C 522 348, 650 302, 800 314 L 800 332 C 650 322, 522 366, 400 346 C 278 326, 148 318, 0 356 Z"
            fill="rgba(255,255,255,0.12)"
          />
        </svg>
      </div>
    </>
  );
}
