/**
 * Shared mascot definitions and validation. This module is safe to import from
 * both server routes and client components: it contains only plain data and
 * pure functions, no React or database code.
 *
 * Mascots are stored as small settings objects (never raw SVG or HTML).
 */

export const MASCOT_MAX_JSON_BYTES = 2048;
export const MASCOT_EMOJI_MAX_BYTES = 64;
export const MASCOT_EMOJI_MAX_CODE_POINTS = 16;

export const EMOJI_MASCOT_PRESETS = [
  "😀",
  "😎",
  "🤓",
  "🥳",
  "😺",
  "🐶",
  "🐼",
  "🦊",
  "🐸",
  "🐙",
  "🦄",
  "🐝",
  "🦋",
  "🐢",
  "🐳",
  "🦉",
  "🐧",
  "🐨",
  "🌱",
  "🌵",
  "🌻",
  "🌈",
  "⭐",
  "🔥",
  "⚡",
  "🌙",
  "☀️",
  "🚀",
  "🎨",
  "🎧",
  "🎸",
  "🎮",
  "🏆",
  "⚽",
  "🎯",
  "🧠",
  "💡",
  "📚",
  "✏️",
  "💻",
  "🛠️",
  "🧪",
  "🔭",
  "🍕",
  "🍩",
  "☕",
  "🍎",
  "🚲",
  "🚗",
  "🏠",
] as const;

export type EmojiMascotPreset = (typeof EMOJI_MASCOT_PRESETS)[number];

export interface MascotPaletteColor {
  hex: string;
  name: string;
}

export const MASCOT_ICON_NAMES = [
  "Rocket",
  "Coffee",
  "Code2",
  "BookOpen",
  "Palette",
  "Music",
  "Camera",
  "Heart",
  "Star",
  "Flame",
  "Leaf",
  "Compass",
  "Briefcase",
  "GraduationCap",
  "Dumbbell",
  "Gamepad2",
  "Plane",
  "Home",
  "Sun",
  "Moon",
  "Cloud",
  "Zap",
  "Trophy",
  "Lightbulb",
  "PenTool",
  "Cpu",
  "Globe",
  "Shield",
  "Anchor",
  "Bell",
  "Bike",
  "Brush",
  "Calculator",
  "Calendar",
  "ChartBar",
  "Clapperboard",
  "Clock",
  "Crown",
  "Database",
  "Diamond",
  "Feather",
  "Film",
  "Fish",
  "Flag",
  "Flower2",
  "Gem",
  "Ghost",
  "Gift",
  "Hammer",
  "Headphones",
] as const;

export type MascotIconName = (typeof MASCOT_ICON_NAMES)[number];

export const MASCOT_ICON_COLORS: readonly MascotPaletteColor[] = [
  { hex: "#ffffff", name: "White" },
  { hex: "#0f172a", name: "Ink" },
  { hex: "#1d4ed8", name: "Blue" },
  { hex: "#047857", name: "Emerald" },
  { hex: "#6d28d9", name: "Violet" },
  { hex: "#be123c", name: "Rose" },
  { hex: "#b45309", name: "Amber" },
  { hex: "#0e7490", name: "Cyan" },
  { hex: "#4338ca", name: "Indigo" },
  { hex: "#be185d", name: "Pink" },
  { hex: "#4d7c0f", name: "Lime" },
  { hex: "#334155", name: "Slate" },
];

export const MASCOT_ICON_BACKGROUNDS: readonly MascotPaletteColor[] = [
  { hex: "#dbeafe", name: "Sky" },
  { hex: "#dcfce7", name: "Mint" },
  { hex: "#ede9fe", name: "Lavender" },
  { hex: "#fef3c7", name: "Butter" },
  { hex: "#fce7f3", name: "Blossom" },
  { hex: "#cffafe", name: "Ice" },
  { hex: "#fee2e2", name: "Peach" },
  { hex: "#ffedd5", name: "Apricot" },
  { hex: "#ecfccb", name: "Lime" },
  { hex: "#e0e7ff", name: "Periwinkle" },
  { hex: "#f1f5f9", name: "Cloud" },
  { hex: "#fae8ff", name: "Orchid" },
];

export const MASCOT_ICON_SHAPES = ["circle", "rounded", "square"] as const;
export type MascotIconShape = (typeof MASCOT_ICON_SHAPES)[number];

export interface MascotOption<T extends string = string> {
  readonly id: T;
  readonly label: string;
}

export interface MascotColorOption<T extends string = string> {
  readonly id: T;
  readonly label: string;
  readonly hex: string;
}

export const MASCOT_FACE_SHAPES = [
  { id: "oval", label: "Oval" },
  { id: "round", label: "Round" },
  { id: "square", label: "Square" },
  { id: "long", label: "Long" },
] as const satisfies readonly MascotOption[];

