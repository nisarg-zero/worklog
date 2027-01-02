import { NextRequest, NextResponse } from "next/server";
import {
  addHours,
  endOfDay,
  endOfWeek,
  format,
  startOfDay,
  startOfHour,
  startOfWeek,
  subDays,
} from "date-fns";
import { TZDate } from "@date-fns/tz";
import {
  computeSummaryFromEntries,
  getCurrentTimer,
  getEntriesByRange,
  getProjects,
} from "@/db/queries";
import { OFFICE_END_HOUR, OFFICE_START_HOUR } from "@/lib/time";
import { getOptionalSession, unauthorizedResponse } from "@/lib/auth-session";

export const dynamic = "force-dynamic";

function resolveTimeZone(rawTz: string | null): string {
  if (!rawTz) return "UTC";
  try {
    Intl.DateTimeFormat(undefined, { timeZone: rawTz });
    return rawTz;
  } catch {
    return "UTC";
  }
}

export async function GET(req: NextRequest) {
  if (!(await getOptionalSession())) return unauthorizedResponse();
  try {
    const { searchParams } = new URL(req.url);
    const days = Math.min(90, Math.max(1, Number(searchParams.get("days") ?? 7)));
    const timeZone = resolveTimeZone(searchParams.get("tz"));

    const nowMs = Date.now();
    const nowInTz = new TZDate(nowMs, timeZone);
    const rangeStartMs = startOfDay(subDays(nowInTz, Math.max(0, days - 1))).getTime();
    const rangeEndMs = endOfDay(nowInTz).getTime();
    const startUtc = new Date(rangeStartMs).toISOString();
    const endUtc = new Date(rangeEndMs).toISOString();
    const peakFetchStartUtc = subDays(new Date(rangeStartMs), 1).toISOString();

    const [entries, peakRangeEntries, projects, runningTimer] = await Promise.all([
      getEntriesByRange(startUtc, endUtc),
      getEntriesByRange(peakFetchStartUtc, endUtc),
      getProjects(false),
      getCurrentTimer(),
    ]);

    const summary = computeSummaryFromEntries(entries, nowMs);

    // Build daily series for each day in the window (in the caller's time zone)
    const dayMap = new Map<
      string,
      { date: string; label: string; productiveHours: number; overheadHours: number }
    >();

    for (let i = days - 1; i >= 0; i--) {
      const d = subDays(nowInTz, i);
      const key = format(d, "yyyy-MM-dd");
      dayMap.set(key, {
        date: key,
        label: format(d, days <= 7 ? "EEE" : "MM/dd"),
        productiveHours: 0,
        overheadHours: 0,
      });
    }

    for (const entry of entries) {
      const startInTz = new TZDate(new Date(entry.started_at).getTime(), timeZone);
      const dateKey = format(startInTz, "yyyy-MM-dd");
      const durationSec =
        entry.duration_seconds !== null
          ? entry.duration_seconds
          : Math.max(0, Math.round((nowMs - startInTz.getTime()) / 1000));

      const bucket = dayMap.get(dateKey);
      if (bucket) {
        const hours = durationSec / 3600;
        if (entry.is_productive) {
          bucket.productiveHours = Number((bucket.productiveHours + hours).toFixed(2));
        } else {
          bucket.overheadHours = Number((bucket.overheadHours + hours).toFixed(2));
        }
      }
    }

    // Peak hours (0..23) in the caller's time zone, split across clock hours
    const hourProductiveSeconds = new Array<number>(24).fill(0);
    const hourTotalSeconds = new Array<number>(24).fill(0);

    const peakEntriesMap = new Map(peakRangeEntries.map((e) => [e.id, e]));
    if (runningTimer && !peakEntriesMap.has(runningTimer.id)) {
      peakEntriesMap.set(runningTimer.id, runningTimer);
    }

    for (const entry of peakEntriesMap.values()) {
      const entryStartMs = new Date(entry.started_at).getTime();
      const entryEndMs = entry.ended_at
        ? new Date(entry.ended_at).getTime()
        : nowMs;
      const clippedStart = Math.max(entryStartMs, rangeStartMs);
      const clippedEnd = Math.min(entryEndMs, rangeEndMs);
      if (clippedEnd <= clippedStart) continue;

      let cursorMs = clippedStart;
      while (cursorMs < clippedEnd) {
        const tzCursor = new TZDate(cursorMs, timeZone);
        const hour = tzCursor.getHours();
        const nextHourBoundaryMs = addHours(startOfHour(tzCursor), 1).getTime();
        const sliceEndMs = Math.min(clippedEnd, nextHourBoundaryMs);
        if (sliceEndMs <= cursorMs) break;

        const sliceSec = (sliceEndMs - cursorMs) / 1000;
        hourTotalSeconds[hour] += sliceSec;
        if (entry.is_productive) {
          hourProductiveSeconds[hour] += sliceSec;
        }
        cursorMs = sliceEndMs;
      }
    }

    let minPeakHour = OFFICE_START_HOUR;
    let maxPeakHour = OFFICE_END_HOUR - 1;
    for (let h = 0; h < 24; h++) {
      if (hourProductiveSeconds[h] > 0) {
        minPeakHour = Math.min(minPeakHour, h);
        maxPeakHour = Math.max(maxPeakHour, h);
      }
    }

    const hourBuckets = Array.from({ length: 24 }, (_, hour) => ({
      hour,
      label: `${String(hour).padStart(2, "0")}:00`,
      productiveMinutes: Math.round(hourProductiveSeconds[hour] / 60),
      totalMinutes: Math.round(hourTotalSeconds[hour] / 60),
    })).slice(minPeakHour, maxPeakHour + 1);

    const dailySeries = Array.from(dayMap.values());
    const activeDays = dailySeries.filter(
      (d) => d.productiveHours + d.overheadHours > 0
    ).length;

    const projectTargetMap = new Map(
      projects.map((p) => [p.id, p.target_hours_per_week])
    );

    const byProject = summary.byProject.map((p) => ({
      ...p,
      targetHoursPerWeek: projectTargetMap.get(p.projectId) ?? 0,
    }));

    // Weekly goals (Monday..Sunday in caller's time zone, independent of `days`)
    const weekStartParam = searchParams.get("weekStartUtc");
    const weekEndParam = searchParams.get("weekEndUtc");
    const weekStartUtc =
      weekStartParam ??
      startOfWeek(nowInTz, { weekStartsOn: 1 }).toISOString();
    const weekEndUtc =
      weekEndParam ??
      endOfWeek(nowInTz, { weekStartsOn: 1 }).toISOString();

    const weekStartMs = new Date(weekStartUtc).getTime();
    const weekEndMs = new Date(weekEndUtc).getTime();
    const weekFetchStartUtc = subDays(
      new Date(weekStartMs),
      1
    ).toISOString();

    const weekRangeEntries = await getEntriesByRange(
      weekFetchStartUtc,
      weekEndUtc
    );

    const weekEntriesMap = new Map(weekRangeEntries.map((e) => [e.id, e]));
    if (runningTimer && !weekEntriesMap.has(runningTimer.id)) {
      weekEntriesMap.set(runningTimer.id, runningTimer);
    }

    const weekSecondsByProject = new Map<number, number>();
    for (const entry of weekEntriesMap.values()) {
      const s = new Date(entry.started_at).getTime();
      const e = entry.ended_at ? new Date(entry.ended_at).getTime() : nowMs;
      const clippedStart = Math.max(s, weekStartMs);
      const clippedEnd = Math.min(e, weekEndMs);
      if (clippedEnd > clippedStart) {
        const sec = (clippedEnd - clippedStart) / 1000;
        weekSecondsByProject.set(
          entry.project_id,
          (weekSecondsByProject.get(entry.project_id) ?? 0) + sec
        );
      }
    }

    const weeklyGoals = projects
      .filter((p) => p.target_hours_per_week > 0)
      .map((p) => {
        const doneSeconds = weekSecondsByProject.get(p.id) ?? 0;
        const goalSeconds = p.target_hours_per_week * 3600;
        const doneHours = Number((doneSeconds / 3600).toFixed(2));
        const percentage = Math.round((doneSeconds / goalSeconds) * 100);
        const hoursLeft = Number(
          Math.max(0, p.target_hours_per_week - doneSeconds / 3600).toFixed(2)
        );
        return {
          projectId: p.id,
          projectName: p.name,
          color: p.color,
          mascot: p.mascot,
          goalHours: p.target_hours_per_week,
          doneHours,
          doneSeconds: Math.round(doneSeconds),
          percentage,
          hoursLeft,
          reached: doneSeconds >= goalSeconds,
        };
      });

    return NextResponse.json({
      days,
      totals: {
        totalSeconds: summary.totalSeconds,
        productiveSeconds: summary.productiveSeconds,
        overheadSeconds: summary.overheadSeconds,
        focusRatio: summary.focusRatio,
        activeDays,
      },
      byProject,
      weeklyGoals,
      dailySeries,
      peakHours: hourBuckets,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to load analytics" },
      { status: 500 }
    );
  }
}
