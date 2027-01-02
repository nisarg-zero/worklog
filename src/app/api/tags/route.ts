import { NextRequest, NextResponse } from "next/server";
import { ValidationError, createTag, getTags, updateTag } from "@/db/queries";
import { getOptionalSession, unauthorizedResponse } from "@/lib/auth-session";

export const dynamic = "force-dynamic";

export async function GET() {
  if (!(await getOptionalSession())) return unauthorizedResponse();
  try {
    const tags = await getTags();
    return NextResponse.json({ tags });
  } catch {
    return NextResponse.json(
      { error: "Failed to load tags" },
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
        { error: "Tag name is required" },
        { status: 400 }
      );
    }

    const tag = await createTag({
      name: body.name,
      isProductive: body.isProductive !== false,
    });
    return NextResponse.json({ tag }, { status: 201 });
  } catch (err) {
    if (err instanceof ValidationError) {
      return NextResponse.json({ error: err.message }, { status: 400 });
    }
    if ((err as { code?: string })?.code === "23505") {
      return NextResponse.json(
        { error: "A tag with that name already exists" },
        { status: 409 }
      );
    }
    return NextResponse.json(
      { error: "Failed to create tag" },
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
        { error: "Tag id is required" },
        { status: 400 }
      );
    }

    const tag = await updateTag(id, {
      name: typeof body.name === "string" ? body.name : undefined,
      isProductive:
        typeof body.isProductive === "boolean" ? body.isProductive : undefined,
    });

    if (!tag) {
      return NextResponse.json({ error: "Tag not found" }, { status: 404 });
    }
    return NextResponse.json({ tag });
  } catch (err) {
    if (err instanceof ValidationError) {
      return NextResponse.json({ error: err.message }, { status: 400 });
    }
    if ((err as { code?: string })?.code === "23505") {
      return NextResponse.json(
        { error: "A tag with that name already exists" },
        { status: 409 }
      );
    }
    return NextResponse.json(
      { error: "Failed to update tag" },
      { status: 500 }
    );
  }
}
