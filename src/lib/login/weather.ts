/**
 * Weather + time helpers for the Worklog login scene.
 *
 * Live weather comes from Open-Meteo:
 * https://open-meteo.com/en/terms — the free endpoint is for non-commercial
 * use only (<10k calls/day). For commercial use, subscribe to an Open-Meteo
 * plan and set OPEN_METEO_API_KEY; requests then go to the customer endpoint.
 */

export type WeatherCondition =
  | "clear"
  | "cloudy"
  | "fog"
  | "rain"
  | "snow"
  | "storm";

export type Season = "winter" | "spring" | "summer" | "autumn";

export type TimeOfDay = "morning" | "day" | "evening" | "night";

export type Hemisphere = "north" | "south";

export interface WeatherPreset {
  id: WeatherCondition;
  label: string;
  sampleTemperature: number;
}

export const WEATHER_PRESETS: WeatherPreset[] = [
  { id: "clear", label: "Clear", sampleTemperature: 22 },
  { id: "cloudy", label: "Cloudy", sampleTemperature: 18 },
  { id: "fog", label: "Foggy", sampleTemperature: 11 },
  { id: "rain", label: "Rainy", sampleTemperature: 15 },
  { id: "snow", label: "Snowy", sampleTemperature: -2 },
  { id: "storm", label: "Stormy", sampleTemperature: 16 },
];

export const WEATHER_CONDITIONS: WeatherCondition[] = WEATHER_PRESETS.map(
  (preset) => preset.id
);

export function isWeatherCondition(value: string): value is WeatherCondition {
  return (WEATHER_CONDITIONS as string[]).includes(value);
}

export function weatherLabel(condition: WeatherCondition): string {
  switch (condition) {
    case "clear":
      return "Clear";
    case "cloudy":
      return "Cloudy";
    case "fog":
      return "Foggy";
    case "rain":
      return "Rainy";
    case "snow":
      return "Snowy";
    case "storm":
      return "Stormy";
  }
}

/** WMO weather interpretation codes used by Open-Meteo. */
export function weatherConditionFromCode(code: number): WeatherCondition {
  if (!Number.isFinite(code)) return "clear";
  if (code === 0 || code === 1) return "clear";
  if (code === 2 || code === 3) return "cloudy";
  if (code === 45 || code === 48) return "fog";
  if (code >= 95 && code <= 99) return "storm";
  if (
    (code >= 71 && code <= 77) ||
    code === 85 ||
    code === 86
  ) {
    return "snow";
  }
  if (
    (code >= 51 && code <= 67) ||
    (code >= 80 && code <= 82)
  ) {
    return "rain";
  }
  return "clear";
}

export function sampleTemperatureFor(condition: WeatherCondition): number {
  const preset = WEATHER_PRESETS.find((item) => item.id === condition);
  return preset ? preset.sampleTemperature : 18;
}

export function timeOfDayForHour(hour: number): TimeOfDay {
  if (hour >= 5 && hour < 12) return "morning";
  if (hour >= 12 && hour < 17) return "day";
  if (hour >= 17 && hour < 21) return "evening";
  return "night";
}

export const TIME_OF_DAY_OPTIONS: {
  id: TimeOfDay;
  label: string;
}[] = [
  { id: "morning", label: "Morning" },
  { id: "day", label: "Day" },
  { id: "evening", label: "Evening" },
  { id: "night", label: "Night" },
];

export function isTimeOfDay(value: string): value is TimeOfDay {
  return TIME_OF_DAY_OPTIONS.some((option) => option.id === value);
}

export function greetingForTime(timeOfDay: TimeOfDay): string {
  switch (timeOfDay) {
    case "morning":
      return "Good morning";
    case "day":
      return "Good afternoon";
    case "evening":
      return "Good evening";
    case "night":
      return "Good night";
  }
}

export function seasonLabel(season: Season): string {
  switch (season) {
    case "winter":
      return "Winter";
    case "spring":
      return "Spring";
    case "summer":
      return "Summer";
    case "autumn":
      return "Autumn";
  }
}

/**
 * Meteorological seasons: Mar–May spring, Jun–Aug summer, Sep–Nov autumn,
 * Dec–Feb winter. Southern hemisphere flips them.
 */
export function seasonForDate(
  date: Date,
  hemisphere: Hemisphere = "north"
): Season {
  const month = date.getMonth();
  const northern: Season =
    month >= 2 && month <= 4
      ? "spring"
      : month >= 5 && month <= 7
        ? "summer"
        : month >= 8 && month <= 10
          ? "autumn"
          : "winter";

  if (hemisphere === "north") return northern;
  switch (northern) {
    case "winter":
      return "summer";
    case "spring":
      return "autumn";
    case "summer":
      return "winter";
    case "autumn":
      return "spring";
  }
}

export interface LiveWeatherData {
  condition: WeatherCondition;
  temperature: number | null;
  label: string;
}

export interface CachedWeather extends LiveWeatherData {
  latitude: number;
  longitude: number;
  fetchedAt: number;
}

const WEATHER_CACHE_KEY = "worklog-login-weather-v1";
const WEATHER_CACHE_TTL_MS = 15 * 60 * 1000;

