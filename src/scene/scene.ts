// @ts-nocheck -- v18 单文件产物按原实现机械拆分，尚未补类型标注；收紧见 docs/tech-debt.md
// 由 v18 单文件产物迁移拆分：scene 模块
import SAT_URI from "../../site/assets/satellite-z18.jpg";
import "./buildings";
import { TR, PI, cam, c, SMALL, clamp } from "./core";
import { BLD, V15_WX, V15_WZ, computeNormals, hooks, reg, C, S } from "./data";
import { buildCampus } from "./buildings";
import { late } from "./late";
import { state } from "./state";

var V15 = { sat: null, grid: null, satOn: false, gridOn: false };
var V15_SAT_URI = SAT_URI;

function v15MakeGrid() {
  var pts = [], step = 50;
  for (var x = -700; x <= 700; x += step) pts.push(x, 0, -345, x, 0, 345);
  for (var z = -350; z <= 350; z += step) pts.push(-695, 0, z, 695, 0, z);
  var geo = new TR.BufferGeometry();
  geo.setAttribute('position', new TR.Float32BufferAttribute(pts, 3));
  var mat = new TR.LineBasicMaterial({ color: 0x35d07f, transparent: true, opacity: 0.36 });
  var l = new TR.LineSegments(geo, mat);
  l.position.y = 0.64;
  l.visible = false;
  l.frustumCulled = false;
  scene.add(l);
  return l;
}

function v15MakeSat() {
  var img = new Image();
  img.onload = function () {
    var cv = document.createElement('canvas');
    cv.width = img.width; cv.height = img.height;
    cv.getContext('2d').drawImage(img, 0, 0);
    var tex = new TR.CanvasTexture(cv);
    if ('colorSpace' in tex && TR.SRGBColorSpace) tex.colorSpace = TR.SRGBColorSpace;
    tex.anisotropy = 4;
    tex.needsUpdate = true;
    var geo = new TR.PlaneGeometry(1389, 689);
    var mat = new TR.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0.80, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });
    var mesh = new TR.Mesh(geo, mat);
    mesh.rotation.x = -PI / 2;
    mesh.position.set(0, 0.58, 0);
    mesh.renderOrder = -2;
    mesh.frustumCulled = false;
    scene.add(mesh);
    V15.sat = mesh;
    if (V15.pendingSat) { V15.satOn = true; mesh.visible = true; V15.pendingSat = false; }
  };
  img.src = V15_SAT_URI;
}

function v15ToggleSat() {
  var btn = document.getElementById('satbtn');
  if (!V15.sat) { v15MakeSat(); if (btn) { btn.textContent = '加载中'; btn.classList.add('on'); } V15.pendingSat = true; return; }
  V15.satOn = !V15.satOn;
  V15.sat.visible = V15.satOn;
  if (btn) { btn.textContent = V15.satOn ? '开' : '关'; btn.classList.toggle('on', V15.satOn); }
}

function v15ToggleGrid() {
  var btn = document.getElementById('gridbtn');
  if (!V15.grid) V15.grid = v15MakeGrid();
  V15.gridOn = !V15.gridOn;
  V15.grid.visible = V15.gridOn;
  if (btn) { btn.textContent = V15.gridOn ? '开' : '关'; btn.classList.toggle('on', V15.gridOn); }
}

function v15ShowCalib() {
  var box = document.getElementById('calibbox');
  if (box) box.style.display = box.style.display === 'block' ? 'none' : 'block';
}

function v15ScaleUpdate() {
  var el = document.querySelector('#scalebar .sb-t');
  var bar = document.querySelector('#scalebar .sb-bar');
  var sub = document.querySelector('#scalebar .sb-sub');
  if (!el || !bar) return;
  var H = (renderer && renderer.domElement ? renderer.domElement.clientHeight : 0) || window.innerHeight;
  var D = Math.max(60, Math.hypot(cam.dist, cam.ty || 0));
  var visH = 2 * D * Math.tan(cam.fov / 2);
  var mPerPx = visH / H;
  var nice = [5, 10, 20, 25, 50, 100, 200, 250, 500], pick = 5;
  for (var i = 0; i < nice.length; i++) { if (nice[i] / mPerPx <= 170) pick = nice[i]; }
  var px = pick / mPerPx;
  el.textContent = pick + ' m';
  bar.style.width = Math.round(px) + 'px';
  if (sub) sub.textContent = (mPerPx * 100).toFixed(1) + ' cm/px';
}

function v15CompassUpdate() {
  var b = document.querySelector('#compass b');
  if (!b) return;
  b.style.transform = 'rotate(' + (-cam.yaw * 180 / PI) + 'deg)';
}

function v15Post() {
  for (var i = 0; i < BLD.length; i++) {
    var b = BLD[i];
    if (b.x != null) b.x = V15_WX(b.x);
    if (b.z != null) b.z = V15_WZ(b.z);
  }
  var b1 = document.getElementById('satbtn');
  var b2 = document.getElementById('gridbtn');
  var b3 = document.getElementById('calibbtn');
  var b4 = document.getElementById('calibx');
  if (b1) b1.onclick = v15ToggleSat;
  if (b2) b2.onclick = v15ToggleGrid;
  if (b3) b3.onclick = v15ShowCalib;
  if (b4) b4.onclick = v15ShowCalib;
  setInterval(function () { v15ScaleUpdate(); v15CompassUpdate(); }, 220);
  v15ScaleUpdate();
  v15CompassUpdate();
  window.V15 = V15;
  window.V15.cam = cam; window.V15.BLD = BLD; window.V15.scene = scene; window.V15.renderer = renderer;
}
function buildAll() {
  if (typeof v15Post === "function") setTimeout(v15Post, 0);
buildCampus();
if (typeof buildDetails === 'function') buildDetails();
if (typeof late.buildV12 === 'function') late.buildV12();
if (typeof late.buildV14Density === 'function') late.buildV14Density();
computeNormals();

}

/* ===================== v6 DETAIL · 真实细节还原层 ===================== */
/* 依据 720yun《荆州理工VR01-22》459 场景 / 52 分组 / 73 处具名点位提取的校园实体：
   6 座天桥、东西宿舍群、内外环路、北区宿舍、
   宿舍空调外机、屋顶设备、雨水管、台阶门头、球场器材、标线、绿篱与配套设施。 */

const DC = {
  ac: [236, 236, 230], acSide: [206, 206, 200], pipe: [196, 192, 182],
  curb: [214, 208, 196], rail: [98, 102, 108], glassB: [162, 190, 206],
  sign: [56, 102, 144], bench: [148, 108, 70], bin: [86, 108, 92],
  bushA: [82, 114, 68], bushB: [102, 132, 82], tank: [186, 190, 192],
  roofDev: [168, 166, 158], hoard: [204, 200, 190]
};

/* 统一薄构件：不参与拾取、无女儿墙 */
const dBox = (cx, cz, w, d, h, y0, col) => hooks.box(cx, cz, w, d, h, y0, col, { par: 0, hull: false });

/* ---------------- 天桥（真实存在 6 座） ---------------- */
function dBridge(cx, cz, len, wid, y, axis) {
  const ax = axis === "x";
  const bx = ax ? len : wid, bz = ax ? wid : len;
  /* 桥面 + 底面反打 */
  dBox(cx, cz, bx, bz, 0.46, y, [203, 199, 191]);
  dBox(cx, cz, bx - 1.0, bz - 1.0, 0.30, y - 0.30, [176, 172, 164]);
  /* 两侧玻璃栏板 + 扶手 */
  for (const k of [-1, 1]) {
    const ox = ax ? 0 : k * (wid / 2 + 0.05), oz = ax ? k * (wid / 2 + 0.05) : 0;
    dBox(cx + ox, cz + oz, ax ? len : 0.13, ax ? 0.13 : len, 1.10, y + 0.46, DC.glassB);
    dBox(cx + ox, cz + oz, ax ? len : 0.20, ax ? 0.20 : len, 0.10, y + 1.56, [232, 232, 228]);
  }
  /* 顶棚 + 立柱 */
  dBox(cx, cz, ax ? len + 1.4 : wid + 1.8, ax ? wid + 1.8 : len + 1.4, 0.26, y + 3.20, [198, 194, 186]);
  const n = Math.max(2, Math.round(len / 7));
  for (let i = 0; i <= n; i++) {
    const t = -len / 2 + (len * i) / n;
    for (const k of [-1, 1]) {
      const ox = ax ? t : k * (wid / 2 - 0.35), oz = ax ? k * (wid / 2 - 0.35) : t;
      dBox(cx + ox, cz + oz, 0.24, 0.24, 2.74, y + 0.46, [214, 210, 202]);
    }
  }
  /* 桥墩：两端落地支撑 */
  for (const s of [-1, 1]) {
    const t = s * (len / 2 - 1.6);
    const ox = ax ? t : 0, oz = ax ? 0 : t;
    dBox(cx + ox, cz + oz, ax ? 1.5 : wid * 0.8, ax ? wid * 0.8 : 1.5, y, 0, [200, 196, 188]);
  }
}

