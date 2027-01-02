/**
 * Festival themes for the Worklog login scene.
 * Fixed-date festivals are detected automatically; lunar/variable-date ones
 * can be previewed manually from the "Test Festivals & Weather" panel.
 */

export type FestivalId =
  | "new-year"
  | "sankranti"
  | "valentines"
  | "holi"
  | "easter"
  | "halloween"
  | "diwali"
  | "christmas"
  | "lunar-new-year";

export type FestivalAccessory =
  | "party-hat"
  | "santa-hat"
  | "bunny-ears"
  | "crown"
  | "flower-crown"
  | "heart-clip"
  | "kite"
  | "pumpkin"
  | "diya";

export type FestivalParticle =
  | "confetti"
  | "marigold"
  | "hearts"
  | "gulal"
  | "pastel-petals"
  | "spooky-leaves"
  | "gold-sparkles"
  | "festive-flurries"
  | "red-gold-sparkles";

export interface FestivalTheme {
  id: FestivalId;
  label: string;
  chipLabel: string;
  greeting: string;
  bubble: string;
  /** True when the festival is auto-detected on fixed calendar dates. */
  auto: boolean;
  sky: { day: string; night: string };
  ink: { day: "dark" | "light"; night: "dark" | "light" };
  hills: { far: string; mid: string; near: string; tree: string };
  ground: { top: string; bottom: string };
  accent: string;
  accentInk: string;
  accessory: FestivalAccessory;
  particle: FestivalParticle;
}

