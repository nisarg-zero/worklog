"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { endOfWeek, startOfWeek } from "date-fns";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  CartesianGrid,
} from "recharts";
import { CheckCircle2 } from "lucide-react";
import { ActivityHeatmap } from "@/components/ActivityHeatmap";
import { Mascot } from "@/components/Mascot";
import { formatHoursMinutes } from "@/lib/time";
import type { MascotConfig } from "@/lib/mascot";

interface AnalyticsData {
  days: number;
  totals: {
    totalSeconds: number;
    productiveSeconds: number;
    overheadSeconds: number;
    focusRatio: number;
    activeDays: number;
  };
  byProject: Array<{
    projectId: number;
    projectName: string;
    color: string;
    mascot: MascotConfig | null;
    totalSeconds: number;
    productiveSeconds: number;
    targetHoursPerWeek: number;
  }>;
  weeklyGoals: Array<{
    projectId: number;
    projectName: string;
    color: string;
    mascot: MascotConfig | null;
    goalHours: number;
    doneHours: number;
    doneSeconds: number;
    percentage: number;
    hoursLeft: number;
    reached: boolean;
  }>;
  dailySeries: Array<{
    date: string;
    label: string;
    productiveHours: number;
    overheadHours: number;
  }>;
  peakHours: Array<{
    hour: number;
    label: string;
    productiveMinutes: number;
    totalMinutes: number;
  }>;
}

