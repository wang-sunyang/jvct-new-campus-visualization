// @ts-nocheck -- v18 单文件产物按原实现机械拆分，尚未补类型标注；收紧见 docs/tech-debt.md
// 由 v18 单文件产物迁移拆分：ground 模块
import "./data";
import { hooks, _V15, GRASS, GRASS2, ROAD, PAVE2, PAVE, C, TRACK, COURT, WATER, S, V15_WX, V15_WZ } from "./data";
import { PI, TAU, lerp } from "./core";

function buildGround() {
hooks.rect(-900, -900, 900, 900, -0.05, [108, 128, 86], {});
_V15.rect(-694.5, -344.5, 694.5, 344.5, 0.02, GRASS, {});
_V15.rect(-689.5, -338.5, 689.5, -296, 0.05, GRASS2, {});
_V15.rect(-689.5, 296, 689.5, 338.5, 0.05, GRASS2, {});
_V15.rect(-689.5, -296, -620, 296, 0.05, GRASS2, {});
_V15.rect(620, -296, 689.5, 296, 0.05, GRASS2, {});
hooks.rect(-64, 52, -22, 232, 0.08, [138, 162, 108], {});
hooks.rect(22, 52, 64, 232, 0.08, [138, 162, 108], {});
hooks.rect(-68, -66, -36, -28, 0.08, [136, 158, 104], {});
hooks.rect(36, -66, 68, -28, 0.08, [136, 158, 104], {});
hooks.rect(-334, 172, -158, 236, 0.06, [122, 148, 96], {});
/* ===== v16 道路网：按高德 z18 卫星道路投影与建筑走廊实测重排 ===== */
/* 南北主轴（南门 → 北门），x=10，实测贯通全程无遮挡 */
_V15.rect(2, -300, 18, 252, 0.10, ROAD, {});
/* 横向主路：南横 z=252 / 中横 z=80 / 北横 z=-160 / 北界环路 z=-320 */
_V15.rect(-686, 245, 690, 259, 0.10, ROAD, {});
_V15.rect(-686, 75, 690, 85, 0.10, ROAD, {});
_V15.rect(-686, -166, 690, -154, 0.10, ROAD, {});
_V15.rect(-686, -326, 690, -314, 0.10, ROAD, {});
/* 贯通纵路：西侧 x=-194 / 东侧 x=188 / 东界 x=690 */
_V15.rect(-199, -320, -189, 126, 0.10, ROAD, {});
_V15.rect(-199, 178, -189, 252, 0.10, ROAD, {});
_V15.rect(183, -320, 193, 252, 0.10, ROAD, {});
_V15.rect(686, -320, 695, 252, 0.10, ROAD, {});
/* 运动区纵路 x=-524 与西侧支路 x=-328 */
_V15.rect(-529, -160, -519, 252, 0.10, ROAD, {});
_V15.rect(-333, -320, -323, -160, 0.10, ROAD, {});
/* 东北支路 x=350 */
_V15.rect(345, -320, 355, -160, 0.10, ROAD, {});
/* 主轴中线（双向车道分隔） */
for (let z = -296; z < 250; z += 24) {
hooks.line(10, z, 10, z + 11, 'rgba(244,240,230,0.55)', 0.75, { op: 0.6 });
}
/* 各横路中线 */
for (let x = -680; x < 686; x += 28) {
hooks.line(x, 252, x + 12, 252, 'rgba(244,240,230,0.5)', 0.7, { op: 0.5 });
hooks.line(x, 80, x + 12, 80, 'rgba(244,240,230,0.45)', 0.65, { op: 0.45 });
hooks.line(x, -160, x + 12, -160, 'rgba(244,240,230,0.45)', 0.65, { op: 0.45 });
}
/* 人行道 */
_V15.rect(18, -300, 24, 252, 0.095, PAVE2, {});
_V15.rect(-4, -300, 2, 252, 0.095, PAVE2, {});
/* ===== v16 校前广场：正对实测南门 z=244.6，向校外展开 ===== */
for (let i = 0; i < 6; i++) {
hooks.rect(-96 + i * 4, 262, -93 + i * 4, 270, 0.12, [236, 232, 222], {});
hooks.rect(93 + i * 4, 262, 96 + i * 4, 270, 0.12, [236, 232, 222], {});
}
hooks.rect(-72, 259, 72, 344, 0.12, PAVE, {});
hooks.rect(-72, 259, 72, 264, 0.12, PAVE2, {});
hooks.rect(-74, 330, 74, 344, 0.12, PAVE2, {});
for (let i = 0; i < 22; i++) hooks.line(-70, 266 + i * 3.2, 70, 266 + i * 3.2, 'rgba(120,112,98,0.20)', 0.55, { op: 0.45 });
for (let i = -7; i <= 7; i++) {
if (Math.abs(i) < 2) continue;
hooks.line(i * 9.4, 262, i * 9.4, 340, 'rgba(120,112,98,0.24)', 0.6, { op: 0.45 });
}
hooks.rect(-64, 336, -26, 340, 0.13, [128, 152, 98], {});
hooks.rect(26, 336, 64, 340, 0.13, [128, 152, 98], {});
/* 门内小广场（南门内 z=200~244） */
hooks.rect(-56, 200, 56, 244, 0.12, PAVE, {});
for (let i = 0; i < 10; i++) hooks.line(-52, 204 + i * 4, 52, 204 + i * 4, 'rgba(120,112,98,0.18)', 0.5, { op: 0.4 });
/* ===== v16 主轴铺装与绿化 ===== */
hooks.rect(-16, 85, 40, 244, 0.12, PAVE, {});
hooks.rect(-16, 85, -12, 244, 0.13, PAVE2, {});
hooks.rect(36, 85, 40, 244, 0.13, PAVE2, {});
for (let z = 96; z < 240; z += 16) hooks.line(-12, z, 36, z, 'rgba(120,112,98,0.26)', 0.55, { op: 0.5 });
/* 主轴两侧绿化带 */
hooks.rect(-46, 100, -20, 240, 0.09, [128, 152, 98], {});
hooks.rect(44, 100, 70, 240, 0.09, [128, 152, 98], {});
/* 北段：主轴穿过教学组团 */
hooks.rect(-16, -300, 40, 70, 0.12, PAVE, {});
for (let z = -290; z < 66; z += 18) hooks.line(-12, z, 36, z, 'rgba(120,112,98,0.22)', 0.5, { op: 0.42 });
for (let i = 0; i < 5; i++) hooks.rect(-20, 96 + i * 9, 20, 96.5 + i * 9, 0.17, [208, 202, 188], {});
/* ===== v16 北门内广场（z=-300 北界） ===== */
hooks.rect(-70, -300, 70, -262, 0.12, PAVE, {});
for (let i = 0; i < 9; i++) hooks.line(-70, -266 + i * 4.2, 70, -266 + i * 4.2, 'rgba(120,112,98,0.22)', 0.55, { op: 0.45 });
for (let i = 0; i < 6; i++) {
hooks.box(0, -292 + i * 2.1, 46 + i * 2.4, 2.15, 0.32 * (i + 1), 0, C.stone, { par: 0, hull: false });
}
/* ===== v15 田径场：按高德 z18 卫星实测归位（外廓 93m x 172m，南北长轴） ===== */
var TRK = { x: -409.5, z: -28.3, halfW: 45.2, halfL: 89.0, Li: 40.85 };
(function () {
const cx = TRK.x, cz = TRK.z, R = TRK.halfW, L = TRK.Li;
const ovalPts = function (Ri, Li) {
const pts = [];
for (let i = 0; i <= 26; i++) { const a = PI * i / 26; pts.push([cx + Ri * Math.cos(a), cz + Li + Ri * Math.sin(a)]); }
for (let i = 0; i <= 26; i++) { const a = PI + PI * i / 26; pts.push([cx + Ri * Math.cos(a), cz - Li + Ri * Math.sin(a)]); }
return pts;
};
/* 场地基底 + 排水沟 */
_V15.rect(cx - 62, cz - 102, cx + 62, cz + 102, 0.10, [150, 152, 146], {});
_V15.rect(cx - 58, cz - 98, cx + 58, cz + 98, 0.115, [158, 160, 154], {});
/* 跑道面：外沿 / 红色面层 / 内场草坪 */
_V15.poly(ovalPts(R + 2.4, L + 2.4), 0.12, [176, 178, 172], {});
_V15.poly(ovalPts(R, L), 0.13, TRACK, {});
_V15.poly(ovalPts(R - 9.5, L), 0.145, [110, 148, 92], {});
/* 8 条分道线 */
for (let k = 1; k < 8; k++) {
const Ri = R - k * (9.5 / 8);
const pts = ovalPts(Ri, L);
let prev = null;
for (let i = 0; i < pts.length; i++) {
if (prev) _V15.line(prev[0], prev[1], pts[i][0], pts[i][1], 'rgba(250,246,238,0.42)', 0.5, { op: 0.55 });
prev = pts[i];
}
}
/* 内场足球场标线（68 x 105 m） */
const FW = 34, FH = 52.5;
const lw = 0.55, lc = 'rgba(250,246,238,0.55)', lo = { op: 0.6 };
_V15.line(cx - FW, cz - FH, cx + FW, cz - FH, lc, lw, lo);
_V15.line(cx - FW, cz + FH, cx + FW, cz + FH, lc, lw, lo);
_V15.line(cx - FW, cz - FH, cx - FW, cz + FH, lc, lw, lo);
_V15.line(cx + FW, cz - FH, cx + FW, cz + FH, lc, lw, lo);
_V15.line(cx - FW, cz, cx + FW, cz, lc, lw, lo);
(() => {
let prev = null;
for (let i = 0; i <= 30; i++) {
const a = TAU * i / 30;
const p = [cx + 9.15 * Math.cos(a), cz + 9.15 * Math.sin(a)];
if (prev) _V15.line(prev[0], prev[1], p[0], p[1], lc, lw, lo);
prev = p;
}
})();
/* 西侧看台（6 级，面向跑道） */
for (let i = 0; i < 6; i++) {
_V15.box(cx - 52 - i * 2.6, cz, 2.6, 150, 0.9 * (i + 1), 0, [200, 194, 182], { par: 0, hull: false });
}
_V15.box(cx - 52 - 6 * 2.6 + 0.6, cz, 0.9, 152, 5.6, 0, [186, 180, 168], { par: 0, hull: false });
/* 四角灯杆 */
[[cx - 58, cz - 94], [cx - 58, cz + 94], [cx + 58, cz - 94], [cx + 58, cz + 94]].forEach(function (p) {
_V15.box(p[0], p[1], 1.1, 1.1, 16, 0, [176, 180, 184], { par: 0, hull: false });
_V15.box(p[0], p[1], 3.2, 3.2, 1.1, 16, [208, 210, 212], { par: 0, hull: false });
});
_V15.addLabel(cx, 19, cz, '田径场 · 外廓 93×172m（实测）', { size: 13 });
})();

/* ===== v15 原东南跑道位置改造为球类运动区 ===== */
(function () {
const px = -560, pz = -60;
_V15.rect(px - 34, pz - 48, px + 34, pz + 48, 0.11, [126, 148, 98], {});
for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) {
const bx = px - 16 + a * 32, bz = pz - 24 + b * 48;
_V15.rect(bx - 16, bz - 12, bx + 16, bz + 12, 0.13, COURT, {});
_V15.line(bx - 16, bz, bx + 16, bz, 'rgba(250,246,238,0.45)', 0.6, { op: 0.55 });
_V15.line(bx, bz - 12, bx, bz + 12, 'rgba(250,246,238,0.32)', 0.5, { op: 0.45 });
_V15.line(bx - 16, bz - 12, bx + 16, bz + 12, 'rgba(250,246,238,0.18)', 0.4, { op: 0.4 });
}
_V15.addLabel(px, -18, pz - 60, '球类运动区', { size: 12 });
})();

