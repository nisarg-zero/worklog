"use client";

import { useId } from "react";
import { X } from "lucide-react";
import {
  FESTIVALS,
  FESTIVAL_LIST,
  isFestivalId,
  type FestivalId,
} from "@/lib/login/festivals";
import {
  TIME_OF_DAY_OPTIONS,
  WEATHER_PRESETS,
  type TimeOfDay,
  type WeatherCondition,
} from "@/lib/login/weather";

interface TestPanelProps {
  open: boolean;
  onClose: () => void;
  weather: WeatherCondition;
  manualWeather: WeatherCondition | null;
  onWeatherChange: (weather: WeatherCondition | null) => void;
  manualFestival: FestivalId | "none" | null;
  onFestivalChange: (festival: FestivalId | "none" | null) => void;
  autoFestival: FestivalId | null;
  manualTime: TimeOfDay | null;
  onTimeChange: (time: TimeOfDay | null) => void;
  sourceLabel: string;
  hasOverrides: boolean;
  onReset: () => void;
}

export function TestPanel({
  open,
  onClose,
  weather,
  manualWeather,
  onWeatherChange,
  manualFestival,
  onFestivalChange,
  autoFestival,
  manualTime,
  onTimeChange,
  sourceLabel,
  hasOverrides,
  onReset,
}: TestPanelProps) {
  const festivalSelectId = useId();

  if (!open) return null;

  const festivalValue = manualFestival === null ? "auto" : manualFestival;
  const autoOptionLabel = autoFestival
    ? `Auto — ${FESTIVALS[autoFestival].label} today`
    : "Auto — none today";

  return (
    <div className="lg-panel-wrap">
      <aside
        id="lg-test-panel"
        className="lg-panel lg-panel-card"
        role="dialog"
        aria-label="Test festivals and weather"
      >
        <div className="lg-panel-head">
          <h2 className="lg-panel-title">Test Festivals &amp; Weather</h2>
          <button
            type="button"
            className="lg-panel-close"
            onClick={onClose}
            aria-label="Close test panel"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>

        <div className="lg-panel-section">
          <div className="lg-panel-label mb-1.5" id="lg-weather-label">
            Weather
          </div>
          <div
            className="grid grid-cols-2 gap-1.5"
            role="group"
            aria-labelledby="lg-weather-label"
          >
            <button
              type="button"
              className="lg-panel-option"
              aria-pressed={manualWeather === null}
              onClick={() => onWeatherChange(null)}
            >
              Auto
            </button>
            {WEATHER_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                className="lg-panel-option"
                aria-pressed={manualWeather === preset.id && weather === preset.id}
                onClick={() => onWeatherChange(preset.id)}
              >
                {preset.label}
              </button>
            ))}
          </div>
        </div>

        <div className="lg-panel-section">
          <label className="lg-panel-label mb-1.5 block" htmlFor={festivalSelectId}>
            Festival
          </label>
          <select
            id={festivalSelectId}
            className="lg-panel-select"
            value={festivalValue}
            onChange={(event) => {
              const value = event.target.value;
              if (value === "auto") onFestivalChange(null);
              else if (value === "none") onFestivalChange("none");
              else if (isFestivalId(value)) onFestivalChange(value);
            }}
          >
            <option value="auto">{autoOptionLabel}</option>
            <option value="none">None</option>
            {FESTIVAL_LIST.map((festival) => (
              <option key={festival.id} value={festival.id}>
                {festival.label}
                {festival.auto ? "" : " (preview)"}
              </option>
            ))}
          </select>
          <p className="lg-panel-hint">
            Fixed-date festivals switch on automatically. Preview-only ones
            (Holi, Easter, Diwali, Lunar New Year) can be tested here.
          </p>
        </div>

        <div className="lg-panel-section">
          <div className="lg-panel-label mb-1.5" id="lg-time-label">
            Time of day
          </div>
          <div
            className="grid grid-cols-3 gap-1.5"
            role="group"
            aria-labelledby="lg-time-label"
          >
            <button
              type="button"
              className="lg-panel-option"
              aria-pressed={manualTime === null}
              onClick={() => onTimeChange(null)}
            >
              Auto
            </button>
            {TIME_OF_DAY_OPTIONS.map((option) => (
              <button
                key={option.id}
                type="button"
                className="lg-panel-option"
                aria-pressed={manualTime === option.id}
                onClick={() => onTimeChange(option.id)}
              >
                {option.label}
              </button>
            ))}
          </div>
        </div>

        <div className="lg-panel-foot">
          <span className="lg-panel-source">
            <span className="lg-panel-dot" aria-hidden="true" />
            {sourceLabel}
          </span>
          <button
            type="button"
            className="lg-panel-button"
            onClick={onReset}
            disabled={!hasOverrides}
            style={!hasOverrides ? { opacity: 0.5, cursor: "default" } : undefined}
          >
            Reset
          </button>
        </div>
        <p className="lg-panel-credit">
          Scene weather by Open-Meteo · seasonal décor follows your local date.
        </p>
      </aside>
    </div>
  );
}
