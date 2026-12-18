/**
 * Quality budget resolution for the first-person campus visualization.
 *
 * The numbers below are the ones actually measured in the v13 single-file build
 * (`荆州理工新校区-3D校园-v13-旗舰满血版.html`, `?tier=flagship`), verified on a
 * 390x844 viewport with devicePixelRatio 3:
 *   lv0 -> dpr 1.6, canvas 624x1350, shadow map 2048
 *   lv3 -> dpr 3.0, canvas 1170x2532, shadow map 4096
 * The v14 build is expected to consume this module once the scene source is migrated.
 */

export const QUALITY_LEVEL_COUNT = 4;

export type DeviceTier = "standard" | "high" | "flagship";

/** Per-level lanes, indexed by quality level 0..3. */
export interface QualityLaneTable {
  /** Hard ceiling of rendered pixels (canvas width * height) per level. */
  readonly maxPixels: readonly number[];
  /** Upper bound of devicePixelRatio per level. */
  readonly dprMax: readonly number[];
  /** Directional shadow map resolution per level. */
  readonly shadowMapSize: readonly number[];
  /** Divisor applied to the post-processing render target per level. */
  readonly postDivisor: readonly number[];
  /** SSAO render scale multiplier per level. */
  readonly ssaoScale: readonly number[];
  /** Unsharp mask strength per level. */
  readonly sharpen: readonly number[];
}

/**
 * Lanes measured in the v13 flagship build.
 * Other device tiers reuse the same table with a budget multiplier instead of
 * inventing unmeasured per-tier numbers.
 */
export const FLAGSHIP_TABLE: QualityLaneTable = {
  maxPixels: [1_400_000, 2_400_000, 3_800_000, 6_000_000],
  dprMax: [1.6, 2.2, 2.9, 3.3],
  shadowMapSize: [2048, 2560, 3072, 4096],
  postDivisor: [2.2, 1.75, 1.42, 1.12],
  ssaoScale: [0.7, 0.86, 0.96, 1.0],
  sharpen: [0.22, 0.27, 0.31, 0.34],
};

/** Pixel budget multiplier per device tier. 0.62 is the mobile factor used by v13. */
export const TIER_BUDGET_MULTIPLIER: Readonly<Record<DeviceTier, number>> = {
  standard: 0.62,
  high: 0.8,
  flagship: 1.0,
};

export interface GpuProbe {
  readonly renderer: string;
  readonly deviceMemoryGb?: number;
  readonly hardwareConcurrency?: number;
  readonly isMobile?: boolean;
}

/**
 * Classify a device from the strings the browser exposes.
 * Adreno / Mali / PowerVR / Apple GPU names are treated as mobile-class hardware,
 * everything else falls back to desktop classes.
 */
export function detectDeviceTier(probe: GpuProbe): DeviceTier {
  const renderer = probe.renderer.toLowerCase();
  const mobileGpu = /adreno|mali|powervr|apple gpu|videocore/.test(renderer);
  const cores = probe.hardwareConcurrency ?? 0;
  const memory = probe.deviceMemoryGb ?? 0;

  if (mobileGpu) {
    const modern = /adreno \(tm\) (7|8)\d\d|adreno \(tm\) 6[5-9]\d|apple gpu/.test(renderer);
    return modern && (cores >= 8 || memory >= 6) ? "flagship" : "standard";
  }
  if (cores >= 8 && memory >= 8) return "flagship";
  if (cores >= 4) return "high";
  return "standard";
}

/** Parse an explicit override such as `?tier=flagship`. Returns null when absent or unknown. */
export function parseTierOverride(value: string | null | undefined): DeviceTier | null {
  if (value === "standard" || value === "high" || value === "flagship") return value;
  return null;
}

/** Clamp an arbitrary level input into 0..3. */
export function resolveQualityLevel(raw: number): number {
  if (!Number.isFinite(raw)) return 0;
  return Math.max(0, Math.min(QUALITY_LEVEL_COUNT - 1, Math.trunc(raw)));
}

function lane(values: readonly number[], level: number, fallback: number): number {
  const value = values[level];
  return typeof value === "number" ? value : fallback;
}

export interface BudgetRequest {
  readonly level: number;
  readonly tier: DeviceTier;
  readonly viewportWidth: number;
  readonly viewportHeight: number;
  readonly devicePixelRatio: number;
}

export interface QualityBudget {
  readonly level: number;
  readonly tier: DeviceTier;
  /** Effective devicePixelRatio after budget clamping. Below 1 when the viewport alone busts the budget. */
  readonly dpr: number;
  readonly canvasWidth: number;
  readonly canvasHeight: number;
  readonly pixels: number;
  readonly maxPixels: number;
  /** True when even dpr 1 does not fit and the render target is upscaled instead. */
  readonly budgetLimited: boolean;
  readonly shadowMapSize: number;
  readonly postScale: number;
  readonly ssaoScale: number;
  readonly sharpen: number;
}

/**
 * Resolve the concrete render budget.
 *
 * dpr starts at min(devicePixelRatio, lane dprMax) and is reduced by sqrt() steps
 * until the rendered pixel count fits the level budget. If dpr 1 still does not fit
 * (desktop windows wider than the budget), the render target is scaled down below
 * CSS resolution and `budgetLimited` is set, so callers can tell "sharp" from
 * "upscaled" instead of silently pretending the budget was met.
 */
export function computeBudget(request: BudgetRequest): QualityBudget {
  const level = resolveQualityLevel(request.level);
  const tier = request.tier;
  const multiplier = TIER_BUDGET_MULTIPLIER[tier];
  const viewportWidth = Math.max(1, Math.round(request.viewportWidth));
  const viewportHeight = Math.max(1, Math.round(request.viewportHeight));
  const deviceDpr = Math.max(1, request.devicePixelRatio);

  const maxPixels = lane(FLAGSHIP_TABLE.maxPixels, level, 1_400_000) * multiplier;
  const dprCeiling = Math.min(deviceDpr, lane(FLAGSHIP_TABLE.dprMax, level, 1.6));

  let dpr = dprCeiling;
  for (let guard = 0; guard < 8; guard += 1) {
    const pixels = viewportWidth * viewportHeight * dpr * dpr;
    if (pixels <= maxPixels) break;
    dpr = Math.max(1, dpr / Math.SQRT2);
  }

  let canvasWidth = Math.round(viewportWidth * dpr);
  let canvasHeight = Math.round(viewportHeight * dpr);
  let budgetLimited = false;

  if (canvasWidth * canvasHeight > maxPixels) {
    budgetLimited = true;
    const scale = Math.sqrt(maxPixels / (viewportWidth * viewportHeight));
    canvasWidth = Math.max(1, Math.floor(viewportWidth * scale));
    canvasHeight = Math.max(1, Math.floor(viewportHeight * scale));
    for (let guard = 0; guard < 64 && canvasWidth * canvasHeight > maxPixels; guard += 1) {
      canvasWidth = Math.max(1, canvasWidth - 1);
    }
  }

  return {
    level,
    tier,
    dpr: canvasWidth / viewportWidth,
    canvasWidth,
    canvasHeight,
    pixels: canvasWidth * canvasHeight,
    maxPixels,
    budgetLimited,
    shadowMapSize: lane(FLAGSHIP_TABLE.shadowMapSize, level, 2048),
    postScale: 1 / lane(FLAGSHIP_TABLE.postDivisor, level, 2.2),
    ssaoScale: lane(FLAGSHIP_TABLE.ssaoScale, level, 0.7),
    sharpen: lane(FLAGSHIP_TABLE.sharpen, level, 0.22),
  };
}
