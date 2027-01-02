import {
  Anchor,
  Bell,
  Bike,
  BookOpen,
  Briefcase,
  Brush,
  Calculator,
  Calendar,
  Camera,
  ChartBar,
  Clapperboard,
  Clock,
  Cloud,
  Code2,
  Coffee,
  Compass,
  Cpu,
  Crown,
  Database,
  Diamond,
  Dumbbell,
  Feather,
  Film,
  Fish,
  Flag,
  Flame,
  Flower2,
  Gamepad2,
  Gem,
  Ghost,
  Gift,
  Globe,
  GraduationCap,
  Hammer,
  Headphones,
  Heart,
  Home,
  Leaf,
  Lightbulb,
  Moon,
  Music,
  Palette,
  PenTool,
  Plane,
  Rocket,
  Shield,
  Star,
  Sun,
  Trophy,
  Zap,
  type LucideIcon,
} from "lucide-react";
import type { MascotConfig, MascotIconName } from "@/lib/mascot";
import { MascotAvatar } from "./MascotAvatar";

export const MASCOT_ICON_COMPONENTS: Record<MascotIconName, LucideIcon> = {
  Anchor,
  Bell,
  Bike,
  BookOpen,
  Briefcase,
  Brush,
  Calculator,
  Calendar,
  Camera,
  ChartBar,
  Clapperboard,
  Clock,
  Cloud,
  Code2,
  Coffee,
  Compass,
  Cpu,
  Crown,
  Database,
  Diamond,
  Dumbbell,
  Feather,
  Film,
  Fish,
  Flag,
  Flame,
  Flower2,
  Gamepad2,
  Gem,
  Ghost,
  Gift,
  Globe,
  GraduationCap,
  Hammer,
  Headphones,
  Heart,
  Home,
  Leaf,
  Lightbulb,
  Moon,
  Music,
  Palette,
  PenTool,
  Plane,
  Rocket,
  Shield,
  Star,
  Sun,
  Trophy,
  Zap,
};

export interface MascotProps {
  mascot: MascotConfig | null;
  /** Project colour used for the fallback dot when no mascot is set. */
  color?: string;
  /** Pixel size of the mascot graphic. */
  size?: number;
  /** Pixel size of the fallback colour dot (defaults to half of `size`). */
  dotSize?: number;
  className?: string;
  /** Optional accessible label. When omitted the mascot is decorative. */
  label?: string;
}

export function Mascot({
  mascot,
  color = "#3b82f6",
  size = 20,
  dotSize,
  className = "",
  label,
}: MascotProps) {
  const accessible = label
    ? ({ role: "img", "aria-label": label } as const)
    : ({ "aria-hidden": true } as const);
  const dot = dotSize ?? Math.max(8, Math.round(size / 2));

  if (!mascot) {
    return (
      <span
        {...accessible}
        className={`inline-block shrink-0 rounded-full ${className}`}
        style={{ width: dot, height: dot, backgroundColor: color }}
      />
    );
  }

  if (mascot.type === "emoji") {
    return (
      <span
        {...accessible}
        className={`inline-flex shrink-0 select-none items-center justify-center leading-none ${className}`}
        style={{
          width: size,
          height: size,
          fontSize: Math.round(size * 0.86),
        }}
      >
        {mascot.emoji}
      </span>
    );
  }

  if (mascot.type === "icon") {
    const Icon = MASCOT_ICON_COMPONENTS[mascot.icon] ?? Rocket;
    const borderRadius =
      mascot.shape === "circle"
        ? "9999px"
        : mascot.shape === "rounded"
          ? "28%"
          : "4px";
    const glyph = Math.max(10, Math.round(size * 0.58));
    return (
      <span
        {...accessible}
        className={`inline-flex shrink-0 items-center justify-center ${className}`}
        style={{
          width: size,
          height: size,
          backgroundColor: mascot.bg,
          color: mascot.color,
          borderRadius,
        }}
      >
        <Icon
          aria-hidden="true"
          style={{ width: glyph, height: glyph }}
          strokeWidth={2.25}
        />
      </span>
    );
  }

  return (
    <span
      {...accessible}
      className={`inline-flex shrink-0 overflow-hidden rounded-full ${className}`}
      style={{ width: size, height: size }}
    >
      <MascotAvatar avatar={mascot} />
    </span>
  );
}
