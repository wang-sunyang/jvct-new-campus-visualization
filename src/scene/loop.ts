// @ts-nocheck -- v18 单文件产物按原实现机械拆分，尚未补类型标注；收紧见 docs/tech-debt.md
// 由 v18 单文件产物迁移拆分：loop 模块
import "./props";
import { TR, SMALL, WK, cam, PI, clamp, $, TT } from "./core";
import { renderer, camera, U, scene, buildAll, initTex, buildSky, buildFaceMeshes, buildFlatMeshes, buildLines, buildWater, buildBasePlane, flatMeshes } from "./scene";
import { state } from "./state";
import { sun, buildTrees, buildLamps, buildFlag, buildLabels, applyTime, treeTotal, lampSpots, lampLights, labelData, pickAt, v12ShadowFollow, waveFlag, updateLabels } from "./props";
import { setHour, sysHourNow, setWalk, walkCollide, updateWalk, nearSafe } from "./control";
import { S, BLD } from "./data";
import { late } from "./late";

const rtScene = new TR.WebGLRenderTarget(2, 2, { type: TR.HalfFloatType, minFilter: TR.LinearFilter, magFilter: TR.LinearFilter, depthBuffer: true });
/* v6：MSAA 抗锯齿（WebGL2）+ 深度纹理（SSAO） */
/* 多采样 RT 无法同时附带普通 depthTexture（MSAA 深度不能 resolve），
   这里统一走 1x 采样 + FXAA 后处理抗锯齿，保证 SSAO 深度可用。 */
const MSAA_MAX = 0;
let MSAA_ON = 0;
rtScene.depthTexture = new TR.DepthTexture(2, 2, TR.UnsignedShortType);
const rtAO = new TR.WebGLRenderTarget(2, 2, { minFilter: TR.LinearFilter, magFilter: TR.LinearFilter, depthBuffer: false });

let SSAO_S = 0.60;
let SSAO_ON = true;
/* ---------- 画质分级 ---------- */
const QLV = {
  lv: 2, names: ["流畅", "均衡", "高清", "极致"],
  maxPx: [1000000, 1700000, 2600000, 4200000],
  dprMax: [1.30, 1.80, 2.30, 3.00],
  ssao: [0, 1, 1, 1], bloom: [0, 1, 1, 1], shadow: [1024, 2048, 3072, 4096],
  postDiv: [3.0, 2.4, 2.0, 1.5],
  ssaoScale: [0.55, 0.62, 0.72, 0.86],
  sharp: [0.20, 0.26, 0.30, 0.33]
};
let QLOCK = true;
let MOBILE_INIT_LV = 1;
let MOBILE_BUDGET_K = 0.62;   /* v13：旗舰机置 1.0 */
let MOBILE_POST_K = 1.12;     /* v13：旗舰机置 1.0 */
let MOBILE_SSAO_K = 0.94;     /* v13：旗舰机置 1.0 */
function qBudget() { const k = SMALL ? MOBILE_BUDGET_K : 1; return Math.round(QLV.maxPx[QLV.lv] * k); }

const rtA = new TR.WebGLRenderTarget(2, 2, { type: TR.HalfFloatType, depthBuffer: false });
const rtB = new TR.WebGLRenderTarget(2, 2, { type: TR.HalfFloatType, depthBuffer: false });

const quadScene = new TR.Scene();
const quadCam = new TR.OrthographicCamera(-1, 1, 1, -1, 0, 1);
const quad = new TR.Mesh(new TR.PlaneGeometry(2, 2), null);
quad.frustumCulled = false;
quadScene.add(quad);

const VS_QUAD = "varying vec2 vUv;\nvoid main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }";

/* ---------- v14 · TAA 时序抗锯齿（Halton 亚像素抖动 + 邻域钳制历史累积） ----------
   场景为静态校园，主体运动来源是相机自身：
     · 相机基本静止 → 历史权重 0.86~0.90，累积约 8~10 帧，边缘与 SSAO 抖动显著收敛
     · 相机平移/转向 → 权重降到 0.5 左右（邻域钳制抑制拖影）
     · 大跳变（步行进出、传送、换档、resize）→ reset，直接用当前帧
   历史帧走 HalfFloat 乒乓 RT，与场景 RT 同分辨率。 */