export default function AnalyticsPage() {
  const [days, setDays] = useState(7);
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isDark, setIsDark] = useState(false);

  useEffect(() => {
    const syncTheme = () =>
      setIsDark(document.documentElement.classList.contains("dark"));
    syncTheme();
    const observer = new MutationObserver(syncTheme);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class"],
    });
    return () => observer.disconnect();
  }, []);

  const loadAnalytics = useCallback(async () => {
    setError(null);
    try {
      const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
      const now = new Date();
      const weekStartUtc = startOfWeek(now, { weekStartsOn: 1 }).toISOString();
      const weekEndUtc = endOfWeek(now, { weekStartsOn: 1 }).toISOString();
      const res = await fetch(
        `/api/analytics?days=${days}&tz=${encodeURIComponent(tz)}&weekStartUtc=${encodeURIComponent(weekStartUtc)}&weekEndUtc=${encodeURIComponent(weekEndUtc)}`
      );
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error ?? "Failed to load analytics");
      }
      const json = await res.json();
      setData(json);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load analytics");
    }
  }, [days]);

  useEffect(() => {
    loadAnalytics();
  }, [loadAnalytics]);

  const gridStroke = isDark ? "#334155" : "#e2e8f0";
  const axisStroke = isDark ? "#94a3b8" : "#64748b";
  const tooltipStyle = isDark
    ? {
        backgroundColor: "#1e293b",
        borderColor: "#334155",
        borderRadius: "0.75rem",
        color: "#f1f5f9",
      }
    : {
        backgroundColor: "#ffffff",
        borderColor: "#e2e8f0",
        borderRadius: "0.75rem",
        color: "#0f172a",
      };

  const projectTotalSeconds =
    data?.byProject.reduce((sum, p) => sum + p.totalSeconds, 0) ?? 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
            Project & Productivity Analytics
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Analyze where your hours go and track your focus ratio over time.
          </p>
        </div>

        <div className="inline-flex rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-1 shadow-xs">
          {[7, 14, 30].map((d) => (
            <button
              key={d}
              onClick={() => setDays(d)}
              className={`px-3 py-1 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                days === d
                  ? "bg-slate-900 text-white dark:bg-slate-700 dark:text-white"
                  : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100"
              }`}
            >
              {d} Days
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div className="flex items-center justify-between gap-3 rounded-2xl border border-rose-200 dark:border-rose-900/60 bg-rose-50 dark:bg-rose-950/40 px-4 py-3 text-sm text-rose-700 dark:text-rose-300">
          <span>{error}</span>
          <button
            type="button"
            onClick={loadAnalytics}
            className="px-3 py-1 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-medium cursor-pointer"
          >
            Retry
          </button>
        </div>
      )}

      {!data ? (
        !error && (
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 text-center text-sm text-slate-500 dark:text-slate-400">
            Loading analytics...
          </div>
        )
      ) : (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shadow-xs">
              <div className="text-xs text-slate-500 dark:text-slate-400 mb-1">Total ({days}d)</div>
              <div className="text-2xl font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                {formatHoursMinutes(data.totals.totalSeconds)}
              </div>
            </div>
            <div className="rounded-xl border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/70 dark:bg-emerald-950/40 p-4 shadow-xs">
              <div className="text-xs text-emerald-700 dark:text-emerald-400 mb-1">Productive</div>
              <div className="text-2xl font-semibold tabular-nums text-emerald-800 dark:text-emerald-300">
                {formatHoursMinutes(data.totals.productiveSeconds)}
              </div>
            </div>
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shadow-xs">
              <div className="text-xs text-slate-500 dark:text-slate-400 mb-1">Focus Ratio</div>
              <div className="text-2xl font-semibold tabular-nums text-blue-600 dark:text-blue-400">
                {data.totals.focusRatio}%
              </div>
            </div>
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shadow-xs">
              <div className="text-xs text-slate-500 dark:text-slate-400 mb-1">Active Days</div>
              <div className="text-2xl font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                {data.totals.activeDays} / {days}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <div className="lg:col-span-2 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5 shadow-xs">
              <h2 className="text-sm font-semibold text-slate-800 dark:text-slate-100 mb-4">
                Daily Productive vs. Overhead Hours
              </h2>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.dailySeries}>
                    <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} />
                    <XAxis dataKey="label" stroke={axisStroke} fontSize={12} />
                    <YAxis stroke={axisStroke} fontSize={12} unit="h" />
                    <Tooltip
                      contentStyle={tooltipStyle}
                      formatter={(value) =>
                        formatHoursMinutes(Math.round(Number(value) * 3600))
                      }
                    />
                    <Bar
                      dataKey="productiveHours"
                      name="Productive"
                      stackId="a"
                      fill="#10b981"
                      radius={[0, 0, 0, 0]}
                    />
                    <Bar
                      dataKey="overheadHours"
                      name="Overhead"
                      stackId="a"
                      fill="#f59e0b"
                      radius={[4, 4, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5 shadow-xs">
              <h2 className="text-sm font-semibold text-slate-800 dark:text-slate-100 mb-4">
                Project Share
              </h2>
              {data.byProject.length === 0 ? (
                <div className="h-64 flex items-center justify-center text-sm text-slate-500 dark:text-slate-400">
                  No logged hours in this period
                </div>
              ) : (
                <>
                  <div className="relative h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={data.byProject.map((p) => ({
                            name: p.projectName,
                            value: p.totalSeconds,
                            color: p.color,
                          }))}
                          dataKey="value"
                          nameKey="name"
                          innerRadius={50}
                          outerRadius={80}
                          paddingAngle={3}
                        >
                          {data.byProject.map((p) => (
                            <Cell key={p.projectId} fill={p.color} />
                          ))}
                        </Pie>
                        <Tooltip
                          formatter={(value) =>
                            formatHoursMinutes(Math.round(Number(value)))
                          }
                          contentStyle={tooltipStyle}
                        />
                      </PieChart>
                    </ResponsiveContainer>
                    <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
                      <span className="text-[10px] font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400">
                        Total
                      </span>
                      <span className="text-lg font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                        {formatHoursMinutes(projectTotalSeconds)}
                      </span>
                    </div>
                  </div>
                  <ul className="mt-4 flex flex-wrap gap-x-4 gap-y-2 text-xs">
                    {data.byProject.map((p) => {
                      const pct =
                        projectTotalSeconds > 0
                          ? Math.round((p.totalSeconds / projectTotalSeconds) * 100)
                          : 0;
                      return (
                        <li
                          key={p.projectId}
                          className="flex min-w-0 max-w-full items-center gap-1.5"
                        >
                          <Mascot
                            mascot={p.mascot}
                            color={p.color}
                            size={20}
                            dotSize={10}
                          />
                          <span
                            className="min-w-0 truncate font-medium text-slate-700 dark:text-slate-200"
                            title={p.projectName}
                          >
                            {p.projectName}
                          </span>
                          <span className="shrink-0 whitespace-nowrap tabular-nums text-slate-500 dark:text-slate-400">
                            {formatHoursMinutes(p.totalSeconds)} · {pct}%
                          </span>
                        </li>
                      );
                    })}
                  </ul>
                </>
              )}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5 shadow-xs">
            <h2 className="text-sm font-semibold text-slate-800 dark:text-slate-100 mb-4">
              Peak Focus Hours (Minutes by Hour of Day)
            </h2>
            <div className="h-52">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.peakHours}>
                  <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} />
                  <XAxis
                    dataKey="label"
                    stroke={axisStroke}
                    fontSize={11}
                    interval={data.peakHours.length > 14 ? 2 : 0}
                  />
                  <YAxis stroke={axisStroke} fontSize={12} unit="m" />
                  <Tooltip
                    contentStyle={tooltipStyle}
                    formatter={(value) =>
                      formatHoursMinutes(Math.round(Number(value) * 60))
                    }
                  />
                  <Bar
                    dataKey="productiveMinutes"
                    name="Productive"
                    fill="#3b82f6"
                    radius={[4, 4, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5 shadow-xs space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                This week&apos;s goals
              </h2>
              <span className="text-xs text-slate-500 dark:text-slate-400">
                Monday – Sunday
              </span>
            </div>

            {data.weeklyGoals.length === 0 ? (
              <div className="py-4 text-sm text-slate-500 dark:text-slate-400 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <span>
                  No active projects have a weekly hour goal set yet.
                </span>
                <Link
                  href="/projects"
                  className="inline-flex items-center text-xs font-medium text-emerald-600 dark:text-emerald-400 hover:underline"
                >
                  Set weekly goals in Projects →
                </Link>
              </div>
            ) : (
              <div className="space-y-4">
                {data.weeklyGoals.map((goal) => {
                  const barPct = Math.min(100, Math.max(0, goal.percentage));
                  const goalSeconds = Math.round(goal.goalHours * 3600);
                  const leftSeconds = Math.max(0, goalSeconds - goal.doneSeconds);
                  return (
                    <div key={goal.projectId} className="space-y-1.5">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                        <div className="flex items-center gap-2">
                          <Mascot
                            mascot={goal.mascot}
                            color={goal.color}
                            size={22}
                            dotSize={10}
                          />
                          <span className="font-medium text-slate-800 dark:text-slate-200">
                            {goal.projectName}
                          </span>
                          {goal.reached && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300">
                              <CheckCircle2 className="w-3 h-3" />
                              Goal reached
                            </span>
                          )}
                        </div>

                        <div className="flex items-center gap-3 text-xs tabular-nums text-slate-600 dark:text-slate-300">
                          <span>
                            {formatHoursMinutes(goal.doneSeconds)} /{" "}
                            {formatHoursMinutes(goalSeconds)}
                          </span>
                          <span
                            className={`font-semibold ${
                              goal.reached
                                ? "text-emerald-600 dark:text-emerald-400"
                                : "text-slate-900 dark:text-slate-100"
                            }`}
                          >
                            {goal.percentage}%
                          </span>
                          <span className="text-slate-500 dark:text-slate-400">
                            {formatHoursMinutes(leftSeconds)} left
                          </span>
                        </div>
                      </div>

                      <div className="h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all"
                          style={{
                            width: `${barPct}%`,
                            backgroundColor: goal.color,
                          }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <ActivityHeatmap />
        </>
      )}
    </div>
  );
}
