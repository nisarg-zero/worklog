"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import { Check, ChevronDown, X } from "lucide-react";
import {
  CHARACTERS,
  CHARACTER_LIST,
  type CharacterId,
} from "@/lib/login/characters";
import { CubeCharacter } from "./CubeCharacter";

interface CharacterPickerProps {
  value: CharacterId;
  onChange: (id: CharacterId) => void;
}

const COLUMNS = 5;

/**
 * Small character picker anchored above the mascot. The trigger is a normal
 * button; the popover behaves like a dialog with a roving-focus grid
 * (arrows/Home/End move, Enter/Space pick, Escape closes and restores focus).
 */
export function CharacterPicker({ value, onChange }: CharacterPickerProps) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const optionRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const cardId = useId();
  const current = CHARACTERS[value];
  const currentIndex = Math.max(
    0,
    CHARACTER_LIST.findIndex((character) => character.id === value)
  );

  const closeAndFocusTrigger = useCallback(() => {
    setOpen(false);
    triggerRef.current?.focus();
  }, []);

  /* Move focus onto the selected character when the popover opens. */
  useEffect(() => {
    if (!open) return;
    const target = optionRefs.current[currentIndex] ?? optionRefs.current[0];
    target?.focus();
    // Only run on open/close; arrow navigation manages focus itself.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  /* Close when clicking anywhere outside the picker. */
  useEffect(() => {
    if (!open) return;
    const handlePointerDown = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) {
        setOpen(false);
        triggerRef.current?.focus();
      }
    };
    document.addEventListener("pointerdown", handlePointerDown);
    return () => document.removeEventListener("pointerdown", handlePointerDown);
  }, [open]);

  const selectCharacter = (id: CharacterId) => {
    onChange(id);
    setOpen(false);
    triggerRef.current?.focus();
  };

  const handleRootKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "Escape" && open) {
      event.preventDefault();
      event.stopPropagation();
      closeAndFocusTrigger();
    }
  };

  const handleGridKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    const total = CHARACTER_LIST.length;
    const activeIndex = optionRefs.current.findIndex(
      (option) => option === document.activeElement
    );
    const base = activeIndex >= 0 ? activeIndex : currentIndex;
    let next = base;

    switch (event.key) {
      case "ArrowRight":
        next = (base + 1) % total;
        break;
      case "ArrowLeft":
        next = (base - 1 + total) % total;
        break;
      case "ArrowDown":
        next = (base + COLUMNS) % total;
        break;
      case "ArrowUp":
        next = (base - COLUMNS + total) % total;
        break;
      case "Home":
        next = 0;
        break;
      case "End":
        next = total - 1;
        break;
      default:
        return;
    }

    event.preventDefault();
    optionRefs.current[next]?.focus();
  };

  return (
    <div className="lg-picker" ref={rootRef} onKeyDown={handleRootKeyDown}>
      <button
        ref={triggerRef}
        type="button"
        className="lg-picker-trigger"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={cardId}
        aria-label={`Change character (current: ${current.name})`}
        title={`Change character — currently ${current.name}`}
        onClick={() => setOpen((previous) => !previous)}
      >
        <span className="lg-picker-trigger-face" aria-hidden="true">
          <CubeCharacter character={value} mini />
        </span>
        <span className="lg-picker-trigger-name" aria-hidden="true">
          {current.name}
        </span>
        <ChevronDown className="lg-picker-chevron h-3.5 w-3.5" aria-hidden="true" />
      </button>

      {open ? (
        <div
          id={cardId}
          className="lg-panel lg-picker-card"
          role="dialog"
          aria-label="Choose a cube character"
        >
          <div className="lg-picker-head">
            <p className="lg-picker-title">Pick your cube buddy</p>
            <button
              type="button"
              className="lg-panel-close"
              onClick={closeAndFocusTrigger}
              aria-label="Close character picker"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>

          <div
            className="lg-picker-grid"
            role="group"
            aria-label="Cube characters"
            onKeyDown={handleGridKeyDown}
          >
            {CHARACTER_LIST.map((character, index) => {
              const selected = character.id === value;
              return (
                <button
                  key={character.id}
                  ref={(node) => {
                    optionRefs.current[index] = node;
                  }}
                  type="button"
                  className="lg-picker-option"
                  aria-pressed={selected}
                  title={character.blurb}
                  onClick={() => selectCharacter(character.id)}
                >
                  <span className="lg-picker-avatar" aria-hidden="true">
                    <CubeCharacter character={character.id} mini />
                  </span>
                  <span className="lg-picker-name">{character.name}</span>
                  {selected ? (
                    <span className="lg-picker-check" aria-hidden="true">
                      <Check className="h-2.5 w-2.5" strokeWidth={3} />
                    </span>
                  ) : null}
                  <span className="lg-sr-only"> — {character.blurb}</span>
                </button>
              );
            })}
          </div>

          <p className="lg-picker-hint">
            Arrows move, Enter picks, Esc closes. Your pick is saved on this
            device.
          </p>
        </div>
      ) : null}
    </div>
  );
}