/* ---------------- 屋面设备与女儿墙 ---------------- */
function dRoofs() {
  for (const b of BLD) {
    if (!b.w || !b.d || !b.h) continue;
    if (b.kind === "gate" || b.kind === "pavilion") continue;
    const x = b.x, z = b.z, w = b.w, d = b.d, h = b.h;
    /* 女儿墙 */
    const t = 0.34, ph = (b.kind === "dorm" || b.kind === "teach") ? 1.05 : 0.85;
    dBox(x, z + d / 2 - t / 2, w, t, ph, h, DC.hoard);
    dBox(x, z - d / 2 + t / 2, w, t, ph, h, DC.hoard);
    dBox(x + w / 2 - t / 2, z, t, d - t * 2, ph, h, DC.hoard);
    dBox(x - w / 2 + t / 2, z, t, d - t * 2, ph, h, DC.hoard);
    /* 屋顶楼梯间 / 电梯机房 */
    const sh = b.kind === "dorm" ? 3.0 : 3.4;
    dBox(x - w * 0.18, z - d * 0.14, Math.min(w * 0.22, 9), Math.min(d * 0.30, 8), sh, h, DC.roofDev);
    dBox(x - w * 0.18, z - d * 0.14 + Math.min(d * 0.30, 8) / 2 + 0.42, 2.4, 0.9, 2.1, h, [122, 126, 130]);
    /* 生活水箱（宿舍/食堂），设备机组（教学实训） */
    if (b.kind === "dorm" || b.kind === "canteen") {
      dBox(x + w * 0.22, z + d * 0.10, 4.2, 4.2, 2.6, h, DC.tank);
      dBox(x + w * 0.22, z + d * 0.10, 4.6, 4.6, 0.22, h + 2.6, [166, 170, 174]);
      for (let i = 0; i < 2; i++) dBox(x + w * 0.06 + i * 3.4, z - d * 0.26, 2.6, 2.0, 1.0, h, [184, 186, 188]);
    } else {
      for (let i = 0; i < 3; i++) dBox(x + w * 0.30 - i * 4.6, z + d * 0.16, 3.6, 2.6, 1.15, h, DC.roofDev);
      dBox(x + w * 0.10, z - d * 0.24, 5.2, 3.0, 0.9, h, [182, 184, 186]);
    }
    /* 屋顶避雷/通信杆 */
    dBox(x + w * 0.36, z - d * 0.30, 0.22, 0.22, 4.2, h, [150, 154, 158]);
  }
}

/* ---------------- 立面细节：空调外机 / 雨水管 / 窗台带 ---------------- */
function dFacades() {
  for (const b of BLD) {
    if (!b.w || !b.d || !b.h) continue;
    if (b.kind === "gate" || b.kind === "pavilion") continue;
    const x = b.x, z = b.z, w = b.w, d = b.d, h = b.h;
    const fl = Math.max(3, Math.round(h / 3.6));
    const fh = h / fl;
    /* 空调外机：宿舍南立面（向阳面）每层多台，教学/办公楼少量 */
    if (b.kind === "dorm" || b.kind === "office" || b.kind === "lab") {
      const cols = Math.max(3, Math.floor(w / 5.2));
      for (let f = 1; f < fl; f++) {
        const y = f * fh + 0.55;
        for (let i = 0; i < cols; i++) {
          const px = x - w / 2 + (w * (i + 0.5)) / cols + ((f + i) % 3 - 1) * 0.28;
          if ((f * 7 + i * 3) % 5 === 0) continue;
          const pz = z + d / 2 + 0.34;
          dBox(px, pz, 1.05, 0.66, 0.74, y, DC.ac);
          dBox(px, pz + 0.34, 0.9, 0.05, 0.5, y + 0.1, DC.acSide);
          dBox(px + 1.15, pz - 0.06, 0.10, 0.10, 1.05, y - 0.2, [206, 202, 194]);
        }
      }
    }
    /* 屋面雨水管：四角贴墙竖管 */
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      dBox(x + sx * (w / 2 + 0.11), z + sz * (d / 2 + 0.11), 0.20, 0.20, h, 0, DC.pipe);
    }
    /* 层间窗台带 */
    if (b.kind !== "shop") {
      for (let f = 1; f < fl; f++) {
        dBox(x, z + d / 2 + 0.13, w - 1.6, 0.22, 0.12, f * fh - 0.30, [226, 220, 208]);
      }
    }
    /* 主入口台阶与雨棚支柱 */
    if (b.kind === "teach" || b.kind === "dorm" || b.kind === "hall" || b.kind === "canteen") {
      const sw = Math.min(w * 0.34, 16);
      for (let s = 0; s < 3; s++) {
        dBox(x, z + d / 2 + 3.0 - s * 0.9, sw, 1.0, 0.16 * (s + 1), 0, [218, 212, 200]);
      }
      dBox(x, z + d / 2 + 3.9, sw + 1.2, 0.3, 0.16, 0.48, [206, 200, 188]);
    }
  }
}

/* ---------------- 篮球架 / 球场器材 ---------------- */
function dCourts() {
  const cx = [-176, -138], cz = [192, 226];
  for (const bx of cx) for (const bz of cz) {
    for (const s of [-1, 1]) {
      const px = bx + s * 14.6;
      /* 立柱 + 悬臂 + 篮板 + 篮圈 */
      dBox(px, bz, 0.34, 0.34, 3.35, 0, [96, 100, 106]);
      dBox(px - s * 0.75, bz, 1.6, 0.26, 0.22, 3.02, [104, 108, 114]);
      dBox(px - s * 1.62, bz, 0.14, 1.82, 1.12, 2.62, [236, 236, 232]);
      dBox(px - s * 1.78, bz, 0.52, 0.52, 0.09, 2.68, [214, 96, 54]);
      dBox(px - s * 1.90, bz, 0.26, 0.26, 0.26, 2.42, [230, 230, 226]);
    }
    /* 场边饮水台与坐凳 */
    dBox(bx - 17.4, bz + 12.6, 3.2, 0.7, 0.46, 0, [186, 182, 174]);
    dBox(bx + 17.4, bz - 12.6, 3.2, 0.7, 0.46, 0, [186, 182, 174]);
  }
  /* 篮球场周边围网立柱 */
  for (const bz of cz) {
    for (let i = 0; i <= 12; i++) {
      const px = -196 + i * 9.7;
      if (i % 4 === 0) dBox(px, bz + 13.4, 0.22, 0.22, 3.1, 0, [130, 134, 138]);
    }
  }
}

/* ---------------- 运动场：球门与场边设施 ---------------- */
function dStadium() {
  for (const s of [-1, 1]) {
    const gx = 240 + s * 42;
    for (const k of [-1, 1]) dBox(gx, 250 + k * 3.6, 0.28, 0.28, 2.44, 0, [240, 240, 236]);
    dBox(gx, 250, 0.28, 7.4, 0.28, 2.30, [240, 240, 236]);
    dBox(gx + s * 1.9, 250, 3.9, 7.6, 0.10, -0.02, [232, 232, 228]);
  }
  /* 场边旗帜与广告板 */
  for (let i = 0; i < 8; i++) {
    dBox(142 - 3.6, 200 + i * 12.5, 0.9, 5.6, 1.05, 0.9, [52, 78, 116]);
  }
}

