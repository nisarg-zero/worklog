import { NextRequest, NextResponse } from "next/server";
import { ValidationError, startTimer } from "@/db/queries";
import { getOptionalSession, unauthorizedResponse } from "@/lib/auth-session";

export async function POST(req: NextRequest) {
  if (!(await getOptionalSession())) return unauthorizedResponse();
  try {
    const body = await req.json();
    const projectId = Number(body.projectId);
    if (!Number.isInteger(projectId) || projectId <= 0) {
      return NextResponse.json(
        { error: "projectId must be a positive integer" },
        { status: 400 }
      );
    }

    const entry = await startTimer({
      projectId,
      description: typeof body.description === "string" ? body.description : "",
      tagIds: Array.isArray(body.tagIds) ? body.tagIds.map(Number) : [],
    });

    return NextResponse.json({ entry }, { status: 201 });
  } catch (err) {
    if (err instanceof ValidationError) {
      return NextResponse.json({ error: err.message }, { status: 400 });
    }
    return NextResponse.json(
      { error: "Failed to start timer" },
      { status: 500 }
    );
  }
}
