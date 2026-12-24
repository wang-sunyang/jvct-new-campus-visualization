// @ts-nocheck -- v18 单文件产物按原实现机械拆分，尚未补类型标注；收紧见 docs/tech-debt.md
// 由 v18 单文件产物迁移拆分：props 模块
import "./scene";
import { TR, PI, SMALL, lerp, clamp, $, WK, cam } from "./core";
import { scene, mk, U, faceMeshes, flatMeshes, renderer, camera, dBox } from "./scene";
import { S, BLD, hooks } from "./data";
import { state } from "./state";
import { late } from "./late";

const group = new TR.Group();
scene.add(group);

/* ---------- 树 ---------- */
let trunkIM = null, crownIMs = [], treeTotal = 0;
function buildTrees() {
  const ts = S.trees || [];
  treeTotal = ts.length;
  if (!treeTotal) return;
  const trunkGeo = new TR.CylinderGeometry(0.26, 0.46, 3.6, 6, 1);
  trunkGeo.translate(0, 1.8, 0);
  const trunkMat = new TR.MeshStandardMaterial({ color: 0x6a4c34, roughness: 0.95, metalness: 0 });
  trunkIM = new TR.InstancedMesh(trunkGeo, trunkMat, treeTotal);
  trunkIM.castShadow = true; trunkIM.receiveShadow = true;

  const byK = new Map();
  for (const t of ts) {
    const k = t.k | 0;
    if (!byK.has(k)) byK.set(k, []);
    byK.get(k).push(t);
  }
  const dummy = new TR.Object3D();
  const crownPerturb = (g, amp) => {
    const a = g.attributes.position;
    for (let i = 0; i < a.count; i++) {
      const x = a.getX(i), y = a.getY(i), z = a.getZ(i);
      const k = 1 + (Math.sin(x * 2.7 + y * 1.9 + z * 3.1) * 0.55 +
                     Math.sin(x * 6.1 - y * 4.3 + z * 5.7) * 0.45) * amp;
      a.setXYZ(i, x * k, y * k, z * k);
    }
    a.needsUpdate = true;
    g.computeVertexNormals();
    return g;
  };
  const STYLE = {
    0: { g: crownPerturb(new TR.SphereGeometry(2.35, 7, 5), 0.16), c: 0x4f7a42, sy: 0.92, y: 4.5 },
    1: { g: new TR.ConeGeometry(2.15, 7.0, 9, 2), c: 0x3d6a3c, sy: 1.0, y: 5.4 },
    2: { g: crownPerturb(new TR.SphereGeometry(2.05, 7, 5), 0.18), c: 0xd8a2b4, sy: 0.88, y: 4.3 },
    3: { g: crownPerturb(new TR.SphereGeometry(2.9, 7, 5), 0.14), c: 0x86a44e, sy: 0.62, y: 4.1 }
  };
  let ti = 0;
  for (const t of ts) {
    dummy.position.set(t.x, 0, t.z);
    dummy.rotation.set(0, (t.x * 0.7 + t.z * 1.3) % 6.28, 0);
    dummy.scale.setScalar((t.s || 1) * 0.92);
    dummy.updateMatrix();
    trunkIM.setMatrixAt(ti++, dummy.matrix);
  }
  trunkIM.instanceMatrix.needsUpdate = true;
  group.add(trunkIM);

  const CLUMPS = [
    { dx: 0.00, dy: 0.00, dz: 0.00, s: 1.00, det: 1 },
    { dx: 0.62, dy: 0.46, dz: 0.22, s: 0.64, det: 0 },
    { dx: -0.54, dy: 0.32, dz: -0.50, s: 0.58, det: 0 }
  ];
  const tmpC = new TR.Color();
  byK.forEach((list, k) => {
    const st = STYLE[k] || STYLE[0];
    const col = new TR.Color(st.c);
    CLUMPS.forEach((cl, ci) => {
      if (ci > 0 && (k | 0) === 1) return;
      const geo = ci === 0 ? st.g : new TR.SphereGeometry(2.35 * cl.s * 1.12, 5, 3);
      const mat = new TR.MeshStandardMaterial({ color: 0xffffff, roughness: 0.92, metalness: 0, flatShading: true });
      const im = new TR.InstancedMesh(geo, mat, list.length);
      im.castShadow = true; im.receiveShadow = true;
      for (let i = 0; i < list.length; i++) {
        const t = list[i], s = (t.s || 1) * 0.92;
        const jx = Math.sin(t.x * 3.1 + t.z) * 0.18, jz = Math.cos(t.z * 2.7 + t.x) * 0.18;
        const hh = Math.abs(Math.sin(t.x * 12.9 + t.z * 7.3));
        dummy.position.set(
          t.x + jx + cl.dx * s * (1 + hh * 0.4),
          st.y * s + cl.dy * s,
          t.z + jz + cl.dz * s * (1 + hh * 0.3)
        );
        dummy.rotation.set(0, (t.x + t.z) * 0.9 + ci * 1.7, 0);
        const sq = ci === 0 ? s : s * cl.s;
        dummy.scale.set(sq * (1 + Math.sin(t.x) * 0.07), sq * st.sy * (ci === 0 ? 1.0 : 0.94), sq * (1 + Math.cos(t.z) * 0.07));
        dummy.updateMatrix();
        im.setMatrixAt(i, dummy.matrix);
        tmpC.copy(col);
        tmpC.offsetHSL((hh - 0.5) * 0.045, (hh - 0.5) * 0.22, (Math.abs(Math.cos(t.z * 5.1)) - 0.5) * 0.18);
        im.setColorAt(i, tmpC);
      }
      im.instanceMatrix.needsUpdate = true;
      if (im.instanceColor) im.instanceColor.needsUpdate = true;
      group.add(im);
      crownIMs.push(im);
    });
  });
}

