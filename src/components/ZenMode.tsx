"use client";

import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { Play, Square, X } from "lucide-react";
import { formatDuration, formatHoursMinutes } from "@/lib/time";
import type { MascotConfig } from "@/lib/mascot";
import { Mascot } from "./Mascot";

const ZEN_RING_RADIUS = 46;
const ZEN_RING_CIRCUMFERENCE = 2 * Math.PI * ZEN_RING_RADIUS;

interface ZenModeProps {
  open: boolean;
  running: boolean;
  projectName: string;
  projectColor: string;
  projectMascot: MascotConfig | null;
  note: string;
  elapsedSeconds: number;
  busy: boolean;
  canStart: boolean;
  onStart: () => void;
  onStop: () => void;
  onClose: () => void;
  error: string | null;
  onRetry: (() => void) | null;
  goalMinutes: number | null;
  goalProgress: number;
  goalReached: boolean;
}

export function ZenMode({
  open,
  running,
  projectName,
  projectColor,
  projectMascot,
  note,
  elapsedSeconds,
  busy,
  canStart,
  onStart,
  onStop,
  onClose,
  error,
  onRetry,
  goalMinutes,
  goalProgress,
  goalReached,
}: ZenModeProps) {
  const dialogRef = useRef<HTMLDivElement>(null);
  const primaryButtonRef = useRef<HTMLButtonElement>(null);
  const exitButtonRef = useRef<HTMLButtonElement>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!open) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        event.stopPropagation();
        onCloseRef.current();
        return;
      }
      if (event.key !== "Tab") return;
      const dialog = dialogRef.current;
      if (!dialog) return;

      const focusables = Array.from(
        dialog.querySelectorAll<HTMLElement>(
          'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
        )
      ).filter((element) => element.getAttribute("aria-hidden") !== "true");

      if (focusables.length === 0) {
        event.preventDefault();
        dialog.focus();
        return;
      }

      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      const active = document.activeElement as HTMLElement | null;
      const activeIndex = active ? focusables.indexOf(active) : -1;

      if (activeIndex === -1) {
        event.preventDefault();
        (event.shiftKey ? last : first).focus();
        return;
      }
      if (event.shiftKey && active === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && active === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [open]);

  // Keep focus inside the dialog, including when Start/Stop switches buttons.
  useEffect(() => {
    if (!open) return;
    const dialog = dialogRef.current;
    if (dialog && !dialog.contains(document.activeElement)) {
      (primaryButtonRef.current ?? exitButtonRef.current)?.focus();
    }
  }, [open, running, busy, error]);

  if (!open || typeof document === "undefined") return null;

  const showGoalRing = goalMinutes !== null && goalMinutes > 0;
  const targetSeconds = showGoalRing ? goalMinutes * 60 : 0;
  const progress = showGoalRing ? Math.min(1, Math.max(0, goalProgress)) : 0;
  const ringDashOffset = ZEN_RING_CIRCUMFERENCE * (1 - progress);
  const goalElapsedLabel = formatHoursMinutes(elapsedSeconds);
  const goalTargetLabel = formatHoursMinutes(targetSeconds);
  const ringLabel = !showGoalRing
    ? ""
    : goalReached
      ? `Focus goal reached: ${goalElapsedLabel} elapsed of ${goalTargetLabel} target`
      : `Focus goal progress: ${goalElapsedLabel} elapsed of ${goalTargetLabel} target, ${Math.floor(progress * 100)}%`;
  const noteText = note.trim();

  const overlay = (
    <div
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-label="Zen mode"
      tabIndex={-1}
      className="fixed inset-0 z-50 flex h-dvh w-full flex-col overflow-y-auto bg-slate-950 text-slate-100"
    >
      <div className="flex min-h-full w-full flex-col px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-[max(1.25rem,env(safe-area-inset-top))] sm:px-8 sm:pb-6 sm:pt-6">
        <div className="flex items-center justify-between gap-4">
          <div className="flex min-w-0 items-center gap-2.5">
            <Mascot
              mascot={projectMascot}
              color={projectColor}
              size={28}
              dotSize={12}
            />
            <span className="truncate text-base font-semibold text-slate-100 sm:text-lg">
              {projectName}
            </span>
          </div>
          <button
            ref={exitButtonRef}
            type="button"
            onClick={onClose}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900/70 px-3 py-2 text-sm font-medium text-slate-200 transition-colors hover:border-slate-600 hover:bg-slate-800 hover:text-white cursor-pointer"
          >
            <X className="h-4 w-4" aria-hidden="true" />
            Exit
          </button>
        </div>

        <div className="flex flex-1 flex-col items-center justify-center gap-5 py-6 text-center">
          <p
            className={`max-w-[min(90vw,42rem)] break-words text-base sm:text-xl ${
              noteText ? "text-slate-300" : "text-slate-500"
            }`}
          >
            {noteText || "No task note"}
          </p>

          {showGoalRing ? (
            <div
              className="relative flex items-center justify-center"
              style={{ width: "min(72vw, 48vh, 22rem)", height: "min(72vw, 48vh, 22rem)" }}
            >
              <svg
                viewBox="0 0 100 100"
                role="img"
                aria-label={ringLabel}
                className="absolute inset-0 h-full w-full -rotate-90"
              >
                <circle
                  cx="50"
                  cy="50"
                  r={ZEN_RING_RADIUS}
                  fill="none"
                  strokeWidth="2.5"
                  className="stroke-slate-800"
                />
                <circle
                  cx="50"
                  cy="50"
                  r={ZEN_RING_RADIUS}
                  fill="none"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeDasharray={ZEN_RING_CIRCUMFERENCE}
                  strokeDashoffset={ringDashOffset}
                  className="stroke-emerald-400 motion-safe:transition-[stroke-dashoffset] motion-safe:duration-500"
                />
              </svg>
              <div className="font-mono text-[clamp(1.75rem,9vmin,3.5rem)] font-semibold tabular-nums tracking-tight text-slate-50">
                {formatDuration(elapsedSeconds)}
              </div>
            </div>
          ) : (
            <div className="font-mono text-[clamp(2.25rem,12vmin,5rem)] font-semibold tabular-nums tracking-tight text-slate-50">
              {formatDuration(elapsedSeconds)}
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="flex w-full max-w-md flex-col items-center justify-between gap-3 rounded-xl border border-rose-800/70 bg-rose-950/60 px-3 py-2 text-sm text-rose-200 sm:flex-row"
            >
              <span className="break-words">{error}</span>
              {onRetry && (
                <button
                  type="button"
                  onClick={onRetry}
                  disabled={busy}
                  className="shrink-0 rounded-lg bg-rose-600 px-3 py-1.5 font-medium text-white transition-colors hover:bg-rose-500 disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
                >
                  Retry
                </button>
              )}
            </div>
          )}

          {running ? (
            <button
              ref={primaryButtonRef}
              type="button"
              onClick={onStop}
              disabled={busy}
              className="inline-flex items-center gap-2 rounded-xl bg-rose-600 px-6 py-3 text-base font-medium text-white transition-colors hover:bg-rose-500 disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
            >
              <Square className="h-4 w-4 fill-current" aria-hidden="true" />
              Stop
            </button>
          ) : (
            <button
              ref={primaryButtonRef}
              type="button"
              onClick={onStart}
              disabled={busy || !canStart}
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-6 py-3 text-base font-medium text-white transition-colors hover:bg-emerald-500 disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
            >
              <Play className="h-4 w-4 fill-current" aria-hidden="true" />
              Start
            </button>
          )}
        </div>
      </div>
    </div>
  );

  return createPortal(overlay, document.body);
}