/* ---------------- 停车场：车位线与挡车器 ---------------- */
function dParking() {
  const px = -221, pz = 273;
  const rows = [pz - 24, pz + 2, pz + 26];
  for (const rz of rows) {
    for (let i = 0; i < 11; i++) {
      const x = px - 44 + i * 8.4;
      hooks.line(x, rz - 5.0, x, rz + 5.0, "rgba(246,242,234,0.62)", 0.30, { op: 0.6 });
    }
    hooks.line(px - 44, rz - 5.0, px + 40, rz - 5.0, "rgba(246,242,234,0.50)", 0.26, { op: 0.55 });
    for (let i = 0; i < 11; i++) dBox(px - 40 + i * 8.4, rz + 5.0, 0.9, 0.34, 0.16, 0, [198, 194, 184]);
  }
  /* 车位编号牌与出入口道闸 */
  dBox(px - 50, pz + 2, 0.4, 0.4, 4.6, 0, [150, 154, 158]);
  dBox(px - 50, pz + 2, 3.4, 0.24, 0.9, 4.0, DC.sign);
  dBox(px - 56, pz - 12, 0.5, 0.5, 1.1, 0, [176, 172, 164]);
  dBox(px - 52, pz - 12, 7.4, 0.16, 0.16, 1.0, [214, 96, 58]);
}

/* ---------------- 路网标线：斑马线 / 中线 / 导向 ---------------- */
function dRoadMarks() {
  /* 南门与北门斑马线 */
  for (const zc of [318, -336]) {
    for (let i = 0; i < 9; i++) {
      const x = -16 + i * 4.0;
      hooks.rect(x, zc - 2.6, x + 2.4, zc + 2.6, 0.135, [242, 238, 230], {});
    }
  }
  /* 东西主路斑马线 */
  for (const xc of [-105, 105]) {
    for (let i = 0; i < 7; i++) {
      const z = 150 + i * 3.6;
      hooks.rect(xc - 2.6, z, xc + 2.6, z + 2.2, 0.135, [242, 238, 230], {});
    }
  }
  /* 中轴与环路黄色中线 */
  for (let z = -300; z < 316; z += 14) hooks.line(0, z, 0, z + 7.5, "rgba(232,196,96,0.72)", 0.55, { op: 0.6 });
  for (let x = -340; x < 340; x += 16) {
    hooks.line(x, -326.5, x + 8, -326.5, "rgba(232,196,96,0.62)", 0.5, { op: 0.55 });
    hooks.line(x, 328.5, x + 8, 328.5, "rgba(232,196,96,0.62)", 0.5, { op: 0.55 });
  }
  /* 路缘石：中轴与主环路 */
  for (let z = -320; z < 318; z += 6) {
    dBox(-17.4, z + 3, 0.5, 5.8, 0.18, 0.12, DC.curb);
    dBox(17.4, z + 3, 0.5, 5.8, 0.18, 0.12, DC.curb);
  }
  for (let x = -352; x < 352; x += 6) {
    if (Math.abs(x) < 20) continue;
    dBox(x + 3, -322.6, 5.8, 0.5, 0.18, 0.12, DC.curb);
    dBox(x + 3, 324.6, 5.8, 0.5, 0.18, 0.12, DC.curb);
  }
  /* 井盖与减速带 */
  for (let i = 0; i < 14; i++) {
    const z = -280 + i * 42;
    dBox(9.4 + (i % 2) * 3, z, 0.9, 0.9, 0.06, 0.13, [104, 100, 92]);
  }
  for (const z of [246, -40, -238]) {
    dBox(0, z, 34, 0.9, 0.09, 0.13, [218, 186, 82]);
  }
}

/* ---------------- 绿篱 / 灌木 / 树池 ---------------- */
function dGreen() {
  /* 宿舍区间绿化带 */
  for (const x of [-300, -232]) {
    for (let z = -236; z < -56; z += 34) {
      hooks.poly([[x - 20, z - 4], [x + 20, z - 4], [x + 20, z + 4], [x - 20, z + 4]], 0.16, DC.bushA, {});
      for (let i = 0; i < 5; i++) dBox(x - 16 + i * 8, z, 3.4, 3.0, 1.1 + (i % 3) * 0.2, 0.16, DC.bushB);
    }
  }
  for (const x of [150, 230, 310]) {
    for (let z = -292; z > -340; z -= 26) {
      hooks.poly([[x - 18, z - 3.4], [x + 18, z - 3.4], [x + 18, z + 3.4], [x - 18, z + 3.4]], 0.16, DC.bushA, {});
      dBox(x, z, 30, 2.6, 1.0, 0.16, DC.bushB);
    }
  }
  /* 中轴两侧修剪绿篱分段 */
  for (let z = -40; z < 220; z += 26) {
    if (Math.abs(z - 100) < 60) continue;
    hooks.poly([[-19, z], [-12, z], [-12, z + 12], [-19, z + 12]], 0.17, DC.bushB, {});
    hooks.poly([[12, z], [19, z], [19, z + 12], [12, z + 12]], 0.17, DC.bushB, {});
  }
  /* 行道树与树池 */
  for (let z = -300; z < 300; z += 22) {
    for (const x of [-24, 24]) {
      dBox(x, z, 2.0, 2.0, 0.14, 0.12, [166, 158, 142]);
      hooks.addTree(x, z, 0, 1.05 + ((z / 22) % 2) * 0.12);
    }
  }
  for (let i = 0; i < 26; i++) {
    const x = -388 + i * 15.6;
    hooks.addTree(x, -352 + (i % 3) * 6, i % 2, 1.1);
    hooks.addTree(x, 352 - (i % 3) * 6, (i + 1) % 2, 1.15);
  }
  for (let i = 0; i < 10; i++) {
    hooks.addTree(-368 + (i % 2) * 8, -260 + i * 30, i % 2, 1.2);
    hooks.addTree(368 - (i % 2) * 8, -260 + i * 30, (i + 1) % 2, 1.2);
  }
}

/* ---------------- 配套设施：长椅 / 垃圾桶 / 指示牌 / 车棚 ---------------- */
function dBins() {
  for (let z = -240; z < 300; z += 60) {
    dBox(-20, z, 0.9, 0.9, 1.05, 0, DC.bin);
    dBox(20, z, 0.9, 0.9, 1.05, 0, DC.bin);
  }
  for (let z = -220; z < 280; z += 56) {
    dBox(-26, z, 2.6, 0.62, 0.44, 0.42, DC.bench);
    dBox(-26, z - 0.4, 2.6, 0.16, 0.44, 0.86, DC.bench);
    dBox(26, z, 2.6, 0.62, 0.44, 0.42, DC.bench);
    dBox(26, z - 0.4, 2.6, 0.16, 0.44, 0.86, DC.bench);
  }
  /* 校园指示牌（南门内、北门内、东区路口） */
  const signs = [[-26, 268], [26, 268], [-26, -300], [26, -300], [118, 60], [118, -60]];
  for (const p of signs) {
    dBox(p[0], p[1], 0.26, 0.26, 3.0, 0, [156, 158, 162]);
    dBox(p[0], p[1] - 0.18, 3.2, 0.22, 1.05, 2.1, DC.sign);
    dBox(p[0], p[1] - 0.18, 2.2, 0.20, 0.62, 1.35, [96, 138, 178]);
  }
  /* 自行车棚（宿舍区 3 处） */
  for (const p of [[-268, -300], [190, -320], [22, -296]]) {
    dBox(p[0], p[1], 22, 7.4, 0.22, 2.55, [188, 190, 186]);
    for (let i = -1; i <= 1; i++) dBox(p[0] + i * 9.5, p[1], 0.3, 0.3, 2.55, 0, [156, 158, 162]);
    for (let i = 0; i < 8; i++) dBox(p[0] - 8 + i * 2.3, p[1], 0.9, 1.8, 0.9, 0.14, [96, 104, 116]);
  }
}

