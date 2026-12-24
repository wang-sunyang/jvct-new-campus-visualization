// @ts-nocheck -- v18 单文件产物按原实现机械拆分，尚未补类型标注；收紧见 docs/tech-debt.md
// 由 v18 单文件产物迁移拆分：control 模块
import "./core";
import { late } from "./late";
import { WK, $, cam, PI, SMALL, clamp, lerp, c, goHome, TT } from "./core";
import { state } from "./state";

const keys = Object.create(null);
const stick = { on: false, id: -1, dx: 0, dy: 0, R: 38 };

function walkCollide(x, z) {
  for (let i = 0; i < late.BLD.length; i++) {
    const b = late.BLD[i];
    const hw = (b.w || 0) / 2 + 0.62, hd = (b.d || 0) / 2 + 0.62;
    const dx = x - b.x, dz = z - b.z;
    if (Math.abs(dx) < hw && Math.abs(dz) < hd) {
      if (hw - Math.abs(dx) < hd - Math.abs(dz)) x = b.x + (dx < 0 ? -hw : hw);
      else z = b.z + (dz < 0 ? -hd : hd);
    }
  }
  return [x, z];
}
function nearSafe(x, z) {
  for (let i = 0; i < late.BLD.length; i++) {
    const b = late.BLD[i];
    const hw = (b.w || 0) / 2 + 1.3, hd = (b.d || 0) / 2 + 1.3;
    const dx = x - b.x, dz = z - b.z;
    if (Math.abs(dx) < hw && Math.abs(dz) < hd) {
      if (hw - Math.abs(dx) < hd - Math.abs(dz)) x = b.x + (dx < 0 ? -hw : hw);
      else z = b.z + (dz < 0 ? -hd : hd);
    }
  }
  return [x, z];
}

/* ===================== 步行进入 / 退出 ===================== */
function setWalk(on) {
  WK.on = !!on;
  const wb = $("walkbtn"), st = $("stick"), rb = $("runbtn"), cr = $("cross"), wh = $("walkhud");
  if (WK.on) {
    const p = nearSafe(cam.tx, cam.tz);
    WK.x = p[0]; WK.z = p[1];
    WK.yaw = cam.yaw + PI; WK.pitch = -0.03;
    WK.vx = 0; WK.vz = 0; WK.bobT = 0; WK.bobY = 0; WK.eye = 1.66;
    WK.run = false; WK.speed = 0; WK.walked = 0;
    WK.fov = SMALL ? 1.02 : 0.92;
    wb.textContent = "退出步行"; wb.classList.add("on");
    st.style.display = "block"; rb.style.display = "block"; cr.style.display = "block"; wh.style.display = "block";
  } else {
    cam.tx = WK.x; cam.tz = WK.z; cam.dist = clamp(cam.dist, 620, 2200); cam.pitch = 0.34;
    wb.textContent = "步行模式"; wb.classList.remove("on");
    st.style.display = "none"; rb.style.display = "none"; cr.style.display = "none"; wh.style.display = "none";
    stick.on = false; stick.dx = 0; stick.dy = 0; $("knob").style.transform = "translate(0px,0px)";
  }
}

/* WASD + 摇杆 → 位移 */
function updateWalk(dt) {
  let ix = 0, iz = 0;
  if (keys["w"] || keys["arrowup"]) iz += 1;
  if (keys["s"] || keys["arrowdown"]) iz -= 1;
  if (keys["a"] || keys["arrowleft"]) ix -= 1;
  if (keys["d"] || keys["arrowright"]) ix += 1;
  if (stick.on) { ix += stick.dx; iz -= stick.dy; }
  const m = Math.hypot(ix, iz) || 1;
  ix /= m; iz /= m;
  const run = WK.run || !!keys["shift"];
  const maxS = run ? 8.2 : 2.9;
  const sy = Math.sin(WK.yaw), cy = Math.cos(WK.yaw);
  /* 前方向 = (-sin, -cos) */
  const wx = (-sy * iz) + (cy * ix);
  const wz = (-cy * iz) + (-sy * ix);
  const k = 1 - Math.exp(-dt * 11);
  WK.vx = lerp(WK.vx, wx * maxS, k);
  WK.vz = lerp(WK.vz, wz * maxS, k);
  const p = walkCollide(WK.x + WK.vx * dt, WK.z + WK.vz * dt);
  WK.x = p[0]; WK.z = p[1];
  const sp = Math.hypot(WK.vx, WK.vz);
  WK.speed = sp;
  WK.walked += sp * dt;
  WK.bobT += dt * (2.1 + sp * 1.15);
  const amp = Math.min(0.055, sp * 0.011);
  WK.bobY = Math.sin(WK.bobT * 2) * amp;
  WK.bob = Math.sin(WK.bobT) * amp * 0.6;
  const wh = $("walkhud");
  if (wh) wh.textContent = "步行中 · " + sp.toFixed(1) + " m/s · 已走 " + WK.walked.toFixed(0) + " m";
}