const rtTAA0 = new TR.WebGLRenderTarget(2, 2, { type: TR.HalfFloatType, minFilter: TR.LinearFilter, magFilter: TR.LinearFilter, depthBuffer: false, stencilBuffer: false });
const rtTAA1 = new TR.WebGLRenderTarget(2, 2, { type: TR.HalfFloatType, minFilter: TR.LinearFilter, magFilter: TR.LinearFilter, depthBuffer: false, stencilBuffer: false });
/* 档位：流畅档不开，其余全开；权重随之递增 */
const TAA_LV = [0, 1, 1, 1];
const TAA_BASE = [0, 0.74, 0.84, 0.90];
const TAA = {
  want: false, on: false, weight: 0.84, reset: 1, frame: 0,
  hist: rtTAA0, out: rtTAA1, src: null, texelW: 1, texelH: 1, frames: 0, moving: 0
};
const HALTON2 = [0.5000, 0.2500, 0.7500, 0.1250, 0.6250, 0.3750, 0.8750, 0.0625];
const HALTON3 = [0.3333, 0.6667, 0.1111, 0.4444, 0.7778, 0.2222, 0.5556, 0.8889];
const matTAA = new TR.ShaderMaterial({
  uniforms: {
    tCur: { value: null }, tPrev: { value: null },
    uTexel: { value: new TR.Vector2(1, 1) }, uW: { value: 0.84 }, uReset: { value: 1 }
  },
  vertexShader: VS_QUAD,
  fragmentShader: [
    "uniform sampler2D tCur; uniform sampler2D tPrev; uniform vec2 uTexel; uniform float uW; uniform float uReset;",
    "varying vec2 vUv;",
    "void main(){",
    "  vec3 c = texture2D(tCur, vUv).rgb;",
    "  vec3 mn = c, mx = c;",
    "  for (int y = -1; y <= 1; y++) {",
    "    for (int x = -1; x <= 1; x++) {",
    "      if (x == 0 && y == 0) continue;",
    "      vec3 s = texture2D(tCur, vUv + vec2(float(x), float(y)) * uTexel).rgb;",
    "      mn = min(mn, s); mx = max(mx, s);",
    "    }",
    "  }",
    "  vec3 h = clamp(texture2D(tPrev, vUv).rgb, mn, mx);",
    "  float lc = dot(c, vec3(0.2126, 0.7152, 0.0722));",
    "  float lh = dot(h, vec3(0.2126, 0.7152, 0.0722));",
    "  if (lh > lc * 2.4 + 0.20) h = c;",
    "  float w = (uReset > 0.5) ? 0.0 : uW;",
    "  gl_FragColor = vec4(mix(c, h, w), 1.0);",
    "}"
  ].join("\n"),
  depthTest: false, depthWrite: false
});
const _taaQ = new TR.Quaternion();
const TAA_PREV = { ok: false, px: 0, py: 0, pz: 0, qx: 0, qy: 0, qz: 0, qw: 1 };
/* 每帧计算历史权重：静止→高累积；运动→降权；剧变→重置 */
function taaTune() {
  const want = !!TAA_LV[QLV.lv] && !!(renderer.capabilities.isWebGL2 || true);
  if (want !== TAA.want) { TAA.want = want; TAA.on = want; TAA.reset = 1; TAA.frame = 0; }
  if (!TAA.on) return;
  const p = camera.position;
  _taaQ.copy(camera.quaternion);
  const q = camera.quaternion;
  if (!TAA_PREV.ok) {
    TAA_PREV.ok = true;
    TAA_PREV.px = p.x; TAA_PREV.py = p.y; TAA_PREV.pz = p.z;
    TAA_PREV.qx = q.x; TAA_PREV.qy = q.y; TAA_PREV.qz = q.z; TAA_PREV.qw = q.w;
    TAA.reset = 1;
    return;
  }
  const dp = Math.sqrt(
    (p.x - TAA_PREV.px) * (p.x - TAA_PREV.px) +
    (p.y - TAA_PREV.py) * (p.y - TAA_PREV.py) +
    (p.z - TAA_PREV.pz) * (p.z - TAA_PREV.pz)
  );
  const dot = Math.min(1, Math.abs(q.x * TAA_PREV.qx + q.y * TAA_PREV.qy + q.z * TAA_PREV.qz + q.w * TAA_PREV.qw));
  const ang = 2 * Math.acos(dot);
  TAA_PREV.px = p.x; TAA_PREV.py = p.y; TAA_PREV.pz = p.z;
  TAA_PREV.qx = q.x; TAA_PREV.qy = q.y; TAA_PREV.qz = q.z; TAA_PREV.qw = q.w;
  const base = TAA_BASE[QLV.lv] || 0.84;
  /* 无运动向量时，相机一动就立即停止混合，宁可有锯齿也不拖影；
     相机真正静止才累积历史（这才是 TAA 的收益区间）。 */
  if (dp > 0.36 || ang > 0.030) { TAA.reset = 1; TAA.weight = 0; return; }
  if (dp > 0.0035 || ang > 0.00055) { TAA.weight = 0; TAA.moving = 1; return; }
  TAA.moving = 0;
  TAA.weight = base;
}

/* ---------- FXAA（替代 MSAA，线性空间边缘混合） ---------- */
const rtAA = new TR.WebGLRenderTarget(2, 2, { minFilter: TR.LinearFilter, magFilter: TR.LinearFilter, type: TR.HalfFloatType, depthBuffer: false, stencilBuffer: false });
let AA_ON = 1;
const matAA = new TR.ShaderMaterial({
  uniforms: { tD: { value: null }, uTexel: { value: new TR.Vector2(1, 1) } },
  vertexShader: VS_QUAD,
  fragmentShader: [
    "uniform sampler2D tD; uniform vec2 uTexel; varying vec2 vUv;",
    "float luma(vec3 c){ vec3 t = c / (1.0 + max(c, vec3(0.0))); return dot(t, vec3(0.2126, 0.7152, 0.0722)); }",
    "void main(){",
    "  vec3 rgbM = texture2D(tD, vUv).rgb;",
    "  float lM = luma(rgbM);",
    "  float lNW = luma(texture2D(tD, vUv + vec2(-1.0,-1.0) * uTexel).rgb);",
    "  float lNE = luma(texture2D(tD, vUv + vec2( 1.0,-1.0) * uTexel).rgb);",
    "  float lSW = luma(texture2D(tD, vUv + vec2(-1.0, 1.0) * uTexel).rgb);",
    "  float lSE = luma(texture2D(tD, vUv + vec2( 1.0, 1.0) * uTexel).rgb);",
    "  float lMin = min(lM, min(min(lNW, lNE), min(lSW, lSE)));",
    "  float lMax = max(lM, max(max(lNW, lNE), max(lSW, lSE)));",
    "  float aaEps = 0.030 + max(uTexel.x, uTexel.y) * 7.0;",
    "  if (lMax - lMin < max(lMax * 0.22, aaEps)) { gl_FragColor = vec4(rgbM, 1.0); return; }",
    "  vec2 dir = vec2(-((lNW + lNE) - (lSW + lSE)), ((lNW + lSW) - (lNE + lSE)));",
    "  float red = min(abs(dir.x), abs(dir.y)) + max((lNW + lNE + lSW + lSE) * 0.03125, 1.0 / 128.0);",
    "  dir = clamp(dir / red, vec2(-8.0), vec2(8.0)) * uTexel;",
    "  vec3 rgbA = 0.5 * (texture2D(tD, vUv + dir * (1.0/3.0 - 0.5)).rgb + texture2D(tD, vUv + dir * (2.0/3.0 - 0.5)).rgb);",
    "  vec3 rgbB = rgbA * 0.5 + 0.25 * (texture2D(tD, vUv - dir * 0.5).rgb + texture2D(tD, vUv + dir * 0.5).rgb);",
    "  float lB = luma(rgbB);",
    "  gl_FragColor = vec4((lB < lMin || lB > lMax) ? rgbA : rgbB, 1.0);",
    "}"
  ].join("\n"),
  depthTest: false, depthWrite: false
});

