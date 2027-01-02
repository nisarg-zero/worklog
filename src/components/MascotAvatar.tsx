import type { ReactNode } from "react";
import {
  getOptionHex,
  MASCOT_BACKGROUNDS,
  MASCOT_CLOTHING_COLORS,
  MASCOT_HAIR_COLORS,
  MASCOT_SKIN_TONES,
  type AvatarClothing,
  type AvatarEyes,
  type AvatarEyebrows,
  type AvatarFaceShape,
  type AvatarFacialHair,
  type AvatarGlasses,
  type AvatarHairstyle,
  type AvatarMouth,
  type MascotAvatar as MascotAvatarConfig,
} from "@/lib/mascot";

const INK = "#1f2937";
const FRAME = "#111827";
const LIP = "#7f1d1d";

function renderHairBack(style: AvatarHairstyle, hair: string): ReactNode {
  switch (style) {
    case "long":
      return (
        <path
          d="M25 58 C23 30 40 18 60 18 C80 18 97 30 95 58 L99 106 C90 113 80 110 77 100 L43 100 C40 110 30 113 21 106 Z"
          fill={hair}
        />
      );
    case "bob":
      return (
        <path
          d="M25 60 C23 30 40 18 60 18 C80 18 97 30 95 60 L97 86 C88 92 77 89 75 80 L45 80 C43 89 32 92 23 86 Z"
          fill={hair}
        />
      );
    case "curly":
      return (
        <g fill={hair}>
          <circle cx="29" cy="47" r="12" />
          <circle cx="91" cy="47" r="12" />
        </g>
      );
    case "wavy":
      return (
        <g fill={hair}>
          <circle cx="29" cy="50" r="9" />
          <circle cx="91" cy="50" r="9" />
        </g>
      );
    case "afro":
      return (
        <g fill={hair}>
          <circle cx="34" cy="38" r="17" />
          <circle cx="48" cy="24" r="17" />
          <circle cx="66" cy="22" r="18" />
          <circle cx="82" cy="32" r="17" />
          <circle cx="90" cy="50" r="14" />
          <circle cx="30" cy="54" r="13" />
          <circle cx="60" cy="34" r="18" />
        </g>
      );
    case "bun":
      return (
        <g fill={hair}>
          <circle cx="60" cy="15" r="11" />
        </g>
      );
    case "headwrap":
      return (
        <g fill={hair}>
          <path d="M25 54 C23 28 40 15 60 15 C80 15 97 28 95 54 L94 70 L26 70 Z" />
          <circle cx="91" cy="29" r="9" />
          <path d="M94 34 C101 40 102 48 99 55 C96 48 95 42 91 38 Z" />
        </g>
      );
    case "hijab":
      return (
        <g fill={hair}>
          <path d="M23 58 C19 28 38 14 60 14 C82 14 101 28 97 58 L103 104 C93 114 76 110 60 110 C44 110 27 114 17 104 Z" />
          <path
            d="M26 101 C40 108 80 108 94 101"
            stroke="#000"
            strokeOpacity="0.12"
            strokeWidth="2"
            fill="none"
          />
        </g>
      );
    default:
      return null;
  }
}