export const MASCOT_SKIN_TONES = [
  { id: "skin-1", label: "Porcelain", hex: "#fbe3d0" },
  { id: "skin-2", label: "Fair", hex: "#f6d0b2" },
  { id: "skin-3", label: "Light", hex: "#eab690" },
  { id: "skin-4", label: "Tan", hex: "#d99a70" },
  { id: "skin-5", label: "Olive", hex: "#b97a52" },
  { id: "skin-6", label: "Brown", hex: "#8d5524" },
  { id: "skin-7", label: "Deep", hex: "#6b4226" },
  { id: "skin-8", label: "Espresso", hex: "#4a2c1a" },
] as const satisfies readonly MascotColorOption[];

export const MASCOT_EYES = [
  { id: "round", label: "Round" },
  { id: "almond", label: "Almond" },
  { id: "happy", label: "Happy" },
  { id: "sleepy", label: "Sleepy" },
  { id: "wink", label: "Wink" },
  { id: "wide", label: "Wide" },
] as const satisfies readonly MascotOption[];

export const MASCOT_EYEBROWS = [
  { id: "natural", label: "Natural" },
  { id: "raised", label: "Raised" },
  { id: "flat", label: "Flat" },
  { id: "arched", label: "Arched" },
] as const satisfies readonly MascotOption[];

export const MASCOT_MOUTHS = [
  { id: "smile", label: "Smile" },
  { id: "grin", label: "Grin" },
  { id: "neutral", label: "Neutral" },
  { id: "smirk", label: "Smirk" },
  { id: "open", label: "Surprised" },
  { id: "frown", label: "Frown" },
] as const satisfies readonly MascotOption[];

export const MASCOT_HAIRSTYLES = [
  { id: "bald", label: "Bald" },
  { id: "short", label: "Short" },
  { id: "buzz", label: "Buzz cut" },
  { id: "curly", label: "Curly" },
  { id: "wavy", label: "Wavy" },
  { id: "long", label: "Long" },
  { id: "bob", label: "Bob" },
  { id: "bun", label: "Bun" },
  { id: "afro", label: "Afro" },
  { id: "headwrap", label: "Head wrap" },
  { id: "hijab", label: "Hijab" },
  { id: "cap", label: "Cap" },
] as const satisfies readonly MascotOption[];

export const MASCOT_HAIR_COLORS = [
  { id: "black", label: "Black", hex: "#1c1917" },
  { id: "dark-brown", label: "Dark brown", hex: "#3b2a20" },
  { id: "brown", label: "Brown", hex: "#6b4423" },
  { id: "auburn", label: "Auburn", hex: "#a16207" },
  { id: "blonde", label: "Blonde", hex: "#d6a756" },
  { id: "grey", label: "Grey", hex: "#9ca3af" },
  { id: "white", label: "White", hex: "#f1f5f9" },
  { id: "ginger", label: "Ginger", hex: "#c2410c" },
] as const satisfies readonly MascotColorOption[];

export const MASCOT_FACIAL_HAIR = [
  { id: "none", label: "None" },
  { id: "stubble", label: "Stubble" },
  { id: "mustache", label: "Mustache" },
  { id: "beard", label: "Beard" },
] as const satisfies readonly MascotOption[];

export const MASCOT_GLASSES = [
  { id: "none", label: "None" },
  { id: "round", label: "Round" },
  { id: "square", label: "Square" },
  { id: "cateye", label: "Cat-eye" },
  { id: "sunglasses", label: "Sunglasses" },
  { id: "reading", label: "Reading" },
] as const satisfies readonly MascotOption[];

export const MASCOT_CLOTHING = [
  { id: "tshirt", label: "T-shirt" },
  { id: "sweater", label: "Sweater" },
  { id: "hoodie", label: "Hoodie" },
  { id: "shirt", label: "Collared shirt" },
  { id: "blazer", label: "Blazer" },
  { id: "tank", label: "Tank top" },
  { id: "dress", label: "Dress" },
  { id: "overalls", label: "Overalls" },
] as const satisfies readonly MascotOption[];

export const MASCOT_CLOTHING_COLORS = [
  { id: "slate", label: "Slate", hex: "#475569" },
  { id: "blue", label: "Blue", hex: "#2563eb" },
  { id: "emerald", label: "Emerald", hex: "#059669" },
  { id: "violet", label: "Violet", hex: "#7c3aed" },
  { id: "rose", label: "Rose", hex: "#e11d48" },
  { id: "amber", label: "Amber", hex: "#d97706" },
  { id: "cyan", label: "Cyan", hex: "#0891b2" },
  { id: "pink", label: "Pink", hex: "#db2777" },
  { id: "lime", label: "Lime", hex: "#65a30d" },
  { id: "ink", label: "Ink", hex: "#1e293b" },
] as const satisfies readonly MascotColorOption[];

