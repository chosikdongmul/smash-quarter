'use strict';
// 거너 기술 + 진필살기 새틀라이트 빔

// ---------- 거너 ----------
const muzzleSpr = new THREE.Sprite(new THREE.SpriteMaterial({ map: starTex, color: 0xffd36a, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
muzzleSpr.visible = false; scene.add(muzzleSpr);
const muzzleLight = new THREE.PointLight(0xffc266, 0, 14, 2); scene.add(muzzleLight);
let muzzleT = 0;
function muzzleFlash(p, s) {
  muzzleSpr.position.copy(p);
  muzzleSpr.scale.setScalar(s * (0.9 + Math.random() * 0.5));
  muzzleSpr.material.rotation = Math.random() * 6;
  muzzleSpr.visible = true; muzzleT = 0.05;
  muzzleLight.position.copy(p); muzzleLight.intensity = 70 * s;
}
function ejectCasing() {
  const g = tipPos(), rx = Math.cos(pl.yaw), rz = -Math.sin(pl.yaw);
  spawnDebris(g.x - Math.sin(pl.yaw) * 0.8, g.y, g.z - Math.cos(pl.yaw) * 0.8, rx * (2.5 + Math.random() * 2), 3 + Math.random() * 2, rz * (2.5 + Math.random() * 2), [0.95, 0.75, 0.3], 0.14, null, 2.5);
}
function fireBullets(n, spread, R, power) {
  if (CM.shots) { n += CM.shots; spread += 0.02; }   // 투사체 추가 강화
  const m = tipPos(), base = aim.p.clone().sub(m).normalize();
  for (let k = 0; k < n; k++) {
    const d = base.clone(); d.x += rnd(spread); d.y += rnd(spread); d.z += rnd(spread); d.normalize();
    const h = raycastVoxel(m.x, m.y, m.z, d.x, d.y, d.z, 70);
    const end = h ? new V3(h.px, h.py, h.pz) : m.clone().addScaledVector(d, 70);
    tracer(m, end);
    if (h) {
      explode(h.x + 0.5, h.y + 0.5, h.z + 0.5, R, power, { kind: 'hit', debris: 10, speed: 6, push: d, force: 3, self: false, dust: 4 });
      for (let j = 0; j < 4; j++) spawnP(SPARK, end.x, end.y, end.z, rnd(7), Math.random() * 6, rnd(7), 0.2, 0.1, 0.05);
    }
  }
  return { m, base };
}
function sSniper() {
  if (!canPlay()) return;
  const t = actx.currentTime;
  noise(t, 0.05, 'highpass', 3000, 9000, 1.0);
  tone(t, 0.25, 900, 70, 0.8, 'square');
  noise(t, 1.3, 'lowpass', 1800, 80, 0.75);
}
function sBzCharge(c) {
  if (!canPlay()) return;
  tone(actx.currentTime, 0.13, 220 + 900 * c, 240 + 950 * c, 0.1, 'sawtooth');
}
function sBzFire(c) {
  if (!canPlay()) return;
  const t = actx.currentTime;
  noise(t, 0.5 + 0.6 * c, 'bandpass', 2600, 280, 0.8, 0.7);
  tone(t, 0.6 + 0.4 * c, 620, 50, 0.6, 'sawtooth');
  tone(t, 0.4, 1900, 300, 0.2, 'sine');
}
function sRadio() {
  if (!canPlay()) return;
  const t = actx.currentTime;
  for (let k = 0; k < 3; k++) tone(t + k * 0.12, 0.08, 1250, 1240, 0.12, 'square');
}
function sBomber(dur) {
  if (!canPlay()) return;
  const t = actx.currentTime;
  tone(t, dur, 64, 46, 0.35, 'sawtooth');
  noise(t, dur, 'lowpass', 420, 180, 0.45);
}
function sWhistle(dur) {
  if (!canPlay()) return;
  tone(actx.currentTime, dur, 1500, 420, 0.16, 'sine');
}
function sHiss() {
  if (!canPlay()) return;
  noise(actx.currentTime, 0.9, 'highpass', 2000, 5200, 0.5);
}
function sFlame() {
  if (!canPlay()) return;
  noise(actx.currentTime, 0.24, 'bandpass', 300, 900, 0.5, 0.6);
}
// 뒤로 밀려나기 (반동)
function kickBack(d, sp, dur, busy, pose) {
  startAct({ id: 'kick', dur, busy, vel: { x: -d.x * sp, z: -d.z * sp }, update(a, dt) { const k = Math.exp(-4 * dt); a.vel.x *= k; a.vel.z *= k; return a.t < a.dur; }, pose });
}

// 1. 중저격총: 초장거리 대구경. 맞은 곳 안쪽과 주변이 자잘자잘하게 연쇄 폭발
SK.sniper = () => {
  const m = tipPos(), d = aim.p.clone().sub(m).normalize();
  const h = raycastVoxel(m.x, m.y, m.z, d.x, d.y, d.z, 400);
  const end = h ? new V3(h.px, h.py, h.pz) : m.clone().addScaledVector(d, 400);
  tracer(m, end, 0xfff0c0, 0.3, 0.22);
  tracer(m, end, 0xffffff, 0.09, 0.3);
  muzzleFlash(m, 3.4); ejectCasing();
  shockwave(m.x + d.x * 0.6, m.y + d.y * 0.6, m.z + d.z * 0.6, { dir: d, r1: 3.6, dur: 0.2, color: 0xfff0c8 });
  vaporCone(m.clone().addScaledVector(d, 0.6), d, { dur: 0.25, opacity: 0.9 });
  const far = Math.min(24, m.distanceTo(end));
  for (let k = 4; k < far; k += 5) shockwave(m.x + d.x * k, m.y + d.y * k, m.z + d.z * k, { dir: d, r1: 1.6, dur: 0.22, color: 0xfff0c8, opacity: 0.6 });
  for (let k = 0; k < 8; k++) spawnP(SMOKE, m.x, m.y, m.z, d.x * (3 + Math.random() * 4) + rnd(1), 0.5 + Math.random(), d.z * (3 + Math.random() * 4) + rnd(1), 0.9, 0.25, 1.0);
  impactFrame(0.03, '#fff4dc'); hitstop = 0.05; zoomPunch = Math.max(zoomPunch, 0.07); shake = Math.max(shake, 0.6);
  recoil = 2.5;
  kickBack(d, 10, 0.16, false);
  sSniper();
  if (h) {
    shockwave(end.x, end.y, end.z, { r1: 6, dur: 0.3, color: 0xffd27a });
    lightPulse(end.x, end.y, end.z, 4, 0xffb050, 120);
    explode(end.x, end.y, end.z, 1.8, 1.9, { kind: 'hit', debris: 14, speed: 10, push: d, force: 5, self: false, dust: 4 });
    for (let k = 0; k < 14; k++) later(0.03 + k * 0.025 + Math.random() * 0.04, () => {
      const p = end.clone().addScaledVector(d, Math.random() * 4.5);
      p.x += rnd(2.2); p.y += rnd(1.6); p.z += rnd(2.2);
      explode(p.x, p.y, p.z, 1.0 + Math.random() * 0.8, 1.6, { kind: 'hit', debris: 8, speed: 9, force: 3, self: false, dust: 1, silent: k % 3 !== 0 });
      sparkBurst(p.x, p.y, p.z, 5, 9, [1, 0.8, 0.45]);
      spawnP(FIRE, p.x, p.y, p.z, 0, 2, 0, 0.3, 0.4, 1.0);
    });
  }
};

// 2. 레이저 바주카: 누르고 있으면 충전, 떼면 발사. 충전할수록 굵고 길고, 크게 밀려난다
const BZ_FULL = 2.0;
let bzHold = false, bzCharge = 0, bzSnd = 0, bzFull = false;
const bzGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: 0x5ef2ff, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
bzGlow.visible = false; scene.add(bzGlow);
function bzStart() { bzHold = true; bzCharge = 0; bzSnd = 0; bzFull = false; bzGlow.visible = true; }
function bzStop() { bzHold = false; bzCharge = 0; bzGlow.visible = false; }
function bzTick(dt) {
  bzCharge += dt;
  const c = Math.min(1, bzCharge / BZ_FULL), m = tipPos();
  bzGlow.position.copy(m); bzGlow.scale.setScalar(0.6 + c * 3 + Math.sin(bzCharge * 40) * 0.15 * c);
  for (let k = 0; k < 2 + c * 4; k++) {
    _w.set(rnd(1), rnd(1), rnd(1)).normalize();
    const r = 1 + Math.random() * 1.5;
    spawnP(GLOW, m.x + _w.x * r, m.y + _w.y * r, m.z + _w.z * r, -_w.x * r * 5, -_w.y * r * 5, -_w.z * r * 5, 0.2, 0.15, 0.03, [0.45, 0.95, 1]);
  }
  bzSnd -= dt;
  if (bzSnd <= 0) { bzSnd = 0.12; sBzCharge(c); }
  if (c >= 1 && !bzFull) { bzFull = true; shockwave(m.x, m.y, m.z, { r1: 3, dur: 0.25, color: 0x5ef2ff, dir: camera.getWorldDirection(new V3()).negate() }); }
  shake = Math.max(shake, c * 0.15);
}
function laserBeam(a, b, r, dur, col) {
  const L = a.distanceTo(b), d = b.clone().sub(a).normalize();
  const g = new THREE.Group(); g.position.copy(a).add(b).multiplyScalar(0.5); g.quaternion.setFromUnitVectors(Y_AXIS, d);
  const outer = new THREE.Mesh(fxCyl, fxMat(col, streakTex, 0.55)), core = new THREE.Mesh(fxCyl, fxMat(0xffffff, null, 1));
  outer.scale.set(r * 2.2, L, r * 2.2); core.scale.set(r * 0.8, L, r * 0.8);
  g.add(outer, core); scene.add(g);
  const kill = () => { scene.remove(g); outer.material.dispose(); core.material.dispose(); };
  addFx({ dispose: kill, update(f, dt) {
    const k = f.t / dur;
    if (k >= 1) { kill(); return false; }
    const w = k < 0.12 ? 1 + (0.12 - k) * 4 : 1 - (k - 0.12) / 0.88;
    outer.scale.set(r * 2.2 * w, L, r * 2.2 * w); core.scale.set(r * 0.8 * w, L, r * 0.8 * w);
    outer.rotation.y += dt * 20;
  } });
}
SK.bazooka = () => {
  const c = Math.min(1, Math.max(0.12, bzCharge / BZ_FULL));
  const m = tipPos(), d = aim.p.clone().sub(m).normalize();
  const L = 22 + 40 * c, R = 1.3 + 1.9 * c, end = m.clone().addScaledVector(d, L);
  laserBeam(m, end, 0.3 + 0.9 * c, 0.35 + 0.3 * c, 0x5ef2ff);
  for (let k = 1.5; k <= L; k += 1.2) {
    const p = m.clone().addScaledVector(d, k), i = Math.round(k);
    later(k / 160, () => {
      explode(p.x, p.y, p.z, R, 1.7 + 0.8 * c, { kind: 'hit', debris: 5 + 10 * c, speed: 10, push: d, force: 6, self: false, dust: 1, silent: i % 4 !== 0 });
      if (i % 3 === 0) shockwave(p.x, p.y, p.z, { dir: d, r1: R * 1.6, dur: 0.22, color: 0xaef8ff, opacity: 0.7 });
    });
  }
  later(L / 160, () => {
    explode(end.x, end.y, end.z, R * 1.7, 2.1, { debris: 80 + 180 * c, ringColor: 0xaef8ff, lightColor: 0x5ef2ff, fire: false });
    if (c > 0.6) ultImpact(end.x, end.y, end.z, R * 1.6, 0x5ef2ff, 1 + c);
  });
  muzzleFlash(m, 2 + 3 * c);
  shockwave(m.x, m.y, m.z, { dir: d, r1: 2 + 4 * c, dur: 0.25, color: 0xaef8ff });
  vaporCone(m.clone().addScaledVector(d, -1.4), d.clone().negate(), { dur: 0.3, opacity: 0.8 });
  for (let k = 0; k < 10 + 20 * c; k++) spawnP(SMOKE, m.x - d.x * 1.5, m.y, m.z - d.z * 1.5, -d.x * (4 + Math.random() * 8) + rnd(2), Math.random() * 2, -d.z * (4 + Math.random() * 8) + rnd(2), 0.9, 0.3, 1.3);
  if (c > 0.6) impactFrame(0.05, '#dffcff');
  hitstop = 0.03 + 0.07 * c; zoomPunch = Math.max(zoomPunch, 0.05 + 0.15 * c); shake = Math.max(shake, 0.4 + 1.8 * c);
  recoil = 3;
  // 충전한 만큼 크게 뒤로 날아간다
  pl.vel.y = Math.max(pl.vel.y, 2 + 6 * c); pl.onGround = false;
  kickBack(d, 6 + 26 * c, 0.2 + 0.35 * c, true, Q => { Q.brx = -0.35; Q.by = -0.05; Q.llx = -0.5; Q.lrx = 0.4; Q.alz = -0.6; });
  sBzFire(c);
};

// 3. 양자폭탄: 폭격기 그림자가 지나가며 거대 폭탄을 떨어뜨린다
const bomberGeo = (() => {
  const sh = new THREE.Shape();
  const half = [[0, 7.5], [0.8, 4.5], [0.9, 1.6], [9.5, -1.4], [9.5, -2.6], [0.9, -1.3], [0.8, -4.6], [3.4, -6.3], [3.4, -7.1], [0, -6.5]];
  sh.moveTo(0, 7.5);
  for (const [x, y] of half.slice(1)) sh.lineTo(x, y);
  for (const [x, y] of half.slice(1, -1).reverse()) sh.lineTo(-x, y);
  sh.closePath();
  const g = new THREE.ShapeGeometry(sh);
  g.rotateX(-Math.PI / 2);
  return g;
})();
const bombGeo = new THREE.BoxGeometry(0.9, 0.9, 2.4), finGeo = new THREE.BoxGeometry(1.6, 0.08, 0.5);
function quantumBlast(t) {
  impactFrame(0.08, '#dff6ff'); hitstop = 0.14; zoomPunch = 0.25; shake = Math.max(shake, 3.2);
  explode(t.x, t.y + 0.5, t.z, 7.5, 2.6, { debris: 420, up: 1.4, ringColor: 0xa8f0ff, lightColor: 0x7fe8ff });
  ultImpact(t.x, t.y, t.z, 7, 0x7fe8ff, 2);
  pillar(t.x, t.y - 0.5, t.z, { r: 3.5, h: 45, dur: 0.6, color: 0x7fe8ff });
  // 양자: 하얀 구가 부풀었다가 한 점으로 빨려 들어간 뒤 한 번 더 터진다
  const sph = new THREE.Mesh(voidGeo, new THREE.MeshBasicMaterial({ color: 0xcff8ff, transparent: true, opacity: 0.9, depthWrite: false, blending: THREE.AdditiveBlending }));
  sph.position.set(t.x, t.y + 1, t.z); scene.add(sph);
  addFx({ mesh: sph, update(f) {
    const k = f.t;
    if (k >= 0.7) return false;
    const R = k < 0.3 ? 10 * (1 - (1 - k / 0.3) ** 3) : 10 * (1 - (k - 0.3) / 0.4) ** 2;
    sph.scale.setScalar(Math.max(0.05, R)); sph.material.opacity = 0.9 * (k < 0.3 ? 1 - k : 0.7);
  } });
  later(0.35, () => warpRing(new V3(t.x, t.y + 1, t.z), 16, 0.5, 0.35, 0x7fe8ff));
  later(0.72, () => {
    explode(t.x, t.y, t.z, 5.5, 2.2, { debris: 220, ringColor: 0xffffff, lightColor: 0x9ff0ff, fire: false });
    shockwave(t.x, t.y + 0.5, t.z, { r1: 30, dur: 0.6, color: 0x9ff0ff });
    screenFlash(0.3, '#e0fbff'); shake = Math.max(shake, 2);
  });
}
SK.qbomb = () => {
  const tgt = groundPoint(aim.p, aim.n);
  castAct('raise', 0.5); sRadio();
  let dx = tgt.x - pl.pos.x, dz = tgt.z - pl.pos.z, dl = Math.hypot(dx, dz);
  if (dl < 0.5) { dx = Math.sin(pl.yaw); dz = Math.cos(pl.yaw); dl = 1; }
  dx /= dl; dz /= dl;
  const mark = new THREE.Mesh(fxPlane, new THREE.MeshBasicMaterial({ map: ringTex, color: 0xff4a3a, transparent: true, depthWrite: false, side: THREE.DoubleSide }));
  mark.rotation.x = -Math.PI / 2; mark.position.set(tgt.x, tgt.y + 0.1, tgt.z); mark.scale.setScalar(16);
  const shadow = new THREE.Mesh(bomberGeo, new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.42, depthWrite: false, side: THREE.DoubleSide }));
  shadow.rotation.y = Math.atan2(-dx, -dz); shadow.scale.setScalar(1.3); shadow.visible = false;
  const bomb = new THREE.Group();
  const bm = new THREE.MeshLambertMaterial({ color: 0x2a2f38 }), band = new THREE.MeshBasicMaterial({ color: 0x7fe8ff });
  bomb.add(new THREE.Mesh(bombGeo, bm));
  const b2 = new THREE.Mesh(bombGeo, band); b2.scale.set(1.06, 1.06, 0.12); bomb.add(b2);
  const f1 = new THREE.Mesh(finGeo, bm); f1.position.z = -1.1; const f2 = f1.clone(); f2.rotation.z = Math.PI / 2; bomb.add(f1, f2);
  bomb.visible = false;
  scene.add(mark, shadow, bomb);
  const SP = 36, START = 0.5, FROM = 60, DROP = 20, FALL = 1.2, top = tgt.y + 40, lock = lockNear(tgt, 9);
  const kill = () => { scene.remove(mark, shadow, bomb); mark.material.dispose(); shadow.material.dispose(); bm.dispose(); band.dispose(); };
  addFx({ dispose: kill, update(f, dt) {
    mark.material.opacity = 0.5 + 0.5 * (((f.t * 6) | 0) % 2);
    // 터지기 직전까지 표적을 따라간다
    if (!f.boom && followLock(lock, tgt, dt, 22)) mark.position.set(tgt.x, tgt.y + 0.1, tgt.z);
    const st = f.t - START;
    if (st >= 0) {
      if (!f.snd) { f.snd = true; sBomber(3.2); }
      const off = -FROM + SP * st;
      shadow.visible = off < FROM;
      shadow.position.set(tgt.x + dx * off, tgt.y + 0.25, tgt.z + dz * off);
      const rel = st - (FROM - DROP) / SP;      // 폭탄을 놓는 순간부터
      if (rel >= 0 && !f.boom) {
        if (!bomb.visible) { bomb.visible = true; sWhistle(FALL); }
        const k = Math.min(1, rel / FALL), hx = -DROP * (1 - k);
        bomb.position.set(tgt.x + dx * hx, top - (top - tgt.y) * k * k, tgt.z + dz * hx);
        bomb.lookAt(bomb.position.x + dx * DROP / FALL, bomb.position.y - 2 * (top - tgt.y) * k / FALL, bomb.position.z + dz * DROP / FALL);
        if (k >= 1) { f.boom = true; bomb.visible = false; mark.visible = false; quantumBlast(tgt); }
      }
      if (f.boom && off >= FROM) { kill(); return false; }
    }
    return true;
  } });
};

// 4. 개틀링 건: 땅에 꽂히는 대형 개틀링을 불러 커서 쪽으로 쏟아붓는다. 과열되면 멈춘다
let turret = null;
function buildTurret() {
  const g = new THREE.Group(), geos = [], mats = [];
  const box = (p, w, h, d, c, x, y, z, mat) => {
    const geo = new THREE.BoxGeometry(w, h, d), m = mat || new THREE.MeshLambertMaterial({ color: c });
    geos.push(geo); if (!mat) mats.push(m);
    const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = true; p.add(o); return o;
  };
  box(g, 1.5, 0.35, 1.5, 0x3a3f46, 0, 0.17, 0);
  box(g, 0.3, 1.4, 0.3, 0x2a2d33, 0, -0.6, 0);
  box(g, 0.36, 1.0, 0.36, 0x4a5058, 0, 0.8, 0);
  const head = new THREE.Group(); head.position.y = 1.4; g.add(head);
  const pitch = new THREE.Group(); head.add(pitch);
  box(pitch, 0.95, 0.75, 1.15, 0x4a5a2e, 0, 0, 0);
  box(pitch, 0.5, 0.5, 0.6, 0x6b5a32, -0.72, -0.1, 0);
  box(pitch, 0.12, 0.4, 0.12, 0x1e2026, 0.25, 0.1, -0.7);
  box(pitch, 0.12, 0.4, 0.12, 0x1e2026, -0.25, 0.1, -0.7);
  const barrels = new THREE.Group(); barrels.position.z = 0.55; pitch.add(barrels);
  const hot = new THREE.MeshLambertMaterial({ color: 0x2a2d33, emissive: 0x000000 }); mats.push(hot);
  for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; box(barrels, 0.13, 0.13, 2.0, 0, Math.cos(a) * 0.22, Math.sin(a) * 0.22, 1.0, hot); }
  box(barrels, 0.66, 0.66, 0.14, 0x1e2026, 0, 0, 1.75);
  box(barrels, 0.6, 0.6, 0.14, 0x1e2026, 0, 0, 0.5);
  const flash = new THREE.Sprite(new THREE.SpriteMaterial({ map: starTex, color: 0xffd36a, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
  flash.position.set(0, 0, 2.2); flash.visible = false; pitch.add(flash);
  return { g, head, pitch, barrels, hot, flash, dispose() { scene.remove(g); for (const x of geos) x.dispose(); for (const x of mats) x.dispose(); flash.material.dispose(); } };
}
SK.gatling = (s, chest, dir, hd) => {
  if (turret) turret.stop = true;
  const px = pl.pos.x + hd.x * 3, pz = pl.pos.z + hd.z * 3, gy = topY(Math.floor(px), Math.floor(pz));
  const T = buildTurret();
  T.g.position.set(px, gy + 14, pz); T.g.scale.setScalar(1.5); T.head.rotation.y = pl.yaw;
  scene.add(T.g);
  castAct('raise', 0.35); sRadio(); sWhoosh(0.7);
  const me = { stop: false };
  turret = me;
  const FALL = 0.28, HEAT = 6;
  addFx({ dispose: () => T.dispose(), heat: 0, spin: 0, acc: 0, n: 0, update(f, dt) {
    if (!f.land) {
      const k = Math.min(1, f.t / FALL);
      T.g.position.y = gy + 14 * (1 - k * k);
      if (k >= 1) {
        f.land = f.t;
        explode(px, gy + 0.3, pz, 1.7, 1.4, { kind: 'hit', debris: 18, speed: 9, force: 4, self: false, dust: 8 });
        shockwave(px, gy + 0.3, pz, { r1: 6, dur: 0.3, color: 0xfff0c8 });
        dustRing(px, gy, pz, 30, 4, 9, groundCol(px, gy, pz), 0.8);
        shake = Math.max(shake, 0.6); sSlam();
      }
      return true;
    }
    if (f.dead !== undefined) {
      // 과열: 김을 뿜으며 땅속으로 가라앉는다
      const k = (f.t - f.dead) / 0.8;
      T.g.position.y = gy - k * 3.3;
      if (Math.random() < 0.6) spawnP(SMOKE, px + rnd(0.6), gy + 1.6, pz + rnd(0.6), rnd(1), 3 + Math.random() * 2, rnd(1), 1.0, 0.4, 1.6, [0.95, 0.95, 0.95]);
      if (k >= 1) { if (turret === me) turret = null; T.dispose(); return false; }
      return true;
    }
    // 커서 쪽으로 머리를 돌린다
    const mz = T.pitch.localToWorld(new V3(0, 0, 2.2));
    const ddx = aim.p.x - px, ddz = aim.p.z - pz, ddy = aim.p.y - (gy + 2.1);
    T.head.rotation.y = lerpAngle(T.head.rotation.y, Math.atan2(ddx, ddz), 1 - Math.exp(-10 * dt));
    T.pitch.rotation.x = -Math.atan2(ddy, Math.hypot(ddx, ddz));
    const up = Math.min(1, (f.t - f.land) / 1.0), rate = 6 + 22 * up;
    f.heat += dt / HEAT;
    T.barrels.rotation.z += dt * rate * 1.3;
    T.hot.emissive.setRGB(f.heat ** 2 * 1.0, f.heat ** 2 * 0.32, f.heat ** 2 * 0.05);
    T.flash.visible = false;
    f.acc += dt * rate;
    while (f.acc >= 1) {
      f.acc -= 1; f.n++;
      const d = aim.p.clone().sub(mz).normalize();
      d.x += rnd(0.035); d.y += rnd(0.03); d.z += rnd(0.035); d.normalize();
      const h = raycastVoxel(mz.x, mz.y, mz.z, d.x, d.y, d.z, 90);
      const end = h ? new V3(h.px, h.py, h.pz) : mz.clone().addScaledVector(d, 90);
      tracer(mz, end, 0xffd27a, 0.1, 0.06);
      if (h) {
        const heavy = f.n % 6 === 0;
        explode(h.x + 0.5, h.y + 0.5, h.z + 0.5, heavy ? 1.8 : 1.3, heavy ? 1.4 : 1.1, { kind: 'hit', debris: 6, speed: 7, push: d, force: 3, self: false, dust: 2, silent: f.n % 3 !== 0 });
        for (let j = 0; j < 3; j++) spawnP(SPARK, end.x, end.y, end.z, rnd(7), Math.random() * 6, rnd(7), 0.2, 0.1, 0.05);
      }
      T.flash.visible = true; T.flash.scale.setScalar(1.2 + Math.random()); T.flash.material.rotation = Math.random() * 6;
      spawnDebris(mz.x - d.x * 1.6, mz.y, mz.z - d.z * 1.6, rnd(3), 3 + Math.random() * 2, rnd(3), [0.95, 0.75, 0.3], 0.12, null, 2);
      if (f.n % 2 === 0) sGun();
      shake = Math.max(shake, 0.06);
    }
    if (f.heat >= 1 || me.stop) {
      f.dead = f.t;
      sHiss();
      for (let k = 0; k < 20; k++) spawnP(SMOKE, mz.x, mz.y, mz.z, rnd(3), 2 + Math.random() * 3, rnd(3), 1.2, 0.4, 1.8, [0.95, 0.95, 0.95]);
      sparkBurst(mz.x, mz.y, mz.z, 14, 8, [1, 0.6, 0.3]);
    }
    return true;
  } });
};

// 5. 화염강타: 움직이면서 쏘는 화염방사기. 어마어마한 불꽃
let flameSnd = 0;
SK.flamer = () => {
  const m = tipPos(), d = aim.p.clone().sub(m).normalize();
  for (let k = 0; k < 12; k++) {
    const v = d.clone(); v.x += rnd(0.2); v.y += rnd(0.12); v.z += rnd(0.2); v.normalize();
    const sp = 16 + Math.random() * 10;
    spawnP(FIRE, m.x + d.x * 0.3, m.y + d.y * 0.3, m.z + d.z * 0.3, v.x * sp, v.y * sp + 1, v.z * sp, 0.38 + Math.random() * 0.25, 0.25, 1.6 + Math.random() * 0.9);
  }
  if (Math.random() < 0.5) spawnP(SMOKE, m.x + d.x * 6, m.y + 1, m.z + d.z * 6, d.x * 4, 2, d.z * 4, 1.2, 0.6, 1.8);
  for (let k = 0; k < 2; k++) {
    const v = d.clone(); v.x += rnd(0.16); v.y += rnd(0.1); v.z += rnd(0.16); v.normalize();
    const h = raycastVoxel(m.x, m.y, m.z, v.x, v.y, v.z, 11);
    if (h) {
      explode(h.x + 0.5, h.y + 0.5, h.z + 0.5, 1.5, 1.3, { kind: 'hit', debris: 4, speed: 5, push: v, force: 2, self: false, dust: 0, silent: true });
      for (let j = 0; j < 3; j++) spawnP(FIRE, h.px, h.py, h.pz, rnd(2), 2 + Math.random() * 3, rnd(2), 0.5 + Math.random() * 0.5, 0.4, 1.3);
    }
  }
  muzzleLight.position.copy(m); muzzleLight.intensity = 45; muzzleT = 0.08;
  recoil = Math.min(0.6, recoil + 0.2); shake = Math.max(shake, 0.06);
  flameSnd--;
  if (flameSnd <= 0) { flameSnd = 4; sFlame(); }
};

// ---------- 거너: 새틀라이트 빔 ----------
// 우클릭을 누른 채 땅에 선을 긋고, 떼면 위성이 그 선을 따라 빔을 내리꽂는다
const SAT_MAX = 40, SAT_DUR = 4.5;   // 선 최대 길이(칸) · 빔이 훑는 시간(초)
let satPath = [], satLen = 0, satPrev = null;
const satPrevMat = new THREE.MeshBasicMaterial({ color: 0xff4a3a, transparent: true, opacity: 0.9, depthWrite: false, blending: THREE.AdditiveBlending });
function satDraw() {
  const p = groundPoint(aim.p, aim.n); p.y += 0.18;
  const last = satPath[satPath.length - 1];
  if (last) {
    const d = Math.hypot(p.x - last.x, p.z - last.z);
    if (d < 0.8) return;
    const room = SAT_MAX - satLen;
    if (room < 0.4) return;
    if (d > room) p.lerpVectors(last, p, room / d);
    satLen += Math.min(d, room);
  }
  satPath.push(p);
  if (satPath.length >= 2) {
    const g = boltGeo(satPath, 0.24);
    if (satPrev) { satPrev.geometry.dispose(); satPrev.geometry = g; }
    else { satPrev = new THREE.Mesh(g, satPrevMat); scene.add(satPrev); }
  }
}
function satClear() {
  satPath = []; satLen = 0;
  if (satPrev) { scene.remove(satPrev); satPrev.geometry.dispose(); satPrev = null; }
}
function beamHit(p, i) {
  // 같은 곳을 오래 지져도 바닥까지 뚫리지 않게, 그은 높이보다 3칸 아래까지만
  const x = p.x, z = p.z, ty = Math.max(topY(Math.floor(x), Math.floor(z)), p.y - 3);
  explode(x, ty - 0.5, z, 3.0, 2.6, { kind: 'hit', up: 1.5, down: 2.6, debris: 14, speed: 13, lift: 1.7, force: 9, self: false, dust: 2 });
  if (ty > p.y + 5) explode(x, p.y, z, 3.0, 2.6, { kind: 'hit', up: 2, down: 2, debris: 8, speed: 10, force: 6, self: false, dust: 1 });
  if (i % 3 === 0) { shockwave(x, ty + 0.2, z, { r1: 6.5, dur: 0.3, color: 0xffd27a }); sparkBurst(x, ty + 0.5, z, 10, 16, [1, 0.85, 0.5]); }
  for (let j = 0; j < 3; j++) spawnP(FIRE, x + rnd(1.5), ty + Math.random(), z + rnd(1.5), rnd(2), 5 + Math.random() * 6, rnd(2), 0.4 + Math.random() * 0.3, 0.5, 1.2);
  if (i % 2 === 0) spawnP(SMOKE, x + rnd(1.5), ty + 0.5, z + rnd(1.5), rnd(1), 2 + Math.random() * 2, rnd(1), 1.6, 0.8, 2);
}
SK.satellite = () => {
  const path = satPath.map(p => p.clone());
  // 그은 선을 그대로 따라가지 않고 모서리를 뭉개서 대충만 따라간다
  let pts = path;
  for (let it = 0; it < 3 && pts.length > 2; it++) {
    const o = [pts[0]];
    for (let i = 0; i < pts.length - 1; i++) o.push(pts[i].clone().lerp(pts[i + 1], 0.25), pts[i].clone().lerp(pts[i + 1], 0.75));
    o.push(pts[pts.length - 1]); pts = o;
  }
  const cum = [0];
  for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i].x - pts[i - 1].x, pts[i].z - pts[i - 1].z));
  const total = cum[cum.length - 1] || 1;
  const along = u => {
    const d = u * total;
    let i = 1;
    while (i < pts.length - 1 && cum[i] < d) i++;
    const seg = cum[i] - cum[i - 1] || 1;
    return pts[i - 1].clone().lerp(pts[i], Math.min(1, Math.max(0, (d - cum[i - 1]) / seg)));
  };
  ultDimSet(0.55);
  sSatLock();
  startAct({ id: 'satcall', busy: true, moveMul: 0, dur: 0.9, update: a => a.t < a.dur, pose(Q, a) {
    const k = Math.min(1, a.t / 0.2);
    Q.alx = -3.0 * k; Q.alz = -0.2 * k; Q.hx = -0.45 * k; Q.by = -0.05 * k;
  } });
  const LOCK = 0.9;
  const guide = new THREE.Mesh(boltGeo(path, 0.3), new THREE.MeshBasicMaterial({ color: 0xff3a2a, transparent: true, opacity: 1, depthWrite: false, blending: THREE.AdditiveBlending }));
  const laser = new THREE.Mesh(fxCyl, fxMat(0xff4a3a, null, 0.9));
  laser.position.set(pts[0].x, pts[0].y + 60, pts[0].z); laser.scale.set(0.08, 120, 0.08);
  const beam = new THREE.Group();
  const outer = new THREE.Mesh(fxCyl, fxMat(0xff9a2a, streakTex, 0.45)), mid = new THREE.Mesh(fxCyl, fxMat(0xffd27a, null, 0.75)), core = new THREE.Mesh(fxCyl, fxMat(0xffffff, null, 1));
  outer.scale.set(3.2, 1, 3.2); mid.scale.set(1.7, 1, 1.7); core.scale.set(0.75, 1, 0.75);
  beam.add(outer, mid, core); beam.visible = false;
  const spot = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: 0xffc060, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.95 }));
  spot.visible = false;
  scene.add(guide, laser, beam, spot);
  const kill = () => { scene.remove(guide, laser, beam, spot); guide.geometry.dispose(); guide.material.dispose(); laser.material.dispose(); for (const m of [outer, mid, core]) m.material.dispose(); spot.material.dispose(); };
  // 빔은 선 길이와 상관없이 SAT_DUR 동안 느릿느릿 훑는다. 목표점을 늦게 쫓아가고 조금 흔들려서 러프하게 지나감
  const bp = pts[0].clone();
  addFx({ dispose: kill, n: 0, tick: 0, end: 0, update(f, dt) {
    if (f.t < LOCK) {
      guide.material.opacity = ((f.t * 10) | 0) % 2 ? 1 : 0.35;
      laser.material.opacity = 0.5 + Math.random() * 0.5;
      return true;
    }
    if (!f.on) {
      f.on = true; laser.visible = false; beam.visible = spot.visible = true;
      impactFrame(0.06, '#fff3c8'); hitstop = 0.08; zoomPunch = Math.max(zoomPunch, 0.14); shake = Math.max(shake, 1.8);
      screenFlash(0.25, '#fff0c0');
      sBeam(SAT_DUR + 0.8); sBoom(0.9, 1);
      const p0 = pts[0];
      pillar(p0.x, p0.y - 0.5, p0.z, { r: 5, h: 30, dur: 0.4, color: 0xffd27a });
      shockwave(p0.x, p0.y + 0.3, p0.z, { r1: 14, dur: 0.45, color: 0xffd27a });
    }
    const bt = f.t - LOCK, u = Math.min(1, bt / SAT_DUR);
    if (bt < SAT_DUR + 0.5) {
      const tg = along(u);
      tg.x += Math.sin(bt * 1.7) * 0.9 + Math.sin(bt * 4.3) * 0.35;
      tg.z += Math.sin(bt * 2.3 + 1) * 0.9 + Math.sin(bt * 3.7) * 0.35;
      const k = 1 - Math.exp(-2.6 * dt);
      bp.x += (tg.x - bp.x) * k; bp.z += (tg.z - bp.z) * k; bp.y = tg.y;
      f.tick -= dt;
      if (f.tick <= 0) { f.tick = 0.09; beamHit(bp, f.n++); }
      guide.material.opacity = Math.max(0, guide.material.opacity - dt * 0.8);
    } else f.end += dt;
    const p = bp, gy = topY(Math.floor(p.x), Math.floor(p.z));
    const w = (f.end ? Math.max(0, 1 - f.end / 0.35) : 1) * (0.9 + Math.random() * 0.2);
    beam.position.set(p.x, gy + 60, p.z); beam.scale.set(w, 120, w);
    outer.rotation.y += dt * 12;
    spot.position.set(p.x, gy + 0.6, p.z); spot.scale.setScalar(10 * w + 2);
    spot.material.opacity = 0.95 * w;
    shake = Math.max(shake, 0.6 * w);
    if (f.end > 0 && !f.fin) {
      f.fin = true;
      const q = bp, qy = topY(Math.floor(q.x), Math.floor(q.z));
      explode(q.x, qy - 0.5, q.z, 5.2, 2.6, { debris: 260, up: 1.4, down: 1.6, ringColor: 0xffe0a0, lightColor: 0xffb050 });
      ultImpact(q.x, qy, q.z, 5.5, 0xffc060, 2);
      later(0.4, () => ultDimSet(0));
    }
    if (f.end > 0.35) { kill(); return false; }
    return true;
  } });
};

