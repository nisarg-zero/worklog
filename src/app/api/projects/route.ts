import { NextRequest, NextResponse } from "next/server";
import {
  ValidationError,
  createProject,
  getProjects,
  updateProject,
} from "@/db/queries";
import { getOptionalSession, unauthorizedResponse } from "@/lib/auth-session";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  if (!(await getOptionalSession())) return unauthorizedResponse();
  try {
    const { searchParams } = new URL(req.url);
    const includeArchived = searchParams.get("includeArchived") === "1";
    const projects = await getProjects(includeArchived);
    return NextResponse.json({ projects });
  } catch {
    return NextResponse.json(
      { error: "Failed to load projects" },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  if (!(await getOptionalSession())) return unauthorizedResponse();
  try {
    const body = await req.json();
    if (typeof body.name !== "string") {
      return NextResponse.json(
        { error: "Project name is required" },
        { status: 400 }
      );
    }

    const project = await createProject({
      name: body.name,
      color: typeof body.color === "string" ? body.color : "#3b82f6",
      targetHoursPerWeek:
        body.targetHoursPerWeek !== undefined
          ? Number(body.targetHoursPerWeek)
          : 0,
      mascot: body.mascot,
    });
    return NextResponse.json({ project }, { status: 201 });
  } catch (err) {
    if (err instanceof ValidationError) {
      return NextResponse.json({ error: err.message }, { status: 400 });
    }
    if ((err as { code?: string })?.code === "23505") {
      return NextResponse.json(
        { error: "A project with that name already exists" },
        { status: 409 }
      );
    }
    return NextResponse.json(
      { error: "Failed to create project" },
      { status: 500 }
    );
  }
}

export async function PATCH(req: NextRequest) {
  if (!(await getOptionalSession())) return unauthorizedResponse();
  try {
    const body = await req.json();
    const id = Number(body.id);
    if (!Number.isInteger(id) || id <= 0) {
      return NextResponse.json(
        { error: "Project id is required" },
        { status: 400 }
      );
    }

    const project = await updateProject(id, {
      name: typeof body.name === "string" ? body.name : undefined,
      color: typeof body.color === "string" ? body.color : undefined,
      targetHoursPerWeek:
        body.targetHoursPerWeek !== undefined
          ? Number(body.targetHoursPerWeek)
          : undefined,
      archived:
        typeof body.archived === "boolean" ? body.archived : undefined,
      mascot: "mascot" in body ? body.mascot : undefined,
    });

    if (!project) {
      return NextResponse.json({ error: "Project not found" }, { status: 404 });
    }
    return NextResponse.json({ project });
  } catch (err) {
    if (err instanceof ValidationError) {
      return NextResponse.json({ error: err.message }, { status: 400 });
    }
    if ((err as { code?: string })?.code === "23505") {
      return NextResponse.json(
        { error: "A project with that name already exists" },
        { status: 409 }
      );
    }
    return NextResponse.json(
      { error: "Failed to update project" },
      { status: 500 }
    );
  }
}