const matAO = new TR.ShaderMaterial({
  uniforms: {
    tDepth: { value: rtScene.depthTexture }, uTexel: { value: new TR.Vector2(1, 1) },
    uNear: { value: 0.8 }, uFar: { value: 7000 }, uRad: { value: 2.6 }, uMax: { value: 3.6 }
  },
  vertexShader: VS_QUAD,
  fragmentShader: [
    "uniform sampler2D tDepth; uniform vec2 uTexel; uniform float uNear; uniform float uFar; uniform float uRad; uniform float uMax;",
    "varying vec2 vUv;",
    "float lin(float d){ return (2.0*uNear*uFar)/(uFar+uNear-(d*2.0-1.0)*(uFar-uNear)); }",
    "void main(){",
    "  float dz = texture2D(tDepth, vUv).x;",
    "  if (dz > 0.999995){ gl_FragColor = vec4(1.0); return; }",
    "  float zc = lin(dz);",
    "  float occ = 0.0; float tot = 0.0;",
    "  for (int i = 0; i < 8; i++){",
    "    float a = (float(i) + 0.5) * 0.7853982;",
    "    vec2 dir = vec2(cos(a), sin(a));",
    "    for (int k = 1; k <= 2; k++){",
    "      vec2 o = dir * (float(k) * uRad) * uTexel;",
    "      float zn = lin(texture2D(tDepth, vUv + o).x);",
    "      float diff = zc - zn;",
    "      tot += 1.0;",
    "      if (diff > 0.06 && diff < uMax) occ += 1.0 / float(k);",
    "    }",
    "  }",
    "  float ao = 1.0 - clamp(occ / (tot * 0.55), 0.0, 1.0) * 0.78;",
    "  gl_FragColor = vec4(ao, ao, ao, 1.0);",
    "}"
  ].join("\n"), depthTest: false, depthWrite: false
});

const matBright = new TR.ShaderMaterial({
  uniforms: { tD: { value: null }, uThresh: { value: 1.60 }, uKnee: { value: 0.70 } },
  vertexShader: VS_QUAD,
  fragmentShader: [
    "uniform sampler2D tD; uniform float uThresh; uniform float uKnee;",
    "varying vec2 vUv;",
    "void main(){",
    "  vec3 c = texture2D(tD, vUv).rgb;",
    "  float l = max(c.r, max(c.g, c.b));",
    "  float s = clamp((l - uThresh) / max(uKnee, 1e-4), 0.0, 1.0);",
    "  gl_FragColor = vec4(c * s * s, 1.0);",
    "}"
  ].join("\n"), depthTest: false, depthWrite: false
});

const matBlur = new TR.ShaderMaterial({
  uniforms: { tD: { value: null }, uDir: { value: new TR.Vector2(1, 0) }, uTexel: { value: new TR.Vector2(1, 1) } },
  vertexShader: VS_QUAD,
  fragmentShader: [
    "uniform sampler2D tD; uniform vec2 uDir; uniform vec2 uTexel;",
    "varying vec2 vUv;",
    "void main(){",
    "  vec2 o = uDir * uTexel;",
    "  vec3 s = texture2D(tD, vUv).rgb * 0.227027;",
    "  s += (texture2D(tD, vUv + o*1.3846).rgb + texture2D(tD, vUv - o*1.3846).rgb) * 0.316216;",
    "  s += (texture2D(tD, vUv + o*3.2308).rgb + texture2D(tD, vUv - o*3.2308).rgb) * 0.070270;",
    "  gl_FragColor = vec4(s, 1.0);",
    "}"
  ].join("\n"), depthTest: false, depthWrite: false
});

const matComp = new TR.ShaderMaterial({
  uniforms: {
    tD: { value: null }, tB: { value: null }, tAO: { value: rtAO.texture }, uAO: { value: 0.55 },
    uBloom: { value: 0.36 }, uExposure: { value: 1.12 },
    uRes: { value: new TR.Vector2(1, 1) }, uTime: { value: 0 },
    uNight: U.night, uFade: { value: 1.0 }, uSharp: { value: 0.30 }
  },
  vertexShader: VS_QUAD,
  fragmentShader: [
    "uniform sampler2D tD; uniform sampler2D tB; uniform sampler2D tAO; uniform float uAO;",
    "uniform float uBloom; uniform float uExposure; uniform vec2 uRes; uniform float uTime; uniform float uNight; uniform float uFade; uniform float uSharp;",
    "varying vec2 vUv;",
    "vec3 aces(vec3 x){ return clamp((x*(2.51*x+0.03))/(x*(2.43*x+0.59)+0.14), 0.0, 1.0); }",
    "void main(){",
    "  vec3 c = texture2D(tD, vUv).rgb;",
    "  vec2 px = 1.0 / max(uRes, vec2(1.0));",
    "  vec3 n4 = texture2D(tD, vUv + vec2(px.x, 0.0)).rgb + texture2D(tD, vUv - vec2(px.x, 0.0)).rgb",
    "          + texture2D(tD, vUv + vec2(0.0, px.y)).rgb + texture2D(tD, vUv - vec2(0.0, px.y)).rgb;",
    "  vec3 blur4 = n4 * 0.25;",
    "  float ct = max(max(abs(c.r - blur4.r), abs(c.g - blur4.g)), abs(c.b - blur4.b));",
    "  float shW = 1.0 - smoothstep(0.018, 0.085, ct);",
    "  c = max(c + (c - blur4) * uSharp * shW, 0.0);",
    "  float aoT = texture2D(tAO, vUv).r;",
    "  vec3 b = texture2D(tB, vUv).rgb;",
    "  c += b * uBloom * (1.0 - uNight * 0.42);",
    "  c *= mix(1.0, aoT, uAO);",
    "  c = mix(c, aces(c * 1.08), 0.66);",
    "  c *= uExposure * (1.0 + uNight * 0.52);",
    "  c = clamp(c, 0.0, 1.0);",
    "  c = mix(c, c * c * (3.0 - 2.0 * c), 0.14);",
    "  c = clamp((c - 0.5) * 1.08 + 0.5, 0.0, 1.0);",
    "  float l = dot(c, vec3(0.2126, 0.7152, 0.0722));",
    "  c = mix(c, c * vec3(0.96, 1.00, 1.05), (1.0 - clamp(l,0.0,1.0)) * 0.30);",
    "  c = mix(c, c * vec3(1.04, 1.00, 0.95), clamp(l,0.0,1.0) * 0.22);",
    "  float lum = dot(c, vec3(0.299, 0.587, 0.114));",
    "  c = mix(vec3(lum), c, 1.30);",
    "  vec2 q = vUv - 0.5; q.x *= uRes.x / max(uRes.y, 1.0) * 0.62;",
    "  float vig = 1.0 - smoothstep(0.20, 1.02, sqrt(dot(q, q))) * 0.30;",
    "  c *= clamp(vig, 0.0, 1.0);",
    "  float g = fract(sin(dot(vUv * uRes + uTime * 6.0, vec2(12.9898, 78.233))) * 43758.5453);",
    "  c += (g - 0.5) * (0.0013 * (1.0 - uNight));",
    "  float dh = fract(sin(dot(vUv * uRes, vec2(12.9898, 78.233))) * 43758.5453);",
    "  c += (dh - 0.5) * 0.0060;",
    "  c = pow(clamp(c, 0.0, 1.0), vec3(1.0/2.2));",
    "  gl_FragColor = vec4(c * uFade, 1.0);",
    "}"
  ].join("\n"), depthTest: false, depthWrite: false
});

