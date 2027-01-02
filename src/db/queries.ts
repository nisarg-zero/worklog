import type { PoolClient } from "pg";
import { ensureDb, withTransaction } from "./index";
import {
  parseMascot,
  validateMascotInput,
  type MascotConfig,
} from "@/lib/mascot";

export class ValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ValidationError";
  }
}

export class OverlapError extends Error {
  conflicts: TimeEntryDTO[];
  constructor(message: string, conflicts: TimeEntryDTO[]) {
    super(message);
    this.name = "OverlapError";
    this.conflicts = conflicts;
  }
}

const MAX_CLOCK_SKEW_MS = 2 * 60 * 1000;
const MAX_DURATION_MS = 24 * 60 * 60 * 1000;

function validateName(name: string, label = "Name"): string {
  const trimmed = name.trim();
  if (trimmed.length === 0 || trimmed.length > 80) {
    throw new ValidationError(`${label} must be between 1 and 80 characters`);
  }
  return trimmed;
}

function validateNote(description: string): string {
  const trimmed = description.trim();
  if (trimmed.length > 500) {
    throw new ValidationError("Note must be 500 characters or fewer");
  }
  return trimmed;
}

function validateHexColor(color: string): string {
  if (!/^#[0-9a-fA-F]{6}$/.test(color)) {
    throw new ValidationError("Colour must be a valid #rrggbb hex code");
  }
  return color;
}

function validateWeeklyGoal(goal: number): number {
  if (typeof goal !== "number" || !Number.isFinite(goal) || goal < 0 || goal > 168) {
    throw new ValidationError("Weekly goal must be a number between 0 and 168");
  }
  return goal;
}

function validateProjectMascot(raw: unknown): MascotConfig | null {
  const result = validateMascotInput(raw);
  if (!result.ok) {
    throw new ValidationError(result.error);
  }
  return result.value;
}

function serializeMascot(mascot: MascotConfig | null): string | null {
  return mascot === null ? null : JSON.stringify(mascot);
}

function parseValidTimestamp(iso: string, label: string): number {
  const ms = new Date(iso).getTime();
  if (!iso || Number.isNaN(ms)) {
    throw new ValidationError(`${label} must be a valid date and time`);
  }
  return ms;
}

function assertNotFuture(ms: number, label: string, nowMs: number) {
  if (ms > nowMs + MAX_CLOCK_SKEW_MS) {
    throw new ValidationError(`${label} cannot be in the future`);
  }
}

async function assertValidProjectExists(projectId: number) {
  if (!Number.isInteger(projectId) || projectId <= 0) {
    throw new ValidationError("Project ID must be a positive integer");
  }
  const pool = await ensureDb();
  const res = await pool.query("SELECT id FROM projects WHERE id = $1", [projectId]);
  if (res.rows.length === 0) {
    throw new ValidationError("Selected project does not exist");
  }
}

async function assertValidTagsExist(tagIds: number[]): Promise<number[]> {
  const unique = Array.from(new Set(tagIds));
  for (const id of unique) {
    if (!Number.isInteger(id) || id <= 0) {
      throw new ValidationError("Tag IDs must be positive integers");
    }
  }
  if (unique.length === 0) return [];
  const pool = await ensureDb();
  const res = await pool.query<{ id: number }>(
    "SELECT id FROM tags WHERE id = ANY($1::int[])",
    [unique]
  );
  if (res.rows.length !== unique.length) {
    throw new ValidationError("One or more selected tags do not exist");
  }
  return unique;
}

async function assertNoOverlap(
  startMs: number,
  endMs: number,
  excludeId: number | null,
  nowMs: number
) {
  const pool = await ensureDb();
  const res = await pool.query<RawEntryRow>(
    `SELECT te.id, te.project_id, p.name AS project_name, p.color AS project_color,
            p.mascot AS project_mascot,
            te.description, te.started_at, te.ended_at, te.duration_seconds
     FROM time_entries te
     JOIN projects p ON p.id = te.project_id
     WHERE te.started_at < $2
       AND COALESCE(te.ended_at, $4::timestamptz) > $1
       AND ($3::int IS NULL OR te.id <> $3)
     ORDER BY te.started_at ASC`,
    [
      new Date(startMs).toISOString(),
      new Date(endMs).toISOString(),
      excludeId,
      new Date(nowMs).toISOString(),
    ]
  );
  if (res.rows.length > 0) {
    const conflicts = await attachTagsAndProductivity(res.rows);
    throw new OverlapError(
      "This session overlaps with an existing session",
      conflicts
    );
  }
}