function renderClothing(
  style: AvatarClothing,
  cloth: string,
  skin: string
): ReactNode {
  const base = (
    <path
      d="M14 122 C17 104 36 97 60 97 C84 97 103 104 106 122 Z"
      fill={cloth}
    />
  );

  switch (style) {
    case "sweater":
      return (
        <g>
          {base}
          <rect
            x="48"
            y="91"
            width="24"
            height="10"
            rx="4"
            fill={cloth}
            stroke="#000"
            strokeOpacity="0.15"
          />
          <path
            d="M28 110 Q60 106 92 110 M26 116 Q60 112 94 116"
            stroke="#fff"
            strokeOpacity="0.22"
            strokeWidth="2"
            fill="none"
          />
        </g>
      );
    case "hoodie":
      return (
        <g>
          <path
            d="M37 101 C34 83 47 78 60 78 C73 78 86 83 83 101 Z"
            fill={cloth}
          />
          <path
            d="M37 101 C34 83 47 78 60 78 C73 78 86 83 83 101"
            stroke="#000"
            strokeOpacity="0.18"
            strokeWidth="2"
            fill="none"
          />
          {base}
          <path
            d="M54 99 L53 110 M66 99 L67 110"
            stroke="#fff"
            strokeOpacity="0.7"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <path
            d="M45 115 Q60 111 75 115"
            stroke="#000"
            strokeOpacity="0.14"
            strokeWidth="2"
            fill="none"
          />
        </g>
      );
    case "shirt":
      return (
        <g>
          {base}
          <path d="M50 97 L60 108 L70 97 Z" fill="#f8fafc" />
          <path
            d="M48 96 L60 108 L54 114 L43 100 Z"
            fill="#ffffff"
            stroke="#000"
            strokeOpacity="0.08"
          />
          <path
            d="M72 96 L60 108 L66 114 L77 100 Z"
            fill="#f1f5f9"
            stroke="#000"
            strokeOpacity="0.08"
          />
          <path
            d="M60 108 L60 120"
            stroke="#000"
            strokeOpacity="0.15"
            strokeWidth="1.5"
          />
          <circle cx="60" cy="112" r="1.4" fill="#94a3b8" />
          <circle cx="60" cy="117" r="1.4" fill="#94a3b8" />
        </g>
      );
    case "blazer":
      return (
        <g>
          {base}
          <path d="M52 97 L60 114 L68 97 Z" fill="#f8fafc" />
          <path
            d="M46 97 L60 117 L47 122 L32 103 Z"
            fill="#000"
            fillOpacity="0.16"
          />
          <path
            d="M74 97 L60 117 L73 122 L88 103 Z"
            fill="#000"
            fillOpacity="0.16"
          />
          <circle cx="60" cy="117" r="1.6" fill="#e2e8f0" />
        </g>
      );
    case "tank":
      return (
        <g>
          <path
            d="M20 122 C23 107 40 100 60 100 C80 100 97 107 100 122 Z"
            fill={skin}
          />
          <path
            d="M41 122 C41 112 45 105 47 104 L52 114 Q60 118 68 114 L73 104 C75 105 79 112 79 122 Z"
            fill={cloth}
          />
          <path d="M46 106 L42 100 L47 98 L51 105 Z" fill={cloth} />
          <path d="M74 106 L78 100 L73 98 L69 105 Z" fill={cloth} />
        </g>
      );
    case "dress":
      return (
        <g>
          {base}
          <circle cx="28" cy="109" r="12" fill={cloth} />
          <circle cx="92" cy="109" r="12" fill={cloth} />
          <path
            d="M44 98 Q60 112 76 98"
            stroke="#fff"
            strokeOpacity="0.35"
            strokeWidth="2"
            fill="none"
          />
          <path
            d="M34 118 Q60 113 86 118"
            stroke="#000"
            strokeOpacity="0.14"
            strokeWidth="2"
            fill="none"
          />
        </g>
      );
    case "overalls":
      return (
        <g>
          <path
            d="M14 122 C17 104 36 97 60 97 C84 97 103 104 106 122 Z"
            fill="#f1f5f9"
          />
          <rect x="46" y="103" width="28" height="19" rx="4" fill={cloth} />
          <path
            d="M48 104 L43 97 M72 104 L77 97"
            stroke={cloth}
            strokeWidth="6"
            strokeLinecap="round"
          />
          <path
            d="M52 111 H68"
            stroke="#000"
            strokeOpacity="0.15"
            strokeWidth="1.8"
          />
          <circle cx="50" cy="106" r="1.8" fill="#fef3c7" />
          <circle cx="70" cy="106" r="1.8" fill="#fef3c7" />
        </g>
      );
    default:
      return (
        <g>
          {base}
          <path
            d="M46 98 Q60 108 74 98"
            stroke="#000"
            strokeOpacity="0.18"
            strokeWidth="2"
            fill="none"
          />
        </g>
      );
  }
}