function blit(mat) {
  quad.material = mat;
  renderer.setRenderTarget(null);
  renderer.render(quadScene, quadCam);
}

/* ---------- 尺寸 ---------- */
let DPRLOCK = 0;
function dprCap() {
  const maxPx = qBudget();
  let d = Math.min(window.devicePixelRatio || 1, QLV.dprMax[QLV.lv]);
  const area = Math.max(1, state.W * state.H);
  if (area * d * d > maxPx) d = Math.sqrt(maxPx / area);
  return Math.max(0.6, d);
}
function applySize() {
  state.W = window.innerWidth; state.H = window.innerHeight;
  if (DPRLOCK) state.DPR = DPRLOCK; else state.DPR = dprCap();
  renderer.setPixelRatio(state.DPR);
  renderer.setSize(state.W, state.H, false);
  camera.aspect = state.W / state.H;
  camera.updateProjectionMatrix();
  const pw = Math.max(2, Math.floor(state.W * state.DPR)), ph = Math.max(2, Math.floor(state.H * state.DPR));
  rtScene.setSize(pw, ph);
  const pd = QLV.postDiv[QLV.lv] * (SMALL ? MOBILE_POST_K : 1.0);
  const bw = Math.max(2, Math.floor(pw / pd)), bh = Math.max(2, Math.floor(ph / pd));
  rtA.setSize(bw, bh); rtB.setSize(bw, bh);
  rtAO.setSize(Math.max(2, Math.round(bw * SSAO_S)), Math.max(2, Math.round(bh * SSAO_S)));
  matAO.uniforms.uTexel.value.set(SSAO_S / Math.max(1, bw), SSAO_S / Math.max(1, bh));
  matAO.uniforms.uNear.value = 0.10;
  matBlur.uniforms.uTexel.value.set(1 / bw, 1 / bh);
  rtAA.setSize(bw, bh);
  matAA.uniforms.uTexel.value.set(1 / bw, 1 / bh);
  /* v14：TAA 历史 RT 与场景 RT 同分辨率 */
  rtTAA0.setSize(pw, ph); rtTAA1.setSize(pw, ph);
  matTAA.uniforms.uTexel.value.set(1 / Math.max(1, pw), 1 / Math.max(1, ph));
  TAA.texelW = Math.max(1, pw); TAA.texelH = Math.max(1, ph);
  TAA.reset = 1; TAA.frame = 0; TAA_PREV.ok = false;
  matComp.uniforms.uRes.value.set(pw, ph);
  syncFov();
}
function syncFov() {
  const target = WK.on ? WK.fov : cam.fov;
  const f = target * 180 / PI;
  const wide = state.W / state.H;
  camera.fov = wide > 1.35 ? f * 0.92 : f;
  camera.near = WK.on ? 0.10 : 0.8;
  camera.far = 7000;
  camera.updateProjectionMatrix();
}

/* ---------- 相机 ---------- */
function updateCamera() {
  camera.near = WK.on ? 0.10 : 0.8;
  if (WK.on) {
    camera.position.set(WK.x, WK.eye + WK.bobY, WK.z);
    camera.rotation.set(WK.pitch, WK.yaw, 0);
    const run = clamp((WK.speed - 3.0) / 5.2, 0, 1);
    const fov = WK.fov + run * 0.055;
    const wide = state.W / state.H;
    camera.fov = (wide > 1.35 ? fov * 0.92 : fov) * 180 / PI;
    camera.updateProjectionMatrix();
  } else {
    const cp = Math.cos(cam.pitch), sp = Math.sin(cam.pitch);
    camera.position.set(
      cam.tx + cam.dist * cp * Math.sin(cam.yaw),
      cam.ty + cam.dist * sp,
      cam.tz + cam.dist * cp * Math.cos(cam.yaw)
    );
    camera.lookAt(cam.tx, cam.ty, cam.tz);
    const wantFov = cam.fov * 180 / PI * ((state.W / state.H) > 1.35 ? 0.92 : 1);
    if (Math.abs(camera.fov - wantFov) > 0.02) syncFov();
  }
  camera.updateMatrixWorld();
}

