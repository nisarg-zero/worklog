"use client";

import { useEffect, useId, useState } from "react";
import { BookmarkPlus, Dices, RotateCcw, Trash2 } from "lucide-react";
import {
  AVATAR_PRESETS,
  avatarsEqual,
  DEFAULT_AVATAR,
  MASCOT_BACKGROUNDS,
  MASCOT_CLOTHING,
  MASCOT_CLOTHING_COLORS,
  MASCOT_EYEBROWS,
  MASCOT_EYES,
  MASCOT_FACE_SHAPES,
  MASCOT_FACIAL_HAIR,
  MASCOT_GLASSES,
  MASCOT_HAIRSTYLES,
  MASCOT_HAIR_COLORS,
  MASCOT_MOUTHS,
  MASCOT_SKIN_TONES,
  randomAvatar,
  type MascotAvatar,
  type MascotColorOption,
  type MascotOption,
} from "@/lib/mascot";
import {
  addMascotCreation,
  loadMascotCreations,
  MASCOT_CREATIONS_MAX,
  removeMascotCreation,
  saveMascotCreations,
  type MascotCreation,
} from "@/lib/mascotCreations";
import { MascotAvatar as MascotAvatarGraphic } from "./MascotAvatar";

const CHIP_BASE =
  "rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors cursor-pointer";
const CHIP_SELECTED =
  "border-emerald-500 bg-emerald-50 text-emerald-700 dark:border-emerald-400 dark:bg-emerald-950/60 dark:text-emerald-300";
const CHIP_IDLE =
  "border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:border-slate-600 dark:hover:text-slate-100";
const LEGEND_CLASS =
  "mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400";

interface OptionGroupProps<T extends string> {
  label: string;
  options: readonly MascotOption<T>[];
  value: T;
  onChange: (value: T) => void;
}

