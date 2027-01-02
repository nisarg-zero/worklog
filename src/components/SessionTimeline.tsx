"use client";

import { format } from "date-fns";
import { Pencil, Play, Plus, RotateCcw, Trash2 } from "lucide-react";
import { formatDuration } from "@/lib/time";
import type { TimeEntryDTO } from "@/db/queries";
import { Mascot } from "./Mascot";

interface SessionTimelineProps {
  entries: TimeEntryDTO[];
  activeProjectIds: Set<number>;
  startingSession: boolean;
  pendingDeletes: TimeEntryDTO[];
  deleteError: string | null;
  onAddEntry: (triggerEl?: HTMLElement | null) => void;
  onEditEntry: (entry: TimeEntryDTO, triggerEl?: HTMLElement | null) => void;
  onContinueEntry: (entry: TimeEntryDTO) => void;
  onDeleteEntry: (entry: TimeEntryDTO) => void;
  onUndoDelete: (entryId: number) => void;
}

export function SessionTimeline({
  entries,
  activeProjectIds,
  startingSession,
  pendingDeletes,
  deleteError,
  onAddEntry,
  onEditEntry,
  onContinueEntry,
  onDeleteEntry,
  onUndoDelete,
}: SessionTimelineProps) {
  return (
    <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5 shadow-xs">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-sm font-semibold text-slate-800 dark:text-slate-100">
          Work Sessions ({entries.length})
        </h2>
        <button
          type="button"
          onClick={(e) => onAddEntry(e.currentTarget)}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-xs font-medium text-slate-800 dark:text-slate-200 transition-colors cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          Add Manual Entry
        </button>
      </div>

      {pendingDeletes.length > 0 && (
        <div className="mb-4 space-y-2">
          {pendingDeletes.map((item) => (
            <div
              key={item.id}
              role="status"
              className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 px-3 py-2 text-xs text-slate-700 dark:text-slate-200"
            >
              <span>
                Deleted <strong>{item.project_name}</strong>
                {item.description ? ` — ${item.description}` : ""}.
              </span>
              <button
                type="button"
                onClick={() => onUndoDelete(item.id)}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-900 dark:bg-slate-700 hover:bg-slate-800 dark:hover:bg-slate-600 text-white font-medium cursor-pointer shrink-0"
              >
                <RotateCcw className="w-3 h-3" />
                Undo
              </button>
            </div>
          ))}
        </div>
      )}

      {deleteError && (
        <div className="mb-4 rounded-xl border border-rose-200 dark:border-rose-900/60 bg-rose-50 dark:bg-rose-950/40 px-3 py-2 text-xs text-rose-700 dark:text-rose-300">
          {deleteError}
        </div>
      )}

      {entries.length === 0 ? (
        <div className="py-10 text-center text-sm text-slate-500 dark:text-slate-400">
          No sessions logged for this day yet. Start the timer above or add a
          manual entry.
        </div>
      ) : (
        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {entries.map((entry) => {
            const startLabel = format(new Date(entry.started_at), "HH:mm");
            const endLabel = entry.ended_at
              ? format(new Date(entry.ended_at), "HH:mm")
              : "Running";
            const duration =
              entry.duration_seconds !== null
                ? formatDuration(entry.duration_seconds)
                : "Live";

            return (
              <div
                key={entry.id}
                className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
              >
                <div className="flex items-start sm:items-center gap-3 min-w-0">
                  <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center sm:mt-0">
                    <Mascot
                      mascot={entry.project_mascot}
                      color={entry.project_color}
                      size={20}
                      dotSize={10}
                    />
                  </span>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-medium text-sm text-slate-900 dark:text-slate-100">
                        {entry.project_name}
                      </span>
                      {entry.description && (
                        <span className="text-sm text-slate-500 dark:text-slate-400 truncate">
                          — {entry.description}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-2 mt-1 flex-wrap">
                      <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                        {startLabel} → {endLabel}
                      </span>
                      {entry.tags.map((t) => (
                        <span
                          key={t.id}
                          className={`text-[11px] px-2 py-0.5 rounded-md ${
                            t.is_productive
                              ? "bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300"
                              : "bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300"
                          }`}
                        >
                          #{t.name}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-end gap-2 shrink-0">
                  <span
                    className={`font-mono text-sm tabular-nums mr-1 ${
                      entry.ended_at === null
                        ? "text-emerald-600 dark:text-emerald-400 font-semibold"
                        : "text-slate-700 dark:text-slate-300"
                    }`}
                  >
                    {duration}
                  </span>
                  <button
                    type="button"
                    onClick={(e) => onEditEntry(entry, e.currentTarget)}
                    className="p-1.5 rounded-lg text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                    title="Edit session"
                    aria-label={`Edit ${entry.project_name} session`}
                  >
                    <Pencil className="w-4 h-4" />
                  </button>
                  {entry.ended_at !== null && (() => {
                    const isArchived = !activeProjectIds.has(entry.project_id);
                    const disabled = startingSession || isArchived;
                    const reason = isArchived
                      ? "Cannot continue: project is archived (restore it in Projects)"
                      : `Continue ${entry.project_name} session`;
                    return (
                      <button
                        type="button"
                        disabled={disabled}
                        onClick={() => onContinueEntry(entry)}
                        className="p-1.5 rounded-lg text-slate-500 dark:text-slate-400 hover:text-emerald-600 dark:hover:text-emerald-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                        title={reason}
                        aria-label={reason}
                      >
                        <Play className="w-4 h-4" />
                      </button>
                    );
                  })()}
                  {entry.ended_at !== null && (
                    <button
                      type="button"
                      onClick={() => onDeleteEntry(entry)}
                      className="p-1.5 rounded-lg text-slate-500 dark:text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                      title="Delete session"
                      aria-label={`Delete ${entry.project_name} session`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