function renderFace(shape: AvatarFaceShape, skin: string): ReactNode {
  switch (shape) {
    case "round":
      return <ellipse cx="60" cy="58" rx="30" ry="29" fill={skin} />;
    case "square":
      return <rect x="32" y="27" width="56" height="62" rx="16" fill={skin} />;
    case "long":
      return <ellipse cx="60" cy="58" rx="23" ry="34" fill={skin} />;
    default:
      return <ellipse cx="60" cy="57" rx="27" ry="31" fill={skin} />;
  }
}

function renderHairFront(
  style: AvatarHairstyle,
  hair: string,
  cloth: string
): ReactNode {
  switch (style) {
    case "short":
      return (
        <g fill={hair}>
          <path d="M30 55 C28 32 42 20 60 20 C78 20 92 32 90 55 C86 44 76 38 60 38 C46 38 36 43 30 55 Z" />
          <rect x="29" y="45" width="4" height="12" rx="2" />
          <rect x="87" y="45" width="4" height="12" rx="2" />
        </g>
      );
    case "buzz":
      return (
        <g fill={hair}>
          <path d="M31 52 C30 33 43 22 60 22 C77 22 90 33 89 52 C84 42 74 36 60 36 C46 36 36 42 31 52 Z" />
          <rect x="30" y="44" width="3" height="9" rx="1.5" />
          <rect x="87" y="44" width="3" height="9" rx="1.5" />
        </g>
      );
    case "curly":
      return (
        <g fill={hair}>
          <circle cx="36" cy="40" r="11" />
          <circle cx="48" cy="30" r="11" />
          <circle cx="63" cy="27" r="12" />
          <circle cx="78" cy="33" r="11" />
          <circle cx="87" cy="45" r="9" />
          <circle cx="32" cy="50" r="8" />
        </g>
      );
    case "wavy":
      return (
        <g fill={hair}>
          <path d="M28 58 C26 32 42 19 62 20 C80 20 94 32 92 58 C88 46 82 52 78 40 C72 50 62 52 56 40 C48 52 38 48 34 58 Z" />
          <path d="M28 56 C24 68 28 78 32 84 C36 76 34 66 34 56 Z" />
          <path d="M92 56 C96 68 92 78 88 84 C84 76 86 66 86 56 Z" />
        </g>
      );
    case "long":
      return (
        <g fill={hair}>
          <path d="M29 56 C27 32 42 19 60 20 C78 20 93 32 91 56 C87 44 78 38 62 38 C50 38 38 43 29 56 Z" />
          <path d="M27 54 C23 72 27 92 33 102 C40 94 36 74 36 56 Z" />
          <path d="M93 54 C97 72 93 92 87 102 C80 94 84 74 84 56 Z" />
        </g>
      );
    case "bob":
      return (
        <g fill={hair}>
          <path d="M28 55 C26 32 42 19 60 20 C78 20 94 32 92 55 C86 44 76 38 62 38 C50 38 36 43 28 55 Z" />
          <path d="M26 54 C22 68 24 82 30 90 C38 86 36 70 36 56 Z" />
          <path d="M94 54 C98 68 96 82 90 90 C82 86 84 70 84 56 Z" />
        </g>
      );
    case "bun":
      return (
        <g fill={hair}>
          <path d="M30 54 C28 32 42 20 60 20 C78 20 92 32 90 54 C85 43 75 38 60 38 C46 38 36 43 30 54 Z" />
          <path
            d="M52 27 C56 30 64 30 68 27"
            stroke="#000"
            strokeOpacity="0.15"
            strokeWidth="2"
            fill="none"
          />
        </g>
      );
    case "afro":
      return (
        <g fill={hair}>
          <circle cx="34" cy="42" r="10" />
          <circle cx="46" cy="32" r="11" />
          <circle cx="60" cy="28" r="12" />
          <circle cx="74" cy="32" r="11" />
          <circle cx="86" cy="42" r="10" />
          <circle cx="29" cy="56" r="6" />
          <circle cx="91" cy="56" r="6" />
        </g>
      );
    case "headwrap":
      return (
        <g>
          <path
            d="M27 50 C24 28 40 14 60 14 C80 14 96 28 93 50 C84 40 70 36 60 36 C48 36 36 41 27 50 Z"
            fill={hair}
          />
          <path
            d="M32 37 Q60 22 88 35 M29 46 Q60 34 91 44"
            stroke="#fff"
            strokeOpacity="0.25"
            strokeWidth="2"
            fill="none"
          />
        </g>
      );
    case "hijab":
      return (
        <g>
          <path
            d="M27 62 C23 32 40 17 60 17 C80 17 97 32 93 62 C90 48 84 38 76 34 C68 42 50 44 38 40 C33 46 30 54 27 62 Z"
            fill={hair}
          />
          <path
            d="M38 40 C48 44 66 43 76 34"
            stroke="#fff"
            strokeOpacity="0.2"
            strokeWidth="1.8"
            fill="none"
          />
        </g>
      );
    case "cap":
      return (
        <g>
          <path
            d="M29 44 C28 26 42 16 60 16 C78 16 92 26 91 44 Z"
            fill={cloth}
          />
          <path
            d="M26 42 Q60 33 94 42 L94 45 Q60 37 26 45 Z"
            fill="#000"
            fillOpacity="0.18"
          />
          <circle cx="60" cy="16" r="3.5" fill={cloth} />
          <circle cx="60" cy="16" r="3.5" fill="#000" fillOpacity="0.15" />
        </g>
      );
    default:
      return null;
  }
}

