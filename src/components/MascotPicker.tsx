"use client";

import {
  useEffect,
  useId,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
} from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import {
  DEFAULT_AVATAR,
  EMOJI_MASCOT_PRESETS,
  isSingleEmoji,
  MASCOT_CLOTHING,
  MASCOT_HAIRSTYLES,
  MASCOT_ICON_BACKGROUNDS,
  MASCOT_ICON_COLORS,
  MASCOT_ICON_NAMES,
  MASCOT_ICON_SHAPES,
  type MascotAvatar,
  type MascotConfig,
  type MascotEmoji,
  type MascotIcon,
  type MascotIconShape,
} from "@/lib/mascot";
import { Mascot, MASCOT_ICON_COMPONENTS } from "./Mascot";
import { MascotAvatarBuilder } from "./MascotAvatarBuilder";

type PickerTab = "emoji" | "icon" | "avatar";

const TABS: ReadonlyArray<{ id: PickerTab; label: string }> = [
  { id: "emoji", label: "Emoji" },
  { id: "icon", label: "Icon" },
  { id: "avatar", label: "Avatar" },
];

const DEFAULT_EMOJI_MASCOT: MascotEmoji = {
  type: "emoji",
  emoji: EMOJI_MASCOT_PRESETS[0],
};

const DEFAULT_ICON_MASCOT: MascotIcon = {
  type: "icon",
  icon: "Rocket",
  color: "#0f172a",
  bg: "#dbeafe",
  shape: "rounded",
};

const SHAPE_LABELS: Record<MascotIconShape, string> = {
  circle: "Circle",
  rounded: "Rounded",
  square: "Square",
};

function describeMascot(mascot: MascotConfig | null): string {
  if (!mascot) return "Project colour dot";
  if (mascot.type === "emoji") return `Emoji ${mascot.emoji}`;
  if (mascot.type === "icon") {
    return `${mascot.icon} icon, ${SHAPE_LABELS[mascot.shape].toLowerCase()} shape`;
  }
  const hairstyle =
    MASCOT_HAIRSTYLES.find((option) => option.id === mascot.hairstyle)?.label ??
    mascot.hairstyle;
  const clothing =
    MASCOT_CLOTHING.find((option) => option.id === mascot.clothing)?.label ??
    mascot.clothing;
  return `Custom avatar · ${hairstyle.toLowerCase()}, ${clothing.toLowerCase()}`;
}

export interface MascotPickerProps {
  open: boolean;
  initialMascot: MascotConfig | null;
  projectColor: string;
  onSave: (mascot: MascotConfig | null) => void;
  onCancel: () => void;
}