export interface TagDTO {
  id: number;
  name: string;
  is_productive: number;
}

export interface ProjectDTO {
  id: number;
  name: string;
  color: string;
  target_hours_per_week: number;
  archived: number;
  created_at: string;
  mascot: MascotConfig | null;
}

export interface TimeEntryDTO {
  id: number;
  project_id: number;
  project_name: string;
  project_color: string;
  project_mascot: MascotConfig | null;
  description: string;
  started_at: string;
  ended_at: string | null;
  duration_seconds: number | null;
  tags: TagDTO[];
  is_productive: boolean;
}

interface RawEntryRow {
  id: number;
  project_id: number;
  project_name: string;
  project_color: string;
  project_mascot?: unknown;
  description: string;
  started_at: Date | string;
  ended_at: Date | string | null;
  duration_seconds: number | null;
}

function toIso(val: Date | string): string {
  return val instanceof Date ? val.toISOString() : new Date(val).toISOString();
}

async function attachTagsAndProductivity(
  entries: RawEntryRow[]
): Promise<TimeEntryDTO[]> {
  if (entries.length === 0) return [];
  const pool = await ensureDb();
  const ids = entries.map((e) => e.id);

  const tagRes = await pool.query<{
    time_entry_id: number;
    id: number;
    name: string;
    is_productive: number;
  }>(
    `SELECT et.time_entry_id, t.id, t.name, t.is_productive
     FROM entry_tags et
     JOIN tags t ON t.id = et.tag_id
     WHERE et.time_entry_id = ANY($1::int[])`,
    [ids]
  );

  const tagsByEntry = new Map<number, TagDTO[]>();
  for (const row of tagRes.rows) {
    const list = tagsByEntry.get(row.time_entry_id) ?? [];
    list.push({ id: row.id, name: row.name, is_productive: row.is_productive });
    tagsByEntry.set(row.time_entry_id, list);
  }

  return entries.map((entry) => {
    const tags = tagsByEntry.get(entry.id) ?? [];
    const isProductive =
      tags.length === 0 || tags.some((t) => t.is_productive === 1);
    return {
      id: entry.id,
      project_id: entry.project_id,
      project_name: entry.project_name,
      project_color: entry.project_color,
      project_mascot: parseMascot(entry.project_mascot),
      description: entry.description,
      started_at: toIso(entry.started_at),
      ended_at: entry.ended_at ? toIso(entry.ended_at) : null,
      duration_seconds: entry.duration_seconds,
      tags,
      is_productive: isProductive,
    };
  });
}

export async function getCurrentTimer(): Promise<TimeEntryDTO | null> {
  const pool = await ensureDb();
  const res = await pool.query<RawEntryRow>(
    `SELECT te.id, te.project_id, p.name AS project_name, p.color AS project_color,
            p.mascot AS project_mascot,
            te.description, te.started_at, te.ended_at, te.duration_seconds
     FROM time_entries te
     JOIN projects p ON p.id = te.project_id
     WHERE te.ended_at IS NULL
     ORDER BY te.started_at DESC
     LIMIT 1`
  );

  if (res.rows.length === 0) return null;
  const enriched = await attachTagsAndProductivity([res.rows[0]]);
  return enriched[0];
}

async function stopActiveWithClient(
  client: PoolClient,
  nowIso: string
): Promise<number | null> {
  const activeRes = await client.query<{ id: number; started_at: Date | string }>(
    "SELECT id, started_at FROM time_entries WHERE ended_at IS NULL"
  );
  if (activeRes.rows.length === 0) return null;

  const endMs = new Date(nowIso).getTime();
  for (const row of activeRes.rows) {
    const startMs = new Date(row.started_at).getTime();
    const duration = Math.max(0, Math.round((endMs - startMs) / 1000));
    await client.query(
      "UPDATE time_entries SET ended_at = $1, duration_seconds = $2 WHERE id = $3",
      [nowIso, duration, row.id]
    );
  }
  return activeRes.rows[activeRes.rows.length - 1].id;
}