/* ---------- 渲染 ---------- */
let lastTris = 0, lastCalls = 0;
let BLOOM_ON = true;
function renderScene(t) {
  matComp.uniforms.uTime.value = t;
  taaTune();
  /* v14：TAA 亚像素抖动（Halton 2/3），抖动叠加在本帧投影矩阵上，不累积 */
  let taaJx = 0, taaJy = 0;
  if (TAA.on) {
    const hi = TAA.frame & 7;
    taaJx = HALTON2[hi] - 0.5;
    taaJy = HALTON3[hi] - 0.5;
    camera.updateProjectionMatrix();
    const pe = camera.projectionMatrix.elements;
    pe[8] += (2 * taaJx) / TAA.texelW;
    pe[9] += (2 * taaJy) / TAA.texelH;
  }
  renderer.setRenderTarget(rtScene);
  renderer.clear();
  renderer.render(scene, camera);
  lastTris = renderer.info.render.triangles; lastCalls = renderer.info.render.calls;

  /* v14：TAA 解析（历史帧仅与当前帧 3x3 邻域钳制后混合，HDR 保持半浮点） */
  if (TAA.on) {
    quad.material = matTAA;
    matTAA.uniforms.tCur.value = rtScene.texture;
    matTAA.uniforms.tPrev.value = TAA.hist.texture;
    matTAA.uniforms.uW.value = TAA.weight;
    matTAA.uniforms.uReset.value = TAA.reset;
    renderer.setRenderTarget(TAA.out);
    renderer.clear();
    renderer.render(quadScene, quadCam);
    TAA.src = TAA.out.texture;
    const swapRT = TAA.hist;
    TAA.hist = TAA.out;
    TAA.out = swapRT;
    TAA.reset = 0;
    TAA.frame++;
    TAA.frames++;
  } else {
    TAA.src = null;
  }

  if (SSAO_ON) {
    quad.material = matAO;
    matAO.uniforms.tDepth.value = rtScene.depthTexture;
    renderer.setRenderTarget(rtAO);
    renderer.clear();
    renderer.render(quadScene, quadCam);
  }

  const screenDPR = window.devicePixelRatio || 1;
  const upscaled = state.DPR < screenDPR - 0.25;
  const aaNow = AA_ON && state.DPR >= 0.68 && (state.DPR < 1.45 || upscaled);
  const srcTex = TAA.on && TAA.src ? TAA.src : rtScene.texture;
  if (aaNow) {
    quad.material = matAA;
    matAA.uniforms.tD.value = srcTex;
    renderer.setRenderTarget(rtAA);
    renderer.clear();
    renderer.render(quadScene, quadCam);
  }

  if (BLOOM_ON) {
    quad.material = matBright;
    matBright.uniforms.tD.value = srcTex;
    renderer.setRenderTarget(rtA);
    renderer.render(quadScene, quadCam);

    quad.material = matBlur;
    matBlur.uniforms.tD.value = rtA.texture;
    matBlur.uniforms.uDir.value.set(1, 0);
    renderer.setRenderTarget(rtB);
    renderer.render(quadScene, quadCam);

    matBlur.uniforms.tD.value = rtB.texture;
    matBlur.uniforms.uDir.value.set(0, 1);
    renderer.setRenderTarget(rtA);
    renderer.render(quadScene, quadCam);
  }

  quad.material = matComp;
  matComp.uniforms.uAO.value = SSAO_ON ? (0.55 - U.night.value * 0.20) : 0.0;
  matComp.uniforms.tD.value = aaNow ? rtAA.texture : srcTex;
  matComp.uniforms.tB.value = rtA.texture;
  blit(matComp);
}

/* ---------- 自适应分辨率 ---------- */
let accT = 0, accN = 0, lastAdj = 0, quality = 1;
function adapt(dt, now) {
  if (DPRLOCK || QLOCK) return;
  accT += dt; accN++;
  if (accN < 30) return;
  const avg = accT / accN;
  accT = 0; accN = 0;
  if (now - lastAdj < 1400) return;
  const cap = dprCap();
  let next = state.DPR;
  if (avg > 0.040 && SSAO_ON) {
    SSAO_ON = false; matComp.uniforms.uAO.value = 0.0; lastAdj = now; return;
  }
  const dprFloor = SMALL ? 0.95 : 1.0;
  if (avg > 0.036) next = Math.max(dprFloor, state.DPR - 0.15);
  else if (avg < 0.0155) next = Math.min(cap, state.DPR + 0.10);
  if (Math.abs(next - state.DPR) > 0.02) {
    state.DPR = next; quality = 1; lastAdj = now;
    applySize();
  }
  if (avg > 0.034 && state.DPR <= 0.74 && BLOOM_ON) {
    BLOOM_ON = false;
    matComp.uniforms.uBloom.value = 0.0;
    lastAdj = now;
  } else if (avg < 0.0125 && !SSAO_ON) {
    SSAO_ON = true; matComp.uniforms.uAO.value = 0.55; lastAdj = now;
  } else if (avg < 0.018 && !BLOOM_ON) {
    BLOOM_ON = true;
    matComp.uniforms.uBloom.value = 0.36;
    lastAdj = now;
  }
}