/* ===================== 指针输入 ===================== */
let dragging = false, panning = false, dragX = 0, dragY = 0, panX = 0, panY = 0;
let downX = 0, downY = 0, moveAmt = 0, downT = 0;
const ptrs = new Map();
let pinchLen = 0, pinchCX = 0, pinchCY = 0;
const ptrCenter = () => { const a = [...ptrs.values()]; let x = 0, y = 0; for (const p of a) { x += p.x; y += p.y; } return [x / a.length, y / a.length]; };
const pinchSpread = () => { const a = [...ptrs.values()]; return Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y) || 1; };

c.addEventListener("pointerdown", e => {
  if (e.target !== c) return;
  ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
  try { c.setPointerCapture(e.pointerId); } catch (err) { }
  if (ptrs.size === 1) {
    dragX = panX = downX = e.clientX; dragY = panY = downY = e.clientY;
    moveAmt = 0; downT = performance.now(); dragging = false; panning = false;
  } else if (ptrs.size === 2) {
    const cen = ptrCenter(); pinchLen = pinchSpread(); pinchCX = cen[0]; pinchCY = cen[1];
    dragging = false; panning = true; moveAmt = 99;
  }
});

c.addEventListener("pointermove", e => {
  if (!ptrs.has(e.pointerId)) return;
  ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (ptrs.size >= 2) {
    if (WK.on) {
      const len2 = pinchSpread();
      if (pinchLen > 0 && len2 > 0) WK.eye = clamp(WK.eye * (len2 / pinchLen), 1.15, 5.6);
      pinchLen = len2; moveAmt = 99; return;
    }
    const len = pinchSpread(), cen = ptrCenter();
    if (pinchLen > 0) cam.dist = clamp(cam.dist * (pinchLen / len), 260, 2900);
    pinchLen = len;
    const cf = Math.cos(cam.yaw), sf = Math.sin(cam.yaw), sc = cam.dist / 600;
    const pdx = cen[0] - pinchCX, pdy = cen[1] - pinchCY;
    cam.tx += pdx * sc * cf + pdy * sc * sf;
    cam.tz += -pdx * sc * sf + pdy * sc * cf;
    pinchCX = cen[0]; pinchCY = cen[1]; moveAmt = 99; return;
  }
  const dx = e.clientX - dragX, dy = e.clientY - dragY;
  moveAmt = Math.max(moveAmt, Math.hypot(e.clientX - downX, e.clientY - downY));
  if (!dragging && !panning) {
    if (e.pointerType === "mouse" && e.shiftKey && !WK.on) panning = true;
    else if (Math.abs(e.clientX - downX) + Math.abs(e.clientY - downY) > 3) dragging = true;
  }
  if (WK.on) {
    if (dragging) {
      WK.yaw -= dx * 0.0034;
      WK.pitch = clamp(WK.pitch - dy * 0.0030, -1.20, 1.15);
      dragX = e.clientX; dragY = e.clientY;
    }
    return;
  }
  if (dragging) { cam.yaw -= dx * 0.004; cam.pitch = clamp(cam.pitch - dy * 0.003, 0.06, 0.72); dragX = e.clientX; dragY = e.clientY; }
  if (panning) {
    const cf = Math.cos(cam.yaw), sf = Math.sin(cam.yaw), sc = cam.dist / 600;
    const pdx = e.clientX - panX, pdy = e.clientY - panY;
    cam.tx += pdx * sc * cf + pdy * sc * sf;
    cam.tz += -pdx * sc * sf + pdy * sc * cf;
    panX = e.clientX; panY = e.clientY;
  }
});

function endPointer(e, tap) {
  if (ptrs.has(e.pointerId)) ptrs.delete(e.pointerId);
  try { c.releasePointerCapture(e.pointerId); } catch (err) { }
  if (ptrs.size === 1) { const a = [...ptrs.values()][0]; dragX = panX = a.x; dragY = panY = a.y; }
  if (ptrs.size === 0) {
    const dur = performance.now() - downT;
    if (tap && moveAmt < 10 && dur < 700) late.pickAt(e.clientX, e.clientY);
    dragging = false; panning = false;
  }
}
c.addEventListener("pointerup", e => endPointer(e, true));
c.addEventListener("pointercancel", e => endPointer(e, false));
c.addEventListener("wheel", e => {
  e.preventDefault();
  if (WK.on) WK.eye = clamp(WK.eye - e.deltaY * 0.0016, 1.15, 5.6);
  else cam.dist = clamp(cam.dist * (1 + Math.sign(e.deltaY) * 0.08), 260, 2900);
}, { passive: false });