export async function stopActiveTimer(
  nowIso = new Date().toISOString()
): Promise<TimeEntryDTO | null> {
  const lastId = await withTransaction((client) =>
    stopActiveWithClient(client, nowIso)
  );
  if (!lastId) return null;
  return getEntryById(lastId);
}

export async function startTimer(input: {
  projectId: number;
  description?: string;
  tagIds?: number[];
}): Promise<TimeEntryDTO> {
  await assertValidProjectExists(input.projectId);
  const cleanDescription = validateNote(input.description ?? "");
  const cleanTagIds = input.tagIds
    ? await assertValidTagsExist(input.tagIds)
    : [];

  const nowIso = new Date().toISOString();
  const entryId = await withTransaction(async (client) => {
    await stopActiveWithClient(client, nowIso);

    const insertRes = await client.query<{ id: number }>(
      `INSERT INTO time_entries (project_id, description, started_at, ended_at, duration_seconds)
       VALUES ($1, $2, $3, NULL, NULL)
       RETURNING id`,
      [input.projectId, cleanDescription, nowIso]
    );

    const newId = insertRes.rows[0].id;
    for (const tagId of cleanTagIds) {
      await client.query(
        "INSERT INTO entry_tags (time_entry_id, tag_id) VALUES ($1, $2) ON CONFLICT DO NOTHING",
        [newId, tagId]
      );
    }
    return newId;
  });

  return (await getEntryById(entryId))!;
}

export async function getEntryById(id: number): Promise<TimeEntryDTO | null> {
  const pool = await ensureDb();
  const res = await pool.query<RawEntryRow>(
    `SELECT te.id, te.project_id, p.name AS project_name, p.color AS project_color,
            p.mascot AS project_mascot,
            te.description, te.started_at, te.ended_at, te.duration_seconds
     FROM time_entries te
     JOIN projects p ON p.id = te.project_id
     WHERE te.id = $1`,
    [id]
  );

  if (res.rows.length === 0) return null;
  const enriched = await attachTagsAndProductivity([res.rows[0]]);
  return enriched[0];
}

export async function getEntriesByRange(
  startUtc: string,
  endUtc: string
): Promise<TimeEntryDTO[]> {
  const pool = await ensureDb();
  const res = await pool.query<RawEntryRow>(
    `SELECT te.id, te.project_id, p.name AS project_name, p.color AS project_color,
            p.mascot AS project_mascot,
            te.description, te.started_at, te.ended_at, te.duration_seconds
     FROM time_entries te
     JOIN projects p ON p.id = te.project_id
     WHERE te.started_at >= $1 AND te.started_at <= $2
     ORDER BY te.started_at DESC`,
    [startUtc, endUtc]
  );

  return attachTagsAndProductivity(res.rows);
}

export async function createManualEntry(input: {
  projectId: number;
  description?: string;
  startedAt: string;
  endedAt: string;
  tagIds?: number[];
  allowOverlap?: boolean;
}): Promise<TimeEntryDTO> {
  const nowMs = Date.now();
  await assertValidProjectExists(input.projectId);
  const cleanDescription = validateNote(input.description ?? "");
  const cleanTagIds = input.tagIds
    ? await assertValidTagsExist(input.tagIds)
    : [];

  const startMs = parseValidTimestamp(input.startedAt, "Start time");
  const endMs = parseValidTimestamp(input.endedAt, "End time");
  assertNotFuture(startMs, "Start time", nowMs);
  assertNotFuture(endMs, "End time", nowMs);

  if (endMs <= startMs) {
    throw new ValidationError("End time must be after start time");
  }
  if (endMs - startMs > MAX_DURATION_MS) {
    throw new ValidationError("Session duration cannot exceed 24 hours");
  }

  if (!input.allowOverlap) {
    await assertNoOverlap(startMs, endMs, null, nowMs);
  }

  const durationSeconds = Math.round((endMs - startMs) / 1000);

  const entryId = await withTransaction(async (client) => {
    const insertRes = await client.query<{ id: number }>(
      `INSERT INTO time_entries (project_id, description, started_at, ended_at, duration_seconds)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id`,
      [
        input.projectId,
        cleanDescription,
        new Date(startMs).toISOString(),
        new Date(endMs).toISOString(),
        durationSeconds,
      ]
    );
    const newId = insertRes.rows[0].id;
    for (const tagId of cleanTagIds) {
      await client.query(
        "INSERT INTO entry_tags (time_entry_id, tag_id) VALUES ($1, $2) ON CONFLICT DO NOTHING",
        [newId, tagId]
      );
    }
    return newId;
  });

  return (await getEntryById(entryId))!;
}

