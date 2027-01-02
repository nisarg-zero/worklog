import fs from "node:fs";
import path from "node:path";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { LoginExperience } from "@/components/login/LoginExperience";
import { getAllowedSession } from "@/lib/auth-session";
import "./login.css";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Sign in — Worklog",
  description: "Sign in to Worklog with an approved Google account.",
};

const LOGO_CANDIDATES = [
  "logo.svg",
  "logo.png",
  "logo.webp",
  "logo.jpg",
  "logo.jpeg",
];

/** Uses public/logo.* when present; otherwise the login panel draws its own mark. */
function findPublicLogo(): string | null {
  const publicDir = path.join(process.cwd(), "public");
  for (const fileName of LOGO_CANDIDATES) {
    try {
      if (fs.statSync(path.join(publicDir, fileName)).isFile()) {
        return `/${fileName}`;
      }
    } catch {
      /* Try the next candidate. */
    }
  }
  return null;
}

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string | string[] }>;
}) {
  const session = await getAllowedSession();
  if (session) {
    redirect("/");
  }

  const params = await searchParams;
  const errorParam = Array.isArray(params.error)
    ? params.error[0]
    : params.error;

  return (
    <LoginExperience
      errorCode={typeof errorParam === "string" ? errorParam : null}
      googleConfigured={Boolean(
        process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET
      )}
      openMeteoApiKey={process.env.OPEN_METEO_API_KEY?.trim() || null}
      logoUrl={findPublicLogo()}
    />
  );
}
