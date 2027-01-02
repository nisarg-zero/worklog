"use client";

import { useMemo } from "react";
import type { FestivalTheme } from "@/lib/login/festivals";
import type {
  Season,
  TimeOfDay,
  WeatherCondition,
} from "@/lib/login/weather";
import { sceneVars } from "./sceneVars";

interface ParticlesProps {
  weather: WeatherCondition;
  season: Season;
  timeOfDay: TimeOfDay;
  festival: FestivalTheme | null;
}

function seeded(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

function pool<T>(seed: number, count: number, make: (rand: () => number, index: number) => T): T[] {
  const rand = seeded(seed);
  return Array.from({ length: count }, (_, index) => make(rand, index));
}

const round = (value: number, digits = 2) => +value.toFixed(digits);

const SNOW_POOL = pool(11, 48, (rand) => {
  const size = round(2.6 + rand() * 6.4, 1);
  const dur = round(9 + rand() * 9, 1);
  return {
    left: round(rand() * 100),
    size,
    drift: round(-55 + rand() * 110, 0),
    dur,
    delay: round(-rand() * dur, 1),
    opacity: round(0.5 + rand() * 0.45),
    soft: size > 7.4,
  };
});

const RAIN_POOL = pool(23, 48, (rand) => {
  const dur = round(0.55 + rand() * 0.5, 2);
  return {
    left: round(rand() * 104),
    len: round(13 + rand() * 14, 1),
    drift: round(-86 + rand() * 30, 0),
    dur,
    delay: round(-rand() * dur, 2),
    opacity: round(0.32 + rand() * 0.34),
  };
});

const SPLASH_POOL = pool(29, 9, (rand) => ({
  left: round(4 + rand() * 90),
  dur: round(1.5 + rand() * 0.8, 2),
  delay: round(rand() * 2, 2),
}));

const SPRING_PETAL_POOL = pool(31, 18, (rand) => {
  const colors = ["#f9a8d4", "#fbcfe8", "#fde68a", "#ffffff", "#fda4af", "#ddd6fe"];
  const dur = round(11 + rand() * 7, 1);
  return {
    left: round(rand() * 100),
    size: round(8 + rand() * 6, 1),
    color: colors[Math.floor(rand() * colors.length)],
    drift: round(-35 + rand() * 80, 0),
    spin: round(280 + rand() * 340, 0),
    dur,
    delay: round(-rand() * dur, 1),
    opacity: round(0.65 + rand() * 0.3),
  };
});

const AUTUMN_LEAF_POOL = pool(37, 18, (rand) => {
  const colors = ["#f59e0b", "#ea580c", "#dc2626", "#d97706", "#b45309", "#fbbf24"];
  const dur = round(11 + rand() * 7, 1);
  return {
    left: round(rand() * 100),
    size: round(10 + rand() * 7, 1),
    color: colors[Math.floor(rand() * colors.length)],
    drift: round(-45 + rand() * 95, 0),
    spin: round(260 + rand() * 300, 0),
    dur,
    delay: round(-rand() * dur, 1),
    opacity: round(0.7 + rand() * 0.25),
  };
});

const FIREFLY_POOL = pool(41, 16, (rand) => {
  const dur = round(7 + rand() * 6, 1);
  return {
    left: round(6 + rand() * 88),
    top: round(34 + rand() * 52),
    size: round(3 + rand() * 3.2, 1),
    dx1: round(-26 + rand() * 52, 0),
    dy1: round(-26 + rand() * 40, 0),
    dx2: round(-34 + rand() * 68, 0),
    dy2: round(-34 + rand() * 44, 0),
    dx3: round(-26 + rand() * 52, 0),
    dy3: round(-24 + rand() * 36, 0),
    dur,
    delay: round(-rand() * dur, 1),
  };
});

const CONFETTI_COLORS = ["#fbbf24", "#f472b6", "#38bdf8", "#34d399", "#a78bfa", "#fb7185", "#fef3c7"];
const CONFETTI_POOL = pool(43, 38, (rand) => {
  const dur = round(8 + rand() * 6, 1);
  return {
    left: round(rand() * 100),
    w: round(5 + rand() * 4, 1),
    h: round(8 + rand() * 6, 1),
    color: CONFETTI_COLORS[Math.floor(rand() * CONFETTI_COLORS.length)],
    drift: round(-45 + rand() * 100, 0),
    spin: round(360 + rand() * 620, 0),
    dur,
    delay: round(-rand() * dur, 1),
    opacity: round(0.75 + rand() * 0.22),
  };
});

const MARIGOLD_COLORS = ["#fb923c", "#f97316", "#fbbf24", "#f59e0b", "#fcd34d"];
const MARIGOLD_POOL = pool(47, 26, (rand) => {
  const dur = round(10 + rand() * 6, 1);
  return {
    left: round(rand() * 100),
    size: round(8 + rand() * 6, 1),
    color: MARIGOLD_COLORS[Math.floor(rand() * MARIGOLD_COLORS.length)],
    drift: round(-35 + rand() * 80, 0),
    spin: round(260 + rand() * 300, 0),
    dur,
    delay: round(-rand() * dur, 1),
    opacity: round(0.75 + rand() * 0.22),
  };
});

const HEART_COLORS = ["#fb7185", "#f472b6", "#fda4af", "#f43f5e", "#fecdd3"];
const HEART_POOL = pool(53, 18, (rand) => {
  const dur = round(11 + rand() * 7, 1);
  return {
    left: round(rand() * 100),
    size: round(10 + rand() * 9, 1),
    color: HEART_COLORS[Math.floor(rand() * HEART_COLORS.length)],
    drift: round(-55 + rand() * 110, 0),
    dur,
    delay: round(-rand() * dur, 1),
    opacity: round(0.65 + rand() * 0.3),
  };
});

const GULAL_COLORS = ["#f472b6", "#facc15", "#22d3ee", "#a78bfa", "#fb923c", "#4ade80", "#f87171", "#e879f9"];
const GULAL_POOL = pool(59, 7, (rand) => {
  const dur = round(13 + rand() * 8, 1);
  return {
    left: round(2 + rand() * 84),
    top: round(20 + rand() * 52),
    size: round(72 + rand() * 58, 0),
    color: GULAL_COLORS[Math.floor(rand() * GULAL_COLORS.length)],
    dur,
    delay: round(-rand() * dur, 1),
  };
});

const PASTEL_PETAL_COLORS = ["#fbcfe8", "#fde68a", "#bfdbfe", "#bbf7d0", "#ddd6fe", "#fecaca"];
const PASTEL_PETAL_POOL = pool(61, 20, (rand) => {
  const dur = round(11 + rand() * 7, 1);
  return {
    left: round(rand() * 100),
    size: round(8 + rand() * 6, 1),
    color: PASTEL_PETAL_COLORS[Math.floor(rand() * PASTEL_PETAL_COLORS.length)],
    drift: round(-35 + rand() * 80, 0),
    spin: round(280 + rand() * 320, 0),
    dur,
    delay: round(-rand() * dur, 1),
    opacity: round(0.7 + rand() * 0.25),
  };
});

const BUBBLE_POOL = pool(67, 10, (rand) => {
  const dur = round(10 + rand() * 7, 1);
  return {
    left: round(rand() * 100),
    size: round(10 + rand() * 14, 1),
    drift: round(-35 + rand() * 70, 0),
    dur,
    delay: round(-rand() * dur, 1),
  };
});

const SPOOKY_LEAF_COLORS = ["#c2410c", "#9a3412", "#7c2d12", "#b45309", "#6b21a8", "#4c1d95"];
const SPOOKY_LEAF_POOL = pool(71, 16, (rand) => {
  const dur = round(11 + rand() * 6, 1);
  return {
    left: round(rand() * 100),
    size: round(10 + rand() * 6, 1),
    color: SPOOKY_LEAF_COLORS[Math.floor(rand() * SPOOKY_LEAF_COLORS.length)],
    drift: round(-45 + rand() * 90, 0),
    spin: round(260 + rand() * 320, 0),
    dur,
    delay: round(-rand() * dur, 1),
    opacity: round(0.65 + rand() * 0.3),
  };
});

const BAT_POOL = pool(73, 5, (rand) => {
  const dur = round(19 + rand() * 10, 1);
  return {
    top: round(12 + rand() * 34),
    size: round(18 + rand() * 14, 0),
    dur,
    delay: round(-rand() * dur, 1),
  };
});

const GOLD_COLORS = ["#fde68a", "#fbbf24", "#fef3c7", "#f59e0b"];
const GOLD_SPARKLE_POOL = pool(79, 30, (rand) => {
  const dur = round(7 + rand() * 6, 1);
  return {
    left: round(rand() * 100),
    size: round(5 + rand() * 7, 1),
    color: GOLD_COLORS[Math.floor(rand() * GOLD_COLORS.length)],
    glow: "rgba(251, 191, 36, 0.85)",
    drift: round(-26 + rand() * 52, 0),
    dur,
    delay: round(-rand() * dur, 1),
  };
});

const RED_GOLD_COLORS = ["#fde68a", "#fbbf24", "#fecaca", "#fca5a5", "#fff7ed", "#f59e0b"];
const RED_GOLD_SPARKLE_POOL = pool(83, 30, (rand) => {
  const dur = round(7 + rand() * 6, 1);
  return {
    left: round(rand() * 100),
    size: round(5 + rand() * 7, 1),
    color: RED_GOLD_COLORS[Math.floor(rand() * RED_GOLD_COLORS.length)],
    glow: "rgba(248, 113, 113, 0.75)",
    drift: round(-26 + rand() * 52, 0),
    dur,
    delay: round(-rand() * dur, 1),
  };
});

function HeartIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M12 21s-7.2-4.4-9.9-8.2C.3 9.9 1.6 5.7 5.3 4.7 7.6 4.1 9.9 5 12 7.1c2.1-2.1 4.4-3 6.7-2.4 3.7 1 5 5.2 3.2 8.1C19.2 16.6 12 21 12 21Z" />
    </svg>
  );
}

