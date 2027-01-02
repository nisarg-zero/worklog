"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { addDays, addHours, endOfDay, format, startOfDay } from "date-fns";
import {
  OFFICE_END_HOUR,
  OFFICE_START_HOUR,
  formatDuration,
} from "@/lib/time";
import type { MascotConfig } from "@/lib/mascot";
import type { TimeEntryDTO } from "@/db/queries";
import { Mascot } from "./Mascot";

export interface GapSelection {
  dateStr: string;
  startTime: string;
  endTime: string;
}

interface DayRibbonProps {
  dateStr: string;
  entries: TimeEntryDTO[];
  onEditEntry: (entry: TimeEntryDTO, triggerEl?: HTMLElement | null) => void;
  onSelectGap: (gap: GapSelection, triggerEl?: HTMLElement | null) => void;
  onEntryUpdated: () => void | Promise<void>;
}

const SNAP_MS = 5 * 60 * 1000;
const MIN_DRAG_DURATION_MS = 60 * 1000;
const DRAG_THRESHOLD_PX = 3;

type DragEdge = "start" | "end";

interface DragState {
  pointerId: number;
  entry: TimeEntryDTO;
  edge: DragEdge;
  handleEl: HTMLElement;
  blockButtonEl: HTMLButtonElement | null;
  originClientX: number;
  trackWidth: number;
  rangeStartMs: number;
  rangeEndMs: number;
  dayStartMs: number;
  dayEndMs: number;
  edgeBaselineMs: number;
  originalStartMs: number;
  originalEndMs: number;
  previewStartMs: number;
  previewEndMs: number;
  moved: boolean;
  saving: boolean;
  clientX: number;
  clientY: number;
}

interface DragPreview {
  entryId: number;
  edge: DragEdge;
  previewStartMs: number;
  previewEndMs: number;
  saving: boolean;
  clientX: number;
  clientY: number;
}

interface ClippedBlock {
  entry: TimeEntryDTO;
  clippedStartMs: number;
  clippedEndMs: number;
  leftPct: number;
  widthPct: number;
  lane: number;
}

interface ClickableGap {
  startMs: number;
  endMs: number;
  leftPct: number;
  widthPct: number;
  startTime: string;
  endTime: string;
}

