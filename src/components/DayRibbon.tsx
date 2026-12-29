"use client";

import { useEffect, useMemo, useState } from "react";
import { addDays, addHours, endOfDay, format, startOfDay } from "date-fns";
import {
  OFFICE_END_HOUR,
  OFFICE_START_HOUR,
  formatDuration,
} from "@/lib/time";
import type { TimeEntryDTO } from "@/db/queries";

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
}: DayRibbonProps) {
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [hoveredInfo, setHoveredInfo] = useState<{
    entry: TimeEntryDTO;
    durationSec: number;
    left: number;
    top: number;
    placeBelow: boolean;
  } | null>(null);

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
        legendProjects: [] as Array<{ id: number; name: string; color: string }>,
        nowPct: null as number | null,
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
      { id: number; name: string; color: string }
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
    };
  }, [dateStr, entries, nowMs]);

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

  return (
    <section
      aria-label="Day timeline"
      className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5 shadow-xs space-y-3"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <h2 className="text-sm font-semibold text-slate-800 dark:text-slate-100">
            Day Ribbon
          </h2>
          <span className="text-xs text-slate-400 dark:text-slate-500">
            Click a block to edit or office-hour gap to log time
          </span>
        </div>

        {legendProjects.length > 0 && (
          <div className="flex flex-wrap items-center gap-3">
            {legendProjects.map((p) => (
              <div key={p.id} className="inline-flex items-center gap-1.5 text-xs">
                <span
                  className="h-2.5 w-2.5 rounded-full shrink-0"
                  style={{ backgroundColor: p.color }}
                />
                <span className="text-slate-600 dark:text-slate-300 font-medium">
                  {p.name}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="overflow-x-auto pb-1">
        <div className="min-w-[640px] relative">
          {/* Ribbon track */}
          <div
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

              return (
                <button
                  key={block.entry.id}
                  type="button"
                  aria-label={label}
                  onClick={(e) => onEditEntry(block.entry, e.currentTarget)}
                  onMouseEnter={(e) => showDetails(block, e.currentTarget)}
                  onMouseLeave={() => setHoveredInfo(null)}
                  onFocus={(e) => showDetails(block, e.currentTarget)}
                  onBlur={() => setHoveredInfo(null)}
                  onTouchStart={(e) => showDetails(block, e.currentTarget)}
                  className="absolute rounded-md shadow-xs ring-1 ring-black/10 dark:ring-white/15 hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-slate-900 dark:focus-visible:outline-white transition-[filter] cursor-pointer flex items-center px-1.5 overflow-hidden text-left"
                  style={{
                    left: `${block.leftPct}%`,
                    width: `${block.widthPct}%`,
                    minWidth: "6px",
                    top: `${4 + block.lane * rowHeightPx}px`,
                    height: `${rowHeightPx - 6}px`,
                    backgroundColor: block.entry.project_color,
                  }}
                >
                  {block.widthPct >= 5 && (
                    <span className="text-[11px] font-medium text-white truncate drop-shadow-[0_1px_1px_rgba(0,0,0,0.4)]">
                      {block.entry.project_name}
                    </span>
                  )}
                </button>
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
                className={`absolute text-[11px] text-slate-400 dark:text-slate-500 tabular-nums ${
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

      {hoveredInfo && (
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
            <span
              className="h-2.5 w-2.5 rounded-full shrink-0"
              style={{ backgroundColor: hoveredInfo.entry.project_color }}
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
