"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { addDays, format, startOfWeek } from "date-fns";
import { formatHoursMinutes } from "@/lib/time";

interface HeatmapDay {
  date: string;
  productiveSeconds: number;
}

interface HeatmapData {
  timeZone: string;
  rangeStart: string;
  rangeEnd: string;
  days: HeatmapDay[];
}

interface HeatmapCell {
  date: string;
  productiveSeconds: number;
  level: number;
}

interface HeatmapWeek {
  key: string;
  monthLabel: string | null;
  days: Array<HeatmapCell | null>;
}

interface TooltipState {
  dateKey: string;
  productiveSeconds: number;
  left: number;
  top: number;
  placeBelow: boolean;
}

const WEEKDAY_LABELS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const TOOLTIP_HALF_WIDTH = 88;

const LEVEL_CLASSES = [
  "bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700",
  "bg-emerald-200 dark:bg-emerald-900",
  "bg-emerald-400 dark:bg-emerald-700",
  "bg-emerald-600 dark:bg-emerald-500",
  "bg-emerald-800 dark:bg-emerald-300",
];

function parseDateKey(dateKey: string): Date {
  const [year, month, day] = dateKey.split("-").map(Number);
  return new Date(year, month - 1, day, 12);
}

function getLevel(seconds: number): number {
  if (seconds <= 0) return 0;
  if (seconds < 3 * 3600) return 1;
  if (seconds < 5 * 3600) return 2;
  if (seconds < 7 * 3600) return 3;
  return 4;
}

function formatDayLabel(dateKey: string): string {
  return format(parseDateKey(dateKey), "EEE, MMM d, yyyy");
}

