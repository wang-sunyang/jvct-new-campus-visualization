export {
  QUALITY_LEVEL_COUNT,
  FLAGSHIP_TABLE,
  TIER_BUDGET_MULTIPLIER,
  detectDeviceTier,
  parseTierOverride,
  resolveQualityLevel,
  computeBudget,
} from "./quality.js";

export type { DeviceTier, GpuProbe, QualityLaneTable, BudgetRequest, QualityBudget } from "./quality.js";

export {
  PITCH_LIMIT,
  WALK_SHADOW_RADIUS,
  ORBIT_RADIUS_MIN,
  ORBIT_RADIUS_MAX,
  ORBIT_RADIUS_FACTOR,
  TAP_MAX_MOVE,
  TAP_MAX_DURATION_MS,
  clampPitch,
  normalizeYaw,
  shadowRadius,
  isTap,
  pointerTravel,
  bearingDegrees,
} from "./camera.js";

export type { TapSample } from "./camera.js";
