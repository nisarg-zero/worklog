import { NextRequest, NextResponse } from "next/server";
import {
  OverlapError,
  ValidationError,
  computeSummaryFromEntries,
  createManualEntry,
  getEntriesByRange,
} from "@/db/queries";
import { getOptionalSession, unauthorizedResponse } from "@/lib/auth-session";

export const dynamic = "force-dynamic";

function utcDayRange(dateParam?: string): {
  startUtc: string;
  endUtc: string;
  dateStr: string;
} {
  const dateStr =
    dateParam && /^\d{4}-\d{2}-\d{2}$/.test(dateParam)
      ? dateParam
      : new Date().toISOString().slice(0, 10);
  return {
    startUtc: `${dateStr}T00:00:00.000Z`,
    endUtc: `${dateStr}T23:59:59.999Z`,
    dateStr,
  };
}

export async function GET(req: NextRequest) {
  if (!(await getOptionalSession())) return unauthorizedResponse();
  try {
    const { searchParams } = new URL(req.url);
    const dateParam = searchParams.get("date") ?? undefined;
    const startUtcParam = searchParams.get("startUtc");
    const endUtcParam = searchParams.get("endUtc");

    const range =
      startUtcParam && endUtcParam
        ? { startUtc: startUtcParam, endUtc: endUtcParam, dateStr: dateParam ?? "" }
        : utcDayRange(dateParam);

    const entries = await getEntriesByRange(range.startUtc, range.endUtc);
    const summary = computeSummaryFromEntries(entries);

    return NextResponse.json({
      date: range.dateStr,
      entries,
      summary,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to load entries" },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  if (!(await getOptionalSession())) return unauthorizedResponse();
  try {
    const body = await req.json();
    const projectId = Number(body.projectId);
    if (!Number.isInteger(projectId) || projectId <= 0 || !body.startedAt || !body.endedAt) {
      return NextResponse.json(
        { error: "projectId, startedAt, and endedAt are required" },
        { status: 400 }
      );
    }

    const entry = await createManualEntry({
      projectId,
      description: typeof body.description === "string" ? body.description : "",
      startedAt: String(body.startedAt),
      endedAt: String(body.endedAt),
      tagIds: Array.isArray(body.tagIds) ? body.tagIds.map(Number) : [],
      allowOverlap: body.allowOverlap === true,
    });

    return NextResponse.json({ entry }, { status: 201 });
  } catch (err) {
    if (err instanceof OverlapError) {
      return NextResponse.json(
        { error: err.message, conflicts: err.conflicts },
        { status: 409 }
      );
    }
    if (err instanceof ValidationError) {
      return NextResponse.json({ error: err.message }, { status: 400 });
    }
    return NextResponse.json(
      { error: "Failed to create entry" },
      { status: 500 }
    );
  }
}
