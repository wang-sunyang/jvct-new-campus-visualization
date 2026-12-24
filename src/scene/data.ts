// @ts-nocheck -- v18 单文件产物按原实现机械拆分，尚未补类型标注；收紧见 docs/tech-debt.md
// 由 v18 单文件产物迁移拆分：data 模块
import "./control";
import { lerp, PI, mixc, rnd } from "./core";
import { late } from "./late";

const S = { faces: [], flat: [], lines: [], hulls: [], trees: [], labels: [], lamps: [], dyn: [], flags: [], showLabels: true, sel: null };
let mkCanvas = null;
const IMG = {};
function mkCv(w, h) { const cv = document.createElement("canvas"); cv.width = w; cv.height = h; return cv; }
mkCanvas = mkCv;
function addFace(v, col, o) {
  o = o || {};
  let cx = 0, cy = 0, cz = 0, n = v.length / 3;
  for (let i = 0; i < n; i++) { cx += v[i * 3]; cy += v[i * 3 + 1]; cz += v[i * 3 + 2]; }
  const f = { v: v, c: col, k: o.k || "wall", b: o.b || 0, op: o.op == null ? 1 : o.op, bias: o.bias || 0, glow: o.glow || 0, cx: cx / n, cy: cy / n, cz: cz / n, n: o.n || null };
  S.faces.push(f);
  return f;
}
const addFlat = (v, col, o) => { S.flat.push({ v: v, c: col, op: (o && o.op) || 1, k: (o && o.k) || "flat" }); };
const addLine = (a, b, col, w, o) => { S.lines.push({ a: a, b: b, c: col, w: w, op: (o && o.op) || 1 }); };
const addHull = (pts, h, o) => { S.hulls.push({ pts: pts, h: h, a: (o && o.a) || 0.16 }); };

const C = {
wall: [241, 236, 226], wall2: [232, 225, 211], wall3: [222, 215, 201],
glass: [74, 104, 130], glass2: [68, 96, 120],
roof: [194, 190, 182], roof2: [174, 170, 162],
stone: [206, 200, 188], dark: [76, 79, 84],
red: [156, 60, 46], red2: [132, 48, 38], wood: [172, 134, 94],
white: [246, 244, 238], band: [249, 246, 239],
};
const BLD = [];
let BID = 0;
function reg(o) { o.id = ++BID; BLD.push(o); return o; }
function sidesOf(x0, x1, z0, z1) {
const w = x1 - x0, d = z1 - z0;
return [
{ len: w, n: [0, 0, 1], pt: (u, y, o) => [x0 + u, y, z1 + o] },
{ len: w, n: [0, 0, -1], pt: (u, y, o) => [x1 - u, y, z0 - o] },
{ len: d, n: [1, 0, 0], pt: (u, y, o) => [x1 + o, y, z1 - u] },
{ len: d, n: [-1, 0, 0], pt: (u, y, o) => [x0 - o, y, z0 + u] },
];
}
const quadOn = (s, u0, u1, ya, yb, off) => {
const a = s.pt(u0, ya, off), b = s.pt(u1, ya, off), c = s.pt(u1, yb, off), e = s.pt(u0, yb, off);
return [a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2], e[0], e[1], e[2]];
};

/* v16：支持朝向旋转的四边形边界（th 为角度，绕 Y 轴，长边方向 -45~45） */
function cornersOf(cx, cz, w, d, th) {
const c = Math.cos(th * Math.PI / 180), s = Math.sin(th * Math.PI / 180);
const hw = w / 2, hd = d / 2;
const P = (u, v) => [cx + u * c - v * s, cz + u * s + v * c];
return [P(-hw, -hd), P(hw, -hd), P(hw, hd), P(-hw, hd)];
}
function sidesOfRot(cx, cz, w, d, th) {
const c = Math.cos(th * Math.PI / 180), s = Math.sin(th * Math.PI / 180);
const hw = w / 2, hd = d / 2;
/* 面1: z+ 侧，起点(-hw,+hd)，沿 +u，法线(-s, c) */
const A = [cx - hw * c - hd * s, cz - hw * s + hd * c];
const B = [cx + hw * c - hd * s, cz + hw * s + hd * c];
const C = [cx + hw * c + hd * s, cz + hw * s - hd * c];
const D = [cx - hw * c + hd * s, cz - hw * s - hd * c];
return [
{ len: w, n: [-s, 0, c], pt: (u, y, o) => [A[0] + c * u - s * o, y, A[1] + s * u + c * o] },
{ len: w, n: [s, 0, -c], pt: (u, y, o) => [C[0] - c * u + s * o, y, C[1] - s * u - c * o] },
{ len: d, n: [c, 0, s], pt: (u, y, o) => [B[0] + s * u + c * o, y, B[1] - c * u + s * o] },
{ len: d, n: [-c, 0, -s], pt: (u, y, o) => [D[0] - s * u - c * o, y, D[1] + c * u - s * o] },
];
}

