import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { isEmailAllowed } from "@/lib/allowlist";

export type AppSession = typeof auth.$Infer.Session;

/**
 * Resolve the Better Auth session on the server and re-check the allowlist
 * against the stored user. Returns null for missing, invalid, unverified or
 * no-longer-allowed identities (fail closed).
 */
export async function getAllowedSession(): Promise<AppSession | null> {
  try {
    const session = await auth.api.getSession({
      headers: await headers(),
    });
    if (!session) return null;
    if (
      !isEmailAllowed(
        session.user.email,
        session.user.emailVerified === true
      )
    ) {
      return null;
    }
    return session;
  } catch (err) {
    console.error("Failed to resolve Worklog session", err);
    return null;
  }
}

export async function requirePageSession(): Promise<AppSession> {
  // TEMP (preview mode): when WORKLOG_AUTH_DISABLED is set, skip the
  // session requirement so the site opens without Google sign-in.
  if (process.env.WORKLOG_AUTH_DISABLED === "true") {
    return {
      user: { name: "Guest", email: "guest@localhost", image: null },
    } as unknown as AppSession;
  }
  const session = await getAllowedSession();
  if (!session) {
    redirect("/login");
  }
  return session;
}

/**
 * Session lookup for API routes. In preview mode (WORKLOG_AUTH_DISABLED)
 * it returns a dummy session so API routes are reachable without Google
 * sign-in while the OAuth flow is being configured.
 */
export async function getOptionalSession(): Promise<AppSession | null> {
  if (process.env.WORKLOG_AUTH_DISABLED === "true") {
    return {
      user: { name: "Guest", email: "guest@localhost", image: null },
    } as unknown as AppSession;
  }
  return getAllowedSession();
}

export function unauthorizedResponse(): NextResponse {
  return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
}