/* ===================== 摇杆 / 跑步键 ===================== */
(function () {
  const st = $("stick"), kn = $("knob"), rb = $("runbtn");
  const setKnob = (dx, dy) => { const l = Math.hypot(dx, dy), R = stick.R; const s = l > R ? R / l : 1; kn.style.transform = "translate(" + (dx * s) + "px," + (dy * s) + "px)"; };
  const stMove = e => {
    const r = st.getBoundingClientRect();
    const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    let dx = e.clientX - cx, dy = e.clientY - cy;
    const l = Math.hypot(dx, dy) || 1;
    if (l > stick.R) { dx *= stick.R / l; dy *= stick.R / l; }
    stick.dx = dx / stick.R; stick.dy = dy / stick.R;
    setKnob(dx, dy);
  };
  st.addEventListener("pointerdown", e => {
    e.preventDefault(); stick.on = true; stick.id = e.pointerId;
    try { st.setPointerCapture(e.pointerId); } catch (err) { }
    stMove(e);
  });
  st.addEventListener("pointermove", e => { if (stick.on && e.pointerId === stick.id) { e.preventDefault(); stMove(e); } });
  const stEnd = e => { if (e.pointerId === stick.id) { stick.on = false; stick.dx = 0; stick.dy = 0; setKnob(0, 0); } };
  st.addEventListener("pointerup", stEnd);
  st.addEventListener("pointercancel", stEnd);
  const runSet = v => { WK.run = v; rb.classList.toggle("on", v); };
  rb.addEventListener("pointerdown", e => { e.preventDefault(); runSet(true); });
  rb.addEventListener("pointerup", e => { e.preventDefault(); runSet(false); });
  rb.addEventListener("pointercancel", () => runSet(false));
  rb.addEventListener("pointerleave", () => runSet(false));
})();

/* ===================== 键盘 ===================== */
window.addEventListener("keydown", e => {
  const k = e.key.toLowerCase();
  if (k === "f") { setWalk(!WK.on); return; }
  keys[k] = true;
  if (k.indexOf("arrow") === 0) e.preventDefault();
});
window.addEventListener("keyup", e => { keys[e.key.toLowerCase()] = false; });
window.addEventListener("blur", () => { for (const k in keys) keys[k] = false; WK.run = false; });

/* ===================== 按钮 ===================== */
$("walkbtn").addEventListener("click", e => { e.preventDefault(); setWalk(!WK.on); });
$("reset").addEventListener("click", e => { e.preventDefault(); goHome(); });

/* ===================== 时间滑杆 ===================== */
let tweenT = null;
const slider = $("time-slider"), tlabel = $("time-label");
function setHour(h, fromSys) {
  if (!fromSys) { state.SYS_TIME = false; if (typeof late.updateSettingsUI === "function") late.updateSettingsUI(); }
  TT.hour = clamp(h, 0, 24);
  const hh = Math.floor(TT.hour), mm = Math.round((TT.hour - hh) * 60);
  tlabel.textContent = (hh < 10 ? "0" : "") + hh + ":" + (mm < 10 ? "0" : "") + mm;
  slider.value = TT.hour;
  TT.night = clamp((Math.abs(TT.hour - 12.4) - 4.9) / 1.2, 0, 1);
  TT.key = (TT.key | 0) + 1;
}
function sysHourNow() { const d = new Date(); return d.getHours() + d.getMinutes() / 60 + d.getSeconds() / 3600; }

slider.addEventListener("input", () => { state.SYS_TIME = false; setHour(parseFloat(slider.value)); if (typeof late.updateSettingsUI === "function") late.updateSettingsUI(); });
setHour(sysHourNow(), true);
/* ===================== v5 WEBGL · 校园数据层 ===================== */

export { keys, stick, walkCollide, nearSafe, setWalk, updateWalk, dragging, panning, dragX, dragY, panX, panY, downX, downY, moveAmt, downT, ptrs, pinchLen, pinchCX, pinchCY, ptrCenter, pinchSpread, endPointer, tweenT, slider, tlabel, setHour, sysHourNow };

// 供早于本模块执行的模块延迟解析（原单文件中该符号在使用方之后定义）
late.setWalk = setWalk;
