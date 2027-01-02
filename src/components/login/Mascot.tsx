"use client";

import type { FestivalAccessory } from "@/lib/login/festivals";
import { CHARACTERS, type CharacterId } from "@/lib/login/characters";
import type { Season, WeatherCondition } from "@/lib/login/weather";
import { CharacterPicker } from "./CharacterPicker";
import { CubeCharacter } from "./CubeCharacter";
import { resolveHeadGear } from "./headAccessories";

interface MascotProps {
  character: CharacterId;
  onCharacterChange: (id: CharacterId) => void;
  signingIn: boolean;
  celebrating: boolean;
  accessory: FestivalAccessory | null;
  weather: WeatherCondition;
  season: Season;
  message: string;
}

export function Mascot({
  character,
  onCharacterChange,
  signingIn,
  celebrating,
  accessory,
  weather,
  season,
  message,
}: MascotProps) {
  const meta = CHARACTERS[character];
  const headGear = resolveHeadGear(accessory, weather);
  const showSunglasses =
    !signingIn && !accessory && headGear === null && weather === "clear" && season === "summer";

  return (
    <div className={`lg-mascot-wrap${celebrating ? " is-celebrating" : ""}`}>
      {message ? (
        <div className="lg-bubble" role="status" aria-live="polite" aria-atomic="true">
          <span className="lg-bubble-body" key={message}>
            <span className="lg-bubble-label">{meta.name}</span>
            {message}
          </span>
        </div>
      ) : null}

      <div className="lg-mascot-shadow" aria-hidden="true" />

      <CubeCharacter
        key={character}
        character={character}
        signingIn={signingIn}
        celebrating={celebrating}
        headGear={headGear}
        sunglasses={showSunglasses}
      />

      <CharacterPicker value={character} onChange={onCharacterChange} />
    </div>
  );
}