/* ---------- 画质设置 / 全屏 / 系统时间 ---------- */
function setQuality(lv, silent) {
  QLV.lv = Math.max(0, Math.min(3, lv | 0));
  SSAO_ON = !!QLV.ssao[QLV.lv];
  BLOOM_ON = !!QLV.bloom[QLV.lv];
  SSAO_S = QLV.ssaoScale[QLV.lv] * (SMALL ? MOBILE_SSAO_K : 1.0);
  if (matComp && matComp.uniforms.uSharp) matComp.uniforms.uSharp.value = QLV.sharp[QLV.lv];
  AA_ON = QLV.lv >= 1 ? 1 : 0;
  if (typeof matComp !== "undefined" && matComp && matComp.uniforms) {
    matComp.uniforms.uAO.value = SSAO_ON ? (0.55 - U.night.value * 0.20) : 0.0;
    matComp.uniforms.uBloom.value = BLOOM_ON ? 0.36 : 0.0;
  }
  try {
    const sm = QLV.shadow[QLV.lv];
    if (typeof sun !== "undefined" && sun && sun.shadow && sun.shadow.mapSize.x !== sm) {
      sun.shadow.mapSize.set(sm, sm);
      if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; }
      renderer.shadowMap.needsUpdate = true;
    }
  } catch (e) { console.warn("shadow tier", e); }
  DPRLOCK = 0; state.DPR = dprCap(); applySize();
  if (!silent) { try { localStorage.setItem("xy3d_quality", String(QLV.lv)); } catch (e) {} }
  updateSettingsUI();
}
function toggleFS() {
  const el = document.documentElement;
  const isFS = !!(document.fullscreenElement || document.webkitFullscreenElement || document.msFullscreenElement);
  const ex = document.exitFullscreen || document.webkitExitFullscreen || document.msExitFullscreen;
  const rq = el.requestFullscreen || el.webkitRequestFullscreen || el.msRequestFullscreen;
  const tip = $("settip");
  if (isFS) { if (ex) ex.call(document); return; }
  if (!rq) { if (tip) tip.textContent = "当前浏览器不支持全屏接口（iOS 请用浏览器自带的全屏）"; return; }
  try {
    const p = rq.call(el);
    if (p && p.catch) p.catch(() => { if (tip) tip.textContent = "全屏请求被浏览器拒绝"; });
  } catch (e) { if (tip) tip.textContent = "全屏失败：" + (e && e.message ? e.message : e); }
}
function updateSettingsUI() {
  const panel = $("setpanel"); if (!panel) return;
  panel.querySelectorAll(".sp-q button").forEach(b => b.classList.toggle("on", parseInt(b.dataset.q, 10) === QLV.lv));
  const fs = $("fsbtn");
  if (fs) { const isFS = !!(document.fullscreenElement || document.webkitFullscreenElement); fs.textContent = isFS ? "退出全屏" : "进入全屏"; }
  const sb = $("sysbtn");
  if (sb) { sb.textContent = state.SYS_TIME ? "开" : "关"; sb.classList.toggle("on", !!state.SYS_TIME); }
  const tip = $("settip");
  if (tip) tip.textContent = "当前 " + QLV.names[QLV.lv] + " · DPR " + state.DPR.toFixed(2) +
    " · AO " + (SSAO_ON ? "开" : "关") + " · 泛光 " + (BLOOM_ON ? "开" : "关") +
    " · 阴影 " + QLV.shadow[QLV.lv] + " · 后处理 1/" + QLV.postDiv[QLV.lv].toFixed(1);
}
function setupSettings() {
  const btn = $("setbtn"), panel = $("setpanel");
  if (!btn || !panel) return;
  panel.addEventListener("pointerdown", e => e.stopPropagation());
  panel.addEventListener("pointermove", e => e.stopPropagation());
  panel.addEventListener("pointerup", e => e.stopPropagation());
  panel.addEventListener("click", e => e.stopPropagation());
  btn.addEventListener("click", e => { e.preventDefault(); e.stopPropagation(); panel.classList.toggle("on"); });
  const cl = $("setclose"); if (cl) cl.addEventListener("click", () => panel.classList.remove("on"));
  document.addEventListener("pointerdown", e => {
    if (panel.classList.contains("on") && !panel.contains(e.target) && !btn.contains(e.target)) panel.classList.remove("on");
  }, true);
  panel.querySelectorAll(".sp-q button").forEach(b => {
    b.addEventListener("click", () => { setQuality(parseInt(b.dataset.q, 10)); });
  });
  const fs = $("fsbtn"); if (fs) fs.addEventListener("click", toggleFS);
  const sb = $("sysbtn");
  if (sb) sb.addEventListener("click", () => { state.SYS_TIME = !state.SYS_TIME; if (state.SYS_TIME) setHour(sysHourNow(), true); updateSettingsUI(); });
  ["fullscreenchange", "webkitfullscreenchange"].forEach(ev =>
    document.addEventListener(ev, () => { updateSettingsUI(); setTimeout(applySize, 160); }));
  let init = SMALL ? MOBILE_INIT_LV : 2;
  try { const s = localStorage.getItem("xy3d_quality"); if (s !== null) init = parseInt(s, 10); } catch (e) {}
  setQuality(init, true);
}

/* ---------- BOOT ---------- */
let lastKey = 9999, raf = 0, last = 0, clockT = 0;
function boot() {
  buildAll();
  initTex();
  buildSky();
  buildFaceMeshes();
  buildFlatMeshes();
  buildLines();
  buildWater();
  buildTrees();
  buildLamps();
  buildBasePlane();
  buildFlag();
  buildLabels();
  applySize();
  applyTime(TT.hour);
  lastKey = TT.key;
  camera.position.set(0, 600, 1600);
  camera.lookAt(0, 0, 0);
  camera.updateMatrixWorld();
  renderer.compile(scene, camera);
  last = performance.now();
  raf = requestAnimationFrame(frame);
  requestAnimationFrame(() => { const b = $("boot"); if (b) { b.classList.add("gone"); setTimeout(() => b.remove(), 600); } });
  window.__v5 = {
    WK: WK, cam: cam, U: U, S: S, BLD: BLD,
    setWalk: setWalk, setHour: function (h) { setHour(h); applyTime(h); lastKey = TT.key; },
    getDPR: () => state.DPR, lockDPR: (v) => { DPRLOCK = v || 0; applySize(); }, faceCount: () => S.faces.length,
    stats: () => ({ tris: lastTris, calls: lastCalls, dpr: state.DPR, trees: treeTotal, lamps: (typeof lampSpots !== 'undefined' ? lampSpots.length : lampLights.length), labels: labelData.length }),
    pick: pickAt, walkCollide: walkCollide, renderer: renderer, scene: scene, camera: camera,
    setQuality: setQuality, applySize: applySize, QLV: QLV, getGPU: function(){ return GPU_NAME; }, tier: function(){ return DEV_TIER; },
    flatInfo: () => { let n = 0, mapped = 0; flatMeshes.forEach(m => { const c = m.geometry.attributes.position.count; n += c; if (m.material.map) mapped += c; }); return { verts: n, mapped: mapped, mats: flatMeshes.length }; }
  };
}
function frame(now) {
  raf = requestAnimationFrame(frame);
  const dtRaw = (now - last) / 1000;
  last = now;
  const dt = Math.min(0.06, dtRaw > 0 ? dtRaw : 0.016);
  clockT += dt;
  U.time.value = clockT;

  if (WK.on) updateWalk(dt);
  if (state.SYS_TIME) { const t0 = sysHourNow(); if (Math.abs(TT.hour - t0) > 0.02) setHour(t0, true); }
  if (TT.key !== lastKey) { applyTime(TT.hour); lastKey = TT.key; }
  updateCamera();
  if (typeof v12ShadowFollow === "function") { try { v12ShadowFollow(); } catch (e) {} }
  waveFlag(clockT);
  renderScene(clockT);
  updateLabels();
  adapt(dt, now);
}
window.addEventListener("resize", () => { applySize(); });
window.addEventListener("orientationchange", () => { setTimeout(applySize, 220); });
document.addEventListener("visibilitychange", () => { last = performance.now(); });