/* ---------------- 校门围栏与门禁 ---------------- */
function dGates() {
  /* 南门（学院正大门）两侧围栏 */
  for (const s of [-1, 1]) {
    for (let i = 0; i < 18; i++) {
      const x = s * (36 + i * 3.2);
      dBox(x, 322, 0.18, 0.18, 2.4, 0.1, DC.rail);
      if (i % 4 === 0) dBox(x, 322, 0.42, 0.42, 2.7, 0, [168, 170, 174]);
    }
    dBox(s * 94, 322, 115, 0.12, 0.14, 2.30, DC.rail);
    dBox(s * 94, 322, 115, 0.10, 0.10, 0.75, DC.rail);
  }
  /* 北门两侧围栏 */
  for (const s of [-1, 1]) {
    for (let i = 0; i < 16; i++) {
      const x = s * (36 + i * 3.2);
      dBox(x, -344, 0.18, 0.18, 2.4, 0.1, DC.rail);
    }
    dBox(s * 84, -344, 95, 0.12, 0.14, 2.30, DC.rail);
    dBox(s * 84, -344, 95, 0.10, 0.10, 0.75, DC.rail);
  }
  /* 门禁闸机与门卫室加建 */
  for (const s of [-1, 1]) {
    dBox(s * 9, 328, 1.2, 3.4, 1.1, 0, [202, 206, 210]);
    dBox(s * 9, 328, 0.9, 2.6, 0.1, 1.1, [86, 96, 108]);
  }
}

/* ---------------- 简易楼体（v6 自建，替代模板函数） ---------------- */
function dSimple(n, x, z, w, d, h, wall, roof, fl, desc) {
  const o = reg({ name: n, x: x, z: z, w: w, d: d, h: h, rank: 2, kind: 'hall', desc: desc || '' });
  hooks.box(x, z, w, d, h, 0, wall, { b: o.id, roof: roof, par: 1.0 });
  hooks.box(x, z, w + 1.1, d + 1.1, 0.55, h, roof, { b: o.id, hull: false });
  const step = h / fl;
  for (let f = 0; f < fl; f++) {
    const y = f * step + step * 0.30;
    for (const s of [-1, 1]) {
      hooks.box(x, z + s * (d / 2 + 0.05), w * 0.86, 0.12, step * 0.44, y, DC.glassB, { b: o.id, hull: false, k: 'win', glow: 0.8 });
      hooks.box(x + s * (w / 2 + 0.05), z, 0.12, d * 0.82, step * 0.44, y, DC.glassB, { b: o.id, hull: false, k: 'win', glow: 0.8 });
    }
  }
  hooks.box(x, z + d / 2 + 0.35, 10, 2.2, 0.25, step * 0.78, [198, 194, 186], { b: o.id, hull: false });
  hooks.addLabel(x, h + 2.2, z, n, { size: 12, b: o.id });
  return o;
}

/* ---------------- 补充实体：北区宿舍（官方鸟瞰图未标注，暂按方位命名） ---------------- */
function dRealMissing() {
  dSimple("北区宿舍", 150, -334, 36, 14, 21, C.wall3, C.roof2, 6,
    "六层学生公寓。位于校园北侧边缘，官方鸟瞰图未给出该栋命名，暂按方位命名，待现场核对。");
  /* 湖心亭外围驳岸与木栈道加固（视觉补强） */
  for (const z of [40, 152]) {
    for (let i = 0; i < 8; i++) dBox(-234, z + (z < 100 ? i * 4 : -i * 4), 5.6, 3.6, 0.16, 0.20, [172, 140, 100]);
  }
}

function buildDetails() {
  dRealMissing();
  dBridge(294.5, 112.5, 35, 6.0, 4.6, "z");   /* 信之楼 ↔ 启之楼 */
  dBridge(258, 92.5, 47, 6.0, 4.6, "z");      /* 启之楼 ↔ 艺之楼 */
  dBridge(189, -180, 26, 6.0, 4.6, "x");      /* 光之楼 ↔ 郢之楼 */
  dBridge(188, -105, 22, 5.6, 4.6, "x");      /* 匠之楼 ↔ 巭之楼 */
  dBridge(226, -143, 48, 5.6, 4.6, "z");      /* 郢之楼 ↔ 巭之楼 */
  dRoofs();
  dFacades();
  dCourts();
  dStadium();
  dParking();
  dRoadMarks();
  dGreen();
  dBins();
  dGates();
}
/* ===================== v5 WEBGL · 场景与材质 ===================== */

const s2l = v => (v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4));
const lin = c3 => [s2l(c3[0] / 255), s2l(c3[1] / 255), s2l(c3[2] / 255)];

const scene = new TR.Scene();
const renderer = new TR.WebGLRenderer({ canvas: c, antialias: !SMALL, powerPreference: "high-performance", alpha: false, stencil: false });
renderer.setClearColor(0x0b1420, 1);
renderer.outputColorSpace = TR.SRGBColorSpace;
renderer.toneMapping = TR.NoToneMapping;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = TR.PCFSoftShadowMap;
renderer.shadowMap.autoUpdate = false;

const camera = new TR.PerspectiveCamera(cam.fov * 180 / PI, state.W / state.H, 0.6, 6000);
V15.camera = camera;
camera.rotation.order = "YXZ";

const U = {
  bump: { value: 0.9 },
  night: { value: 0 }, time: { value: 0 },
  sunDir: { value: new TR.Vector3(0, 1, 0) },
  sunCol: { value: new TR.Color(1, 0.97, 0.92) },
  top: { value: new TR.Color(0.16, 0.36, 0.62) },
  mid: { value: new TR.Color(0.52, 0.68, 0.82) },
  hor: { value: new TR.Color(0.82, 0.88, 0.92) },
  fog: { value: new TR.Color(0.78, 0.84, 0.88) },
  cloud: { value: new TR.Color(1, 1, 1) },
  amb: { value: 0.55 }
};

