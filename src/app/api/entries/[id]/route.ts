import { NextRequest, NextResponse } from "next/server";
import {
  OverlapError,
  ValidationError,
  deleteEntry,
  updateEntry,
} from "@/db/queries";
import { getOptionalSession, unauthorizedResponse } from "@/lib/auth-session";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  if (!(await getOptionalSession())) return unauthorizedResponse();
  try {
    const { id } = await context.params;
    const entryId = Number(id);
    if (!Number.isInteger(entryId) || entryId <= 0) {
      return NextResponse.json({ error: "Invalid entry id" }, { status: 400 });
    }

    const body = await req.json();
    const updated = await updateEntry(entryId, {
      projectId:
        body.projectId !== undefined ? Number(body.projectId) : undefined,
      description:
        typeof body.description === "string" ? body.description : undefined,
      startedAt:
        typeof body.startedAt === "string" ? body.startedAt : undefined,
      endedAt:
        body.endedAt === null || typeof body.endedAt === "string"
          ? body.endedAt
          : undefined,
      tagIds: Array.isArray(body.tagIds)
        ? body.tagIds.map(Number)
        : undefined,
      allowOverlap: body.allowOverlap === true,
    });

    if (!updated) {
      return NextResponse.json({ error: "Entry not found" }, { status: 404 });
    }

    return NextResponse.json({ entry: updated });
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
      { error: "Failed to update entry" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  if (!(await getOptionalSession())) return unauthorizedResponse();
  try {
    const { id } = await context.params;
    const entryId = Number(id);
    if (Number.isNaN(entryId)) {
      return NextResponse.json({ error: "Invalid entry id" }, { status: 400 });
    }

    const deleted = await deleteEntry(entryId);
    if (!deleted) {
      return NextResponse.json({ error: "Entry not found" }, { status: 404 });
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to delete entry" },
      { status: 500 }
    );
  }
}
