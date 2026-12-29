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
import { Play, Square, Tag as TagIcon } from "lucide-react";
import { formatDuration } from "@/lib/time";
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
    [busy, flushPendingSave, onChanged]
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
  const runningCardStyle = runningProjectColor
    ? ({ "--running-color": runningProjectColor } as CSSProperties)
    : undefined;

  return (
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
          <span
            className="h-3 w-3 rounded-full shrink-0"
            style={{ backgroundColor: activeProject?.color ?? "#3b82f6" }}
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
                      <span
                        className="h-2.5 w-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: s.projectColor }}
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
                <span
                  aria-hidden="true"
                  className="h-2 w-2 rounded-full shrink-0"
                  style={{ backgroundColor: runningProjectColor ?? undefined }}
                />
                <span className="truncate">{runningProjectName}</span>
              </span>
            )}
            <div className="font-mono text-3xl sm:text-4xl font-semibold tabular-nums tracking-tight text-slate-900 dark:text-slate-100 min-w-[108px] text-right">
              {formatDuration(elapsedSeconds)}
            </div>
          </div>

          {activeEntry ? (
            <div className="flex items-center gap-2">
              <button
                onClick={handleStop}
                disabled={busy}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-sm font-medium transition-colors cursor-pointer disabled:opacity-50"
              >
                <Square className="w-4 h-4 fill-current" />
                Stop
              </button>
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
            <button
              onClick={handleStart}
              disabled={busy || !selectedProjectId}
              className="inline-flex items-center gap-2 px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-medium transition-colors cursor-pointer disabled:opacity-50"
            >
              <Play className="w-4 h-4 fill-current" />
              Start
            </button>
          )}
        </div>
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
  );
}
