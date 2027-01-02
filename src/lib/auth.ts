import { betterAuth } from "better-auth";
import { APIError } from "better-auth/api";
import { nextCookies } from "better-auth/next-js";
import { Pool } from "pg";
import { isEmailAllowed } from "@/lib/allowlist";

const globalForAuthDb = globalThis as unknown as {
  __worklogAuthPool?: Pool;
};

function getAuthPool(): Pool {
  if (!globalForAuthDb.__worklogAuthPool) {
    const connectionString =
      process.env.DATABASE_URL || process.env.POSTGRES_URL;
    if (!connectionString) {
      throw new Error(
        "DATABASE_URL or POSTGRES_URL environment variable is not set"
      );
    }
    globalForAuthDb.__worklogAuthPool = new Pool({
      connectionString,
      max: 5,
    });
  }
  return globalForAuthDb.__worklogAuthPool;
}

const ACCESS_DENIED_DESCRIPTION =
  "This Google account is not allowed to access Worklog.";

export const auth = betterAuth({
  appName: "Worklog",
  baseURL: process.env.BETTER_AUTH_URL || "http://localhost:3000",
  database: getAuthPool(),
  socialProviders: {
    google: {
      clientId: process.env.GOOGLE_CLIENT_ID ?? "",
      clientSecret: process.env.GOOGLE_CLIENT_SECRET ?? "",
      prompt: "select_account",
      // Google reports a trustworthy email_verified claim. No session is
      // issued for an unverified Google email.
      requireEmailVerification: true,
    },
  },
  user: {
    // Runs before a user is created, an account is linked, and on every
    // returning OAuth sign-in (with the fresh provider email/claims).
    validateUserInfo: ({ user }) => {
      const email = typeof user.email === "string" ? user.email : null;
      if (!isEmailAllowed(email, user.emailVerified === true)) {
        return {
          error: "email_not_allowed",
          errorDescription: ACCESS_DENIED_DESCRIPTION,
        };
      }
    },
  },
  databaseHooks: {
    user: {
      create: {
        // Defence in depth: never persist a user outside the allowlist.
        before: async (user) => {
          if (!isEmailAllowed(user.email, user.emailVerified === true)) {
            throw new APIError("FORBIDDEN", {
              code: "email_not_allowed",
              message: ACCESS_DENIED_DESCRIPTION,
            });
          }
        },
      },
    },
  },
  onAPIError: {
    errorURL: "/login",
  },
  plugins: [nextCookies()],
});
