"use client";

import type { CSSProperties } from "react";
import {
  Cloud,
  CloudFog,
  CloudLightning,
  CloudRain,
  Flower2,
  Leaf,
  SlidersHorizontal,
  Snowflake,
  Sparkles,
  Sun,
} from "lucide-react";
import type { CharacterId } from "@/lib/login/characters";
import type { FestivalId, FestivalTheme } from "@/lib/login/festivals";
import type { SceneLook } from "@/lib/login/scene-theme";
import {
  seasonLabel,
  type Season,
  type TimeOfDay,
  type WeatherCondition,
} from "@/lib/login/weather";
import { FestivalDecor } from "./FestivalDecor";
import { Mascot } from "./Mascot";
import { Particles } from "./Particles";
import { SceneBackdrop } from "./SceneBackdrop";
import { sceneVars } from "./sceneVars";
import { SnowmanGame } from "./SnowmanGame";
import { TestPanel } from "./TestPanel";

interface LoginSceneProps {
  mounted: boolean;
  timeOfDay: TimeOfDay;
  weather: WeatherCondition;
  weatherText: string;
  season: Season;
  festival: FestivalTheme | null;
  look: SceneLook;
  greeting: string;
  subtitle: string;
  bubbleMessage: string;
  character: CharacterId;
  onCharacterChange: (id: CharacterId) => void;
  signingIn: boolean;
  celebrating: boolean;
  testOpen: boolean;
  onToggleTest: () => void;
  onCloseTest: () => void;
  manualWeather: WeatherCondition | null;
  onWeatherChange: (weather: WeatherCondition | null) => void;
  manualFestival: FestivalId | "none" | null;
  onFestivalChange: (festival: FestivalId | "none" | null) => void;
  autoFestival: FestivalId | null;
  manualTime: TimeOfDay | null;
  onTimeChange: (time: TimeOfDay | null) => void;
  sourceLabel: string;
  hasOverrides: boolean;
  onResetOverrides: () => void;
  onStacked: (count: number) => void;
  onSantaCalled: () => void;
  onResetGame: () => void;
}

const LIGHT_INK_VARS = {
  "--ink": "#0f172a",
  "--ink-soft": "rgba(15, 23, 42, 0.68)",
  "--text-shadow": "0 1px 14px rgba(255, 255, 255, 0.5)",
  "--glass-bg": "rgba(255, 255, 255, 0.76)",
  "--glass-bg-hover": "rgba(255, 255, 255, 0.92)",
  "--glass-border": "rgba(255, 255, 255, 0.6)",
  "--bubble-bg": "rgba(255, 255, 255, 0.92)",
  "--bubble-border": "rgba(255, 255, 255, 0.7)",
  "--panel-bg": "rgba(255, 255, 255, 0.92)",
  "--panel-border": "rgba(15, 23, 42, 0.08)",
  "--panel-option": "rgba(15, 23, 42, 0.06)",
  "--panel-option-hover": "rgba(15, 23, 42, 0.11)",
  "--panel-selected-bg": "#0f172a",
  "--panel-selected-ink": "#ffffff",
};

const DARK_INK_VARS = {
  "--ink": "#f8fafc",
  "--ink-soft": "rgba(248, 250, 252, 0.76)",
  "--text-shadow": "0 1px 16px rgba(2, 6, 23, 0.45)",
  "--glass-bg": "rgba(15, 23, 42, 0.42)",
  "--glass-bg-hover": "rgba(15, 23, 42, 0.58)",
  "--glass-border": "rgba(255, 255, 255, 0.26)",
  "--bubble-bg": "rgba(15, 23, 42, 0.7)",
  "--bubble-border": "rgba(255, 255, 255, 0.22)",
  "--panel-bg": "rgba(15, 23, 42, 0.86)",
  "--panel-border": "rgba(255, 255, 255, 0.16)",
  "--panel-option": "rgba(255, 255, 255, 0.09)",
  "--panel-option-hover": "rgba(255, 255, 255, 0.16)",
  "--panel-selected-bg": "#f8fafc",
  "--panel-selected-ink": "#0f172a",
};

function WeatherIcon({ weather }: { weather: WeatherCondition }) {
  const className = "h-3.5 w-3.5";
  switch (weather) {
    case "clear":
      return <Sun className={className} aria-hidden="true" />;
    case "cloudy":
      return <Cloud className={className} aria-hidden="true" />;
    case "fog":
      return <CloudFog className={className} aria-hidden="true" />;
    case "rain":
      return <CloudRain className={className} aria-hidden="true" />;
    case "snow":
      return <Snowflake className={className} aria-hidden="true" />;
    case "storm":
      return <CloudLightning className={className} aria-hidden="true" />;
  }
}