/* ---------- 程序化纹理 ---------- */
function mk(w, h) { const cv = document.createElement("canvas"); cv.width = w; cv.height = h; return cv; }
function texGrass() {
  const N = 512, cv = mk(N, N), x = cv.getContext("2d");
  x.fillStyle = "#9fb884"; x.fillRect(0, 0, N, N);
  for (let i = 0; i < 14000; i++) {
    const px = Math.random() * N, py = Math.random() * N, l = 2 + Math.random() * 5;
    const g = 92 + (Math.random() * 68 | 0);
    x.strokeStyle = "rgba(" + (g * 0.72 | 0) + "," + g + "," + (g * 0.5 | 0) + "," + (0.16 + Math.random() * 0.3) + ")";
    x.lineWidth = 1; x.beginPath(); x.moveTo(px, py); x.lineTo(px + (Math.random() - 0.5) * 3, py - l); x.stroke();
  }
  for (let i = 0; i < 3200; i++) {
    x.fillStyle = "rgba(120,128,86," + (0.10 + Math.random() * 0.2) + ")";
    x.fillRect(Math.random() * N, Math.random() * N, 2, 2);
  }
  for (let i = 0; i < 96; i++) {
    const qx = Math.random() * N, qy = Math.random() * N, qr = 26 + Math.random() * 96;
    const gr = x.createRadialGradient(qx, qy, 0, qx, qy, qr);
    const dark = Math.random() < 0.52;
    gr.addColorStop(0, dark ? "rgba(72,90,54,0.22)" : "rgba(190,200,156,0.17)");
    gr.addColorStop(1, "rgba(0,0,0,0)");
    x.fillStyle = gr; x.beginPath(); x.arc(qx, qy, qr, 0, 6.2832); x.fill();
  }
  for (let i = 0; i < 22; i++) {
    const qx = Math.random() * N, qy = Math.random() * N, qr = 14 + Math.random() * 40;
    const gr = x.createRadialGradient(qx, qy, 0, qx, qy, qr);
    gr.addColorStop(0, "rgba(150,134,96,0.24)");
    gr.addColorStop(1, "rgba(150,134,96,0)");
    x.fillStyle = gr; x.beginPath(); x.arc(qx, qy, qr, 0, 6.2832); x.fill();
  }
  return cv;
}
function texAsphalt() {
  const N = 512, cv = mk(N, N), x = cv.getContext("2d");
  x.fillStyle = "#8d8e91"; x.fillRect(0, 0, N, N);
  for (let i = 0; i < 34000; i++) {
    const g = 90 + (Math.random() * 90 | 0);
    x.fillStyle = "rgba(" + g + "," + g + "," + (g + 3) + "," + (0.08 + Math.random() * 0.35) + ")";
    x.fillRect(Math.random() * N, Math.random() * N, 1 + (Math.random() < 0.16 ? 1 : 0), 1);
  }
  for (let i = 0; i < 26; i++) {
    x.strokeStyle = "rgba(70,72,76,0.10)"; x.lineWidth = 1 + Math.random() * 2;
    const px = Math.random() * N, py = Math.random() * N;
    x.beginPath(); x.moveTo(px, py); x.lineTo(px + (Math.random() - 0.5) * 70, py + (Math.random() - 0.5) * 70); x.stroke();
  }
  return cv;
}
function texPave() {
  const N = 512, cv = mk(N, N), x = cv.getContext("2d");
  x.fillStyle = "#d8d2c4"; x.fillRect(0, 0, N, N);
  const n = 6, s = N / n;
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
    const g = 205 + (Math.random() * 26 | 0);
    x.fillStyle = "rgb(" + g + "," + (g - 6) + "," + (g - 20) + ")";
    x.fillRect(i * s + 2.4, j * s + 2.4, s - 4.8, s - 4.8);
    for (let k = 0; k < 120; k++) {
      x.fillStyle = "rgba(150,142,128," + (0.05 + Math.random() * 0.18) + ")";
      x.fillRect(i * s + Math.random() * s, j * s + Math.random() * s, 1, 1);
    }
  }
  return cv;
}
function texTrack() {
  const N = 512, cv = mk(N, N), x = cv.getContext("2d");
  x.fillStyle = "#b4604c"; x.fillRect(0, 0, N, N);
  for (let i = 0; i < 22000; i++) {
    x.fillStyle = Math.random() < 0.5 ? "rgba(150,70,58,0.32)" : "rgba(214,124,104,0.26)";
    x.fillRect(Math.random() * N, Math.random() * N, 2, 2);
  }
  return cv;
}
function texCourt() {
  const N = 512, cv = mk(N, N), x = cv.getContext("2d");
  x.fillStyle = "#44706a"; x.fillRect(0, 0, N, N);
  for (let i = 0; i < 18000; i++) {
    x.fillStyle = Math.random() < 0.5 ? "rgba(50,92,88,0.3)" : "rgba(96,134,128,0.24)";
    x.fillRect(Math.random() * N, Math.random() * N, 2, 2);
  }
  return cv;
}
function toTex(cv) {
  const t = new TR.CanvasTexture(cv);
  t.wrapS = t.wrapT = TR.RepeatWrapping;
  t.colorSpace = TR.SRGBColorSpace;
  t.anisotropy = renderer.capabilities.getMaxAnisotropy();
  t.generateMipmaps = true;
  t.minFilter = TR.LinearMipmapLinearFilter;
  t.magFilter = TR.LinearFilter;
  t.needsUpdate = true;
  return t;
}
const TEX = {};
scene.fog = new TR.Fog(0xd3dce6, 1500, 5400);
function initTex() {
  TEX.grass = toTex(texGrass());
  TEX.road = toTex(texAsphalt());
  TEX.pave = toTex(texPave());
  TEX.track = toTex(texTrack());
  TEX.court = toTex(texCourt());
}

/* ---------- 面材质 ---------- */
const NOISE_GLSL = [
  "float h21(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123); }",
  "float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);",
  "  return mix(mix(h21(i), h21(i + vec2(1.0, 0.0)), f.x), mix(h21(i + vec2(0.0, 1.0)), h21(i + vec2(1.0, 1.0)), f.x), f.y); }",
  "float n3(vec3 p){ return n2(p.xz) * 0.6 + n2(p.zy + 13.7) * 0.4; }"
].join("\n");

const WINDOW_ROWS = [
  "  // ---- v8 window grid ----",
  "  float v8up = 1.0 - smoothstep(0.55, 0.80, abs(vWN.y));",
  "  float v8wall = step(0.55, WALL) * v8up;",
    "  float v8hz = vWP.x + vWP.z;",
    "  float v8gw = (fwidth(vWP.x) + fwidth(vWP.z)) / 3.40;",
    "  float v8aa = 1.0 - smoothstep(0.30, 0.85, v8gw);",
  "  float v8gx = fract(v8hz / 3.40);",
  "  float v8gy = fract(vWP.y / 3.50);",
  "  float v8cx = floor(v8hz / 3.40);",
  "  float v8cy = floor(vWP.y / 3.50);",
  "  float v8wx = smoothstep(0.150, 0.200, v8gx) * (1.0 - smoothstep(0.800, 0.850, v8gx));",
  "  float v8wy = smoothstep(0.240, 0.300, v8gy) * (1.0 - smoothstep(0.700, 0.760, v8gy));",
  "  float v8win = v8wx * v8wy * v8wall;",
  "  float v8fx = smoothstep(0.108, 0.148, v8gx) * (1.0 - smoothstep(0.852, 0.892, v8gx));",
  "  float v8fy = smoothstep(0.198, 0.238, v8gy) * (1.0 - smoothstep(0.762, 0.802, v8gy));",
  "  float v8frame = clamp(v8fx * v8fy * v8wall - v8win, 0.0, 1.0);",
  "  float v8h = h21(vec2(v8cx * 3.71 + 11.3, v8cy * 7.13 + 4.7));",
  "  vec3 v8glass = mix(vec3(0.088, 0.120, 0.160), vec3(0.30, 0.40, 0.52), 0.30 + 0.30 * v8h);",
    "  diffuseColor.rgb = mix(diffuseColor.rgb, v8glass, v8win * v8aa * 0.94);",
    "  diffuseColor.rgb = mix(diffuseColor.rgb, mix(diffuseColor.rgb, v8glass, 0.36), (1.0 - v8aa) * 0.72);",
    "  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.90, 0.89, 0.86), v8frame * v8aa * 0.60);",
    "  roughnessFactor = mix(roughnessFactor, 0.10, v8win * v8aa);",
  "  vec3 v18V = normalize(cameraPosition - vWP);",
  "  float v18F = pow(1.0 - clamp(abs(dot(v18V, normalize(vWN))), 0.0, 1.0), 3.2);",
  "  totalEmissiveRadiance += vec3(0.24, 0.33, 0.44) * v18F * v8win * v8aa * 0.85;",
    "  metalnessFactor = mix(metalnessFactor, 0.78, v8win * v8aa);",
  "  float v8lit = step(0.34, v8h);",
  "  vec3 v8lamp = mix(vec3(1.0, 0.80, 0.52), vec3(0.90, 0.94, 1.00), step(0.80, v8h));",
    "  totalEmissiveRadiance += v8lamp * v8lit * v8win * v8aa * uNight * (1.6 + 1.2 * fract(v8h * 7.7));",
  "  // ---- v8 roof detail ----",
  "  float v8roof = smoothstep(0.80, 0.94, abs(vWN.y)) * step(0.55, WALL);",
  "  {",
  "    float v8rw = (fwidth(vWP.x) + fwidth(vWP.z)) / 4.20;",
  "    float v8raa = 1.0 - smoothstep(0.30, 0.85, v8rw);",
  "    float rn = n3(vWP * 0.50) * 0.58 + n3(vWP * 2.40) * 0.29 + n3(vWP * 9.0) * (0.13 * v8raa);",
  "    vec3 rc = diffuseColor.rgb * mix(0.78, 1.08, rn);",
  "    float sx2 = abs(fract(vWP.x / 4.20) - 0.5);",
  "    float sz2 = abs(fract(vWP.z / 4.20) - 0.5);",
  "    float seam = smoothstep(0.435, 0.500, max(sx2, sz2)) * 0.24 * v8raa;",
  "    rc *= 1.0 - seam;",
  "    float pr = smoothstep(0.75, 1.0, n2(vWP.xz * 0.9)) * 0.10 * v8raa;",
  "    rc = mix(rc, rc * vec3(0.86, 0.90, 0.92), pr);",
  "    diffuseColor.rgb = mix(diffuseColor.rgb, rc, v8roof);",
  "    roughnessFactor = mix(roughnessFactor, 0.96, v8roof);",
  "  }",
].join("\n");