/* ---------- 路灯 ---------- */
let lampHeadMat = null, lampGlowMat = null;
const lampLights = [];
function lampPoints() {
  const out = [];
  for (const e of (S.lamps || [])) {
    let x, z;
    if (Array.isArray(e)) { x = e[0]; z = e[1]; }
    else if (e && typeof e === "object") { x = e.x; z = e.z; }
    if (typeof x === "number" && typeof z === "number" && isFinite(x) && isFinite(z)) out.push({ x, z });
  }
  return out;
}
function glowTexture() {
  const N = 128, cv = mk(N, N), g = cv.getContext("2d");
  const rg = g.createRadialGradient(N / 2, N / 2, 0, N / 2, N / 2, N / 2);
  rg.addColorStop(0, "rgba(255,236,190,0.95)");
  rg.addColorStop(0.35, "rgba(255,212,150,0.42)");
  rg.addColorStop(1, "rgba(255,200,130,0)");
  g.fillStyle = rg; g.fillRect(0, 0, N, N);
  return cv;
}
const lampSpots = [];
function buildLamps() {
  const pts = lampPoints();
  if (!pts.length) return;
  const poleGeo = new TR.CylinderGeometry(0.11, 0.17, 7.2, 6, 1);
  poleGeo.translate(0, 3.6, 0);
  const poleMat = new TR.MeshStandardMaterial({ color: 0x3b3f44, roughness: 0.7, metalness: 0.35 });
  const poleIM = new TR.InstancedMesh(poleGeo, poleMat, pts.length);
  poleIM.castShadow = true;
  const headGeo = new TR.SphereGeometry(0.42, 8, 6);
  lampHeadMat = new TR.MeshStandardMaterial({ color: 0xfff2d6, emissive: 0xffd9a0, emissiveIntensity: 0, roughness: 0.35 });
  const headIM = new TR.InstancedMesh(headGeo, lampHeadMat, pts.length);
  const dummy = new TR.Object3D();
  for (let i = 0; i < pts.length; i++) {
    dummy.position.set(pts[i].x, 0, pts[i].z); dummy.rotation.set(0, 0, 0); dummy.scale.setScalar(1); dummy.updateMatrix();
    poleIM.setMatrixAt(i, dummy.matrix);
    dummy.position.set(pts[i].x, 7.35, pts[i].z); dummy.updateMatrix();
    headIM.setMatrixAt(i, dummy.matrix);
    lampSpots.push(pts[i]);
  }
  poleIM.instanceMatrix.needsUpdate = true;
  headIM.instanceMatrix.needsUpdate = true;
  group.add(poleIM); group.add(headIM);

  /* 地面暖光池 */
  const gt = new TR.CanvasTexture(glowTexture());
  gt.colorSpace = TR.SRGBColorSpace;
  lampGlowMat = new TR.MeshBasicMaterial({
    map: gt, transparent: true, opacity: 0, depthWrite: false,
    blending: TR.AdditiveBlending, side: TR.DoubleSide
  });
  const spotGeo = new TR.PlaneGeometry(15, 15);
  spotGeo.rotateX(-PI / 2);
  const spotIM = new TR.InstancedMesh(spotGeo, lampGlowMat, pts.length);
  for (let i = 0; i < pts.length; i++) {
    dummy.position.set(pts[i].x, 0.14, pts[i].z); dummy.rotation.set(0, 0, 0); dummy.scale.setScalar(1); dummy.updateMatrix();
    spotIM.setMatrixAt(i, dummy.matrix);
  }
  spotIM.instanceMatrix.needsUpdate = true;
  spotIM.renderOrder = 3;
  group.add(spotIM);
}

/* ---------- 旗杆旗面 ---------- */
let flagMesh = null;
function buildFlag() {
  const f = (S.flags && S.flags[0]) || [0, 276, 26];
  const y = f[2] || 26;
  const geo = new TR.PlaneGeometry(6.6, 4.4, 12, 6);
  geo.translate(3.3, 0, 0);
  const mat = new TR.MeshStandardMaterial({ color: 0xbf3a2c, roughness: 0.72, metalness: 0.02, side: TR.DoubleSide });
  flagMesh = new TR.Mesh(geo, mat);
  flagMesh.position.set(f[0] + 0.15, y - 2.4, f[1]);
  flagMesh.castShadow = true;
  flagMesh.userData.base = geo.attributes.position.array.slice(0);
  group.add(flagMesh);
}
function waveFlag(t) {
  if (!flagMesh) return;
  const attr = flagMesh.geometry.attributes.position;
  const base = flagMesh.userData.base;
  for (let i = 0; i < attr.count; i++) {
    const bx = base[i * 3], by = base[i * 3 + 1];
    const u = bx / 6.6;
    attr.array[i * 3 + 2] = Math.sin(u * 5.6 - t * 4.4) * 0.38 * u + Math.sin(u * 11.0 - t * 7.1) * 0.10 * u;
    attr.array[i * 3 + 1] = by + Math.sin(u * 4.2 - t * 3.6) * 0.10 * u;
  }
  attr.needsUpdate = true;
  flagMesh.geometry.computeVertexNormals();
}

