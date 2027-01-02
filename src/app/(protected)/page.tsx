"use client";

import {
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useSearchParams } from "next/navigation";
import { addDays, format, subDays } from "date-fns";
import { ChevronLeft, ChevronRight, Download, Moon } from "lucide-react";
import { TimerBar, type TimerBarHandle } from "@/components/TimerBar";
import { TIMER_CHANGED_EVENT } from "@/components/TabStatus";
import { DayRibbon, type GapSelection } from "@/components/DayRibbon";
import {
  DailySummaryCards,
  type DaySummary,
} from "@/components/DailySummaryCards";
import { SessionTimeline } from "@/components/SessionTimeline";
import { SessionModal } from "@/components/SessionModal";
import {
  OFFICE_END_HOUR,
  OFFICE_START_HOUR,
  formatHoursMinutes,
  localDayToUtcRange,
} from "@/lib/time";
import type { ProjectDTO, TagDTO, TimeEntryDTO } from "@/db/queries";

const FORGOTTEN_SNOOZE_KEY = "worklog-forgotten-snooze";
const FORGOTTEN_SNOOZE_MS = 60 * 60 * 1000;

function resolveDateParam(
  raw: string | null,
  todayStr: string
): string | null {
  if (!raw || !/^\d{4}-\d{2}-\d{2}$/.test(raw)) return null;
  const [year, month, day] = raw.split("-").map(Number);
  const parsed = new Date(year, month - 1, day, 12);
  if (
    parsed.getFullYear() !== year ||
    parsed.getMonth() !== month - 1 ||
    parsed.getDate() !== day
  ) {
    return null;
  }
  if (raw > todayStr) return null;
  return raw;
}

const EMPTY_SUMMARY: DaySummary = {
  totalSeconds: 0,
  productiveSeconds: 0,
  overheadSeconds: 0,
  focusRatio: 0,
  byProject: [],
};

interface PendingDeleteItem {
  entry: TimeEntryDTO;
  timeoutId: ReturnType<typeof setTimeout>;
}

