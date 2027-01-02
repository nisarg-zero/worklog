import { avatarsEqual, parseMascot, type MascotAvatar } from "./mascot";
import { readLocalStorage, writeLocalStorage } from "./storage";

/**
 * "My creations" — up to 20 saved avatars kept in this browser's localStorage.
 * Every storage and JSON access is guarded so private browsing, quota errors
 * or corrupt data never break the picker.
 */
export const MASCOT_CREATIONS_STORAGE_KEY = "worklog.mascotCreations.v1";
export const MASCOT_CREATIONS_MAX = 20;

export interface MascotCreation {
  id: string;
  createdAt: number;
  avatar: MascotAvatar;
}

function createCreationId(): string {
  try {
    if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
      return crypto.randomUUID();
    }
  } catch {
    // Fall through to the time-based id.
  }
  return `creation-${Date.now().toString(36)}-${Math.random()
    .toString(36)
    .slice(2, 10)}`;
}

function readCreation(raw: unknown): MascotCreation | null {
  if (typeof raw !== "object" || raw === null) return null;
  const record = raw as Record<string, unknown>;
  const parsed = parseMascot(record.avatar);
  if (!parsed || parsed.type !== "avatar") return null;
  const id =
    typeof record.id === "string" && record.id.trim().length > 0
      ? record.id
      : createCreationId();
  const createdAt =
    typeof record.createdAt === "number" &&
    Number.isFinite(record.createdAt)
      ? record.createdAt
      : Date.now();
  return { id, createdAt, avatar: parsed };
}

/** Reads saved creations, skipping anything corrupt, duplicate or over the cap. */
export function loadMascotCreations(): MascotCreation[] {
  const stored = readLocalStorage(MASCOT_CREATIONS_STORAGE_KEY);
  if (!stored) return [];
  let parsed: unknown;
  try {
    parsed = JSON.parse(stored);
  } catch {
    return [];
  }
  if (!Array.isArray(parsed)) return [];

  const result: MascotCreation[] = [];
  for (const item of parsed) {
    if (result.length >= MASCOT_CREATIONS_MAX) break;
    const creation = readCreation(item);
    if (!creation) continue;
    if (result.some((existing) => avatarsEqual(existing.avatar, creation.avatar))) {
      continue;
    }
    result.push(creation);
  }
  return result;
}

/** Persists creations (capped at 20). Returns false when storage is unavailable. */
export function saveMascotCreations(list: readonly MascotCreation[]): boolean {
  try {
    return writeLocalStorage(
      MASCOT_CREATIONS_STORAGE_KEY,
      JSON.stringify(list.slice(0, MASCOT_CREATIONS_MAX))
    );
  } catch {
    return false;
  }
}

/** Returns a new list with `avatar` moved/added to the front and capped at 20. */
export function addMascotCreation(
  list: readonly MascotCreation[],
  avatar: MascotAvatar
): MascotCreation[] {
  const withoutSame = list.filter(
    (creation) => !avatarsEqual(creation.avatar, avatar)
  );
  return [
    { id: createCreationId(), createdAt: Date.now(), avatar },
    ...withoutSame,
  ].slice(0, MASCOT_CREATIONS_MAX);
}

export function removeMascotCreation(
  list: readonly MascotCreation[],
  id: string
): MascotCreation[] {
  return list.filter((creation) => creation.id !== id);
}
