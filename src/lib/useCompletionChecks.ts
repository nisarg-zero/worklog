"use client";

import { useEffect } from "react";
import { endOfWeek, format, startOfWeek } from "date-fns";
import { TIMER_CHANGED_EVENT } from "@/components/TabStatus";
import {
  FOCUS_GOAL_STORAGE_KEY,
  readStoredFocusGoal,
} from "@/lib/focusGoal";
import {
  dispatchCelebration,
  isFocusGoalCelebrated,
  markFocusGoalCelebrated,
  pickFocusCelebrationMessage,
  pickProjectCelebrationMessage,
  readWeeklyGoalCelebrationState,
  withCelebrationLock,
  writeWeeklyGoalCelebrationState,
  type WeeklyGoalCelebrationState,
} from "@/lib/celebrations";
import { showFocusGoalNotification } from "@/lib/notifications";

const TIMER_POLL_MS = 15 * 1000;
const FOCUS_TICK_MS = 1000;
const WEEKLY_POLL_MS = 30 * 1000;
const FETCH_TIMEOUT_MS = 10 * 1000;
const KEPT_WEEKS = 12;

interface RunningEntry {
  id: number;
  startedAtMs: number;
}

interface WeeklyGoalItem {
  projectId: number;
  projectName: string;
  goalHours: number;
  reached: boolean;
}

async function fetchWithTimeout(url: string): Promise<Response> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
  try {
    return await fetch(url, { cache: "no-store", signal: controller.signal });
  } finally {
    clearTimeout(timeoutId);
  }
}

/**
 * Returns null when no timer is running, undefined when the response cannot be
 * trusted (failed request or unexpected shape).
 */
function parseCurrentTimerResponse(
  data: unknown
): RunningEntry | null | undefined {
  if (!data || typeof data !== "object" || !("entry" in data)) {
    return undefined;
  }
  const entry = (data as { entry?: unknown }).entry;
  if (entry === null) return null;
  if (!entry || typeof entry !== "object") return undefined;
  const record = entry as {
    id?: unknown;
    started_at?: unknown;
    ended_at?: unknown;
  };
  const id = Number(record.id);
  if (!Number.isInteger(id) || id <= 0) return undefined;
  if (record.ended_at !== null && record.ended_at !== undefined) return null;
  if (typeof record.started_at !== "string") return undefined;
  const startedAtMs = Date.parse(record.started_at);
  if (!Number.isFinite(startedAtMs)) return undefined;
  return { id, startedAtMs };
}

async function fetchRunningEntry(): Promise<RunningEntry | null | undefined> {
  try {
    const res = await fetchWithTimeout("/api/timer/current");
    if (!res.ok) return undefined;
    const data: unknown = await res.json().catch(() => undefined);
    return parseCurrentTimerResponse(data);
  } catch {
    return undefined;
  }
}

function parseWeeklyGoalsResponse(data: unknown): WeeklyGoalItem[] | null {
  if (!data || typeof data !== "object") return null;
  const rawGoals = (data as { weeklyGoals?: unknown }).weeklyGoals;
  if (!Array.isArray(rawGoals)) return null;
  const goals: WeeklyGoalItem[] = [];
  for (const item of rawGoals) {
    if (!item || typeof item !== "object") continue;
    const record = item as {
      projectId?: unknown;
      projectName?: unknown;
      goalHours?: unknown;
      reached?: unknown;
    };
    const projectId = Number(record.projectId);
    const goalHours = Number(record.goalHours);
    const projectName =
      typeof record.projectName === "string" ? record.projectName.trim() : "";
    if (
      !Number.isInteger(projectId) ||
      projectId <= 0 ||
      !projectName ||
      !Number.isFinite(goalHours) ||
      goalHours <= 0
    ) {
      continue;
    }
    goals.push({
      projectId,
      projectName,
      goalHours,
      reached: record.reached === true,
    });
  }
  return goals;
}

