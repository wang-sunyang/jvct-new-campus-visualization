import assert from "node:assert/strict";
import test from "node:test";

import {
  FLAGSHIP_TABLE,
  computeBudget,
  detectDeviceTier,
  parseTierOverride,
  resolveQualityLevel,
} from "./quality.js";

test("resolveQualityLevel clamps into 0..3", () => {
  assert.equal(resolveQualityLevel(-5), 0);
  assert.equal(resolveQualityLevel(0), 0);
  assert.equal(resolveQualityLevel(2.9), 2);
  assert.equal(resolveQualityLevel(3), 3);
  assert.equal(resolveQualityLevel(99), 3);
  assert.equal(resolveQualityLevel(Number.NaN), 0);
});

test("lane tables are consistent", () => {
  const nonDecreasing = [
    FLAGSHIP_TABLE.maxPixels,
    FLAGSHIP_TABLE.dprMax,
    FLAGSHIP_TABLE.shadowMapSize,
    FLAGSHIP_TABLE.ssaoScale,
    FLAGSHIP_TABLE.sharpen,
  ];
  for (const lane of nonDecreasing) {
    assert.equal(lane.length, 4);
    for (let i = 1; i < lane.length; i += 1) {
      const previous = lane[i - 1];
      const current = lane[i];
      assert.ok(previous !== undefined && current !== undefined);
      assert.ok(current >= previous, "higher levels must not lower these lanes");
    }
  }

  // postDivisor is intentionally decreasing: a higher level renders post-processing closer
  // to native resolution, so its divisor gets smaller.
  const divisor = FLAGSHIP_TABLE.postDivisor;
  assert.equal(divisor.length, 4);
  for (let i = 1; i < divisor.length; i += 1) {
    const previous = divisor[i - 1];
    const current = divisor[i];
    assert.ok(previous !== undefined && current !== undefined);
    assert.ok(current <= previous, "postDivisor must not grow with the level");
  }
});

test("flagship budget at 390x844 dpr3 matches the measured v13 numbers", () => {
  const low = computeBudget({
    level: 0,
    tier: "flagship",
    viewportWidth: 390,
    viewportHeight: 844,
    devicePixelRatio: 3,
  });
  assert.equal(low.dpr, 1.6);
  assert.equal(low.canvasWidth, 624);
  assert.equal(low.canvasHeight, 1350);
  assert.equal(low.shadowMapSize, 2048);

  const ultra = computeBudget({
    level: 3,
    tier: "flagship",
    viewportWidth: 390,
    viewportHeight: 844,
    devicePixelRatio: 3,
  });
  assert.equal(ultra.dpr, 3);
  assert.equal(ultra.canvasWidth, 1170);
  assert.equal(ultra.canvasHeight, 2532);
  assert.equal(ultra.shadowMapSize, 4096);
  assert.ok(ultra.pixels <= ultra.maxPixels);
});

test("pixel budget is enforced on very large viewports", () => {
  const budget = computeBudget({
    level: 0,
    tier: "standard",
    viewportWidth: 2560,
    viewportHeight: 1440,
    devicePixelRatio: 2,
  });
  assert.ok(budget.pixels <= budget.maxPixels);
  assert.ok(Math.abs(budget.maxPixels - 1_400_000 * 0.62) < 0.01);
  assert.equal(budget.budgetLimited, true);
  assert.ok(budget.canvasWidth < 2560);
});

test("standard tier never exceeds the flagship budget for the same level", () => {
  const request = { viewportWidth: 1440, viewportHeight: 900, devicePixelRatio: 2 };
  const standard = computeBudget({ ...request, level: 3, tier: "standard" });
  const flagship = computeBudget({ ...request, level: 3, tier: "flagship" });
  assert.ok(standard.pixels <= flagship.pixels);
});

test("detectDeviceTier classifies mobile and desktop GPUs", () => {
  assert.equal(
    detectDeviceTier({
      renderer: "ANGLE (Qualcomm, Adreno (TM) 750, OpenGL ES 3.2)",
      hardwareConcurrency: 8,
      deviceMemoryGb: 12,
      isMobile: true,
    }),
    "flagship"
  );
  assert.equal(
    detectDeviceTier({ renderer: "ANGLE (ARM, Mali-G57 MC2, OpenGL ES 3.2)", hardwareConcurrency: 8 }),
    "standard"
  );
  assert.equal(
    detectDeviceTier({
      renderer: "ANGLE (Intel, Intel(R) UHD Graphics 620 Direct3D11)",
      hardwareConcurrency: 8,
      deviceMemoryGb: 8,
    }),
    "flagship"
  );
  assert.equal(
    detectDeviceTier({ renderer: "ANGLE (NVIDIA, GeForce GTX 1050)", hardwareConcurrency: 4, deviceMemoryGb: 4 }),
    "high"
  );
  assert.equal(detectDeviceTier({ renderer: "llvmpipe (LLVM 15.0.0)" }), "standard");
});

test("parseTierOverride only accepts known tiers", () => {
  assert.equal(parseTierOverride("flagship"), "flagship");
  assert.equal(parseTierOverride("standard"), "standard");
  assert.equal(parseTierOverride("ultra"), null);
  assert.equal(parseTierOverride(null), null);
  assert.equal(parseTierOverride(undefined), null);
});
