"use client";

import {
  useCallback,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
  type CSSProperties,
  type Ref,
} from "react";
import {
  CheckCircle2,
  Maximize2,
  Play,
  Square,
  Tag as TagIcon,
} from "lucide-react";
import { ZenMode } from "./ZenMode";
import { Mascot } from "./Mascot";
import { formatDuration, formatHoursMinutes } from "@/lib/time";
import { removeLocalStorage } from "@/lib/storage";
import {
  FOCUS_GOAL_OPTIONS,
  FOCUS_GOAL_STORAGE_KEY,
  readStoredFocusGoal,
  writeStoredFocusGoal,
  type FocusGoalMinutes,
} from "@/lib/focusGoal";
import { requestNotificationPermissionForGoal } from "@/lib/notifications";
import type {
  NoteSuggestionDTO,
  ProjectDTO,
  TagDTO,
  TimeEntryDTO,
} from "@/db/queries";

export interface TimerBarHandle {
  continueSession: (entry: TimeEntryDTO) => Promise<void>;
  flushPendingSave: () => Promise<boolean>;
}

interface TimerBarProps {
  ref?: Ref<TimerBarHandle>;
  projects: ProjectDTO[];
  tags: TagDTO[];
  activeEntry: TimeEntryDTO | null;
  onChanged: () => void;
  onBusyChange?: (busy: boolean) => void;
}

function sameTagIds(a: number[], b: number[]): boolean {
  if (a.length !== b.length) return false;
  const sortedA = [...a].sort((x, y) => x - y);
  const sortedB = [...b].sort((x, y) => x - y);
  return sortedA.every((v, i) => v === sortedB[i]);
}

const GOAL_NOTICE_MS = 8000;
const GOAL_RING_SIZE = 44;
const GOAL_RING_RADIUS = 17;
const GOAL_RING_STROKE = 4;
const GOAL_RING_CIRCUMFERENCE = 2 * Math.PI * GOAL_RING_RADIUS;

