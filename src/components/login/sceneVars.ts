import type { CSSProperties } from "react";

/** Style helper for inline CSS custom properties used by the login scene. */
export function sceneVars(
  values: Record<string, string | number | undefined>
): CSSProperties {
  return values as CSSProperties;
}