function colonnade(x0, x1, z, y0, h, n, col, b) {
for (let i = 0; i < n; i++) {
const x = lerp(x0, x1, n === 1 ? 0.5 : i / (n - 1));
hooks.box(x, z, 0.8, 0.8, h, y0, col, { par: 0, hull: false });
}
}
function barrel(cx, cz, w, d, y0, rise, segs, col, wallCol, b) {
const z0 = cz - d / 2, z1 = cz + d / 2, R = w / 2;
for (let i = 0; i < segs; i++) {
const a0 = PI * i / segs, a1 = PI * (i + 1) / segs;
const xa = cx + R * Math.cos(a0), ya = y0 + rise * Math.sin(a0);
const xb = cx + R * Math.cos(a1), yb = y0 + rise * Math.sin(a1);
const nx = rise * Math.cos((a0 + a1) / 2), ny = R * Math.sin((a0 + a1) / 2);
const nl = Math.hypot(nx, ny) || 1;
addFace([xa, ya, z1, xb, yb, z1, xb, yb, z0, xa, ya, z0], mixc(col, [255, 255, 255], i % 2 ? 0.10 : 0), { n: [nx / nl, ny / nl, 0], b: b, bias: 1 });
}
for (const [zz, nz] of [[z1, 1], [z0, -1]]) {
const v = [];
for (let i = 0; i <= segs; i++) {
const a = PI * i / segs;
v.push(cx + R * Math.cos(a), y0 + rise * Math.sin(a), zz);
}
v.push(cx - R, y0, zz);
if (nz < 0) { const t = v.slice(); v.length = 0; for (let i = 0; i < t.length; i += 3) { v.push(t[i], t[i + 1], t[i + 2]); } }
addFace(v, wallCol, { n: [0, 0, nz], b: b, bias: 1 });
}
}
function prism(cx, cz, w, d, y0, rise, col, b) {
const x0 = cx - w / 2, x1 = cx + w / 2, z0 = cz - d / 2, z1 = cz + d / 2, yt = y0 + rise;
const slope = Math.hypot(w / 2, rise), ny = (w / 2) / slope, nx = rise / slope;
addFace([x0, y0, z1, x1, y0, z1, cx, yt, z1], col, { n: [0, 0, 1], b: b, bias: 2 });
addFace([x1, y0, z0, x0, y0, z0, cx, yt, z0], col, { n: [0, 0, -1], b: b, bias: 2 });
addFace([x0, y0, z1, cx, yt, z1, cx, yt, z0, x0, y0, z0], col, { n: [-nx, ny, 0], b: b, bias: 2 });
addFace([x1, y0, z0, cx, yt, z0, cx, yt, z1, x1, y0, z1], col, { n: [nx, ny, 0], b: b, bias: 2 });
}

function computeNormals() {
for (const f of S.faces) {
if (f.n) continue;
const v = f.v, n = v.length / 3;
let nx = 0, ny = 0, nz = 0;
for (let i = 0; i < n; i++) {
const j = (i + 1) % n;
const x0 = v[i * 3], y0 = v[i * 3 + 1], z0 = v[i * 3 + 2];
const x1 = v[j * 3], y1 = v[j * 3 + 1], z1 = v[j * 3 + 2];
nx += (y0 - y1) * (z0 + z1);
ny += (z0 - z1) * (x0 + x1);
nz += (x0 - x1) * (y0 + y1);
}
const l = Math.hypot(nx, ny, nz) || 1;
f.n = [nx / l, ny / l, nz / l];
}
}

const GRASS = [122, 148, 96], GRASS2 = [108, 134, 88], ROAD = [102, 103, 106],
PAVE = [218, 210, 194], PAVE2 = [200, 192, 178], WATER = [58, 108, 116],
TRACK = [180, 96, 76], COURT = [68, 100, 96];