export function DayRibbon({
  dateStr,
  entries,
  onEditEntry,
  onSelectGap,
  onEntryUpdated,
}: DayRibbonProps) {
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [hoveredInfo, setHoveredInfo] = useState<{
    entry: TimeEntryDTO;
    durationSec: number;
    left: number;
    top: number;
    placeBelow: boolean;
  } | null>(null);
  const [dragPreview, setDragPreview] = useState<DragPreview | null>(null);
  const [dragError, setDragError] = useState<string | null>(null);
  const trackRef = useRef<HTMLDivElement | null>(null);
  const dragRef = useRef<DragState | null>(null);
  const onEntryUpdatedRef = useRef(onEntryUpdated);
  onEntryUpdatedRef.current = onEntryUpdated;
  const onEditEntryRef = useRef(onEditEntry);
  onEditEntryRef.current = onEditEntry;

  const hasRunningEntry = entries.some((e) => e.ended_at === null);
  const todayStr = format(new Date(nowMs), "yyyy-MM-dd");
  const isToday = dateStr === todayStr;

  useEffect(() => {
    if (!isToday && !hasRunningEntry) return;
    setNowMs(Date.now());
    const id = setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => clearInterval(id);
  }, [isToday, hasRunningEntry]);

  const {
    visibleStartHour,
    visibleEndHour,
    hourTicks,
    offHoursBeforePct,
    offHoursAfterLeftPct,
    offHoursAfterWidthPct,
    lanesCount,
    blocks,
    gaps,
    legendProjects,
    nowPct,
    rangeStartMs,
    rangeEndMs,
    dayStartMs,
    dayEndMs,
  } = useMemo(() => {
    if (!dateStr) {
      return {
        visibleStartHour: OFFICE_START_HOUR,
        visibleEndHour: OFFICE_END_HOUR,
        hourTicks: [] as number[],
        offHoursBeforePct: 0,
        offHoursAfterLeftPct: 100,
        offHoursAfterWidthPct: 0,
        lanesCount: 1,
        blocks: [] as ClippedBlock[],
        gaps: [] as ClickableGap[],
        legendProjects: [] as Array<{
          id: number;
          name: string;
          color: string;
          mascot: MascotConfig | null;
        }>,
        nowPct: null as number | null,
        rangeStartMs: 0,
        rangeEndMs: 0,
        dayStartMs: 0,
        dayEndMs: 0,
      };
    }

    const baseDate = new Date(`${dateStr}T12:00:00`);
    const dayStart = startOfDay(baseDate);
    const dayStartMs = dayStart.getTime();
    const dayEndMs = addDays(dayStart, 1).getTime();

    const officeStartMs = addHours(dayStart, OFFICE_START_HOUR).getTime();
    const officeEndMs = addHours(dayStart, OFFICE_END_HOUR).getTime();

    const rawBlocks: Array<{
      entry: TimeEntryDTO;
      clippedStartMs: number;
      clippedEndMs: number;
    }> = [];

    const projectMap = new Map<
      number,
      { id: number; name: string; color: string; mascot: MascotConfig | null }
    >();

    for (const entry of entries) {
      const entryStart = new Date(entry.started_at).getTime();
      const entryEnd = entry.ended_at
        ? new Date(entry.ended_at).getTime()
        : nowMs;

      if (Number.isNaN(entryStart) || Number.isNaN(entryEnd)) continue;

      const clippedStart = Math.max(entryStart, dayStartMs);
      const clippedEnd = Math.min(entryEnd, dayEndMs);

      const isActiveOnDay =
        entry.ended_at === null && entryStart <= dayEndMs && nowMs >= dayStartMs;

      if (clippedEnd > clippedStart || isActiveOnDay) {
        const safeEnd = Math.max(clippedEnd, clippedStart);
        rawBlocks.push({
          entry,
          clippedStartMs: clippedStart,
          clippedEndMs: safeEnd,
        });
        if (!projectMap.has(entry.project_id)) {
          projectMap.set(entry.project_id, {
            id: entry.project_id,
            name: entry.project_name,
            color: entry.project_color,
            mascot: entry.project_mascot,
          });
        }
      }
    }

    // Widen visible range if any session falls outside office hours
    let startHr = OFFICE_START_HOUR;
    let endHr = OFFICE_END_HOUR;

    for (const b of rawBlocks) {
      if (b.clippedStartMs < officeStartMs) {
        const sHr = new Date(b.clippedStartMs).getHours();
        startHr = Math.min(startHr, Math.max(0, sHr));
      }
      if (b.clippedEndMs > officeEndMs) {
        if (b.clippedEndMs >= dayEndMs) {
          endHr = 24;
        } else {
          const endDt = new Date(b.clippedEndMs);
          const eHr =
            endDt.getMinutes() > 0 || endDt.getSeconds() > 0
              ? endDt.getHours() + 1
              : endDt.getHours();
          endHr = Math.max(endHr, Math.min(24, eHr));
        }
      }
    }

    const rangeStartMs = addHours(dayStart, startHr).getTime();
    const rangeEndMs = addHours(dayStart, endHr).getTime();
    const totalRangeMs = Math.max(1, rangeEndMs - rangeStartMs);

    const ticks: number[] = [];
    for (let h = startHr; h <= endHr; h++) {
      ticks.push(h);
    }

    rawBlocks.sort(
      (a, b) =>
        a.clippedStartMs - b.clippedStartMs || a.clippedEndMs - b.clippedEndMs
    );

    const laneEnds: number[] = [];
    const packedBlocks: ClippedBlock[] = rawBlocks.map((b) => {
      let assignedLane = laneEnds.findIndex((end) => end <= b.clippedStartMs);
      if (assignedLane === -1) {
        assignedLane = laneEnds.length;
        laneEnds.push(b.clippedEndMs);
      } else {
        laneEnds[assignedLane] = b.clippedEndMs;
      }

      const leftPct = ((b.clippedStartMs - rangeStartMs) / totalRangeMs) * 100;
      const widthPct =
        ((b.clippedEndMs - b.clippedStartMs) / totalRangeMs) * 100;

      return {
        entry: b.entry,
        clippedStartMs: b.clippedStartMs,
        clippedEndMs: b.clippedEndMs,
        leftPct,
        widthPct,
        lane: assignedLane,
      };
    });

    // Clickable gaps cover office hours only, never future time
    const clickableStart = officeStartMs;
    const clickableEndLimit = Math.min(officeEndMs, nowMs);
    const clickableGaps: ClickableGap[] = [];

    if (clickableEndLimit > clickableStart) {
      const merged: Array<{ s: number; e: number }> = [];
      for (const b of rawBlocks) {
        const s = Math.max(b.clippedStartMs, clickableStart);
        const e = Math.min(b.clippedEndMs, clickableEndLimit);
        if (e <= s) continue;
        const last = merged[merged.length - 1];
        if (last && s <= last.e) {
          last.e = Math.max(last.e, e);
        } else {
          merged.push({ s, e });
        }
      }

      let cursor = clickableStart;
      const dayEndLimit = endOfDay(baseDate).getTime();
      const pushGap = (gs: number, ge: number) => {
        const startLabel = format(new Date(gs), "HH:mm");
        const endLabel =
          ge >= dayEndLimit ? "23:59" : format(new Date(ge), "HH:mm");
        if (ge - gs >= 60_000 && startLabel !== endLabel) {
          clickableGaps.push({
            startMs: gs,
            endMs: ge,
            leftPct: ((gs - rangeStartMs) / totalRangeMs) * 100,
            widthPct: ((ge - gs) / totalRangeMs) * 100,
            startTime: startLabel,
            endTime: endLabel,
          });
        }
      };

      for (const interval of merged) {
        if (interval.s > cursor) {
          pushGap(cursor, interval.s);
        }
        cursor = Math.max(cursor, interval.e);
      }
      if (cursor < clickableEndLimit) {
        pushGap(cursor, clickableEndLimit);
      }
    }

    const beforePct =
      rangeStartMs < officeStartMs
        ? ((officeStartMs - rangeStartMs) / totalRangeMs) * 100
        : 0;
    const afterLeftPct =
      rangeEndMs > officeEndMs
        ? ((officeEndMs - rangeStartMs) / totalRangeMs) * 100
        : 100;
    const afterWidthPct =
      rangeEndMs > officeEndMs ? 100 - afterLeftPct : 0;

    const currentNowPct =
      dateStr === format(new Date(nowMs), "yyyy-MM-dd") &&
      nowMs >= rangeStartMs &&
      nowMs <= rangeEndMs
        ? ((nowMs - rangeStartMs) / totalRangeMs) * 100
        : null;

    return {
      visibleStartHour: startHr,
      visibleEndHour: endHr,
      hourTicks: ticks,
      offHoursBeforePct: beforePct,
      offHoursAfterLeftPct: afterLeftPct,
      offHoursAfterWidthPct: afterWidthPct,
      lanesCount: Math.max(1, laneEnds.length),
      blocks: packedBlocks,
      gaps: clickableGaps,
      legendProjects: Array.from(projectMap.values()),
      nowPct: currentNowPct,
      rangeStartMs,
      rangeEndMs,
      dayStartMs,
      dayEndMs,
    };
  }, [dateStr, entries, nowMs]);

  useEffect(() => {
    const finishDrag = async (drag: DragState) => {
      drag.saving = true;
      setDragPreview({
        entryId: drag.entry.id,
        edge: drag.edge,
        previewStartMs: drag.previewStartMs,
        previewEndMs: drag.previewEndMs,
        saving: true,
        clientX: drag.clientX,
        clientY: drag.clientY,
      });
      try {
        const res = await fetch(`/api/entries/${drag.entry.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            startedAt: new Date(drag.previewStartMs).toISOString(),
            endedAt: new Date(drag.previewEndMs).toISOString(),
          }),
        });
        if (!res.ok) {
          const data = await res.json().catch(() => ({}));
          setDragError(
            res.status === 409
              ? "That time overlaps another session, so the block was restored."
              : `Could not adjust session: ${data.error ?? "please try again."}`
          );
        } else {
          await Promise.resolve(onEntryUpdatedRef.current?.());
        }
      } catch (err) {
        setDragError(
          err instanceof Error
            ? err.message
            : "Network error while adjusting session."
        );
      } finally {
        dragRef.current = null;
        setDragPreview(null);
      }
    };

    const handlePointerMove = (e: PointerEvent) => {
      const drag = dragRef.current;
      if (!drag || drag.saving || e.pointerId !== drag.pointerId) return;

      const dx = e.clientX - drag.originClientX;
      if (!drag.moved && Math.abs(dx) < DRAG_THRESHOLD_PX) return;
      drag.moved = true;

      const deltaMs =
        (dx / drag.trackWidth) * (drag.rangeEndMs - drag.rangeStartMs);
      const snapped =
        Math.round((drag.edgeBaselineMs + deltaMs) / SNAP_MS) * SNAP_MS;
      let nextStart = drag.previewStartMs;
      let nextEnd = drag.previewEndMs;

      if (drag.edge === "start") {
        if (snapped <= drag.previewEndMs - MIN_DRAG_DURATION_MS) {
          if (
            drag.originalStartMs < drag.dayStartMs &&
            snapped <= drag.dayStartMs
          ) {
            nextStart = drag.originalStartMs;
          } else {
            nextStart = Math.max(drag.dayStartMs, snapped);
          }
        }
      } else if (snapped >= drag.previewStartMs + MIN_DRAG_DURATION_MS) {
        if (drag.originalEndMs > drag.dayEndMs && snapped >= drag.dayEndMs) {
          nextEnd = drag.originalEndMs;
        } else {
          nextEnd = Math.min(drag.dayEndMs, snapped);
        }
      }

      drag.previewStartMs = nextStart;
      drag.previewEndMs = nextEnd;
      drag.clientX = e.clientX;
      drag.clientY = e.clientY;
      setDragPreview({
        entryId: drag.entry.id,
        edge: drag.edge,
        previewStartMs: nextStart,
        previewEndMs: nextEnd,
        saving: false,
        clientX: e.clientX,
        clientY: e.clientY,
      });
    };

    const handlePointerEnd = (e: PointerEvent) => {
      const drag = dragRef.current;
      if (!drag || drag.saving || e.pointerId !== drag.pointerId) return;
      try {
        if (drag.handleEl.hasPointerCapture(e.pointerId)) {
          drag.handleEl.releasePointerCapture(e.pointerId);
        }
      } catch {
        // Pointer capture may already be released.
      }

      if (e.type === "pointercancel" || !drag.moved) {
        dragRef.current = null;
        setDragPreview(null);
        if (e.type === "pointerup" && !drag.moved && drag.blockButtonEl) {
          onEditEntryRef.current(drag.entry, drag.blockButtonEl);
        }
        return;
      }

      const changed =
        drag.edge === "start"
          ? drag.previewStartMs !== drag.originalStartMs
          : drag.previewEndMs !== drag.originalEndMs;
      if (!changed) {
        dragRef.current = null;
        setDragPreview(null);
        return;
      }

      void finishDrag(drag);
    };

    window.addEventListener("pointermove", handlePointerMove);
    window.addEventListener("pointerup", handlePointerEnd);
    window.addEventListener("pointercancel", handlePointerEnd);
    return () => {
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerup", handlePointerEnd);
      window.removeEventListener("pointercancel", handlePointerEnd);
    };
  }, []);

  const startDrag = (
    e: React.PointerEvent<HTMLSpanElement>,
    block: ClippedBlock,
    edge: DragEdge
  ) => {
    if (block.entry.ended_at === null) return;
    if (dragRef.current) return;
    if (e.pointerType === "mouse" && e.button !== 0) return;
    const track = trackRef.current;
    if (!track || track.clientWidth <= 0) return;
    if (!rangeStartMs || !rangeEndMs || !dayStartMs || !dayEndMs) return;

    e.preventDefault();
    e.stopPropagation();
    const handleEl = e.currentTarget;
    try {
      handleEl.setPointerCapture(e.pointerId);
    } catch {
      // Window listeners still receive the pointer events.
    }

    const originalStartMs = new Date(block.entry.started_at).getTime();
    const originalEndMs = block.entry.ended_at
      ? new Date(block.entry.ended_at).getTime()
      : originalStartMs;

    dragRef.current = {
      pointerId: e.pointerId,
      entry: block.entry,
      edge,
      handleEl,
      blockButtonEl:
        handleEl.parentElement?.querySelector<HTMLButtonElement>(
          "button[data-ribbon-block]"
        ) ?? null,
      originClientX: e.clientX,
      trackWidth: track.clientWidth,
      rangeStartMs,
      rangeEndMs,
      dayStartMs,
      dayEndMs,
      edgeBaselineMs: edge === "start" ? block.clippedStartMs : block.clippedEndMs,
      originalStartMs,
      originalEndMs,
      previewStartMs: originalStartMs,
      previewEndMs: originalEndMs,
      moved: false,
      saving: false,
      clientX: e.clientX,
      clientY: e.clientY,
    };
    setDragError(null);
    setHoveredInfo(null);
  };

  const showDetails = (block: ClippedBlock, el: HTMLElement) => {
    const startMs = new Date(block.entry.started_at).getTime();
    const endMs = block.entry.ended_at
      ? new Date(block.entry.ended_at).getTime()
      : nowMs;
    const durationSec =
      block.entry.duration_seconds !== null
        ? block.entry.duration_seconds
        : Math.max(0, Math.round((endMs - startMs) / 1000));

    const rect = el.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const clampedLeft = Math.min(
      window.innerWidth - 150,
      Math.max(150, centerX)
    );
    const placeBelow = rect.top < 72;
    const top = placeBelow ? rect.bottom + 8 : rect.top - 8;

    setHoveredInfo({
      entry: block.entry,
      durationSec,
      left: clampedLeft,
      top,
      placeBelow,
    });
  };

  if (!dateStr) return null;

  const rowHeightPx = 30;
  const trackHeightPx = lanesCount * rowHeightPx + 8;
  const totalVisibleHours = Math.max(1, visibleEndHour - visibleStartHour);
  const visibleRangeMs = Math.max(1, rangeEndMs - rangeStartMs);

  return (
    <section
      aria-label="Day timeline"
      className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5 shadow-xs space-y-3"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="shrink-0 whitespace-nowrap text-sm font-semibold text-slate-800 dark:text-slate-100">
            Day Ribbon
          </h2>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            Click block to edit · Drag edges to resize · Click gap to log time
          </span>
        </div>

        {legendProjects.length > 0 && (
          <div className="flex flex-wrap items-center gap-3">
            {legendProjects.map((p) => (
              <div key={p.id} className="inline-flex items-center gap-1.5 text-xs">
                <Mascot mascot={p.mascot} color={p.color} size={20} dotSize={10} />
                <span className="text-slate-600 dark:text-slate-300 font-medium">
                  {p.name}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      {dragError && (
        <div
          role="alert"
          className="rounded-xl border border-rose-200 dark:border-rose-900/60 bg-rose-50 dark:bg-rose-950/40 px-3 py-2 text-xs text-rose-700 dark:text-rose-300"
        >
          {dragError}
        </div>
      )}

      <div className="overflow-x-auto pb-1">
        <div className="min-w-[640px] relative">
          {/* Ribbon track */}
          <div
            ref={trackRef}
            className="relative rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-100/80 dark:bg-slate-800/70 overflow-hidden"
            style={{ height: `${trackHeightPx}px` }}
          >
            {/* Lightly marked time outside office hours */}
            {offHoursBeforePct > 0 && (
              <div
                aria-hidden="true"
                className="absolute top-0 bottom-0 left-0 bg-slate-200/55 dark:bg-slate-950/45 pointer-events-none"
                style={{ width: `${offHoursBeforePct}%` }}
              />
            )}
            {offHoursAfterWidthPct > 0 && (
              <div
                aria-hidden="true"
                className="absolute top-0 bottom-0 bg-slate-200/55 dark:bg-slate-950/45 pointer-events-none"
                style={{
                  left: `${offHoursAfterLeftPct}%`,
                  width: `${offHoursAfterWidthPct}%`,
                }}
              />
            )}

            {/* Hourly grid lines */}
            {hourTicks.slice(1, -1).map((hr) => (
              <div
                key={hr}
                aria-hidden="true"
                className="absolute top-0 bottom-0 w-px bg-slate-200/80 dark:bg-slate-700/70 pointer-events-none"
                style={{
                  left: `${((hr - visibleStartHour) / totalVisibleHours) * 100}%`,
                }}
              />
            ))}

            {/* Clickable office-hour gaps (past/current only) */}
            {gaps.map((gap) => (
              <button
                key={`${gap.startMs}-${gap.endMs}`}
                type="button"
                aria-label={`Add manual session from ${gap.startTime} to ${gap.endTime}`}
                onClick={(e) =>
                  onSelectGap(
                    {
                      dateStr,
                      startTime: gap.startTime,
                      endTime: gap.endTime,
                    },
                    e.currentTarget
                  )
                }
                className="absolute top-0 bottom-0 hover:bg-slate-200/70 dark:hover:bg-slate-700/50 focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-emerald-500 transition-colors cursor-pointer"
                style={{
                  left: `${gap.leftPct}%`,
                  width: `${gap.widthPct}%`,
                }}
                title={`Add entry: ${gap.startTime} – ${gap.endTime}`}
              />
            ))}

            {/* Session blocks */}
            {blocks.map((block) => {
              const startStr = format(
                new Date(block.entry.started_at),
                "HH:mm"
              );
              const endStr = block.entry.ended_at
                ? format(new Date(block.entry.ended_at), "HH:mm")
                : "Running";
              const durSec =
                block.entry.duration_seconds !== null
                  ? block.entry.duration_seconds
                  : Math.max(
                      0,
                      Math.round(
                        ((block.entry.ended_at
                          ? new Date(block.entry.ended_at).getTime()
                          : nowMs) -
                          new Date(block.entry.started_at).getTime()) /
                          1000
                      )
                    );
              const label = `${block.entry.project_name}${
                block.entry.description ? `: ${block.entry.description}` : ""
              }, ${startStr} to ${endStr}, ${formatDuration(durSec)}`;
              const isDragging = dragPreview?.entryId === block.entry.id;
              let displayLeftPct = block.leftPct;
              let displayWidthPct = block.widthPct;
              if (isDragging && dragPreview) {
                const clippedStart = Math.max(
                  dragPreview.previewStartMs,
                  rangeStartMs
                );
                const clippedEnd = Math.min(
                  dragPreview.previewEndMs,
                  rangeEndMs
                );
                displayLeftPct =
                  ((clippedStart - rangeStartMs) / visibleRangeMs) * 100;
                displayWidthPct =
                  (Math.max(0, clippedEnd - clippedStart) / visibleRangeMs) * 100;
              }
              const canDrag = block.entry.ended_at !== null;

              return (
                <div
                  key={block.entry.id}
                  className={`group absolute select-none ${
                    isDragging ? "z-20" : ""
                  }`}
                  style={{
                    left: `${displayLeftPct}%`,
                    width: `${displayWidthPct}%`,
                    minWidth: "6px",
                    top: `${4 + block.lane * rowHeightPx}px`,
                    height: `${rowHeightPx - 6}px`,
                  }}
                >
                  <button
                    type="button"
                    data-ribbon-block="true"
                    aria-label={label}
                    onClick={(e) => onEditEntry(block.entry, e.currentTarget)}
                    onMouseEnter={(e) => showDetails(block, e.currentTarget)}
                    onMouseLeave={() => setHoveredInfo(null)}
                    onFocus={(e) => showDetails(block, e.currentTarget)}
                    onBlur={() => setHoveredInfo(null)}
                    onTouchStart={(e) => showDetails(block, e.currentTarget)}
                    className="absolute inset-0 rounded-md shadow-xs ring-1 ring-black/10 dark:ring-white/15 hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-emerald-500 transition-[filter] cursor-pointer flex items-center px-1.5 overflow-hidden text-left"
                    style={{ backgroundColor: block.entry.project_color }}
                  >
                    {displayWidthPct >= 7 && block.entry.project_mascot && (
                      <Mascot
                        mascot={block.entry.project_mascot}
                        color={block.entry.project_color}
                        size={18}
                        dotSize={8}
                        className="mr-1.5"
                      />
                    )}
                    {displayWidthPct >= 5 && (
                      <span className="text-[11px] font-medium text-white truncate drop-shadow-[0_1px_1px_rgba(0,0,0,0.4)]">
                        {block.entry.project_name}
                      </span>
                    )}
                  </button>
                  {canDrag && (
                    <>
                      <span
                        aria-hidden="true"
                        onPointerDown={(e) => startDrag(e, block, "start")}
                        className="absolute left-0 top-0 bottom-0 z-10 flex w-3 sm:w-2 cursor-ew-resize touch-none items-center justify-center rounded-l-md group-hover:bg-white/10"
                      >
                        <span
                          className={`h-3.5 w-0.5 rounded-full bg-white shadow-[0_0_2px_rgba(0,0,0,0.55)] transition-opacity ${
                            isDragging
                              ? "opacity-100"
                              : "opacity-0 group-hover:opacity-100 group-focus-within:opacity-100"
                          }`}
                        />
                      </span>
                      <span
                        aria-hidden="true"
                        onPointerDown={(e) => startDrag(e, block, "end")}
                        className="absolute right-0 top-0 bottom-0 z-10 flex w-3 sm:w-2 cursor-ew-resize touch-none items-center justify-center rounded-r-md group-hover:bg-white/10"
                      >
                        <span
                          className={`h-3.5 w-0.5 rounded-full bg-white shadow-[0_0_2px_rgba(0,0,0,0.55)] transition-opacity ${
                            isDragging
                              ? "opacity-100"
                              : "opacity-0 group-hover:opacity-100 group-focus-within:opacity-100"
                          }`}
                        />
                      </span>
                    </>
                  )}
                </div>
              );
            })}

            {/* Current time "now" marker (only when inside visible range on today) */}
            {nowPct !== null && (
              <div
                aria-hidden="true"
                className="absolute top-0 bottom-0 w-0.5 bg-rose-500 pointer-events-none z-10"
                style={{ left: `${nowPct}%` }}
              >
                <span className="absolute -top-0.5 -translate-x-1/2 px-1 rounded bg-rose-500 text-[9px] font-semibold text-white leading-tight">
                  Now
                </span>
              </div>
            )}
          </div>

          {/* Hourly labels */}
          <div className="relative h-5 mt-1 select-none">
            {hourTicks.map((hr) => (
              <span
                key={hr}
                className={`absolute text-[11px] text-slate-500 dark:text-slate-400 tabular-nums ${
                  hr === visibleStartHour
                    ? "translate-x-0"
                    : hr === visibleEndHour
                      ? "-translate-x-full"
                      : "-translate-x-1/2"
                }`}
                style={{
                  left: `${((hr - visibleStartHour) / totalVisibleHours) * 100}%`,
                }}
              >
                {String(hr).padStart(2, "0")}:00
              </span>
            ))}
          </div>
        </div>
      </div>

      {dragPreview && (() => {
        const viewportWidth =
          typeof window === "undefined" ? 1024 : window.innerWidth;
        const tooltipLeft = Math.min(
          viewportWidth - 96,
          Math.max(96, dragPreview.clientX)
        );
        const tooltipTop = Math.max(56, dragPreview.clientY - 14);
        const dragDurationSec = Math.max(
          0,
          Math.round(
            (dragPreview.previewEndMs - dragPreview.previewStartMs) / 1000
          )
        );
        return (
          <div
            role="status"
            className="fixed pointer-events-none z-50 whitespace-nowrap rounded-lg border border-slate-200 dark:border-slate-700 bg-white/95 dark:bg-slate-800/95 px-2.5 py-1 text-xs font-medium tabular-nums text-slate-700 dark:text-slate-200 shadow-lg"
            style={{
              left: `${tooltipLeft}px`,
              top: `${tooltipTop}px`,
              transform: "translate(-50%, -100%)",
            }}
          >
            {format(new Date(dragPreview.previewStartMs), "HH:mm")} –{" "}
            {format(new Date(dragPreview.previewEndMs), "HH:mm")} ·{" "}
            {dragPreview.saving
              ? "Saving…"
              : formatDuration(dragDurationSec)}
          </div>
        );
      })()}

      {hoveredInfo && !dragPreview && (
        <div
          role="status"
          className="fixed pointer-events-none z-50 max-w-xs sm:max-w-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white/95 dark:bg-slate-800/95 backdrop-blur-xs shadow-lg px-3 py-2 text-xs text-slate-700 dark:text-slate-200 space-y-1"
          style={{
            left: `${hoveredInfo.left}px`,
            top: `${hoveredInfo.top}px`,
            transform: hoveredInfo.placeBelow
              ? "translate(-50%, 0)"
              : "translate(-50%, -100%)",
          }}
        >
          <div className="flex items-center gap-2 min-w-0">
            <Mascot
              mascot={hoveredInfo.entry.project_mascot}
              color={hoveredInfo.entry.project_color}
              size={20}
              dotSize={10}
            />
            <span className="font-semibold text-slate-900 dark:text-slate-100 truncate">
              {hoveredInfo.entry.project_name}
            </span>
          </div>
          {hoveredInfo.entry.description && (
            <p className="text-slate-500 dark:text-slate-400 break-words">
              {hoveredInfo.entry.description}
            </p>
          )}
          <div className="flex items-center justify-between gap-3 tabular-nums text-slate-600 dark:text-slate-300">
            <span>
              {format(new Date(hoveredInfo.entry.started_at), "HH:mm")} →{" "}
              {hoveredInfo.entry.ended_at
                ? format(new Date(hoveredInfo.entry.ended_at), "HH:mm")
                : "Running"}
            </span>
            <span className="font-mono font-semibold text-slate-900 dark:text-slate-100">
              {formatDuration(hoveredInfo.durationSec)}
            </span>
          </div>
        </div>
      )}
    </section>
  );
}