export const MASCOT_BACKGROUNDS = [
  { id: "sky", label: "Sky", hex: "#dbeafe" },
  { id: "mint", label: "Mint", hex: "#dcfce7" },
  { id: "lavender", label: "Lavender", hex: "#ede9fe" },
  { id: "butter", label: "Butter", hex: "#fef3c7" },
  { id: "blossom", label: "Blossom", hex: "#fce7f3" },
  { id: "ice", label: "Ice", hex: "#cffafe" },
  { id: "peach", label: "Peach", hex: "#fee2e2" },
  { id: "apricot", label: "Apricot", hex: "#ffedd5" },
  { id: "lime", label: "Lime", hex: "#ecfccb" },
  { id: "periwinkle", label: "Periwinkle", hex: "#e0e7ff" },
  { id: "cloud", label: "Cloud", hex: "#f1f5f9" },
  { id: "orchid", label: "Orchid", hex: "#fae8ff" },
] as const satisfies readonly MascotColorOption[];

export type AvatarFaceShape = (typeof MASCOT_FACE_SHAPES)[number]["id"];
export type AvatarSkinTone = (typeof MASCOT_SKIN_TONES)[number]["id"];
export type AvatarEyes = (typeof MASCOT_EYES)[number]["id"];
export type AvatarEyebrows = (typeof MASCOT_EYEBROWS)[number]["id"];
export type AvatarMouth = (typeof MASCOT_MOUTHS)[number]["id"];
export type AvatarHairstyle = (typeof MASCOT_HAIRSTYLES)[number]["id"];
export type AvatarHairColor = (typeof MASCOT_HAIR_COLORS)[number]["id"];
export type AvatarFacialHair = (typeof MASCOT_FACIAL_HAIR)[number]["id"];
export type AvatarGlasses = (typeof MASCOT_GLASSES)[number]["id"];
export type AvatarClothing = (typeof MASCOT_CLOTHING)[number]["id"];
export type AvatarClothingColor =
  (typeof MASCOT_CLOTHING_COLORS)[number]["id"];
export type AvatarBackground = (typeof MASCOT_BACKGROUNDS)[number]["id"];

export interface MascotEmoji {
  type: "emoji";
  emoji: string;
}

export interface MascotIcon {
  type: "icon";
  icon: MascotIconName;
  color: string;
  bg: string;
  shape: MascotIconShape;
}

export interface MascotAvatar {
  type: "avatar";
  faceShape: AvatarFaceShape;
  skinTone: AvatarSkinTone;
  eyes: AvatarEyes;
  eyebrows: AvatarEyebrows;
  mouth: AvatarMouth;
  hairstyle: AvatarHairstyle;
  hairColor: AvatarHairColor;
  facialHair: AvatarFacialHair;
  glasses: AvatarGlasses;
  clothing: AvatarClothing;
  clothingColor: AvatarClothingColor;
  background: AvatarBackground;
}

export type MascotConfig = MascotEmoji | MascotIcon | MascotAvatar;

export type MascotValidationResult =
  | { ok: true; value: MascotConfig | null }
  | { ok: false; error: string };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isOneOf<T extends string>(
  values: readonly T[],
  value: unknown
): value is T {
  return (
    typeof value === "string" && (values as readonly string[]).includes(value)
  );
}

function isOptionId<T extends string>(
  options: readonly { readonly id: T }[],
  value: unknown
): value is T {
  return (
    typeof value === "string" && options.some((option) => option.id === value)
  );
}

function isPaletteHex(
  options: readonly { readonly hex: string }[],
  value: unknown
): value is string {
  return (
    typeof value === "string" &&
    options.some((option) => option.hex === value)
  );
}

function utf8ByteLength(value: string): number {
  return new TextEncoder().encode(value).length;
}

type GraphemeSegmenter = {
  segment(input: string): Iterable<{ segment: string }>;
};

const SegmenterCtor = (
  Intl as unknown as {
    Segmenter?: new (
      locales?: string | string[],
      options?: { granularity: "grapheme" }
    ) => GraphemeSegmenter;
  }
).Segmenter;

const EXTENDED_PICTOGRAPHIC = (() => {
  try {
    return new RegExp("\\p{Extended_Pictographic}", "u");
  } catch {
    return null;
  }
})();

const REGIONAL_INDICATOR_PAIR = (() => {
  try {
    return new RegExp("^\\p{Regional_Indicator}{2}$", "u");
  } catch {
    return null;
  }
})();

