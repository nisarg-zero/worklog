/**
 * Selectable cube characters for the Worklog login scene.
 * The roster holds ten original cube-style takes on classic hero archetypes.
 */

export type CharacterId =
  | "ironman"
  | "doom"
  | "thor"
  | "loki"
  | "spiderman"
  | "hulk"
  | "strange"
  | "captain"
  | "panther"
  | "scarlet";

export interface CharacterMeta {
  id: CharacterId;
  /** Display name shown on the picker trigger, option, and speech bubble. */
  name: string;
  /** One-line description used as the picker option title and aria description. */
  blurb: string;
}

export const CHARACTER_STORAGE_KEY = "worklog-login-character-v1";

export const DEFAULT_CHARACTER_ID: CharacterId = "ironman";

export const CHARACTER_LIST: CharacterMeta[] = [
  { id: "ironman", name: "Ironman", blurb: "Armored genius in a red-and-gold cube suit" },
  { id: "doom", name: "Dr. Doom", blurb: "Hooded monarch behind an iron mask" },
  { id: "thor", name: "Thor", blurb: "Winged-helm thunderer with a red cape" },
  { id: "loki", name: "Loki", blurb: "Horned trickster in green and gold" },
  { id: "spiderman", name: "Spiderman", blurb: "Web-slinging red-and-blue buddy" },
  { id: "hulk", name: "Hulk", blurb: "Jade giant with a mighty frown" },
  { id: "strange", name: "Dr. Strange", blurb: "Mystic sorcerer with a floating cloak" },
  { id: "captain", name: "Captain America", blurb: "Star-spangled shield bearer" },
  { id: "panther", name: "Black Panther", blurb: "Midnight prowler with vibranium accents" },
  { id: "scarlet", name: "Scarlet Witch", blurb: "Crimson hex-caster with a tiara" },
];

export const CHARACTERS: Record<CharacterId, CharacterMeta> = Object.fromEntries(
  CHARACTER_LIST.map((character) => [character.id, character])
) as Record<CharacterId, CharacterMeta>;

export function isCharacterId(value: string | null | undefined): value is CharacterId {
  return typeof value === "string" && Object.prototype.hasOwnProperty.call(CHARACTERS, value);
}

/** Reads the saved selection. Falls back to the default when storage is unavailable. */
export function loadStoredCharacter(): CharacterId {
  if (typeof window === "undefined") return DEFAULT_CHARACTER_ID;
  try {
    const stored = window.localStorage.getItem(CHARACTER_STORAGE_KEY);
    if (isCharacterId(stored)) return stored;
  } catch {
    /* Storage can be blocked by privacy settings. */
  }
  return DEFAULT_CHARACTER_ID;
}

/** Saves the selection. Storage failures are ignored so sign-in is never blocked. */
export function saveStoredCharacter(id: CharacterId): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(CHARACTER_STORAGE_KEY, id);
  } catch {
    /* Ignore quota or privacy-mode errors. */
  }
}