interface WeekContext {
  weekKey: string;
  weekStartUtc: string;
  weekEndUtc: string;
  tz: string;
}

function getWeekContext(now: Date): WeekContext {
  const weekStart = startOfWeek(now, { weekStartsOn: 1 });
  const weekEnd = endOfWeek(now, { weekStartsOn: 1 });
  let tz = "UTC";
  try {
    tz = Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
  } catch {
    tz = "UTC";
  }
  return {
    weekKey: format(weekStart, "yyyy-MM-dd"),
    weekStartUtc: weekStart.toISOString(),
    weekEndUtc: weekEnd.toISOString(),
    tz,
  };
}

function pruneWeeklyWeeks(
  weeks: Record<string, number[]>,
  currentWeekKey: string
): Record<string, number[]> {
  const keys = Object.keys(weeks).sort().reverse().slice(0, KEPT_WEEKS);
  if (!keys.includes(currentWeekKey)) keys.unshift(currentWeekKey);
  const pruned: Record<string, number[]> = {};
  for (const key of keys) {
    if (weeks[key]) pruned[key] = weeks[key];
  }
  return pruned;
}

async function fetchWeeklyGoals(
  week: WeekContext
): Promise<WeeklyGoalItem[] | null> {
  try {
    const params = new URLSearchParams({
      days: "1",
      tz: week.tz,
      weekStartUtc: week.weekStartUtc,
      weekEndUtc: week.weekEndUtc,
    });
    const res = await fetchWithTimeout(
      `/api/analytics?${params.toString()}`
    );
    if (!res.ok) return null;
    const data: unknown = await res.json().catch(() => undefined);
    return parseWeeklyGoalsResponse(data);
  } catch {
    return null;
  }
}

/**
 * Runs focus-goal completion checks from AppShell on every page. Celebration
 * is tied to the running entry's start time and recorded per entry id so it
 * happens once across reloads and open tabs. The timer is never modified.
 */
