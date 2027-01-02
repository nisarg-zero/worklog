import { readLocalStorage, removeLocalStorage, writeLocalStorage } from "@/lib/storage";

export const CELEBRATION_EVENT = "worklog:celebrate";
export const CELEBRATION_CARD_MS = 10000;

export type CelebrationKind = "focus" | "project" | "custom";

export interface CelebrationPayload {
  id: string;
  kind: CelebrationKind;
  message: string;
}

export interface CelebrationInput {
  id?: string;
  kind?: CelebrationKind;
  message: string;
}

const FOCUS_CELEBRATED_STORAGE_KEY = "worklog-focus-celebrations";
const WEEKLY_GOAL_STORAGE_KEY = "worklog-weekly-goal-celebrations";
const CELEBRATION_LOCK_TTL_MS = 15 * 1000;
const CELEBRATION_LOCK_WAIT_MS = 60;
const FOCUS_CELEBRATED_MAX_AGE_MS = 30 * 24 * 60 * 60 * 1000;
const FOCUS_CELEBRATED_MAX_ENTRIES = 150;

function minuteUnit(minutes: number): string {
  return minutes === 1 ? "minute" : "minutes";
}

const FOCUS_MESSAGE_TEMPLATES: Array<(minutes: number) => string> = [
  (minutes) => `${minutes} focused ${minuteUnit(minutes)}. Well done!`,
  (minutes) => `${minutes} ${minuteUnit(minutes)} of focus. Nice work!`,
  (minutes) =>
    `You stayed with it for ${minutes} ${minuteUnit(minutes)}. Great job!`,
  (minutes) =>
    `${minutes} focused ${minuteUnit(minutes)} in the books. Lovely work!`,
  (minutes) =>
    `That's ${minutes} ${minuteUnit(minutes)} of steady focus. Be proud of that.`,
  (minutes) =>
    `Focus goal reached — ${minutes} ${minuteUnit(minutes)}. Great work!`,
  (minutes) =>
    `You gave this ${minutes} ${minuteUnit(minutes)} of real focus. Nice one!`,
  (minutes) =>
    `${minutes} ${minuteUnit(minutes)} of focus complete. Wonderful!`,
  (minutes) =>
    `That's ${minutes} focused ${minuteUnit(minutes)}. Take a moment to enjoy it.`,
];

const PROJECT_MESSAGE_TEMPLATES: Array<(project: string) => string> = [
  (project) => `${project} reached its weekly goal. Great work!`,
  (project) => `Weekly goal complete for ${project}. Well done!`,
  (project) => `${project} hit 100% of its weekly goal. Nice work!`,
  (project) => `You reached this week's goal for ${project}. Lovely work!`,
  (project) => `${project} made its weekly target. Celebrating that!`,
  (project) => `Weekly goal reached for ${project}. Great job!`,
  (project) => `${project} is at 100% for the week. Wonderful!`,
  (project) => `That's the weekly goal for ${project} in the books. Well done!`,
];

function pickTemplate<T>(
  templates: Array<(value: T) => string>,
  value: T,
  random: () => number
): string {
  const index = Math.min(
    templates.length - 1,
    Math.max(0, Math.floor(random() * templates.length))
  );
  return templates[index](value);
}

export function pickFocusCelebrationMessage(
  minutes: number,
  random: () => number = Math.random
): string {
  return pickTemplate(FOCUS_MESSAGE_TEMPLATES, minutes, random);
}

export function pickProjectCelebrationMessage(
  projectName: string,
  random: () => number = Math.random
): string {
  return pickTemplate(PROJECT_MESSAGE_TEMPLATES, projectName, random);
}

export interface WeeklyGoalCelebrationState {
  initialized: boolean;
  weeks: Record<string, number[]>;
}

export function readWeeklyGoalCelebrationState(): WeeklyGoalCelebrationState | null {
  const raw = readLocalStorage(WEEKLY_GOAL_STORAGE_KEY);
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as {
      initialized?: unknown;
      weeks?: unknown;
    } | null;
    if (!parsed || typeof parsed !== "object") return null;
    if (parsed.initialized !== true) return null;
    if (!parsed.weeks || typeof parsed.weeks !== "object") return null;
    const weeks: Record<string, number[]> = {};
    for (const [weekKey, value] of Object.entries(
      parsed.weeks as Record<string, unknown>
    )) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(weekKey) || !Array.isArray(value)) {
        continue;
      }
      const ids: number[] = [];
      for (const item of value) {
        const id = Number(item);
        if (Number.isInteger(id) && id > 0 && !ids.includes(id)) {
          ids.push(id);
        }
      }
      weeks[weekKey] = ids;
    }
    return { initialized: true, weeks };
  } catch {
    return null;
  }
}