const KEYCAP_EMOJI = /^[0-9#*]\uFE0F?\u20E3$/;

function countGraphemes(value: string): number {
  if (SegmenterCtor) {
    try {
      const segmenter = new SegmenterCtor(undefined, {
        granularity: "grapheme",
      });
      let count = 0;
      for (const _ of segmenter.segment(value)) count += 1;
      return count;
    } catch {
      // Fall through to code points.
    }
  }
  return Array.from(value).length;
}

/**
 * True when the value is exactly one emoji grapheme (including multi-part
 * ZWJ sequences, skin-tone modifiers, flags and keycaps) within size limits.
 */
export function isSingleEmoji(value: string): boolean {
  if (!value || value !== value.trim()) return false;
  if (/\s/.test(value)) return false;
  if (utf8ByteLength(value) > MASCOT_EMOJI_MAX_BYTES) return false;
  if (Array.from(value).length > MASCOT_EMOJI_MAX_CODE_POINTS) return false;
  if (countGraphemes(value) !== 1) return false;
  return (
    KEYCAP_EMOJI.test(value) ||
    (REGIONAL_INDICATOR_PAIR?.test(value) ?? false) ||
    (EXTENDED_PICTOGRAPHIC?.test(value) ?? false)
  );
}

function validateAvatar(raw: Record<string, unknown>): MascotValidationResult {
  const {
    faceShape,
    skinTone,
    eyes,
    eyebrows,
    mouth,
    hairstyle,
    hairColor,
    facialHair,
    glasses,
    clothing,
    clothingColor,
    background,
  } = raw;

  if (!isOptionId(MASCOT_FACE_SHAPES, faceShape)) {
    return { ok: false, error: "Unknown avatar face shape" };
  }
  if (!isOptionId(MASCOT_SKIN_TONES, skinTone)) {
    return { ok: false, error: "Unknown avatar skin tone" };
  }
  if (!isOptionId(MASCOT_EYES, eyes)) {
    return { ok: false, error: "Unknown avatar eye style" };
  }
  if (!isOptionId(MASCOT_EYEBROWS, eyebrows)) {
    return { ok: false, error: "Unknown avatar eyebrow style" };
  }
  if (!isOptionId(MASCOT_MOUTHS, mouth)) {
    return { ok: false, error: "Unknown avatar mouth style" };
  }
  if (!isOptionId(MASCOT_HAIRSTYLES, hairstyle)) {
    return { ok: false, error: "Unknown avatar hairstyle" };
  }
  if (!isOptionId(MASCOT_HAIR_COLORS, hairColor)) {
    return { ok: false, error: "Unknown avatar hair colour" };
  }
  if (!isOptionId(MASCOT_FACIAL_HAIR, facialHair)) {
    return { ok: false, error: "Unknown avatar facial hair style" };
  }
  if (!isOptionId(MASCOT_GLASSES, glasses)) {
    return { ok: false, error: "Unknown avatar glasses style" };
  }
  if (!isOptionId(MASCOT_CLOTHING, clothing)) {
    return { ok: false, error: "Unknown avatar clothing style" };
  }
  if (!isOptionId(MASCOT_CLOTHING_COLORS, clothingColor)) {
    return { ok: false, error: "Unknown avatar clothing colour" };
  }
  if (!isOptionId(MASCOT_BACKGROUNDS, background)) {
    return { ok: false, error: "Unknown avatar background colour" };
  }

  return {
    ok: true,
    value: {
      type: "avatar",
      faceShape,
      skinTone,
      eyes,
      eyebrows,
      mouth,
      hairstyle,
      hairColor,
      facialHair,
      glasses,
      clothing,
      clothingColor,
      background,
    },
  };
}

/**
 * Validates untrusted mascot input against the allowlists and returns a
 * canonical settings object (or null for "no mascot").
 */
export function validateMascotInput(raw: unknown): MascotValidationResult {
  if (raw === null) return { ok: true, value: null };
  if (!isRecord(raw)) {
    return { ok: false, error: "Mascot must be an object or null" };
  }

  let serialized: string | undefined;
  try {
    serialized = JSON.stringify(raw);
  } catch {
    return { ok: false, error: "Mascot settings are not valid JSON" };
  }
  if (
    serialized === undefined ||
    utf8ByteLength(serialized) > MASCOT_MAX_JSON_BYTES
  ) {
    return {
      ok: false,
      error: `Mascot settings are too large (maximum ${MASCOT_MAX_JSON_BYTES} bytes)`,
    };
  }

  if (raw.type === "emoji") {
    if (typeof raw.emoji !== "string") {
      return { ok: false, error: "Emoji mascot needs an emoji" };
    }
    const emoji = raw.emoji.trim();
    if (
      !(EMOJI_MASCOT_PRESETS as readonly string[]).includes(emoji) &&
      !isSingleEmoji(emoji)
    ) {
      return {
        ok: false,
        error:
          "Choose an emoji from the list or enter exactly one emoji of your own",
      };
    }
    return { ok: true, value: { type: "emoji", emoji } };
  }

  if (raw.type === "icon") {
    const { icon, color, bg, shape } = raw;
    if (!isOneOf(MASCOT_ICON_NAMES, icon)) {
      return { ok: false, error: "Unknown mascot icon" };
    }
    if (!isPaletteHex(MASCOT_ICON_COLORS, color)) {
      return { ok: false, error: "Unknown mascot icon colour" };
    }
    if (!isPaletteHex(MASCOT_ICON_BACKGROUNDS, bg)) {
      return { ok: false, error: "Unknown mascot icon background colour" };
    }
    if (!isOneOf(MASCOT_ICON_SHAPES, shape)) {
      return { ok: false, error: "Unknown mascot icon shape" };
    }
    return { ok: true, value: { type: "icon", icon, color, bg, shape } };
  }

  if (raw.type === "avatar") {
    return validateAvatar(raw);
  }

  return { ok: false, error: "Unknown mascot type" };
}

/**
 * Tolerant parser for values read from the database. Anything invalid or
 * unrecognised becomes null so the UI falls back to the project colour dot.
 */
export function parseMascot(raw: unknown): MascotConfig | null {
  if (raw === null || raw === undefined) return null;
  const result = validateMascotInput(raw);
  return result.ok ? result.value : null;
}

export function getOptionHex(
  options: readonly MascotColorOption[],
  id: string
): string | undefined {
  return options.find((option) => option.id === id)?.hex;
}

export const DEFAULT_AVATAR: MascotAvatar = {
  type: "avatar",
  faceShape: "oval",
  skinTone: "skin-3",
  eyes: "round",
  eyebrows: "natural",
  mouth: "smile",
  hairstyle: "short",
  hairColor: "dark-brown",
  facialHair: "none",
  glasses: "none",
  clothing: "tshirt",
  clothingColor: "blue",
  background: "sky",
};

export interface AvatarPreset {
  readonly id: string;
  readonly name: string;
  readonly avatar: MascotAvatar;
}

export const AVATAR_PRESETS: readonly AvatarPreset[] = [
  { id: "sunny", name: "Sunny", avatar: { type: "avatar", faceShape: "round", skinTone: "skin-2", eyes: "happy", eyebrows: "raised", mouth: "grin", hairstyle: "short", hairColor: "auburn", facialHair: "none", glasses: "none", clothing: "tshirt", clothingColor: "amber", background: "butter" } },
  { id: "maya", name: "Maya", avatar: { type: "avatar", faceShape: "oval", skinTone: "skin-4", eyes: "almond", eyebrows: "natural", mouth: "smile", hairstyle: "long", hairColor: "black", facialHair: "none", glasses: "round", clothing: "dress", clothingColor: "violet", background: "blossom" } },
  { id: "theo", name: "Theo", avatar: { type: "avatar", faceShape: "square", skinTone: "skin-1", eyes: "wink", eyebrows: "flat", mouth: "smirk", hairstyle: "buzz", hairColor: "blonde", facialHair: "none", glasses: "square", clothing: "shirt", clothingColor: "blue", background: "mint" } },
  { id: "nia", name: "Nia", avatar: { type: "avatar", faceShape: "round", skinTone: "skin-6", eyes: "happy", eyebrows: "arched", mouth: "grin", hairstyle: "afro", hairColor: "black", facialHair: "none", glasses: "cateye", clothing: "sweater", clothingColor: "pink", background: "periwinkle" } },
  { id: "lin", name: "Elder Lin", avatar: { type: "avatar", faceShape: "long", skinTone: "skin-3", eyes: "sleepy", eyebrows: "natural", mouth: "neutral", hairstyle: "bun", hairColor: "grey", facialHair: "none", glasses: "reading", clothing: "sweater", clothingColor: "slate", background: "cloud" } },
  { id: "kai", name: "Kai", avatar: { type: "avatar", faceShape: "oval", skinTone: "skin-5", eyes: "round", eyebrows: "raised", mouth: "open", hairstyle: "short", hairColor: "black", facialHair: "stubble", glasses: "none", clothing: "hoodie", clothingColor: "cyan", background: "ice" } },
  { id: "priya", name: "Priya", avatar: { type: "avatar", faceShape: "oval", skinTone: "skin-5", eyes: "almond", eyebrows: "arched", mouth: "smile", hairstyle: "long", hairColor: "dark-brown", facialHair: "none", glasses: "cateye", clothing: "dress", clothingColor: "rose", background: "orchid" } },
  { id: "sam", name: "Sam", avatar: { type: "avatar", faceShape: "round", skinTone: "skin-1", eyes: "wide", eyebrows: "flat", mouth: "grin", hairstyle: "cap", hairColor: "ginger", facialHair: "none", glasses: "none", clothing: "overalls", clothingColor: "emerald", background: "lime" } },
  { id: "amara", name: "Amara", avatar: { type: "avatar", faceShape: "square", skinTone: "skin-7", eyes: "almond", eyebrows: "raised", mouth: "smirk", hairstyle: "afro", hairColor: "black", facialHair: "none", glasses: "round", clothing: "blazer", clothingColor: "violet", background: "apricot" } },
  { id: "ben", name: "Ben", avatar: { type: "avatar", faceShape: "oval", skinTone: "skin-2", eyes: "happy", eyebrows: "natural", mouth: "smile", hairstyle: "short", hairColor: "brown", facialHair: "none", glasses: "none", clothing: "shirt", clothingColor: "emerald", background: "sky" } },
  { id: "rosa", name: "Rosa", avatar: { type: "avatar", faceShape: "round", skinTone: "skin-4", eyes: "happy", eyebrows: "arched", mouth: "grin", hairstyle: "wavy", hairColor: "grey", facialHair: "none", glasses: "reading", clothing: "sweater", clothingColor: "rose", background: "lavender" } },
  { id: "dev", name: "Dev", avatar: { type: "avatar", faceShape: "square", skinTone: "skin-6", eyes: "round", eyebrows: "natural", mouth: "neutral", hairstyle: "short", hairColor: "black", facialHair: "beard", glasses: "square", clothing: "hoodie", clothingColor: "ink", background: "cloud" } },
  { id: "hana", name: "Hana", avatar: { type: "avatar", faceShape: "oval", skinTone: "skin-2", eyes: "almond", eyebrows: "natural", mouth: "smile", hairstyle: "bob", hairColor: "black", facialHair: "none", glasses: "none", clothing: "blazer", clothingColor: "violet", background: "ice" } },
  { id: "omar", name: "Omar", avatar: { type: "avatar", faceShape: "long", skinTone: "skin-5", eyes: "sleepy", eyebrows: "raised", mouth: "neutral", hairstyle: "short", hairColor: "black", facialHair: "mustache", glasses: "none", clothing: "shirt", clothingColor: "cyan", background: "mint" } },
  { id: "zoe", name: "Zoe", avatar: { type: "avatar", faceShape: "round", skinTone: "skin-1", eyes: "happy", eyebrows: "raised", mouth: "open", hairstyle: "bun", hairColor: "blonde", facialHair: "none", glasses: "round", clothing: "tank", clothingColor: "lime", background: "butter" } },
  { id: "jamal", name: "Jamal", avatar: { type: "avatar", faceShape: "square", skinTone: "skin-8", eyes: "round", eyebrows: "flat", mouth: "smile", hairstyle: "buzz", hairColor: "black", facialHair: "beard", glasses: "none", clothing: "hoodie", clothingColor: "amber", background: "peach" } },
  { id: "ingrid", name: "Ingrid", avatar: { type: "avatar", faceShape: "oval", skinTone: "skin-1", eyes: "almond", eyebrows: "natural", mouth: "neutral", hairstyle: "long", hairColor: "blonde", facialHair: "none", glasses: "reading", clothing: "dress", clothingColor: "blue", background: "cloud" } },
  { id: "tariq", name: "Tariq", avatar: { type: "avatar", faceShape: "oval", skinTone: "skin-7", eyes: "wink", eyebrows: "arched", mouth: "smirk", hairstyle: "short", hairColor: "black", facialHair: "stubble", glasses: "sunglasses", clothing: "overalls", clothingColor: "slate", background: "periwinkle" } },
  { id: "mei", name: "Mei", avatar: { type: "avatar", faceShape: "round", skinTone: "skin-3", eyes: "happy", eyebrows: "natural", mouth: "grin", hairstyle: "bob", hairColor: "black", facialHair: "none", glasses: "round", clothing: "sweater", clothingColor: "pink", background: "blossom" } },
  { id: "luca", name: "Luca", avatar: { type: "avatar", faceShape: "square", skinTone: "skin-4", eyes: "round", eyebrows: "raised", mouth: "smile", hairstyle: "short", hairColor: "brown", facialHair: "none", glasses: "none", clothing: "shirt", clothingColor: "amber", background: "apricot" } },
  { id: "sofia", name: "Sofia", avatar: { type: "avatar", faceShape: "long", skinTone: "skin-5", eyes: "happy", eyebrows: "arched", mouth: "open", hairstyle: "wavy", hairColor: "auburn", facialHair: "none", glasses: "cateye", clothing: "dress", clothingColor: "rose", background: "lavender" } },
  { id: "noah", name: "Noah", avatar: { type: "avatar", faceShape: "round", skinTone: "skin-1", eyes: "wide", eyebrows: "natural", mouth: "grin", hairstyle: "curly", hairColor: "ginger", facialHair: "none", glasses: "square", clothing: "tshirt", clothingColor: "blue", background: "mint" } },
  { id: "aisha", name: "Aisha", avatar: { type: "avatar", faceShape: "oval", skinTone: "skin-6", eyes: "almond", eyebrows: "arched", mouth: "smile", hairstyle: "hijab", hairColor: "white", facialHair: "none", glasses: "none", clothing: "blazer", clothingColor: "emerald", background: "mint" } },
  { id: "joe", name: "Grandpa Joe", avatar: { type: "avatar", faceShape: "oval", skinTone: "skin-2", eyes: "sleepy", eyebrows: "flat", mouth: "smile", hairstyle: "bald", hairColor: "white", facialHair: "beard", glasses: "round", clothing: "sweater", clothingColor: "slate", background: "cloud" } },
  { id: "mila", name: "Mila", avatar: { type: "avatar", faceShape: "round", skinTone: "skin-3", eyes: "happy", eyebrows: "raised", mouth: "grin", hairstyle: "bun", hairColor: "brown", facialHair: "none", glasses: "none", clothing: "tshirt", clothingColor: "rose", background: "butter" } },
  { id: "ravi", name: "Ravi", avatar: { type: "avatar", faceShape: "square", skinTone: "skin-5", eyes: "round", eyebrows: "natural", mouth: "neutral", hairstyle: "short", hairColor: "black", facialHair: "mustache", glasses: "none", clothing: "shirt", clothingColor: "violet", background: "ice" } },
  { id: "chloe", name: "Chloe", avatar: { type: "avatar", faceShape: "long", skinTone: "skin-1", eyes: "almond", eyebrows: "arched", mouth: "smirk", hairstyle: "long", hairColor: "blonde", facialHair: "none", glasses: "sunglasses", clothing: "tank", clothingColor: "cyan", background: "peach" } },
  { id: "kwame", name: "Kwame", avatar: { type: "avatar", faceShape: "round", skinTone: "skin-8", eyes: "wide", eyebrows: "raised", mouth: "open", hairstyle: "afro", hairColor: "black", facialHair: "none", glasses: "none", clothing: "hoodie", clothingColor: "amber", background: "lime" } },
  { id: "elif", name: "Elif", avatar: { type: "avatar", faceShape: "oval", skinTone: "skin-3", eyes: "happy", eyebrows: "natural", mouth: "smile", hairstyle: "headwrap", hairColor: "auburn", facialHair: "none", glasses: "round", clothing: "shirt", clothingColor: "emerald", background: "blossom" } },
  { id: "mateo", name: "Mateo", avatar: { type: "avatar", faceShape: "square", skinTone: "skin-4", eyes: "wink", eyebrows: "flat", mouth: "smirk", hairstyle: "short", hairColor: "dark-brown", facialHair: "stubble", glasses: "none", clothing: "overalls", clothingColor: "blue", background: "butter" } },
  { id: "yuki", name: "Yuki", avatar: { type: "avatar", faceShape: "round", skinTone: "skin-2", eyes: "almond", eyebrows: "natural", mouth: "neutral", hairstyle: "bob", hairColor: "black", facialHair: "none", glasses: "reading", clothing: "sweater", clothingColor: "rose", background: "lavender" } },
  { id: "fatima", name: "Fatima", avatar: { type: "avatar", faceShape: "oval", skinTone: "skin-6", eyes: "sleepy", eyebrows: "arched", mouth: "smile", hairstyle: "hijab", hairColor: "black", facialHair: "none", glasses: "none", clothing: "dress", clothingColor: "violet", background: "orchid" } },
  { id: "gus", name: "Gus", avatar: { type: "avatar", faceShape: "round", skinTone: "skin-1", eyes: "wide", eyebrows: "raised", mouth: "grin", hairstyle: "curly", hairColor: "ginger", facialHair: "mustache", glasses: "round", clothing: "overalls", clothingColor: "lime", background: "apricot" } },
  { id: "leila", name: "Leila", avatar: { type: "avatar", faceShape: "long", skinTone: "skin-4", eyes: "happy", eyebrows: "natural", mouth: "smile", hairstyle: "long", hairColor: "dark-brown", facialHair: "none", glasses: "cateye", clothing: "blazer", clothingColor: "ink", background: "cloud" } },
  { id: "pablo", name: "Pablo", avatar: { type: "avatar", faceShape: "oval", skinTone: "skin-5", eyes: "round", eyebrows: "flat", mouth: "neutral", hairstyle: "buzz", hairColor: "black", facialHair: "beard", glasses: "none", clothing: "hoodie", clothingColor: "emerald", background: "mint" } },
  { id: "june", name: "June", avatar: { type: "avatar", faceShape: "round", skinTone: "skin-7", eyes: "happy", eyebrows: "raised", mouth: "grin", hairstyle: "afro", hairColor: "black", facialHair: "none", glasses: "round", clothing: "tank", clothingColor: "pink", background: "blossom" } },
  { id: "arjun", name: "Arjun", avatar: { type: "avatar", faceShape: "square", skinTone: "skin-5", eyes: "almond", eyebrows: "natural", mouth: "smile", hairstyle: "short", hairColor: "black", facialHair: "none", glasses: "square", clothing: "shirt", clothingColor: "cyan", background: "sky" } },
  { id: "freya", name: "Freya", avatar: { type: "avatar", faceShape: "oval", skinTone: "skin-1", eyes: "happy", eyebrows: "arched", mouth: "open", hairstyle: "long", hairColor: "blonde", facialHair: "none", glasses: "none", clothing: "sweater", clothingColor: "violet", background: "ice" } },
  { id: "idris", name: "Idris", avatar: { type: "avatar", faceShape: "long", skinTone: "skin-8", eyes: "sleepy", eyebrows: "raised", mouth: "smirk", hairstyle: "buzz", hairColor: "black", facialHair: "stubble", glasses: "sunglasses", clothing: "blazer", clothingColor: "violet", background: "periwinkle" } },
  { id: "naomi", name: "Naomi", avatar: { type: "avatar", faceShape: "round", skinTone: "skin-3", eyes: "wink", eyebrows: "natural", mouth: "smile", hairstyle: "curly", hairColor: "auburn", facialHair: "none", glasses: "round", clothing: "tshirt", clothingColor: "lime", background: "butter" } },
  { id: "victor", name: "Victor", avatar: { type: "avatar", faceShape: "square", skinTone: "skin-2", eyes: "round", eyebrows: "flat", mouth: "neutral", hairstyle: "cap", hairColor: "brown", facialHair: "none", glasses: "none", clothing: "hoodie", clothingColor: "slate", background: "cloud" } },
  { id: "ayesha", name: "Ayesha", avatar: { type: "avatar", faceShape: "oval", skinTone: "skin-5", eyes: "happy", eyebrows: "arched", mouth: "grin", hairstyle: "hijab", hairColor: "dark-brown", facialHair: "none", glasses: "round", clothing: "dress", clothingColor: "emerald", background: "mint" } },
  { id: "oscar", name: "Oscar", avatar: { type: "avatar", faceShape: "round", skinTone: "skin-4", eyes: "sleepy", eyebrows: "natural", mouth: "frown", hairstyle: "bald", hairColor: "grey", facialHair: "beard", glasses: "reading", clothing: "shirt", clothingColor: "slate", background: "peach" } },
  { id: "tess", name: "Tess", avatar: { type: "avatar", faceShape: "long", skinTone: "skin-6", eyes: "happy", eyebrows: "raised", mouth: "smile", hairstyle: "bob", hairColor: "black", facialHair: "none", glasses: "cateye", clothing: "sweater", clothingColor: "amber", background: "apricot" } },
  { id: "hiro", name: "Hiro", avatar: { type: "avatar", faceShape: "oval", skinTone: "skin-3", eyes: "wide", eyebrows: "flat", mouth: "neutral", hairstyle: "short", hairColor: "black", facialHair: "none", glasses: "square", clothing: "hoodie", clothingColor: "cyan", background: "ice" } },
  { id: "sana", name: "Sana", avatar: { type: "avatar", faceShape: "round", skinTone: "skin-7", eyes: "happy", eyebrows: "natural", mouth: "grin", hairstyle: "long", hairColor: "black", facialHair: "none", glasses: "none", clothing: "dress", clothingColor: "pink", background: "orchid" } },
  { id: "eli", name: "Eli", avatar: { type: "avatar", faceShape: "square", skinTone: "skin-1", eyes: "almond", eyebrows: "raised", mouth: "smirk", hairstyle: "wavy", hairColor: "auburn", facialHair: "stubble", glasses: "round", clothing: "shirt", clothingColor: "violet", background: "lavender" } },
  { id: "marta", name: "Marta", avatar: { type: "avatar", faceShape: "oval", skinTone: "skin-4", eyes: "happy", eyebrows: "natural", mouth: "smile", hairstyle: "headwrap", hairColor: "brown", facialHair: "none", glasses: "round", clothing: "overalls", clothingColor: "lime", background: "butter" } },
  { id: "kofi", name: "Kofi", avatar: { type: "avatar", faceShape: "round", skinTone: "skin-8", eyes: "wide", eyebrows: "raised", mouth: "open", hairstyle: "short", hairColor: "black", facialHair: "none", glasses: "cateye", clothing: "tshirt", clothingColor: "amber", background: "peach" } },
  { id: "wren", name: "Wren", avatar: { type: "avatar", faceShape: "long", skinTone: "skin-2", eyes: "sleepy", eyebrows: "flat", mouth: "smirk", hairstyle: "wavy", hairColor: "grey", facialHair: "none", glasses: "reading", clothing: "blazer", clothingColor: "slate", background: "cloud" } },
];

export function avatarsEqual(a: MascotAvatar, b: MascotAvatar): boolean {
  return (
    a.faceShape === b.faceShape &&
    a.skinTone === b.skinTone &&
    a.eyes === b.eyes &&
    a.eyebrows === b.eyebrows &&
    a.mouth === b.mouth &&
    a.hairstyle === b.hairstyle &&
    a.hairColor === b.hairColor &&
    a.facialHair === b.facialHair &&
    a.glasses === b.glasses &&
    a.clothing === b.clothing &&
    a.clothingColor === b.clothingColor &&
    a.background === b.background
  );
}

function pickById<T extends string>(
  options: readonly { readonly id: T }[],
  random: () => number
): T {
  const index = Math.min(
    options.length - 1,
    Math.max(0, Math.floor(random() * options.length))
  );
  return options[index].id;
}

export function randomAvatar(random: () => number = Math.random): MascotAvatar {
  return {
    type: "avatar",
    faceShape: pickById(MASCOT_FACE_SHAPES, random),
    skinTone: pickById(MASCOT_SKIN_TONES, random),
    eyes: pickById(MASCOT_EYES, random),
    eyebrows: pickById(MASCOT_EYEBROWS, random),
    mouth: pickById(MASCOT_MOUTHS, random),
    hairstyle: pickById(MASCOT_HAIRSTYLES, random),
    hairColor: pickById(MASCOT_HAIR_COLORS, random),
    facialHair: pickById(MASCOT_FACIAL_HAIR, random),
    glasses: pickById(MASCOT_GLASSES, random),
    clothing: pickById(MASCOT_CLOTHING, random),
    clothingColor: pickById(MASCOT_CLOTHING_COLORS, random),
    background: pickById(MASCOT_BACKGROUNDS, random),
  };
}