export async function updateEntry(
  id: number,
  input: {
    projectId?: number;
    description?: string;
    startedAt?: string;
    endedAt?: string | null;
    tagIds?: number[];
    allowOverlap?: boolean;
  }
): Promise<TimeEntryDTO | null> {
  const existing = await getEntryById(id);
  if (!existing) return null;

  const nowMs = Date.now();

  if (input.projectId !== undefined) {
    await assertValidProjectExists(input.projectId);
  }
  const nextProjectId = input.projectId ?? existing.project_id;

  const nextDescription =
    input.description !== undefined
      ? validateNote(input.description)
      : existing.description;

  const cleanTagIds =
    input.tagIds !== undefined
      ? await assertValidTagsExist(input.tagIds)
      : undefined;

  const origStartMs = new Date(existing.started_at).getTime();
  const nextStartMs =
    input.startedAt !== undefined
      ? parseValidTimestamp(input.startedAt, "Start time")
      : origStartMs;
  const startChanged = input.startedAt !== undefined && nextStartMs !== origStartMs;

  const origEndMs = existing.ended_at
    ? new Date(existing.ended_at).getTime()
    : null;
  let nextEndMs: number | null = origEndMs;
  if (input.endedAt !== undefined) {
    nextEndMs =
      input.endedAt === null
        ? null
        : parseValidTimestamp(input.endedAt, "End time");
  }
  const endChanged = input.endedAt !== undefined && nextEndMs !== origEndMs;

  if (startChanged) {
    assertNotFuture(nextStartMs, "Start time", nowMs);
  }
  if (endChanged && nextEndMs !== null) {
    assertNotFuture(nextEndMs, "End time", nowMs);
  }

  let nextDuration: number | null = existing.duration_seconds;
  if (nextEndMs !== null) {
    if (startChanged || endChanged) {
      if (nextEndMs <= nextStartMs) {
        throw new ValidationError("End time must be after start time");
      }
      if (nextEndMs - nextStartMs > MAX_DURATION_MS) {
        throw new ValidationError("Session duration cannot exceed 24 hours");
      }
    }
    nextDuration = Math.round((nextEndMs - nextStartMs) / 1000);
  } else {
    nextDuration = null;
  }

  if (!input.allowOverlap && (startChanged || endChanged)) {
    const checkEndMs = nextEndMs !== null ? nextEndMs : nowMs;
    await assertNoOverlap(nextStartMs, checkEndMs, id, nowMs);
  }

  await withTransaction(async (client) => {
    await client.query(
      `UPDATE time_entries
       SET project_id = $1, description = $2, started_at = $3, ended_at = $4, duration_seconds = $5
       WHERE id = $6`,
      [
        nextProjectId,
        nextDescription,
        new Date(nextStartMs).toISOString(),
        nextEndMs !== null ? new Date(nextEndMs).toISOString() : null,
        nextDuration,
        id,
      ]
    );

    if (cleanTagIds !== undefined) {
      await client.query("DELETE FROM entry_tags WHERE time_entry_id = $1", [
        id,
      ]);
      for (const tagId of cleanTagIds) {
        await client.query(
          "INSERT INTO entry_tags (time_entry_id, tag_id) VALUES ($1, $2) ON CONFLICT DO NOTHING",
          [id, tagId]
        );
      }
    }
  });

  return getEntryById(id);
}

export async function deleteEntry(id: number): Promise<boolean> {
  const pool = await ensureDb();
  const res = await pool.query("DELETE FROM time_entries WHERE id = $1", [id]);
  return (res.rowCount ?? 0) > 0;
}