export function Particles({ weather, season, timeOfDay, festival }: ParticlesProps) {
  const isWet = weather === "rain" || weather === "storm";
  const snowCount =
    weather === "snow"
      ? 42
      : !isWet && season === "winter"
        ? 12
        : 0;
  const festiveSnowCount =
    festival?.particle === "festive-flurries" && weather !== "snow" ? 22 : 0;
  const totalSnow = Math.min(SNOW_POOL.length, snowCount + festiveSnowCount);

  const rainCount = weather === "storm" ? 46 : weather === "rain" ? 34 : 0;

  const ambient = !festival && !isWet;
  const showSpring = ambient && season === "spring" && weather !== "snow";
  const showAutumn = ambient && season === "autumn" && weather !== "snow";
  const showFireflies = ambient && season === "summer";

  const content = useMemo(() => {
    const items: React.ReactNode[] = [];
    const key = (prefix: string, index: number) => `${prefix}-${index}`;

    if (totalSnow > 0) {
      SNOW_POOL.slice(0, totalSnow).forEach((flake, index) => {
        items.push(
          <span
            key={key("snow", index)}
            className={`lg-particle lg-snow${flake.soft ? " is-soft" : ""}`}
            style={sceneVars({
              "--left": `${flake.left}%`,
              "--size": `${flake.size}px`,
              "--drift": `${flake.drift}px`,
              "--dur": `${flake.dur}s`,
              "--delay": `${flake.delay}s`,
              "--opacity": flake.opacity,
            })}
          />
        );
      });
    }

    if (rainCount > 0) {
      RAIN_POOL.slice(0, rainCount).forEach((drop, index) => {
        items.push(
          <span
            key={key("rain", index)}
            className="lg-particle lg-rain"
            style={sceneVars({
              "--left": `${drop.left}%`,
              "--len": `${drop.len}px`,
              "--drift": `${drop.drift}px`,
              "--dur": `${drop.dur}s`,
              "--delay": `${drop.delay}s`,
              "--opacity": drop.opacity,
            })}
          />
        );
      });
      SPLASH_POOL.slice(0, weather === "storm" ? 9 : 6).forEach((splash, index) => {
        items.push(
          <span
            key={key("splash", index)}
            className="lg-splash"
            style={sceneVars({
              "--left": `${splash.left}%`,
              "--dur": `${splash.dur}s`,
              "--delay": `${splash.delay}s`,
            })}
          />
        );
      });
    }

    if (showSpring) {
      SPRING_PETAL_POOL.slice(0, 14).forEach((petal, index) => {
        items.push(
          <span
            key={key("spring", index)}
            className="lg-particle lg-petal"
            style={sceneVars({
              "--left": `${petal.left}%`,
              "--size": `${petal.size}px`,
              "--color": petal.color,
              "--drift": `${petal.drift}px`,
              "--spin": `${petal.spin}deg`,
              "--dur": `${petal.dur}s`,
              "--delay": `${petal.delay}s`,
              "--opacity": petal.opacity,
            })}
          />
        );
      });
    }

    if (showAutumn) {
      AUTUMN_LEAF_POOL.slice(0, 14).forEach((leaf, index) => {
        items.push(
          <span
            key={key("autumn", index)}
            className="lg-particle lg-leaf"
            style={sceneVars({
              "--left": `${leaf.left}%`,
              "--size": `${leaf.size}px`,
              "--color": leaf.color,
              "--drift": `${leaf.drift}px`,
              "--spin": `${leaf.spin}deg`,
              "--dur": `${leaf.dur}s`,
              "--delay": `${leaf.delay}s`,
              "--opacity": leaf.opacity,
            })}
          />
        );
      });
    }

    if (showFireflies) {
      FIREFLY_POOL.slice(0, timeOfDay === "night" || timeOfDay === "evening" ? 14 : 8).forEach(
        (fly, index) => {
          items.push(
            <span
              key={key("fly", index)}
              className="lg-firefly"
              style={sceneVars({
                top: `${fly.top}%`,
                left: `${fly.left}%`,
                "--size": `${fly.size}px`,
                "--dx1": `${fly.dx1}px`,
                "--dy1": `${fly.dy1}px`,
                "--dx2": `${fly.dx2}px`,
                "--dy2": `${fly.dy2}px`,
                "--dx3": `${fly.dx3}px`,
                "--dy3": `${fly.dy3}px`,
                "--dur": `${fly.dur}s`,
                "--delay": `${fly.delay}s`,
              })}
            />
          );
        }
      );
    }

    switch (festival?.particle) {
      case "confetti":
        CONFETTI_POOL.forEach((piece, index) => {
          items.push(
            <span
              key={key("confetti", index)}
              className="lg-particle lg-confetti"
              style={sceneVars({
                "--left": `${piece.left}%`,
                "--w": `${piece.w}px`,
                "--h": `${piece.h}px`,
                "--color": piece.color,
                "--drift": `${piece.drift}px`,
                "--spin": `${piece.spin}deg`,
                "--dur": `${piece.dur}s`,
                "--delay": `${piece.delay}s`,
                "--opacity": piece.opacity,
              })}
            />
          );
        });
        break;
      case "marigold":
        MARIGOLD_POOL.forEach((petal, index) => {
          items.push(
            <span
              key={key("marigold", index)}
              className="lg-particle lg-petal"
              style={sceneVars({
                "--left": `${petal.left}%`,
                "--size": `${petal.size}px`,
                "--color": petal.color,
                "--drift": `${petal.drift}px`,
                "--spin": `${petal.spin}deg`,
                "--dur": `${petal.dur}s`,
                "--delay": `${petal.delay}s`,
                "--opacity": petal.opacity,
              })}
            />
          );
        });
        break;
      case "hearts":
        HEART_POOL.forEach((heart, index) => {
          items.push(
            <span
              key={key("heart", index)}
              className="lg-particle lg-heart-particle"
              style={sceneVars({
                "--left": `${heart.left}%`,
                "--size": `${heart.size}px`,
                "--color": heart.color,
                "--drift": `${heart.drift}px`,
                "--dur": `${heart.dur}s`,
                "--delay": `${heart.delay}s`,
                "--opacity": heart.opacity,
              })}
            >
              <HeartIcon />
            </span>
          );
        });
        break;
      case "gulal":
        GULAL_POOL.forEach((cloud, index) => {
          items.push(
            <span
              key={key("gulal", index)}
              className="lg-gulal"
              style={sceneVars({
                "--left": `${cloud.left}%`,
                "--top": `${cloud.top}%`,
                "--size": `${cloud.size}px`,
                "--color": cloud.color,
                "--dur": `${cloud.dur}s`,
                "--delay": `${cloud.delay}s`,
              })}
            />
          );
        });
        break;
      case "pastel-petals":
        PASTEL_PETAL_POOL.forEach((petal, index) => {
          items.push(
            <span
              key={key("pastel", index)}
              className="lg-particle lg-petal"
              style={sceneVars({
                "--left": `${petal.left}%`,
                "--size": `${petal.size}px`,
                "--color": petal.color,
                "--drift": `${petal.drift}px`,
                "--spin": `${petal.spin}deg`,
                "--dur": `${petal.dur}s`,
                "--delay": `${petal.delay}s`,
                "--opacity": petal.opacity,
              })}
            />
          );
        });
        BUBBLE_POOL.forEach((bubble, index) => {
          items.push(
            <span
              key={key("bubble", index)}
              className="lg-particle lg-bubble-particle"
              style={sceneVars({
                "--left": `${bubble.left}%`,
                "--size": `${bubble.size}px`,
                "--drift": `${bubble.drift}px`,
                "--dur": `${bubble.dur}s`,
                "--delay": `${bubble.delay}s`,
              })}
            />
          );
        });
        break;
      case "spooky-leaves":
        SPOOKY_LEAF_POOL.forEach((leaf, index) => {
          items.push(
            <span
              key={key("spooky", index)}
              className="lg-particle lg-leaf"
              style={sceneVars({
                "--left": `${leaf.left}%`,
                "--size": `${leaf.size}px`,
                "--color": leaf.color,
                "--drift": `${leaf.drift}px`,
                "--spin": `${leaf.spin}deg`,
                "--dur": `${leaf.dur}s`,
                "--delay": `${leaf.delay}s`,
                "--opacity": leaf.opacity,
              })}
            />
          );
        });
        BAT_POOL.forEach((bat, index) => {
          items.push(
            <span
              key={key("bat", index)}
              className="lg-bat"
              style={sceneVars({
                "--top": `${bat.top}%`,
                "--size": `${bat.size}px`,
                "--dur": `${bat.dur}s`,
                "--delay": `${bat.delay}s`,
              })}
            >
              <svg viewBox="0 0 48 24" aria-hidden="true">
                <path d="M24 7c2-4 6-6 10-5-2 2-2 4-1 6 3-3 8-4 13-2-4 1-6 3-7 6 3-1 6 0 8 2-5 0-9 2-13 6-2-3-6-5-10-6-4 1-8 3-10 6-4-4-8-6-13-6 2-2 5-3 8-2-1-3-3-5-7-6 5-2 10-1 13 2 1-2 1-4-1-6 4-1 8 1 10 5Z" />
              </svg>
            </span>
          );
        });
        break;
      case "gold-sparkles":
        GOLD_SPARKLE_POOL.forEach((sparkle, index) => {
          items.push(
            <span
              key={key("gold", index)}
              className="lg-particle lg-sparkle"
              style={sceneVars({
                "--left": `${sparkle.left}%`,
                "--size": `${sparkle.size}px`,
                "--color": sparkle.color,
                "--glow": sparkle.glow,
                "--drift": `${sparkle.drift}px`,
                "--dur": `${sparkle.dur}s`,
                "--delay": `${sparkle.delay}s`,
              })}
            />
          );
        });
        break;
      case "red-gold-sparkles":
        RED_GOLD_SPARKLE_POOL.forEach((sparkle, index) => {
          items.push(
            <span
              key={key("redgold", index)}
              className="lg-particle lg-sparkle"
              style={sceneVars({
                "--left": `${sparkle.left}%`,
                "--size": `${sparkle.size}px`,
                "--color": sparkle.color,
                "--glow": sparkle.glow,
                "--drift": `${sparkle.drift}px`,
                "--dur": `${sparkle.dur}s`,
                "--delay": `${sparkle.delay}s`,
              })}
            />
          );
        });
        break;
      case "festive-flurries":
      default:
        break;
    }

    return items;
  }, [
    totalSnow,
    rainCount,
    showSpring,
    showAutumn,
    showFireflies,
    festival,
    season,
    timeOfDay,
    weather,
  ]);

  return (
    <div className="lg-particles" aria-hidden="true">
      {content}
    </div>
  );
}
