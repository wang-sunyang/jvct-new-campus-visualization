import assert from "node:assert/strict";
import test from "node:test";

import {
  ORBIT_RADIUS_MAX,
  PITCH_LIMIT,
  WALK_SHADOW_RADIUS,
  bearingDegrees,
  clampPitch,
  isTap,
  normalizeYaw,
  pointerTravel,
  shadowRadius,
} from "./camera.js";

test("clampPitch bounds the pitch and rejects NaN", () => {
  assert.equal(clampPitch(0.4), 0.4);
  assert.equal(clampPitch(9), PITCH_LIMIT);
  assert.equal(clampPitch(-9), -PITCH_LIMIT);
  assert.equal(clampPitch(Number.NaN), 0);
  assert.equal(clampPitch(2, 0.5), 0.5);
});

test("normalizeYaw wraps into [-PI, PI]", () => {
  assert.ok(Math.abs(normalizeYaw(0)) < 1e-12);
  assert.ok(Math.abs(normalizeYaw(Math.PI * 2)) < 1e-9);
  assert.ok(Math.abs(normalizeYaw(-Math.PI * 2)) < 1e-9);
  const wrapped = normalizeYaw(Math.PI * 3 + 0.25);
  assert.ok(wrapped >= -Math.PI && wrapped <= Math.PI);
  assert.ok(Math.abs(wrapped - (0.25 - Math.PI)) < 1e-9);
  assert.equal(normalizeYaw(Number.NaN), 0);
});

test("shadowRadius is fixed while walking and distance driven while orbiting", () => {
  assert.equal(shadowRadius("walk", 1000), WALK_SHADOW_RADIUS);
  assert.equal(shadowRadius("walk", 1000, 0.92), WALK_SHADOW_RADIUS * 0.92);
  const near = shadowRadius("orbit", 100);
  assert.equal(near, 90);
  const far = shadowRadius("orbit", 5000);
  assert.equal(far, ORBIT_RADIUS_MAX);
  assert.equal(shadowRadius("orbit", 5000, Number.NaN), ORBIT_RADIUS_MAX);
  assert.ok(Math.abs(shadowRadius("orbit", 600, 1.22) - 600 * 0.62 * 1.22) < 1e-9);
});

test("isTap requires a short, mostly still gesture", () => {
  assert.equal(isTap({ moveAmount: 3, durationMs: 200 }), true);
  assert.equal(isTap({ moveAmount: 40, durationMs: 200 }), false);
  assert.equal(isTap({ moveAmount: 3, durationMs: 1200 }), false);
  assert.equal(isTap({ moveAmount: Number.NaN, durationMs: 100 }), false);
});

test("pointerTravel measures the drag distance", () => {
  assert.equal(pointerTravel(0, 0, 3, 4), 5);
  assert.equal(pointerTravel(10, 10, 10, 10), 0);
});

test("bearingDegrees reports a 0..360 compass heading", () => {
  assert.equal(bearingDegrees(0), 0);
  assert.equal(bearingDegrees(Math.PI / 2), 90);
  assert.equal(bearingDegrees(-Math.PI / 2), 270);
  assert.ok(bearingDegrees(7 * Math.PI) < 360);
});