export function MascotPicker({
  open,
  initialMascot,
  projectColor,
  onSave,
  onCancel,
}: MascotPickerProps) {
  const baseId = useId();
  const titleId = `${baseId}-title`;
  const dialogRef = useRef<HTMLDivElement>(null);
  const onCancelRef = useRef(onCancel);
  onCancelRef.current = onCancel;

  const [activeTab, setActiveTab] = useState<PickerTab>("emoji");
  const [emojiDraft, setEmojiDraft] = useState<MascotEmoji>(DEFAULT_EMOJI_MASCOT);
  const [iconDraft, setIconDraft] = useState<MascotIcon>(DEFAULT_ICON_MASCOT);
  const [avatarDraft, setAvatarDraft] = useState<MascotAvatar>(DEFAULT_AVATAR);
  const [customEmoji, setCustomEmoji] = useState("");
  const [customEmojiError, setCustomEmojiError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setEmojiDraft(
      initialMascot?.type === "emoji" ? initialMascot : DEFAULT_EMOJI_MASCOT
    );
    setIconDraft(
      initialMascot?.type === "icon" ? initialMascot : DEFAULT_ICON_MASCOT
    );
    setAvatarDraft(
      initialMascot?.type === "avatar" ? initialMascot : DEFAULT_AVATAR
    );
    setActiveTab(initialMascot?.type ?? "emoji");
    setCustomEmoji("");
    setCustomEmojiError(null);
  }, [open, initialMascot]);

  useEffect(() => {
    if (!open) return;

    const previouslyFocused =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const dialog = dialogRef.current;
    const initialFocus =
      dialog?.querySelector<HTMLElement>(
        '[role="tab"][aria-selected="true"]'
      ) ?? dialog;
    initialFocus?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        event.stopPropagation();
        onCancelRef.current();
        return;
      }
      if (event.key !== "Tab") return;

      const currentDialog = dialogRef.current;
      if (!currentDialog) return;
      const focusables = Array.from(
        currentDialog.querySelectorAll<HTMLElement>(
          'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
        )
      ).filter((element) => element.getAttribute("aria-hidden") !== "true");

      if (focusables.length === 0) {
        event.preventDefault();
        currentDialog.focus();
        return;
      }

      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      const active =
        document.activeElement instanceof HTMLElement
          ? document.activeElement
          : null;

      if (!active || !currentDialog.contains(active)) {
        event.preventDefault();
        (event.shiftKey ? last : first).focus();
        return;
      }
      if (event.shiftKey && active === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && active === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = previousOverflow;
      if (previouslyFocused && previouslyFocused.isConnected) {
        previouslyFocused.focus();
      }
    };
  }, [open]);

  if (!open || typeof document === "undefined") return null;

  const previewMascot: MascotConfig | null =
    activeTab === "emoji"
      ? emojiDraft
      : activeTab === "icon"
        ? iconDraft
        : avatarDraft;

  const handleTabKeyDown = (event: ReactKeyboardEvent<HTMLButtonElement>) => {
    const currentIndex = TABS.findIndex((tab) => tab.id === activeTab);
    let nextIndex: number | null = null;
    if (event.key === "ArrowRight") {
      nextIndex = (currentIndex + 1) % TABS.length;
    } else if (event.key === "ArrowLeft") {
      nextIndex = (currentIndex - 1 + TABS.length) % TABS.length;
    } else if (event.key === "Home") {
      nextIndex = 0;
    } else if (event.key === "End") {
      nextIndex = TABS.length - 1;
    }
    if (nextIndex === null) return;
    event.preventDefault();
    const nextTab = TABS[nextIndex];
    setActiveTab(nextTab.id);
    const tabElement = document.getElementById(`${baseId}-tab-${nextTab.id}`);
    tabElement?.focus();
  };

  const updateIcon = (patch: Partial<Omit<MascotIcon, "type">>) => {
    setIconDraft((previous) => ({ ...previous, ...patch }));
  };

  const handleCustomEmojiChange = (value: string) => {
    setCustomEmoji(value);
    const trimmed = value.trim();
    if (!trimmed) {
      setCustomEmojiError(null);
      return;
    }
    if (isSingleEmoji(trimmed)) {
      setCustomEmojiError(null);
      setEmojiDraft({ type: "emoji", emoji: trimmed });
    } else {
      setCustomEmojiError(
        "Enter exactly one emoji. Combined emojis like 👩🏽‍💻 count as one."
      );
    }
  };

  const emojiErrorId = `${baseId}-custom-emoji-error`;
  const emojiHelpId = `${baseId}-custom-emoji-help`;

  const overlay = (
    <div className="fixed inset-0 z-[80] overflow-y-auto bg-slate-950/60 p-3 backdrop-blur-sm sm:p-6">
      <div className="flex min-h-full items-start justify-center sm:items-center">
        <div
          ref={dialogRef}
          role="dialog"
          aria-modal="true"
          aria-labelledby={titleId}
          tabIndex={-1}
          className={`relative flex max-h-[calc(100dvh-1.5rem)] w-full flex-col rounded-2xl border border-slate-200 bg-white shadow-xl outline-none dark:border-slate-700 dark:bg-slate-900 ${
            activeTab === "avatar" ? "max-w-2xl" : "max-w-lg"
          }`}
        >
          <div className="flex shrink-0 items-start justify-between gap-3 border-b border-slate-200 p-4 dark:border-slate-800 sm:p-5">
            <div className="min-w-0">
              <h2
                id={titleId}
                className="text-base font-semibold text-slate-900 dark:text-slate-100"
              >
                Project mascot
              </h2>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                Pick an emoji, a lucide icon, or build an avatar.
              </p>
            </div>
            <button
              type="button"
              onClick={onCancel}
              aria-label="Close mascot picker"
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100 cursor-pointer"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-4 sm:p-5">
            <div className="flex items-center gap-3">
              <div
                aria-hidden="true"
                className="flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl border border-slate-200 bg-slate-50 dark:border-slate-700 dark:bg-slate-800"
              >
                <Mascot
                  mascot={previewMascot}
                  color={projectColor}
                  size={64}
                  dotSize={28}
                />
              </div>
              <div className="min-w-0">
                <p className="text-[11px] font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Live preview
                </p>
                <p className="mt-0.5 break-words text-sm font-medium text-slate-900 dark:text-slate-100">
                  {describeMascot(previewMascot)}
                </p>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                  {previewMascot
                    ? "Shown next to this project around Worklog."
                    : "No mascot selected — the project colour dot stays."}
                </p>
              </div>
            </div>

            <div
              role="tablist"
              aria-label="Mascot type"
              className="grid grid-cols-3 gap-1 rounded-xl bg-slate-100 p-1 dark:bg-slate-800"
            >
              {TABS.map((tab) => {
                const selected = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    id={`${baseId}-tab-${tab.id}`}
                    type="button"
                    role="tab"
                    aria-selected={selected}
                    aria-controls={`${baseId}-panel-${tab.id}`}
                    tabIndex={selected ? 0 : -1}
                    onClick={() => setActiveTab(tab.id)}
                    onKeyDown={handleTabKeyDown}
                    className={`rounded-lg px-3 py-2 text-sm font-medium transition-colors cursor-pointer ${
                      selected
                        ? "bg-white text-slate-900 shadow-xs dark:bg-slate-700 dark:text-white"
                        : "text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white"
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            {activeTab === "emoji" && (
              <div
                role="tabpanel"
                id={`${baseId}-panel-emoji`}
                aria-labelledby={`${baseId}-tab-emoji`}
                className="space-y-4"
              >
                <div className="grid grid-cols-8 gap-1.5 sm:grid-cols-10">
                  {EMOJI_MASCOT_PRESETS.map((emoji) => {
                    const selected = emojiDraft.emoji === emoji;
                    return (
                      <button
                        key={emoji}
                        type="button"
                        aria-label={`Select emoji ${emoji}`}
                        aria-pressed={selected}
                        title={emoji}
                        onClick={() => {
                          setCustomEmoji("");
                          setCustomEmojiError(null);
                          setEmojiDraft({ type: "emoji", emoji });
                        }}
                        className={`flex aspect-square w-full items-center justify-center rounded-lg border text-xl leading-none transition-colors cursor-pointer ${
                          selected
                            ? "border-emerald-500 bg-emerald-50 ring-2 ring-emerald-500/30 dark:border-emerald-400 dark:bg-emerald-950/60"
                            : "border-slate-200 bg-slate-50 hover:border-slate-300 hover:bg-white dark:border-slate-700 dark:bg-slate-800 dark:hover:border-slate-600"
                        }`}
                      >
                        <span aria-hidden="true">{emoji}</span>
                      </button>
                    );
                  })}
                </div>

                <div>
                  <label
                    htmlFor={`${baseId}-custom-emoji`}
                    className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300"
                  >
                    Or type your own emoji
                  </label>
                  <input
                    id={`${baseId}-custom-emoji`}
                    type="text"
                    inputMode="text"
                    autoComplete="off"
                    maxLength={64}
                    value={customEmoji}
                    onChange={(event) =>
                      handleCustomEmojiChange(event.target.value)
                    }
                    aria-invalid={customEmojiError ? true : undefined}
                    aria-describedby={
                      customEmojiError ? emojiErrorId : emojiHelpId
                    }
                    placeholder="e.g. 🦖"
                    className={`w-full rounded-xl border bg-slate-50 px-3 py-2 text-base text-slate-900 placeholder:text-slate-400 focus:outline-none dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500 ${
                      customEmojiError
                        ? "border-rose-400 focus:border-rose-500 dark:border-rose-700"
                        : "border-slate-200 focus:border-slate-400 dark:border-slate-700 dark:focus:border-slate-500"
                    }`}
                  />
                  {customEmojiError ? (
                    <p
                      id={emojiErrorId}
                      role="alert"
                      className="mt-1 text-xs text-rose-600 dark:text-rose-400"
                    >
                      {customEmojiError}
                    </p>
                  ) : (
                    <p
                      id={emojiHelpId}
                      className="mt-1 text-xs text-slate-500 dark:text-slate-400"
                    >
                      One emoji only — combined emojis like 👩🏽‍💻 count as one.
                    </p>
                  )}
                </div>
              </div>
            )}

            {activeTab === "icon" && (
              <div
                role="tabpanel"
                id={`${baseId}-panel-icon`}
                aria-labelledby={`${baseId}-tab-icon`}
                className="space-y-4"
              >
                <div className="grid grid-cols-8 gap-1.5 sm:grid-cols-10">
                  {MASCOT_ICON_NAMES.map((name) => {
                    const Icon = MASCOT_ICON_COMPONENTS[name];
                    const selected = iconDraft.icon === name;
                    return (
                      <button
                        key={name}
                        type="button"
                        aria-label={`Select ${name} icon`}
                        aria-pressed={selected}
                        title={name}
                        onClick={() => updateIcon({ icon: name })}
                        className={`flex aspect-square w-full items-center justify-center rounded-lg border transition-colors cursor-pointer ${
                          selected
                            ? "border-emerald-500 bg-emerald-50 text-emerald-700 ring-2 ring-emerald-500/30 dark:border-emerald-400 dark:bg-emerald-950/60 dark:text-emerald-300"
                            : "border-slate-200 bg-slate-50 text-slate-600 hover:border-slate-300 hover:bg-white hover:text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:border-slate-600 dark:hover:text-slate-100"
                        }`}
                      >
                        <Icon
                          className="h-5 w-5"
                          aria-hidden="true"
                          strokeWidth={2}
                        />
                      </button>
                    );
                  })}
                </div>

                <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-700 dark:bg-slate-800/60">
                  <fieldset>
                    <legend className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      Shape
                    </legend>
                    <div className="flex flex-wrap gap-2">
                      {MASCOT_ICON_SHAPES.map((shape) => {
                        const selected = iconDraft.shape === shape;
                        return (
                          <button
                            key={shape}
                            type="button"
                            aria-pressed={selected}
                            onClick={() => updateIcon({ shape })}
                            className={`inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                              selected
                                ? "border-emerald-500 bg-emerald-50 text-emerald-700 dark:border-emerald-400 dark:bg-emerald-950/60 dark:text-emerald-300"
                                : "border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:border-slate-600 dark:hover:text-slate-100"
                            }`}
                          >
                            <span
                              aria-hidden="true"
                              className="h-3.5 w-3.5 shrink-0 border border-current/40"
                              style={{
                                borderRadius:
                                  shape === "circle"
                                    ? "9999px"
                                    : shape === "rounded"
                                      ? "28%"
                                      : "1px",
                              }}
                            />
                            {SHAPE_LABELS[shape]}
                          </button>
                        );
                      })}
                    </div>
                  </fieldset>

                  <fieldset>
                    <legend className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      Icon colour
                    </legend>
                    <div className="flex flex-wrap items-center gap-2">
                      {MASCOT_ICON_COLORS.map((option) => {
                        const selected = iconDraft.color === option.hex;
                        return (
                          <button
                            key={option.hex}
                            type="button"
                            aria-label={option.name}
                            aria-pressed={selected}
                            title={option.name}
                            onClick={() => updateIcon({ color: option.hex })}
                            className={`h-8 w-8 rounded-full border border-slate-300 transition-transform cursor-pointer dark:border-slate-600 ${
                              selected
                                ? "scale-110 ring-2 ring-slate-900 ring-offset-2 ring-offset-slate-50 dark:ring-white dark:ring-offset-slate-800"
                                : "hover:scale-105"
                            }`}
                            style={{ backgroundColor: option.hex }}
                          />
                        );
                      })}
                    </div>
                  </fieldset>

                  <fieldset>
                    <legend className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      Background colour
                    </legend>
                    <div className="flex flex-wrap items-center gap-2">
                      {MASCOT_ICON_BACKGROUNDS.map((option) => {
                        const selected = iconDraft.bg === option.hex;
                        return (
                          <button
                            key={option.hex}
                            type="button"
                            aria-label={option.name}
                            aria-pressed={selected}
                            title={option.name}
                            onClick={() => updateIcon({ bg: option.hex })}
                            className={`h-8 w-8 rounded-full border border-slate-300 transition-transform cursor-pointer dark:border-slate-600 ${
                              selected
                                ? "scale-110 ring-2 ring-slate-900 ring-offset-2 ring-offset-slate-50 dark:ring-white dark:ring-offset-slate-800"
                                : "hover:scale-105"
                            }`}
                            style={{ backgroundColor: option.hex }}
                          />
                        );
                      })}
                    </div>
                  </fieldset>
                </div>
              </div>
            )}

            {activeTab === "avatar" && (
              <div
                role="tabpanel"
                id={`${baseId}-panel-avatar`}
                aria-labelledby={`${baseId}-tab-avatar`}
              >
                <MascotAvatarBuilder
                  avatar={avatarDraft}
                  onChange={setAvatarDraft}
                />
              </div>
            )}
          </div>

          <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-t border-slate-200 p-4 dark:border-slate-800 sm:p-5">
            <button
              type="button"
              onClick={() => onSave(null)}
              className="rounded-xl px-3 py-2 text-sm font-medium text-rose-600 transition-colors hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/40 cursor-pointer"
            >
              Remove
            </button>
            <div className="ml-auto flex items-center gap-2">
              <button
                type="button"
                onClick={onCancel}
                className="rounded-xl px-3 py-2 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  if (previewMascot) onSave(previewMascot);
                }}
                disabled={!previewMascot}
                className="rounded-xl bg-emerald-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-emerald-500 disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
              >
                Save
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  return createPortal(overlay, document.body);
}