export function writeWeeklyGoalCelebrationState(
  state: WeeklyGoalCelebrationState
): void {
  writeLocalStorage(WEEKLY_GOAL_STORAGE_KEY, JSON.stringify(state));
}

interface FocusCelebrationState {
  entries: Record<string, number>;
}

function readFocusCelebrationState(): FocusCelebrationState {
  const raw = readLocalStorage(FOCUS_CELEBRATED_STORAGE_KEY);
  if (!raw) return { entries: {} };
  try {
    const parsed = JSON.parse(raw) as { entries?: unknown } | null;
    if (!parsed || typeof parsed !== "object") return { entries: {} };
    const rawEntries = (parsed as { entries?: unknown }).entries;
    if (!rawEntries || typeof rawEntries !== "object") return { entries: {} };
    const entries: Record<string, number> = {};
    for (const [key, value] of Object.entries(
      rawEntries as Record<string, unknown>
    )) {
      if (
        /^\d+$/.test(key) &&
        typeof value === "number" &&
        Number.isFinite(value) &&
        value > 0
      ) {
        entries[key] = value;
      }
    }
    return { entries };
  } catch {
    return { entries: {} };
  }
}

export function isFocusGoalCelebrated(entryId: number): boolean {
  const { entries } = readFocusCelebrationState();
  return Object.prototype.hasOwnProperty.call(entries, String(entryId));
}

export function markFocusGoalCelebrated(entryId: number): void {
  const now = Date.now();
  const { entries } = readFocusCelebrationState();
  entries[String(entryId)] = now;

  const cutoff = now - FOCUS_CELEBRATED_MAX_AGE_MS;
  const kept = Object.entries(entries)
    .filter(([, timestamp]) => timestamp >= cutoff)
    .sort((a, b) => b[1] - a[1])
    .slice(0, FOCUS_CELEBRATED_MAX_ENTRIES);

  writeLocalStorage(
    FOCUS_CELEBRATED_STORAGE_KEY,
    JSON.stringify({ entries: Object.fromEntries(kept) })
  );
}

interface LockClaim {
  owner: string;
  expiresAt: number;
}

function readLockClaim(storageKey: string): LockClaim | null {
  const raw = readLocalStorage(storageKey);
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as { owner?: unknown; expiresAt?: unknown };
    if (
      typeof parsed.owner === "string" &&
      typeof parsed.expiresAt === "number"
    ) {
      return { owner: parsed.owner, expiresAt: parsed.expiresAt };
    }
  } catch {
    // Ignore a malformed claim.
  }
  return null;
}

async function withStorageClaimLock(
  storageKey: string,
  task: () => Promise<void>
): Promise<void> {
  const owner = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
  const now = Date.now();
  const existing = readLockClaim(storageKey);
  if (existing && existing.expiresAt > now) return;

  const claimed = writeLocalStorage(
    storageKey,
    JSON.stringify({ owner, expiresAt: now + CELEBRATION_LOCK_TTL_MS })
  );
  if (!claimed) {
    // Storage is unavailable, so cross-tab coordination is not possible.
    await task().catch(() => {});
    return;
  }

  await new Promise((resolve) => setTimeout(resolve, CELEBRATION_LOCK_WAIT_MS));
  const check = readLockClaim(storageKey);
  if (!check || check.owner !== owner) return;

  try {
    await task();
  } catch {
    // Skip this claim if anything fails.
  } finally {
    const current = readLockClaim(storageKey);
    if (current && current.owner === owner) removeLocalStorage(storageKey);
  }
}

/**
 * Runs a claim task in at most one tab at a time so celebrations and their
 * notifications are never duplicated across tabs. Each claim category gets
 * its own lock name and storage key.
 */
export async function withCelebrationLock(
  category: string,
  task: () => Promise<void>
): Promise<void> {
  const lockName = `worklog-celebration-claim:${category}`;
  const storageKey = `worklog-celebration-lock:${category}`;
  const locks = typeof navigator !== "undefined" ? navigator.locks : undefined;
  if (locks && typeof locks.request === "function") {
    try {
      await locks.request(lockName, { ifAvailable: true }, async (lock) => {
        if (!lock) return;
        try {
          await task();
        } catch {
          // Skip this claim if anything fails.
        }
      });
      return;
    } catch {
      // Web Locks failed; use the storage fallback.
    }
  }
  await withStorageClaimLock(storageKey, task);
}

export function dispatchCelebration(input: CelebrationInput): void {
  if (typeof window === "undefined") return;
  const message = input.message.trim();
  if (!message) return;
  const payload: CelebrationPayload = {
    id:
      input.id ??
      `celebration-${Date.now()}-${Math.random().toString(36).slice(2)}`,
    kind: input.kind ?? "custom",
    message,
  };
  window.dispatchEvent(
    new CustomEvent<CelebrationPayload>(CELEBRATION_EVENT, {
      detail: payload,
    })
  );
}