function faceMat(kind, bias, trans, op) {
  const glass = kind === "win" || kind === "glass";
  const m = new TR.MeshStandardMaterial({
    vertexColors: true,
    roughness: glass ? 0.16 : 0.86,
    metalness: glass ? 0.45 : 0.02,
    side: TR.DoubleSide,
    transparent: !!trans,
    opacity: trans ? op : 1,
    depthWrite: !trans,
    polygonOffset: bias ? true : false,
    polygonOffsetFactor: bias ? -bias * 1.2 : 0,
    polygonOffsetUnits: bias ? -bias * 2.4 : 0
  });
  const wallAmt = glass ? 0.18 : 1.0;
  m.onBeforeCompile = sh => {
    sh.uniforms.uNight = U.night;
    sh.vertexShader = "attribute float aGlow;\nattribute float aAO;\nvarying float vGlow;\nvarying float vAO;\nvarying vec3 vWP;\nvarying vec3 vWN;\n" +
      sh.vertexShader.replace("#include <begin_vertex>",
        "#include <begin_vertex>\n\tvGlow = aGlow;\n\tvAO = aAO;\n\tvWP = (modelMatrix * vec4(position, 1.0)).xyz;\n\tvWN = normalize(mat3(modelMatrix) * normal);");
    sh.fragmentShader = "uniform float uNight;\nvarying float vGlow;\nvarying float vAO;\nvarying vec3 vWP;\nvarying vec3 vWN;\n" +
      NOISE_GLSL + "\n" + sh.fragmentShader.replace("#include <emissivemap_fragment>",
        [
          "#include <emissivemap_fragment>",
          "  float WALL = " + wallAmt.toFixed(2) + ";",
          "  float upMask = 1.0 - smoothstep(0.55, 0.80, abs(vWN.y));",
          "  float wmask = upMask * WALL;",
          "  float grime = n3(vWP * 0.9) * 0.5 + n3(vWP * 3.4) * 0.3 + n3(vWP * 12.0) * 0.2;",
          "  float streak = n2(vec2((vWP.x + vWP.z) * 2.6, vWP.y * 0.10));",
          "  float fl = abs(fract(vWP.y / 3.6) - 0.5) * 2.0;",
          "  float flLine = smoothstep(0.84, 1.0, fl) * 0.13;",
          "  float bkV = abs(fract((vWP.x + vWP.z) / 1.35) - 0.5) * 2.0;",
          "  float bkH = abs(fract(vWP.y / 0.62) - 0.5) * 2.0;",
          "  float bk = smoothstep(0.90, 1.0, max(bkV, bkH)) * 0.18;",
          "  float dirt = mix(0.70, 1.10, grime) * mix(0.86, 1.0, streak) - flLine - bk;",
          "  float damp = mix(0.66, 1.0, smoothstep(0.0, 8.0, vWP.y));",
          "  float rgh = mix(0.70, 1.0, n3(vWP * 2.2)) * mix(0.90, 1.0, n2(vWP.xz * 8.0));",
          "  roughnessFactor *= rgh;",
          "  diffuseColor.rgb *= vAO * mix(1.0, dirt * damp, wmask);",
          "  vec3 wcol = mix(vec3(1.0, 0.86, 0.62), diffuseColor.rgb, 0.30);",
          "  totalEmissiveRadiance += wcol * vGlow * uNight * 6.6;",
          WINDOW_ROWS
        ].join("\n"));
  };
  const wmv6 = glass ? "0.0" : "1.0";
  const bumpChunk = [
    "#include <normal_fragment_maps>",
    "  vec3 nV6 = normalize((viewMatrix * vec4(vWN, 0.0)).xyz);",
    "  float hb = n3(vWP * 3.4) * 0.55 + n3(vWP * 13.0) * 0.30 + n3(vWP * 41.0) * 0.15;",
    "  vec3 ddx6 = dFdx(vWP);",
    "  vec3 ddy6 = dFdy(vWP);",
    "  float hx6 = dFdx(hb);",
    "  float hy6 = dFdy(hb);",
    "  vec3 r1b = cross(ddy6, nV6);",
    "  vec3 r2b = cross(nV6, ddx6);",
    "  float det6 = dot(ddx6, r1b);",
    "  vec3 grad6 = sign(det6) * (hx6 * r1b + hy6 * r2b);",
    "  normal = normalize(abs(det6) * nV6 - grad6 * uBump * " + wmv6 + ");"
  ].join("\n");
  m.extensions = { derivatives: true };
  const oldCompile = m.onBeforeCompile;
  m.onBeforeCompile = sh => {
    oldCompile(sh);
    sh.uniforms.uBump = U.bump;
    sh.fragmentShader = sh.fragmentShader
      .replace("#include <normal_fragment_maps>", bumpChunk)
      .replace("uniform float uNight;", "uniform float uNight;\nuniform float uBump;");
  };
  m.customProgramCacheKey = () => "f" + kind + bias + (trans ? "t" : "o");
  return m;
}

/* ---------- faces → mesh ---------- */
const faceMeshes = [];
function buildFaceMeshes() {
  const groups = new Map();
  for (let fi = 0; fi < S.faces.length; fi++) {
    const f = S.faces[fi], v = f.v, cnt = v.length / 3;
    if (cnt < 3) continue;
    const trans = f.op < 0.999;
    const key = f.k + "|" + (trans ? "t" + Math.round(f.op * 10) : "o") + "|" + f.bias + "|" + (f.glow > 0 ? "g" : "n");
    let g = groups.get(key);
    if (!g) { g = { k: f.k, trans: trans, op: f.op, bias: f.bias, pos: [], nrm: [], col: [], glow: [], ao: [], idx: [], n: 0 }; groups.set(key, g); }
    let nx = 0, ny = 1, nz = 0;
    if (f.n) { nx = f.n[0]; ny = f.n[1]; nz = f.n[2]; }
    else {
      const ax = v[3] - v[0], ay = v[4] - v[1], az = v[5] - v[2];
      const bx = v[6] - v[0], by = v[7] - v[1], bz = v[8] - v[2];
      nx = ay * bz - az * by; ny = az * bx - ax * bz; nz = ax * by - ay * bx;
      const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
    }
    const col = lin(f.c), gl = f.glow || 0;
    for (let i = 0; i < cnt; i++) {
      const x = v[i * 3], y = v[i * 3 + 1], z = v[i * 3 + 2];
      g.pos.push(x, y, z); g.nrm.push(nx, ny, nz);
      g.col.push(col[0], col[1], col[2]);
      g.glow.push(gl);
      g.ao.push(clamp(0.60 + y * 0.062, 0.60, 1.0));
    }
    const b = g.n;
    for (let i = 1; i < cnt - 1; i++) g.idx.push(b, b + i, b + i + 1);
    g.n += cnt;
  }
  groups.forEach(g => {
    const geo = new TR.BufferGeometry();
    geo.setAttribute("position", new TR.Float32BufferAttribute(g.pos, 3));
    geo.setAttribute("normal", new TR.Float32BufferAttribute(g.nrm, 3));
    geo.setAttribute("color", new TR.Float32BufferAttribute(g.col, 3));
    geo.setAttribute("aGlow", new TR.Float32BufferAttribute(g.glow, 1));
    geo.setAttribute("aAO", new TR.Float32BufferAttribute(g.ao, 1));
    geo.setIndex(g.idx);
    geo.computeBoundingSphere();
    const mesh = new TR.Mesh(geo, faceMat(g.k, g.bias, g.trans, g.op));
    mesh.castShadow = true; mesh.receiveShadow = true;
    mesh.matrixAutoUpdate = false;
    scene.add(mesh);
    faceMeshes.push(mesh);
  });
}