function TodayPageContent() {
  const searchParams = useSearchParams();
  const [dateStr, setDateStr] = useState("");
  const lastDateParamRef = useRef<string | null | undefined>(undefined);
  const [projects, setProjects] = useState<ProjectDTO[]>([]);
  const [tags, setTags] = useState<TagDTO[]>([]);
  const [activeEntry, setActiveEntry] = useState<TimeEntryDTO | null>(null);
  const [entries, setEntries] = useState<TimeEntryDTO[]>([]);
  const [ribbonEntries, setRibbonEntries] = useState<TimeEntryDTO[]>([]);
  const [summary, setSummary] = useState<DaySummary>(EMPTY_SUMMARY);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isDark, setIsDark] = useState(false);

  const [pendingDeletes, setPendingDeletes] = useState<PendingDeleteItem[]>([]);
  const pendingDeletesRef = useRef<PendingDeleteItem[]>([]);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [startingSession, setStartingSession] = useState(false);
  const timerBarRef = useRef<TimerBarHandle>(null);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [forgottenSnooze, setForgottenSnooze] = useState<{
    entryId: number;
    until: number;
  } | null>(null);
  const [forgottenBusy, setForgottenBusy] = useState(false);
  const [forgottenError, setForgottenError] = useState<string | null>(null);

  const [modalState, setModalState] = useState<{
    isOpen: boolean;
    mode: "add" | "edit";
    entry?: TimeEntryDTO | null;
    initialDate: string;
    initialStartTime?: string;
    initialEndTime?: string;
    stopRunning?: boolean;
    returnFocusEl?: HTMLElement | null;
  }>({
    isOpen: false,
    mode: "add",
    entry: null,
    initialDate: "",
  });

  useEffect(() => {
    const raw = searchParams.get("date");
    if (lastDateParamRef.current === raw) return;
    lastDateParamRef.current = raw;
    const today = format(new Date(), "yyyy-MM-dd");
    const resolved = resolveDateParam(raw, today);
    if (raw !== null && raw !== resolved) {
      window.history.replaceState(null, "", "/");
    }
    setDateStr(resolved ?? today);
  }, [searchParams]);

  const selectDate = useCallback((next: string) => {
    setDateStr(next);
    const today = format(new Date(), "yyyy-MM-dd");
    const target =
      next === today ? "/" : `/?date=${encodeURIComponent(next)}`;
    window.history.replaceState(null, "", target);
  }, []);

  useEffect(() => {
    setIsDark(document.documentElement.classList.contains("dark"));
    try {
      const raw = localStorage.getItem(FORGOTTEN_SNOOZE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as {
          entryId?: unknown;
          until?: unknown;
        };
        if (
          typeof parsed.entryId === "number" &&
          typeof parsed.until === "number" &&
          parsed.until > Date.now()
        ) {
          setForgottenSnooze({ entryId: parsed.entryId, until: parsed.until });
        } else {
          localStorage.removeItem(FORGOTTEN_SNOOZE_KEY);
        }
      }
    } catch {
      // Ignore storage errors
    }
  }, []);

  useEffect(() => {
    setNowMs(Date.now());
    const id = setInterval(() => setNowMs(Date.now()), 15000);
    return () => clearInterval(id);
  }, [activeEntry?.id]);

  useEffect(() => {
    setForgottenError(null);
  }, [activeEntry?.id]);

  const toggleTheme = () => {
    const nextDark = !isDark;
    document.documentElement.classList.toggle("dark", nextDark);
    try {
      localStorage.setItem("worklog-theme", nextDark ? "dark" : "light");
    } catch {
      // Ignore storage errors
    }
    setIsDark(nextDark);
  };

  const abortControllerRef = useRef<AbortController | null>(null);
  const requestIdRef = useRef(0);

  const loadAll = useCallback(async () => {
    if (!dateStr) return;

    abortControllerRef.current?.abort();
    const controller = new AbortController();
    abortControllerRef.current = controller;
    const reqId = ++requestIdRef.current;

    setError(null);
    try {
      const { startUtc, endUtc } = localDayToUtcRange(dateStr);
      const prevDateStr = format(
        subDays(new Date(`${dateStr}T12:00:00`), 1),
        "yyyy-MM-dd"
      );
      const { startUtc: prevStartUtc } = localDayToUtcRange(prevDateStr);

      const [projRes, tagRes, timerRes, entriesRes, ribbonRes] =
        await Promise.all([
          fetch("/api/projects", { signal: controller.signal }),
          fetch("/api/tags", { signal: controller.signal }),
          fetch("/api/timer/current", { signal: controller.signal }),
          fetch(
            `/api/entries?date=${encodeURIComponent(dateStr)}&startUtc=${encodeURIComponent(startUtc)}&endUtc=${encodeURIComponent(endUtc)}`,
            { signal: controller.signal }
          ),
          fetch(
            `/api/entries?startUtc=${encodeURIComponent(prevStartUtc)}&endUtc=${encodeURIComponent(endUtc)}`,
            { signal: controller.signal }
          ),
        ]);

      if (
        !projRes.ok ||
        !tagRes.ok ||
        !timerRes.ok ||
        !entriesRes.ok ||
        !ribbonRes.ok
      ) {
        throw new Error("Failed to load worklog data");
      }

      const [projData, tagData, timerData, entriesData, ribbonData] =
        await Promise.all([
          projRes.json(),
          tagRes.json(),
          timerRes.json(),
          entriesRes.json(),
          ribbonRes.json(),
        ]);

      if (controller.signal.aborted || reqId !== requestIdRef.current) {
        return;
      }

      setProjects(projData.projects ?? []);
      setTags(tagData.tags ?? []);
      setActiveEntry(timerData.entry ?? null);
      setEntries(entriesData.entries ?? []);
      setRibbonEntries(ribbonData.entries ?? []);
      setSummary(entriesData.summary ?? EMPTY_SUMMARY);
    } catch (err) {
      if (
        controller.signal.aborted ||
        (err instanceof DOMException && err.name === "AbortError")
      ) {
        return;
      }
      setError(err instanceof Error ? err.message : "Failed to load worklog");
    } finally {
      if (!controller.signal.aborted && reqId === requestIdRef.current) {
        setLoading(false);
      }
    }
  }, [dateStr]);

  const loadAllRef = useRef(loadAll);
  loadAllRef.current = loadAll;

  const handleTimerChanged = useCallback(() => {
    window.dispatchEvent(new Event(TIMER_CHANGED_EVENT));
    loadAll();
  }, [loadAll]);

  useEffect(() => {
    loadAll();
    return () => {
      abortControllerRef.current?.abort();
    };
  }, [loadAll]);

  useEffect(() => {
    pendingDeletesRef.current = pendingDeletes;
  }, [pendingDeletes]);

  const executeDelete = useCallback(async (entryId: number, keepalive = false) => {
    try {
      const res = await fetch(`/api/entries/${entryId}`, {
        method: "DELETE",
        keepalive,
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error ?? "Failed to delete session");
      }
      setPendingDeletes((prev) =>
        prev.filter((item) => item.entry.id !== entryId)
      );
      loadAllRef.current();
    } catch (err) {
      setPendingDeletes((prev) =>
        prev.filter((item) => item.entry.id !== entryId)
      );
      setDeleteError(
        err instanceof Error ? err.message : "Failed to delete session"
      );
    }
  }, []);

  useEffect(() => {
    const flushPendingDeletes = () => {
      for (const item of pendingDeletesRef.current) {
        clearTimeout(item.timeoutId);
        fetch(`/api/entries/${item.entry.id}`, {
          method: "DELETE",
          keepalive: true,
        }).catch(() => {});
      }
      pendingDeletesRef.current = [];
    };

    window.addEventListener("pagehide", flushPendingDeletes);
    return () => {
      window.removeEventListener("pagehide", flushPendingDeletes);
    };
  }, []);

  const handleDeleteEntry = (entry: TimeEntryDTO) => {
    setDeleteError(null);
    if (pendingDeletesRef.current.some((p) => p.entry.id === entry.id)) return;

    const timeoutId = setTimeout(() => {
      executeDelete(entry.id, true);
    }, 5000);

    setPendingDeletes((prev) => [...prev, { entry, timeoutId }]);
  };

  const handleUndoDelete = (entryId: number) => {
    setPendingDeletes((prev) => {
      const target = prev.find((item) => item.entry.id === entryId);
      if (target) clearTimeout(target.timeoutId);
      return prev.filter((item) => item.entry.id !== entryId);
    });
  };

  const pendingDeleteIds = useMemo(
    () => new Set(pendingDeletes.map((p) => p.entry.id)),
    [pendingDeletes]
  );

  const activeProjectIds = useMemo(
    () => new Set(projects.map((p) => p.id)),
    [projects]
  );

  const handleContinueEntry = useCallback((entry: TimeEntryDTO) => {
    void timerBarRef.current?.continueSession(entry);
  }, []);

  const visibleEntries = useMemo(
    () => entries.filter((e) => !pendingDeleteIds.has(e.id)),
    [entries, pendingDeleteIds]
  );

  const visibleRibbonEntries = useMemo(
    () => ribbonEntries.filter((e) => !pendingDeleteIds.has(e.id)),
    [ribbonEntries, pendingDeleteIds]
  );

  const handleOpenAddModal = (triggerEl?: HTMLElement | null) => {
    const startH = String(OFFICE_START_HOUR).padStart(2, "0");
    const endH = String(OFFICE_START_HOUR + 1).padStart(2, "0");
    setModalState({
      isOpen: true,
      mode: "add",
      entry: null,
      initialDate: dateStr,
      initialStartTime: `${startH}:00`,
      initialEndTime: `${endH}:00`,
      returnFocusEl: triggerEl ?? null,
    });
  };

  const handleOpenGapModal = (
    gap: GapSelection,
    triggerEl?: HTMLElement | null
  ) => {
    setModalState({
      isOpen: true,
      mode: "add",
      entry: null,
      initialDate: gap.dateStr,
      initialStartTime: gap.startTime,
      initialEndTime: gap.endTime,
      returnFocusEl: triggerEl ?? null,
    });
  };

  const handleOpenEditModal = (
    entry: TimeEntryDTO,
    triggerEl?: HTMLElement | null
  ) => {
    setModalState({
      isOpen: true,
      mode: "edit",
      entry,
      initialDate: dateStr,
      returnFocusEl: triggerEl ?? null,
    });
  };

  const todayStr = format(new Date(nowMs), "yyyy-MM-dd");

  const goToPrevDay = () => {
    if (!dateStr) return;
    selectDate(
      format(subDays(new Date(`${dateStr}T12:00:00`), 1), "yyyy-MM-dd")
    );
  };

  const goToNextDay = () => {
    if (!dateStr || dateStr >= todayStr) return;
    const nextStr = format(
      addDays(new Date(`${dateStr}T12:00:00`), 1),
      "yyyy-MM-dd"
    );
    selectDate(nextStr > todayStr ? todayStr : nextStr);
  };

  const goToToday = () => {
    selectDate(todayStr);
  };

  const activeStartDate = activeEntry ? new Date(activeEntry.started_at) : null;
  const activeStartDayStr = activeStartDate
    ? format(activeStartDate, "yyyy-MM-dd")
    : "";
  const activeCutoffMs = activeStartDate
    ? new Date(
        activeStartDate.getFullYear(),
        activeStartDate.getMonth(),
        activeStartDate.getDate(),
        OFFICE_END_HOUR,
        0,
        0,
        0
      ).getTime()
    : null;
  const isForgottenTimer = !!(
    activeEntry &&
    activeCutoffMs !== null &&
    (activeStartDayStr < todayStr || nowMs >= activeCutoffMs)
  );
  const isForgottenSnoozed = !!(
    activeEntry &&
    forgottenSnooze &&
    forgottenSnooze.entryId === activeEntry.id &&
    forgottenSnooze.until > nowMs
  );
  const showForgottenBanner = isForgottenTimer && !isForgottenSnoozed;
  const canStopAtOfficeHour = !!(
    showForgottenBanner &&
    activeStartDate &&
    activeCutoffMs !== null &&
    activeStartDayStr === todayStr &&
    activeStartDate.getTime() < activeCutoffMs
  );
  const officeEndLabel = `${String(OFFICE_END_HOUR).padStart(2, "0")}:00`;

  const handleStopAtOfficeHour = async () => {
    if (!activeEntry || activeCutoffMs === null || forgottenBusy) return;
    setForgottenBusy(true);
    setForgottenError(null);
    try {
      const flushed = await timerBarRef.current?.flushPendingSave();
      if (flushed === false) return;
      const res = await fetch(`/api/entries/${activeEntry.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          endedAt: new Date(activeCutoffMs).toISOString(),
        }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error ?? "Failed to stop timer");
      }
      window.dispatchEvent(new Event(TIMER_CHANGED_EVENT));
      await loadAll();
    } catch (err) {
      setForgottenError(
        err instanceof Error ? err.message : "Failed to stop timer"
      );
    } finally {
      setForgottenBusy(false);
    }
  };

  const getDefaultStopTime = (): string | undefined => {
    if (!activeStartDate || activeCutoffMs === null) return undefined;
    if (activeStartDate.getTime() < activeCutoffMs) {
      return officeEndLabel;
    }
    const current = new Date(nowMs);
    if (
      format(activeStartDate, "yyyy-MM-dd HH:mm") ===
      format(current, "yyyy-MM-dd HH:mm")
    ) {
      return format(new Date(nowMs + 60 * 1000), "HH:mm");
    }
    return format(current, "HH:mm");
  };

  const handleChooseStopTime = (triggerEl?: HTMLElement | null) => {
    if (!activeEntry) return;
    setForgottenError(null);
    setModalState({
      isOpen: true,
      mode: "edit",
      entry: activeEntry,
      initialDate: dateStr,
      initialEndTime: getDefaultStopTime(),
      stopRunning: true,
      returnFocusEl: triggerEl ?? null,
    });
  };

  const handleKeepRunning = () => {
    if (!activeEntry) return;
    const next = {
      entryId: activeEntry.id,
      until: Date.now() + FORGOTTEN_SNOOZE_MS,
    };
    setForgottenSnooze(next);
    setForgottenError(null);
    try {
      localStorage.setItem(FORGOTTEN_SNOOZE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage errors
    }
  };

  const handleExportMarkdown = () => {
    const lines = [
      `# Worklog Summary — ${dateStr}`,
      "",
      `- **Total Logged:** ${formatHoursMinutes(summary.totalSeconds)}`,
      `- **Productive Time:** ${formatHoursMinutes(summary.productiveSeconds)}`,
      `- **Overhead / Meetings:** ${formatHoursMinutes(summary.overheadSeconds)}`,
      `- **Focus Ratio:** ${summary.focusRatio}%`,
      "",
      "## Projects",
      ...summary.byProject.map(
        (p) => `- **${p.projectName}:** ${formatHoursMinutes(p.totalSeconds)}`
      ),
      "",
      "## Sessions",
      ...entries.map((e) => {
        const start = format(new Date(e.started_at), "HH:mm");
        const end = e.ended_at ? format(new Date(e.ended_at), "HH:mm") : "Running";
        const desc = e.description ? ` — ${e.description}` : "";
        return `- \`${start}–${end}\` **${e.project_name}**${desc}`;
      }),
    ];

    const blob = new Blob([lines.join("\n")], { type: "text/markdown" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `worklog-${dateStr}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
            Daily Tracker
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Start/stop your work timer and review your end-of-day productive time.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={goToPrevDay}
              aria-label="Previous day"
              title="Previous day"
              className="inline-flex items-center justify-center p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 shadow-xs cursor-pointer"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>
            <input
              type="date"
              value={dateStr}
              max={todayStr}
              aria-label="Select date"
              onChange={(e) => {
                const value = e.target.value;
                if (!value) return;
                selectDate(value > todayStr ? todayStr : value);
              }}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl px-2 sm:px-3 py-1.5 text-sm text-slate-900 dark:text-slate-100 shadow-xs dark:[color-scheme:dark] min-w-0"
            />
            <button
              type="button"
              onClick={goToNextDay}
              disabled={!dateStr || dateStr >= todayStr}
              aria-label="Next day"
              title={
                dateStr >= todayStr ? "Already viewing today" : "Next day"
              }
              className="inline-flex items-center justify-center p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 shadow-xs cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-white dark:disabled:hover:bg-slate-900"
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={goToToday}
              aria-label="Go to today"
              className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-medium text-slate-700 dark:text-slate-200 shadow-xs cursor-pointer"
            >
              Today
            </button>
          </div>
          <button
            type="button"
            onClick={handleExportMarkdown}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-medium text-slate-700 dark:text-slate-200 shadow-xs cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Export .md
          </button>
          <button
            type="button"
            onClick={toggleTheme}
            aria-label="Toggle dark mode"
            aria-pressed={isDark}
            className={`inline-flex items-center justify-center p-2 rounded-xl border shadow-xs transition-colors cursor-pointer ${
              isDark
                ? "border-slate-600 bg-slate-800 text-amber-300 ring-2 ring-slate-500/30"
                : "border-slate-200 bg-white hover:bg-slate-100 text-slate-700"
            }`}
          >
            <Moon className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {error && (
        <div className="flex items-center justify-between gap-3 rounded-2xl border border-rose-200 dark:border-rose-900/60 bg-rose-50 dark:bg-rose-950/40 px-4 py-3 text-sm text-rose-700 dark:text-rose-300">
          <span>{error}</span>
          <button
            type="button"
            onClick={loadAll}
            className="px-3 py-1 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-medium cursor-pointer"
          >
            Retry
          </button>
        </div>
      )}

      {loading ? (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 text-center text-sm text-slate-500 dark:text-slate-400">
          Loading worklog...
        </div>
      ) : (
        <>
          {showForgottenBanner && activeEntry && activeStartDate && (
            <section
              aria-label="Still working?"
              className="rounded-2xl border border-amber-300 dark:border-amber-900/70 bg-amber-50 dark:bg-amber-950/40 px-4 py-3.5 shadow-xs"
            >
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <div className="min-w-0">
                  <h2 className="text-sm font-semibold text-amber-900 dark:text-amber-200">
                    Still working?
                  </h2>
                  <p className="text-xs text-amber-800 dark:text-amber-300 mt-0.5">
                    Your <strong>{activeEntry.project_name}</strong> timer has
                    been running since{" "}
                    {activeStartDayStr === todayStr
                      ? format(activeStartDate, "HH:mm")
                      : format(activeStartDate, "MMM d, HH:mm")}
                    .{" "}
                    {canStopAtOfficeHour
                      ? `Stop it at ${officeEndLabel} or choose another time.`
                      : "Choose a time to stop it or keep it running."}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {canStopAtOfficeHour && (
                    <button
                      type="button"
                      onClick={handleStopAtOfficeHour}
                      disabled={forgottenBusy}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-medium transition-colors cursor-pointer disabled:opacity-50"
                    >
                      {forgottenBusy
                        ? "Stopping..."
                        : `Stop at ${officeEndLabel}`}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={(e) => handleChooseStopTime(e.currentTarget)}
                    disabled={forgottenBusy}
                    className="inline-flex items-center px-3 py-1.5 rounded-xl border border-amber-300 dark:border-amber-800 bg-white dark:bg-slate-900 hover:bg-amber-100 dark:hover:bg-slate-800 text-xs font-medium text-amber-900 dark:text-amber-200 transition-colors cursor-pointer disabled:opacity-50"
                  >
                    Choose time
                  </button>
                  <button
                    type="button"
                    onClick={handleKeepRunning}
                    disabled={forgottenBusy}
                    className="inline-flex items-center px-3 py-1.5 rounded-xl border border-amber-300 dark:border-amber-800 bg-white dark:bg-slate-900 hover:bg-amber-100 dark:hover:bg-slate-800 text-xs font-medium text-amber-900 dark:text-amber-200 transition-colors cursor-pointer disabled:opacity-50"
                  >
                    Keep running
                  </button>
                </div>
              </div>
              {forgottenError && (
                <p
                  role="alert"
                  className="mt-2 rounded-lg border border-rose-200 dark:border-rose-900/60 bg-rose-50 dark:bg-rose-950/40 px-2.5 py-1.5 text-xs text-rose-700 dark:text-rose-300"
                >
                  {forgottenError}
                </p>
              )}
            </section>
          )}
          <TimerBar
            ref={timerBarRef}
            projects={projects}
            tags={tags}
            activeEntry={activeEntry}
            onChanged={handleTimerChanged}
            onBusyChange={setStartingSession}
          />
          <DayRibbon
            dateStr={dateStr}
            entries={visibleRibbonEntries}
            onEditEntry={handleOpenEditModal}
            onSelectGap={handleOpenGapModal}
            onEntryUpdated={loadAll}
          />
          <DailySummaryCards summary={summary} />
          <SessionTimeline
            entries={visibleEntries}
            activeProjectIds={activeProjectIds}
            startingSession={startingSession}
            pendingDeletes={pendingDeletes.map((p) => p.entry)}
            deleteError={deleteError}
            onAddEntry={handleOpenAddModal}
            onEditEntry={handleOpenEditModal}
            onContinueEntry={handleContinueEntry}
            onDeleteEntry={handleDeleteEntry}
            onUndoDelete={handleUndoDelete}
          />
          <SessionModal
            isOpen={modalState.isOpen}
            mode={modalState.mode}
            entry={modalState.entry}
            initialDate={modalState.initialDate || dateStr}
            initialStartTime={modalState.initialStartTime}
            initialEndTime={modalState.initialEndTime}
            stopRunning={modalState.stopRunning}
            projects={projects}
            tags={tags}
            returnFocusEl={modalState.returnFocusEl}
            onClose={() =>
              setModalState((prev) => ({ ...prev, isOpen: false }))
            }
            onSaved={handleTimerChanged}
          />
        </>
      )}
    </div>
  );
}

function TodayPageFallback() {
  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 text-center text-sm text-slate-500 dark:text-slate-400">
        Loading worklog...
      </div>
    </div>
  );
}

export default function TodayPage() {
  return (
    <Suspense fallback={<TodayPageFallback />}>
      <TodayPageContent />
    </Suspense>
  );
}
