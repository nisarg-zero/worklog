"use client";

import { useEffect, useRef, useState } from "react";
import { addDays, format } from "date-fns";
import { X } from "lucide-react";
import type { ProjectDTO, TagDTO, TimeEntryDTO } from "@/db/queries";

export interface SessionModalProps {
  isOpen: boolean;
  mode: "add" | "edit";
  entry?: TimeEntryDTO | null;
  initialDate: string;
  initialStartTime?: string;
  initialEndTime?: string;
  stopRunning?: boolean;
  projects: ProjectDTO[];
  tags: TagDTO[];
  returnFocusEl?: HTMLElement | null;
  onClose: () => void;
  onSaved: () => void;
}

const FOCUSABLE_SELECTOR =
  'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

export function SessionModal({
  isOpen,
  mode,
  entry,
  initialDate,
  initialStartTime = "10:00",
  initialEndTime = "11:00",
  stopRunning = false,
  projects,
  tags,
  returnFocusEl,
  onClose,
  onSaved,
}: SessionModalProps) {
  const isRunning = mode === "edit" && entry?.ended_at === null;
  const showEndTimeInput = !isRunning || stopRunning;

  const [projectId, setProjectId] = useState<number>(projects[0]?.id ?? 0);
  const [description, setDescription] = useState("");
  const [date, setDate] = useState(initialDate);
  const [startTime, setStartTime] = useState(initialStartTime);
  const [endTime, setEndTime] = useState(initialEndTime);
  const [selectedTagIds, setSelectedTagIds] = useState<number[]>([]);
  const [error, setError] = useState("");
  const [conflicts, setConflicts] = useState<TimeEntryDTO[]>([]);
  const [saving, setSaving] = useState(false);

  const dialogRef = useRef<HTMLDivElement | null>(null);
  const previouslyFocusedRef = useRef<HTMLElement | null>(null);
  const prevSessionKeyRef = useRef<string | null>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!isOpen) {
      prevSessionKeyRef.current = null;
      return;
    }

    const sessionKey = `${mode}:${entry?.id ?? "new"}:${stopRunning ? "stop" : "normal"}`;
    if (prevSessionKeyRef.current === sessionKey) {
      return;
    }
    prevSessionKeyRef.current = sessionKey;

    previouslyFocusedRef.current =
      returnFocusEl ?? (document.activeElement as HTMLElement | null);

    setError("");
    setConflicts([]);
    if (mode === "edit" && entry) {
      const origStart = new Date(entry.started_at);
      setProjectId(entry.project_id);
      setDescription(entry.description);
      setDate(format(origStart, "yyyy-MM-dd"));
      setStartTime(format(origStart, "HH:mm"));
      if (entry.ended_at) {
        setEndTime(format(new Date(entry.ended_at), "HH:mm"));
      } else if (stopRunning) {
        setEndTime(initialEndTime);
      } else {
        setEndTime("");
      }
      setSelectedTagIds(entry.tags.map((t) => t.id));
    } else {
      setProjectId(projects[0]?.id ?? 0);
      setDescription("");
      setDate(initialDate);
      setStartTime(initialStartTime);
      setEndTime(initialEndTime);
      setSelectedTagIds([]);
    }

    const timer = setTimeout(() => {
      const focusables =
        dialogRef.current?.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR);
      focusables?.[0]?.focus();
    }, 0);

    return () => {
      clearTimeout(timer);
    };
  }, [
    isOpen,
    mode,
    entry,
    initialDate,
    initialStartTime,
    initialEndTime,
    stopRunning,
    projects,
    returnFocusEl,
  ]);

  const handleClose = () => {
    onCloseRef.current();
    const target = previouslyFocusedRef.current;
    if (target && typeof target.focus === "function") {
      setTimeout(() => target.focus(), 0);
    }
  };

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        handleClose();
        return;
      }
      if (e.key === "Tab" && dialogRef.current) {
        const focusables = Array.from(
          dialogRef.current.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)
        );
        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey) {
          if (
            document.activeElement === first ||
            !dialogRef.current.contains(document.activeElement)
          ) {
            e.preventDefault();
            last.focus();
          }
        } else {
          if (
            document.activeElement === last ||
            !dialogRef.current.contains(document.activeElement)
          ) {
            e.preventDefault();
            first.focus();
          }
        }
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [isOpen]);

  if (!isOpen) return null;

  const submit = async (allowOverlap = false) => {
    setError("");
    if (!allowOverlap) {
      setConflicts([]);
    }
    if (!date || !startTime) {
      setError("Date and start time are required.");
      return;
    }

    let startedAtIso: string;
    let endedAtIso: string | undefined;

    if (mode === "edit" && entry) {
      const origStart = new Date(entry.started_at);
      const origDateStr = format(origStart, "yyyy-MM-dd");
      const origStartStr = format(origStart, "HH:mm");
      const startUnchanged = date === origDateStr && startTime === origStartStr;

      startedAtIso = startUnchanged
        ? entry.started_at
        : new Date(`${date}T${startTime}:00`).toISOString();

      if (showEndTimeInput) {
        if (!endTime) {
          setError("End time is required.");
          return;
        }
        const origEnd = entry.ended_at ? new Date(entry.ended_at) : null;
        const origEndStr = origEnd ? format(origEnd, "HH:mm") : "";
        const endUnchanged =
          origEnd !== null && date === origDateStr && endTime === origEndStr;

        if (endUnchanged && entry.ended_at) {
          endedAtIso = entry.ended_at;
        } else {
          let endDt = new Date(`${date}T${endTime}:00`);
          if (endTime < startTime) {
            endDt = addDays(endDt, 1);
          }
          if (endDt.getTime() <= new Date(startedAtIso).getTime()) {
            setError("End time must be after start time.");
            return;
          }
          endedAtIso = endDt.toISOString();
        }
      }
    } else {
      if (!endTime) {
        setError("End time is required.");
        return;
      }
      startedAtIso = new Date(`${date}T${startTime}:00`).toISOString();
      let endDt = new Date(`${date}T${endTime}:00`);
      if (endTime < startTime) {
        endDt = addDays(endDt, 1);
      }
      if (endDt.getTime() <= new Date(startedAtIso).getTime()) {
        setError("End time must be after start time.");
        return;
      }
      endedAtIso = endDt.toISOString();
    }

    setSaving(true);
    try {
      const url =
        mode === "edit" && entry ? `/api/entries/${entry.id}` : "/api/entries";
      const method = mode === "edit" ? "PATCH" : "POST";

      const payload: Record<string, unknown> = {
        projectId: projectId || projects[0]?.id,
        description,
        startedAt: startedAtIso,
        tagIds: selectedTagIds,
        allowOverlap,
      };
      if (showEndTimeInput && endedAtIso !== undefined) {
        payload.endedAt = endedAtIso;
      }

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (res.status === 409) {
        const data = await res.json().catch(() => ({}));
        setConflicts(Array.isArray(data.conflicts) ? data.conflicts : []);
        setError("");
        return;
      }

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError(data.error ?? "Failed to save session");
        return;
      }

      handleClose();
      onSaved();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Network error while saving session"
      );
    } finally {
      setSaving(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await submit(false);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/40 dark:bg-slate-950/70 backdrop-blur-[1px] flex items-center justify-center p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) handleClose();
      }}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="session-modal-title"
        className="w-full max-w-md rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-xl"
      >
        <div className="flex items-center justify-between mb-4">
          <h3
            id="session-modal-title"
            className="text-base font-semibold text-slate-900 dark:text-slate-100"
          >
            {mode === "edit"
              ? isRunning
                ? stopRunning
                  ? "Stop Running Session"
                  : "Edit Running Session"
                : "Edit Session"
              : "Add Manual Session"}
          </h3>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Close modal"
            className="p-1 text-slate-400 dark:text-slate-500 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          <div>
            <label className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
              Project
            </label>
            <select
              value={projectId}
              onChange={(e) => setProjectId(Number(e.target.value))}
              className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
            >
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
              Description
            </label>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Optional task note"
              className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500"
            />
          </div>

          <div>
            <label className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
              Date
            </label>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              required
              className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-sm text-slate-900 dark:text-slate-100 dark:[color-scheme:dark]"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
                Start Time
              </label>
              <input
                type="time"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                required
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-sm text-slate-900 dark:text-slate-100 dark:[color-scheme:dark]"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
                End Time
              </label>
              {!showEndTimeInput ? (
                <div className="w-full bg-slate-100 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-sm text-emerald-600 dark:text-emerald-400 font-medium">
                  Running
                </div>
              ) : (
                <input
                  type="time"
                  value={endTime}
                  onChange={(e) => setEndTime(e.target.value)}
                  required
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-sm text-slate-900 dark:text-slate-100 dark:[color-scheme:dark]"
                />
              )}
            </div>
          </div>

          {showEndTimeInput && endTime && startTime && endTime < startTime && (
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              End time is earlier than start time — will be saved as crossing midnight into the next day.
            </p>
          )}

          <div>
            <label className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
              Tags
            </label>
            <div className="flex flex-wrap gap-1.5">
              {tags.map((tag) => {
                const active = selectedTagIds.includes(tag.id);
                return (
                  <button
                    key={tag.id}
                    type="button"
                    onClick={() =>
                      setSelectedTagIds((prev) =>
                        prev.includes(tag.id)
                          ? prev.filter((id) => id !== tag.id)
                          : [...prev, tag.id]
                      )
                    }
                    className={`px-2.5 py-1 rounded-lg text-xs border cursor-pointer ${
                      active
                        ? "bg-emerald-50 dark:bg-emerald-950/60 border-emerald-300 dark:border-emerald-700 text-emerald-700 dark:text-emerald-300"
                        : "bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300"
                    }`}
                  >
                    #{tag.name}
                  </button>
                );
              })}
            </div>
          </div>

          {conflicts.length > 0 && (
            <div className="rounded-xl border border-amber-200 dark:border-amber-900/60 bg-amber-50 dark:bg-amber-950/40 p-3 text-xs text-amber-800 dark:text-amber-200 space-y-2">
              <p className="font-medium">
                This session overlaps with existing work:
              </p>
              <ul className="list-disc pl-4 space-y-0.5">
                {conflicts.map((c) => {
                  const s = format(new Date(c.started_at), "HH:mm");
                  const e = c.ended_at
                    ? format(new Date(c.ended_at), "HH:mm")
                    : "Running";
                  return (
                    <li key={c.id}>
                      <strong>{c.project_name}</strong> ({s} – {e})
                      {c.description ? ` — ${c.description}` : ""}
                    </li>
                  );
                })}
              </ul>
              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setConflicts([])}
                  disabled={saving}
                  className="px-2.5 py-1 rounded-lg border border-amber-300 dark:border-amber-700 bg-white dark:bg-slate-900 text-amber-800 dark:text-amber-200 font-medium cursor-pointer disabled:opacity-50"
                >
                  Go back
                </button>
                <button
                  type="button"
                  onClick={() => submit(true)}
                  disabled={saving}
                  className="px-2.5 py-1 rounded-lg bg-amber-600 hover:bg-amber-500 text-white font-medium cursor-pointer disabled:opacity-50"
                >
                  Save anyway
                </button>
              </div>
            </div>
          )}

          {error && (
            <div className="flex items-center justify-between gap-2 rounded-lg border border-rose-200 dark:border-rose-900/60 bg-rose-50 dark:bg-rose-950/40 px-2.5 py-1.5 text-xs text-rose-600 dark:text-rose-300">
              <span>{error}</span>
              <button
                type="button"
                onClick={() => submit(false)}
                disabled={saving}
                className="px-2 py-0.5 rounded bg-rose-600 hover:bg-rose-500 text-white font-medium cursor-pointer disabled:opacity-50"
              >
                Retry
              </button>
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={handleClose}
              className="px-4 py-2 rounded-xl text-sm text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-medium cursor-pointer disabled:opacity-50"
            >
              {saving
                ? "Saving..."
                : stopRunning && isRunning
                  ? "Save & Stop"
                  : mode === "edit"
                    ? "Save Changes"
                    : "Save Entry"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