const courtsX = [-176, -138], courtsZ = [192, 226];
for (const bx of courtsX) for (const bz of courtsZ) {
hooks.rect(bx - 15, bz - 11, bx + 15, bz + 11, 0.11, COURT, {});
hooks.line(bx - 15, bz, bx + 15, bz, 'rgba(250,246,238,0.45)', 0.6, { op: 0.5 });
hooks.line(bx, bz - 11, bx, bz + 11, 'rgba(250,246,238,0.32)', 0.5, { op: 0.4 });
}
const lake = [];
const lx = -150, lz = 150;
const rad = [1.0, 1.05, 0.93, 1.0, 1.1, 0.96, 1.03, 1.08, 0.94, 1.04, 0.98, 1.07];
for (let i = 0; i < 12; i++) {
const a = TAU * i / 12;
lake.push([lx + Math.cos(a) * 30 * rad[i], lz + Math.sin(a) * 21 * rad[i]]);
}
hooks.poly(lake, 0.10, [192, 188, 174], {});
const lake2 = [];
for (let i = 0; i < 12; i++) {
const a = TAU * i / 12;
lake2.push([lx + Math.cos(a) * 25 * rad[i], lz + Math.sin(a) * 17 * rad[i]]);
}
hooks.poly(lake2, 0.13, WATER, { k: 'water' });
S.flat[S.flat.length - 1].bbox = [lx - 32, lz - 22, lx + 32, lz + 22];
const bridge = (za, zb, x) => {
const n = Math.round(Math.abs(zb - za) / 5);
for (let i = 0; i < n; i++) {
const z = lerp(za, zb, i / n);
hooks.rect(x - 2.6, Math.min(z, lerp(za, zb, (i + 1) / n)), x + 2.6, Math.max(z, lerp(za, zb, (i + 1) / n)), 0.42, [176, 142, 102], {});
}
};