function renderEyebrows(style: AvatarEyebrows): ReactNode {
  const common = {
    stroke: INK,
    strokeWidth: 2.2,
    strokeLinecap: "round" as const,
    fill: "none",
  };
  switch (style) {
    case "raised":
      return (
        <g {...common}>
          <path d="M42 46 Q48 42 54 46" />
          <path d="M66 46 Q72 42 78 46" />
        </g>
      );
    case "flat":
      return (
        <g {...common}>
          <path d="M42 48 L54 48" />
          <path d="M66 48 L78 48" />
        </g>
      );
    case "arched":
      return (
        <g {...common}>
          <path d="M42 49 Q47 43 54 47" />
          <path d="M66 47 Q73 43 78 49" />
        </g>
      );
    default:
      return (
        <g {...common}>
          <path d="M42 48 Q48 45 54 48" />
          <path d="M66 48 Q72 45 78 48" />
        </g>
      );
  }
}

function renderEyes(style: AvatarEyes): ReactNode {
  const roundEye = (cx: number) => (
    <>
      <circle cx={cx} cy="58" r="4.5" fill="#ffffff" />
      <circle cx={cx} cy="58" r="2.4" fill={INK} />
      <circle cx={cx + 1.5} cy="56.5" r="0.8" fill="#ffffff" />
    </>
  );
  switch (style) {
    case "almond":
      return (
        <g>
          <ellipse cx="48" cy="58" rx="5" ry="3.2" fill="#ffffff" />
          <ellipse cx="72" cy="58" rx="5" ry="3.2" fill="#ffffff" />
          <circle cx="48" cy="58" r="2.2" fill={INK} />
          <circle cx="72" cy="58" r="2.2" fill={INK} />
        </g>
      );
    case "happy":
      return (
        <g
          stroke={INK}
          strokeWidth="2.4"
          strokeLinecap="round"
          fill="none"
        >
          <path d="M43 59 Q48 53 53 59" />
          <path d="M67 59 Q72 53 77 59" />
        </g>
      );
    case "sleepy":
      return (
        <g
          stroke={INK}
          strokeWidth="2.4"
          strokeLinecap="round"
          fill="none"
        >
          <path d="M43 57 Q48 62 53 57" />
          <path d="M67 57 Q72 62 77 57" />
        </g>
      );
    case "wink":
      return (
        <g>
          <circle cx="48" cy="58" r="4.5" fill="#ffffff" />
          <circle cx="48" cy="58" r="2.4" fill={INK} />
          <circle cx="49.5" cy="56.5" r="0.8" fill="#ffffff" />
          <path
            d="M67 59 Q72 53 77 59"
            stroke={INK}
            strokeWidth="2.4"
            strokeLinecap="round"
            fill="none"
          />
        </g>
      );
    case "wide":
      return (
        <g>
          <circle cx="48" cy="58" r="5.5" fill="#ffffff" />
          <circle cx="72" cy="58" r="5.5" fill="#ffffff" />
          <circle cx="48" cy="58" r="2.8" fill={INK} />
          <circle cx="72" cy="58" r="2.8" fill={INK} />
          <circle cx="49.8" cy="56.3" r="1" fill="#ffffff" />
          <circle cx="73.8" cy="56.3" r="1" fill="#ffffff" />
        </g>
      );
    default:
      return (
        <g>
          {roundEye(48)}
          {roundEye(72)}
        </g>
      );
  }
}