/* ---------- 光照 ---------- */
const hemi = new TR.HemisphereLight(0xaacbee, 0x6b7350, 0.40);
scene.add(hemi);
const amb = new TR.AmbientLight(0xffffff, 0.10);
scene.add(amb);
const sun = new TR.DirectionalLight(0xfff2e0, 3.15);
sun.castShadow = true;
sun.shadow.mapSize.set(SMALL ? 2048 : 4096, SMALL ? 2048 : 4096);
sun.shadow.camera.left = -520; sun.shadow.camera.right = 520;
sun.shadow.camera.top = 520; sun.shadow.camera.bottom = -520;
sun.shadow.camera.near = 80; sun.shadow.camera.far = 3200;
sun.shadow.bias = -0.0008;
sun.shadow.normalBias = 0.06;
scene.add(sun);
scene.add(sun.target);
const moonFill = new TR.DirectionalLight(0x8fb4e8, 0.0);
scene.add(moonFill);

/* ---------- 环境立方体贴图（给玻璃/金属反射） ---------- */
let envCube = null;
function rebuildEnv() {
  const N = 48;
  const hor = U.hor.value, mid = U.mid.value, top = U.top.value;
  const nrm3 = (x, y, z) => { const l = Math.hypot(x, y, z) || 1; return [x / l, y / l, z / l]; };
  const DIRS = [
    (u, v) => nrm3(u, -v, 1),
    (u, v) => nrm3(-u, -v, -1),
    (u, v) => nrm3(u, 1, v),
    (u, v) => nrm3(u, -1, -v),
    (u, v) => nrm3(1, -v, -u),
    (u, v) => nrm3(-1, -v, u)
  ];
  const cvs = [];
  for (let f = 0; f < 6; f++) {
    const cv = mk(N, N), g = cv.getContext("2d"), img = g.createImageData(N, N);
    for (let yy = 0; yy < N; yy++) for (let xx = 0; xx < N; xx++) {
      const u = (xx + 0.5) / N * 2 - 1, v = (yy + 0.5) / N * 2 - 1;
      const d = DIRS[f](u, v);
      let r, gg, b;
      if (d[1] >= 0) {
        const t1 = Math.min(1, d[1] * 2.2);
        r = lerp(hor.r, mid.r, t1); gg = lerp(hor.g, mid.g, t1); b = lerp(hor.b, mid.b, t1);
        const t2 = Math.max(0, (d[1] - 0.34) / 0.66);
        r = lerp(r, top.r, t2); gg = lerp(gg, top.g, t2); b = lerp(b, top.b, t2);
      } else {
        const t = Math.min(1, -d[1] * 2.6);
        r = lerp(hor.r, 0.24, t) * 0.86; gg = lerp(hor.g, 0.25, t) * 0.86; b = lerp(hor.b, 0.20, t) * 0.86;
      }
      const o = (yy * N + xx) * 4;
      img.data[o] = clamp(r, 0, 1) * 255;
      img.data[o + 1] = clamp(gg, 0, 1) * 255;
      img.data[o + 2] = clamp(b, 0, 1) * 255;
      img.data[o + 3] = 255;
    }
    g.putImageData(img, 0, 0);
    cvs.push(cv);
  }
  const cube = new TR.CubeTexture(cvs);
  cube.colorSpace = TR.SRGBColorSpace;
  cube.needsUpdate = true;
  if (envCube) envCube.dispose();
  envCube = cube;
  scene.environment = cube;
  faceMeshes.forEach(m => { m.material.envMap = cube; m.material.envMapIntensity = 0.62; m.material.needsUpdate = true; });
  flatMeshes.forEach(m => { m.material.envMap = cube; m.material.envMapIntensity = 0.26; m.material.needsUpdate = true; });
}

