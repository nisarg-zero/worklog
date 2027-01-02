import type { FestivalTheme } from "./festivals";
import type { Season, TimeOfDay, WeatherCondition } from "./weather";

export interface ScenePalette {
  hillFar: string;
  hillMid: string;
  hillNear: string;
  tree: string;
  groundTop: string;
  groundBottom: string;
  accent: string;
  accentInk: string;
}

export interface SceneLook {
  sky: string;
  overlay: string | null;
  overlayOpacity: number;
  /** "dark" = dark text for light scenes, "light" = light text for dark scenes. */
  ink: "dark" | "light";
  stars: number;
  celestial: "sun" | "moon";
  palette: ScenePalette;
}

const BASE_SKIES: Record<TimeOfDay, string> = {
  morning:
    "linear-gradient(180deg, #6fb9ea 0%, #a8dbf5 34%, #ffe4c4 74%, #ffd0a3 100%)",
  day: "linear-gradient(180deg, #2f8fe0 0%, #62b4f0 42%, #b7e3fb 78%, #e3f5ff 100%)",
  evening:
    "linear-gradient(180deg, #262f6b 0%, #6a4291 30%, #c95d86 62%, #f59a5b 88%, #ffc078 100%)",
  night:
    "linear-gradient(180deg, #040918 0%, #0b1736 38%, #172b5c 72%, #243e71 100%)",
};

const BASE_DAY_HILLS: Record<
  Season,
  Omit<ScenePalette, "accent" | "accentInk">
> = {
  winter: {
    hillFar: "#a9cfe6",
    hillMid: "#7ab3d1",
    hillNear: "#4f8fb3",
    tree: "#245a73",
    groundTop: "#ffffff",
    groundBottom: "#dbe9f7",
  },
  spring: {
    hillFar: "#a7dcc8",
    hillMid: "#74c3a6",
    hillNear: "#48a184",
    tree: "#1f6b56",
    groundTop: "#fffdf8",
    groundBottom: "#e3f2ea",
  },
  summer: {
    hillFar: "#9fd6c9",
    hillMid: "#66bda9",
    hillNear: "#3b9b86",
    tree: "#1a6b5b",
    groundTop: "#fffef6",
    groundBottom: "#e8f3df",
  },
  autumn: {
    hillFar: "#e7c49b",
    hillMid: "#d39b66",
    hillNear: "#b3743f",
    tree: "#7a3f1d",
    groundTop: "#fffaf3",
    groundBottom: "#f3e2cf",
  },
};

const EVENING_HILLS = {
  hillFar: "#8a6bb8",
  hillMid: "#644796",
  hillNear: "#442e70",
  tree: "#2c1f52",
  groundTop: "#f6ecff",
  groundBottom: "#d4c2f0",
};

const NIGHT_HILLS = {
  hillFar: "#243a71",
  hillMid: "#182a56",
  hillNear: "#0f1c3d",
  tree: "#0a1330",
  groundTop: "#e8f0ff",
  groundBottom: "#bccbea",
};

const WEATHER_OVERLAYS: Record<WeatherCondition, string | null> = {
  clear: null,
  cloudy:
    "linear-gradient(180deg, rgba(71,85,105,.55) 0%, rgba(100,116,139,.45) 45%, rgba(148,163,184,.28) 100%)",
  fog: "linear-gradient(180deg, rgba(203,213,225,.7) 0%, rgba(226,232,240,.6) 55%, rgba(241,245,249,.5) 100%)",
  rain: "linear-gradient(180deg, rgba(15,23,42,.55) 0%, rgba(30,41,59,.45) 50%, rgba(51,65,85,.3) 100%)",
  snow: "linear-gradient(180deg, rgba(148,179,214,.48) 0%, rgba(203,219,238,.4) 55%, rgba(226,236,248,.32) 100%)",
  storm:
    "linear-gradient(180deg, rgba(2,6,23,.72) 0%, rgba(15,23,42,.62) 55%, rgba(30,41,59,.5) 100%)",
};

const BASE_ACCENT = "#10b981";

export function resolveSceneLook({
  festival,
  timeOfDay,
  season,
  weather,
}: {
  festival: FestivalTheme | null;
  timeOfDay: TimeOfDay;
  season: Season;
  weather: WeatherCondition;
}): SceneLook {
  const isEveningOrNight = timeOfDay === "evening" || timeOfDay === "night";
  const isDaytime = timeOfDay === "morning" || timeOfDay === "day";
  const darkWeather = weather === "storm" || weather === "rain";
  const overlay = WEATHER_OVERLAYS[weather];

  if (festival) {
    const night = isEveningOrNight;
    const ink = night ? festival.ink.night : festival.ink.day;
    const weatherDims = weather === "cloudy" || weather === "fog" || weather === "snow";
    const starsBase = night ? 0.9 : ink === "light" ? 0.35 : 0;
    const starDim = weather === "rain" || weather === "storm" ? 0.15 : weatherDims ? 0.45 : 1;

    return {
      sky: night ? festival.sky.night : festival.sky.day,
      overlay,
      overlayOpacity: overlay ? (weather === "storm" ? 0.6 : 0.42) : 0,
      ink,
      stars: starsBase * starDim,
      celestial: timeOfDay === "night" ? "moon" : "sun",
      palette: {
        hillFar: festival.hills.far,
        hillMid: festival.hills.mid,
        hillNear: festival.hills.near,
        tree: festival.hills.tree,
        groundTop: festival.ground.top,
        groundBottom: festival.ground.bottom,
        accent: festival.accent,
        accentInk: festival.accentInk,
      },
    };
  }

  let baseHills: Omit<ScenePalette, "accent" | "accentInk">;
  if (timeOfDay === "evening") baseHills = EVENING_HILLS;
  else if (timeOfDay === "night") baseHills = NIGHT_HILLS;
  else baseHills = BASE_DAY_HILLS[season];

  const ink: "dark" | "light" =
    !isDaytime || darkWeather ? "light" : "dark";

  const cloudsDim = weather === "cloudy" || weather === "fog" ? 1 : weather === "snow" ? 0.8 : 1;
  const nightStarBase = timeOfDay === "night" ? 0.95 : timeOfDay === "evening" ? 0.45 : 0;
  const dayDarkStar = isDaytime && ink === "light" && weather === "storm" ? 0.2 : 0;
  const starDim =
    weather === "rain" || weather === "storm"
      ? 0.2
      : weather === "snow" || weather === "cloudy" || weather === "fog"
        ? 0.35 * cloudsDim
        : 1;

  return {
    sky: BASE_SKIES[timeOfDay],
    overlay,
    overlayOpacity: overlay ? 1 : 0,
    ink,
    stars: (nightStarBase + dayDarkStar) * starDim,
    celestial: timeOfDay === "night" ? "moon" : "sun",
    palette: {
      ...baseHills,
      accent: BASE_ACCENT,
      accentInk: "#ffffff",
    },
  };
}

/** Opacity of the sun/moon cube depending on weather. */
export function celestialOpacity(weather: WeatherCondition): number {
  switch (weather) {
    case "clear":
      return 1;
    case "cloudy":
      return 0.6;
    case "fog":
      return 0.38;
    case "snow":
      return 0.55;
    case "rain":
      return 0.35;
    case "storm":
      return 0.16;
  }
}