/* ---------- 远景底面（避免围合外出现黑色虚空） ---------- */
let basePlane = null;
function buildBasePlane() {
  const geo = new TR.PlaneGeometry(12000, 12000, 1, 1);
  geo.rotateX(-PI / 2);
  const mat = new TR.MeshStandardMaterial({ color: 0x55663f, roughness: 1.0, metalness: 0.0 });
  mat.onBeforeCompile = sh => {
    sh.vertexShader = "varying vec3 vWP;\n" + sh.vertexShader.replace("#include <begin_vertex>",
      "#include <begin_vertex>\n\tvWP = (modelMatrix * vec4(position, 1.0)).xyz;");
    sh.fragmentShader = "varying vec3 vWP;\n" + NOISE_GLSL + "\n" + sh.fragmentShader.replace("#include <map_fragment>",
      ["#include <map_fragment>",
       "  float gv = n2(vWP.xz * 0.045) * 0.5 + n2(vWP.xz * 0.6) * 0.3 + n2(vWP.xz * 6.0) * 0.2;",
       "  diffuseColor.rgb *= mix(0.72, 1.24, gv);"].join("\n"));
  };
  basePlane = new TR.Mesh(geo, mat);
  basePlane.position.y = -1.2;
  basePlane.receiveShadow = false;
  basePlane.matrixAutoUpdate = false;
  basePlane.updateMatrix();
  scene.add(basePlane);
  return basePlane;
}

/* ---------- 地面 ---------- */
const PAL = [
  { n: "grass", c: [112, 142, 88], t: "grass", rep: 0.175, rough: 0.95 },
  { n: "grass2", c: [98, 128, 78], t: "grass", rep: 0.175, rough: 0.95 },
  { n: "road", c: [102, 103, 106], t: "road", rep: 0.115, rough: 0.72 },
  { n: "pave", c: [206, 205, 198], t: "pave", rep: 0.34, rough: 0.70 },
  { n: "pave2", c: [190, 190, 184], t: "pave", rep: 0.34, rough: 0.70 },
  { n: "track", c: [180, 96, 76], t: "track", rep: 0.26, rough: 0.85 },
  { n: "court", c: [68, 100, 96], t: "court", rep: 0.26, rough: 0.70 }
];
function palOf(c3) {
  let best = null, bd = 1e9;
  for (const p of PAL) {
    const d = (p.c[0] - c3[0]) ** 2 + (p.c[1] - c3[1]) ** 2 + (p.c[2] - c3[2]) ** 2;
    if (d < bd) { bd = d; best = p; }
  }
  return bd < 5200 ? best : null;
}
const waterPolys = [], flatMeshes = [];
function buildFlatMeshes() {
  const groups = new Map();
  for (const p of S.flat) {
    const v = p.v, cnt = v.length / 3;
    if (cnt < 3) continue;
    const c3 = p.c;
    if (Math.abs(c3[0] - 58) < 14 && Math.abs(c3[1] - 108) < 16 && Math.abs(c3[2] - 116) < 16) { waterPolys.push(p); continue; }
    const pal = palOf(c3);
    const yb = Math.round((v[1] || 0) * 200);
    const key = (pal ? pal.n : "plain") + "|" + yb;
    let g = groups.get(key);
    if (!g) { g = { pal: pal, yb: yb, pos: [], nrm: [], col: [], uv: [], idx: [], n: 0 }; groups.set(key, g); }
    const col = lin(c3), rp = pal ? pal.rep : 0.05;
    for (let i = 0; i < cnt; i++) {
      const x = v[i * 3], y = v[i * 3 + 1], z = v[i * 3 + 2];
      g.pos.push(x, y, z); g.nrm.push(0, 1, 0);
      g.col.push(col[0] * 1.18, col[1] * 1.18, col[2] * 1.18);
      g.uv.push(x * rp, z * rp);
    }
    const b = g.n;
    for (let i = 1; i < cnt - 1; i++) g.idx.push(b, b + i, b + i + 1);
    g.n += cnt;
  }
  groups.forEach(g => {
    const geo = new TR.BufferGeometry();
    geo.setAttribute("position", new TR.Float32BufferAttribute(g.pos, 3));
    geo.setAttribute("normal", new TR.Float32BufferAttribute(g.nrm, 3));
    geo.setAttribute("color", new TR.Float32BufferAttribute(g.col, 3));
    geo.setAttribute("uv", new TR.Float32BufferAttribute(g.uv, 2));
    geo.setIndex(g.idx);
    geo.computeBoundingSphere();
    const mat = new TR.MeshStandardMaterial({
      vertexColors: true,
      map: g.pal && TEX[g.pal.t] ? TEX[g.pal.t] : null,
      roughness: g.pal ? g.pal.rough : 0.9,
      metalness: 0.0, side: TR.DoubleSide,
      polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -g.yb
    });
    const gAmt = g.pal && (g.pal.n === "grass" || g.pal.n === "grass2") ? 1.0 : 0.55;
    mat.onBeforeCompile = sh => {
      sh.vertexShader = "varying vec3 vWP;\n" + sh.vertexShader.replace("#include <begin_vertex>",
        "#include <begin_vertex>\n\tvWP = (modelMatrix * vec4(position, 1.0)).xyz;");
      sh.fragmentShader = "varying vec3 vWP;\n" + NOISE_GLSL + "\n" + sh.fragmentShader.replace("#include <map_fragment>",
        [
          "#include <map_fragment>",
          "  float gv = n2(vWP.xz * 5.0) * 0.40 + n2(vWP.xz * 21.0) * 0.34 + n2(vWP.xz * 74.0) * 0.26;",
          "  diffuseColor.rgb *= mix(1.0, mix(0.68, 1.20, gv), " + gAmt.toFixed(2) + ");",
          "  diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * diffuseColor.rgb * 1.35, 0.22);"
        ].join("\n"));
    };
    mat.customProgramCacheKey = () => "g" + (g.pal ? g.pal.n : "plain");
    const mesh = new TR.Mesh(geo, mat);
    mesh.receiveShadow = true; mesh.matrixAutoUpdate = false;
    scene.add(mesh); flatMeshes.push(mesh);
  });
}

/* ---------- 地面标线 ---------- */
function buildLines() {
  const pos = [], col = [], nrm = [], idx = [];
  let n = 0;
  for (const L of S.lines) {
    const ax = L.a[0], az = L.a[1], bx = L.b[0], bz = L.b[1];
    const dx = bx - ax, dz = bz - az, len = Math.hypot(dx, dz) || 1;
    const w = (L.w || 0.5) * 0.5;
    const nx = -dz / len * w, nz = dx / len * w;
    const cc = lin(Array.isArray(L.c) ? L.c : [244, 240, 230]);
    const y = 0.065;
    pos.push(ax - nx, y, az - nz, bx - nx, y, bz - nz, bx + nx, y, bz + nz, ax + nx, y, az + nz);
    for (let i = 0; i < 4; i++) { nrm.push(0, 1, 0); col.push(cc[0], cc[1], cc[2]); }
    idx.push(n, n + 1, n + 2, n, n + 2, n + 3);
    n += 4;
  }
  if (!n) return;
  const geo = new TR.BufferGeometry();
  geo.setAttribute("position", new TR.Float32BufferAttribute(pos, 3));
  geo.setAttribute("normal", new TR.Float32BufferAttribute(nrm, 3));
  geo.setAttribute("color", new TR.Float32BufferAttribute(col, 3));
  geo.setIndex(idx); geo.computeBoundingSphere();
  const mesh = new TR.Mesh(geo, new TR.MeshStandardMaterial({
    vertexColors: true, roughness: 0.8, metalness: 0, side: TR.DoubleSide,
    polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -30
  }));
  mesh.receiveShadow = true; mesh.matrixAutoUpdate = false;
  scene.add(mesh);
}

