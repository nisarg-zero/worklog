import { NextRequest, NextResponse } from "next/server";
import { getNoteSuggestions } from "@/db/queries";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const q = searchParams.get("q") ?? "";
    const suggestions = await getNoteSuggestions(q, 6);
    return NextResponse.json({ suggestions });
  } catch {
    return NextResponse.json(
      { error: "Failed to load note suggestions" },
      { status: 500 }
    );
  }
}
