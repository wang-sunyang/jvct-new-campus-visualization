/**
 * Camera and pointer math shared by the walkthrough controller.
 * Values mirror the behaviour of the v3-v13 builds so a migration keeps identical feel.
 */

export const PITCH_LIMIT = 1.35;
export const WALK_SHADOW_RADIUS = 150;
export const ORBIT_RADIUS_MIN = 90;
export const ORBIT_RADIUS_MAX = 640;
export const ORBIT_RADIUS_FACTOR = 0.62;
export const TAP_MAX_MOVE = 10;
export const TAP_MAX_DURATION_MS = 700;

const TAU = Math.PI * 2;

/** Clamp a pitch value in radians to the range the walk controller allows. */
export function clampPitch(pitch: number, limit: number = PITCH_LIMIT): number {
  if (!Number.isFinite(pitch)) return 0;
  const bound = Math.abs(limit);
  return Math.max(-bound, Math.min(bound, pitch));
}

/** Wrap a yaw value into [-PI, PI]. */
export function normalizeYaw(yaw: number): number {
  if (!Number.isFinite(yaw)) return 0;
  let value = ((yaw + Math.PI) % TAU + TAU) % TAU - Math.PI;
  if (value === -Math.PI) value = Math.PI;
  return value;
}

/**
 * Shadow camera radius: fixed while walking, distance driven while orbiting.
 * `levelFactor` comes from the quality level so a lower level keeps a tighter frustum.
 */
export function shadowRadius(
  mode: "walk" | "orbit",
  distance: number,
  levelFactor: number = 1
): number {
  const factor = Number.isFinite(levelFactor) && levelFactor > 0 ? levelFactor : 1;
  if (mode === "walk") return WALK_SHADOW_RADIUS * factor;
  const scaled = Math.max(ORBIT_RADIUS_MIN, Math.min(ORBIT_RADIUS_MAX, distance * ORBIT_RADIUS_FACTOR));
  return scaled * factor;
}

export interface TapSample {
  readonly moveAmount: number;
  readonly durationMs: number;
}

/** A pointer gesture counts as a tap only when it barely moved and was released quickly. */
export function isTap(
  sample: TapSample,
  maxMove: number = TAP_MAX_MOVE,
  maxDurationMs: number = TAP_MAX_DURATION_MS
): boolean {
  if (!Number.isFinite(sample.moveAmount) || !Number.isFinite(sample.durationMs)) return false;
  return sample.moveAmount < maxMove && sample.durationMs < maxDurationMs;
}

/** Euclid distance moved by a pointer between press and release. */
export function pointerTravel(fromX: number, fromY: number, toX: number, toY: number): number {
  const dx = toX - fromX;
  const dy = toY - fromY;
  return Math.hypot(dx, dy);
}

/** Compass heading in degrees, useful for the on-screen bearing readout. */
export function bearingDegrees(yaw: number): number {
  const degrees = (normalizeYaw(yaw) * 180) / Math.PI;
  return (degrees + 360) % 360;
}
