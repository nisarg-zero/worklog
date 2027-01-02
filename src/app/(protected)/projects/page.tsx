"use client";

import { useCallback, useEffect, useState } from "react";
import { Archive, Pencil, Plus, RotateCcw } from "lucide-react";
import { formatHoursMinutes } from "@/lib/time";
import type { MascotConfig } from "@/lib/mascot";
import type { ProjectDTO, TagDTO } from "@/db/queries";
import { Mascot } from "@/components/Mascot";
import { MascotPicker } from "@/components/MascotPicker";

const COLOR_PRESETS = [
  { hex: "#3b82f6", name: "Blue" },
  { hex: "#10b981", name: "Emerald" },
  { hex: "#8b5cf6", name: "Violet" },
  { hex: "#f59e0b", name: "Amber" },
  { hex: "#ec4899", name: "Pink" },
  { hex: "#06b6d4", name: "Cyan" },
  { hex: "#ef4444", name: "Red" },
  { hex: "#f97316", name: "Orange" },
  { hex: "#84cc16", name: "Lime" },
  { hex: "#6366f1", name: "Indigo" },
  { hex: "#a16207", name: "Brown" },
  { hex: "#64748b", name: "Slate" },
];

export default function ProjectsPage() {
  const [projects, setProjects] = useState<ProjectDTO[]>([]);
  const [tags, setTags] = useState<TagDTO[]>([]);
  const [name, setName] = useState("");
  const [color, setColor] = useState(COLOR_PRESETS[0].hex);
  const [targetHours, setTargetHours] = useState("10");
  const [mascot, setMascot] = useState<MascotConfig | null>(null);
  const [pickerFor, setPickerFor] = useState<"new" | "edit" | null>(null);

  const [tagName, setTagName] = useState("");
  const [tagProductive, setTagProductive] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [retryAction, setRetryAction] = useState<(() => void) | null>(null);

  const [editingProjectId, setEditingProjectId] = useState<number | null>(null);
  const [editProjectName, setEditProjectName] = useState("");
  const [editProjectGoal, setEditProjectGoal] = useState("0");
  const [editProjectColor, setEditProjectColor] = useState(COLOR_PRESETS[0].hex);
  const [editMascot, setEditMascot] = useState<MascotConfig | null>(null);

  const [editingTagId, setEditingTagId] = useState<number | null>(null);
  const [editTagName, setEditTagName] = useState("");
  const [editTagProductive, setEditTagProductive] = useState(true);
  const [editTagOrigProductive, setEditTagOrigProductive] = useState(true);

  const load = useCallback(async () => {
    setError(null);
    setRetryAction(null);
    try {
      const [projRes, tagRes] = await Promise.all([
        fetch("/api/projects?includeArchived=1"),
        fetch("/api/tags"),
      ]);
      if (!projRes.ok || !tagRes.ok) {
        throw new Error("Failed to load projects and tags");
      }
      const [projData, tagData] = await Promise.all([
        projRes.json(),
        tagRes.json(),
      ]);
      setProjects(projData.projects ?? []);
      setTags(tagData.tags ?? []);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to load projects and tags"
      );
      setRetryAction(() => () => {
        load();
      });
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const submitCreateProject = async () => {
    if (!name.trim()) return;
    setError(null);
    setRetryAction(null);
    try {
      const res = await fetch("/api/projects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          color,
          targetHoursPerWeek: Number(targetHours) || 0,
          mascot,
        }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error ?? "Failed to create project");
      }
      setName("");
      setMascot(null);
      setPickerFor(null);
      load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create project");
      setRetryAction(() => () => {
        submitCreateProject();
      });
    }
  };

  const handleCreateProject = async (e: React.FormEvent) => {
    e.preventDefault();
    await submitCreateProject();
  };

  const handleToggleArchive = async (p: ProjectDTO) => {
    setError(null);
    setRetryAction(null);
    try {
      const res = await fetch("/api/projects", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: p.id, archived: !p.archived }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error ?? "Failed to update project");
      }
      load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update project");
      setRetryAction(() => () => {
        handleToggleArchive(p);
      });
    }
  };

  const submitCreateTag = async () => {
    if (!tagName.trim()) return;
    setError(null);
    setRetryAction(null);
    try {
      const res = await fetch("/api/tags", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: tagName,
          isProductive: tagProductive,
        }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error ?? "Failed to create tag");
      }
      setTagName("");
      load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create tag");
      setRetryAction(() => () => {
        submitCreateTag();
      });
    }
  };

  const handleCreateTag = async (e: React.FormEvent) => {
    e.preventDefault();
    await submitCreateTag();
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
          Projects & Tags
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Organize your work into projects with weekly targets and productivity tags.
        </p>
      </div>

      {error && (
        <div className="flex items-center justify-between gap-3 rounded-2xl border border-rose-200 dark:border-rose-900/60 bg-rose-50 dark:bg-rose-950/40 px-4 py-3 text-sm text-rose-700 dark:text-rose-300">
          <span>{error}</span>
          {retryAction && (
            <button
              type="button"
              onClick={retryAction}
              className="px-3 py-1 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-medium cursor-pointer"
            >
              Retry
            </button>
          )}
        </div>
      )}

      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4 shadow-xs">
        <h2 className="text-sm font-semibold text-slate-800 dark:text-slate-100">New Project</h2>
        <form
          onSubmit={handleCreateProject}
          className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-end gap-3"
        >
          <div className="flex-1">
            <label className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
              Project Name
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Side SaaS, Mobile App"
              required
              className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-500 dark:placeholder:text-slate-400"
            />
          </div>

          <div className="w-full sm:w-32">
            <label className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
              Weekly Goal (h)
            </label>
            <input
              type="number"
              min="0"
              step="0.5"
              value={targetHours}
              onChange={(e) => setTargetHours(e.target.value)}
              className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
            />
          </div>

          <div>
            <label className="block text-xs text-slate-500 dark:text-slate-400 mb-1">Color</label>
            <div className="flex flex-wrap items-center gap-1.5 min-h-[38px]">
              {COLOR_PRESETS.map((c) => {
                const selected = color === c.hex;
                return (
                  <button
                    key={c.hex}
                    type="button"
                    aria-label={c.name}
                    aria-pressed={selected}
                    title={c.name}
                    onClick={() => setColor(c.hex)}
                    className={`h-6 w-6 rounded-full cursor-pointer transition-transform ${
                      selected
                        ? "scale-110 ring-2 ring-slate-900 dark:ring-white ring-offset-2 dark:ring-offset-slate-900 opacity-100"
                        : "opacity-75 hover:opacity-100"
                    }`}
                    style={{ backgroundColor: c.hex }}
                  />
                );
              })}
            </div>
          </div>

          <div>
            <span className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
              Mascot
            </span>
            <div className="flex items-center gap-2 min-h-[38px]">
              <Mascot mascot={mascot} color={color} size={32} dotSize={12} />
              <button
                type="button"
                onClick={() => setPickerFor("new")}
                aria-haspopup="dialog"
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-medium text-slate-700 dark:text-slate-200 hover:border-slate-300 dark:hover:border-slate-600 hover:text-slate-900 dark:hover:text-slate-100 cursor-pointer"
              >
                {mascot ? "Edit mascot" : "Choose mascot"}
              </button>
            </div>
          </div>

          <button
            type="submit"
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-medium cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Add Project
          </button>
        </form>

        <div className="divide-y divide-slate-100 dark:divide-slate-800 pt-2">
          {projects.map((p) =>
            editingProjectId === p.id ? (
              <form
                key={p.id}
                onSubmit={async (e) => {
                  e.preventDefault();
                  setError(null);
                  setRetryAction(null);
                  try {
                    const res = await fetch("/api/projects", {
                      method: "PATCH",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({
                        id: p.id,
                        name: editProjectName,
                        color: editProjectColor,
                        targetHoursPerWeek: Number(editProjectGoal),
                        mascot: editMascot,
                      }),
                    });
                    if (!res.ok) {
                      const data = await res.json().catch(() => ({}));
                      throw new Error(data.error ?? "Failed to update project");
                    }
                    setEditingProjectId(null);
                    load();
                  } catch (err) {
                    setError(
                      err instanceof Error
                        ? err.message
                        : "Failed to update project"
                    );
                  }
                }}
                className="py-3 space-y-3"
              >
                <div className="flex flex-col sm:flex-row gap-3">
                  <div className="flex-1">
                    <label className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
                      Project Name
                    </label>
                    <input
                      type="text"
                      value={editProjectName}
                      onChange={(e) => setEditProjectName(e.target.value)}
                      required
                      className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-1.5 text-sm text-slate-900 dark:text-slate-100"
                    />
                  </div>
                  <div className="w-full sm:w-32">
                    <label className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
                      Weekly Goal (h)
                    </label>
                    <input
                      type="number"
                      min="0"
                      max="168"
                      step="0.5"
                      value={editProjectGoal}
                      onChange={(e) => setEditProjectGoal(e.target.value)}
                      className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-1.5 text-sm text-slate-900 dark:text-slate-100"
                    />
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
                  <div className="flex items-center gap-2">
                    <Mascot
                      mascot={editMascot}
                      color={editProjectColor}
                      size={32}
                      dotSize={12}
                    />
                    <button
                      type="button"
                      onClick={() => setPickerFor("edit")}
                      aria-haspopup="dialog"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-medium text-slate-700 dark:text-slate-200 hover:border-slate-300 dark:hover:border-slate-600 hover:text-slate-900 dark:hover:text-slate-100 cursor-pointer"
                    >
                      {editMascot ? "Edit mascot" : "Choose mascot"}
                    </button>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {COLOR_PRESETS.map((c) => {
                      const selected = editProjectColor === c.hex;
                      return (
                        <button
                          key={c.hex}
                          type="button"
                          aria-label={c.name}
                          aria-pressed={selected}
                          title={c.name}
                          onClick={() => setEditProjectColor(c.hex)}
                          className={`h-5 w-5 rounded-full cursor-pointer transition-transform ${
                            selected
                              ? "scale-110 ring-2 ring-slate-900 dark:ring-white ring-offset-2 dark:ring-offset-slate-900 opacity-100"
                              : "opacity-75 hover:opacity-100"
                          }`}
                          style={{ backgroundColor: c.hex }}
                        />
                      );
                    })}
                  </div>
                </div>
                <div className="flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setEditingProjectId(null)}
                    className="px-3 py-1.5 rounded-lg text-xs text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-medium cursor-pointer"
                  >
                    Save
                  </button>
                </div>
              </form>
            ) : (
              <div
                key={p.id}
                className="py-3 flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <Mascot
                    mascot={p.mascot}
                    color={p.color}
                    size={28}
                    dotSize={12}
                  />
                  <div className="min-w-0">
                    <span
                      className={`text-sm font-medium ${
                        p.archived
                          ? "line-through text-slate-500 dark:text-slate-400"
                          : "text-slate-900 dark:text-slate-100"
                      }`}
                    >
                      {p.name}
                    </span>
                    <span className="ml-2 text-xs text-slate-500 dark:text-slate-400">
                      Goal: {formatHoursMinutes(p.target_hours_per_week * 3600)} / week
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingProjectId(p.id);
                      setEditProjectName(p.name);
                      setEditProjectGoal(String(p.target_hours_per_week));
                      setEditProjectColor(p.color);
                      setEditMascot(p.mascot ?? null);
                    }}
                    aria-label={`Edit ${p.name}`}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    <Pencil className="w-3.5 h-3.5" /> Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => handleToggleArchive(p)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    {p.archived ? (
                      <>
                        <RotateCcw className="w-3.5 h-3.5" /> Restore
                      </>
                    ) : (
                      <>
                        <Archive className="w-3.5 h-3.5" /> Archive
                      </>
                    )}
                  </button>
                </div>
              </div>
            )
          )}
        </div>
      </section>

      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4 shadow-xs">
        <h2 className="text-sm font-semibold text-slate-800 dark:text-slate-100">
          Work Tags (Productive vs. Overhead)
        </h2>

        <form
          onSubmit={handleCreateTag}
          className="flex flex-col sm:flex-row items-stretch sm:items-end gap-3"
        >
          <div className="flex-1">
            <label className="block text-xs text-slate-500 dark:text-slate-400 mb-1">Tag Name</label>
            <input
              type="text"
              value={tagName}
              onChange={(e) => setTagName(e.target.value)}
              placeholder="e.g. code-review, research, standup"
              required
              className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-500 dark:placeholder:text-slate-400"
            />
          </div>

          <label className="inline-flex items-center gap-2 text-sm text-slate-700 dark:text-slate-300 h-[38px] cursor-pointer">
            <input
              type="checkbox"
              checked={tagProductive}
              onChange={(e) => setTagProductive(e.target.checked)}
              className="rounded border-slate-300 dark:border-slate-600 dark:bg-slate-800"
            />
            Counts as Productive Time
          </label>

          <button
            type="submit"
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 dark:bg-slate-700 hover:bg-slate-800 dark:hover:bg-slate-600 text-white text-sm font-medium cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Add Tag
          </button>
        </form>

        <div className="divide-y divide-slate-100 dark:divide-slate-800 pt-2">
          {tags.map((t) =>
            editingTagId === t.id ? (
              <form
                key={t.id}
                onSubmit={async (e) => {
                  e.preventDefault();
                  setError(null);
                  setRetryAction(null);
                  try {
                    const res = await fetch("/api/tags", {
                      method: "PATCH",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({
                        id: t.id,
                        name: editTagName,
                        isProductive: editTagProductive,
                      }),
                    });
                    if (!res.ok) {
                      const data = await res.json().catch(() => ({}));
                      throw new Error(data.error ?? "Failed to update tag");
                    }
                    setEditingTagId(null);
                    load();
                  } catch (err) {
                    setError(
                      err instanceof Error ? err.message : "Failed to update tag"
                    );
                  }
                }}
                className="py-3 space-y-2.5"
              >
                <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                  <input
                    type="text"
                    value={editTagName}
                    onChange={(e) => setEditTagName(e.target.value)}
                    required
                    className="flex-1 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-1.5 text-sm text-slate-900 dark:text-slate-100"
                  />
                  <label className="inline-flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={editTagProductive}
                      onChange={(e) => setEditTagProductive(e.target.checked)}
                      className="rounded border-slate-300 dark:border-slate-600 dark:bg-slate-800"
                    />
                    Counts as Productive Time
                  </label>
                  <div className="flex items-center gap-2 justify-end">
                    <button
                      type="button"
                      onClick={() => setEditingTagId(null)}
                      className="px-3 py-1.5 rounded-lg text-xs text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-medium cursor-pointer"
                    >
                      Save
                    </button>
                  </div>
                </div>
                {editTagProductive !== editTagOrigProductive && (
                  <p className="text-xs text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900/60 rounded-lg px-2.5 py-1.5">
                    Warning: Changing this setting will change productive vs.
                    overhead totals for all past sessions using #{t.name}.
                  </p>
                )}
              </form>
            ) : (
              <div
                key={t.id}
                className="py-2.5 flex items-center justify-between gap-3"
              >
                <span
                  className={`px-3 py-1 rounded-lg text-xs font-medium border ${
                    t.is_productive
                      ? "bg-emerald-50 dark:bg-emerald-950/60 border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300"
                      : "bg-amber-50 dark:bg-amber-950/60 border-amber-200 dark:border-amber-800 text-amber-700 dark:text-amber-300"
                  }`}
                >
                  #{t.name} · {t.is_productive ? "Productive" : "Overhead"}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setEditingTagId(t.id);
                    setEditTagName(t.name);
                    const isProd = Boolean(t.is_productive);
                    setEditTagProductive(isProd);
                    setEditTagOrigProductive(isProd);
                  }}
                  aria-label={`Edit tag ${t.name}`}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                >
                  <Pencil className="w-3.5 h-3.5" /> Edit
                </button>
              </div>
            )
          )}
        </div>
      </section>

      <MascotPicker
        open={pickerFor !== null}
        initialMascot={pickerFor === "edit" ? editMascot : mascot}
        projectColor={pickerFor === "edit" ? editProjectColor : color}
        onSave={(next) => {
          if (pickerFor === "edit") {
            setEditMascot(next);
          } else {
            setMascot(next);
          }
          setPickerFor(null);
        }}
        onCancel={() => setPickerFor(null)}
      />
    </div>
  );
}
