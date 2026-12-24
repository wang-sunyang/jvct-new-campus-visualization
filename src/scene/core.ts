// @ts-nocheck -- v18 单文件产物按原实现机械拆分，尚未补类型标注；收紧见 docs/tech-debt.md
// 由 v18 单文件产物迁移拆分：core 模块
import * as THREE from "three";
import { late } from "./late";

const $ = id => document.getElementById(id);
const PI = Math.PI, TAU = PI * 2;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, t) => a + (b - a) * t;
const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const mixc = (a, b, t) => [lerp(a[0], b[0], t) | 0, lerp(a[1], b[1], t) | 0, lerp(a[2], b[2], t) | 0];
let seed = 20240601;
const rnd = () => ((seed = (seed * 1664525 + 1013904223) & 0x7fffffff) / 0x7fffffff);

const c = $("c");

/* 时间状态：v5 直接驱动 WebGL 光照 */
const TT = { hour: 15, night: 0, key: -1 };

/* 轨道相机参数（与 v4 一致，保证初始构图相同） */
const cam = { yaw: 0.14, pitch: 0.30, dist: 1215, tx: 0, ty: 2, tz: 8, fov: 0.80 };
const SMALL = Math.min(window.innerWidth, window.innerHeight) < 560;
if (SMALL) { cam.dist = 1650; cam.pitch = 0.40; cam.fov = 0.90; }
const HOME = { yaw: cam.yaw, pitch: cam.pitch, dist: cam.dist, tx: cam.tx, tz: cam.tz };
const goHome = () => { Object.assign(cam, HOME); if (WK.on) late.setWalk(false); };

/* ===================== 步行模式状态 ===================== */
const WK = {
  on: false, x: 0, z: 206, yaw: 0, pitch: -0.03,
  vx: 0, vz: 0, eye: 1.66, bob: 0, bobT: 0, bobY: 0,
  run: false, speed: 0, fov: 0.96, walked: 0
};

// three.js 命名空间别名（原位于场景层，前移以消除模块间循环依赖）
const TR = THREE;

export { $, PI, TAU, clamp, lerp, hex, mixc, seed, rnd, c, TT, cam, SMALL, HOME, goHome, WK, TR };