/* ================= v15 尺度校准：坐标重排层 ================= */
var V15_EAST_X = 118, V15_EAST_SHIFT = 150;
var V15_WX = function (x) { return x; }; /* v16：坐标已按卫星真值重排，不再整体位移 */
var V15_WZ = function (z) { return z > 344.5 ? z - 22 : (z < -344.5 ? z + 22 : z); };
// 可在运行期被 ground 层替换的几何构建钩子；
// 原实现为顶层 var 声明后在 buildGround 内重新赋值，改用可变注册表以适配 ESM 只读导入绑定。
const hooks = {
  addTree: function (x, z, kind, s) { S.trees.push({ x: x, z: z, k: kind, s: s || 1 }); },
  addLabel: function (x, y, z, text, o) { S.labels.push({ x: x, y: y, z: z, t: text, o: o || {} }); },
  box: function box(cx, cz, w, d, h, y0, col, o) {
o = o || {};
const x0 = cx - w / 2, x1 = cx + w / 2, z0 = cz - d / 2, z1 = cz + d / 2, y1 = y0 + h;
const b = o.b || 0, roofC = o.roof || C.roof, par = o.par == null ? 0.9 : o.par;
const TH = (o.t || 0) * Math.PI / 180;
const S_ = o.t ? sidesOfRot(cx, cz, w, d, o.t) : sidesOf(x0, x1, z0, z1);
const CC = o.t ? cornersOf(cx, cz, w, d, o.t) : [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
const NC = Math.max(1, Math.min(14, Math.round(Math.max(w, d) / 10)));
for (const s of S_) {
const nc = s.len === w ? Math.max(1, Math.round(w / 10)) : Math.max(1, Math.round(d / 10));
const cw = s.len / nc;
for (let i = 0; i < nc; i++) {
addFace(quadOn(s, i * cw, (i + 1) * cw, y0, y1, 0), col, { n: s.n, b: b, bias: 0 });
}
}
addFace([CC[0][0], y1, CC[0][1], CC[1][0], y1, CC[1][1], CC[2][0], y1, CC[2][1], CC[3][0], y1, CC[3][1]], o.roofIn || mixc(roofC, [150, 148, 142], 0.18), { n: [0, 1, 0], b: b, bias: 8 });
if (par > 0) {
const e = 0.14, pc = o.parC || roofC;
for (const s of S_) {
const nc = s.len === w ? Math.max(1, Math.round(w / 10)) : Math.max(1, Math.round(d / 10));
const cw = s.len / nc;
for (let i = 0; i < nc; i++) {
const u0 = i * cw, u1 = (i + 1) * cw;
const a = s.pt(u0, y1, e), bb = s.pt(u1, y1, e), c = s.pt(u1, y1 + par, e), dd = s.pt(u0, y1 + par, e);
addFace([a[0], a[1], a[2], bb[0], bb[1], bb[2], c[0], c[1], c[2], dd[0], dd[1], dd[2]], pc, { n: s.n, b: b, bias: 6 });
}
const a2 = s.pt(0, y1 + par, e + 0.10), b2 = s.pt(s.len, y1 + par, e + 0.10);
const a3 = s.pt(s.len, y1 + par, -0.25), b3 = s.pt(0, y1 + par, -0.25);
addFace([a2[0], a2[1], a2[2], b2[0], b2[1], b2[2], b3[0], b3[1], b3[2], a3[0], a3[1], a3[2]], o.parIn || mixc(pc, [120, 118, 112], 0.15), { n: [s.n[0] * 0.7, 0.7, s.n[2] * 0.7], b: b, bias: 7 });
}
addFace([CC[0][0], y1 + par, CC[0][1], CC[1][0], y1 + par, CC[1][1], CC[2][0], y1 + par, CC[2][1], CC[3][0], y1 + par, CC[3][1]], mixc(roofC, [90, 88, 84], 0.1), { n: [0, 1, 0], b: b, bias: 9 });
}
const fl = o.floors || 0, fh = fl ? h / fl : 0;
const baseH = o.base == null ? (fl ? 1.05 : 0) : o.base;
if (baseH > 0) {
for (const s of S_) {
const nc = s.len === w ? Math.max(1, Math.round(w / 10)) : Math.max(1, Math.round(d / 10));
const cw = s.len / nc;
for (let i = 0; i < nc; i++) {
addFace(quadOn(s, i * cw, (i + 1) * cw, y0, y0 + baseH, 0.20), o.baseC || C.stone, { n: s.n, b: b, bias: 5 });
}
}
}
if (fl) {
const style = o.style || 'grid';
const m = o.m == null ? 1.8 : o.m;
const bh = o.bh == null ? 0.52 : o.bh;
const bay = o.bay || 3.3, gap = o.gap || 1.25;
const gcol = o.glass || C.glass;
const bandC = o.bandC || C.band;
const bandH = o.bandH == null ? 0.30 : o.bandH;
for (const s of S_) {
const nc = s.len === w ? Math.max(1, Math.round(w / 10)) : Math.max(1, Math.round(d / 10));
const cw = s.len / nc;
for (let f = 1; f < fl; f++) {
const yb = y0 + f * fh;
for (let i = 0; i < nc; i++) {
addFace(quadOn(s, i * cw, (i + 1) * cw, yb - bandH / 2, yb + bandH / 2, 0.17), bandC, { n: s.n, b: b, bias: 4 });
}
}
if (style === 'ribbon') {
for (let f = 0; f < fl; f++) {
const ya = y0 + f * fh + fh * 0.20, yb = ya + fh * 0.56;
const glow = 0.15 + rnd() * 0.85;
for (let i = 0; i < nc; i++) {
addFace(quadOn(s, i * cw, (i + 1) * cw, ya, yb, 0.09), gcol, { n: s.n, b: b, k: 'win', glow: glow, bias: 3 });
}
if (o.fins !== false) {
const nm = Math.max(2, Math.round(s.len / 3.3));
for (let i = 0; i <= nm; i++) {
const u = (s.len - 0.28) * i / nm;
addFace(quadOn(s, u, u + 0.28, ya, yb, 0.15), o.mull || col, { n: s.n, b: b, bias: 5 });
}
}
}
} else if (style !== 'solid') {
const margin = m;
const avail = s.len - margin * 2;
const nb = Math.max(1, Math.floor((avail + gap) / (bay + gap)));
const useBay = Math.min(bay, (avail - (nb - 1) * gap) / nb);
const total = nb * useBay + (nb - 1) * gap;
const st = (s.len - total) / 2;
for (let f = 0; f < fl; f++) {
const ya = y0 + f * fh + fh * (1 - bh) * 0.5 + (o.bhDrop || 0) * fh;
const yb = ya + fh * bh;
const darkRow = Math.floor(rnd() * 4) === 0;
for (let i = 0; i < nb; i++) {
const u0 = st + i * (useBay + gap);
const r = rnd();
const gl = o.glow === false ? 0 : (darkRow && f > 0 && r < 0.35 ? 0.06 : 0.18 + r * 0.82);
const fc = addFace(quadOn(s, u0, u0 + useBay, ya, yb, 0.10), gcol, { n: s.n, b: b, k: 'win', glow: gl, bias: 3 });
addFace(quadOn(s, u0, u0 + useBay, ya - 0.16, ya, 0.16), bandC, { n: s.n, b: b, bias: 4 });
}
}
}
}
}
if (o.door) {
const dc = o.door;
const cw = o.doorW || Math.min(14, Math.max(8, (dc === 's' || dc === 'n' ? w : d) * 0.26));
const canY = y0 + Math.max(3.4, baseH + 2.5);
const canD = 2.6, canT = 0.42;
const cc = o.canopyC || C.roof2;
let bxc = cx, bzc = cz, bw = cw, bd = canD;
if (dc === 's') bzc = z1 + canD / 2 - 0.1;
if (dc === 'n') bzc = z0 - canD / 2 + 0.1;
if (dc === 'e') { bxc = x1 + canD / 2 - 0.1; bw = canD; bd = cw; }
if (dc === 'w') { bxc = x0 - canD / 2 + 0.1; bw = canD; bd = cw; }
box(bxc, bzc, bw, bd, canT, canY, cc, { par: 0, hull: false });
if (dc === 's') box(cx, z1 + 0.12, cw * 0.62, 0.16, 3.1, y0 + baseH, C.glass2, { par: 0, hull: false, k: 'win', glow: 0.9 });
if (dc === 'n') box(cx, z0 - 0.12, cw * 0.62, 0.16, 3.1, y0 + baseH, C.glass2, { par: 0, hull: false, k: 'win', glow: 0.9 });
if (dc === 'e') box(x1 + 0.12, cz, 0.16, cw * 0.62, 3.1, y0 + baseH, C.glass2, { par: 0, hull: false, k: 'win', glow: 0.9 });
if (dc === 'w') box(x0 - 0.12, cz, 0.16, cw * 0.62, 3.1, y0 + baseH, C.glass2, { par: 0, hull: false, k: 'win', glow: 0.9 });
const yy = y0 + baseH, hh = canY - yy;
const dx = dc === 's' || dc === 'n' ? 1 : 0, dz = 1 - dx;
for (const sgn of [-1, 1]) {
const ox = bxc + (dx ? sgn * (cw / 2 - 0.5) : 0), oz = bzc + (dz ? sgn * (cw / 2 - 0.5) : 0);
box(ox, oz, 0.42, 0.42, hh, yy, C.stone, { par: 0, hull: false });
}
}
if (o.units) {
const n = o.units;
for (let i = 0; i < n; i++) {
const uw = 4 + rnd() * 4, ud = 3 + rnd() * 3;
const ux = cx + (rnd() - 0.5) * (w - uw - 8), uz = cz + (rnd() - 0.5) * (d - ud - 8);
box(ux, uz, uw, ud, 2.2 + rnd() * 1.4, y1 + (par || 0) * 0.3, C.roof2, { par: 0, hull: false });
}
}
if (o.hull !== false) addHull([[x0, z0], [x1, z0], [x1, z1], [x0, z1]], y1);
return { x0: x0, x1: x1, z0: z0, z1: z1, y1: y1 };
},
  poly: function (pts, y, col, o) { const v = []; for (const p of pts) v.push(p[0], y, p[1]); addFlat(v, col, o); },
  rect: function (x0, z0, x1, z1, y, col, o) { return _V15.poly([[x0, z0], [x1, z0], [x1, z1], [x0, z1]], y, col, o); },
  line: function (x0, z0, x1, z1, col, w, o) { return addLine([x0, z0], [x1, z1], col, w, o); },
};

var _V15 = { box: hooks.box, rect: hooks.rect, line: hooks.line, poly: hooks.poly, addTree: hooks.addTree, addLabel: hooks.addLabel };
hooks.box = function () { var a = [].slice.call(arguments); a[0] = V15_WX(a[0]); a[1] = V15_WZ(a[1]); return _V15.box.apply(null, a); };
hooks.rect = function () { var a = [].slice.call(arguments); a[0] = V15_WX(a[0]); a[2] = V15_WX(a[2]); a[1] = V15_WZ(a[1]); a[3] = V15_WZ(a[3]); return _V15.rect.apply(null, a); };
hooks.line = function () { var a = [].slice.call(arguments); a[0] = V15_WX(a[0]); a[2] = V15_WX(a[2]); a[1] = V15_WZ(a[1]); a[3] = V15_WZ(a[3]); return _V15.line.apply(null, a); };
hooks.poly = function () { var a = [].slice.call(arguments); a[0] = a[0].map(function (p) { return [V15_WX(p[0]), V15_WZ(p[1])]; }); return _V15.poly.apply(null, a); };
hooks.addTree = function () { var a = [].slice.call(arguments); a[0] = V15_WX(a[0]); a[1] = V15_WZ(a[1]); return _V15.addTree.apply(null, a); };
hooks.addLabel = function () { var a = [].slice.call(arguments); a[0] = V15_WX(a[0]); a[2] = V15_WZ(a[2]); return _V15.addLabel.apply(null, a); };

export { S, mkCanvas, IMG, mkCv, addFace, addFlat, addLine, addHull, C, BLD, BID, reg, sidesOf, quadOn, cornersOf, sidesOfRot, colonnade, barrel, prism, computeNormals, GRASS, GRASS2, ROAD, PAVE, PAVE2, WATER, TRACK, COURT, V15_EAST_X, V15_EAST_SHIFT, V15_WX, V15_WZ, hooks, _V15 };

// 供早于本模块执行的模块延迟解析（原单文件中该符号在使用方之后定义）
late.BLD = BLD;