export async function getProjects(
  includeArchived = false
): Promise<ProjectDTO[]> {
  const pool = await ensureDb();
  const sql = includeArchived
    ? "SELECT * FROM projects ORDER BY archived ASC, name ASC"
    : "SELECT * FROM projects WHERE archived = 0 ORDER BY name ASC";
  const res = await pool.query<ProjectDTO>(sql);
  return res.rows.map((row) => ({
    ...row,
    mascot: parseMascot(row.mascot),
  }));
}

export async function createProject(input: {
  name: string;
  color?: string;
  targetHoursPerWeek?: number;
  mascot?: unknown;
}): Promise<ProjectDTO> {
  const cleanName = validateName(input.name, "Project name");
  const cleanColor = validateHexColor(input.color ?? "#3b82f6");
  const cleanGoal = validateWeeklyGoal(input.targetHoursPerWeek ?? 0);
  const cleanMascot =
    input.mascot !== undefined ? validateProjectMascot(input.mascot) : null;

  const pool = await ensureDb();
  const res = await pool.query<ProjectDTO>(
    `INSERT INTO projects (name, color, target_hours_per_week, mascot)
     VALUES ($1, $2, $3, $4::jsonb)
     RETURNING *`,
    [cleanName, cleanColor, cleanGoal, serializeMascot(cleanMascot)]
  );
  const row = res.rows[0];
  return { ...row, mascot: parseMascot(row.mascot) };
}

export async function updateProject(
  id: number,
  input: {
    name?: string;
    color?: string;
    targetHoursPerWeek?: number;
    archived?: boolean;
    mascot?: unknown;
  }
): Promise<ProjectDTO | null> {
  if (!Number.isInteger(id) || id <= 0) {
    throw new ValidationError("Project ID must be a positive integer");
  }
  const pool = await ensureDb();
  const existingRes = await pool.query<ProjectDTO>(
    "SELECT * FROM projects WHERE id = $1",
    [id]
  );
  const existing = existingRes.rows[0];
  if (!existing) return null;

  const cleanName =
    input.name !== undefined
      ? validateName(input.name, "Project name")
      : existing.name;
  const cleanColor =
    input.color !== undefined ? validateHexColor(input.color) : existing.color;
  const cleanGoal =
    input.targetHoursPerWeek !== undefined
      ? validateWeeklyGoal(input.targetHoursPerWeek)
      : existing.target_hours_per_week;
  const cleanMascot =
    input.mascot !== undefined
      ? validateProjectMascot(input.mascot)
      : parseMascot(existing.mascot);

  const updatedRes = await pool.query<ProjectDTO>(
    `UPDATE projects
     SET name = $1, color = $2, target_hours_per_week = $3, archived = $4,
         mascot = $5::jsonb
     WHERE id = $6
     RETURNING *`,
    [
      cleanName,
      cleanColor,
      cleanGoal,
      input.archived !== undefined ? (input.archived ? 1 : 0) : existing.archived,
      serializeMascot(cleanMascot),
      id,
    ]
  );
  const updated = updatedRes.rows[0];
  return updated
    ? { ...updated, mascot: parseMascot(updated.mascot) }
    : null;
}

export async function getTags(): Promise<TagDTO[]> {
  const pool = await ensureDb();
  const res = await pool.query<TagDTO>(
    "SELECT * FROM tags ORDER BY is_productive DESC, name ASC"
  );
  return res.rows;
}

export async function createTag(input: {
  name: string;
  isProductive?: boolean;
}): Promise<TagDTO> {
  const cleanName = validateName(input.name, "Tag name").toLowerCase();
  const pool = await ensureDb();
  const res = await pool.query<TagDTO>(
    `INSERT INTO tags (name, is_productive)
     VALUES ($1, $2)
     RETURNING *`,
    [cleanName, input.isProductive === false ? 0 : 1]
  );
  return res.rows[0];
}