export const FESTIVALS: Record<FestivalId, FestivalTheme> = {
  "new-year": {
    id: "new-year",
    label: "New Year",
    chipLabel: "New Year",
    greeting: "Happy New Year!",
    bubble: "Happy New Year! Fresh year, fresh logs — let's make it count!",
    auto: true,
    sky: {
      day: "linear-gradient(180deg, #1e2a78 0%, #4338ca 42%, #7e3fa8 72%, #f59e0b 100%)",
      night:
        "linear-gradient(180deg, #070b26 0%, #141b4d 38%, #312168 70%, #6d2f6d 100%)",
    },
    ink: { day: "light", night: "light" },
    hills: { far: "#2c3a78", mid: "#1f2a5c", near: "#141d44", tree: "#0c1433" },
    ground: { top: "#e6ecff", bottom: "#b9c6f5" },
    accent: "#fbbf24",
    accentInk: "#1e1b4b",
    accessory: "party-hat",
    particle: "confetti",
  },
  sankranti: {
    id: "sankranti",
    label: "Makar Sankranti",
    chipLabel: "Sankranti",
    greeting: "Happy Makar Sankranti!",
    bubble: "Happy Makar Sankranti! May your day soar high like a kite.",
    auto: true,
    sky: {
      day: "linear-gradient(180deg, #ff8a3d 0%, #ffb35c 36%, #ffd98a 68%, #fff1cf 100%)",
      night:
        "linear-gradient(180deg, #2b1a52 0%, #74356b 46%, #e87a45 100%)",
    },
    ink: { day: "dark", night: "light" },
    hills: { far: "#c2703a", mid: "#a8552a", near: "#8a4520", tree: "#5c2d14" },
    ground: { top: "#fff7e6", bottom: "#fde3b3" },
    accent: "#f97316",
    accentInk: "#fff7ed",
    accessory: "kite",
    particle: "marigold",
  },
  valentines: {
    id: "valentines",
    label: "Valentine's Day",
    chipLabel: "Valentine's",
    greeting: "Happy Valentine's Day!",
    bubble: "Happy Valentine's Day! A little kindness goes a long way.",
    auto: true,
    sky: {
      day: "linear-gradient(180deg, #ff8fb3 0%, #ffb3cc 40%, #ffd6e4 72%, #fff0f5 100%)",
      night:
        "linear-gradient(180deg, #3b1233 0%, #7a2450 45%, #c94f7c 100%)",
    },
    ink: { day: "dark", night: "light" },
    hills: { far: "#e0699b", mid: "#cf4b82", near: "#b23a6c", tree: "#7a2249" },
    ground: { top: "#fff5f8", bottom: "#fbcfe0" },
    accent: "#e11d48",
    accentInk: "#fff1f2",
    accessory: "heart-clip",
    particle: "hearts",
  },
  holi: {
    id: "holi",
    label: "Holi",
    chipLabel: "Holi",
    greeting: "Happy Holi!",
    bubble: "Happy Holi! Splash some colour on your day.",
    auto: false,
    sky: {
      day: "linear-gradient(180deg, #7dd3fc 0%, #f0abfc 34%, #fde68a 66%, #fecdd3 100%)",
      night:
        "linear-gradient(180deg, #2e1065 0%, #6d28d9 42%, #db2777 78%, #f59e0b 100%)",
    },
    ink: { day: "dark", night: "light" },
    hills: { far: "#a78bfa", mid: "#f472b6", near: "#38bdf8", tree: "#4c1d95" },
    ground: { top: "#fffafc", bottom: "#fce7f3" },
    accent: "#db2777",
    accentInk: "#fff1f2",
    accessory: "flower-crown",
    particle: "gulal",
  },
  easter: {
    id: "easter",
    label: "Easter",
    chipLabel: "Easter",
    greeting: "Happy Easter!",
    bubble: "Happy Easter! Hop into something fresh and joyful.",
    auto: false,
    sky: {
      day: "linear-gradient(180deg, #a5d8ff 0%, #cde7ff 34%, #ffe4f1 68%, #fff8db 100%)",
      night:
        "linear-gradient(180deg, #1e1b4b 0%, #4c3a8a 48%, #c084fc 100%)",
    },
    ink: { day: "dark", night: "light" },
    hills: { far: "#a7d8b9", mid: "#7cc79b", near: "#59b282", tree: "#2f7a5a" },
    ground: { top: "#fffef5", bottom: "#fef3c7" },
    accent: "#ec4899",
    accentInk: "#fff1f2",
    accessory: "bunny-ears",
    particle: "pastel-petals",
  },
  halloween: {
    id: "halloween",
    label: "Halloween",
    chipLabel: "Halloween",
    greeting: "Happy Halloween!",
    bubble: "Boo! Happy Halloween — a spooky-good night to log your day.",
    auto: true,
    sky: {
      day: "linear-gradient(180deg, #2e1065 0%, #6b21a8 40%, #c2410c 80%, #f59e0b 100%)",
      night:
        "linear-gradient(180deg, #140a2e 0%, #3b1578 45%, #7c2d12 85%, #ea580c 100%)",
    },
    ink: { day: "light", night: "light" },
    hills: { far: "#3b0764", mid: "#2e0a4f", near: "#1e0838", tree: "#120426" },
    ground: { top: "#fff3e6", bottom: "#fbd3a8" },
    accent: "#fb923c",
    accentInk: "#2e1065",
    accessory: "pumpkin",
    particle: "spooky-leaves",
  },
  diwali: {
    id: "diwali",
    label: "Diwali",
    chipLabel: "Diwali",
    greeting: "Happy Diwali!",
    bubble: "Happy Diwali! May your day be bright and prosperous.",
    auto: false,
    sky: {
      day: "linear-gradient(180deg, #1e1b4b 0%, #4c1d95 42%, #9a3412 78%, #f59e0b 100%)",
      night:
        "linear-gradient(180deg, #0b0a29 0%, #2e1065 40%, #7c2d12 78%, #d97706 100%)",
    },
    ink: { day: "light", night: "light" },
    hills: { far: "#2e1065", mid: "#3b0f5e", near: "#240a45", tree: "#160530" },
    ground: { top: "#fff7ed", bottom: "#fed7aa" },
    accent: "#f59e0b",
    accentInk: "#3b0764",
    accessory: "diya",
    particle: "gold-sparkles",
  },
  christmas: {
    id: "christmas",
    label: "Christmas",
    chipLabel: "Christmas",
    greeting: "Merry Christmas!",
    bubble: "Merry Christmas! Ho ho ho — cozy up and enjoy the lights.",
    auto: true,
    sky: {
      day: "linear-gradient(180deg, #3b6ea5 0%, #7fb3d5 38%, #d6e8f5 72%, #fff4e6 100%)",
      night:
        "linear-gradient(180deg, #071a2f 0%, #0f3050 42%, #1d4a5e 72%, #3b2a5c 100%)",
    },
    ink: { day: "dark", night: "light" },
    hills: { far: "#2f6b5a", mid: "#1d4f45", near: "#123a35", tree: "#0a2622" },
    ground: { top: "#ffffff", bottom: "#dce9f7" },
    accent: "#dc2626",
    accentInk: "#fff1f2",
    accessory: "santa-hat",
    particle: "festive-flurries",
  },
  "lunar-new-year": {
    id: "lunar-new-year",
    label: "Lunar New Year",
    chipLabel: "Lunar New Year",
    greeting: "Happy Lunar New Year!",
    bubble: "Happy Lunar New Year! Wishing you luck and prosperity.",
    auto: false,
    sky: {
      day: "linear-gradient(180deg, #b91c1c 0%, #dc2626 38%, #f97316 72%, #fde68a 100%)",
      night:
        "linear-gradient(180deg, #450a0a 0%, #991b1b 40%, #c2410c 75%, #f59e0b 100%)",
    },
    ink: { day: "light", night: "light" },
    hills: { far: "#7f1d1d", mid: "#991b1b", near: "#6b1414", tree: "#450a0a" },
    ground: { top: "#fff7ed", bottom: "#fecaca" },
    accent: "#fbbf24",
    accentInk: "#7f1d1d",
    accessory: "crown",
    particle: "red-gold-sparkles",
  },
};

export const FESTIVAL_LIST: FestivalTheme[] = [
  FESTIVALS["new-year"],
  FESTIVALS.sankranti,
  FESTIVALS.valentines,
  FESTIVALS.holi,
  FESTIVALS.easter,
  FESTIVALS.halloween,
  FESTIVALS.diwali,
  FESTIVALS.christmas,
  FESTIVALS["lunar-new-year"],
];

export function isFestivalId(value: string): value is FestivalId {
  return value in FESTIVALS;
}

/** Fixed-date festivals that can be detected from the visitor's local date. */
export function festivalForDate(date: Date): FestivalId | null {
  const month = date.getMonth() + 1;
  const day = date.getDate();

  if ((month === 12 && day === 31) || (month === 1 && day <= 2)) {
    return "new-year";
  }
  if (month === 1 && (day === 14 || day === 15)) return "sankranti";
  if (month === 2 && day === 14) return "valentines";
  if (month === 10 && day === 31) return "halloween";
  if (month === 12 && day >= 24 && day <= 26) return "christmas";
  return null;
}