export function TimerBar({
  ref,
  projects,
  tags,
  activeEntry,
  onChanged,
  onBusyChange,
}: TimerBarProps) {
  const [selectedProjectId, setSelectedProjectId] = useState<number>(
    activeEntry?.project_id ?? projects[0]?.id ?? 0
  );
  const [description, setDescription] = useState(
    activeEntry?.description ?? ""
  );
  const [selectedTagIds, setSelectedTagIds] = useState<number[]>(
    activeEntry?.tags.map((t) => t.id) ?? []
  );
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [retryAction, setRetryAction] = useState<(() => void) | null>(null);

  const [suggestions, setSuggestions] = useState<NoteSuggestionDTO[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [highlightedIdx, setHighlightedIdx] = useState(-1);
  const suppressNextSuggestRef = useRef(false);
  const suggestAbortRef = useRef<AbortController | null>(null);

  const [startRippleKey, setStartRippleKey] = useState(0);
  const [zenOpen, setZenOpen] = useState(false);
  const expandButtonRef = useRef<HTMLButtonElement>(null);
  const zenOpenRef = useRef(false);
  const zenEnteredFullscreenRef = useRef(false);
  const zenWasOpenRef = useRef(false);
  const [goalMinutes, setGoalMinutes] = useState<FocusGoalMinutes | null>(null);
  const [goalEntryId, setGoalEntryId] = useState<number | null>(null);
  const [goalReached, setGoalReached] = useState(false);
  const [goalNoticeVisible, setGoalNoticeVisible] = useState(false);
  const goalNoticeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const goalEntryIdRef = useRef<number | null>(null);
  const prevActiveEntryIdForGoalRef = useRef<number | null | undefined>(
    undefined
  );

  const clearGoalNoticeTimer = useCallback(() => {
    if (goalNoticeTimerRef.current) {
      clearTimeout(goalNoticeTimerRef.current);
      goalNoticeTimerRef.current = null;
    }
  }, []);

  const hideGoalNotice = useCallback(() => {
    clearGoalNoticeTimer();
    setGoalNoticeVisible(false);
  }, [clearGoalNoticeTimer]);

  useEffect(
    () => () => {
      clearGoalNoticeTimer();
    },
    [clearGoalNoticeTimer]
  );

  const bindGoal = useCallback(
    (entryId: number, minutes: FocusGoalMinutes) => {
      writeStoredFocusGoal({ entryId, minutes, reached: false });
      goalEntryIdRef.current = entryId;
      setGoalMinutes(minutes);
      setGoalEntryId(entryId);
      setGoalReached(false);
      hideGoalNotice();
    },
    [hideGoalNotice]
  );

  const clearGoal = useCallback(() => {
    removeLocalStorage(FOCUS_GOAL_STORAGE_KEY);
    goalEntryIdRef.current = null;
    setGoalMinutes(null);
    setGoalEntryId(null);
    setGoalReached(false);
    hideGoalNotice();
  }, [hideGoalNotice]);

  useEffect(() => {
    onBusyChange?.(busy);
  }, [busy, onBusyChange]);

  const prevActiveEntryIdRef = useRef<number | null>(activeEntry?.id ?? null);
  const lastSavedRef = useRef<{
    entryId: number;
    description: string;
    tagIds: number[];
  } | null>(
    activeEntry
      ? {
          entryId: activeEntry.id,
          description: activeEntry.description,
          tagIds: activeEntry.tags.map((t) => t.id),
        }
      : null
  );
  const debounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pendingSaveRef = useRef<Promise<boolean> | null>(null);

  useEffect(() => {
    const nextId = activeEntry?.id ?? null;
    if (nextId !== prevActiveEntryIdRef.current) {
      prevActiveEntryIdRef.current = nextId;
      if (activeEntry) {
        const tagIds = activeEntry.tags.map((t) => t.id);
        setSelectedProjectId(activeEntry.project_id);
        setDescription(activeEntry.description);
        setSelectedTagIds(tagIds);
        lastSavedRef.current = {
          entryId: activeEntry.id,
          description: activeEntry.description,
          tagIds,
        };
      } else {
        lastSavedRef.current = null;
        if (!selectedProjectId && projects.length > 0) {
          setSelectedProjectId(projects[0].id);
        }
      }
    } else if (!activeEntry && !selectedProjectId && projects.length > 0) {
      setSelectedProjectId(projects[0].id);
    }
  }, [activeEntry, projects, selectedProjectId]);

  useEffect(() => {
    if (!activeEntry) {
      setElapsedSeconds(0);
      return;
    }
    const update = () => {
      const startMs = new Date(activeEntry.started_at).getTime();
      setElapsedSeconds(Math.max(0, Math.round((Date.now() - startMs) / 1000)));
    };
    update();
    const id = setInterval(update, 1000);
    return () => clearInterval(id);
  }, [activeEntry]);

  // Keep the stored goal in sync with the running entry. Goals are tied to an
  // entry id, so reloads/page changes restore them and stopping/changing the
  // entry clears them.
  useEffect(() => {
    const nextId = activeEntry?.id ?? null;
    const prevId = prevActiveEntryIdForGoalRef.current;

    if (prevId === undefined) {
      prevActiveEntryIdForGoalRef.current = nextId;
      if (nextId !== null) {
        const stored = readStoredFocusGoal();
        if (stored && stored.entryId === nextId) {
          goalEntryIdRef.current = nextId;
          setGoalMinutes(stored.minutes);
          setGoalEntryId(nextId);
          setGoalReached(stored.reached);
          setGoalNoticeVisible(false);
        } else {
          if (stored) removeLocalStorage(FOCUS_GOAL_STORAGE_KEY);
          goalEntryIdRef.current = null;
          setGoalMinutes(null);
          setGoalEntryId(null);
          setGoalReached(false);
          setGoalNoticeVisible(false);
        }
      } else {
        // Idle on mount: discard a goal left behind by a stopped entry.
        removeLocalStorage(FOCUS_GOAL_STORAGE_KEY);
        goalEntryIdRef.current = null;
        setGoalMinutes(null);
        setGoalEntryId(null);
        setGoalReached(false);
        setGoalNoticeVisible(false);
      }
      return;
    }

    if (prevId === nextId) return;
    prevActiveEntryIdForGoalRef.current = nextId;

    if (nextId === null) {
      clearGoal();
      return;
    }

    if (goalEntryIdRef.current === nextId) {
      // Goal was attached by handleStart/continueSession for this new entry.
      return;
    }

    const stored = readStoredFocusGoal();
    if (stored && stored.entryId === nextId) {
      goalEntryIdRef.current = nextId;
      setGoalMinutes(stored.minutes);
      setGoalEntryId(nextId);
      setGoalReached(stored.reached);
      setGoalNoticeVisible(false);
    } else {
      if (stored) removeLocalStorage(FOCUS_GOAL_STORAGE_KEY);
      goalEntryIdRef.current = null;
      setGoalMinutes(null);
      setGoalEntryId(null);
      setGoalReached(false);
      setGoalNoticeVisible(false);
    }
  }, [activeEntry?.id, clearGoal]);

  const activeGoalMinutes =
    activeEntry && goalEntryId === activeEntry.id ? goalMinutes : null;
  const activeGoalTargetSeconds = activeGoalMinutes
    ? activeGoalMinutes * 60
    : 0;
  const activeGoalProgress =
    activeGoalTargetSeconds > 0
      ? Math.min(1, Math.max(0, elapsedSeconds / activeGoalTargetSeconds))
      : 0;
  const activeGoalPercent = Math.min(
    100,
    Math.floor(activeGoalProgress * 100)
  );

  useEffect(() => {
    if (
      !activeEntry ||
      activeGoalMinutes === null ||
      activeGoalTargetSeconds <= 0 ||
      elapsedSeconds < activeGoalTargetSeconds ||
      goalReached
    ) {
      return;
    }

    setGoalReached(true);
    writeStoredFocusGoal({
      entryId: activeEntry.id,
      minutes: activeGoalMinutes,
      reached: true,
    });
    clearGoalNoticeTimer();
    setGoalNoticeVisible(true);
    goalNoticeTimerRef.current = setTimeout(() => {
      goalNoticeTimerRef.current = null;
      setGoalNoticeVisible(false);
    }, GOAL_NOTICE_MS);
  }, [
    activeEntry,
    activeGoalMinutes,
    activeGoalTargetSeconds,
    elapsedSeconds,
    goalReached,
    clearGoalNoticeTimer,
  ]);

  const saveRunningEntry = useCallback(
    (entryId: number, desc: string, tagIds: number[]): Promise<boolean> => {
      let p!: Promise<boolean>;
      p = (async () => {
        try {
          const res = await fetch(`/api/entries/${entryId}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ description: desc, tagIds }),
          });
          if (!res.ok) {
            const data = await res.json().catch(() => ({}));
            throw new Error(data.error ?? "Failed to save timer details");
          }
          lastSavedRef.current = {
            entryId,
            description: desc,
            tagIds: [...tagIds],
          };
          setError(null);
          setRetryAction(null);
          onChanged();
          return true;
        } catch (err) {
          setError(
            err instanceof Error ? err.message : "Failed to save timer details"
          );
          setRetryAction(() => () => {
            saveRunningEntry(entryId, desc, tagIds);
          });
          return false;
        } finally {
          if (pendingSaveRef.current === p) {
            pendingSaveRef.current = null;
          }
        }
      })();
      pendingSaveRef.current = p;
      return p;
    },
    [onChanged]
  );

  useEffect(() => {
    if (!activeEntry || selectedProjectId !== activeEntry.project_id) {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
        debounceTimerRef.current = null;
      }
      return;
    }

    const last = lastSavedRef.current;
    if (
      !last ||
      last.entryId !== activeEntry.id ||
      (description === last.description && sameTagIds(selectedTagIds, last.tagIds))
    ) {
      return;
    }

    debounceTimerRef.current = setTimeout(() => {
      debounceTimerRef.current = null;
      saveRunningEntry(activeEntry.id, description, selectedTagIds);
    }, 600);

    return () => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
        debounceTimerRef.current = null;
      }
    };
  }, [activeEntry, selectedProjectId, description, selectedTagIds, saveRunningEntry]);

  const flushPendingSave = useCallback(async (): Promise<boolean> => {
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
      debounceTimerRef.current = null;
    }
    if (pendingSaveRef.current) {
      const ok = await pendingSaveRef.current;
      if (!ok) return false;
    }
    if (
      activeEntry &&
      selectedProjectId === activeEntry.project_id &&
      lastSavedRef.current?.entryId === activeEntry.id &&
      (description !== lastSavedRef.current.description ||
        !sameTagIds(selectedTagIds, lastSavedRef.current.tagIds))
    ) {
      return saveRunningEntry(activeEntry.id, description, selectedTagIds);
    }
    return true;
  }, [activeEntry, selectedProjectId, description, selectedTagIds, saveRunningEntry]);

  useEffect(() => {
    if (activeEntry) {
      setSuggestions([]);
      setShowSuggestions(false);
      setHighlightedIdx(-1);
      suggestAbortRef.current?.abort();
      return;
    }

    if (suppressNextSuggestRef.current) {
      suppressNextSuggestRef.current = false;
      return;
    }

    const q = description.trim();
    if (q.length < 2) {
      setSuggestions([]);
      setShowSuggestions(false);
      setHighlightedIdx(-1);
      suggestAbortRef.current?.abort();
      return;
    }

    const timer = setTimeout(async () => {
      suggestAbortRef.current?.abort();
      const controller = new AbortController();
      suggestAbortRef.current = controller;
      try {
        const res = await fetch(
          `/api/entries/suggestions?q=${encodeURIComponent(q)}`,
          { signal: controller.signal }
        );
        if (!res.ok) return;
        const data = await res.json();
        const list: NoteSuggestionDTO[] = data.suggestions ?? [];
        setSuggestions(list);
        setShowSuggestions(list.length > 0);
        setHighlightedIdx(-1);
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") return;
      }
    }, 250);

    return () => {
      clearTimeout(timer);
    };
  }, [description, activeEntry]);

  const applySuggestion = (s: NoteSuggestionDTO) => {
    suppressNextSuggestRef.current = true;
    setDescription(s.description);
    setSelectedProjectId(s.projectId);
    setSelectedTagIds(s.tags.map((t) => t.id));
    setShowSuggestions(false);
    setSuggestions([]);
    setHighlightedIdx(-1);
  };

  const continueSession = useCallback(
    async (entry: TimeEntryDTO) => {
      if (busy) return;
      setBusy(true);
      setError(null);
      setRetryAction(null);
      try {
        const flushed = await flushPendingSave();
        if (!flushed) return;

        const res = await fetch("/api/timer/start", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            projectId: entry.project_id,
            description: entry.description,
            tagIds: entry.tags.map((t) => t.id),
          }),
        });
        if (!res.ok) {
          const data = await res.json().catch(() => ({}));
          throw new Error(data.error ?? "Failed to continue session");
        }
        const data = await res.json().catch(() => ({}));
        const newEntryId = Number(data?.entry?.id);
        if (activeEntry) {
          // Continuing replaces the running entry, so its goal is cleared.
          clearGoal();
        } else if (
          goalMinutes !== null &&
          Number.isInteger(newEntryId) &&
          newEntryId > 0
        ) {
          bindGoal(newEntryId, goalMinutes);
        } else {
          clearGoal();
        }
        onChanged();
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Failed to continue session"
        );
        setRetryAction(() => () => {
          continueSession(entry);
        });
      } finally {
        setBusy(false);
      }
    },
    [
      busy,
      flushPendingSave,
      onChanged,
      activeEntry,
      goalMinutes,
      bindGoal,
      clearGoal,
    ]
  );

  useImperativeHandle(
    ref,
    () => ({
      continueSession,
      flushPendingSave,
    }),
    [continueSession, flushPendingSave]
  );

  const toggleTag = (tagId: number) => {
    setSelectedTagIds((prev) =>
      prev.includes(tagId) ? prev.filter((id) => id !== tagId) : [...prev, tagId]
    );
  };

  const handleGoalChange = (next: FocusGoalMinutes | null) => {
    if (next !== null) {
      // Permission is only requested from this explicit goal choice.
      requestNotificationPermissionForGoal();
    }
    setGoalReached(false);
    hideGoalNotice();
    if (activeEntry) {
      goalEntryIdRef.current = activeEntry.id;
      setGoalMinutes(next);
      setGoalEntryId(activeEntry.id);
      if (next === null) {
        removeLocalStorage(FOCUS_GOAL_STORAGE_KEY);
      } else {
        writeStoredFocusGoal({
          entryId: activeEntry.id,
          minutes: next,
          reached: false,
        });
      }
    } else {
      // Pending choice for the next Start/Continue.
      goalEntryIdRef.current = null;
      setGoalMinutes(next);
      setGoalEntryId(null);
    }
  };

  const handleStart = async () => {
    if (!selectedProjectId || busy) return;
    setBusy(true);
    setError(null);
    setRetryAction(null);
    try {
      const flushed = await flushPendingSave();
      if (!flushed) return;

      const res = await fetch("/api/timer/start", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          projectId: selectedProjectId,
          description,
          tagIds: selectedTagIds,
        }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error ?? "Failed to start timer");
      }
      const data = await res.json().catch(() => ({}));
      const newEntryId = Number(data?.entry?.id);
      if (activeEntry) {
        // Switch/start while another entry was running: the entry changed,
        // so the previous entry's goal is cleared.
        clearGoal();
      } else if (
        goalMinutes !== null &&
        Number.isInteger(newEntryId) &&
        newEntryId > 0
      ) {
        bindGoal(newEntryId, goalMinutes);
      } else {
        clearGoal();
      }
      onChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to start timer");
      setRetryAction(() => () => {
        handleStart();
      });
    } finally {
      setBusy(false);
    }
  };

  const handleStop = async () => {
    if (busy) return;
    setBusy(true);
    setError(null);
    setRetryAction(null);
    try {
      const flushed = await flushPendingSave();
      if (!flushed) return;

      const res = await fetch("/api/timer/stop", { method: "POST" });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error ?? "Failed to stop timer");
      }
      clearGoal();
      setDescription("");
      setSelectedTagIds([]);
      onChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to stop timer");
      setRetryAction(() => () => {
        handleStop();
      });
    } finally {
      setBusy(false);
    }
  };

  const closeZen = useCallback(() => {
    zenOpenRef.current = false;
    zenEnteredFullscreenRef.current = false;
    setZenOpen(false);
    if (typeof document === "undefined") return;
    if (document.fullscreenElement && typeof document.exitFullscreen === "function") {
      try {
        const result = document.exitFullscreen();
        if (result && typeof result.catch === "function") {
          result.catch(() => {});
        }
      } catch {
        // Ignore; the overlay still closes.
      }
    }
  }, []);

  const openZen = useCallback(() => {
    zenOpenRef.current = true;
    zenEnteredFullscreenRef.current = false;
    setZenOpen(true);
    if (typeof document === "undefined") return;
    const root = document.documentElement;
    if (typeof root.requestFullscreen !== "function") return;
    try {
      const result = root.requestFullscreen();
      if (result && typeof result.then === "function") {
        result
          .then(() => {
            if (!zenOpenRef.current) {
              if (document.fullscreenElement && typeof document.exitFullscreen === "function") {
                void document.exitFullscreen().catch(() => {});
              }
              return;
            }
            zenEnteredFullscreenRef.current = true;
          })
          .catch(() => {
            // Fullscreen was refused; the overlay alone still works.
          });
      }
    } catch {
      // Fullscreen is unavailable; the overlay alone still works.
    }
  }, []);

  useEffect(() => {
    if (!zenOpen) return;
    const handleFullscreenChange = () => {
      if (document.fullscreenElement) {
        zenEnteredFullscreenRef.current = true;
        return;
      }
      if (zenEnteredFullscreenRef.current) {
        closeZen();
      }
    };
    document.addEventListener("fullscreenchange", handleFullscreenChange);
    return () => {
      document.removeEventListener("fullscreenchange", handleFullscreenChange);
    };
  }, [zenOpen, closeZen]);

  useEffect(() => {
    if (zenOpen) {
      zenWasOpenRef.current = true;
      return;
    }
    if (zenWasOpenRef.current) {
      zenWasOpenRef.current = false;
      expandButtonRef.current?.focus();
    }
  }, [zenOpen]);

  useEffect(
    () => () => {
      zenOpenRef.current = false;
      if (
        zenEnteredFullscreenRef.current &&
        typeof document !== "undefined" &&
        document.fullscreenElement &&
        typeof document.exitFullscreen === "function"
      ) {
        try {
          void document.exitFullscreen().catch(() => {});
        } catch {
          // Ignore cleanup errors.
        }
      }
    },
    []
  );

  const activeProject = projects.find((p) => p.id === selectedProjectId);
  const runningProject = activeEntry
    ? projects.find((p) => p.id === activeEntry.project_id)
    : undefined;
  const runningProjectName = activeEntry
    ? runningProject?.name ?? activeEntry.project_name
    : null;
  const runningProjectColor = activeEntry
    ? runningProject?.color ?? activeEntry.project_color
    : null;
  const runningProjectMascot = activeEntry
    ? runningProject?.mascot ?? activeEntry.project_mascot ?? null
    : null;
  const runningCardStyle = runningProjectColor
    ? ({ "--running-color": runningProjectColor } as CSSProperties)
    : undefined;

  const zenProjectName = activeEntry
    ? runningProjectName ?? "No project"
    : activeProject?.name ?? "No project";
  const zenProjectColor = activeEntry
    ? runningProjectColor ?? "#3b82f6"
    : activeProject?.color ?? "#3b82f6";
  const zenProjectMascot = activeEntry
    ? runningProjectMascot
    : activeProject?.mascot ?? null;
  const zenGoalMinutes = activeEntry ? activeGoalMinutes : goalMinutes;
  const zenGoalProgress = activeEntry ? activeGoalProgress : 0;
  const zenGoalReached = activeEntry ? goalReached : false;

  const goalElapsedLabel = formatHoursMinutes(elapsedSeconds);
  const goalTargetLabel = formatHoursMinutes(activeGoalTargetSeconds);
  const goalRingDashOffset =
    GOAL_RING_CIRCUMFERENCE * (1 - activeGoalProgress);
  const goalRingLabel =
    activeGoalMinutes === null
      ? ""
      : goalReached
        ? `Focus goal reached: ${goalElapsedLabel} elapsed of ${goalTargetLabel} target`
        : `Focus goal progress: ${goalElapsedLabel} elapsed of ${goalTargetLabel} target, ${activeGoalPercent}%`;

  return (
    <>
      <section
        className={`rounded-2xl p-4 sm:p-5 shadow-sm transition-colors ${
        activeEntry
          ? "timer-running-card border-2"
          : "border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900"
      }`}
      style={runningCardStyle}
    >
      <div className="flex flex-col lg:flex-row lg:items-center gap-3">
        <div className="flex items-center gap-2.5 min-w-[180px]">
          <Mascot
            mascot={activeProject?.mascot ?? null}
            color={activeProject?.color ?? "#3b82f6"}
            size={24}
            dotSize={12}
          />
          <select
            value={selectedProjectId}
            onChange={(e) => setSelectedProjectId(Number(e.target.value))}
            disabled={busy}
            className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:border-slate-400 dark:focus:border-slate-500"
          >
            {projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </div>

        <div className="relative flex-1">
          <input
            type="text"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            onFocus={() => {
              if (!activeEntry && suggestions.length > 0) {
                setShowSuggestions(true);
              }
            }}
            onBlur={() => {
              setTimeout(() => setShowSuggestions(false), 150);
            }}
            placeholder="What are you working on?"
            aria-expanded={!activeEntry && showSuggestions && suggestions.length > 0}
            aria-autocomplete="list"
            onKeyDown={(e) => {
              if (!activeEntry && showSuggestions && suggestions.length > 0) {
                if (e.key === "ArrowDown") {
                  e.preventDefault();
                  setHighlightedIdx((prev) =>
                    prev < suggestions.length - 1 ? prev + 1 : 0
                  );
                  return;
                }
                if (e.key === "ArrowUp") {
                  e.preventDefault();
                  setHighlightedIdx((prev) =>
                    prev > 0 ? prev - 1 : suggestions.length - 1
                  );
                  return;
                }
                if (e.key === "Escape") {
                  e.preventDefault();
                  setShowSuggestions(false);
                  setHighlightedIdx(-1);
                  return;
                }
                if (e.key === "Enter") {
                  e.preventDefault();
                  const target =
                    highlightedIdx >= 0
                      ? suggestions[highlightedIdx]
                      : suggestions[0];
                  if (target) applySuggestion(target);
                  return;
                }
              }
              if (e.key === "Enter" && !activeEntry) handleStart();
            }}
            className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3.5 py-2 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-500 dark:placeholder:text-slate-400 focus:border-slate-400 dark:focus:border-slate-500"
          />

          {!activeEntry && showSuggestions && suggestions.length > 0 && (
            <ul
              role="listbox"
              aria-label="Note suggestions"
              className="absolute left-0 right-0 top-full mt-1 z-30 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-lg overflow-hidden divide-y divide-slate-100 dark:divide-slate-800"
            >
              {suggestions.map((s, idx) => (
                <li key={`${s.projectId}-${s.description}-${idx}`}>
                  <button
                    type="button"
                    role="option"
                    aria-selected={highlightedIdx === idx}
                    onMouseDown={(e) => {
                      e.preventDefault();
                      applySuggestion(s);
                    }}
                    className={`w-full text-left px-3 py-2 text-xs flex flex-wrap items-center justify-between gap-2 cursor-pointer transition-colors ${
                      highlightedIdx === idx
                        ? "bg-slate-100 dark:bg-slate-800"
                        : "hover:bg-slate-50 dark:hover:bg-slate-800/60"
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <Mascot
                        mascot={s.projectMascot}
                        color={s.projectColor}
                        size={20}
                        dotSize={10}
                      />
                      <span className="font-medium text-slate-900 dark:text-slate-100 truncate">
                        {s.description}
                      </span>
                      <span className="text-slate-500 dark:text-slate-400 shrink-0">
                        · {s.projectName}
                      </span>
                    </div>
                    {s.tags.length > 0 && (
                      <div className="flex flex-wrap gap-1">
                        {s.tags.map((t) => (
                          <span
                            key={t.id}
                            className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-[10px] text-slate-600 dark:text-slate-300"
                          >
                            #{t.name}
                          </span>
                        ))}
                      </div>
                    )}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="flex items-center justify-between lg:justify-end gap-3">
          <div className="flex flex-col items-end gap-0.5">
            {activeEntry && runningProjectName && (
              <span
                className="inline-flex items-center gap-1.5 max-w-[160px] sm:max-w-[220px] text-xs font-medium text-slate-600 dark:text-slate-300"
                title={runningProjectName}
              >
                <Mascot
                  mascot={runningProjectMascot}
                  color={runningProjectColor ?? "#3b82f6"}
                  size={20}
                  dotSize={8}
                />
                <span className="truncate">{runningProjectName}</span>
              </span>
            )}
            <div className="font-mono text-3xl sm:text-4xl font-semibold tabular-nums tracking-tight text-slate-900 dark:text-slate-100 min-w-[108px] text-right">
              {formatDuration(elapsedSeconds)}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2">
          {activeEntry ? (
            <div className="flex items-center gap-2">
              <div className="relative inline-flex">
                <span
                  aria-hidden="true"
                  className="timer-ripple-ring top-0 left-0 z-0"
                />
                <span
                  aria-hidden="true"
                  className="timer-ripple-ring timer-ripple-ring-delayed top-0 left-0 z-0"
                />
                <span
                  aria-hidden="true"
                  className="timer-ripple-static top-0 left-0 z-0"
                />
                <button
                  onClick={handleStop}
                  disabled={busy}
                  className="relative z-10 inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-sm font-medium transition-colors cursor-pointer disabled:opacity-50"
                >
                  <Square className="w-4 h-4 fill-current" />
                  Stop
                </button>
              </div>
              {selectedProjectId !== activeEntry.project_id && (
                <button
                  onClick={handleStart}
                  disabled={busy}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-medium transition-colors cursor-pointer disabled:opacity-50"
                  title="Stop current and start selected project"
                >
                  <Play className="w-4 h-4 fill-current" />
                  Switch
                </button>
              )}
            </div>
          ) : (
            <div className="relative inline-flex">
              {startRippleKey > 0 && (
                <span
                  key={startRippleKey}
                  aria-hidden="true"
                  className="timer-ripple-once top-0 left-0 z-0"
                />
              )}
              <button
                onClick={() => {
                  setStartRippleKey((key) => key + 1);
                  handleStart();
                }}
                disabled={busy || !selectedProjectId}
                className="relative z-10 inline-flex items-center gap-2 px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-medium transition-colors cursor-pointer disabled:opacity-50"
              >
                <Play className="w-4 h-4 fill-current" />
                Start
              </button>
            </div>
          )}
            <button
              ref={expandButtonRef}
              type="button"
              onClick={openZen}
              aria-label="Open Zen mode"
              aria-haspopup="dialog"
              aria-expanded={zenOpen}
              title="Zen mode"
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 transition-colors hover:border-slate-300 dark:hover:border-slate-600 hover:text-slate-900 dark:hover:text-slate-100 cursor-pointer"
            >
              <Maximize2 className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2">
        <div className="flex items-center gap-2">
          <label
            htmlFor="focus-goal-select"
            className="text-xs font-medium text-slate-500 dark:text-slate-400"
          >
            Focus goal
          </label>
          <select
            id="focus-goal-select"
            aria-label="Focus goal"
            value={goalMinutes === null ? "" : String(goalMinutes)}
            onChange={(e) => {
              const raw = e.target.value;
              handleGoalChange(
                raw === "" ? null : (Number(raw) as FocusGoalMinutes)
              );
            }}
            disabled={busy}
            className="bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-900 dark:text-slate-100 focus:border-slate-400 dark:focus:border-slate-500 disabled:opacity-50"
          >
            {FOCUS_GOAL_OPTIONS.map((option) => (
              <option key={option.label} value={option.value ?? ""}>
                {option.label}
              </option>
            ))}
          </select>
        </div>

        {activeEntry && activeGoalMinutes !== null && (
          <div className="flex min-w-0 flex-wrap items-center gap-x-2.5 gap-y-1.5">
            <div className="flex items-center gap-2">
              <svg
                width={GOAL_RING_SIZE}
                height={GOAL_RING_SIZE}
                viewBox={`0 0 ${GOAL_RING_SIZE} ${GOAL_RING_SIZE}`}
                role="img"
                aria-label={goalRingLabel}
                className="shrink-0 -rotate-90"
              >
                <circle
                  cx={GOAL_RING_SIZE / 2}
                  cy={GOAL_RING_SIZE / 2}
                  r={GOAL_RING_RADIUS}
                  fill="none"
                  strokeWidth={GOAL_RING_STROKE}
                  className="stroke-slate-200 dark:stroke-slate-700"
                />
                <circle
                  cx={GOAL_RING_SIZE / 2}
                  cy={GOAL_RING_SIZE / 2}
                  r={GOAL_RING_RADIUS}
                  fill="none"
                  strokeWidth={GOAL_RING_STROKE}
                  strokeLinecap="round"
                  strokeDasharray={GOAL_RING_CIRCUMFERENCE}
                  strokeDashoffset={goalRingDashOffset}
                  className="stroke-emerald-500 dark:stroke-emerald-400 motion-safe:transition-[stroke-dashoffset] motion-safe:duration-500"
                />
              </svg>
              <div className="leading-tight">
                <div className="text-xs font-medium tabular-nums text-slate-700 dark:text-slate-200">
                  {goalElapsedLabel} / {goalTargetLabel}
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400">
                  elapsed / goal
                </div>
              </div>
            </div>

            {goalNoticeVisible && (
              <span
                role="status"
                className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/60 px-2 py-1 text-xs font-medium text-emerald-700 dark:text-emerald-300"
              >
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                Goal reached
              </span>
            )}
          </div>
        )}
      </div>

      {tags.length > 0 && (
        <div className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1 text-xs text-slate-500 dark:text-slate-400 mr-1">
            <TagIcon className="w-3.5 h-3.5" />
            Tags:
          </span>
          {tags.map((tag) => {
            const active = selectedTagIds.includes(tag.id);
            return (
              <button
                key={tag.id}
                type="button"
                onClick={() => toggleTag(tag.id)}
                className={`px-2.5 py-1 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                  active
                    ? tag.is_productive
                      ? "bg-emerald-50 dark:bg-emerald-950/60 border-emerald-300 dark:border-emerald-700 text-emerald-700 dark:text-emerald-300"
                      : "bg-amber-50 dark:bg-amber-950/60 border-amber-300 dark:border-amber-700 text-amber-700 dark:text-amber-300"
                    : "bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-slate-100 hover:border-slate-300 dark:hover:border-slate-600"
                }`}
              >
                #{tag.name}
                {!tag.is_productive && (
                  <span className="ml-1 text-[10px] opacity-75">(overhead)</span>
                )}
              </button>
            );
          })}
        </div>
      )}

      {error && (
        <div className="mt-3 flex items-center justify-between gap-3 rounded-xl border border-rose-200 dark:border-rose-900/60 bg-rose-50 dark:bg-rose-950/40 px-3 py-2 text-xs text-rose-700 dark:text-rose-300">
          <span>{error}</span>
          {retryAction && (
            <button
              type="button"
              onClick={retryAction}
              disabled={busy}
              className="px-2.5 py-1 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-medium cursor-pointer disabled:opacity-50"
            >
              Retry
            </button>
          )}
        </div>
      )}
      </section>

      <ZenMode
        open={zenOpen}
        running={!!activeEntry}
        projectName={zenProjectName}
        projectColor={zenProjectColor}
        projectMascot={zenProjectMascot}
        note={description}
        elapsedSeconds={elapsedSeconds}
        busy={busy}
        canStart={Boolean(selectedProjectId)}
        onStart={handleStart}
        onStop={handleStop}
        onClose={closeZen}
        error={error}
        onRetry={retryAction}
        goalMinutes={zenGoalMinutes}
        goalProgress={zenGoalProgress}
        goalReached={zenGoalReached}
      />
    </>
  );
}
