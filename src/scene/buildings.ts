// @ts-nocheck -- v18 单文件产物按原实现机械拆分，尚未补类型标注；收紧见 docs/tech-debt.md
// 由 v18 单文件产物迁移拆分：buildings 模块
import "./ground";
import { C, reg, hooks, addFace, S } from "./data";
import { TAU } from "./core";
import { buildGround } from "./ground";

const SAT_BLD=[
  {n:'凌云楼',x:-70.6,z:-246.0,w:111.8,d:50.0,t:-1.0,k:'teach',h:23},
  {n:'西区附属用房',x:-620.8,z:-183.4,w:40.7,d:11.5,t:-1.4,k:'shop',h:15},
  {n:'道之楼二段',x:58.0,z:-198.1,w:44.2,d:23.7,t:0.0,k:'teach',h:20},
  {n:'北区附属用房',x:-317.4,z:-99.6,w:52.7,d:9.6,t:-2.0,k:'shop',h:15},
  {n:'北区教学楼',x:-233.7,z:-90.9,w:63.3,d:16.7,t:-1.4,k:'teach',h:20},
  {n:'道之楼',x:-135.3,z:-99.2,w:61.3,d:41.9,t:-0.9,k:'teach',h:21},
  {n:'光之楼',x:140.7,z:-104.4,w:61.2,d:42.2,t:0.0,k:'teach',h:21},
  {n:'和之楼',x:160.0,z:-62.0,w:38.1,d:25.9,t:-1.8,k:'hall',h:18},
  {n:'匠之楼',x:354.0,z:-95.7,w:38.1,d:20.6,t:0.0,k:'teach',h:18},
  {n:'巭之楼',x:383.3,z:-118.8,w:80.5,d:22.6,t:-1.1,k:'teach',h:21},
  {n:'郢之楼',x:396.7,z:-98.0,w:47.3,d:9.8,t:0.0,k:'shop',h:15},
  {n:'德之楼B座',x:518.1,z:-122.1,w:59.9,d:20.6,t:-1.0,k:'teach',h:20},
  {n:'西北教学楼',x:-314.9,z:-34.7,w:50.4,d:40.6,t:0.0,k:'teach',h:21},
  {n:'中心教学楼',x:-171.8,z:-63.3,w:25.7,d:23.7,t:0.0,k:'dorm',h:21},
  {n:'思齐楼',x:-158.7,z:-27.5,w:49.9,d:20.1,t:0.0,k:'dorm',h:21},
  {n:'数之楼',x:-53.8,z:-27.0,w:60.2,d:50.9,t:0.0,k:'teach',h:23},
  {n:'行之楼B座',x:404.3,z:-38.0,w:60.8,d:20.4,t:-1.0,k:'teach',h:20},
  {n:'廉之楼B座',x:444.8,z:-66.0,w:42.7,d:21.1,t:0.0,k:'teach',h:18},
  {n:'艺之楼',x:477.7,z:-48.4,w:22.6,d:22.1,t:0.0,k:'shop',h:15},
  {n:'静雅楼',x:509.4,z:-52.0,w:40.1,d:39.1,t:0.0,k:'teach',h:20},
  {n:'飨之楼',x:-268.1,z:7.7,w:43.2,d:13.4,t:0.0,k:'canteen',h:15},
  {n:'蘅芷楼',x:-108.3,z:10.5,w:37.6,d:11.8,t:0.0,k:'shop',h:15},
  {n:'廉之楼A座',x:92.8,z:4.3,w:36.7,d:18.7,t:-1.4,k:'teach',h:18},
  {n:'膳之楼',x:527.6,z:10.9,w:114.1,d:33.0,t:-1.1,k:'canteen',h:15},
  {n:'信之楼',x:557.5,z:-19.0,w:59.2,d:23.6,t:-0.6,k:'teach',h:20},
  {n:'实训用房',x:-620.6,z:26.4,w:130.1,d:22.7,t:5.9,k:'teach',h:23},
  {n:'西南教学楼',x:-344.9,z:48.4,w:26.9,d:21.1,t:0.0,k:'dorm',h:21},
  {n:'兰蕙楼',x:-60.0,z:29.3,w:41.2,d:30.4,t:0.0,k:'dorm',h:21},
  {n:'瑾瑜楼',x:611.5,z:62.0,w:113.7,d:20.1,t:0.0,k:'teach',h:21},
  {n:'文体活动中心',x:-390.0,z:108.1,w:39.9,d:14.1,t:-1.5,k:'shop',h:15},
  {n:'德馨楼',x:-68.7,z:94.2,w:100.3,d:17.5,t:0.0,k:'teach',h:21},
  {n:'育之楼',x:-59.3,z:113.7,w:73.2,d:18.9,t:-1.1,k:'teach',h:20},
  {n:'活动用房',x:72.0,z:117.6,w:74.1,d:31.4,t:0.0,k:'hall',h:18},
  {n:'体育馆训练馆',x:-557.2,z:146.1,w:51.4,d:31.9,t:0.0,k:'teach',h:21},
  {n:'博之楼A座',x:351.7,z:159.5,w:37.6,d:19.6,t:0.0,k:'teach',h:18},
  {n:'器械房',x:-554.4,z:187.8,w:29.3,d:14.4,t:0.0,k:'shop',h:15},
  {n:'体育馆',x:-422.4,z:189.1,w:42.2,d:23.2,t:0.0,k:'teach',h:18},
  {n:'后勤服务楼',x:-248.2,z:218.4,w:26.2,d:23.2,t:0.0,k:'shop',h:15},
  {n:'清芬楼',x:-112.3,z:211.4,w:40.2,d:17.2,t:-1.0,k:'dorm',h:21},
  {n:'德之楼A座',x:-57.6,z:179.2,w:74.0,d:19.9,t:-0.6,k:'teach',h:20},
  {n:'行之楼A座',x:73.6,z:180.6,w:74.1,d:27.8,t:0.0,k:'teach',h:21},
  {n:'毓秀楼',x:128.6,z:207.2,w:46.3,d:17.4,t:-0.9,k:'dorm',h:21},
  {n:'博之楼B座',x:342.4,z:212.5,w:23.7,d:22.1,t:0.0,k:'shop',h:15},
  {n:'启之楼',x:380.0,z:211.7,w:35.5,d:24.2,t:0.0,k:'teach',h:18},
  {n:'南看台附属房',x:-500.9,z:236.2,w:29.3,d:14.4,t:0.0,k:'shop',h:15},
  {n:'南侧服务房',x:-375.6,z:233.8,w:35.0,d:14.9,t:0.0,k:'shop',h:15},
  {n:'韵之楼',x:-290.9,z:232.3,w:34.5,d:14.9,t:0.0,k:'shop',h:15},
];