function renderFacialHair(style: AvatarFacialHair, hair: string): ReactNode {
  switch (style) {
    case "stubble":
      return (
        <path
          d="M36 62 C38 82 48 92 60 92 C72 92 82 82 84 62 C80 78 72 86 60 86 C48 86 40 78 36 62 Z"
          fill={hair}
          fillOpacity="0.26"
        />
      );
    case "mustache":
      return (
        <path
          d="M50 72 Q55 67 60 70 Q65 67 70 72 Q64 71 60 73 Q56 71 50 72 Z"
          fill={hair}
        />
      );
    case "beard":
      return (
        <g fill={hair}>
          <path d="M35 62 C36 84 46 95 60 95 C74 95 84 84 85 62 C82 76 75 82 68 82 C66 86 64 88 60 88 C56 88 54 86 52 82 C45 82 38 76 35 62 Z" />
          <path d="M50 72 Q55 67 60 70 Q65 67 70 72 Q64 71 60 73 Q56 71 50 72 Z" />
        </g>
      );
    default:
      return null;
  }
}

function renderMouth(style: AvatarMouth): ReactNode {
  switch (style) {
    case "grin":
      return (
        <g>
          <path d="M49 73 Q60 86 71 73 Z" fill={LIP} />
          <path d="M52 74 Q60 79 68 74 Z" fill="#ffffff" />
        </g>
      );
    case "neutral":
      return (
        <path
          d="M52 76 L68 76"
          stroke={LIP}
          strokeWidth="2.2"
          strokeLinecap="round"
        />
      );
    case "smirk":
      return (
        <path
          d="M52 76 Q60 79 70 72"
          stroke={LIP}
          strokeWidth="2.4"
          strokeLinecap="round"
          fill="none"
        />
      );
    case "open":
      return (
        <g>
          <ellipse cx="60" cy="77" rx="5" ry="6" fill={LIP} />
          <ellipse cx="60" cy="79.5" rx="2.6" ry="2" fill="#f87171" />
        </g>
      );
    case "frown":
      return (
        <path
          d="M52 79 Q60 72 68 79"
          stroke={LIP}
          strokeWidth="2.4"
          strokeLinecap="round"
          fill="none"
        />
      );
    default:
      return (
        <path
          d="M51 74 Q60 82 69 74"
          stroke={LIP}
          strokeWidth="2.4"
          strokeLinecap="round"
          fill="none"
        />
      );
  }
}