function parseCachedWeather(
  raw: string | null,
  now: number
): CachedWeather | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Partial<CachedWeather> | null;
    if (!parsed || typeof parsed !== "object") return null;
    if (
      typeof parsed.fetchedAt !== "number" ||
      now - parsed.fetchedAt > WEATHER_CACHE_TTL_MS ||
      parsed.fetchedAt > now + 60_000
    ) {
      return null;
    }
    if (
      typeof parsed.condition !== "string" ||
      !isWeatherCondition(parsed.condition) ||
      typeof parsed.latitude !== "number" ||
      typeof parsed.longitude !== "number"
    ) {
      return null;
    }
    return {
      condition: parsed.condition,
      temperature:
        typeof parsed.temperature === "number" &&
        Number.isFinite(parsed.temperature)
          ? parsed.temperature
          : null,
      label: weatherLabel(parsed.condition),
      latitude: parsed.latitude,
      longitude: parsed.longitude,
      fetchedAt: parsed.fetchedAt,
    };
  } catch {
    return null;
  }
}

export function readWeatherCache(): CachedWeather | null {
  try {
    return parseCachedWeather(
      window.sessionStorage.getItem(WEATHER_CACHE_KEY),
      Date.now()
    );
  } catch {
    return null;
  }
}

export function writeWeatherCache(data: CachedWeather): void {
  try {
    window.sessionStorage.setItem(WEATHER_CACHE_KEY, JSON.stringify(data));
  } catch {
    /* Storage can be unavailable in private mode; ignore. */
  }
}

/** Fetch current temperature + condition from Open-Meteo. */
export async function fetchLiveWeather(
  latitude: number,
  longitude: number,
  apiKey?: string | null,
  signal?: AbortSignal
): Promise<LiveWeatherData> {
  const key = apiKey?.trim();
  const endpoint = key
    ? "https://customer-api.open-meteo.com/v1/forecast"
    : "https://api.open-meteo.com/v1/forecast";

  const url = new URL(endpoint);
  url.searchParams.set("latitude", latitude.toFixed(4));
  url.searchParams.set("longitude", longitude.toFixed(4));
  url.searchParams.set("current", "temperature_2m,weather_code");
  url.searchParams.set("timezone", "auto");
  if (key) url.searchParams.set("apikey", key);

  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 8000);
  const forwardAbort = () => controller.abort();
  if (signal) {
    if (signal.aborted) controller.abort();
    else signal.addEventListener("abort", forwardAbort, { once: true });
  }

  try {
    const response = await fetch(url.toString(), {
      signal: controller.signal,
      cache: "no-store",
    });
    if (!response.ok) {
      throw new Error(`Open-Meteo responded with ${response.status}`);
    }
    const data = (await response.json()) as {
      current?: { temperature_2m?: unknown; weather_code?: unknown };
    };
    const code = Number(data?.current?.weather_code);
    const temperatureRaw = Number(data?.current?.temperature_2m);
    const condition = weatherConditionFromCode(code);
    const temperature = Number.isFinite(temperatureRaw)
      ? Math.round(temperatureRaw)
      : null;
    return { condition, temperature, label: weatherLabel(condition) };
  } finally {
    window.clearTimeout(timer);
    if (signal) signal.removeEventListener("abort", forwardAbort);
  }
}

/** Weather-aware line shown beside the greeting. */
export function weatherSubtitle(
  condition: WeatherCondition,
  timeOfDay: TimeOfDay
): string {
  switch (condition) {
    case "clear":
      switch (timeOfDay) {
        case "morning":
          return "Clear skies and a fresh start.";
        case "day":
          return "Clear skies — a bright day to focus.";
        case "evening":
          return "Golden hour under clear skies.";
        case "night":
          return "A clear, starry night.";
      }
    // eslint-disable-next-line no-fallthrough
    case "cloudy":
      return "Soft clouds overhead.";
    case "fog":
      return "Foggy and quiet outside.";
    case "rain":
      return "Rainy outside — stay dry.";
    case "snow":
      return "Snow is falling — bundle up.";
    case "storm":
      return "Thunder rolling through — stay cozy.";
  }
}

export function weatherBubbleMessage(
  condition: WeatherCondition,
  timeOfDay: TimeOfDay
): string {
  switch (condition) {
    case "snow":
      return "Brr, it's snowing! Roll a snowball on the snow to build snowmen.";
    case "rain":
      return "Rainy out there — I've got you covered. Ready to sign in?";
    case "storm":
      return "Thunderstorms! Let's stay cozy and get things done.";
    case "fog":
      return "Foggy out there — stay close, I know the way in.";
    case "cloudy":
      return "A cloudy sky — lovely weather to focus.";
    case "clear":
      switch (timeOfDay) {
        case "morning":
          return "Morning sunshine! Ready to make today count?";
        case "day":
          return "Clear skies! Sign in and let's get productive.";
        case "evening":
          return "Lovely evening — let's wrap up the day.";
        case "night":
          return "Starry night — time for a quiet wrap-up?";
      }
  }
}