/* ---------- 时间驱动的天空/太阳配色 ---------- */
const KEYS = [
  { h: 0.0, top: [0.062, 0.086, 0.155], mid: [0.100, 0.126, 0.196], hor: [0.245, 0.262, 0.352], sun: [0.34, 0.46, 0.78], sunI: 0.46, amb: 0.56, hemiI: 0.90, cloud: [0.28, 0.33, 0.45], night: 1.0 },
  { h: 4.6, top: [0.044, 0.076, 0.158], mid: [0.118, 0.160, 0.262], hor: [0.262, 0.264, 0.356], sun: [0.42, 0.46, 0.72], sunI: 0.42, amb: 0.36, hemiI: 0.70, cloud: [0.38, 0.40, 0.50], night: 0.95 },
  { h: 6.3, top: [0.150, 0.230, 0.420], mid: [0.560, 0.470, 0.470], hor: [0.940, 0.620, 0.420], sun: [1.00, 0.58, 0.30], sunI: 2.10, amb: 0.30, hemiI: 0.60, cloud: [1.00, 0.80, 0.68], night: 0.32 },
  { h: 8.2, top: [0.160, 0.360, 0.660], mid: [0.560, 0.720, 0.880], hor: [0.545, 0.685, 0.885], sun: [1.00, 0.93, 0.80], sunI: 2.80, amb: 0.50, hemiI: 0.86, cloud: [1.00, 1.00, 1.00], night: 0.0 },
  { h: 12.5, top: [0.120, 0.330, 0.680], mid: [0.480, 0.690, 0.910], hor: [0.495, 0.672, 0.922], sun: [1.00, 0.98, 0.94], sunI: 3.20, amb: 0.58, hemiI: 0.95, cloud: [1.00, 1.00, 1.00], night: 0.0 },
  { h: 15.5, top: [0.150, 0.350, 0.640], mid: [0.530, 0.700, 0.870], hor: [0.525, 0.672, 0.880], sun: [1.00, 0.95, 0.86], sunI: 2.90, amb: 0.54, hemiI: 0.90, cloud: [1.00, 0.99, 0.98], night: 0.0 },
  { h: 18.2, top: [0.190, 0.250, 0.470], mid: [0.660, 0.520, 0.520], hor: [0.980, 0.640, 0.380], sun: [1.00, 0.52, 0.24], sunI: 2.10, amb: 0.46, hemiI: 0.80, cloud: [1.00, 0.74, 0.62], night: 0.30 },
  { h: 19.6, top: [0.085, 0.112, 0.225], mid: [0.235, 0.222, 0.318], hor: [0.520, 0.360, 0.330], sun: [0.55, 0.40, 0.42], sunI: 1.02, amb: 0.42, hemiI: 0.72, cloud: [0.55, 0.45, 0.46], night: 0.82 },
  { h: 24.0, top: [0.062, 0.086, 0.155], mid: [0.100, 0.126, 0.196], hor: [0.205, 0.222, 0.315], sun: [0.34, 0.46, 0.78], sunI: 0.44, amb: 0.52, hemiI: 0.86, cloud: [0.28, 0.33, 0.45], night: 1.0 }
];
function mixKey(h) {
  let a = KEYS[0], b = KEYS[KEYS.length - 1];
  for (let i = 0; i < KEYS.length - 1; i++) {
    if (h >= KEYS[i].h && h <= KEYS[i + 1].h) { a = KEYS[i]; b = KEYS[i + 1]; break; }
  }
  const t = b.h === a.h ? 0 : (h - a.h) / (b.h - a.h);
  const L3 = (p, q) => [lerp(p[0], q[0], t), lerp(p[1], q[1], t), lerp(p[2], q[2], t)];
  const L1 = (p, q) => lerp(p, q, t);
  return {
    top: L3(a.top, b.top), mid: L3(a.mid, b.mid), hor: L3(a.hor, b.hor),
    sun: L3(a.sun, b.sun), cloud: L3(a.cloud, b.cloud),
    sunI: L1(a.sunI, b.sunI), amb: L1(a.amb, b.amb), hemiI: L1(a.hemiI, b.hemiI), night: L1(a.night, b.night)
  };
}
let envHour = -99;
function applyTime(hour) {
  const K = mixKey(hour);
  U.top.value.setRGB(K.top[0], K.top[1], K.top[2]);
  U.mid.value.setRGB(K.mid[0], K.mid[1], K.mid[2]);
  U.hor.value.setRGB(K.hor[0], K.hor[1], K.hor[2]);
  U.fog.value.setRGB(K.hor[0] * 0.95, K.hor[1] * 0.95, K.hor[2] * 0.96);
  U.cloud.value.setRGB(K.cloud[0], K.cloud[1], K.cloud[2]);
  U.night.value = K.night;
  U.sunCol.value.setRGB(K.sun[0], K.sun[1], K.sun[2]);
  if (scene.fog) scene.fog.color.setRGB(U.fog.value.r, U.fog.value.g, U.fog.value.b);
  if (scene.environment) scene.environmentIntensity = 0.55 + (1 - K.night) * 0.45;

  /* 太阳方位：东升西落 */
  const a = (hour - 6) / 12 * PI;
  const el = Math.sin(a);
  const dirY = el;
  const dirX = -Math.cos(a) * 0.92;
  const dirZ = 0.34 + Math.cos(a) * 0.16;
  const l = Math.hypot(dirX, dirY, dirZ) || 1;
  const up = dirY > 0.04;
  U.sunDir.value.set(dirX / l, (up ? dirY : -dirY * 0.5 + 0.30) / l, dirZ / l).normalize();

  sun.intensity = K.sunI * (up ? 1.14 : 0.16);
  sun.color.setRGB(K.sun[0], K.sun[1], K.sun[2]);
  if (up) {
    sun.position.set(U.sunDir.value.x * 1500, U.sunDir.value.y * 1500, U.sunDir.value.z * 1500);
    sun.castShadow = true;
  } else {
    sun.position.set(-U.sunDir.value.x * 1500, 900, -U.sunDir.value.z * 1500);
    sun.intensity = 0.28;
    sun.color.setRGB(0.55, 0.68, 1.0);
    sun.castShadow = SMALL ? false : true;
  }
  sun.target.position.set(0, 0, 0);

  hemi.intensity = K.hemiI * (0.74 + 0.26 * K.night);
  hemi.color.setRGB(lerp(0.42, 0.62, K.night), lerp(0.55, 0.72, K.night), lerp(0.85, 0.95, K.night));
  hemi.groundColor.setRGB(0.34 + (1 - K.night) * 0.16, 0.36 + (1 - K.night) * 0.14, 0.24 + (1 - K.night) * 0.10);
  amb.intensity = K.amb * (0.60 + 0.40 * K.night);
  moonFill.intensity = K.night * 0.86;
  moonFill.position.set(-900, 1150, -700);

  // 雾色随昼夜联动：白天淡蓝灰，夜间压暗偏蓝，避免远景发白发灰
  const fc = lerp(1.0, 0.0, K.night);
  scene.fog.color.setRGB(0.600 * fc + 0.075 * K.night, 0.700 * fc + 0.088 * K.night, 0.840 * fc + 0.140 * K.night);
  scene.fog.near = lerp(1500, 1400, K.night);
  scene.fog.far = lerp(5400, 4600, K.night);
  if (lampHeadMat) lampHeadMat.emissiveIntensity = K.night * 4.4;
  if (lampGlowMat) lampGlowMat.opacity = K.night * 0.86;

  if (Math.abs(hour - envHour) > 0.7) { envHour = hour; rebuildEnv(); }
  renderer.shadowMap.needsUpdate = true;
  return K;
}

