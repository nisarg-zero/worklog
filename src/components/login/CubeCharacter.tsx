"use client";

import { useId, type ReactNode } from "react";
import type { CharacterId } from "@/lib/login/characters";
import { HeadAccessory, type HeadGear } from "./headAccessories";
import { sceneVars } from "./sceneVars";

interface CharacterLook {
  front: [string, string];
  top: [string, string];
  side: [string, string];
  frontStroke: string;
  topStroke: string;
  sideStroke: string;
  arm: string;
  armStroke: string;
  mitt: [string, string];
  boot: string;
  sparkle: string;
  idle: string;
  idleDuration: string;
  blinkDuration: string;
  coverDetail?: "armor" | "web" | "claws";
}

const PALETTES: Record<CharacterId, CharacterLook> = {
  ironman: {
    front: ["#f87171", "#c81e1e"],
    top: ["#fca5a5", "#dc2626"],
    side: ["#991b1b", "#7f1d1d"],
    frontStroke: "#f87171",
    topStroke: "#dc2626",
    sideStroke: "#7f1d1d",
    arm: "#b91c1c",
    armStroke: "#7f1d1d",
    mitt: ["#fde68a", "#f59e0b"],
    boot: "#7f1d1d",
    sparkle: "#7dd3fc",
    idle: "lg-idle-ironman",
    idleDuration: "3.8s",
    blinkDuration: "4.4s",
    coverDetail: "armor",
  },
  doom: {
    front: ["#4d7c0f", "#365314"],
    top: ["#65a30d", "#3f6212"],
    side: ["#3f6212", "#1f330a"],
    frontStroke: "#65a30d",
    topStroke: "#4d7c0f",
    sideStroke: "#365314",
    arm: "#166534",
    armStroke: "#14532d",
    mitt: ["#e2e8f0", "#94a3b8"],
    boot: "#334155",
    sparkle: "#facc15",
    idle: "lg-idle-doom",
    idleDuration: "5.4s",
    blinkDuration: "5.2s",
  },
  thor: {
    front: ["#fde4c8", "#f0c193"],
    top: ["#cbd5e1", "#94a3b8"],
    side: ["#64748b", "#475569"],
    frontStroke: "#f7d9b9",
    topStroke: "#94a3b8",
    sideStroke: "#475569",
    arm: "#64748b",
    armStroke: "#475569",
    mitt: ["#f8fafc", "#94a3b8"],
    boot: "#334155",
    sparkle: "#fef08a",
    idle: "lg-idle-thor",
    idleDuration: "4.5s",
    blinkDuration: "4.2s",
  },
  loki: {
    front: ["#f7efe2", "#dfe6d0"],
    top: ["#4ade80", "#16a34a"],
    side: ["#15803d", "#14532d"],
    frontStroke: "#f0e7d6",
    topStroke: "#22c55e",
    sideStroke: "#14532d",
    arm: "#166534",
    armStroke: "#14532d",
    mitt: ["#fde68a", "#f59e0b"],
    boot: "#1f2937",
    sparkle: "#86efac",
    idle: "lg-idle-loki",
    idleDuration: "4.8s",
    blinkDuration: "4.6s",
  },
  spiderman: {
    front: ["#f87171", "#dc2626"],
    top: ["#fb7185", "#ef4444"],
    side: ["#3b82f6", "#1e40af"],
    frontStroke: "#f87171",
    topStroke: "#ef4444",
    sideStroke: "#1e3a8a",
    arm: "#2563eb",
    armStroke: "#1e40af",
    mitt: ["#f87171", "#dc2626"],
    boot: "#1e3a8a",
    sparkle: "#fecdd3",
    idle: "lg-idle-spiderman",
    idleDuration: "2.9s",
    blinkDuration: "3.6s",
    coverDetail: "web",
  },
  hulk: {
    front: ["#4ade80", "#16a34a"],
    top: ["#86efac", "#22c55e"],
    side: ["#15803d", "#14532d"],
    frontStroke: "#4ade80",
    topStroke: "#22c55e",
    sideStroke: "#166534",
    arm: "#22c55e",
    armStroke: "#15803d",
    mitt: ["#86efac", "#15803d"],
    boot: "#166534",
    sparkle: "#bef264",
    idle: "lg-idle-hulk",
    idleDuration: "5.6s",
    blinkDuration: "5.4s",
  },
  strange: {
    front: ["#f8d5b5", "#eab68c"],
    top: ["#3b82f6", "#1d4ed8"],
    side: ["#1e40af", "#1e3a8a"],
    frontStroke: "#f3cba7",
    topStroke: "#2563eb",
    sideStroke: "#1e3a8a",
    arm: "#1d4ed8",
    armStroke: "#1e3a8a",
    mitt: ["#f87171", "#b91c1c"],
    boot: "#1e3a8a",
    sparkle: "#fde68a",
    idle: "lg-idle-strange",
    idleDuration: "5.2s",
    blinkDuration: "4.9s",
  },
  captain: {
    front: ["#3b82f6", "#1d4ed8"],
    top: ["#60a5fa", "#2563eb"],
    side: ["#1e40af", "#172554"],
    frontStroke: "#60a5fa",
    topStroke: "#2563eb",
    sideStroke: "#172554",
    arm: "#2563eb",
    armStroke: "#1e40af",
    mitt: ["#f87171", "#dc2626"],
    boot: "#7f1d1d",
    sparkle: "#93c5fd",
    idle: "lg-idle-captain",
    idleDuration: "4.1s",
    blinkDuration: "4.6s",
  },
  panther: {
    front: ["#334155", "#0f172a"],
    top: ["#475569", "#1e293b"],
    side: ["#111827", "#020617"],
    frontStroke: "#475569",
    topStroke: "#334155",
    sideStroke: "#0b1220",
    arm: "#1e293b",
    armStroke: "#0b1220",
    mitt: ["#64748b", "#1e293b"],
    boot: "#020617",
    sparkle: "#c4b5fd",
    idle: "lg-idle-panther",
    idleDuration: "4.4s",
    blinkDuration: "4.4s",
    coverDetail: "claws",
  },
  scarlet: {
    front: ["#f9d7bd", "#eebc9b"],
    top: ["#f87171", "#dc2626"],
    side: ["#991b1b", "#7f1d1d"],
    frontStroke: "#f3cdb0",
    topStroke: "#dc2626",
    sideStroke: "#7f1d1d",
    arm: "#b91c1c",
    armStroke: "#7f1d1d",
    mitt: ["#fb7185", "#be123c"],
    boot: "#7f1d1d",
    sparkle: "#fda4af",
    idle: "lg-idle-scarlet",
    idleDuration: "4.8s",
    blinkDuration: "4.5s",
  },
};

