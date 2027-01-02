/**
 * Server-side allowlist for Worklog sign-in.
 *
 * Rules:
 * - The email must be verified by the provider.
 * - It must match an entry in ALLOWED_EMAILS (exact address) or its domain
 *   must match an entry in ALLOWED_DOMAIN (exact domain, no subdomains).
 * - If both lists are empty, nobody is allowed.
 */

export interface AllowlistEnv {
  ALLOWED_EMAILS?: string;
  ALLOWED_DOMAIN?: string;
}

function splitList(raw: string | undefined): string[] {
  if (!raw) return [];
  return raw
    .split(/[\s,;]+/)
    .map((entry) => entry.trim().toLowerCase())
    .filter(Boolean);
}

export function parseAllowedEmails(raw: string | undefined): string[] {
  return splitList(raw).filter((entry) => {
    const at = entry.indexOf("@");
    return at > 0 && at === entry.lastIndexOf("@") && at < entry.length - 1;
  });
}

export function parseAllowedDomains(raw: string | undefined): string[] {
  return splitList(raw)
    .map((entry) => entry.replace(/^@+/, ""))
    .filter((entry) => entry.length > 0 && !entry.includes("@"));
}

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function isEmailAllowed(
  email: string | null | undefined,
  emailVerified: boolean | null | undefined,
  env?: AllowlistEnv
): boolean {
  const allowlistEnv: AllowlistEnv = env ?? {
    ALLOWED_EMAILS: process.env.ALLOWED_EMAILS,
    ALLOWED_DOMAIN: process.env.ALLOWED_DOMAIN,
  };
  if (emailVerified !== true) return false;
  if (typeof email !== "string") return false;

  const normalized = normalizeEmail(email);
  if (!normalized || /\s/.test(normalized)) return false;

  const at = normalized.indexOf("@");
  if (at <= 0 || at !== normalized.lastIndexOf("@") || at === normalized.length - 1) {
    return false;
  }
  const domain = normalized.slice(at + 1);

  const allowedEmails = parseAllowedEmails(allowlistEnv.ALLOWED_EMAILS);
  const allowedDomains = parseAllowedDomains(allowlistEnv.ALLOWED_DOMAIN);

  // Default deny: with no allowlist configured, nobody gets in.
  if (allowedEmails.length === 0 && allowedDomains.length === 0) return false;

  return allowedEmails.includes(normalized) || allowedDomains.includes(domain);
}
