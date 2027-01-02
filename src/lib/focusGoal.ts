import {
  readLocalStorage,
  removeLocalStorage,
  writeLocalStorage,
} from "@/lib/storage";

export type FocusGoalMinutes = 25 | 50;

export interface StoredFocusGoal {
  entryId: number;
  minutes: FocusGoalMinutes;
  reached: boolean;
}

export const FOCUS_GOAL_STORAGE_KEY = "worklog-focus-goal";

export const FOCUS_GOAL_OPTIONS: Array<{
  value: FocusGoalMinutes | null;
  label: string;
}> = [
  { value: null, label: "No goal" },
  { value: 25, label: "25 min" },
  { value: 50, label: "50 min" },
];

export function isFocusGoalMinutes(value: unknown): value is FocusGoalMinutes {
  return value === 25 || value === 50;
}

export function readStoredFocusGoal(): StoredFocusGoal | null {
  const raw = readLocalStorage(FOCUS_GOAL_STORAGE_KEY);
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as {
      entryId?: unknown;
      minutes?: unknown;
      reached?: unknown;
    };
    const entryId = Number(parsed.entryId);
    if (
      Number.isInteger(entryId) &&
      entryId > 0 &&
      isFocusGoalMinutes(parsed.minutes)
    ) {
      return {
        entryId,
        minutes: parsed.minutes,
        reached: parsed.reached === true,
      };
    }
  } catch {
    // Fall through and remove invalid data.
  }
  removeLocalStorage(FOCUS_GOAL_STORAGE_KEY);
  return null;
}

export function writeStoredFocusGoal(goal: StoredFocusGoal): void {
  writeLocalStorage(FOCUS_GOAL_STORAGE_KEY, JSON.stringify(goal));
}