// 조준 방향 계산 + 몸 돌리기 (기술·기본 공격 공용)
function aimDirs() {
  const chest = new V3(pl.pos.x, pl.pos.y + 1.15, pl.pos.z);
  const dir = aim.p.clone().sub(chest);
  if (dir.lengthSq() < 1e-4) return null;
  dir.normalize();
  const hd = new V3(dir.x, 0, dir.z);
  if (hd.lengthSq() < 1e-4) hd.set(Math.sin(pl.yaw), 0, Math.cos(pl.yaw));
  hd.normalize();
  pl.yaw = Math.atan2(hd.x, hd.z);
  pg.rotation.y = lerpAngle(pg.rotation.y, pl.yaw, 0.6);
  pg.updateMatrixWorld(true);
  return { chest, dir, hd };
}

// ================= 직업 등록 =================
defineClass('gunner', {
  name: '거너',
  desc: '총알과 폭탄을 쏟아붓는 연사 파괴자',
  icon: '<rect x="2" y="9" width="14" height="5" rx="1" fill="currentColor" stroke="none"/><rect x="16" y="10.5" width="6" height="2" fill="currentColor" stroke="none"/><rect x="5" y="14" width="4" height="6" rx="1" fill="currentColor" stroke="none"/>',
  color: ['#4f7d3a', '#2e4d22'],
  order: 2,
  unlock: { anyLv: 15, gold: 6000 },   // 열기 조건 (meta.js)
  look: { shirt: 0x5f7a3a, pants: 0x7a6646, boots: 0x2f2a24, belt: 0x3a3a2e },
  skills: [
    { id: 'sniper', lv: 1, name: '중저격총', tip: '중저격총 — 초장거리 대구경 저격. 맞은 곳이 자잘하게 연쇄 폭발합니다', cd: 1.1, aim: 'box', lock: 0.35 },
    { id: 'bazooka', lv: 3, name: '레이저 바주카', tip: '레이저 바주카 — 누르고 있으면 충전, 떼면 발사. 충전할수록 굵고 길고 크게 밀려납니다', cd: 1.2, aim: 'box', hold: true, lock: 0.2 },
    { id: 'qbomb', lv: 5, name: '양자폭탄', tip: '양자폭탄 — 폭격기를 불러 조준한 곳에 거대 폭탄을 떨어뜨립니다', cd: 7, aim: 'ring', R: 8, lock: 0.4 },
    { id: 'gatling', lv: 10, name: '개틀링 건', tip: '개틀링 건 — 땅에 꽂히는 개틀링을 불러 커서 쪽으로 쏩니다. 과열되면 멈춥니다', cd: 9, aim: 'none', lock: 0.3 },
    { id: 'flamer', lv: 15, name: '화염강타', tip: '화염강타 — 누르고 있으면 어마어마한 불꽃을 뿜습니다 (쏘면서 이동 가능)', cd: 0.05, aim: 'box', move: true },
    { id: 'satellite', lv: 20, name: '새틀라이트 빔', tip: '진필살기 새틀라이트 빔 — 우클릭한 채로 땅에 선을 그으면 위성 빔이 그 선을 따라 내리꽂힙니다', cd: 15, aim: 'draw', R: 2.4, lock: 0.5, ult: true },
    { id: 'mecha', lv: 25, name: '기갑강림', tip: '각성기 기갑강림 — 디지털 차원문 너머에서 거대 이족보행 메카를 불러냅니다. 미사일·양팔 캐논·가슴 주포로 주변을 쓸어버립니다', cd: 30, aim: 'ring', R: 6, lock: 0.5, awk: true }
  ],
  // 기본 공격 (좌클릭). 다음 공격까지 기다릴 시간(초)을 돌려준다
  basic: () => {
    for (let k = 0; k < 3; k++) later(k * 0.055, () => {
      const { m } = fireBullets(1, 0.012, 1.3, 1.05);
      muzzleFlash(m, 0.9); ejectCasing();
      recoil = Math.min(1.2, recoil + 0.4); shake = Math.max(shake, 0.06);
      sGun();
    });
    return 0.34;
  },
  // 몸에 붙는 장비·무기. 망토(cape)·빛(glow)·총(guns)이 있으면 돌려준다
  gear({ root, hips, torsoG, headG, armL, armR, legL, legR, hand, tip, L }) {
    let cape = null, glow = null, guns = null;
    const strap = part(torsoG, 0.1, 0.82, 0.05, 0xc9a04a, 0, 0.36, 0.21); strap.rotation.z = 0.75;   // 탄띠
    part(torsoG, 0.5, 0.52, 0.24, 0x4a5a2e, 0, 0.38, -0.3);                      // 배낭
    part(headG, 0.52, 0.14, 0.52, 0x3d4f26, 0, 0.47, 0);                          // 모자
    part(headG, 0.5, 0.05, 0.22, 0x3d4f26, 0, 0.41, 0.34);
    part(headG, 0.5, 0.08, 0.05, 0x2a2a2a, 0, 0.33, 0.24);                        // 고글
    for (const sx of [-0.11, 0.11]) part(headG, 0.15, 0.11, 0.05, 0xffa53a, sx, 0.33, 0.255);
    const gR = grp(hand, 0, 0, 0), gS = grp(hand, 0, 0, 0), gB = grp(hand, 0, 0, 0), gF = grp(hand, 0, 0, 0), gT = grp(torsoG, 0, 0, 0);
    part(gR, 0.16, 0.2, 0.8, 0x30343c, 0, 0.02, 0.3);                             // 소총
    part(gR, 0.08, 0.08, 0.5, 0x1e2026, 0, 0.06, 0.92);
    part(gR, 0.2, 0.24, 0.22, 0x6b5a32, 0, -0.18, 0.28);
    part(gR, 0.12, 0.18, 0.3, 0x5a3a22, 0, -0.02, -0.22);
    part(gR, 0.05, 0.07, 0.12, 0x1e2026, 0, 0.15, 0.5);
    part(gS, 0.14, 0.2, 1.0, 0x2a2e36, 0, 0.02, 0.35);                            // 중저격총
    part(gS, 0.08, 0.08, 1.5, 0x1a1c22, 0, 0.06, 1.6);
    part(gS, 0.16, 0.14, 0.22, 0x1a1c22, 0, 0.06, 2.38);
    part(gS, 0.11, 0.11, 0.55, 0x111316, 0, 0.21, 0.4);
    part(gS, 0.13, 0.22, 0.36, 0x4a3a22, 0, -0.04, -0.3);
    for (const sx of [-0.07, 0.07]) part(gS, 0.04, 0.34, 0.04, 0x1e2026, sx, -0.16, 1.25);
    part(gB, 0.36, 0.36, 1.7, 0x3a5a7a, 0, 0.14, 0.35);                           // 레이저 바주카
    part(gB, 0.44, 0.44, 0.16, 0x5ef2ff, 0, 0.14, 1.18, true);
    part(gB, 0.44, 0.44, 0.12, 0x24384c, 0, 0.14, -0.5);
    part(gB, 0.14, 0.26, 0.16, 0x1e2026, 0, -0.12, 0.25);
    part(gB, 0.1, 0.12, 0.3, 0x5ef2ff, 0, 0.36, 0.3, true);
    part(gF, 0.16, 0.18, 0.9, 0x5a2a1e, 0, 0.02, 0.4);                            // 화염방사기
    part(gF, 0.1, 0.1, 0.42, 0x1e2026, 0, 0.04, 1.02);
    part(gF, 0.2, 0.2, 0.12, 0x2a2a2a, 0, 0.04, 1.26);
    part(gF, 0.06, 0.06, 0.08, 0x6fd0ff, 0, -0.05, 1.24, true);
    for (const sx of [-0.13, 0.13]) part(gT, 0.24, 0.56, 0.24, 0xc4402a, sx, 0.4, -0.46);   // 연료통
    guns = { rifle: gR, sniper: gS, bazooka: gB, flamer: gF, tank: gT };
    tip.position.set(0, 0.06, 1.22);
    return { cape, glow, guns };
  },
  // 서 있을 때 무기 드는 자세
  hold(P) {
    const up = -Math.PI / 2 - aimPitch - recoil * 0.3;
    P.arx = up; P.alx = up + 0.05; P.alz = 0.55; P.arz = -0.05; P.wp = Math.PI / 2; P.ty = -0.12;
    P.brx -= recoil * 0.07;
  },
});
BASIC.gunner = CLASSES.gunner.basic;
