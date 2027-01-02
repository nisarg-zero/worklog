"use client";

import { CircleAlert, Clock3, Loader2, LockKeyhole, ShieldCheck } from "lucide-react";

interface LoginPanelProps {
  errorMessage: string | null;
  pending: boolean;
  onGoogleSignIn: () => void;
  logoUrl: string | null;
}

function GoogleMark() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5 shrink-0" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.52 12.27c0-.85-.08-1.67-.22-2.45H12v4.63h6.46a5.52 5.52 0 0 1-2.4 3.62v3h3.88c2.27-2.09 3.58-5.17 3.58-8.8Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.96-1.07 7.95-2.91l-3.88-3c-1.08.72-2.45 1.15-4.07 1.15-3.13 0-5.78-2.11-6.73-4.96H1.26v3.09A12 12 0 0 0 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.27 14.28A7.2 7.2 0 0 1 4.9 12c0-.79.14-1.56.37-2.28V6.63H1.26A12 12 0 0 0 0 12c0 1.94.46 3.77 1.26 5.37l4.01-3.09Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.26 6.63l4.01 3.09C6.22 6.86 8.87 4.75 12 4.75Z"
      />
    </svg>
  );
}

function BrandMark() {
  return (
    <span className="lg-brand-mark" aria-hidden="true">
      <svg viewBox="0 0 64 64" className="h-6 w-6">
        <path
          d="M32 17v15l9 6"
          fill="none"
          stroke="#ffffff"
          strokeWidth="5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </span>
  );
}

export function LoginPanel({
  errorMessage,
  pending,
  onGoogleSignIn,
  logoUrl,
}: LoginPanelProps) {
  return (
    <section className="lg-side" aria-labelledby="lg-welcome-title">
      <div className="lg-side-inner">
        <div className="lg-side-top">
          <div className="lg-brand">
            {logoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={logoUrl}
                alt="Worklog"
                className="lg-brand-logo"
                draggable={false}
              />
            ) : (
              <>
                <BrandMark />
                <span>Worklog</span>
              </>
            )}
            <span className="lg-brand-badge">Time tracker</span>
          </div>

          <h1 id="lg-welcome-title" className="lg-title">
            Welcome Back
          </h1>
          <p className="lg-lede">
            Sign in to pick up your timers, projects, and daily log right where
            you left off.
          </p>

          {errorMessage ? (
            <div role="alert" className="lg-error">
              <CircleAlert
                className="mt-0.5 h-4 w-4 shrink-0"
                aria-hidden="true"
              />
              <span>{errorMessage}</span>
            </div>
          ) : null}

          <button
            type="button"
            className="lg-google"
            onClick={onGoogleSignIn}
            disabled={pending}
            aria-busy={pending}
          >
            {pending ? (
              <Loader2 className="lg-spin h-5 w-5 shrink-0 text-slate-500" aria-hidden="true" />
            ) : (
              <GoogleMark />
            )}
            <span>
              {pending ? "Redirecting to Google…" : "Continue with Google"}
            </span>
          </button>
        </div>

        <div className="lg-side-bottom">
          <p className="lg-side-note">
            <ShieldCheck className="h-4 w-4" aria-hidden="true" />
            <span>
              Only approved, verified Google accounts can access Worklog.
            </span>
          </p>
          <div className="lg-side-foot">
            <span>
              <LockKeyhole className="h-3.5 w-3.5" aria-hidden="true" />
              Private workspace
            </span>
            <span>
              <Clock3 className="h-3.5 w-3.5" aria-hidden="true" />
              Built for focused days
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