/* ---------- START ---------- */
try { boot(); } catch (e) {
  const b = document.getElementById("boot");
  if (b) b.innerHTML = "<span>场景构建失败：" + (e && e.message ? e.message : e) + "</span>";
  console.error(e);
}

/* ---------- 设置面板启动 ---------- */
try { setupSettings(); } catch (e) { console.warn("settings init", e); }
/* ============================================================
   v13 · 设备性能分档（旗舰机满血画质）
   目标：识别高性能移动 GPU（如第五代骁龙 8 至尊版 / Adreno 8xx、
        Apple GPU、Immortalis 等），放开手机端原有 0.62 预算折扣、
        后处理与 AO 折扣，并把四档画质上限整体上移。
   ============================================================ */
var GPU_NAME = '';
var DEV_TIER = 0;          /* 0=标准 1=高性能 2=旗舰 */
var TIER_NAME = ['标准', '高性能', '旗舰'];

(function () {
  function isSmall() { return Math.min(window.innerWidth, window.innerHeight) < 560; }

  function probeGPU() {
    try {
      const r = (window.__v5 && window.__v5.renderer) || null;
      if (!r) return;
      const gl = r.getContext();
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      GPU_NAME = String(ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER) || '');
    } catch (e) { GPU_NAME = ''; }
  }

  function decideTier() {
    const g = GPU_NAME.toLowerCase();
    if (/tier=flagship/.test(location.search)) return 2;
    if (/swiftshader|llvmpipe|software|basic render|microsoft basic/.test(g)) return 0;
    if (/adreno\s*\(?tm\)?\s*[89]\d\d/.test(g) ||
        /apple gpu|apple m[1-9]/.test(g) ||
        /immortalis|mali-g9\d\d|mali-g7\d\d/.test(g)) return 2;
    const mem = navigator.deviceMemory || 0;
    const cores = navigator.hardwareConcurrency || 4;
    if (mem >= 8 && cores >= 8) return 2;
    if (mem >= 4 && cores >= 6) return 1;
    return 0;
  }

  function applyFlagship() {
    /* 四档上限整体上移；手机不再打折 */
    QLV.maxPx = [1400000, 2400000, 3800000, 6000000];
    QLV.dprMax = [1.60, 2.20, 2.90, 3.30];
    QLV.shadow = [2048, 2560, 3072, 4096];
    QLV.postDiv = [2.20, 1.75, 1.42, 1.12];
    QLV.ssaoScale = [0.70, 0.86, 0.96, 1.00];
    QLV.sharp = [0.22, 0.27, 0.31, 0.34];
    MOBILE_BUDGET_K = 1.0;
    MOBILE_POST_K = 1.0;
    MOBILE_SSAO_K = 1.0;
    MOBILE_INIT_LV = 2;
  }

  function boot13() {
    try {
      probeGPU();
      DEV_TIER = decideTier();

      if (typeof QLV === 'undefined') return;

      /* 2) 移动端档位：旗舰机满血 */
      if (isSmall()) {
        if (DEV_TIER === 2) applyFlagship();

        let lv = 2;
        try {
          const saved = localStorage.getItem('xy3d_quality');
          if (saved !== null && saved !== '') lv = parseInt(saved, 10);
        } catch (e) {}
        if (!isFinite(lv) || lv < 0 || lv > 3) lv = DEV_TIER === 2 ? 2 : 1;

        if (typeof setQuality === 'function') setQuality(lv, true);
        if (typeof applySize === 'function') applySize();
      }

      /* 3) 设置面板提示追加机型档位 */
      if (typeof updateSettingsUI === 'function') {
        const orig = updateSettingsUI;
        updateSettingsUI = function () {
          orig();
          const tip = document.getElementById('settip');
          if (tip && tip.textContent.indexOf(TIER_NAME[DEV_TIER]) < 0) {
            tip.textContent += ' · ' + TIER_NAME[DEV_TIER];
          }
        };
        updateSettingsUI();
      }
    } catch (e) {}
  }

  if (document.readyState === 'complete') setTimeout(boot13, 100);
  else window.addEventListener('load', () => setTimeout(boot13, 100));
})();
/* ============================================================
   v6 导览模块：按 720yun《荆州理工VR01-22》具名点位快速定位机位
   —— 仅做相机与步行落点切换，不改动几何与渲染管线
   ============================================================ */