/* ---------- 标签 ---------- */
const labelBox = $("labels");
const labelEls = [], labelData = [];
function buildLabels() {
  const ls = S.labels || [];
  const v3 = new TR.Vector3();
  for (const l of ls) {
    const b = document.createElement("b");
    b.textContent = l.t;
    if (l.o && l.o.size) b.style.fontSize = Math.round(9 + l.o.size * 0.28) + "px";
    labelBox.appendChild(b);
    labelEls.push(b);
    labelData.push({ x: l.x, y: l.y, z: l.z, el: b, v: v3.clone() });
  }
}
function updateLabels() {
  if (!labelData.length) return;
  const v = new TR.Vector3();
  const w2 = state.W / 2, h2 = state.H / 2;
  const hide = WK.on;
  for (let i = 0; i < labelData.length; i++) {
    const d = labelData[i];
    v.set(d.x, d.y, d.z);
    const dist = v.distanceTo(camera.position);
    v.project(camera);
    const vis = !hide && v.z < 1 && v.z > -1 && Math.abs(v.x) < 1.16 && Math.abs(v.y) < 1.16 && dist < 1500 && dist > 12;
    if (!vis) { if (d.el.style.opacity !== "0") d.el.style.opacity = "0"; continue; }
    const sx = v.x * w2 + w2, sy = -v.y * h2 + h2;
    d.el.style.transform = "translate(" + sx.toFixed(1) + "px," + sy.toFixed(1) + "px)";
    d.el.style.opacity = String(clamp(1.15 - dist / 1400, 0.30, 0.96)).slice(0, 4);
  }
}

/* ---------- 建筑拾取（AABB 射线） ---------- */
const pickDir = new TR.Vector3(), pickTmp = new TR.Vector3();
function pickAt(px, py) {
  const nx = (px / state.W) * 2 - 1, ny = 1 - (py / state.H) * 2;
  pickDir.set(nx, ny, 0.5).unproject(camera).sub(camera.position).normalize();
  const ox = camera.position.x, oy = camera.position.y, oz = camera.position.z;
  const dx = pickDir.x, dy = pickDir.y, dz = pickDir.z;
  let best = null, bestT = 1e9;
  const r = [0, 0];
  const sl = (o, d, mn, mx, rr) => {
    if (Math.abs(d) < 1e-6) return o >= mn && o <= mx;
    let a0 = (mn - o) / d, a1 = (mx - o) / d;
    if (a0 > a1) { const t2 = a0; a0 = a1; a1 = t2; }
    if (a0 > rr[0]) rr[0] = a0;
    if (a1 < rr[1]) rr[1] = a1;
    return rr[0] <= rr[1];
  };
  for (let i = 0; i < BLD.length; i++) {
    const b = BLD[i];
    r[0] = 0; r[1] = bestT;
    let ok = sl(ox, dx, b.x - b.w / 2, b.x + b.w / 2, r);
    if (ok) ok = sl(oy, dy, 0, b.h || 30, r);
    if (ok) ok = sl(oz, dz, b.z - b.d / 2, b.z + b.d / 2, r);
    if (ok && r[0] > 0 && r[0] < bestT) { bestT = r[0]; best = b; }
  }
  const info = $("info");
  if (best) {
    info.innerHTML = '<span class="pill name">' + best.name + "</span>" +
      '<span class="pill">' + (best.desc || best.kind || "") + "</span>" +
      '<span class="pill">高 ' + Math.round(best.h) + " m · " + Math.round(best.w) + "×" + Math.round(best.d) + " m</span>";
  } else {
    info.innerHTML = '<span class="pill">点击建筑查看详情</span>';
  }
  return best;
}
/* ===================== v12 · 画质提升层 =====================
   方向选择依据（本轮自主选向）：
   1) 全屏后处理与像素填充已是成本重心，继续叠后处理收益低、且易触发摩尔纹；
   2) 阴影视图为 ±520 覆盖全区，4096 贴图约 0.25m/texel，车辆、空调、栏杆阴影糊成团，
      属"阴影分辨率被摊薄"，而非缺阴影 —— 改为随视点自适应的动态高分辨率阴影；
   3) 场景大面积空地（停车场全空位、路侧、广场）缺生活感，属"密度"问题，补静态车辆与街具。
   ------------------------------------------------------------------ */

const V12 = {
  carCols: [
    [238, 238, 234], [198, 200, 206], [92, 96, 102], [48, 50, 54],
    [62, 80, 116], [150, 56, 52], [226, 226, 222], [168, 170, 176]
  ],
  glass: [44, 54, 66],
  tyre: [34, 34, 36],
  curb: [206, 202, 192],
  bushA: [74, 106, 62],
  bushB: [96, 126, 78]
};

/* 确定性伪随机，保证每次加载布局一致 */
function v12h(i) {
  const s = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
}