/* ---------- 水面 ---------- */
function buildWater() {
  if (!waterPolys.length) return;
  const pos = [], idx = [];
  let n = 0;
  for (const p of waterPolys) {
    const v = p.v, cnt = v.length / 3;
    for (let i = 0; i < cnt; i++) pos.push(v[i * 3], v[i * 3 + 1], v[i * 3 + 2]);
    for (let i = 1; i < cnt - 1; i++) idx.push(n, n + i, n + i + 1);
    n += cnt;
  }
  const geo = new TR.BufferGeometry();
  geo.setAttribute("position", new TR.Float32BufferAttribute(pos, 3));
  geo.setIndex(idx); geo.computeVertexNormals();
  const mat = new TR.ShaderMaterial({
    uniforms: { uTime: U.time, uNight: U.night, uSunDir: U.sunDir, uSunCol: U.sunCol, uTop: U.top, uHor: U.hor },
    vertexShader: "varying vec3 vW;\nvoid main(){\n vec4 wp = modelMatrix * vec4(position,1.0);\n vW = wp.xyz;\n gl_Position = projectionMatrix * viewMatrix * wp;\n}",
    fragmentShader: [
      "uniform float uTime; uniform float uNight;",
      "uniform vec3 uSunDir; uniform vec3 uSunCol; uniform vec3 uTop; uniform vec3 uHor;",
      "varying vec3 vW;",
      "void main(){",
      "  vec2 p = vW.xz; float t = uTime;",
      "  float fwx = fwidth(p.x), fwz = fwidth(p.y);",
      "  float d1 = fwx*0.075, d2 = fwz*0.14, d3 = (fwx+fwz)*0.22;",
      "  float wa1 = 1.0 - smoothstep(0.30, 1.10, max(d1,d2));",
      "  float wa2 = 1.0 - smoothstep(0.30, 1.10, d3);",
      "  float wdt = max(max(fwx,fwz), 1e-5);",
      "  vec3 n = normalize(vec3(",
      "    (0.085*sin(p.x*0.075 + t*1.05) + 0.05*sin(p.y*0.13 - t*1.45)) * wa1 + 0.03*sin((p.x+p.y)*0.22 + t*2.1) * wa2,",
      "    1.0,",
      "    (0.085*cos(p.y*0.062 + t*0.85) + 0.05*cos(p.x*0.14 - t*1.2)) * wa1));",
      "  vec3 V = normalize(cameraPosition - vW);",
      "  float fres = pow(1.0 - max(dot(n, V), 0.0), 3.2);",
      "  vec3 R = reflect(-V, n);",
      "  vec3 sky = mix(uHor, uTop, clamp(R.y*0.6 + 0.42, 0.0, 1.0));",
      "  vec3 deep = mix(vec3(0.045,0.115,0.135), vec3(0.02,0.05,0.075), uNight);",
      "  vec3 col = mix(deep, sky, clamp(fres*1.75 + 0.16, 0.0, 1.0));",
      "  float sp = pow(max(dot(R, normalize(uSunDir)), 0.0), 260.0) * 3.4 * (0.45 + 0.55*wa1);",
      "  col += uSunCol * sp * (1.0 - uNight*0.55);",
      "  gl_FragColor = vec4(col, 1.0);",
      "}"
    ].join("\n"),
    side: TR.DoubleSide,
    extensions: { derivatives: true }
  });
  const mesh = new TR.Mesh(geo, mat);
  mesh.matrixAutoUpdate = false;
  scene.add(mesh);
}

/* ---------- 天空 ---------- */
function buildSky() {
  const geo = new TR.SphereGeometry(4200, 40, 24);
  const mat = new TR.ShaderMaterial({
    uniforms: {
      uTop: U.top, uMid: U.mid, uHor: U.hor, uFog: U.fog, uCloud: U.cloud,
      uSunDir: U.sunDir, uSunCol: U.sunCol, uNight: U.night, uTime: U.time
    },
    vertexShader: "varying vec3 vD;\nvoid main(){\n vD = normalize(position);\n gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0);\n}",
    fragmentShader: [
      "uniform vec3 uTop; uniform vec3 uMid; uniform vec3 uHor; uniform vec3 uFog; uniform vec3 uCloud;",
      "uniform vec3 uSunDir; uniform vec3 uSunCol; uniform float uNight; uniform float uTime;",
      "varying vec3 vD;",
      "float hash(vec2 p){ p = fract(p*vec2(123.34, 456.21)); p += dot(p, p+45.32); return fract(p.x*p.y); }",
      "float noise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f);",
      "  float a=hash(i), b=hash(i+vec2(1.,0.)), c=hash(i+vec2(0.,1.)), d=hash(i+vec2(1.,1.));",
      "  return mix(mix(a,b,f.x), mix(c,d,f.x), f.y); }",
    "float fbm(vec2 p){ float s=0.0, a=0.5; for(int i=0;i<5;i++){ s+=a*noise(p); p*=2.03; a*=0.5; } return s; }",
    "float fbm3(vec2 p){ float s=0.0, a=0.5; for(int i=0;i<3;i++){ s+=a*noise(p); p*=2.07; a*=0.5; } return s; }",
      "void main(){",
      "  vec3 d = normalize(vD); float h = d.y;",
      "  vec3 col = mix(uHor, uMid, smoothstep(-0.03, 0.26, h));",
      "  col = mix(col, uTop, smoothstep(0.18, 0.78, h));",
      "  float sd = max(dot(d, normalize(uSunDir)), 0.0);",
      "  col += uSunCol * pow(sd, 1400.0) * 9.0 * (1.0 - uNight*0.9);",
      "  col += uSunCol * pow(sd, 30.0) * 0.30 * (1.0 - uNight*0.75);",
      "  col += uSunCol * pow(sd, 4.0) * 0.045 * (1.0 - uNight*0.7);",
    "  vec2 cp = d.xz * 2.20 / max(abs(d.y) + 0.12, 0.10);",
    "  float cl = fbm3(cp * 0.60 + vec2(uTime*0.004, uTime*0.0022));",
    "  float c2 = fbm3(cp * 1.70 - vec2(uTime*0.007, 0.0));",
    "  float cn = cl*0.72 + c2*0.28;",
    "  float cov = smoothstep(0.395, 0.520, cn) * smoothstep(-0.04, 0.09, h);",
    "  cov *= 0.78 + 0.42 * fbm3(cp * 2.40 + 7.0);",
    "  vec3 cloudCol = mix(vec3(0.95,0.97,1.01), uCloud * 1.06, 0.45);",
    "  cloudCol = mix(cloudCol, uSunCol * 1.12, pow(sd, 6.0) * 0.45);",
    "  cloudCol *= mix(0.70, 1.08, smoothstep(0.30, 0.80, cl));",
    "  cloudCol = mix(cloudCol, cloudCol * 0.42, uNight * 0.80);",
    "  col = mix(col, cloudCol, cov * 0.94);",
      "  float st = hash(floor(d.xz * 640.0 + d.y * 220.0));",
      "  col += vec3(0.85,0.92,1.0) * step(0.9977, st) * uNight * (1.0 - smoothstep(0.0, 0.34, h)) * (1.0 - cov);",
      "  col = mix(col, uFog, smoothstep(0.085, -0.02, h) * 0.9);",
      "  gl_FragColor = vec4(col, 1.0);",
      "}"
    ].join("\n"),
    side: TR.BackSide, depthWrite: false, depthTest: false
  });
  const sky = new TR.Mesh(geo, mat);
  sky.renderOrder = -10;
  sky.frustumCulled = false;
  scene.add(sky);
}
/* ===================== v5 WEBGL · 树木 / 灯 / 光照 / 标签 ===================== */

export { V15, V15_SAT_URI, v15MakeGrid, v15MakeSat, v15ToggleSat, v15ToggleGrid, v15ShowCalib, v15ScaleUpdate, v15CompassUpdate, v15Post, buildAll, DC, dBox, dBridge, dRoofs, dFacades, dCourts, dStadium, dParking, dRoadMarks, dGreen, dBins, dGates, dSimple, dRealMissing, buildDetails, s2l, lin, scene, renderer, camera, U, mk, texGrass, texAsphalt, texPave, texTrack, texCourt, toTex, TEX, initTex, NOISE_GLSL, WINDOW_ROWS, faceMat, faceMeshes, buildFaceMeshes, basePlane, buildBasePlane, PAL, palOf, waterPolys, flatMeshes, buildFlatMeshes, buildLines, buildWater, buildSky };