function lookOf(k) {
if (k === 'dorm') return { wall: C.wall3, balcony: true, band: [232, 222, 206], roof: C.roof2 };
if (k === 'canteen') return { wall: C.wall2, style: 'ribbon', glass: C.glass2, mull: C.band, band: C.red, base: 1.5, doorW: 16 };
if (k === 'shop' || k === 'lab') return { wall: C.wall3, style: 'ribbon', band: C.red, base: 1.3 };
if (k === 'hall') return { wall: C.wall, style: 'ribbon', glass: C.glass2, mull: C.band };
if (k === 'club') return { wall: C.wall, style: 'ribbon', glass: C.glass2, mull: C.band, roof: C.red2, base: 1.4 };
if (k === 'office') return { wall: C.wall };
return { wall: C.wall };
}
function descOf(n, k) {
const m = { teach: '教学实训楼。', lab: '实训楼，机房与项目工作室为主。', dorm: '学生公寓，六层，南向阳台与集中洗衣房。',
canteen: '食堂，一层档口快餐、二层风味餐厅。', hall: '多功能活动与会堂。', shop: '实训车间，大跨空间。',
office: '办公与教研室。', club: '社团活动与排练用房。', gate: '校园出入口。', pavilion: '景观亭。' };
/* v18：官方鸟瞰图命名归属（学院 / 舍号 / 功能），仅用于信息面板，不改动几何 */
const OFFICIAL = {
'启之楼': '初等教育学院', '数之楼': '软件工程学院', '信之楼': '商学院', '艺之楼': '文化创意学院',
'博之楼A座': '图书馆', '博之楼B座': '图书馆 · 通识与外语教学', '育之楼': '学前教育学院',
'匠之楼': '建筑与环境工程学院', '光之楼': '光电与无人机学院', '巭之楼': '智能制造学院',
'韵之楼': '艺体教育学院', '道之楼': '公共教学楼', '道之楼二段': '公共教学楼 · 二段',
'和之楼': '大学生活动中心', '膳之楼': '东食堂', '飨之楼': '西食堂',
'兰蕙楼': '东一舍', '毓秀楼': '东二舍', '静雅楼': '东三舍', '德馨楼': '东四舍',
'清芬楼': '东五舍', '瑾瑜楼': '东六舍', '蘅芷楼': '西四舍', '思齐楼': '西七舍', '凌云楼': '西八舍',
'学院大门': '校园南门 · 仪式主轴起点'
};
return n + '。' + (OFFICIAL[n] ? '【' + OFFICIAL[n] + '】' : '') + (m[k] || '校园建筑。') + '轮廓与位置按高德 z18 卫星实测重排。';
}