export function useCompletionChecks(): void {
  useEffect(() => {
    let disposed = false;
    let focusCheckInFlight = false;
    let weeklyCheckInFlight = false;
    let refreshingTimer = false;
    let runningEntry: RunningEntry | null = null;
    let weeklyStateFallback: WeeklyGoalCelebrationState | null = null;
    const celebratedThisSession = new Set<number>();

    const refreshTimer = async () => {
      if (disposed || refreshingTimer) return;
      refreshingTimer = true;
      try {
        const result = await fetchRunningEntry();
        if (disposed) return;
        if (result !== undefined) runningEntry = result;
      } finally {
        refreshingTimer = false;
      }
    };

    const checkFocusGoal = async () => {
      if (disposed || focusCheckInFlight) return;
      const running = runningEntry;
      if (!running) return;

      const goal = readStoredFocusGoal();
      if (!goal || goal.entryId !== running.id) return;
      if (
        celebratedThisSession.has(running.id) ||
        isFocusGoalCelebrated(running.id)
      ) {
        return;
      }
      if (Date.now() - running.startedAtMs < goal.minutes * 60 * 1000) return;

      focusCheckInFlight = true;
      try {
        // Confirm the same entry is still running before celebrating.
        const latest = await fetchRunningEntry();
        if (disposed) return;
        if (latest !== undefined) runningEntry = latest;
        if (!latest || latest.id !== running.id) return;
        if (Date.now() - latest.startedAtMs < goal.minutes * 60 * 1000) return;

        await withCelebrationLock("focus", async () => {
          if (disposed) return;
          const currentGoal = readStoredFocusGoal();
          if (!currentGoal || currentGoal.entryId !== latest.id) return;
          if (
            Date.now() - latest.startedAtMs <
            currentGoal.minutes * 60 * 1000
          ) {
            return;
          }
          if (
            celebratedThisSession.has(latest.id) ||
            isFocusGoalCelebrated(latest.id)
          ) {
            return;
          }

          celebratedThisSession.add(latest.id);
          markFocusGoalCelebrated(latest.id);
          const message = pickFocusCelebrationMessage(currentGoal.minutes);
          // A blocked or failed notification must never suppress the in-app
          // celebration.
          showFocusGoalNotification(message);
          dispatchCelebration({
            id: `focus-${latest.id}`,
            kind: "focus",
            message,
          });
        });
      } finally {
        focusCheckInFlight = false;
      }
    };

    const checkWeeklyGoals = async () => {
      if (disposed || weeklyCheckInFlight) return;
      weeklyCheckInFlight = true;
      const week = getWeekContext(new Date());
      try {
        const goals = await fetchWeeklyGoals(week);
        if (disposed || !goals) return;

        const reached = goals.filter(
          (goal) => goal.goalHours > 0 && goal.reached
        );

        await withCelebrationLock("weekly", async () => {
          if (disposed) return;

          const stored = readWeeklyGoalCelebrationState();
          const state: WeeklyGoalCelebrationState =
            stored && stored.initialized
              ? stored
              : weeklyStateFallback ?? { initialized: false, weeks: {} };

          const persist = (next: WeeklyGoalCelebrationState) => {
            weeklyStateFallback = next;
            writeWeeklyGoalCelebrationState(next);
          };

          if (!state.initialized) {
            // First load of this feature: remember goals that are already
            // reached so they are never replayed.
            persist({
              initialized: true,
              weeks: pruneWeeklyWeeks(
                {
                  ...state.weeks,
                  [week.weekKey]: reached.map((goal) => goal.projectId),
                },
                week.weekKey
              ),
            });
            return;
          }

          const celebratedForWeek = new Set(state.weeks[week.weekKey] ?? []);
          const newlyReached = reached.filter(
            (goal) => !celebratedForWeek.has(goal.projectId)
          );
          if (newlyReached.length === 0) return;

          persist({
            initialized: true,
            weeks: pruneWeeklyWeeks(
              {
                ...state.weeks,
                [week.weekKey]: [
                  ...celebratedForWeek,
                  ...newlyReached.map((goal) => goal.projectId),
                ],
              },
              week.weekKey
            ),
          });

          for (const goal of newlyReached) {
            dispatchCelebration({
              id: `project-${week.weekKey}-${goal.projectId}`,
              kind: "project",
              message: pickProjectCelebrationMessage(goal.projectName),
            });
          }
        });
      } finally {
        weeklyCheckInFlight = false;
      }
    };

    void refreshTimer();
    void checkWeeklyGoals();

    const timerPollId = window.setInterval(() => {
      void refreshTimer();
    }, TIMER_POLL_MS);
    const focusTickId = window.setInterval(() => {
      void checkFocusGoal();
    }, FOCUS_TICK_MS);
    const weeklyPollId = window.setInterval(() => {
      void checkWeeklyGoals();
    }, WEEKLY_POLL_MS);

    const handleFocus = () => {
      void refreshTimer();
      void checkWeeklyGoals();
    };
    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        void refreshTimer();
        void checkWeeklyGoals();
      }
    };
    const handleTimerChanged = () => {
      void refreshTimer();
      void checkWeeklyGoals();
    };
    const handleStorage = (event: StorageEvent) => {
      if (event.key !== null && event.key !== FOCUS_GOAL_STORAGE_KEY) return;
      void refreshTimer();
    };

    window.addEventListener("focus", handleFocus);
    document.addEventListener("visibilitychange", handleVisibilityChange);
    window.addEventListener(TIMER_CHANGED_EVENT, handleTimerChanged);
    window.addEventListener("storage", handleStorage);

    return () => {
      disposed = true;
      window.clearInterval(timerPollId);
      window.clearInterval(focusTickId);
      window.clearInterval(weeklyPollId);
      window.removeEventListener("focus", handleFocus);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener(TIMER_CHANGED_EVENT, handleTimerChanged);
      window.removeEventListener("storage", handleStorage);
    };
  }, []);
}