/* ---------------- 静态车辆 ---------------- */
function v12Car(cx, cz, alongZ, col) {
  const L = 4.40, W = 1.82;
  const bw = alongZ ? W : L, bd = alongZ ? L : W;
  dBox(cx, cz, bw + 0.34, bd + 0.34, 0.02, 0.012, [26, 27, 29]); /* 车底接触影 */
  dBox(cx, cz, bw - 0.10, bd - 0.16, 0.16, 0.05, [40, 40, 42]); /* 底盘（消除悬浮感） */
  dBox(cx, cz, bw, bd, 0.58, 0.24, col);                       /* 车身 */
  const cw = alongZ ? W - 0.16 : 2.30, cd = alongZ ? 2.30 : W - 0.16;
  dBox(cx, cz, cw, cd, 0.54, 0.90, col);                       /* 座舱 */
  const gw = alongZ ? W - 0.28 : 2.16, gd = alongZ ? 2.16 : W - 0.28;
  dBox(cx, cz, gw, gd, 0.22, 1.02, V12.glass);                 /* 车窗环带 */
  /* 车灯：前浅黄、后暗红，提升轮廓辨识 */
  const lx = alongZ ? W / 2 - 0.16 : 1.78, lz = alongZ ? 1.78 : W / 2 - 0.16;
  for (let s1 = -1; s1 <= 1; s1 += 2) {
    const ox = alongZ ? s1 * lx : 0, oz = alongZ ? 0 : s1 * lz;
    const fw = alongZ ? 0.30 : 0.10, fd = alongZ ? 0.10 : 0.30;
    dBox(cx + ox, cz + oz - (alongZ ? 2.16 : 0), fw, fd, 0.16, 0.66, [244, 238, 214]);
    dBox(cx + ox, cz + oz + (alongZ ? 2.16 : 0), fw, fd, 0.14, 0.68, [186, 62, 58]);
  }
  const tx = W / 2 - 0.02, tz = (L / 2) * 0.62;
  for (let sx = -1; sx <= 1; sx += 2) {
    for (let sz = -1; sz <= 1; sz += 2) {
      const ox = alongZ ? sx * tx : sz * tz;
      const oz = alongZ ? sz * tz : sx * tx;
      const ww = alongZ ? 0.18 : 0.66, wd = alongZ ? 0.66 : 0.18;
      dBox(cx + ox, cz + oz, ww, wd, 0.56, 0.02, V12.tyre);    /* 轮胎 */
    }
  }
}

let V12_N = { car: 0, pit: 0, bush: 0, shed: 0, board: 0, bike: 0 };

function v12Cars() {
  const px = -221, pz = 273;
  const rows = [
    { z: pz - 24, fill: 0.86 },
    { z: pz + 2, fill: 0.72 },
    { z: pz + 26, fill: 0.50 }
  ];
  let seed = 3;
  for (const r of rows) {
    for (let i = 0; i < 10; i++) {
      const cx = px - 44 + 4.2 + i * 8.4;
      seed++;
      if (v12h(seed) > r.fill) continue;
      const col = V12.carCols[(v12h(seed * 7.3) * V12.carCols.length) | 0];
      v12Car(cx, r.z, true, col); V12_N.car++;
    }
  }
  /* 停车场外侧路边临时停放 */
  for (let i = 0; i < 5; i++) {
    const cx = px + 34 + i * 9.0;
    if (v12h(i * 3.7 + 11) > 0.62) continue;
    v12Car(cx, pz + 52, false, V12.carCols[(v12h(i * 5.1 + 2) * V12.carCols.length) | 0]);
    V12_N.car++;
  }
}

/* ---------------- 树池石框 ---------------- */
function v12TreePits() {
  const ts = S.trees || [];
  for (const t of ts) {
    const x = t.x, z = t.z;
    if (!isFinite(x) || !isFinite(z)) continue;
    if (Math.abs(x) > 430 || Math.abs(z) > 430) continue;
    dBox(x, z, 1.92, 1.92, 0.13, 0.0, V12.curb); V12_N.pit++;
  }
}

/* ---------------- 灌木带 / 花池 ---------------- */
function v12Bushes() {
  /* 停车场东西两侧绿篱带 */
  for (let z = 238; z <= 308; z += 5) {
    const k = (z - 238) / 5;
    dBox(-268, z, 1.15, 1.05, 0.62 + v12h(k) * 0.16, 0.0, V12.bushA); V12_N.bush++;
    dBox(-175, z, 1.15, 1.05, 0.62 + v12h(k + 40) * 0.16, 0.0, V12.bushB); V12_N.bush++;
  }
  /* 中轴广场两侧花池 */
  for (let i = 0; i < 6; i++) {
    const z = 268 + i * 5.4;
    dBox(-9.4, z, 2.6, 1.5, 0.30, 0.0, [198, 194, 184]);
    dBox(-9.4, z, 2.4, 1.3, 0.26, 0.30, V12.bushB);
    dBox(9.4, z, 2.6, 1.5, 0.30, 0.0, [198, 194, 184]);
    dBox(9.4, z, 2.4, 1.3, 0.26, 0.30, V12.bushA); V12_N.bush += 4;
  }
}

/* ---------------- 自行车棚 + 自行车 ---------------- */
function v12BikeShed(cx, cz, len) {
  V12_N.shed++;
  const w = 3.0;
  dBox(cx, cz, len, w, 0.16, 2.36, [196, 200, 204]);           /* 车棚顶 */
  dBox(cx, cz, len, 0.18, 0.22, 2.16, [176, 180, 184]);        /* 前檐 */
  const n = Math.max(2, Math.round(len / 3.2));
  for (let i = 0; i <= n; i++) {
    const x = cx - len / 2 + (len * i) / n;
    dBox(x, cz - w / 2 + 0.2, 0.2, 0.2, 2.20, 0.0, [188, 188, 184]);
    dBox(x, cz + w / 2 - 0.2, 0.2, 0.2, 2.20, 0.0, [188, 188, 184]);
  }
  /* 停放的自行车 */
  for (let i = 0; i < n + 1; i++) {
    const bx = cx - len / 2 + 1.4 + i * (len - 2.8) / Math.max(1, n);
    if (v12h(i * 9.1 + cx) > 0.78) continue;
    dBox(bx - 0.62, cz, 0.66, 0.10, 0.66, 0.0, [46, 46, 48]);   /* 后轮 */
    dBox(bx + 0.62, cz, 0.66, 0.10, 0.66, 0.0, [46, 46, 48]);   /* 前轮 */
    dBox(bx, cz, 1.30, 0.14, 0.12, 0.66, [126, 132, 138]);      /* 车架 */
    dBox(bx + 0.52, cz, 0.10, 0.62, 0.08, 0.94, [126, 132, 138]); /* 车把 */
    V12_N.bike++;
  }
}

