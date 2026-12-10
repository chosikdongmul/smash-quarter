'use strict';
// 순간 조명, 화면 섬광

// ================= 빛 / 섬광 =================
const lights = [];
for (let i = 0; i < 3; i++) {
  const L = new THREE.PointLight(0xffa64d, 0, 30, 2);
  scene.add(L);
  lights.push({ L, t: 1, dur: 1, peak: 0 });
}
let lightIdx = 0;
function lightPulse(x, y, z, R, color = 0xffa64d, peak = 160) {
  const o = lights[lightIdx++ % lights.length];
  o.L.color.setHex(color);
  o.L.position.set(x, y + 1.5, z); o.L.distance = R * 7; o.t = 0; o.dur = 0.4; o.peak = peak * R;
}
const flashes = [];
const flashGeo = new THREE.IcosahedronGeometry(1, 1);
function flashSphere(x, y, z, R, color = 0xfff1b8) {
  const m = new THREE.Mesh(flashGeo, new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.95, depthWrite: false }));
  m.position.set(x, y, z);
  scene.add(m);
  flashes.push({ m, t: 0, dur: 0.2, R });
}
function updateFlashes(dt) {
  for (let i = flashes.length - 1; i >= 0; i--) {
    const f = flashes[i];
    f.t += dt;
    const k = f.t / f.dur;
    if (k >= 1) { scene.remove(f.m); f.m.material.dispose(); flashes.splice(i, 1); continue; }
    f.m.scale.setScalar(f.R * (0.35 + 0.85 * k));
    f.m.material.opacity = 0.95 * (1 - k);
  }
  for (const o of lights) {
    o.t += dt;
    const k = o.t / o.dur;
    o.L.intensity = k < 1 ? o.peak * (1 - k) * (1 - k) : 0;
  }
}
const flashEl = document.getElementById('flash');
let flashA = 0;
function screenFlash(a, color = '#ffffff') {
  a *= calmFx ? 0.25 : 0.7;
  if (a > flashA) { flashA = a; flashEl.style.background = color; }
}
function updateScreenFx(dt) {
  if (flashA > 0.003) { flashA *= Math.exp(-7 * dt); flashEl.style.opacity = flashA.toFixed(3); }
  else if (flashA) { flashA = 0; flashEl.style.opacity = '0'; }
  if (impactT > 0) {
    impactT -= dt;
    if (impactT <= 0) { gameWrap.style.filter = ''; screenFlash(0.35, impactCol); }
  }
}
