"use client";

import type { FestivalAccessory } from "@/lib/login/festivals";
import type { WeatherCondition } from "@/lib/login/weather";

export type HeadGear = FestivalAccessory | "beanie" | "rain-hat" | null;

const HEART_PATH =
  "M12 21s-7.2-4.4-9.9-8.2C.3 9.9 1.6 5.7 5.3 4.7 7.6 4.1 9.9 5 12 7.1c2.1-2.1 4.4-3 6.7-2.4 3.7 1 5 5.2 3.2 8.1C19.2 16.6 12 21 12 21Z";

/** Festival headwear wins; otherwise snow brings a beanie and rain a bucket hat. */
export function resolveHeadGear(
  accessory: FestivalAccessory | null,
  weather: WeatherCondition
): HeadGear {
  if (accessory) return accessory;
  if (weather === "rain" || weather === "storm") return "rain-hat";
  if (weather === "snow") return "beanie";
  return null;
}

/** Festival/weather headwear, drawn last on top of any character's signature headgear. */
export function HeadAccessory({ gear }: { gear: HeadGear }) {
  if (!gear) return null;

  switch (gear) {
    case "santa-hat":
      return (
        <g>
          <path d="M50 27 Q 58 -8 96 0 Q 108 12 108 27 Z" fill="#dc2626" />
          <path
            d="M84 6 Q 97 12 100 24"
            fill="none"
            stroke="rgba(255,255,255,0.35)"
            strokeWidth="3"
            strokeLinecap="round"
          />
          <rect x="42" y="23" width="74" height="12" rx="6" fill="#ffffff" />
          <circle cx="99" cy="1" r="7.5" fill="#ffffff" />
        </g>
      );
    case "party-hat":
      return (
        <g>
          <polygon points="57,28 78,-10 101,28" fill="#fbbf24" />
          <path d="M64 16 Q 78 20 93 16" fill="none" stroke="#6366f1" strokeWidth="4" />
          <path d="M59 24 Q 78 28 98 24" fill="none" stroke="#ec4899" strokeWidth="4" />
          <rect x="55" y="26" width="48" height="7" rx="3.5" fill="#6366f1" />
          <circle cx="78" cy="-11" r="6" fill="#ffffff" />
        </g>
      );
    case "bunny-ears":
      return (
        <g>
          <g transform="rotate(-10 58 28)">
            <ellipse cx="58" cy="4" rx="8" ry="22" fill="#ffffff" />
            <ellipse cx="58" cy="5" rx="4" ry="14" fill="#fbcfe8" />
          </g>
          <g transform="rotate(10 98 28)">
            <ellipse cx="98" cy="4" rx="8" ry="22" fill="#ffffff" />
            <ellipse cx="98" cy="5" rx="4" ry="14" fill="#fbcfe8" />
          </g>
        </g>
      );
    case "crown":
      return (
        <g>
          <polygon
            points="52,28 50,4 63,14 78,-3 93,14 106,4 104,28"
            fill="#fbbf24"
            stroke="#d97706"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <rect x="52" y="22" width="52" height="8" rx="3" fill="#f59e0b" />
          <circle cx="63" cy="18" r="2.6" fill="#ef4444" />
          <circle cx="78" cy="13" r="3" fill="#38bdf8" />
          <circle cx="93" cy="18" r="2.6" fill="#22c55e" />
        </g>
      );
    case "flower-crown": {
      const flowers: [number, number, string][] = [
        [46, 30, "#f472b6"],
        [58, 23, "#fbbf24"],
        [70, 19, "#38bdf8"],
        [82, 19, "#a78bfa"],
        [94, 23, "#fb7185"],
        [106, 30, "#34d399"],
      ];
      return (
        <g>
          {flowers.map(([cx, cy, color], index) => (
            <g key={index} transform={`translate(${cx} ${cy})`}>
              {[0, 72, 144, 216, 288].map((angle) => {
                const rad = (angle * Math.PI) / 180;
                return (
                  <circle
                    key={angle}
                    cx={Math.cos(rad) * 5}
                    cy={Math.sin(rad) * 5}
                    r="3.6"
                    fill={color}
                  />
                );
              })}
              <circle cx="0" cy="0" r="3" fill="#fef3c7" />
            </g>
          ))}
        </g>
      );
    }
    case "heart-clip":
      return (
        <g transform="translate(94 2) rotate(14)">
          <path d={HEART_PATH} fill="#f43f5e" transform="scale(1.15)" />
          <ellipse cx="5" cy="6" rx="2.4" ry="1.6" fill="rgba(255,255,255,0.6)" />
        </g>
      );
    case "kite":
      return (
        <g>
          <path
            d="M140 110 Q 135 58 119 8"
            fill="none"
            stroke="rgba(255,255,255,0.85)"
            strokeWidth="1.4"
            strokeLinecap="round"
          />
          <g transform="translate(119 7) rotate(16)">
            <polygon points="0,-13 10,0 0,17 -10,0" fill="#f97316" />
            <polygon points="0,-13 10,0 0,17" fill="rgba(255,255,255,0.22)" />
            <path d="M0 -13 V 17 M-10 0 H 10" stroke="rgba(255,255,255,0.75)" strokeWidth="1.2" />
            <path
              d="M0 17 Q -7 25 0 31 Q 6 37 1 44"
              fill="none"
              stroke="rgba(255,255,255,0.8)"
              strokeWidth="1.2"
              strokeLinecap="round"
            />
            <circle cx="-1" cy="26" r="2.6" fill="#fde68a" />
            <circle cx="2" cy="38" r="2.2" fill="#fb7185" />
          </g>
        </g>
      );
    case "pumpkin":
      return (
        <g>
          <path
            d="M102 8 C 101 3, 103 0, 107 0"
            fill="none"
            stroke="#22c55e"
            strokeWidth="2.6"
            strokeLinecap="round"
          />
          <ellipse cx="94" cy="18" rx="9" ry="11" fill="#ea580c" />
          <ellipse cx="110" cy="18" rx="9" ry="11" fill="#ea580c" />
          <ellipse cx="102" cy="18" rx="10" ry="12" fill="#f97316" />
          <ellipse cx="102" cy="18" rx="5" ry="12" fill="#fb923c" opacity="0.5" />
          <polygon points="94,14 99,16 94,18" fill="#fde68a" />
          <polygon points="110,14 105,16 110,18" fill="#fde68a" />
          <path d="M95 22 Q 102 28 109 22 Q 105 24 102 22 Q 99 24 95 22 Z" fill="#fde68a" />
        </g>
      );
    case "diya":
      return (
        <g>
          <circle cx="78" cy="16" r="14" fill="rgba(251,191,36,0.35)" />
          <path d="M78 4 C 83 10, 83 16, 78 21 C 73 16, 73 10, 78 4 Z" fill="#fbbf24" />
          <path d="M78 9 C 80.5 12, 80.5 15, 78 18 C 75.5 15, 75.5 12, 78 9 Z" fill="#fef3c7" />
          <path d="M62 22 Q 78 29 94 22 L 90 31 Q 78 35 66 31 Z" fill="#c2410c" />
          <path d="M65 23 Q 78 28 91 23" fill="none" stroke="#fed7aa" strokeWidth="1.6" />
        </g>
      );
    case "beanie":
      return (
        <g>
          <path d="M42 32 Q 42 0 78 0 Q 114 0 114 32 Z" fill="#0d9488" />
          <path d="M58 8 Q 56 18 56 28 M78 4 V 28 M98 8 Q 100 18 100 28" stroke="#5eead4" strokeWidth="2.4" strokeLinecap="round" opacity="0.65" />
          <rect x="40" y="25" width="76" height="12" rx="6" fill="#14b8a6" />
          <path d="M50 25 V 37 M62 25 V 37 M74 25 V 37 M86 25 V 37 M98 25 V 37 M110 25 V 37" stroke="#0f766e" strokeWidth="2" opacity="0.55" />
          <circle cx="78" cy="-4" r="9" fill="#fef3c7" />
        </g>
      );
    case "rain-hat":
      return (
        <g>
          <path d="M46 30 Q 46 -2 78 -2 Q 110 -2 110 30 Z" fill="#fde047" />
          <path d="M56 12 Q 66 4 78 3" fill="none" stroke="rgba(255,255,255,0.65)" strokeWidth="3" strokeLinecap="round" />
          <ellipse cx="78" cy="30" rx="42" ry="9" fill="#facc15" />
          <path d="M46 30 Q 78 38 110 30" fill="none" stroke="#eab308" strokeWidth="2" opacity="0.6" />
        </g>
      );
  }
}