/* ---------------- 宣传栏 / 公告板 ---------------- */
function v12Board(cx, cz, len, alongZ) {
  V12_N.board++;
  const w = alongZ ? 0.16 : len, d = alongZ ? len : 0.16;
  dBox(cx, cz, w, d, 1.30, 0.72, [58, 104, 148]);              /* 板面 */
  dBox(cx, cz, w, d, 0.10, 2.02, [206, 202, 192]);             /* 顶檐 */
  const off = len / 2 - 0.24;
  for (let s = -1; s <= 1; s += 2) {
    const ox = alongZ ? 0 : s * off, oz = alongZ ? s * off : 0;
    dBox(cx + ox, cz + oz, 0.14, 0.14, 0.90, 0.0, [178, 178, 174]);
  }
}

/* ---------------- 旗杆基座与广场台阶 ---------------- */
function v12Plaza() {
  dBox(0, 276, 7.4, 7.4, 0.30, 0.0, [200, 196, 186]);
  dBox(0, 276, 5.6, 5.6, 0.26, 0.30, [210, 206, 196]);
  for (let i = 0; i < 4; i++) {
    const z = 288 + i * 6.0;
    dBox(-14.6, z, 2.2, 1.2, 0.28, 0.0, [198, 194, 184]);
    dBox(-14.6, z, 2.0, 1.0, 0.30, 0.28, V12.bushA);
    dBox(14.6, z, 2.2, 1.2, 0.28, 0.0, [198, 194, 184]);
    dBox(14.6, z, 2.0, 1.0, 0.30, 0.28, V12.bushB);
  }
}

/* ---------------- 装配 ---------------- */
function buildV12() {
  v12Cars();
  v12TreePits();
  v12Bushes();
  v12BikeShed(-152, 246, 16);
  v12BikeShed(-290, 246, 13);
  v12Board(-24, 300, 6.0, false);
  v12Board(24, 300, 6.0, false);
  v12Plaza();
  if (typeof window !== "undefined") window.__v12 = V12_N;
}

/* ===================== v14 · 立面几何密度增强层 =====================
   在 v6 细节层与 v12 画质层之上，继续加密建筑立面构造，全部为薄构件，
   走 box(..., { par: 0 }) 通道：不生成女儿墙、不参与拾取、不改变楼栋登记。
   构件序列（由粗到细，预算内依次填充）：
     1. 勒脚（基座压边）      2. 檐口线脚（顶部外挑）
     3. 层间腰线（每层一道）  4. 竖向壁柱（分格立面）
     5. 转角护角              6. 窗台滴水线（仅极致档）
   预算按所有合格楼栋均摊，保证每栋都有细节，而不是前几栋吃满。 */
const D14 = { built: 0, total: 0, skipped: 0, perB: 0, cands: 0, lv: 0 };
const D14_LIMIT = [420, 1500, 3600, 7000];
function d14(cx, cz, w, d, h, y0, col) {
  if (D14.built >= D14.perB || D14.total >= D14_LIMIT[Math.min(3, D14.lv)] || w <= 0.01 || d <= 0.01 || h <= 0.01) { D14.skipped++; return; }
  D14.built++;
  D14.total++;
  hooks.box(cx, cz, w, d, h, y0, col, { par: 0, hull: false });
}
function d14Ring(x, z, w, d, thick, h, y0, col) {
  d14(x, z + d / 2, w + thick, thick, h, y0, col);
  d14(x, z - d / 2, w + thick, thick, h, y0, col);
  d14(x + w / 2, z, thick, d, h, y0, col);
  d14(x - w / 2, z, thick, d, h, y0, col);
}
function d14Building(b, lv) {
  const x = b.x, z = b.z, w = b.w, d = b.d, h = b.h;
  const stone = [206, 200, 188], mould = [226, 220, 208], pil = [220, 214, 202], sill = [214, 208, 196];
  D14.built = 0;
  /* 1. 勒脚：底部 0.95m 基座压边 */
  d14Ring(x, z, w, d, 0.30, 0.95, 0, stone);
  /* 2. 檐口：顶部外挑线脚 */
  d14Ring(x, z, w, d, 0.34, 0.34, Math.max(0.95, h - 0.34), mould);
  /* 3. 层间腰线：层高 3.3m */
  const floors = Math.max(1, Math.round((h - 1.2) / 3.3));
  for (let f = 1; f < floors; f++) {
    const y = 0.95 + (h - 1.9) * f / floors;
    d14Ring(x, z, w, d, 0.22, 0.16, y, mould);
  }
  /* 4. 竖向壁柱：立面按 5.4m 分格 */
  if (lv >= 2) {
    const nx = Math.max(2, Math.round(w / 5.4));
    for (let i = 1; i < nx; i++) {
      const px = x - w / 2 + (w * i) / nx;
      d14(px, z + d / 2, 0.46, 0.18, h - 1.35, 0.95, pil);
      d14(px, z - d / 2, 0.46, 0.18, h - 1.35, 0.95, pil);
    }
    const nz = Math.max(2, Math.round(d / 5.4));
    for (let i = 1; i < nz; i++) {
      const pz = z - d / 2 + (d * i) / nz;
      d14(x + w / 2, pz, 0.18, 0.46, h - 1.35, 0.95, pil);
      d14(x - w / 2, pz, 0.18, 0.46, h - 1.35, 0.95, pil);
    }
  }
  /* 5. 转角护角 */
  if (lv >= 2) {
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      d14(x + sx * (w / 2 - 0.1), z + sz * (d / 2 - 0.1), 0.62, 0.62, h - 1.6, 0.95, stone);
    }
  }
  /* 6. 窗台滴水线：每层每面一道细线（仅极致档） */
  if (lv >= 3) {
    for (let f = 0; f < floors; f++) {
      const y = 0.95 + (h - 1.9) * (f + 0.45) / floors;
      d14Ring(x, z, w, d, 0.14, 0.10, y, sill);
    }
  }
}
function buildV14Density() {
  const lv = (typeof late.QLV !== "undefined" && late.QLV) ? late.QLV.lv : 2;
  D14.lv = lv;
  if (lv <= 0) return;
  const limit = D14_LIMIT[Math.min(3, lv)];
  const list = [];
  for (const b of BLD) {
    if (!b || !b.w || !b.d || !b.h) continue;
    if (b.kind === "gate" || b.kind === "pavilion") continue;
    if (b.h < 4.2) continue;
    list.push(b);
  }
  D14.cands = list.length;
  if (!list.length) return;
  D14.perB = Math.max(16, Math.floor(limit / list.length));
  for (const b of list) {
    try { d14Building(b, lv); } catch (e) { }
  }
}
/* ===================== v12 · 动态高分辨率阴影 =====================
   思路：视点低（步行）时把阴影视图收紧到 ±140，视点高（俯瞰）时放宽到 ±480；
   跟随点按 texel 对齐，避免移动时阴影边缘抖动；仅在需要时重绘 shadow map，
   保持 autoUpdate=false 的性能收益。 */

