import { NextResponse } from "next/server";
import { getCurrentTimer } from "@/db/queries";
import { getOptionalSession, unauthorizedResponse } from "@/lib/auth-session";

export const dynamic = "force-dynamic";

export async function GET() {
  if (!(await getOptionalSession())) return unauthorizedResponse();
  try {
    const entry = await getCurrentTimer();
    return NextResponse.json({ entry });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to load timer" },
      { status: 500 }
    );
  }
}