(function () {
  if (typeof cam === "undefined" || typeof BLD === "undefined") return;

  function pickByName(k) {
    for (var i = 0; i < BLD.length; i++) {
      var b = BLD[i];
      if (b && b.name && String(b.name).indexOf(k) >= 0) return b;
    }
    return null;
  }
  function posOf(k, dx, dz) {
    var b = pickByName(k);
    if (b) return { x: b.x + (dx || 0), z: b.z + (dz || 0), h: b.h || 24 };
    return null;
  }

  var RAW = [
    { n: "学院正大门", x: 0, z: 352, dist: 520, pitch: 0.24, yaw: 0.10 },
    { n: "理工大道（中轴）", x: 0, z: 40, dist: 980, pitch: 0.30, yaw: 0.14 },
    { n: "北区附属用房", k: "北区附属用房", dist: 360 },
    { n: "飨之楼·西食堂", k: "飨之楼", dist: 340 },
    { n: "篮球场", x: -157, z: 209, dist: 400, pitch: 0.30, yaw: -0.55 },
    { n: "体育场", x: 240, z: 250, dist: 700, pitch: 0.34, yaw: 0.60 },
    { n: "数之楼", k: "数之楼", dist: 330 },
    { n: "德之楼A座", k: "德之楼A", dist: 330 },
    { n: "博之楼A座", k: "博之楼A", dist: 330 },
    { n: "膳之楼·东食堂", k: "膳之楼", dist: 330 },
    { n: "瑾瑜楼·东六舍", k: "瑾瑜楼", dist: 340 },
    { n: "学校北门", x: 0, z: -352, dist: 520, pitch: 0.24, yaw: 3.05 }
  ];

  var TOUR = [];
  for (var i = 0; i < RAW.length; i++) {
    var r = RAW[i];
    var p = { n: r.n, dist: r.dist || 480, pitch: r.pitch != null ? r.pitch : 0.30, yaw: r.yaw != null ? r.yaw : 0.14 };
    if (r.k) {
      var b = pickByName(r.k);
      if (!b) continue;
      p.x = b.x; p.z = b.z;
    } else {
      p.x = r.x; p.z = r.z;
    }
    TOUR.push(p);
  }
  if (!TOUR.length) return;

  var wrap = document.createElement("div");
  wrap.id = "tourbox";
  wrap.innerHTML =
    '<style>' +
    '#tourbox{position:fixed;right:10px;top:50%;transform:translateY(-50%);z-index:9;' +
    'font:12px/1.35 -apple-system,"PingFang SC","Microsoft YaHei",sans-serif;color:#eaf1f7;' +
    'display:flex;flex-direction:column;align-items:flex-end;gap:6px;pointer-events:none}' +
    '#tourbtn{pointer-events:auto;background:rgba(18,26,36,.72);border:1px solid rgba(160,200,235,.34);' +
    'border-radius:10px;padding:6px 10px;color:#dfeaf5;cursor:pointer;backdrop-filter:blur(6px)}' +
    '#tourlist{pointer-events:auto;display:none;max-height:46vh;overflow:auto;background:rgba(14,20,28,.78);' +
    'border:1px solid rgba(160,200,235,.30);border-radius:12px;padding:6px;backdrop-filter:blur(8px);' +
    'width:150px;box-shadow:0 8px 26px rgba(0,0,0,.34)}' +
    '#tourlist b{display:block;font-weight:600;font-size:11px;letter-spacing:.06em;color:#8fb6d6;' +
    'padding:4px 6px 6px;border-bottom:1px solid rgba(140,180,215,.18);margin-bottom:4px}' +
    '#tourlist a{display:block;padding:5px 7px;border-radius:8px;color:#dbe7f2;text-decoration:none;' +
    'cursor:pointer;font-size:12px}' +
    '#tourlist a:hover,#tourlist a:active{background:rgba(94,158,214,.34);color:#fff}' +
    '@media (max-width:820px){#tourlist{width:136px;max-height:40vh}#tourbtn{padding:5px 9px;font-size:11px}}' +
    '</style>' +
    '<div id="tourbtn">导览</div>' +
    '<div id="tourlist"><b>真实点位 · 12</b></div>';

  var list = wrap.querySelector("#tourlist");
  var btn = wrap.querySelector("#tourbtn");
  for (var j = 0; j < TOUR.length; j++) {
    (function (p) {
      var a = document.createElement("a");
      a.textContent = p.n;
      a.addEventListener("click", function (e) {
        e.preventDefault();
        goTo(p);
      });
      list.appendChild(a);
    })(TOUR[j]);
  }
  document.body.appendChild(wrap);

  btn.addEventListener("click", function () {
    list.style.display = list.style.display === "block" ? "none" : "block";
  });

  var anim = null;
  function goTo(p) {
    if (typeof WK !== "undefined" && WK && WK.on) {
      var ang = Math.atan2(p.x - WK.x, p.z - WK.z);
      WK.x = p.x + Math.sin(ang) * -26;
      WK.z = p.z + Math.cos(ang) * -26;
      WK.vx = 0; WK.vz = 0;
      if (typeof nearSafe === "function") {
        var sp = nearSafe(WK.x, WK.z);
        if (sp) { WK.x = sp[0]; WK.z = sp[1]; }
      }
      WK.yaw = ang + Math.PI;
    } else {
      anim = {
        t: 0,
        from: { tx: cam.tx, tz: cam.tz, dist: cam.dist, pitch: cam.pitch, yaw: cam.yaw },
        to: { tx: p.x, tz: p.z, dist: p.dist, pitch: p.pitch, yaw: p.yaw }
      };
    }
    if (list.style.display === "block") list.style.display = "none";
    if (typeof $ === "function") {
      var info = $("info");
      if (info) info.innerHTML = '<span class="pill name">' + p.n + "</span><span class=\"pill\">导览机位</span>";
    }
  }

  var ease = function (t) { return t < 0.5 ? 2 * t * t : -1 + (4 - 2 * t) * t; };
  function step() {
    if (anim) {
      anim.t += 0.075;
      var k = ease(Math.min(1, anim.t));
      cam.tx = anim.from.tx + (anim.to.tx - anim.from.tx) * k;
      cam.tz = anim.from.tz + (anim.to.tz - anim.from.tz) * k;
      cam.dist = anim.from.dist + (anim.to.dist - anim.from.dist) * k;
      cam.pitch = anim.from.pitch + (anim.to.pitch - anim.from.pitch) * k;
      cam.yaw = anim.from.yaw + (anim.to.yaw - anim.from.yaw) * k;
      if (anim.t >= 1) anim = null;
    }
    requestAnimationFrame(step);
  }
  requestAnimationFrame(step);

  if (typeof window !== "undefined") {
    window.__v6tour = { points: TOUR, go: goTo };
    if (window.__v5) window.__v5.tour = { points: TOUR, go: goTo };
  }
})();

export { rtScene, MSAA_MAX, MSAA_ON, rtAO, SSAO_S, SSAO_ON, QLV, QLOCK, MOBILE_INIT_LV, MOBILE_BUDGET_K, MOBILE_POST_K, MOBILE_SSAO_K, qBudget, rtA, rtB, quadScene, quadCam, quad, VS_QUAD, rtTAA0, rtTAA1, TAA_LV, TAA_BASE, TAA, HALTON2, HALTON3, matTAA, _taaQ, TAA_PREV, taaTune, rtAA, AA_ON, matAA, matAO, matBright, matBlur, matComp, blit, DPRLOCK, dprCap, applySize, syncFov, updateCamera, lastTris, lastCalls, BLOOM_ON, renderScene, accT, accN, lastAdj, quality, adapt, setQuality, toggleFS, updateSettingsUI, setupSettings, lastKey, raf, last, clockT, boot, frame, GPU_NAME, DEV_TIER, TIER_NAME };

// 供早于本模块执行的模块延迟解析（原单文件中该符号在使用方之后定义）
late.updateSettingsUI = updateSettingsUI;
late.QLV = QLV;