const V12_SHADOW = {
  rangeLow: 140,
  rangeHigh: 480,
  lastX: 1e9,
  lastZ: 1e9,
  lastLv: -1,
  inited: false
};

function v12ShadowRange() {
  const lv = (typeof late.QLV !== "undefined" && late.QLV && typeof late.QLV.lv === "number") ? late.QLV.lv : 2;
  let r;
  if (typeof WK !== "undefined" && WK && WK.on) {
    r = 150;                                   /* 步行：贴地视点，专项高清 */
  } else {
    const dist = (typeof cam !== "undefined" && cam && isFinite(cam.dist)) ? cam.dist : 1200;
    r = Math.max(90, Math.min(640, dist * 0.62)); /* 轨道：随拉近距离收紧，特写可到 90 */
  }
  r *= [1.22, 1.10, 1.0, 0.92][lv] || 1.0;
  return r;
}

function v12FocusPoint() {
  if (typeof WK !== "undefined" && WK && WK.on) {
    return { x: WK.x, z: WK.z };
  }
  if (typeof cam !== "undefined" && cam) {
    return { x: cam.tx, z: cam.tz };
  }
  return { x: camera.position.x, z: camera.position.z };
}

function v12ShadowFollow() {
  if (typeof sun === "undefined" || !sun || !sun.shadow) return;
  if (typeof camera === "undefined" || !camera) return;
  if (typeof U === "undefined" || !U || !U.sunDir) return;

  const range = v12ShadowRange();
  const mapSize = sun.shadow.mapSize.x || 2048;
  const texel = (2 * range) / mapSize;
  const snapStep = Math.max(texel * 24, 4.0);

  const fp = v12FocusPoint();
  const px = Math.round(fp.x / snapStep) * snapStep;
  const pz = Math.round(fp.z / snapStep) * snapStep;

  const shadowCam = sun.shadow.camera;
  const needProj = Math.abs(shadowCam.right - range) > 0.6;
  if (needProj) {
    shadowCam.left = -range; shadowCam.right = range;
    shadowCam.top = range; shadowCam.bottom = -range;
    shadowCam.near = 1; shadowCam.far = 3600;
    shadowCam.updateProjectionMatrix();
  }

  const moved = Math.abs(px - V12_SHADOW.lastX) > texel * 10 ||
                Math.abs(pz - V12_SHADOW.lastZ) > texel * 10;
  const lvChanged = V12_SHADOW.lastLv !== ((typeof late.QLV !== "undefined" && late.QLV) ? late.QLV.lv : -1);

  if (!moved && !needProj && !lvChanged && V12_SHADOW.inited) return;

  const d = U.sunDir.value;
  sun.target.position.set(px, 0, pz);
  sun.position.set(px + d.x * 1500, d.y * 1500, pz + d.z * 1500);
  sun.target.updateMatrixWorld();
  sun.shadow.bias = -0.00022;
  sun.shadow.normalBias = 0.035;

  if (typeof renderer !== "undefined" && renderer && renderer.shadowMap) {
    renderer.shadowMap.needsUpdate = true;
  }

  V12_SHADOW.lastX = px;
  V12_SHADOW.lastZ = pz;
  V12_SHADOW.lastLv = (typeof late.QLV !== "undefined" && late.QLV) ? late.QLV.lv : -1;
  V12_SHADOW.inited = true;
}
/* ===================== v5 WEBGL · 后处理与主循环 ===================== */

export { group, trunkIM, crownIMs, treeTotal, buildTrees, lampHeadMat, lampGlowMat, lampLights, lampPoints, glowTexture, lampSpots, buildLamps, flagMesh, buildFlag, waveFlag, hemi, amb, sun, moonFill, envCube, rebuildEnv, KEYS, mixKey, envHour, applyTime, labelBox, labelEls, labelData, buildLabels, updateLabels, pickDir, pickTmp, pickAt, V12, v12h, v12Car, V12_N, v12Cars, v12TreePits, v12Bushes, v12BikeShed, v12Board, v12Plaza, buildV12, D14, D14_LIMIT, d14, d14Ring, d14Building, buildV14Density, V12_SHADOW, v12ShadowRange, v12FocusPoint, v12ShadowFollow };

// 供早于本模块执行的模块延迟解析（原单文件中该符号在使用方之后定义）
late.pickAt = pickAt;
late.buildV12 = buildV12;
late.buildV14Density = buildV14Density;