export function ActivityHeatmap() {
  const [data, setData] = useState<HeatmapData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [requestKey, setRequestKey] = useState(0);
  const [tooltip, setTooltip] = useState<TooltipState | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const lastPointerTypeRef = useRef<string>("mouse");
  const touchTooltipDateRef = useRef<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      setLoading(true);
      setError(null);
      try {
        const tz =
          Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
        const res = await fetch(
          `/api/analytics/heatmap?tz=${encodeURIComponent(tz)}`
        );
        const body = await res.json().catch(() => ({}));
        if (!res.ok) {
          throw new Error(body.error ?? "Failed to load activity heatmap");
        }
        if (!cancelled) {
          setData(body as HeatmapData);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error ? err.message : "Failed to load activity heatmap"
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    void load();
    return () => {
      cancelled = true;
    };
  }, [requestKey]);

  const weeks = useMemo<HeatmapWeek[]>(() => {
    if (!data || data.days.length === 0) return [];
    const dayByDate = new Map(data.days.map((day) => [day.date, day]));
    const gridStart = startOfWeek(parseDateKey(data.rangeStart), {
      weekStartsOn: 1,
    });
    const gridEnd = addDays(
      startOfWeek(parseDateKey(data.rangeEnd), { weekStartsOn: 1 }),
      6
    );

    const result: HeatmapWeek[] = [];
    let weekStart = gridStart;
    while (weekStart.getTime() <= gridEnd.getTime()) {
      const days: Array<HeatmapCell | null> = [];
      let monthLabel: string | null = null;
      for (let offset = 0; offset < 7; offset++) {
        const date = addDays(weekStart, offset);
        const key = format(date, "yyyy-MM-dd");
        const day = dayByDate.get(key);
        if (!day) {
          days.push(null);
          continue;
        }
        const cellDate = parseDateKey(key);
        if (result.length === 0 || cellDate.getDate() === 1) {
          monthLabel = format(cellDate, "MMM");
        }
        days.push({
          date: day.date,
          productiveSeconds: day.productiveSeconds,
          level: getLevel(day.productiveSeconds),
        });
      }
      result.push({ key: format(weekStart, "yyyy-MM-dd"), monthLabel, days });
      weekStart = addDays(weekStart, 7);
    }
    return result;
  }, [data]);

  const isEmpty = useMemo(
    () =>
      !!data &&
      data.days.every((day) => day.productiveSeconds <= 0),
    [data]
  );

  useEffect(() => {
    if (!data || isEmpty) return;
    const el = scrollRef.current;
    if (!el) return;
    el.scrollLeft = el.scrollWidth;
  }, [data, isEmpty]);

  useEffect(() => {
    if (!tooltip) return;
    const hideTooltip = () => {
      touchTooltipDateRef.current = null;
      setTooltip(null);
    };
    const handlePointerDown = (e: PointerEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target?.closest("[data-heatmap-day]")) {
        hideTooltip();
      }
    };
    window.addEventListener("scroll", hideTooltip, true);
    window.addEventListener("resize", hideTooltip);
    document.addEventListener("pointerdown", handlePointerDown);
    return () => {
      window.removeEventListener("scroll", hideTooltip, true);
      window.removeEventListener("resize", hideTooltip);
      document.removeEventListener("pointerdown", handlePointerDown);
    };
  }, [tooltip]);

  const showTooltip = useCallback(
    (cell: HeatmapCell, el: HTMLElement) => {
      const rect = el.getBoundingClientRect();
      const viewportWidth = window.innerWidth;
      const left = Math.min(
        viewportWidth - TOOLTIP_HALF_WIDTH - 8,
        Math.max(TOOLTIP_HALF_WIDTH + 8, rect.left + rect.width / 2)
      );
      const placeBelow = rect.top < 86;
      setTooltip({
        dateKey: cell.date,
        productiveSeconds: cell.productiveSeconds,
        left,
        top: placeBelow ? rect.bottom + 8 : rect.top - 8,
        placeBelow,
      });
    },
    []
  );

  return (
    <>
      <section
        aria-labelledby="activity-heatmap-heading"
        className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5 shadow-xs space-y-4"
      >
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2
            id="activity-heatmap-heading"
            className="text-sm font-semibold text-slate-800 dark:text-slate-100"
          >
            Activity Heatmap
          </h2>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            Productive time · Last 6 months
          </span>
        </div>

        {loading && (
          <div
            role="status"
            className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 p-4"
          >
            <span className="sr-only">Loading activity heatmap...</span>
            <div
              aria-hidden="true"
              className="h-32 rounded-lg bg-slate-100 dark:bg-slate-800 animate-pulse"
            />
          </div>
        )}

        {!loading && error && (
          <div
            role="alert"
            className="flex items-center justify-between gap-3 rounded-xl border border-rose-200 dark:border-rose-900/60 bg-rose-50 dark:bg-rose-950/40 px-4 py-3 text-sm text-rose-700 dark:text-rose-300"
          >
            <span>{error}</span>
            <button
              type="button"
              onClick={() => setRequestKey((key) => key + 1)}
              className="shrink-0 px-3 py-1 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-medium cursor-pointer"
            >
              Retry
            </button>
          </div>
        )}

        {!loading && !error && isEmpty && (
          <div className="rounded-xl border border-dashed border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/40 px-4 py-8 text-center text-sm text-slate-500 dark:text-slate-400">
            No productive time logged in the last 6 months yet.
          </div>
        )}

        {!loading && !error && data && !isEmpty && weeks.length > 0 && (
          <>
            <div className="flex gap-2">
              <div className="shrink-0" aria-hidden="true">
                <div className="h-4" />
                <div className="mt-1 grid grid-rows-[repeat(7,14px)] gap-1">
                  {WEEKDAY_LABELS.map((label) => (
                    <span
                      key={label}
                      className="flex h-3.5 items-center text-[10px] leading-none text-slate-500 dark:text-slate-400"
                    >
                      {label}
                    </span>
                  ))}
                </div>
              </div>

              <div
                ref={scrollRef}
                className="min-w-0 flex-1 overflow-x-auto pb-1"
              >
                <div className="w-max">
                  <div className="flex h-4 gap-1" aria-hidden="true">
                    {weeks.map((week) => (
                      <div
                        key={week.key}
                        className="w-3.5 shrink-0 overflow-visible whitespace-nowrap text-[10px] leading-4 font-medium text-slate-500 dark:text-slate-400"
                      >
                        {week.monthLabel ?? ""}
                      </div>
                    ))}
                  </div>

                  <div className="mt-1 flex gap-1">
                    {weeks.map((week) => (
                      <div key={week.key} className="flex flex-col gap-1">
                        {week.days.map((cell, index) => {
                          if (!cell) {
                            return (
                              <span
                                key={`${week.key}-${index}`}
                                aria-hidden="true"
                                className="h-3.5 w-3.5 shrink-0"
                              />
                            );
                          }
                          const label = `${formatDayLabel(cell.date)}: ${formatHoursMinutes(
                            cell.productiveSeconds
                          )} productive`;
                          return (
                            <Link
                              key={cell.date}
                              href={`/?date=${cell.date}`}
                              data-heatmap-day="true"
                              aria-label={label}
                              onPointerDown={(e) => {
                                lastPointerTypeRef.current = e.pointerType;
                                if (e.pointerType !== "mouse") {
                                  showTooltip(cell, e.currentTarget);
                                } else {
                                  touchTooltipDateRef.current = null;
                                }
                              }}
                              onClick={(e) => {
                                if (
                                  lastPointerTypeRef.current === "touch" ||
                                  lastPointerTypeRef.current === "pen"
                                ) {
                                  if (touchTooltipDateRef.current !== cell.date) {
                                    e.preventDefault();
                                    touchTooltipDateRef.current = cell.date;
                                    showTooltip(cell, e.currentTarget);
                                    return;
                                  }
                                  touchTooltipDateRef.current = null;
                                }
                              }}
                              onMouseEnter={(e) => showTooltip(cell, e.currentTarget)}
                              onMouseLeave={() => {
                                if (!touchTooltipDateRef.current) {
                                  setTooltip(null);
                                }
                              }}
                              onFocus={(e) => showTooltip(cell, e.currentTarget)}
                              onBlur={() => setTooltip(null)}
                              className={`block h-3.5 w-3.5 shrink-0 rounded-[3px] transition-[filter,box-shadow] hover:brightness-110 hover:ring-2 hover:ring-emerald-500/50 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-emerald-500 ${LEVEL_CLASSES[cell.level]}`}
                            />
                          );
                        })}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Each square is one day of productive time.
              </p>
              <div className="flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
                <span>Less</span>
                {LEVEL_CLASSES.map((className, index) => (
                  <span
                    key={index}
                    className={`h-3 w-3 rounded-[3px] ${className}`}
                  />
                ))}
                <span>More</span>
              </div>
            </div>
          </>
        )}
      </section>

      {tooltip &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            role="status"
            className="fixed pointer-events-none z-50 whitespace-nowrap rounded-lg border border-slate-200 dark:border-slate-700 bg-white/95 dark:bg-slate-800/95 px-2.5 py-1.5 text-xs text-slate-700 dark:text-slate-200 shadow-lg"
            style={{
              left: `${tooltip.left}px`,
              top: `${tooltip.top}px`,
              transform: tooltip.placeBelow
                ? "translate(-50%, 0)"
                : "translate(-50%, -100%)",
            }}
          >
            <div className="font-medium text-slate-800 dark:text-slate-100">
              {formatDayLabel(tooltip.dateKey)}
            </div>
            <div className="tabular-nums text-slate-500 dark:text-slate-400">
              {formatHoursMinutes(tooltip.productiveSeconds)} productive
            </div>
          </div>,
          document.body
        )}
    </>
  );
}
