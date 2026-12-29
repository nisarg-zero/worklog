"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";

export const TIMER_CHANGED_EVENT = "worklog:timer-changed";

const DEFAULT_TITLE = "Worklog — Personal Time & Productivity Tracker";
const BASE_ICON_HREF = "/icon.svg";

const LOGO_RECT = '<rect width="64" height="64" rx="14" fill="#10b981"/>';
const LOGO_HANDS =
  '<path d="M32 17v15l9 6" fill="none" stroke="#ffffff" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/>';
const RUNNING_DOT =
  '<circle cx="49" cy="15" r="10" fill="#ef4444" stroke="#ffffff" stroke-width="3"/>';

const RUNNING_ICON_HREF = `data:image/svg+xml,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">${LOGO_RECT}${LOGO_HANDS}${RUNNING_DOT}</svg>`
)}`;

interface CurrentTimerResponse {
  entry?: { started_at?: string; ended_at?: string | null } | null;
}

function formatTabClock(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(safe / 3600);
  const minutes = Math.floor((safe % 3600) / 60);
  return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`;
}

function getIconLinks(): HTMLLinkElement[] {
  return Array.from(
    document.head.querySelectorAll<HTMLLinkElement>('link[rel~="icon"]')
  );
}

export function TabStatus() {
  const pathname = usePathname();
  const [runningStartMs, setRunningStartMs] = useState<number | null>(null);
  const [nowMs, setNowMs] = useState(0);
  const requestIdRef = useRef(0);
  const originalIconHrefRef = useRef<string | null>(null);

  const refreshTimerStatus = useCallback(async () => {
    const requestId = ++requestIdRef.current;
    try {
      const res = await fetch("/api/timer/current", { cache: "no-store" });
      if (!res.ok) return;
      const data = (await res.json()) as CurrentTimerResponse;
      if (requestId !== requestIdRef.current) return;
      const entry = data.entry;
      if (entry && entry.ended_at === null && entry.started_at) {
        const startMs = new Date(entry.started_at).getTime();
        if (Number.isFinite(startMs)) {
          setRunningStartMs(startMs);
          setNowMs(Date.now());
          return;
        }
      }
      setRunningStartMs(null);
    } catch {
      // Keep the current tab status if the refresh fails.
    }
  }, []);

  useEffect(() => {
    refreshTimerStatus();

    const handleFocus = () => {
      refreshTimerStatus();
    };
    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        refreshTimerStatus();
      }
    };
    const handleTimerChanged = () => {
      refreshTimerStatus();
    };

    window.addEventListener("focus", handleFocus);
    document.addEventListener("visibilitychange", handleVisibilityChange);
    window.addEventListener(TIMER_CHANGED_EVENT, handleTimerChanged);

    return () => {
      window.removeEventListener("focus", handleFocus);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener(TIMER_CHANGED_EVENT, handleTimerChanged);
    };
  }, [refreshTimerStatus]);

  useEffect(() => {
    if (runningStartMs === null) return;
    setNowMs(Date.now());
    const interval = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(interval);
  }, [runningStartMs]);

  const applyTabStatus = useCallback(() => {
    if (runningStartMs === null) {
      if (document.title !== DEFAULT_TITLE) {
        document.title = DEFAULT_TITLE;
      }
    } else {
      const elapsedSeconds = Math.max(
        0,
        Math.floor((nowMs - runningStartMs) / 1000)
      );
      const nextTitle = `${formatTabClock(elapsedSeconds)} · Worklog`;
      if (document.title !== nextTitle) {
        document.title = nextTitle;
      }
    }

    const links = getIconLinks();
    if (originalIconHrefRef.current === null) {
      const baseLink = links.find(
        (link) => link.dataset.worklogTimerIcon !== "true"
      );
      originalIconHrefRef.current =
        baseLink?.getAttribute("href") ?? BASE_ICON_HREF;
    }

    if (runningStartMs !== null) {
      if (links.length === 0) {
        const link = document.createElement("link");
        link.rel = "icon";
        link.type = "image/svg+xml";
        link.dataset.worklogTimerIcon = "true";
        link.setAttribute("href", RUNNING_ICON_HREF);
        document.head.appendChild(link);
        return;
      }
      for (const link of links) {
        if (link.getAttribute("href") !== RUNNING_ICON_HREF) {
          link.setAttribute("href", RUNNING_ICON_HREF);
        }
      }
      return;
    }

    const baseHref = originalIconHrefRef.current;
    for (const link of links) {
      if (link.dataset.worklogTimerIcon === "true") {
        link.remove();
      } else if (link.getAttribute("href") !== baseHref) {
        link.setAttribute("href", baseHref);
      }
    }
  }, [nowMs, runningStartMs]);

  const applyTabStatusRef = useRef(applyTabStatus);
  applyTabStatusRef.current = applyTabStatus;

  useEffect(() => {
    applyTabStatus();
  }, [applyTabStatus]);

  useEffect(() => {
    applyTabStatusRef.current();
    const rafId = requestAnimationFrame(() => applyTabStatusRef.current());
    return () => cancelAnimationFrame(rafId);
  }, [pathname]);

  return null;
}
