"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { format } from "date-fns";
import { AlarmClock, BellRing, CalendarOff } from "lucide-react";
import {
  readLocalStorage,
  removeLocalStorage,
  writeLocalStorage,
} from "@/lib/storage";
import { OFFICE_END_HOUR, OFFICE_START_HOUR } from "@/lib/time";
import { TIMER_CHANGED_EVENT } from "./TabStatus";

interface ReminderPrefs {
  enabled: boolean;
  snoozeUntil: number | null;
  offForDay: string | null;
  lastNotifiedAt: number | null;
}

type ReminderPermission = "unknown" | "unsupported" | NotificationPermission;

const STORAGE_KEY = "worklog-idle-reminder";
const LOCK_KEY = "worklog-idle-reminder-lock";
const LOCK_NAME = "worklog-idle-reminder";
const NOTIFICATION_TAG = "worklog-idle-reminder";

/**
 * How long Worklog must be idle before "Nothing is running" is shown. Also
 * used as the minimum gap between repeated reminders.
 */
const IDLE_THRESHOLD_MS = 30 * 60 * 1000;
const CHECK_INTERVAL_MS = 30 * 1000;

const SNOOZE_MS = 60 * 60 * 1000;
const LOCK_TTL_MS = 15 * 1000;
const LOCK_CLAIM_WAIT_MS = 60;
const FETCH_TIMEOUT_MS = 10 * 1000;

const DEFAULT_PREFS: ReminderPrefs = {
  enabled: false,
  snoozeUntil: null,
  offForDay: null,
  lastNotifiedAt: null,
};

const NOTE_TEXT = "Works only while Worklog is open in a browser tab.";
const UNSUPPORTED_MESSAGE =
  "This browser doesn't support notifications, so reminders can't be sent here.";
const BLOCKED_MESSAGE =
  "Notifications are blocked for this site. Allow them in your browser's site settings, then turn the reminder on again.";
const NOT_ALLOWED_MESSAGE =
  "Notifications weren't allowed. Allow them in your browser's site settings, then turn the reminder on again.";
const SHOW_FAILED_MESSAGE =
  "This browser couldn't show a notification. Check your notification settings and try again.";

const NOTIFICATION_TITLE = "Nothing is running";

function idleThresholdLabel(ms: number): string {
  const minutes = Math.round(ms / 60000);
  if (minutes >= 1 && Math.abs(ms - minutes * 60000) < 1000) {
    return `${minutes} minute${minutes === 1 ? "" : "s"}`;
  }
  return `${Math.max(1, Math.round(ms / 1000))} seconds`;
}

const NOTIFICATION_BODY = `No timer has been running for ${idleThresholdLabel(
  IDLE_THRESHOLD_MS
)}. Start a timer to keep your worklog up to date.`;

function getNotificationApi(): typeof Notification | null {
  if (typeof window === "undefined") return null;
  if (typeof Notification === "undefined" || !Notification) return null;
  return Notification;
}