export async function updateTag(
  id: number,
  input: {
    name?: string;
    isProductive?: boolean;
  }
): Promise<TagDTO | null> {
  if (!Number.isInteger(id) || id <= 0) {
    throw new ValidationError("Tag ID must be a positive integer");
  }
  const pool = await ensureDb();
  const existingRes = await pool.query<TagDTO>(
    "SELECT * FROM tags WHERE id = $1",
    [id]
  );
  const existing = existingRes.rows[0];
  if (!existing) return null;

  const cleanName =
    input.name !== undefined
      ? validateName(input.name, "Tag name").toLowerCase()
      : existing.name;
  const nextProductive =
    input.isProductive !== undefined
      ? input.isProductive
        ? 1
        : 0
      : existing.is_productive;

  const updatedRes = await pool.query<TagDTO>(
    `UPDATE tags
     SET name = $1, is_productive = $2
     WHERE id = $3
     RETURNING *`,
    [cleanName, nextProductive, id]
  );
  return updatedRes.rows[0];
}

export interface NoteSuggestionDTO {
  description: string;
  projectId: number;
  projectName: string;
  projectColor: string;
  projectMascot: MascotConfig | null;
  tags: TagDTO[];
}

export async function getNoteSuggestions(
  query: string,
  limit = 6
): Promise<NoteSuggestionDTO[]> {
  const trimmed = query.trim();
  if (trimmed.length < 2) return [];

  const pool = await ensureDb();
  const escaped = trimmed.replace(/[\\%_]/g, "\\$&");
  const res = await pool.query<RawEntryRow>(
    `SELECT te.id, te.project_id, p.name AS project_name, p.color AS project_color,
            p.mascot AS project_mascot,
            te.description, te.started_at, te.ended_at, te.duration_seconds
     FROM time_entries te
     JOIN projects p ON p.id = te.project_id
     WHERE p.archived = 0
       AND te.description <> ''
       AND te.description ILIKE $1 ESCAPE '\\'
     ORDER BY te.started_at DESC
     LIMIT 60`,
    [`%${escaped}%`]
  );

  const enriched = await attachTagsAndProductivity(res.rows);
  const seen = new Set<string>();
  const suggestions: NoteSuggestionDTO[] = [];

  for (const entry of enriched) {
    const tagKey = entry.tags
      .map((t) => t.id)
      .sort((a, b) => a - b)
      .join(",");
    const comboKey = `${entry.description.toLowerCase()}::${entry.project_id}::${tagKey}`;
    if (seen.has(comboKey)) continue;
    seen.add(comboKey);

    suggestions.push({
      description: entry.description,
      projectId: entry.project_id,
      projectName: entry.project_name,
      projectColor: entry.project_color,
      projectMascot: entry.project_mascot,
      tags: entry.tags,
    });
    if (suggestions.length >= limit) break;
  }

  return suggestions;
}

export function computeSummaryFromEntries(
  entries: TimeEntryDTO[],
  nowMs = Date.now()
) {
  let totalSeconds = 0;
  let productiveSeconds = 0;
  const projectMap = new Map<
    number,
    {
      projectId: number;
      projectName: string;
      color: string;
      mascot: MascotConfig | null;
      totalSeconds: number;
      productiveSeconds: number;
    }
  >();

  for (const entry of entries) {
    const duration =
      entry.duration_seconds !== null
        ? entry.duration_seconds
        : Math.max(
            0,
            Math.round((nowMs - new Date(entry.started_at).getTime()) / 1000)
          );

    totalSeconds += duration;
    if (entry.is_productive) {
      productiveSeconds += duration;
    }

    const existing = projectMap.get(entry.project_id) ?? {
      projectId: entry.project_id,
      projectName: entry.project_name,
      color: entry.project_color,
      mascot: entry.project_mascot,
      totalSeconds: 0,
      productiveSeconds: 0,
    };
    existing.totalSeconds += duration;
    if (entry.is_productive) {
      existing.productiveSeconds += duration;
    }
    projectMap.set(entry.project_id, existing);
  }

  const overheadSeconds = Math.max(0, totalSeconds - productiveSeconds);
  const focusRatio =
    totalSeconds > 0 ? Math.round((productiveSeconds / totalSeconds) * 100) : 0;

  const byProject = Array.from(projectMap.values()).sort(
    (a, b) => b.totalSeconds - a.totalSeconds
  );

  return {
    totalSeconds,
    productiveSeconds,
    overheadSeconds,
    focusRatio,
    byProject,
  };
}
