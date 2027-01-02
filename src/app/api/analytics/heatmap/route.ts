import { NextRequest, NextResponse } from "next/server";
import { addDays, format, startOfDay, startOfMonth, subMonths } from "date-fns";
import { TZDate } from "@date-fns/tz";
import {
  getCurrentTimer,
  getEntriesByRange,
  type TimeEntryDTO,
} from "@/db/queries";
import { getOptionalSession, unauthorizedResponse } from "@/lib/auth-session";

export const dynamic = "force-dynamic";

const DAY_MS = 24 * 60 * 60 * 1000;
const MONTHS_IN_RANGE = 6;

function parseTimeZone(rawTz: string | null): string | null {
  if (!rawTz) return null;
  const candidate = rawTz.trim();
  if (!candidate || !/^[A-Za-z][A-Za-z0-9_+\-/]*$/.test(candidate)) {
    return null;
  }
  try {
    return new Intl.DateTimeFormat("en-US", {
      timeZone: candidate,
    }).resolvedOptions().timeZone;
  } catch {
    return null;
  }
}

export async function GET(req: NextRequest) {
  if (!(await getOptionalSession())) return unauthorizedResponse();
  try {
    const { searchParams } = new URL(req.url);
    const timeZone = parseTimeZone(searchParams.get("tz"));
    if (!timeZone) {
      return NextResponse.json(
        { error: "A valid IANA time zone is required" },
        { status: 400 }
      );
    }

    const nowMs = Date.now();
    const nowInTz = new TZDate(nowMs, timeZone);
    const rangeStartTz = startOfMonth(
      subMonths(startOfMonth(nowInTz), MONTHS_IN_RANGE - 1)
    );
    const rangeStartMs = rangeStartTz.getTime();
    const tomorrowStartMs = startOfDay(addDays(nowInTz, 1)).getTime();

    const dayMap = new Map<
      string,
      { date: string; productiveMs: number; startMs: number }
    >();
    const orderedDays: Array<{ date: string; productiveMs: number }> = [];

    let cursor = startOfDay(rangeStartTz);
    while (cursor.getTime() < tomorrowStartMs) {
      const key = format(cursor, "yyyy-MM-dd");
      const bucket = {
        date: key,
        productiveMs: 0,
        startMs: cursor.getTime(),
      };
      dayMap.set(key, bucket);
      orderedDays.push(bucket);
      cursor = startOfDay(addDays(cursor, 1));
    }

    // Completed sessions are at most 24 hours long, so a one-day lookback
    // finds any session that started before the range but overlaps it.
    const fetchStartUtc = new Date(rangeStartMs - DAY_MS).toISOString();
    const fetchEndUtc = new Date(tomorrowStartMs).toISOString();
    const [rangeEntries, runningTimer] = await Promise.all([
      getEntriesByRange(fetchStartUtc, fetchEndUtc),
      getCurrentTimer(),
    ]);

    const entriesById = new Map<number, TimeEntryDTO>();
    for (const entry of rangeEntries) {
      entriesById.set(entry.id, entry);
    }
    if (runningTimer) {
      entriesById.set(runningTimer.id, runningTimer);
    }

    const rangeEndMs = Math.min(nowMs, tomorrowStartMs);
    for (const entry of entriesById.values()) {
      if (!entry.is_productive) continue;

      const entryStartMs = new Date(entry.started_at).getTime();
      const entryEndMs = entry.ended_at
        ? new Date(entry.ended_at).getTime()
        : nowMs;
      if (!Number.isFinite(entryStartMs) || !Number.isFinite(entryEndMs)) {
        continue;
      }

      const clippedStartMs = Math.max(entryStartMs, rangeStartMs);
      const clippedEndMs = Math.min(entryEndMs, rangeEndMs);
      if (clippedEndMs <= clippedStartMs) continue;

      let segmentStartMs = clippedStartMs;
      while (segmentStartMs < clippedEndMs) {
        const segmentTz = new TZDate(segmentStartMs, timeZone);
        const key = format(segmentTz, "yyyy-MM-dd");
        const bucket = dayMap.get(key);
        if (!bucket) break;

        const nextDayStartMs = startOfDay(addDays(segmentTz, 1)).getTime();
        const segmentEndMs = Math.min(clippedEndMs, nextDayStartMs);
        if (segmentEndMs <= segmentStartMs) break;

        bucket.productiveMs += segmentEndMs - segmentStartMs;
        segmentStartMs = segmentEndMs;
      }
    }

    return NextResponse.json({
      timeZone,
      rangeStart: orderedDays[0]?.date ?? format(rangeStartTz, "yyyy-MM-dd"),
      rangeEnd: orderedDays[orderedDays.length - 1]?.date ?? format(nowInTz, "yyyy-MM-dd"),
      days: orderedDays.map((day) => ({
        date: day.date,
        productiveSeconds: Math.round(day.productiveMs / 1000),
      })),
    });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : "Failed to load activity heatmap",
      },
      { status: 500 }
    );
  }
}