function SeasonIcon({ season }: { season: Season }) {
  const className = "h-3.5 w-3.5";
  switch (season) {
    case "winter":
      return <Snowflake className={className} aria-hidden="true" />;
    case "spring":
      return <Flower2 className={className} aria-hidden="true" />;
    case "summer":
      return <Sun className={className} aria-hidden="true" />;
    case "autumn":
      return <Leaf className={className} aria-hidden="true" />;
  }
}

export function LoginScene({
  mounted,
  timeOfDay,
  weather,
  weatherText,
  season,
  festival,
  look,
  greeting,
  subtitle,
  bubbleMessage,
  character,
  onCharacterChange,
  signingIn,
  celebrating,
  testOpen,
  onToggleTest,
  onCloseTest,
  manualWeather,
  onWeatherChange,
  manualFestival,
  onFestivalChange,
  autoFestival,
  manualTime,
  onTimeChange,
  sourceLabel,
  hasOverrides,
  onResetOverrides,
  onStacked,
  onSantaCalled,
  onResetGame,
}: LoginSceneProps) {
  const style = sceneVars({
    ...(look.ink === "light" ? DARK_INK_VARS : LIGHT_INK_VARS),
    "--accent": look.palette.accent,
    "--accent-ink": look.palette.accentInk,
    "--hill-far": look.palette.hillFar,
    "--hill-mid": look.palette.hillMid,
    "--hill-near": look.palette.hillNear,
    "--tree": look.palette.tree,
    "--ground-top": look.palette.groundTop,
    "--ground-bottom": look.palette.groundBottom,
  }) as CSSProperties;

  return (
    <div
      className="lg-scene"
      data-ink={look.ink}
      data-weather={weather}
      data-festival={festival?.id ?? "none"}
      data-time={timeOfDay}
      data-season={season}
      style={style}
    >
      <SceneBackdrop
        look={look}
        timeOfDay={timeOfDay}
        weather={weather}
        mounted={mounted}
      />

      <div className="lg-ground" aria-hidden="true">
        <svg
          className="lg-ground-wave"
          viewBox="0 0 1200 30"
          preserveAspectRatio="none"
        >
          <path
            d="M0 30 C 140 4 280 2 430 14 C 580 26 750 0 940 8 C 1050 12 1130 22 1200 14 L1200 30 Z"
            fill="var(--ground-top, #ffffff)"
          />
        </svg>
      </div>

      <FestivalDecor festival={festival} look={look} weather={weather} />

      <Particles
        weather={weather}
        season={season}
        timeOfDay={timeOfDay}
        festival={festival}
      />

      <Mascot
        character={character}
        onCharacterChange={onCharacterChange}
        signingIn={signingIn}
        celebrating={celebrating}
        accessory={festival?.accessory ?? null}
        weather={weather}
        season={season}
        message={bubbleMessage}
      />

      <SnowmanGame
        onStacked={onStacked}
        onSantaCalled={onSantaCalled}
        onReset={onResetGame}
      />

      <div className="lg-hud">
        <div className="lg-hud-main">
          <div className="lg-hud-chips">
            {festival ? (
              <span className="lg-chip lg-chip-accent">
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                {festival.chipLabel}
              </span>
            ) : null}
            <span className="lg-chip">
              <WeatherIcon weather={weather} />
              {weatherText}
            </span>
            <span className="lg-chip">
              <SeasonIcon season={season} />
              {seasonLabel(season)}
            </span>
          </div>
          <p className="lg-greeting">{greeting}</p>
          <p className="lg-subtitle">{subtitle}</p>
        </div>

        <button
          type="button"
          className="lg-button-glass lg-test-toggle"
          onClick={onToggleTest}
          aria-expanded={testOpen}
          aria-controls="lg-test-panel"
        >
          <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
          Test Festivals &amp; Weather
        </button>
      </div>

      <TestPanel
        open={testOpen}
        onClose={onCloseTest}
        weather={weather}
        manualWeather={manualWeather}
        onWeatherChange={onWeatherChange}
        manualFestival={manualFestival}
        onFestivalChange={onFestivalChange}
        autoFestival={autoFestival}
        manualTime={manualTime}
        onTimeChange={onTimeChange}
        sourceLabel={sourceLabel}
        hasOverrides={hasOverrides}
        onReset={onResetOverrides}
      />
    </div>
  );
}