function OptionGroup<T extends string>({
  label,
  options,
  value,
  onChange,
}: OptionGroupProps<T>) {
  return (
    <fieldset>
      <legend className={LEGEND_CLASS}>{label}</legend>
      <div className="flex flex-wrap gap-1.5">
        {options.map((option) => {
          const selected = option.id === value;
          return (
            <button
              key={option.id}
              type="button"
              aria-pressed={selected}
              onClick={() => onChange(option.id)}
              className={`${CHIP_BASE} ${selected ? CHIP_SELECTED : CHIP_IDLE}`}
            >
              {option.label}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}

interface ColorGroupProps<T extends string> {
  label: string;
  options: readonly MascotColorOption<T>[];
  value: T;
  onChange: (value: T) => void;
}

function ColorGroup<T extends string>({
  label,
  options,
  value,
  onChange,
}: ColorGroupProps<T>) {
  return (
    <fieldset>
      <legend className={LEGEND_CLASS}>{label}</legend>
      <div className="flex flex-wrap items-center gap-1.5">
        {options.map((option) => {
          const selected = option.id === value;
          return (
            <button
              key={option.id}
              type="button"
              aria-label={option.label}
              aria-pressed={selected}
              title={option.label}
              onClick={() => onChange(option.id)}
              className={`h-8 w-8 rounded-full border border-slate-300 transition-transform cursor-pointer dark:border-slate-600 ${
                selected
                  ? "scale-110 ring-2 ring-slate-900 ring-offset-2 ring-offset-white dark:ring-white dark:ring-offset-slate-900"
                  : "hover:scale-105"
              }`}
              style={{ backgroundColor: option.hex }}
            />
          );
        })}
      </div>
    </fieldset>
  );
}

type Notice = { kind: "success" | "error"; text: string };

export interface MascotAvatarBuilderProps {
  avatar: MascotAvatar;
  onChange: (next: MascotAvatar) => void;
}

export function MascotAvatarBuilder({
  avatar,
  onChange,
}: MascotAvatarBuilderProps) {
  const baseId = useId();
  const presetsTitleId = `${baseId}-presets-title`;
  const creationsTitleId = `${baseId}-creations-title`;

  const [creations, setCreations] = useState<MascotCreation[]>([]);
  const [notice, setNotice] = useState<Notice | null>(null);

  useEffect(() => {
    setCreations(loadMascotCreations());
  }, []);

  const update = (patch: Partial<Omit<MascotAvatar, "type">>) => {
    onChange({ ...avatar, ...patch });
    setNotice(null);
  };

  const handleSurprise = () => {
    onChange(randomAvatar());
    setNotice(null);
  };

  const handleReset = () => {
    onChange({ ...DEFAULT_AVATAR });
    setNotice({ kind: "success", text: "Reset to the default avatar." });
  };

  const handleUsePreset = (preset: MascotAvatar) => {
    onChange({ ...preset });
    setNotice(null);
  };

  const handleSaveCreation = () => {
    const next = addMascotCreation(creations, avatar);
    if (!saveMascotCreations(next)) {
      setNotice({
        kind: "error",
        text: "Couldn’t save on this device — browser storage is unavailable or full.",
      });
      return;
    }
    setCreations(next);
    setNotice({
      kind: "success",
      text: `Saved to My creations (${next.length}/${MASCOT_CREATIONS_MAX}).`,
    });
  };

  const handleUseCreation = (creation: MascotCreation) => {
    onChange({ ...creation.avatar });
    setNotice({ kind: "success", text: "Loaded from My creations." });
  };

  const handleDeleteCreation = (id: string) => {
    const next = removeMascotCreation(creations, id);
    if (!saveMascotCreations(next)) {
      setNotice({
        kind: "error",
        text: "Couldn’t update saved creations — browser storage is unavailable.",
      });
      return;
    }
    setCreations(next);
    setNotice({ kind: "success", text: "Deleted from My creations." });
  };

  const isAtCap = creations.length >= MASCOT_CREATIONS_MAX;
  const alreadySaved = creations.some((creation) =>
    avatarsEqual(creation.avatar, avatar)
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={handleSurprise}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 transition-colors hover:border-slate-300 hover:text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-slate-600 dark:hover:text-white cursor-pointer"
        >
          <Dices className="h-4 w-4" aria-hidden="true" />
          Surprise me
        </button>
        <button
          type="button"
          onClick={handleReset}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 transition-colors hover:border-slate-300 hover:text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-slate-600 dark:hover:text-white cursor-pointer"
        >
          <RotateCcw className="h-4 w-4" aria-hidden="true" />
          Reset
        </button>
        <button
          type="button"
          onClick={handleSaveCreation}
          aria-label={
            alreadySaved
              ? "Save creation (already in My creations)"
              : "Save creation to My creations"
          }
          className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-700 transition-colors hover:border-emerald-300 hover:bg-emerald-100 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 dark:hover:border-emerald-700 cursor-pointer"
        >
          <BookmarkPlus className="h-4 w-4" aria-hidden="true" />
          {alreadySaved ? "Saved" : "Save creation"}
        </button>
      </div>

      <div aria-live="polite" className="min-h-0">
        {notice && (
          <p
            className={`rounded-lg px-3 py-1.5 text-xs ${
              notice.kind === "error"
                ? "bg-rose-50 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300"
                : "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300"
            }`}
          >
            {notice.text}
          </p>
        )}
      </div>

      <section aria-labelledby={presetsTitleId}>
        <div className="flex flex-wrap items-baseline justify-between gap-x-2">
          <h3
            id={presetsTitleId}
            className="text-xs font-semibold text-slate-800 dark:text-slate-100"
          >
            Ready-made avatars
          </h3>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            Pick one, then tweak anything below.
          </p>
        </div>
        <div className="mt-2 grid max-h-60 grid-cols-5 gap-1.5 overflow-y-auto rounded-xl border border-slate-200 bg-slate-50 p-2 dark:border-slate-700 dark:bg-slate-800/60 sm:grid-cols-10">
          {AVATAR_PRESETS.map((preset) => {
            const selected = avatarsEqual(avatar, preset.avatar);
            return (
              <button
                key={preset.id}
                type="button"
                aria-label={`Use ready-made avatar ${preset.name}`}
                aria-pressed={selected}
                title={preset.name}
                onClick={() => handleUsePreset(preset.avatar)}
                className={`flex flex-col items-center gap-1 rounded-lg border p-1 transition-colors cursor-pointer ${
                  selected
                    ? "border-emerald-500 bg-emerald-50 ring-2 ring-emerald-500/30 dark:border-emerald-400 dark:bg-emerald-950/60"
                    : "border-transparent hover:border-slate-300 hover:bg-white dark:hover:border-slate-600 dark:hover:bg-slate-900"
                }`}
              >
                <span className="block h-10 w-10 overflow-hidden rounded-full border border-slate-200 dark:border-slate-600">
                  <MascotAvatarGraphic avatar={preset.avatar} />
                </span>
                <span className="block w-full truncate text-center text-[10px] leading-tight text-slate-600 dark:text-slate-300">
                  {preset.name}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      <div className="grid gap-x-4 gap-y-3 sm:grid-cols-2">
        <OptionGroup
          label="Face shape"
          options={MASCOT_FACE_SHAPES}
          value={avatar.faceShape}
          onChange={(faceShape) => update({ faceShape })}
        />
        <ColorGroup
          label="Skin tone"
          options={MASCOT_SKIN_TONES}
          value={avatar.skinTone}
          onChange={(skinTone) => update({ skinTone })}
        />
        <OptionGroup
          label="Eyes"
          options={MASCOT_EYES}
          value={avatar.eyes}
          onChange={(eyes) => update({ eyes })}
        />
        <OptionGroup
          label="Eyebrows"
          options={MASCOT_EYEBROWS}
          value={avatar.eyebrows}
          onChange={(eyebrows) => update({ eyebrows })}
        />
        <OptionGroup
          label="Mouth"
          options={MASCOT_MOUTHS}
          value={avatar.mouth}
          onChange={(mouth) => update({ mouth })}
        />
        <OptionGroup
          label="Facial hair"
          options={MASCOT_FACIAL_HAIR}
          value={avatar.facialHair}
          onChange={(facialHair) => update({ facialHair })}
        />
        <OptionGroup
          label="Hairstyle"
          options={MASCOT_HAIRSTYLES}
          value={avatar.hairstyle}
          onChange={(hairstyle) => update({ hairstyle })}
        />
        <ColorGroup
          label="Hair colour"
          options={MASCOT_HAIR_COLORS}
          value={avatar.hairColor}
          onChange={(hairColor) => update({ hairColor })}
        />
        <OptionGroup
          label="Glasses"
          options={MASCOT_GLASSES}
          value={avatar.glasses}
          onChange={(glasses) => update({ glasses })}
        />
        <ColorGroup
          label="Clothing colour"
          options={MASCOT_CLOTHING_COLORS}
          value={avatar.clothingColor}
          onChange={(clothingColor) => update({ clothingColor })}
        />
        <OptionGroup
          label="Clothing"
          options={MASCOT_CLOTHING}
          value={avatar.clothing}
          onChange={(clothing) => update({ clothing })}
        />
        <ColorGroup
          label="Background colour"
          options={MASCOT_BACKGROUNDS}
          value={avatar.background}
          onChange={(background) => update({ background })}
        />
      </div>

      <section aria-labelledby={creationsTitleId}>
        <div className="flex flex-wrap items-baseline justify-between gap-x-2">
          <h3
            id={creationsTitleId}
            className="text-xs font-semibold text-slate-800 dark:text-slate-100"
          >
            My creations{" "}
            <span className="font-normal text-slate-500 dark:text-slate-400">
              ({creations.length}/{MASCOT_CREATIONS_MAX})
            </span>
          </h3>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            Saved on this device only
          </p>
        </div>

        {creations.length === 0 ? (
          <p className="mt-2 rounded-xl border border-dashed border-slate-300 bg-slate-50 px-3 py-4 text-center text-xs text-slate-500 dark:border-slate-700 dark:bg-slate-800/50 dark:text-slate-400">
            No saved creations yet. Build an avatar and choose{" "}
            <span className="font-medium text-slate-700 dark:text-slate-200">
              Save creation
            </span>{" "}
            to keep it here for reuse.
          </p>
        ) : (
          <ul className="mt-2 grid grid-cols-1 gap-2 min-[380px]:grid-cols-2 sm:grid-cols-3">
            {creations.map((creation, index) => (
              <li
                key={creation.id}
                className="flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 p-1.5 dark:border-slate-700 dark:bg-slate-800/60"
              >
                <button
                  type="button"
                  onClick={() => handleUseCreation(creation)}
                  aria-label={`Reuse creation ${index + 1}`}
                  className="flex min-w-0 flex-1 items-center gap-2 rounded-lg p-1 text-left transition-colors hover:bg-white dark:hover:bg-slate-900 cursor-pointer"
                >
                  <span className="block h-10 w-10 shrink-0 overflow-hidden rounded-full border border-slate-200 dark:border-slate-600">
                    <MascotAvatarGraphic avatar={creation.avatar} />
                  </span>
                  <span className="min-w-0 truncate text-xs font-medium text-slate-700 dark:text-slate-200">
                    Creation {index + 1}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => handleDeleteCreation(creation.id)}
                  aria-label={`Delete creation ${index + 1}`}
                  title="Delete creation"
                  className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-rose-50 hover:text-rose-600 dark:text-slate-500 dark:hover:bg-rose-950/50 dark:hover:text-rose-400 cursor-pointer"
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
        )}
        {isAtCap && (
          <p className="mt-2 text-[11px] text-slate-500 dark:text-slate-400">
            My creations is full ({MASCOT_CREATIONS_MAX}). Saving a new avatar
            replaces the oldest one; delete any you no longer need.
          </p>
        )}
      </section>
    </div>
  );
}