/** Fake eyebrow shapes / mouth helpers keep the shared face geometry consistent. */
const BLUSH = "#fda4af";

function starPoints(cx: number, cy: number, outer: number, inner: number): string {
  const coords: string[] = [];
  for (let i = 0; i < 10; i += 1) {
    const angle = (Math.PI / 5) * i - Math.PI / 2;
    const radius = i % 2 === 0 ? outer : inner;
    coords.push(
      `${(cx + Math.cos(angle) * radius).toFixed(2)},${(cy + Math.sin(angle) * radius).toFixed(2)}`
    );
  }
  return coords.join(" ");
}

function CharacterDefs({ uid, look }: { uid: string; look: CharacterLook }) {
  return (
    <defs>
      <linearGradient id={`${uid}-front`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor={look.front[0]} />
        <stop offset="100%" stopColor={look.front[1]} />
      </linearGradient>
      <linearGradient id={`${uid}-top`} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor={look.top[0]} />
        <stop offset="100%" stopColor={look.top[1]} />
      </linearGradient>
      <linearGradient id={`${uid}-side`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor={look.side[0]} />
        <stop offset="100%" stopColor={look.side[1]} />
      </linearGradient>
      <radialGradient id={`${uid}-mitt`} cx="35%" cy="30%" r="80%">
        <stop offset="0%" stopColor={look.mitt[0]} />
        <stop offset="100%" stopColor={look.mitt[1]} />
      </radialGradient>
      <linearGradient id={`${uid}-gold`} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#fde68a" />
        <stop offset="100%" stopColor="#f59e0b" />
      </linearGradient>
      <linearGradient id={`${uid}-metal`} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#f8fafc" />
        <stop offset="100%" stopColor="#94a3b8" />
      </linearGradient>
      <clipPath id={`${uid}-front-clip`}>
        <rect x="26" y="56" width="86" height="82" rx="16" />
      </clipPath>
      <clipPath id={`${uid}-top-clip`}>
        <polygon points="26,56 44,32 130,32 112,56" />
      </clipPath>
      <clipPath id={`${uid}-side-clip`}>
        <polygon points="112,56 130,32 130,112 112,138" />
      </clipPath>
    </defs>
  );
}

/** The three visible cube faces, back to front. */
function CubeFaces({ uid, look }: { uid: string; look: CharacterLook }) {
  return (
    <>
      <polygon
        points="112,56 130,32 130,112 112,138"
        fill={`url(#${uid}-side)`}
        stroke={look.sideStroke}
        strokeWidth="8"
        strokeLinejoin="round"
      />
      <polygon
        points="26,56 44,32 130,32 112,56"
        fill={`url(#${uid}-top)`}
        stroke={look.topStroke}
        strokeWidth="8"
        strokeLinejoin="round"
      />
      <rect
        x="26"
        y="56"
        width="86"
        height="82"
        rx="16"
        fill={`url(#${uid}-front)`}
        stroke={look.frontStroke}
        strokeWidth="4"
      />
    </>
  );
}

function Feet({ color }: { color: string }) {
  return (
    <>
      <rect x="43" y="136" width="23" height="10" rx="4.5" fill={color} />
      <rect x="86" y="136" width="23" height="10" rx="4.5" fill={color} />
    </>
  );
}

function Arms({ uid, look }: { uid: string; look: CharacterLook }) {
  return (
    <>
      <g
        className="lg-arm"
        style={sceneVars({
          "--arm-rot": "-6deg",
          "--arm-cheer-a": "10deg",
          "--arm-cheer-b": "28deg",
        })}
      >
        <rect
          x="4"
          y="96"
          width="32"
          height="12"
          rx="6"
          fill={look.arm}
          stroke={look.armStroke}
          strokeWidth="1"
        />
        <circle cx="5" cy="102" r="9.5" fill={`url(#${uid}-mitt)`} />
        <path
          d="M0 98 Q 3 95 8 96"
          fill="none"
          stroke="rgba(255,255,255,0.45)"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
      </g>
      <g
        className="lg-arm"
        style={sceneVars({
          "--arm-rot": "6deg",
          "--arm-cheer-a": "-10deg",
          "--arm-cheer-b": "-28deg",
        })}
      >
        <rect
          x="114"
          y="96"
          width="32"
          height="12"
          rx="6"
          fill={look.arm}
          stroke={look.armStroke}
          strokeWidth="1"
        />
        <circle cx="145" cy="102" r="9.5" fill={`url(#${uid}-mitt)`} />
        <path
          d="M150 98 Q 147 95 142 96"
          fill="none"
          stroke="rgba(255,255,255,0.45)"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
      </g>
    </>
  );
}

/** Arms + mitts that slide over the eyes while Google sign-in is starting. */
function CoverHands({ uid, look }: { uid: string; look: CharacterLook }) {
  return (
    <g className="lg-cover-hands">
      <path d="M14 108 Q 30 96 46 94" fill="none" stroke={look.arm} strokeWidth="11" strokeLinecap="round" />
      <path d="M124 108 Q 108 96 92 94" fill="none" stroke={look.arm} strokeWidth="11" strokeLinecap="round" />
      <circle cx="54" cy="90" r="12.5" fill={`url(#${uid}-mitt)`} />
      <circle cx="84" cy="90" r="12.5" fill={`url(#${uid}-mitt)`} />
      <path d="M45 85 Q 50 80 58 81" fill="none" stroke="rgba(255,255,255,0.45)" strokeWidth="2.4" strokeLinecap="round" />
      <path d="M75 85 Q 80 80 88 81" fill="none" stroke="rgba(255,255,255,0.45)" strokeWidth="2.4" strokeLinecap="round" />
      {look.coverDetail === "web" ? (
        <g fill="none" stroke="#7f1d1d" strokeWidth="1.2" opacity="0.65">
          <path d="M43 90 H 65 M45 84 Q 54 90 63 84 M45 96 Q 54 90 63 96" />
          <path d="M73 90 H 95 M75 84 Q 84 90 93 84 M75 96 Q 84 90 93 96" />
        </g>
      ) : null}
      {look.coverDetail === "claws" ? (
        <g fill="#e2e8f0" stroke="#64748b" strokeWidth="0.8">
          <polygon points="44,82 48,86 45,88" />
          <polygon points="49,79 53,84 50,85" />
          <polygon points="55,78 58,84 55,84" />
          <polygon points="74,82 78,86 75,88" />
          <polygon points="79,79 83,84 80,85" />
          <polygon points="85,78 88,84 85,84" />
        </g>
      ) : null}
      {look.coverDetail === "armor" ? (
        <g fill="none" stroke="#b45309" strokeWidth="1.4" opacity="0.55">
          <path d="M45 84 Q 54 80 63 84 M75 84 Q 84 80 93 84" />
        </g>
      ) : null}
    </g>
  );
}

function StandardEyes({
  fill = "#16213e",
  glint = "rgba(255,255,255,0.92)",
  y = 79,
}: {
  fill?: string;
  glint?: string;
  y?: number;
}) {
  return (
    <g className="lg-mascot-eyes">
      <rect x="48.5" y={y} width="11" height="16" rx="5.5" fill={fill} />
      <rect x="78.5" y={y} width="11" height="16" rx="5.5" fill={fill} />
      <circle cx="55.6" cy={y + 4.8} r="2.6" fill={glint} />
      <circle cx="85.6" cy={y + 4.8} r="2.6" fill={glint} />
    </g>
  );
}

function Blush({ opacity = 0.6 }: { opacity?: number }) {
  return (
    <>
      <ellipse cx="43" cy="105" rx="7" ry="4.2" fill={BLUSH} opacity={opacity} />
      <ellipse cx="95" cy="105" rx="7" ry="4.2" fill={BLUSH} opacity={opacity} />
    </>
  );
}

function Mouth({
  signingIn,
  celebrating,
  color = "#16213e",
  tongue = "#fb7185",
  children,
}: {
  signingIn: boolean;
  celebrating: boolean;
  color?: string;
  tongue?: string;
  children?: ReactNode;
}) {
  if (signingIn) {
    return <ellipse cx="69" cy="112" rx="3.6" ry="4.4" fill={color} />;
  }
  if (celebrating) {
    return (
      <g>
        <path d="M59 104 Q 69 120 79 104 Z" fill={color} />
        <path d="M63.5 111.5 Q 69 116.5 74.5 111.5 Z" fill={tongue} />
      </g>
    );
  }
  if (children) return <>{children}</>;
  return (
    <path
      d="M61 106 Q 69 114.5 77 106"
      fill="none"
      stroke={color}
      strokeWidth="3.2"
      strokeLinecap="round"
    />
  );
}

function Sparkles({ color }: { color: string }) {
  return (
    <g className="lg-mascot-sparkles">
      {[
        { x: 14, y: 6, s: 1, delay: "0s" },
        { x: 136, y: -6, s: 0.9, delay: "-0.3s" },
        { x: 146, y: 74, s: 0.8, delay: "-0.6s" },
        { x: 8, y: 74, s: 0.85, delay: "-0.45s" },
      ].map((sparkle, index) => (
        <path
          key={index}
          className="lg-mascot-sparkle"
          style={sceneVars({ "--delay": sparkle.delay })}
          d="M0,-8 L2.2,-2.2 L8,0 L2.2,2.2 L0,8 L-2.2,2.2 L-8,0 L-2.2,-2.2 Z"
          fill={color}
          transform={`translate(${sparkle.x} ${sparkle.y}) scale(${sparkle.s})`}
        />
      ))}
    </g>
  );
}

interface PainterProps {
  uid: string;
  look: CharacterLook;
  signingIn: boolean;
  celebrating: boolean;
  showSignature: boolean;
  mini: boolean;
}

function Ironman({ uid, signingIn, celebrating }: PainterProps) {
  const look = PALETTES.ironman;
  return (
    <>
      <Arms uid={uid} look={look} />
      <CubeFaces uid={uid} look={look} />
      <g clipPath={`url(#${uid}-top-clip)`}>
        <polygon points="66,32 90,32 100,56 56,56" fill="#fbbf24" />
        <polygon points="73,32 83,32 88,56 68,56" fill="#fde68a" opacity="0.6" />
        <path d="M46 36 L 58 50 M110 36 L 100 48" stroke="#fca5a5" strokeWidth="2" strokeLinecap="round" opacity="0.5" />
      </g>
      <rect x="36" y="65" width="66" height="53" rx="19" fill={`url(#${uid}-gold)`} stroke="#b45309" strokeWidth="2.2" />
      <path d="M43 72 Q 48 68 56 68" fill="none" stroke="rgba(255,255,255,0.6)" strokeWidth="2.4" strokeLinecap="round" />
      <path d="M39 96 V 108 M99 96 V 108" stroke="#b45309" strokeWidth="2" strokeLinecap="round" opacity="0.55" />
      <path d="M69 96 V 103" stroke="#b45309" strokeWidth="2" strokeLinecap="round" opacity="0.45" />
      <g className="lg-mascot-eyes">
        <path d="M46 88 L 61 82 L 63 89 L 48 94 Z" fill="#e0f2fe" stroke="#0e7490" strokeWidth="2" strokeLinejoin="round" />
        <path d="M92 88 L 77 82 L 75 89 L 90 94 Z" fill="#e0f2fe" stroke="#0e7490" strokeWidth="2" strokeLinejoin="round" />
        <circle cx="55" cy="86.5" r="1.8" fill="#ffffff" />
        <circle cx="83" cy="86.5" r="1.8" fill="#ffffff" />
      </g>
      <Mouth signingIn={signingIn} celebrating={celebrating} color="#7c2d12" tongue="#fbbf24">
        <rect x="59" y="108" width="20" height="4" rx="2" fill="#7c2d12" />
        <rect x="63" y="109" width="8" height="1.4" rx="0.7" fill="#fde68a" opacity="0.7" />
      </Mouth>
      <path d="M26 121 Q 69 131 112 121 L 112 133 Q 69 143 26 133 Z" fill={`url(#${uid}-gold)`} />
      <path d="M26 127.5 Q 69 137.5 112 127.5" fill="none" stroke="#b45309" strokeWidth="1.6" opacity="0.5" />
      <circle cx="69" cy="130" r="7.6" fill="#e0f2fe" stroke="#b45309" strokeWidth="2" />
      <circle cx="69" cy="130" r="3.6" fill="#22d3ee" stroke="#ffffff" strokeWidth="1.4" />
      <Feet color={look.boot} />
    </>
  );
}

function Doom({ uid, signingIn, celebrating, showSignature }: PainterProps) {
  const look = PALETTES.doom;
  return (
    <>
      <g className="lg-fx-cloak">
        <path d="M30 46 Q 4 78 10 130 Q 28 144 56 138 L 112 138 L 140 140 Q 147 98 124 46 Z" fill="#14532d" />
        <path d="M18 118 Q 30 110 42 116 L 42 138 Q 28 140 14 132 Z" fill="#166534" />
        <path d="M120 118 Q 108 110 96 116 L 96 138 Q 110 140 124 132 Z" fill="#166534" />
      </g>
      <Arms uid={uid} look={look} />
      <CubeFaces uid={uid} look={look} />
      <path d="M31 64 Q 33 56 44 55 H 94 Q 105 56 107 64" fill="none" stroke="#14532d" strokeWidth="5" strokeLinecap="round" />
      <rect x="37" y="67" width="64" height="52" rx="14" fill={`url(#${uid}-metal)`} stroke="#475569" strokeWidth="2.4" />
      <path d="M69 92 V 104" stroke="#64748b" strokeWidth="2.4" strokeLinecap="round" />
      <path d="M45 76 Q 56 73 68 75 M93 76 Q 82 73 70 75" fill="none" stroke="#475569" strokeWidth="2" strokeLinecap="round" />
      <g className="lg-mascot-eyes">
        <rect x="45.5" y="80" width="18" height="10.5" rx="4" fill="#0f172a" />
        <rect x="74.5" y="80" width="18" height="10.5" rx="4" fill="#0f172a" />
        <circle cx="54" cy="85" r="2" fill="#f8fafc" opacity="0.85" />
        <circle cx="82" cy="85" r="2" fill="#f8fafc" opacity="0.85" />
      </g>
      <circle cx="43" cy="74" r="1.8" fill="#64748b" />
      <circle cx="95" cy="74" r="1.8" fill="#64748b" />
      <circle cx="43" cy="112" r="1.8" fill="#64748b" />
      <circle cx="95" cy="112" r="1.8" fill="#64748b" />
      <Mouth signingIn={signingIn} celebrating={celebrating} color="#1f2937" tongue="#f87171">
        <g fill="#1f2937">
          <rect x="58" y="108" width="3" height="8" rx="1.5" />
          <rect x="64" y="108" width="3" height="8" rx="1.5" />
          <rect x="70" y="108" width="3" height="8" rx="1.5" />
          <rect x="76" y="108" width="3" height="8" rx="1.5" />
        </g>
      </Mouth>
      <path d="M26 124 Q 69 133 112 124 L 112 134 Q 69 143 26 134 Z" fill="#78350f" />
      <rect x="61" y="124" width="16" height="13" rx="3" fill={`url(#${uid}-gold)`} stroke="#b45309" strokeWidth="1.6" />
      <rect x="65.5" y="127.5" width="7" height="6" rx="1.5" fill="#78350f" />
      <circle cx="34" cy="118" r="4.2" fill={`url(#${uid}-gold)`} stroke="#b45309" strokeWidth="1.4" />
      <circle cx="104" cy="118" r="4.2" fill={`url(#${uid}-gold)`} stroke="#b45309" strokeWidth="1.4" />
      <Feet color={look.boot} />
      {showSignature ? (
        <g>
          <path d="M50 35 Q 69 12 88 35 Q 69 27 50 35 Z" fill="#14532d" stroke="#052e16" strokeWidth="1.4" strokeLinejoin="round" />
          <path d="M61 29 Q 69 21 77 29" fill="none" stroke="#22c55e" strokeWidth="1.8" strokeLinecap="round" opacity="0.55" />
        </g>
      ) : null}
    </>
  );
}

function Thor({ uid, signingIn, celebrating, showSignature }: PainterProps) {
  const look = PALETTES.thor;
  return (
    <>
      <g className="lg-fx-cape">
        <path d="M98 48 Q 138 60 142 102 Q 144 130 122 146 Q 118 118 108 106 Z" fill="#dc2626" />
        <path d="M104 62 Q 130 76 132 106" fill="none" stroke="#fca5a5" strokeWidth="2.4" strokeLinecap="round" opacity="0.5" />
      </g>
      <path d="M48 46 Q 18 62 14 106 Q 14 130 28 144 Q 32 114 44 92 Z" fill="#b91c1c" />
      <Arms uid={uid} look={look} />
      <CubeFaces uid={uid} look={look} />
      <g clipPath={`url(#${uid}-top-clip)`} fill="none" stroke="#e2e8f0" strokeWidth="2" opacity="0.55">
        <path d="M52 38 Q 60 46 68 38 M70 38 Q 78 46 86 38 M88 38 Q 96 46 104 38 M108 38 Q 114 44 120 38" />
        <path d="M62 46 Q 70 54 78 46 M80 46 Q 88 54 96 46 M98 46 Q 104 52 110 46" />
      </g>
      <path d="M27 57 Q 44 64 56 60 Q 63 68 69 62 Q 77 68 84 60 Q 96 64 111 57 L 110 66 Q 98 72 88 68 Q 78 75 69 70 Q 60 75 50 68 Q 38 72 28 66 Z" fill="#fbbf24" />
      <path d="M26 60 Q 34 64 37 78 L 36 92 Q 28 86 26 78 Z" fill="#f59e0b" />
      <path d="M112 60 Q 104 64 101 78 L 102 92 Q 110 86 112 78 Z" fill="#f59e0b" />
      <Blush />
      <StandardEyes />
      <path d="M38 101 Q 36 119 50 124 Q 69 131 88 124 Q 102 119 100 101 Q 94 112 86 112 Q 76 116 69 114 Q 62 116 52 112 Q 44 112 38 101 Z" fill="#fbbf24" />
      <path d="M52 106 Q 60 102 68 104 Q 76 102 84 106" fill="none" stroke="#d97706" strokeWidth="2.6" strokeLinecap="round" />
      <Mouth signingIn={signingIn} celebrating={celebrating} color="#7c2d12" tongue="#fb7185">
        <path d="M62 107 Q 69 113.5 76 107" fill="none" stroke="#7c2d12" strokeWidth="3" strokeLinecap="round" />
      </Mouth>
      <path d="M26 121 Q 69 131 112 121 L 112 133 Q 69 143 26 133 Z" fill="#475569" />
      <path d="M26 126.5 Q 69 136.5 112 126.5" fill="none" stroke="#94a3b8" strokeWidth="2" opacity="0.7" />
      {[46, 69, 92].map((cx, index) => (
        <g key={cx}>
          <circle cx={cx} cy={131 + (index === 1 ? 1.5 : 0)} r="5.6" fill={`url(#${uid}-metal)`} stroke="#334155" strokeWidth="1.5" />
          <circle cx={cx} cy={131 + (index === 1 ? 1.5 : 0)} r="2" fill="#64748b" />
        </g>
      ))}
      <Feet color={look.boot} />
      {showSignature ? (
        <g>
          <path d="M42 32 Q 30 22 20 30 Q 29 32 32 40 Q 24 38 18 46 Q 32 48 46 42 Z" fill="#f8fafc" stroke="#94a3b8" strokeWidth="1.6" strokeLinejoin="round" />
          <path d="M96 32 Q 108 22 118 30 Q 109 32 106 40 Q 114 38 120 46 Q 106 48 92 42 Z" fill="#f8fafc" stroke="#94a3b8" strokeWidth="1.6" strokeLinejoin="round" />
          <path d="M42 36 Q 46 15 69 15 Q 92 15 96 36 Q 69 27 42 36 Z" fill={`url(#${uid}-metal)`} stroke="#64748b" strokeWidth="2" strokeLinejoin="round" />
          <path d="M69 19 V 31" stroke="#64748b" strokeWidth="2" strokeLinecap="round" opacity="0.7" />
          <circle cx="69" cy="28" r="2.6" fill="#fde047" />
        </g>
      ) : null}
    </>
  );
}

function Loki({ uid, signingIn, celebrating, showSignature }: PainterProps) {
  const look = PALETTES.loki;
  return (
    <>
      <path d="M94 60 Q 132 78 136 116 Q 134 138 116 147 Q 114 116 102 98 Z" fill="#166534" />
      <path d="M124 94 Q 132 116 126 138" fill="none" stroke="#fbbf24" strokeWidth="2.2" strokeLinecap="round" opacity="0.7" />
      <Arms uid={uid} look={look} />
      <CubeFaces uid={uid} look={look} />
      <path d="M26 62 Q 38 56 48 62" fill="none" stroke="#fbbf24" strokeWidth="4" strokeLinecap="round" />
      <path d="M112 62 Q 100 56 90 62" fill="none" stroke="#fbbf24" strokeWidth="4" strokeLinecap="round" />
      <path d="M26 58 Q 35 62 39 76 L 37 100 Q 28 94 26 82 Z" fill="#111827" />
      <path d="M112 58 Q 103 62 99 76 L 101 100 Q 110 94 112 82 Z" fill="#0f172a" />
      <path d="M34 58 Q 48 66 58 60 Q 50 72 38 70 Z" fill="#111827" />
      <path d="M104 58 Q 90 66 80 60 Q 88 72 100 70 Z" fill="#111827" />
      <path d="M30 68 Q 34 80 32 92" fill="none" stroke="#4b5563" strokeWidth="1.6" strokeLinecap="round" opacity="0.6" />
      <Blush />
      <StandardEyes />
      <Mouth signingIn={signingIn} celebrating={celebrating}>
        <path d="M61 108 Q 70 115 78 104" fill="none" stroke="#16213e" strokeWidth="3.2" strokeLinecap="round" />
      </Mouth>
      <path d="M26 121 Q 69 131 112 121 L 112 133 Q 69 143 26 133 Z" fill={`url(#${uid}-gold)`} />
      <path d="M26 127.5 Q 69 137.5 112 127.5" fill="none" stroke="#b45309" strokeWidth="1.6" opacity="0.5" />
      <polygon points="69,121 76,129 69,138 62,129" fill="#38bdf8" stroke="#0369a1" strokeWidth="1.8" strokeLinejoin="round" />
      <polygon points="69,124 72.5,129 69,133" fill="#e0f2fe" opacity="0.7" />
      <Feet color={look.boot} />
      {showSignature ? (
        <g>
          <path d="M52 30 Q 30 26 22 -4 Q 38 6 44 18 Q 44 8 40 -2 Q 54 6 60 26 Z" fill={`url(#${uid}-gold)`} stroke="#d97706" strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M86 30 Q 108 26 116 -4 Q 100 6 94 18 Q 94 8 98 -2 Q 84 6 78 26 Z" fill={`url(#${uid}-gold)`} stroke="#d97706" strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M42 36 Q 46 14 69 14 Q 92 14 96 36 Q 69 27 42 36 Z" fill={`url(#${uid}-gold)`} stroke="#d97706" strokeWidth="2" strokeLinejoin="round" />
          <path d="M69 19 V 31" stroke="#b45309" strokeWidth="2" strokeLinecap="round" opacity="0.6" />
          <circle cx="69" cy="27" r="3.2" fill="#16a34a" stroke="#14532d" strokeWidth="1.2" />
        </g>
      ) : null}
    </>
  );
}

function Spiderman({ uid, signingIn, celebrating }: PainterProps) {
  const look = PALETTES.spiderman;
  return (
    <>
      <Arms uid={uid} look={look} />
      <CubeFaces uid={uid} look={look} />
      <g clipPath={`url(#${uid}-front-clip)`} fill="none" stroke="#7f1d1d" strokeWidth="1.5" strokeLinecap="round" opacity="0.6">
        <path d="M69 54 V 140" />
        <path d="M69 54 L 24 84 M69 54 L 114 84 M69 54 L 24 116 M69 54 L 114 116 M69 54 L 40 140 M69 54 L 98 140" />
        <path d="M24 78 Q 46 90 69 80 Q 92 90 114 78" />
        <path d="M24 96 Q 46 108 69 98 Q 92 108 114 96" />
        <path d="M24 114 Q 46 126 69 116 Q 92 126 114 114" />
        <path d="M28 131 Q 48 140 69 132 Q 90 140 110 131" />
      </g>
      <g clipPath={`url(#${uid}-top-clip)`} fill="none" stroke="#7f1d1d" strokeWidth="1.5" opacity="0.5">
        <path d="M44 32 L 112 56 M 80 32 L 128 50 M 60 32 L 100 56" />
        <path d="M50 40 Q 78 38 112 42 M64 48 Q 90 46 120 48" />
      </g>
      <g clipPath={`url(#${uid}-side-clip)`} fill="none" stroke="#93c5fd" strokeWidth="1.5" opacity="0.5">
        <path d="M120 46 L 120 128 M130 40 L 122 84 M130 74 L 116 106 M130 104 L 118 128" />
      </g>
      <g className="lg-mascot-eyes">
        <path d="M43 88 Q 44 76 60 79 Q 65 88 56 95 Q 47 98 43 88 Z" fill="#ffffff" stroke="#0f172a" strokeWidth="3.2" strokeLinejoin="round" />
        <path d="M95 88 Q 94 76 78 79 Q 73 88 82 95 Q 91 98 95 88 Z" fill="#ffffff" stroke="#0f172a" strokeWidth="3.2" strokeLinejoin="round" />
      </g>
      <Mouth signingIn={signingIn} celebrating={celebrating} color="#7f1d1d" tongue="#fca5a5">
        <path d="M63 108 Q 69 113 75 108" fill="none" stroke="#7f1d1d" strokeWidth="2.8" strokeLinecap="round" />
      </Mouth>
      <g fill="none" stroke="#0f172a" strokeWidth="1.9" strokeLinecap="round">
        <path d="M69 124 V 132" />
        <path d="M69 126 L 60 121 M69 126 L 78 121 M69 128 L 58 129 M69 128 L 80 129 M69 130 L 60 135 M69 130 L 78 135" />
      </g>
      <ellipse cx="69" cy="128" rx="3.4" ry="4.8" fill="#0f172a" />
      <circle cx="69" cy="124.5" r="2.4" fill="#0f172a" />
      <Feet color={look.boot} />
    </>
  );
}

function Hulk({ uid, signingIn, celebrating, showSignature }: PainterProps) {
  const look = PALETTES.hulk;
  return (
    <>
      <Arms uid={uid} look={look} />
      <CubeFaces uid={uid} look={look} />
      <path d="M43 77 L 61 83 M95 77 L 77 83" stroke="#14532d" strokeWidth="4.6" strokeLinecap="round" />
      <g className="lg-mascot-eyes">
        <rect x="48.5" y="84" width="11" height="9.5" rx="4.5" fill="#16213e" />
        <rect x="78.5" y="84" width="11" height="9.5" rx="4.5" fill="#16213e" />
        <circle cx="54.2" cy="87.5" r="2" fill="rgba(255,255,255,0.85)" />
        <circle cx="84.2" cy="87.5" r="2" fill="rgba(255,255,255,0.85)" />
      </g>
      <Blush opacity={0.32} />
      <Mouth signingIn={signingIn} celebrating={celebrating} color="#14532d" tongue="#fb7185">
        <path d="M58 113 Q 69 104 80 113" fill="none" stroke="#14532d" strokeWidth="3.4" strokeLinecap="round" />
      </Mouth>
      <path d="M26 121 Q 69 131 112 121 L 112 133 Q 69 143 26 133 Z" fill="#7e22ce" />
      <path d="M26 127.5 Q 69 137.5 112 127.5" fill="none" stroke="#581c87" strokeWidth="2" opacity="0.7" />
      <path d="M38 122 L 42 129 L 46 123 M100 122 L 96 129 L 92 123" fill="none" stroke="#a855f7" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" opacity="0.7" />
      <Feet color={look.boot} />
      {showSignature ? (
        <g>
          <path d="M46 38 Q 44 22 57 24 Q 60 12 71 21 Q 82 9 88 23 Q 101 19 100 38 Q 82 31 69 33 Q 56 31 46 38 Z" fill="#111827" />
          <path d="M62 26 Q 66 20 72 24" fill="none" stroke="#4b5563" strokeWidth="2" strokeLinecap="round" opacity="0.6" />
        </g>
      ) : null}
    </>
  );
}

function Strange({ uid, signingIn, celebrating, showSignature }: PainterProps) {
  const look = PALETTES.strange;
  return (
    <>
      <g className="lg-fx-cloak">
        <path d="M30 52 Q 6 46 8 16 Q 24 28 44 36 Z" fill="#b91c1c" />
        <path d="M108 52 Q 132 46 130 16 Q 114 28 94 36 Z" fill="#dc2626" />
        <path d="M94 52 Q 136 72 139 112 Q 136 138 114 148 Q 116 114 102 94 Z" fill="#dc2626" />
        <path d="M112 78 Q 128 98 128 122" fill="none" stroke="#fca5a5" strokeWidth="2.2" strokeLinecap="round" opacity="0.5" />
      </g>
      <Arms uid={uid} look={look} />
      <CubeFaces uid={uid} look={look} />
      <path d="M42 58 Q 56 68 69 62 Q 82 68 96 58" fill="none" stroke="#93c5fd" strokeWidth="2.2" opacity="0.6" />
      <path d="M26 58 Q 35 60 39 72 L 37 86 Q 29 82 27 74 Z" fill="#1f2937" />
      <path d="M112 58 Q 103 60 99 72 L 101 86 Q 109 82 111 74 Z" fill="#1f2937" />
      <path d="M28 62 Q 34 64 36 72 L 35 78 Q 30 72 28 66 Z" fill="#cbd5e1" opacity="0.85" />
      <path d="M110 62 Q 104 64 102 72 L 103 78 Q 108 72 110 66 Z" fill="#cbd5e1" opacity="0.85" />
      <Blush />
      <StandardEyes />
      <path d="M57 103 Q 63 100 69 102 Q 75 100 81 103" fill="none" stroke="#1f2937" strokeWidth="2.6" strokeLinecap="round" />
      <path d="M64 114 Q 69 118 74 114 L 71 124 Q 69 126 67 124 Z" fill="#1f2937" />
      <Mouth signingIn={signingIn} celebrating={celebrating} color="#16213e">
        <path d="M63 108 Q 69 112 75 108" fill="none" stroke="#16213e" strokeWidth="2.8" strokeLinecap="round" />
      </Mouth>
      <path d="M38 96 L 54 121 M100 96 L 84 121" stroke="#1e40af" strokeWidth="2.4" opacity="0.55" strokeLinecap="round" />
      <path d="M26 122 Q 69 131 112 122 L 112 132 Q 69 141 26 132 Z" fill={`url(#${uid}-gold)`} />
      <path d="M26 127 Q 69 136 112 127" fill="none" stroke="#b45309" strokeWidth="1.6" opacity="0.5" />
      <circle cx="69" cy="128" r="8" fill="#fbbf24" stroke="#b45309" strokeWidth="1.8" />
      <circle cx="69" cy="128" r="4.6" fill="#22c55e" stroke="#065f46" strokeWidth="1.4" />
      <ellipse cx="69" cy="128" rx="1.4" ry="3" fill="#052e16" />
      <Feet color={look.boot} />
      {showSignature ? (
        <g>
          <path d="M42 36 Q 46 17 68 18 Q 92 16 98 36 Q 82 27 69 29 Q 55 27 42 36 Z" fill="#1f2937" />
          <path d="M43 36 Q 44 28 49 25 L 51 31 Q 47 33 46 37 Z" fill="#cbd5e1" opacity="0.9" />
          <path d="M95 36 Q 94 28 89 25 L 87 31 Q 91 33 92 37 Z" fill="#cbd5e1" opacity="0.9" />
          <path d="M62 23 Q 68 20 75 23" fill="none" stroke="#64748b" strokeWidth="2" strokeLinecap="round" opacity="0.6" />
        </g>
      ) : null}
    </>
  );
}

function Captain({ uid, signingIn, celebrating, showSignature }: PainterProps) {
  const look = PALETTES.captain;
  return (
    <>
      <g className="lg-fx-shield">
        <circle cx="127" cy="104" r="23.5" fill="#dc2626" stroke="#cbd5e1" strokeWidth="3" />
        <circle cx="127" cy="104" r="17.5" fill="#f8fafc" />
        <circle cx="127" cy="104" r="12.5" fill="#dc2626" />
        <circle cx="127" cy="104" r="8" fill="#1d4ed8" />
        <polygon points={starPoints(127, 104, 6.2, 2.6)} fill="#ffffff" />
        <path d="M112 94 Q 118 86 128 85" fill="none" stroke="rgba(255,255,255,0.6)" strokeWidth="2.2" strokeLinecap="round" />
      </g>
      <Arms uid={uid} look={look} />
      <CubeFaces uid={uid} look={look} />
      <g clipPath={`url(#${uid}-top-clip)`} fill="none" stroke="#bfdbfe" strokeWidth="2" opacity="0.55">
        <path d="M52 38 Q 59 45 66 38 M68 38 Q 75 45 82 38 M84 38 Q 91 45 98 38 M100 38 Q 107 45 114 38" />
        <path d="M62 46 Q 69 53 76 46 M78 46 Q 85 53 92 46 M94 46 Q 101 53 108 46" />
      </g>
      <StandardEyes />
      <rect x="49" y="97" width="40" height="26" rx="13" fill="#f8d5b5" stroke="#1e40af" strokeWidth="1.6" />
      <ellipse cx="56" cy="106" rx="4.2" ry="2.4" fill={BLUSH} opacity="0.55" />
      <ellipse cx="82" cy="106" rx="4.2" ry="2.4" fill={BLUSH} opacity="0.55" />
      <Mouth signingIn={signingIn} celebrating={celebrating} color="#7c2d12" tongue="#fb7185">
        <path d="M62 108 Q 69 114 76 108" fill="none" stroke="#7c2d12" strokeWidth="3" strokeLinecap="round" />
      </Mouth>
      <defs>
        <clipPath id={`${uid}-band`}>
          <path d="M26 121 Q 69 131 112 121 L 112 133 Q 69 143 26 133 Z" />
        </clipPath>
      </defs>
      <g clipPath={`url(#${uid}-band)`}>
        <rect x="20" y="116" width="100" height="36" fill="#f8fafc" />
        {[30, 42, 90, 102].map((x) => (
          <rect key={x} x={x} y="116" width="6.5" height="36" fill="#dc2626" />
        ))}
        <path d="M26 121 Q 69 131 112 121" fill="none" stroke="#cbd5e1" strokeWidth="1.6" />
      </g>
      <circle cx="69" cy="127" r="10.5" fill="#1d4ed8" stroke="#f8fafc" strokeWidth="2" />
      <polygon points={starPoints(69, 127, 6, 2.5)} fill="#ffffff" />
      <Feet color={look.boot} />
      {showSignature ? (
        <g>
          <path d="M42 34 Q 32 24 22 30 Q 30 32 33 40 Q 26 39 20 46 Q 34 47 46 41 Z" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="1.5" strokeLinejoin="round" />
          <path d="M96 34 Q 106 24 116 30 Q 108 32 105 40 Q 112 39 118 46 Q 104 47 92 41 Z" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="1.5" strokeLinejoin="round" />
          <path d="M42 36 Q 46 15 69 15 Q 92 15 96 36 Q 69 27 42 36 Z" fill="#1d4ed8" stroke="#1e3a8a" strokeWidth="2" strokeLinejoin="round" />
          <text x="69" y="32" textAnchor="middle" fontSize="13" fontWeight="800" fill="#ffffff" fontFamily="ui-sans-serif, system-ui, sans-serif">
            A
          </text>
        </g>
      ) : null}
    </>
  );
}

function Panther({ uid, signingIn, celebrating, showSignature }: PainterProps) {
  const look = PALETTES.panther;
  return (
    <>
      <Arms uid={uid} look={look} />
      <CubeFaces uid={uid} look={look} />
      <g clipPath={`url(#${uid}-top-clip)`} fill="none" stroke="#94a3b8" strokeWidth="2" opacity="0.4">
        <path d="M50 38 L 118 38 M60 46 L 126 46" />
      </g>
      <path d="M31 120 L 41 113 M107 120 L 97 113" stroke="#8b5cf6" strokeWidth="2.2" strokeLinecap="round" opacity="0.85" />
      <g className="lg-mascot-eyes">
        <path d="M45 87 Q 54 80 63 87 Q 54 93.5 45 87 Z" fill="#e2e8f0" stroke="#94a3b8" strokeWidth="1.2" />
        <path d="M93 87 Q 84 80 75 87 Q 84 93.5 93 87 Z" fill="#e2e8f0" stroke="#94a3b8" strokeWidth="1.2" />
      </g>
      <Mouth signingIn={signingIn} celebrating={celebrating} color="#cbd5e1" tongue="#a78bfa">
        <path d="M63 109 Q 69 112.5 75 109" fill="none" stroke="#cbd5e1" strokeWidth="2.6" strokeLinecap="round" />
      </Mouth>
      <path d="M40 120 Q 69 132 98 120" fill="none" stroke="#94a3b8" strokeWidth="2.2" strokeLinecap="round" />
      <g fill="#e2e8f0" stroke="#64748b" strokeWidth="1">
        <polygon points="61,126 65,128 62,134" />
        <polygon points="66.5,128 71.5,128 69,137" />
        <polygon points="73,128 77,126 76,134" />
      </g>
      <Feet color={look.boot} />
      {showSignature ? (
        <g>
          <path d="M38 44 L 36 15 Q 47 21 55 34 Z" fill="#1e293b" stroke="#475569" strokeWidth="1.6" strokeLinejoin="round" />
          <path d="M118 44 L 120 15 Q 109 21 101 34 Z" fill="#1e293b" stroke="#475569" strokeWidth="1.6" strokeLinejoin="round" />
          <path d="M41 37 L 40 23 Q 45 27 49 34 Z" fill="#8b5cf6" opacity="0.75" />
          <path d="M115 37 L 116 23 Q 111 27 107 34 Z" fill="#8b5cf6" opacity="0.75" />
        </g>
      ) : null}
    </>
  );
}

function Scarlet({ uid, signingIn, celebrating, showSignature }: PainterProps) {
  const look = PALETTES.scarlet;
  return (
    <>
      <g className="lg-fx-cape">
        <path d="M26 54 Q 8 82 12 128 Q 22 140 36 136 L 36 120 Q 26 100 30 74 Z" fill="#7c2d12" />
        <path d="M112 54 Q 130 82 126 128 Q 116 140 102 136 L 102 120 Q 112 100 108 74 Z" fill="#9a3412" />
        <path d="M20 96 Q 15 114 20 128" fill="none" stroke="#c2410c" strokeWidth="2" strokeLinecap="round" opacity="0.6" />
      </g>
      <Arms uid={uid} look={look} />
      <CubeFaces uid={uid} look={look} />
      <path d="M26 56 Q 36 58 40 72 L 38 102 Q 28 95 26 82 Z" fill="#7c2d12" />
      <path d="M112 56 Q 102 58 98 72 L 100 102 Q 110 95 112 82 Z" fill="#9a3412" />
      <path d="M30 68 Q 33 82 31 94 M108 68 Q 105 82 107 94" fill="none" stroke="#c2410c" strokeWidth="1.6" strokeLinecap="round" opacity="0.7" />
      <Blush />
      <StandardEyes />
      <Mouth signingIn={signingIn} celebrating={celebrating} />
      <path d="M26 121 Q 69 131 112 121 L 112 133 Q 69 143 26 133 Z" fill="#b91c1c" />
      <path d="M26 126.8 Q 69 136.8 112 126.8" fill="none" stroke="#fbbf24" strokeWidth="2.2" opacity="0.9" />
      <path d="M52 122 L 69 135 L 86 122" fill="none" stroke="#fbbf24" strokeWidth="2.8" strokeLinejoin="round" strokeLinecap="round" />
      <polygon points="69,124 73,128 69,133 65,128" fill="#fde68a" stroke="#b45309" strokeWidth="1.2" />
      <Feet color={look.boot} />
      {showSignature ? (
        <g>
          <path d="M44 36 L 48 17 L 58 28 L 69 11 L 80 28 L 90 17 L 94 36 Q 69 27 44 36 Z" fill="#dc2626" stroke="#fbbf24" strokeWidth="2" strokeLinejoin="round" />
          <path d="M48 32 Q 69 24 90 32" fill="none" stroke="#fbbf24" strokeWidth="2.4" />
          <circle cx="69" cy="25" r="3" fill="#fde68a" stroke="#b45309" strokeWidth="1.2" />
        </g>
      ) : null}
      <g className="lg-fx-hex" fill="none" stroke="#fb7185" strokeWidth="2.4" strokeLinecap="round" opacity="0.85">
        <path d="M14 86 Q 4 78 10 68 Q 16 60 8 52" />
        <path d="M142 92 Q 151 82 143 72 Q 137 64 145 56" />
        <path d="M18 58 Q 14 54 17 49 M138 60 Q 143 56 140 50" strokeWidth="1.8" />
      </g>
    </>
  );
}

/* __CHARACTERS__ */

const PAINTERS: Record<CharacterId, (props: PainterProps) => ReactNode> = {
  ironman: Ironman,
  doom: Doom,
  thor: Thor,
  loki: Loki,
  spiderman: Spiderman,
  hulk: Hulk,
  strange: Strange,
  captain: Captain,
  panther: Panther,
  scarlet: Scarlet,
};

export interface CubeCharacterProps {
  character: CharacterId;
  signingIn?: boolean;
  celebrating?: boolean;
  headGear?: HeadGear;
  sunglasses?: boolean;
}

/**
 * Renders one of the ten cube characters. In the scene it includes swinging
 * arms, eye-covering mitts, celebration sparkles, and the active festival or
 * weather headgear; in the picker only the compact head crop is drawn.
 */
export function CubeCharacter({
  character,
  signingIn = false,
  celebrating = false,
  headGear = null,
  sunglasses = false,
  mini = false,
}: CubeCharacterProps & { mini?: boolean }) {
  const rawId = useId();
  const uid = `lgc${rawId.replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const look = PALETTES[character];
  const Painter = PAINTERS[character];
  const showSignature = headGear === null;

  if (mini) {
    return (
      <svg className="lg-picker-svg" viewBox="18 -18 102 134" aria-hidden="true" focusable="false">
        <CharacterDefs uid={uid} look={look} />
        <Painter uid={uid} look={look} signingIn={false} celebrating={false} showSignature mini />
      </svg>
    );
  }

  const svgClass = [
    "lg-mascot-svg",
    signingIn ? "is-signing" : "",
    celebrating ? "is-celebrating" : "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <svg
      className={svgClass}
      data-character={character}
      viewBox="0 -22 150 170"
      aria-hidden="true"
      focusable="false"
      style={sceneVars({
        "--char-idle": look.idle,
        "--char-idle-dur": look.idleDuration,
        "--blink-dur": look.blinkDuration,
      })}
    >
      <CharacterDefs uid={uid} look={look} />
      <Painter
        uid={uid}
        look={look}
        signingIn={signingIn}
        celebrating={celebrating}
        showSignature={showSignature}
        mini={false}
      />
      <CoverHands uid={uid} look={look} />
      <HeadAccessory gear={headGear} />
      {sunglasses ? (
        <g className="lg-mascot-sunglasses">
          <rect x="44" y="80" width="23" height="14" rx="6.5" fill="#0f172a" />
          <rect x="72" y="80" width="23" height="14" rx="6.5" fill="#0f172a" />
          <path d="M67 85 Q 69.5 82 72 85" fill="none" stroke="#0f172a" strokeWidth="3.2" strokeLinecap="round" />
          <path d="M44 83 L 34 80 M95 83 L 106 80" stroke="#0f172a" strokeWidth="2.6" strokeLinecap="round" />
          <path d="M49 84 Q 53 82 57 83" fill="none" stroke="rgba(255,255,255,0.45)" strokeWidth="2" strokeLinecap="round" />
          <path d="M77 84 Q 81 82 85 83" fill="none" stroke="rgba(255,255,255,0.45)" strokeWidth="2" strokeLinecap="round" />
        </g>
      ) : null}
      <Sparkles color={look.sparkle} />
    </svg>
  );
}