hooks.rect(lx - 7, lz - 4, lx + 7, lz + 4, 0.44, [196, 176, 142], {});
hooks.rect(120, 268, 300, 330, 0.11, [96, 98, 102], {});
for (let i = 0; i < 14; i++) {
hooks.line(128 + i * 11.5, 272, 128 + i * 11.5, 284, 'rgba(240,236,226,0.42)', 0.6, { op: 0.5 });
hooks.line(128 + i * 11.5, 314, 128 + i * 11.5, 326, 'rgba(240,236,226,0.42)', 0.6, { op: 0.5 });
}
hooks.line(124, 300, 296, 300, 'rgba(240,236,226,0.35)', 0.6, { op: 0.4 });
for (let i = 0; i < 9; i++) {
const z = 60 + i * 20;
if (z > 80 && z < 150) { hooks.addTree(-27, z, 2, 0.95); hooks.addTree(27, z, 2, 0.95); }
else { hooks.addTree(-30, z, 2, 0.92); hooks.addTree(30, z, 2, 0.92); }
}
for (let i = 0; i < 6; i++) {
hooks.addTree(-80 + i * 32, -26, 0, 1.05);
hooks.addTree(-80 + i * 32, -62, 1, 0.82);
}
for (let i = 0; i < 4; i++) { hooks.addTree(-82, 250 + i * 18, 1, 0.9); hooks.addTree(82, 250 + i * 18, 1, 0.9); }
for (let i = 0; i < 18; i++) {
hooks.addTree(-366, -300 + i * 34, i % 3 ? 0 : 1, 1.0);
hooks.addTree(366, -300 + i * 34, i % 3 ? 0 : 1, 1.0);
}
for (let i = 0; i < 20; i++) {
hooks.addTree(-336 + i * 35, -344, i % 2 ? 0 : 1, 1.0);
if (Math.abs(-336 + i * 35) > 20) hooks.addTree(-336 + i * 35, 342, 0, 1.0);
}
for (let i = 0; i < 11; i++) {
const a = TAU * i / 11 + 0.15;
hooks.addTree(lx + Math.cos(a) * 36, lz + Math.sin(a) * 26, 3, 1.05 + (i % 2) * 0.1);
}
for (let i = 0; i < 6; i++) {
hooks.addTree(126, -8 + i * 42, 0, 0.95);
hooks.addTree(-120, -196 + i * 34, 1, 0.86);
}
for (let i = 0; i < 7; i++) { hooks.addTree(-300 + i * 30, -236, 0, 0.92); hooks.addTree(140 + i * 30, -228, 0, 0.9); }
for (let i = 0; i < 5; i++) hooks.addTree(-160 + i * 26, -196, 1, 0.8);
for (let i = 0; i < 6; i++) { hooks.addTree(126 + i * 38, 190, 1, 0.8); }
for (let i = 0; i < 5; i++) { hooks.addTree(-90 + i * 45, -290, 1, 0.85); }
for (let i = 0; i < 4; i++) { hooks.addTree(160 + i * 36, -302, 0, 0.85); }
for (let i = 0; i < 11; i++) {
S.lamps.push([-15, 66 + i * 16]);
S.lamps.push([15, 66 + i * 16]);
}
for (let i = 0; i < 7; i++) {
S.lamps.push([-114, -200 + i * 70]);
S.lamps.push([114, -200 + i * 70]);
}
for (let i = 0; i < 6; i++) S.lamps.push([-250 + i * 100, 238]);
for (let i = 0; i < 4; i++) S.lamps.push([-300 + i * 180, -222]);
for (let i = 0; i < 4; i++) S.lamps.push([-54 + i * 36, 240]);
hooks.box(-62, 238, 1.2, 8, 2.4, 0, C.red, { par: 0, hull: false });
hooks.box(62, 238, 1.2, 8, 2.4, 0, C.red, { par: 0, hull: false });
/* ===== 西北生活运动区（西宿舍群北侧） ===== */
hooks.rect(-240, -312, -136, -272, 0.09, [126, 148, 98], {});
for (const cx of [-206, -160]) {
hooks.rect(cx - 14, -306, cx + 14, -286, 0.11, COURT, {});
hooks.line(cx - 14, -296, cx + 14, -296, 'rgba(250,246,238,0.45)', 0.6, { op: 0.5 });
hooks.line(cx, -306, cx, -286, 'rgba(250,246,238,0.32)', 0.5, { op: 0.4 });
}
hooks.rect(-226, -284, -150, -276, 0.10, PAVE2, {});
for (let i = 0; i < 5; i++) { hooks.addTree(-232 + i * 22, -268, i % 2 ? 0 : 1, 0.9); }
/* ===== 中区东侧下沉庭院与绿地 ===== */
hooks.rect(28, -132, 94, -56, 0.09, [132, 156, 102], {});
hooks.rect(42, -118, 80, -70, 0.12, PAVE2, {});
for (let i = 0; i < 4; i++) { hooks.addTree(36 + i * 16, -126, 0, 0.85); hooks.addTree(36 + i * 16, -62, 1, 0.8); }
/* ===== 中轴北段两侧绿带 ===== */
hooks.rect(-102, -318, -20, -266, 0.08, [134, 158, 104], {});
hooks.rect(20, -318, 102, -266, 0.08, [134, 158, 104], {});
for (let i = 0; i < 4; i++) { hooks.addTree(-90 + i * 20, -282, i % 2 ? 1 : 0, 0.88); hooks.addTree(32 + i * 20, -282, i % 2 ? 0 : 1, 0.88); }
}
for (let i = 0; i < 32; i++) {
const t = i / 31;
_V15.addTree(-690 + t * 1380, -356, i % 2 ? 0 : 1, 0.95);
_V15.addTree(-690 + t * 1380, 356, i % 2 ? 1 : 0, 0.95);
}
for (let i = 0; i < 22; i++) {
const t = i / 21;
_V15.addTree(-694, -338 + t * 676, 0, 1.0);
_V15.addTree(694, -338 + t * 676, 0, 1.0);
}
for (let i = 0; i < 20; i++) {
const t = i / 19;
_V15.addTree(-660 + t * 640, -350, 0, 0.85);
_V15.addTree(-660 + t * 640, 350, 1, 0.85);
}
for (var _li = 0; _li < S.lamps.length; _li++) { S.lamps[_li][0] = V15_WX(S.lamps[_li][0]); S.lamps[_li][1] = V15_WZ(S.lamps[_li][1]); }
for (var _fi = 0; _fi < S.flat.length; _fi++) { var _f = S.flat[_fi]; if (_f.bbox) { _f.bbox[0] = V15_WX(_f.bbox[0]); _f.bbox[2] = V15_WX(_f.bbox[2]); _f.bbox[1] = V15_WZ(_f.bbox[1]); _f.bbox[3] = V15_WZ(_f.bbox[3]); } }
/* ================= v16 卫星实测建筑轮廓数据（47 栋，米制真值） ================= */

export { buildGround };