function renderGlasses(style: AvatarGlasses): ReactNode {
  if (style === "none") return null;

  switch (style) {
    case "square":
      return (
        <g
          stroke={FRAME}
          strokeWidth="2.2"
          fill="#ffffff"
          fillOpacity="0.14"
        >
          <rect x="39" y="50" width="18" height="16" rx="4" />
          <rect x="63" y="50" width="18" height="16" rx="4" />
          <path d="M57 57 Q60 54 63 57" fill="none" />
          <path d="M39 56 L30 54 M81 56 L90 54" fill="none" />
        </g>
      );
    case "cateye":
      return (
        <g
          stroke={FRAME}
          strokeWidth="2.2"
          fill="#ffffff"
          fillOpacity="0.15"
        >
          <path d="M39 57 Q48 50 57 56 Q54 64 47 64 Q40 63 39 57 Z" />
          <path d="M81 57 Q72 50 63 56 Q66 64 73 64 Q80 63 81 57 Z" />
          <path d="M57 56 Q60 53 63 56" fill="none" />
          <path d="M39 55 L30 52 M81 55 L90 52" fill="none" />
        </g>
      );
    case "sunglasses":
      return (
        <g>
          <rect x="37" y="50" width="21" height="14" rx="6" fill={FRAME} />
          <rect x="62" y="50" width="21" height="14" rx="6" fill={FRAME} />
          <path
            d="M58 54 Q60 51 62 54"
            stroke={FRAME}
            strokeWidth="2.5"
            fill="none"
          />
          <path
            d="M37 54 L30 52 M83 54 L90 52"
            stroke={FRAME}
            strokeWidth="2.2"
            strokeLinecap="round"
          />
        </g>
      );
    case "reading":
      return (
        <g
          stroke="#78350f"
          strokeWidth="2.2"
          fill="#ffffff"
          fillOpacity="0.12"
        >
          <rect x="40" y="54" width="16" height="11" rx="5" />
          <rect x="64" y="54" width="16" height="11" rx="5" />
          <path d="M56 58 Q60 55 64 58" fill="none" />
          <path d="M40 57 L31 55 M80 57 L89 55" fill="none" />
        </g>
      );
    default:
      return (
        <g
          stroke={FRAME}
          strokeWidth="2.2"
          fill="#ffffff"
          fillOpacity="0.15"
        >
          <circle cx="48" cy="58" r="10" />
          <circle cx="72" cy="58" r="10" />
          <path d="M58 58 Q60 55 62 58" fill="none" />
          <path d="M38 57 L30 55 M82 57 L90 55" fill="none" />
        </g>
      );
  }
}

export interface MascotAvatarProps {
  avatar: MascotAvatarConfig;
  className?: string;
}

export function MascotAvatar({ avatar, className = "" }: MascotAvatarProps) {
  const skin = getOptionHex(MASCOT_SKIN_TONES, avatar.skinTone) ?? "#eab690";
  const hair = getOptionHex(MASCOT_HAIR_COLORS, avatar.hairColor) ?? "#3b2a20";
  const cloth =
    getOptionHex(MASCOT_CLOTHING_COLORS, avatar.clothingColor) ?? "#2563eb";
  const background =
    getOptionHex(MASCOT_BACKGROUNDS, avatar.background) ?? "#dbeafe";
  const earOffset =
    avatar.faceShape === "long" ? 25 : avatar.faceShape === "square" ? 29 : 28;
  const showEars = avatar.hairstyle !== "hijab";

  return (
    <svg
      viewBox="0 0 120 120"
      aria-hidden="true"
      className={`block h-full w-full ${className}`}
    >
      <rect width="120" height="120" fill={background} />
      <circle cx="60" cy="62" r="44" fill="#ffffff" opacity="0.28" />

      {renderHairBack(avatar.hairstyle, hair)}
      {renderClothing(avatar.clothing, cloth, skin)}

      {/* Neck */}
      <rect x="52" y="79" width="16" height="21" rx="7" fill={skin} />

      {showEars && (
        <g fill={skin}>
          <circle cx={60 - earOffset} cy="60" r="6.5" />
          <circle cx={60 + earOffset} cy="60" r="6.5" />
        </g>
      )}

      {renderFace(avatar.faceShape, skin)}
      {renderHairFront(avatar.hairstyle, hair, cloth)}
      {renderEyebrows(avatar.eyebrows)}
      {renderEyes(avatar.eyes)}

      {/* Nose */}
      <path
        d="M60 62 Q57 69 61 69"
        stroke="#000"
        strokeOpacity="0.18"
        strokeWidth="1.8"
        strokeLinecap="round"
        fill="none"
      />

      {renderFacialHair(avatar.facialHair, hair)}
      {renderMouth(avatar.mouth)}
      {renderGlasses(avatar.glasses)}
    </svg>
  );
}