function localDayKey(ms: number): string {
  const d = new Date(ms);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
    d.getDate()
  ).padStart(2, "0")}`;
}

function officeStartForDay(ms: number): number {
  const d = new Date(ms);
  d.setHours(OFFICE_START_HOUR, 0, 0, 0);
  return d.getTime();
}

function isWithinOfficeHours(ms: number): boolean {
  const d = new Date(ms);
  const day = d.getDay();
  if (day < 1 || day > 5) return false;
  const hour = d.getHours();
  return hour >= OFFICE_START_HOUR && hour < OFFICE_END_HOUR;
}

function readReminderPrefs(): ReminderPrefs | null {
  const raw = readLocalStorage(STORAGE_KEY);
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Partial<
      Record<keyof ReminderPrefs, unknown>
    > | null;
    if (!parsed || typeof parsed !== "object") return null;
    return {
      enabled: parsed.enabled === true,
      snoozeUntil:
        typeof parsed.snoozeUntil === "number" &&
        Number.isFinite(parsed.snoozeUntil)
          ? parsed.snoozeUntil
          : null,
      offForDay:
        typeof parsed.offForDay === "string" &&
        /^\d{4}-\d{2}-\d{2}$/.test(parsed.offForDay)
          ? parsed.offForDay
          : null,
      lastNotifiedAt:
        typeof parsed.lastNotifiedAt === "number" &&
        Number.isFinite(parsed.lastNotifiedAt)
          ? parsed.lastNotifiedAt
          : null,
    };
  } catch {
    return null;
  }
}

function writeReminderPrefs(prefs: ReminderPrefs): void {
  writeLocalStorage(STORAGE_KEY, JSON.stringify(prefs));
}

/**
 * True when the reminder is enabled, it is a weekday inside office hours,
 * the user has not snoozed or turned it off for today, and enough time has
 * passed since the later of today's office start, the last session end, and
 * the previous reminder.
 */
function canAttemptReminder(
  prefs: ReminderPrefs,
  now: number,
  lastEndedAt: number | null = null
): boolean {
  if (!prefs.enabled) return false;
  if (!isWithinOfficeHours(now)) return false;
  if (prefs.offForDay === localDayKey(now)) return false;
  if (prefs.snoozeUntil !== null && now < prefs.snoozeUntil) return false;

  const base = Math.max(
    officeStartForDay(now),
    prefs.lastNotifiedAt ?? 0,
    lastEndedAt ?? 0
  );
  return now >= base + IDLE_THRESHOLD_MS;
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

interface ServerIdleState {
  lastEndedAt: number | null;
}

/**
 * Returns null when the check cannot be trusted (request failed or a timer is
 * running). Otherwise returns the latest ended_at from the start of yesterday
 * through now, so cross-midnight sessions are included.
 */
async function fetchServerIdleState(
  now: number
): Promise<ServerIdleState | null> {
  try {
    const rangeStart = new Date(now);
    rangeStart.setDate(rangeStart.getDate() - 1);
    rangeStart.setHours(0, 0, 0, 0);

    const params = new URLSearchParams({
      startUtc: rangeStart.toISOString(),
      endUtc: new Date(now).toISOString(),
    });
    const entriesRes = await fetchWithTimeout(
      `/api/entries?${params.toString()}`
    );
    if (!entriesRes.ok) return null;
    const entriesData: unknown = await entriesRes.json().catch(() => null);
    if (!entriesData || typeof entriesData !== "object") return null;
    const entries = (entriesData as { entries?: unknown }).entries;
    if (!Array.isArray(entries)) return null;

    let lastEndedAt: number | null = null;
    for (const item of entries) {
      if (!item || typeof item !== "object") continue;
      const endedAt = (item as { ended_at?: unknown }).ended_at;
      if (typeof endedAt !== "string") continue;
      const endedMs = Date.parse(endedAt);
      if (!Number.isFinite(endedMs)) continue;
      if (lastEndedAt === null || endedMs > lastEndedAt) lastEndedAt = endedMs;
    }

    // Check for a running timer last, immediately before deciding to notify.
    const currentRes = await fetchWithTimeout("/api/timer/current");
    if (!currentRes.ok) return null;
    const currentData: unknown = await currentRes.json().catch(() => null);
    if (
      !currentData ||
      typeof currentData !== "object" ||
      !("entry" in currentData)
    ) {
      return null;
    }
    if ((currentData as { entry?: unknown }).entry) return null;

    return { lastEndedAt };
  } catch {
    return null;
  }
}

interface LockClaim {
  owner: string;
  expiresAt: number;
}

function readLockClaim(): LockClaim | null {
  const raw = readLocalStorage(LOCK_KEY);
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

/**
 * Best-effort fallback for browsers without the Web Locks API. The shared
 * lastNotifiedAt value re-read inside the task still prevents most duplicates.
 */
async function withStorageClaimLock(task: () => Promise<void>): Promise<void> {
  const owner = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
  const now = Date.now();
  const existing = readLockClaim();
  if (existing && existing.expiresAt > now) return;

  const claimed = writeLocalStorage(
    LOCK_KEY,
    JSON.stringify({ owner, expiresAt: now + LOCK_TTL_MS })
  );
  if (!claimed) {
    // Storage is unavailable, so cross-tab coordination is not possible.
    await task().catch(() => {});
    return;
  }

  await new Promise((resolve) => setTimeout(resolve, LOCK_CLAIM_WAIT_MS));
  const check = readLockClaim();
  if (!check || check.owner !== owner) return;

  try {
    await task();
  } catch {
    // Skip this cycle.
  } finally {
    const current = readLockClaim();
    if (current && current.owner === owner) removeLocalStorage(LOCK_KEY);
  }
}

/**
 * Runs the task in at most one tab at a time so open tabs never show the
 * same reminder twice.
 */
async function withReminderLock(task: () => Promise<void>): Promise<void> {
  const locks = typeof navigator !== "undefined" ? navigator.locks : undefined;
  if (locks && typeof locks.request === "function") {
    try {
      await locks.request(LOCK_NAME, { ifAvailable: true }, async (lock) => {
        if (!lock) return;
        try {
          await task();
        } catch {
          // Skip this cycle.
        }
      });
      return;
    } catch {
      // Web Locks failed (for example in a sandboxed frame); use the fallback.
    }
  }
  await withStorageClaimLock(task);
}

export function NothingRunningReminder() {
  const [hydrated, setHydrated] = useState(false);
  const [prefs, setPrefs] = useState<ReminderPrefs>(DEFAULT_PREFS);
  const prefsRef = useRef<ReminderPrefs>(DEFAULT_PREFS);
  const [permission, setPermission] = useState<ReminderPermission>("unknown");
  const [message, setMessage] = useState<string | null>(null);
  const [requesting, setRequesting] = useState(false);
  const [nowMs, setNowMs] = useState(0);
  const checkingRef = useRef(false);

  const applyPrefs = useCallback((next: ReminderPrefs) => {
    // Drop an expired "off for today" marker as soon as state is written.
    const normalized: ReminderPrefs =
      next.offForDay !== null && next.offForDay !== localDayKey(Date.now())
        ? { ...next, offForDay: null }
        : next;
    prefsRef.current = normalized;
    setPrefs(normalized);
    writeReminderPrefs(normalized);
  }, []);

  // Load the shared state once on mount and reconcile it with the current
  // notification permission. Permission is never requested here.
  useEffect(() => {
    const api = getNotificationApi();
    const currentPermission: ReminderPermission = api
      ? api.permission
      : "unsupported";
    setPermission(currentPermission);
    setNowMs(Date.now());

    const stored = readReminderPrefs();
    if (stored) {
      prefsRef.current = stored;
      setPrefs(stored);
      if (stored.enabled && currentPermission !== "granted") {
        applyPrefs({
          ...stored,
          enabled: false,
          snoozeUntil: null,
          offForDay: null,
        });
        setMessage(
          currentPermission === "unsupported"
            ? UNSUPPORTED_MESSAGE
            : currentPermission === "denied"
              ? BLOCKED_MESSAGE
              : NOT_ALLOWED_MESSAGE
        );
      }
    }
    setHydrated(true);
  }, [applyPrefs]);

  const refreshPermission = useCallback(() => {
    const api = getNotificationApi();
    const next: ReminderPermission = api ? api.permission : "unsupported";
    setPermission(next);

    const current = prefsRef.current;
    if (!current.enabled || next === "granted") return;

    applyPrefs({
      ...current,
      enabled: false,
      snoozeUntil: null,
      offForDay: null,
    });
    setMessage(
      next === "unsupported"
        ? UNSUPPORTED_MESSAGE
        : next === "denied"
          ? BLOCKED_MESSAGE
          : NOT_ALLOWED_MESSAGE
    );
  }, [applyPrefs]);

  const runCheck = useCallback(async () => {
    if (checkingRef.current) return;
    const api = getNotificationApi();
    if (!api || api.permission !== "granted") return;
    if (!canAttemptReminder(prefsRef.current, Date.now())) return;

    checkingRef.current = true;
    try {
      await withReminderLock(async () => {
        // Re-read shared state inside the lock so tabs never notify twice.
        const stored = readReminderPrefs();
        if (stored) {
          prefsRef.current = stored;
          setPrefs(stored);
        }
        const lockNow = Date.now();
        const current = prefsRef.current;
        if (api.permission !== "granted") return;
        if (!canAttemptReminder(current, lockNow)) return;

        const serverState = await fetchServerIdleState(lockNow);
        if (!serverState) return;

        const after = Date.now();
        const latestStored = readReminderPrefs();
        const latest = latestStored ?? current;
        prefsRef.current = latest;
        if (latestStored) setPrefs(latestStored);
        if (api.permission !== "granted") return;
        if (!canAttemptReminder(latest, after, serverState.lastEndedAt)) {
          return;
        }

        try {
          const notification = new api(NOTIFICATION_TITLE, {
            body: NOTIFICATION_BODY,
            icon: "/icon.svg",
            tag: NOTIFICATION_TAG,
          });
          notification.onclick = (event) => {
            event.preventDefault();
            window.focus();
            notification.close();
          };
        } catch {
          setMessage(SHOW_FAILED_MESSAGE);
          return;
        }

        setMessage((prev) => (prev === SHOW_FAILED_MESSAGE ? null : prev));
        applyPrefs({ ...latest, lastNotifiedAt: after });
      });
    } catch {
      // Skip this cycle if anything fails.
    } finally {
      checkingRef.current = false;
    }
  }, [applyPrefs]);

  // Schedule checks and keep the bar in sync with other tabs and timer actions.
  useEffect(() => {
    if (!hydrated) return;

    const tick = () => {
      setNowMs(Date.now());
      void runCheck();
    };

    tick();
    const intervalId = window.setInterval(tick, CHECK_INTERVAL_MS);

    const handleFocus = () => {
      refreshPermission();
      tick();
    };
    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        refreshPermission();
        tick();
      }
    };
    const handleTimerChanged = () => {
      tick();
    };
    const handleStorage = (event: StorageEvent) => {
      if (event.key !== null && event.key !== STORAGE_KEY) return;
      const next = readReminderPrefs() ?? DEFAULT_PREFS;
      prefsRef.current = next;
      setPrefs(next);
      setNowMs(Date.now());
      if (next.enabled) void runCheck();
    };

    window.addEventListener("focus", handleFocus);
    document.addEventListener("visibilitychange", handleVisibilityChange);
    window.addEventListener(TIMER_CHANGED_EVENT, handleTimerChanged);
    window.addEventListener("storage", handleStorage);

    return () => {
      window.clearInterval(intervalId);
      window.removeEventListener("focus", handleFocus);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener(TIMER_CHANGED_EVENT, handleTimerChanged);
      window.removeEventListener("storage", handleStorage);
    };
  }, [hydrated, runCheck, refreshPermission]);

  const handleToggle = async () => {
    if (requesting) return;
    const current = prefsRef.current;

    if (current.enabled) {
      applyPrefs({
        ...current,
        enabled: false,
        snoozeUntil: null,
        offForDay: null,
      });
      setMessage(null);
      return;
    }

    const api = getNotificationApi();
    if (!api) {
      setPermission("unsupported");
      setMessage(UNSUPPORTED_MESSAGE);
      return;
    }

    // Ask for permission only when the user turns the reminder on.
    let nextPermission: NotificationPermission = api.permission;
    if (nextPermission === "default") {
      setRequesting(true);
      setMessage(null);
      try {
        nextPermission = await api.requestPermission();
      } catch {
        nextPermission = api.permission;
      } finally {
        setRequesting(false);
      }
    }
    setPermission(nextPermission);

    if (nextPermission !== "granted") {
      setMessage(
        nextPermission === "denied" ? BLOCKED_MESSAGE : NOT_ALLOWED_MESSAGE
      );
      return;
    }

    setMessage(null);
    applyPrefs({
      ...prefsRef.current,
      enabled: true,
      snoozeUntil: null,
      offForDay: null,
    });
    setNowMs(Date.now());
    void runCheck();
  };

  const handleSnooze = () => {
    const current = prefsRef.current;
    if (!current.enabled) return;
    const now = Date.now();
    applyPrefs({ ...current, snoozeUntil: now + SNOOZE_MS });
    setNowMs(now);
  };

  const handleOffForToday = () => {
    const current = prefsRef.current;
    if (!current.enabled) return;
    const now = Date.now();
    applyPrefs({
      ...current,
      offForDay: localDayKey(now),
      snoozeUntil: null,
    });
    setNowMs(now);
  };

  const effectiveOn = hydrated && prefs.enabled && permission === "granted";
  const todayKey = localDayKey(nowMs || Date.now());
  const offForTodayActive = hydrated && prefs.offForDay === todayKey;
  const snoozedUntil =
    hydrated && prefs.snoozeUntil !== null && prefs.snoozeUntil > nowMs
      ? prefs.snoozeUntil
      : null;
  const snoozeDisabled = !effectiveOn || offForTodayActive;
  const offTodayDisabled = !effectiveOn || offForTodayActive;

  return (
    <section
      aria-label="Idle timer reminder"
      className="border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900"
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-2 flex flex-col gap-1.5">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <div className="flex items-center gap-2 min-w-0">
            <BellRing
              className="w-4 h-4 shrink-0 text-emerald-600 dark:text-emerald-400"
              aria-hidden="true"
            />
            <span
              id="idle-reminder-label"
              className="text-xs font-medium text-slate-700 dark:text-slate-200"
            >
              Remind me when nothing is running
            </span>
            <button
              type="button"
              role="switch"
              aria-checked={effectiveOn}
              aria-labelledby="idle-reminder-label"
              aria-describedby="idle-reminder-note"
              onClick={handleToggle}
              disabled={!hydrated || requesting}
              className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full border transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                effectiveOn
                  ? "border-emerald-600 bg-emerald-600 dark:border-emerald-500 dark:bg-emerald-500"
                  : "border-slate-300 bg-slate-200 dark:border-slate-600 dark:bg-slate-700"
              }`}
            >
              <span
                aria-hidden="true"
                className={`inline-block h-3.5 w-3.5 rounded-full bg-white shadow-sm transition-transform ${
                  effectiveOn ? "translate-x-[18px]" : "translate-x-[2px]"
                }`}
              />
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-x-2 gap-y-1.5">
            <button
              type="button"
              onClick={handleSnooze}
              disabled={snoozeDisabled}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2 py-1 text-[11px] font-medium text-slate-700 dark:text-slate-200 hover:border-slate-300 dark:hover:border-slate-600 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer transition-colors"
            >
              <AlarmClock className="w-3 h-3" aria-hidden="true" />
              Snooze 1 hour
            </button>
            <button
              type="button"
              onClick={handleOffForToday}
              disabled={offTodayDisabled}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2 py-1 text-[11px] font-medium text-slate-700 dark:text-slate-200 hover:border-slate-300 dark:hover:border-slate-600 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer transition-colors"
            >
              <CalendarOff className="w-3 h-3" aria-hidden="true" />
              Off for today
            </button>
            {snoozedUntil !== null && (
              <span className="text-[11px] font-medium text-amber-700 dark:text-amber-300">
                Snoozed until {format(new Date(snoozedUntil), "HH:mm")}
              </span>
            )}
            {offForTodayActive && (
              <span className="text-[11px] font-medium text-slate-600 dark:text-slate-300">
                Reminders are off for today
              </span>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <p
            id="idle-reminder-note"
            className="text-[11px] text-slate-500 dark:text-slate-400"
          >
            {NOTE_TEXT}
          </p>
          <div aria-live="polite" className="min-w-0">
            {message && (
              <p className="text-[11px] font-medium text-amber-700 dark:text-amber-300">
                {message}
              </p>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