function buildStructures() {
/* ================= 南门 · 学院大门（实测 z=244.6） ================= */
const GX = 10, GZ = 244.6;
const gate = reg({ name: '学院大门', x: GX, z: GZ, w: 96, d: 14, h: 11.4, rank: 1, kind: 'gate', desc: '新校区南门。对称门房、宽幅门楣，主轴由此向北贯通全校，是仪式主轴起点。' });
for (const s of [-1, 1]) {
hooks.box(GX + s * 31, GZ, 9, 10, 9.4, 0, C.stone, { b: gate.id, par: 0.7, roof: C.roof2 });
hooks.box(GX + s * 31, GZ, 6.2, 7.2, 1.6, 9.4, C.red, { b: gate.id, par: 0, hull: false });
hooks.box(GX + s * 46, GZ - 6, 12, 9, 4.2, 0, C.wall, { b: gate.id, par: 0.5, roof: C.roof2 });
hooks.box(GX + s * 46, GZ - 10.8, 11.2, 0.5, 2.0, 1.7, C.glass, { b: gate.id, par: 0, hull: false, k: 'win', glow: 0.85 });
}
hooks.box(GX, GZ, 56, 3.6, 2.3, 8.3, C.wall, { b: gate.id, par: 0.28, roof: C.roof2, hull: false, base: 0 });
hooks.box(GX, GZ, 57, 4.4, 0.38, 10.8, C.red, { b: gate.id, par: 0, hull: false });
hooks.box(GX, GZ, 58, 1.2, 0.5, 11.35, C.band, { b: gate.id, par: 0, hull: false });
hooks.addLabel(GX, 14.2, GZ, '学院大门', { size: 13, b: gate.id });

/* ================= 通用楼栋模板（支持朝向旋转 t） ================= */
function T(n, x, z, w, d, h, kind, desc, opt) {
opt = opt || {};
const th = (opt.t || 0) * Math.PI / 180, cs = Math.cos(th), sn = Math.sin(th);
const o = reg({ name: n, x: x, z: z, w: w, d: d, h: h, rank: opt.r || 2, kind: kind, desc: desc || '' });
const fl = opt.fl || Math.max(3, Math.round(h / 3.6));
const bx = { b: o.id, t: opt.t || 0, floors: fl, m: opt.m || 1.8, bay: opt.bay || 3.2, gap: 1.1, par: opt.par == null ? 1.0 : opt.par,
door: opt.door || 's', doorW: opt.doorW || Math.min(w * 0.3, 16), bandC: opt.band || C.band, units: w > 64 ? 2 : 1,
roof: opt.roof || C.roof, base: opt.base || 0 };
if (opt.style) bx.style = opt.style;
if (opt.glass) bx.glass = opt.glass;
if (opt.mull) bx.mull = opt.mull;
if (opt.bh != null) bx.bh = opt.bh;
hooks.box(x, z, w, d, h, 0, opt.wall || C.wall, bx);
if (opt.canopy !== false) {
const cy = d / 2 + 1.3;
hooks.box(x - cy * sn, z + cy * cs, Math.min(w * 0.44, 26), 3.0, 0.4, 4.6, C.roof2, { b: o.id, par: 0, hull: false, t: opt.t || 0 });
}
if (opt.balcony) {
const cy = d / 2 - 0.7;
for (let f = 1; f < fl; f++) hooks.box(x - cy * sn, z + cy * cs, w - 3, 1.3, 0.26, f * (h / fl) - 0.35, C.band, { b: o.id, par: 0, hull: false, t: opt.t || 0 });
}
hooks.addLabel(x, h + 12, z, n, { size: opt.sz || 10, b: o.id });
return o;
}

/* ================= v16：按卫星实测 47 栋布置 ================= */
for (let i = 0; i < SAT_BLD.length; i++) {
const b = SAT_BLD[i];
const o = lookOf(b.k);
const _o17 = T(b.n, b.x, b.z, b.w, b.d, b.h, b.k, descOf(b.n, b.k),
{ t: b.t, wall: o.wall, style: o.style, glass: o.glass, mull: o.mull, band: o.band, roof: o.roof, base: o.base, balcony: o.balcony, doorW: o.doorW, sz: b.w > 70 ? 12 : 10 });
/* v18 屋顶加建：女儿墙压边 + 屋顶设备箱，打破同型复制的呆板感 */
if (b.h >= 9 && b.w >= 12 && b.d >= 12) {
const _th = (b.t || 0) * Math.PI / 180, _cs = Math.cos(_th), _sn = Math.sin(_th);
hooks.box(b.x, b.z, b.w + 0.7, b.d + 0.7, 0.6, b.h, [212, 209, 202], { b: _o17.id, par: 0, hull: false, t: b.t || 0 });
const _nEq = 1 + ((i * 7) % 3 === 0 ? 1 : 0);
for (let _q = 0; _q < _nEq; _q++) {
const _s1 = ((i * 37 + _q * 61) % 97) / 97, _s2 = ((i * 53 + _q * 29) % 89) / 89;
const _lx = (_s1 - 0.5) * b.w * 0.5, _lz = (_s2 - 0.5) * b.d * 0.5;
const _px = b.x + _lx * _cs - _lz * _sn, _pz = b.z + _lx * _sn + _lz * _cs;
const _ew = 2.2 + _s1 * 1.8, _ed = 1.8 + _s2 * 1.6, _eh = 1.0 + _s2 * 1.4;
hooks.box(_px, _pz, _ew, _ed, _eh, b.h + 0.6, [190, 192, 194], { b: _o17.id, par: 0, hull: false, t: b.t || 0 });
}
}
}

/* ================= 北门（实测 z=-300） ================= */
const ngate = reg({ name: '学校北门', x: 10, z: -300, w: 56, d: 12, h: 9, rank: 2, kind: 'gate', desc: '北门。主轴北端出入口，与南门遥相呼应。' });
for (const s of [-1, 1]) {
hooks.box(10 + s * 22, -300, 7, 8, 7.4, 0, C.stone, { b: ngate.id, par: 0.6, roof: C.roof2 });
hooks.box(10 + s * 34, -296, 10, 8, 3.6, 0, C.wall, { b: ngate.id, par: 0.4, roof: C.roof2 });
}
hooks.box(10, -300, 36, 3.2, 1.8, 6.6, C.wall, { b: ngate.id, par: 0.24, roof: C.roof2, hull: false, base: 0 });
hooks.addLabel(10, 12.4, -300, '学校北门', { size: 11, b: ngate.id });

/* ================= 湖心亭（中央景观水景 x=-150,z=150） ================= */
const PX = -150, PZ = 150;
const pav = reg({ name: '湖心亭', x: PX, z: PZ, w: 15, d: 15, h: 10, rank: 3, kind: 'pavilion', desc: '六柱攒尖亭，位于中央景观水景中心。' });
for (let i = 0; i < 6; i++) {
const a = TAU * i / 6 + 0.26;
hooks.box(PX + Math.cos(a) * 5.2, PZ + Math.sin(a) * 5.2, 0.55, 0.55, 5.2, 0.44, C.wood, { par: 0, hull: false, b: pav.id });
}
for (let i = 0; i < 6; i++) {
const a0 = TAU * i / 6 + 0.26, a1 = TAU * (i + 1) / 6 + 0.26;
const p0 = [PX + Math.cos(a0) * 7.6, PZ + Math.sin(a0) * 7.6];
const p1 = [PX + Math.cos(a1) * 7.6, PZ + Math.sin(a1) * 7.6];
const nx = Math.cos((a0 + a1) / 2), nz = Math.sin((a0 + a1) / 2);
addFace([p0[0], 5.6, p0[1], p1[0], 5.6, p1[1], PX, 10.6, PZ], [126, 68, 56], { n: [nx * 0.62, 0.78, nz * 0.62], b: pav.id, bias: 2 });
}

/* ================= 校前旗杆与灯柱 ================= */
for (let i = 0; i < 3; i++) {
hooks.box(GX - 42 + i * 1.6, 268 - i * 1.4, 1.5, 1.5, 5.5 + i * 2, 0, [178, 142, 96], { par: 0, hull: false });
hooks.box(GX + 42 - i * 1.6, 268 - i * 1.4, 1.5, 1.5, 5.5 + i * 2, 0, [178, 142, 96], { par: 0, hull: false });
}

/* ================= 远山树带 ================= */
for (let i = 0; i < 30; i++) {
const x = -620 + i * 43 + (i % 3) * 9;
hooks.addTree(x, -640 - (i % 4) * 22, i % 2 ? 1 : 0, 2.1 + (i % 3) * 0.25);
}

/* ================= 场地标签 ================= */
hooks.addLabel(GX, 6, 200, '理工大道', { size: 10 });
/* v18：外围道路命名（依官方鸟瞰图，外围路只做贴地文字标注，不新增路面几何） */
hooks.addLabel(-150, 6, -354, '教院路', { size: 11 });
hooks.addLabel(-470, 6, -348, '鲁班路', { size: 11 });
hooks.addLabel(470, 6, -312, '墨子路', { size: 11 });
hooks.addLabel(-460, 6, 350, '沙大路', { size: 11 });
hooks.addLabel(4, 6, 356, '电大路', { size: 11 });
hooks.addLabel(468, 6, 350, '建工路', { size: 11 });
hooks.addLabel(-409, 9, -28, '田径场', { size: 11 });
hooks.addLabel(-560, 6, -60, '球类运动区', { size: 10 });
hooks.addLabel(-188, 6, -292, '西北球场', { size: 9 });
hooks.addLabel(210, 6, 300, '停车场', { size: 9 });
hooks.addLabel(PX, 6, PZ, '景观水景', { size: 9 });
}
function buildCampus() {
buildGround();
buildStructures();
hooks.box(0, 276, 0.5, 0.5, 26, 0, [214, 210, 200], { par: 0, hull: false });
S.flags = [[0, 276, 26]];

}

/* ===================== v15 尺度校准运行时 ===================== */

export { SAT_BLD, lookOf, descOf, buildStructures, buildCampus };
