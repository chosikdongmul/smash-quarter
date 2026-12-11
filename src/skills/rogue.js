'use strict';
// 도적 기술 + 진필살기 그림자 군단
// 모든 기술이 필살기처럼: 순간 정적 → 거대한 빛의 베기 자국(slashMark) → 늦게 터지는 폭발

// ---------- 도적 공용 ----------
const RG_COL = 0x9a7bff, RG_LT = 0xd9ccff;
// 플레이어가 사라져 있는 동안 (그림자 군단): 모델을 숨기고 피해를 받지 않는다 (combat/health.js가 본다)
let plVanish = false;

// 잔상: 지금 캐릭터 모습을 반투명하게 복사해 잠깐 남긴다
function afterimage(x, y, z, yaw, col = RG_COL, dur = 0.3, src = pg) {
  const g = src.clone(true);
  const mat = new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending });
  const rm = [];
  g.traverse(o => { if (o.isMesh) { if (o.material === silMat) rm.push(o); else { o.material = mat; o.castShadow = false; } } else if (o.isSprite) rm.push(o); });
  for (const o of rm) o.parent.remove(o);
  g.position.set(x, y, z); g.rotation.set(0, yaw, 0); g.visible = true;
  scene.add(g);
  const kill = () => { scene.remove(g); mat.dispose(); };
  addFx({ dispose: kill, update(f) {
    const k = f.t / dur;
    if (k >= 1) { kill(); return false; }
    mat.opacity = 0.55 * (1 - k);
  } });
}
// 순간이동 연기
function blinkFx(x, y, z, col = RG_COL) {
  for (let k = 0; k < 6; k++) spawnP(SMOKE, x + rnd(0.5), y + 0.3 + Math.random() * 1.4, z + rnd(0.5), rnd(2.5), 0.5 + Math.random() * 1.5, rnd(2.5), 0.5 + Math.random() * 0.3, 0.4, 1.3, [0.16, 0.12, 0.26]);
  for (let k = 0; k < 5; k++) spawnP(GLOW, x + rnd(0.4), y + 0.5 + Math.random(), z + rnd(0.4), rnd(5), Math.random() * 3, rnd(5), 0.3, 0.25, 0.04, hexRgb(col));
  shockwave(x, y + 0.9, z, { r1: 2.2, dur: 0.18, color: col, opacity: 0.8 });
}
// (x, z) 근처에서 서 있을 수 있는 높이: 그 기둥의 맨 위 빈칸
function standY(x, z, yRef) {
  const y = topY(Math.floor(x), Math.floor(z));
  // 지붕 위처럼 너무 높으면 원래 높이에서 빈 곳을 찾는다
  if (y > yRef + 6) { for (let t = Math.floor(yRef); t < yRef + 6; t++) if (!collides(x, t, z)) return t; }
  return y;
}
function standAt(x, z) {
  const y = standY(x, z, pl.pos.y);
  pl.pos.set(x, y, z); pl.vel.set(0, 0, 0); pl.visY = y;
}
// 커서 쪽 목표 지점 (최대 range칸). 커서가 발밑이면(아직 안 움직였을 때 등) 바라보는 쪽으로 끝까지
function dashTarget(range) {
  let dx = aim.p.x - pl.pos.x, dz = aim.p.z - pl.pos.z, d = Math.hypot(dx, dz);
  if (d < 2) { dx = Math.sin(pl.yaw); dz = Math.cos(pl.yaw); d = 1; const tx = pl.pos.x + dx * range, tz = pl.pos.z + dz * range; return { x: tx, y: standY(tx, tz, pl.pos.y), z: tz }; }
  let tx = aim.p.x, tz = aim.p.z;
  if (d > range) { tx = pl.pos.x + dx / d * range; tz = pl.pos.z + dz / d * range; }
  return { x: tx, y: standY(tx, tz, pl.pos.y), z: tz };
}
// 던질 곳: 멀리 겨누면 그쪽 그대로, 바닥 가까이를 찍으면(커서를 아직 안 움직였을 때 포함) 거의 수평으로 멀리
function throwAim(from) {
  if (aim.target) return aim.p.clone();
  let dx = aim.p.x - from.x, dz = aim.p.z - from.z, L = Math.hypot(dx, dz);
  if (L < 2) { dx = Math.sin(pl.yaw); dz = Math.cos(pl.yaw); L = 0; } else { dx /= L; dz /= L; }
  const lim = L >= 7 ? 0.6 : 0.08;
  const slope = L ? Math.max(-lim, Math.min(0.6, (aim.p.y - from.y) / L)) : 0;
  const R = Math.max(L, 24);
  return new V3(from.x + dx * R, from.y + slope * R, from.z + dz * R);
}
// 선을 따라 베기: 몸 높이로 길을 뚫는다 (적도 함께 맞는다: explode → damageArea)
function carveLine(ax, ay, az, bx, by, bz, R, power, o = {}) {
  const L = Math.hypot(bx - ax, by - ay, bz - az), n = Math.max(1, Math.ceil(L / (R * 1.3)));
  for (let i = 0; i <= n; i++) {
    const f = i / n;
    explode(ax + (bx - ax) * f, ay + (by - ay) * f, az + (bz - az) * f, R, power,
      { kind: 'hit', up: o.up ?? 1.4, down: o.down ?? 0.55, debris: o.debris ?? 6, speed: 9, push: o.push, force: 4, self: false, dust: 1, silent: i % 3 !== 0, src: o.src });
  }
}
// 순식간에 돌진: 지나갈 길을 먼저 베어 연 뒤, 막히는 곳까지 간다 (잔상·속도선)
function dashSlash(tx, tz, o = {}) {
  const a = pl.pos.clone();
  let dx = tx - a.x, dz = tz - a.z, L = Math.hypot(dx, dz);
  if (L < 0.5) { dx = Math.sin(pl.yaw); dz = Math.cos(pl.yaw); L = 0.5; }
  dx /= L; dz /= L;
  const col = o.color ?? RG_COL;
  carveLine(a.x, a.y + 1.0, a.z, a.x + dx * L, a.y + 1.0, a.z + dz * L, o.w ?? 1.7, o.power ?? 1.7, { push: { x: dx, z: dz } });
  let x = a.x, y = a.y, z = a.z;
  for (let s = 0.4; s <= L + 1e-3; s += 0.4) {
    const nx = a.x + dx * s, nz = a.z + dz * s;
    if (!collides(nx, y, nz)) { x = nx; z = nz; continue; }
    if (!collides(nx, y + 1.02, nz) && !collides(x, y + 1.02, z)) { y += 1.02; x = nx; z = nz; continue; }
    break;
  }
  const b = new V3(x, y, z), yaw = Math.atan2(dx, dz);
  pl.yaw = yaw;
  for (let k = 0; k <= 2; k++) { const f = k / 2; afterimage(a.x + (b.x - a.x) * f, a.y + (b.y - a.y) * f, a.z + (b.z - a.z) * f, yaw, col, 0.18 + f * 0.25); }
  const dir = new V3(dx, 0, dz);
  for (let k = 0; k < 10; k++) {
    const f = Math.random();
    speedLine(a.x + (b.x - a.x) * f + rnd(1), a.y + 0.2 + Math.random() * 2.4, a.z + (b.z - a.z) * f + rnd(1), dir, 3 + Math.random() * 4, { dur: 0.26, w: 0.1, color: k % 2 ? col : 0xffffff });
  }
  shockwave(a.x, a.y + 1, a.z, { dir, r1: 4, dur: 0.22, color: col });
  if (pl.onGround) dustRing(a.x, a.y, a.z, 20, 4, 9, groundCol(a.x, a.y, a.z), 0.6);
  pl.pos.copy(b); pl.vel.set(dx * 6, 0, dz * 6); pl.visY = b.y;
  sDash();
  return { a, b, dx, dz, yaw };
}
// X자 빛의 베기 자국 (두 획이 살짝 시간차로 그어진다). onLine(ax, az, bx, bz)로 각 획마다 할 일
function xMark(x, y, z, yaw, L, W, o = {}) {
  [Math.PI / 4, -Math.PI / 4].forEach((da, i) => later(i * (o.gap ?? 0.06), () => {
    const a = yaw + da, dx = Math.sin(a) * L / 2, dz = Math.cos(a) * L / 2;
    slashMark(x - dx, y, z - dz, x + dx, y, z + dz, W, { up: o.up ?? 0, color: o.color ?? RG_COL, dur: o.dur ?? 0.7, draw: o.draw ?? 0.07 });
    if (i === 1) sSlash();
    if (o.onLine) o.onLine(x - dx, z - dz, x + dx, z + dz);
  }));
}
// 선 위에 줄지어 터지는 여파 (베기 자국을 따라 땅이 갈라지듯)
function lineBurst(ax, az, bx, bz, y, col, delay = 0.12, step = 3.6) {
  const L = Math.hypot(bx - ax, bz - az), n = Math.max(2, Math.round(L / step)), dir = new V3((bx - ax) / L, 0, (bz - az) / L);
  for (let k = 0; k <= n; k++) {
    const f = k / n, px = ax + (bx - ax) * f, pz = az + (bz - az) * f;
    later(delay + Math.abs(f - 0.5) * 0.14, () => {
      shockwave(px, y + 0.8, pz, { dir, r1: 3, dur: 0.25, color: col, opacity: 0.7 });
      sparkBurst(px, y + 0.6, pz, 3, 10, hexRgb(col));
      for (let j = 0; j < 1; j++) spawnP(GLOW, px + rnd(0.6), y + 0.3, pz + rnd(0.6), rnd(2), 6 + Math.random() * 8, rnd(2), 0.4, 0.35, 0.05, hexRgb(col));
    });
  }
}
// 거대한 X자 베기: 암살격 착지, 파이널 히트·그림자 군단 마무리
function giantX(x, y, z, yaw, L, power, col = RG_COL, lvl = 0) {
  xMark(x, y + 0.3, z, yaw, L, L * 0.13, { up: L * 0.16, color: col, dur: 0.7, draw: 0.07, onLine(ax, az, bx, bz) {
    carveLine(ax, y + 0.3, az, bx, y + 0.3, bz, 1.8, power, { up: 1.6, down: 1.1, debris: 6 });
    lineBurst(ax, az, bx, bz, y, col);
  } });
  if (lvl > 0) ultImpact(x, y, z, L * 0.2, col, lvl);
  else { impactFrame(0.05, '#e8e0ff'); hitstop = Math.max(hitstop, 0.07); shake = Math.max(shake, 1.2); zoomPunch = Math.max(zoomPunch, 0.08); }
  shockwave(x, y + 0.4, z, { r1: L * 0.9, dur: 0.4, color: col });
  dustRing(x, y, z, 24, 6, 14, groundCol(x, y, z), 1.5);
  lightPulse(x, y + 1, z, L * 0.5, col);
  sSlam(); sSonic(0.8);
}
// 회전 베기: 주변을 한 바퀴 통째로 (적·블록 모두)
function spinSlash(x, y, z, R, power, col = RG_COL) {
  for (const [sg, h] of [[1, 1.1], [-1, 1.6]]) swordTrail(x, y + h, z, R, Math.random() * Math.PI * 2, Math.PI * 2 * sg, { tilt: rnd(0.3), minY: y + 0.3, w: 0.32, color: sg > 0 ? col : RG_LT, dur: 0.3, draw: 0.07 });
  damageArc(x, y + 1.1, z, R, 0, Math.PI * 2, power, { gap: 0 });
  carveArc(x, y + 1.1, z, R, 0, Math.PI * 2, power + 0.2, { hh: 1.0, debris: 8 });
  shockwave(x, y + 0.8, z, { r1: R * 1.8, dur: 0.26, color: col });
  if (R > 6) windWall(x, y, z, { r0: 1, r1: R * 1.2, h: 3, dur: 0.35, color: col, spin: 10 });
  sparkBurst(x, y + 1, z, 6, 12, [0.85, 0.75, 1]);
}
// 일섬 여파: 지나온 선을 따라 검기가 난무하고, 줄지어 터진다
function issenBurst(a, b, col = RG_COL, lt = RG_LT, boom = true) {
  const L = a.distanceTo(b), n = Math.max(2, Math.round(L / 2.6));
  if (boom) for (let k = 0; k <= n; k++) later(k * 0.015, () => {
    const f = k / n, x = a.x + (b.x - a.x) * f, y = a.y + (b.y - a.y) * f, z = a.z + (b.z - a.z) * f;
    explode(x, y + 1, z, 2.3, 1.9, { kind: 'hit', up: 1.5, down: 0.6, debris: 8, speed: 11, force: 7, self: false, dust: 1, silent: k % 3 !== 0 });
  });
  lineBurst(a.x, a.z, b.x, b.z, a.y, col, 0);
  for (let k = 0; k < Math.round(L * 0.5); k++) later(k * 0.025, () => {
    const f = Math.random(), x = a.x + (b.x - a.x) * f, y = a.y + (b.y - a.y) * f, z = a.z + (b.z - a.z) * f;
    swordTrail(x, y + 0.7 + Math.random() * 1.8, z, 2 + Math.random() * 2, Math.random() * Math.PI * 2, (2 + Math.random() * 2.5) * (Math.random() < 0.5 ? -1 : 1),
      { tilt: rnd(1), minY: y + 0.3, w: 0.16 + Math.random() * 0.16, color: Math.random() < 0.5 ? col : lt, dur: 0.24, draw: 0.05 });
  });
  const m = a.clone().lerp(b, 0.5);
  shockwave(m.x, m.y + 0.5, m.z, { r1: L * 0.6, dur: 0.32, color: col });
  impactFrame(0.04, '#e8e0ff'); hitstop = Math.max(hitstop, 0.05); shake = Math.max(shake, 0.9);
  sSlash(); sSonic(0.8);
}
// 가까운 적 (거리 r 안, skip에 없는)
function nearestEnemy(p, r, skip) {
  if (typeof enemies === 'undefined') return null;
  let best = null, bd = r;
  for (const e of enemies) {
    if (e.dead || (skip && skip.has(e))) continue;
    const d = Math.hypot(e.pos.x - p.x, e.pos.z - p.z);
    if (d < bd) { bd = d; best = e; }
  }
  return best;
}

// ---------- 1. 표창 날리기: 커다란 표창 세 개를 슈슈슉 ----------
const shuriGeo = new THREE.BoxGeometry(0.64, 0.05, 0.16), shuriMat = new THREE.MeshBasicMaterial({ color: 0xeef0ff });
const shuriGlowMat = new THREE.SpriteMaterial({ map: glowTex, color: RG_COL, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true });
function shuriBoom(q, k) {
  shockwave(q.x, q.y, q.z, { r1: 2.6, dur: 0.2, color: RG_COL, opacity: 0.8 });
  sparkBurst(q.x, q.y, q.z, 5, 10, [0.85, 0.75, 1]);
  shake = Math.max(shake, 0.2);
}
function throwShuri(from, to, k) {
  const d = to.clone().sub(from).normalize();
  const g = new THREE.Group();
  const m1 = new THREE.Mesh(shuriGeo, shuriMat), m2 = new THREE.Mesh(shuriGeo, shuriMat); m2.rotation.y = Math.PI / 2;
  const sp = new THREE.Sprite(shuriGlowMat); sp.scale.setScalar(1.6);
  g.add(m1, m2, sp); g.scale.setScalar(1.3); g.position.copy(from); scene.add(g);
  projs.push({ type: 'shuriken', mesh: g, pos: from.clone(), dir: d, speed: 58, t: 0, life: 1.1, R: 1.6, power: 1.4, debris: 14, up: 1.2,
    exo: { kind: 'hit', speed: 9, force: 5, self: false, dust: 1, silent: k % 2 === 1 }, onBoom: q => shuriBoom(q, k) });
  sWhoosh(0.4);
}
function shuriVolley(from, to, spread = 0.1) {
  const base = Math.atan2(to.x - from.x, to.z - from.z), L = Math.hypot(to.x - from.x, to.z - from.z);
  [0, -1, 1].forEach((s, k) => later(k * 0.06, () => {
    const a = base + s * spread;
    throwShuri(from.clone(), new V3(from.x + Math.sin(a) * L, to.y, from.z + Math.cos(a) * L), k);
  }));
}
SK.shuriken = () => {
  castAct('thrust', 0.2);
  const from = tipPos(), to = throwAim(from);
  pl.yaw = Math.atan2(to.x - from.x, to.z - from.z);
  shuriVolley(from, to, 0.09);
  shockwave(from.x, from.y, from.z, { dir: to.clone().sub(from).normalize(), r1: 2.4, dur: 0.16, color: RG_LT });
};

// ---------- 2. 일섬: 항상 최대 거리를 순식간에 돌진 → 뒤따라오는 거대한 칼날 검기가 길을 통째로 가른다 ----------
// 초승달 칼날이 a에서 b까지 휩쓸고 지나가며 넓게 벤다
function followBlade(a, b, o = {}) {
  const col = o.color ?? RG_COL, sc = o.scale ?? 1.4, dur = o.dur ?? 0.18, yaw = Math.atan2(b.x - a.x, b.z - a.z);
  const L = Math.hypot(b.x - a.x, b.z - a.z) || 1, dir = new V3((b.x - a.x) / L, 0, (b.z - a.z) / L), sx = dir.z, sz = -dir.x;
  const mk = (s, c, dy) => {
    const m = new THREE.Mesh(bladeGeo, new THREE.MeshBasicMaterial({ color: c, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }));
    m.rotation.y = yaw; m.scale.setScalar(s); m.userData.dy = dy; scene.add(m); return m;
  };
  const blades = [mk(sc, col, 1.0), mk(sc * 0.82, 0xffffff, 1.25), mk(sc * 0.9, o.lt ?? RG_LT, 0.6)];
  const step = 1.4;
  let done = 0, n = 0;
  addFx({ dispose() { for (const m of blades) { scene.remove(m); m.material.dispose(); } }, update(f) {
    const k = Math.min(1, f.t / dur), d = L * k;
    for (const m of blades) m.position.set(a.x + dir.x * d, a.y + (b.y - a.y) * k + m.userData.dy, a.z + dir.z * d);
    while (done <= d) {
      const x = a.x + dir.x * done, z = a.z + dir.z * done, y = a.y + (b.y - a.y) * (done / L);
      explode(x + dir.x * 1.5, y + 1, z + dir.z * 1.5, o.R ?? 3.0, o.power ?? 2.1, { kind: 'hit', up: 1.5, down: 0.6, debris: 10, speed: 12, push: { x: dir.x, z: dir.z }, force: 9, self: false, dust: 1, silent: n % 3 !== 0 });
      if (n % 2 === 0) {
        const gc = groundCol(x, y, z);
        spawnP(DUST, x + sx * 3, y, z + sz * 3, sx * 8, 2.5, sz * 8, 0.5, 0.45, 1.1, gc);
        spawnP(DUST, x - sx * 3, y, z - sz * 3, -sx * 8, 2.5, -sz * 8, 0.5, 0.45, 1.1, gc);
      }
      done += step; n++;
    }
    const fade = f.t < dur ? 1 : 1 - (f.t - dur) / 0.14;
    if (fade <= 0) { this.dispose(); return false; }
    for (const m of blades) m.material.opacity = fade;
    return true;
  } });
}
SK.issen = (s) => {
  // 방향만 커서를 따르고, 거리는 항상 최대
  let dx = aim.p.x - pl.pos.x, dz = aim.p.z - pl.pos.z, d = Math.hypot(dx, dz);
  if (d < 0.5) { dx = Math.sin(pl.yaw); dz = Math.cos(pl.yaw); d = 1; }
  const r = dashSlash(pl.pos.x + dx / d * s.range, pl.pos.z + dz / d * s.range, { w: 2.2, power: 1.6 });
  const { a, b } = r;
  slashMark(a.x, a.y + 1.1, a.z, b.x + r.dx * 2, b.y + 1.1, b.z + r.dz * 2, 0.9, { dur: 0.35, draw: 0.04, color: 0xffffff });
  sSonic(0.8); hitstop = 0.03;
  // 도착한 뒤에 거대한 칼날 검기가 뒤따라와 길을 통째로 가른다
  later(0.06, () => { followBlade(a, b, { dur: 0.17, scale: 1.5 }); sWhoosh(1); sSlash(); });
  later(0.24, () => {
    issenBurst(a, b, RG_COL, RG_LT, false);
    shockwave(b.x, b.y + 1, b.z, { dir: new V3(r.dx, 0, r.dz), r1: 7, dur: 0.3, color: RG_LT });
  });
  startAct({ id: 'issen', dur: 0.45, busy: true, moveMul: 0, update: a => a.t < a.dur, pose(Q) {
    // 다 베고 난 뒤 칼을 뒤로 뻗은 채 멈춘 자세
    Q.arx = -1.2; Q.arz = 1.3; Q.wp = 1.5; Q.alx = 0.5; Q.alz = -0.6; Q.brx = 0.5; Q.by = -0.3; Q.llx = 1.0; Q.lrx = -0.8; Q.cape = 1.6;
  } });
};

// ---------- 3. 암살격: 아주 높이 순간이동 → 핏빛에 휘감긴 채 내려오며 커서 쪽으로 방향을 틀 수 있다 → 붉은 검기가 사방으로 퍼진다 ----------
function bloodBurst(x, y, z) {
  // 사방으로 퍼지는 붉은 검기 (적·블록 모두 벤다)
  for (let i = 0; i < 7; i++) later(i * 0.03, () => {
    const R = 3.5 + i * 1.4, by = y + 0.8 + Math.random() * 1.6, bm = Math.random() * Math.PI * 2, bs = (Math.PI * 1.4 + Math.random() * 0.8) * (i % 2 ? 1 : -1);
    swordTrail(x, by, z, R, bm, bs, { tilt: rnd(0.25), minY: y + 0.3, w: 0.42, color: BLOOD[i % 4], solid: true, core: 0xffe4e4, dur: 0.45, draw: 0.1 });
    damageArc(x, by, z, R, bm, bs, 2.0, { gap: 0 });
    carveArc(x, by, z, R, bm, bs, 1.9, { hh: 1.1, debris: 10 });
  });
  // 바닥을 따라 뻗어 나가는 붉은 칼날 자국
  for (let j = 0; j < 10; j++) {
    const an = j / 10 * Math.PI * 2 + Math.random() * 0.3, sn = Math.sin(an), cs = Math.cos(an), L = 8 + Math.random() * 5;
    later(0.02 + Math.random() * 0.06, () => slashMark(x + sn * 1.5, y + 0.3, z + cs * 1.5, x + sn * L, y + 0.3, z + cs * L, 1.1, { up: 1.4, color: BLOOD[j % 4], core: 0xffe4e4, dur: 0.6, draw: 0.09 }));
  }
  explode(x, y + 0.3, z, 3.4, 2.2, { kind: 'hit', up: 1.5, debris: 30, speed: 14, force: 12, self: false, dust: 6 });
  shockwave(x, y + 0.3, z, { r1: 18, dur: 0.45, color: 0xff2a3a });
  later(0.06, () => shockwave(x, y + 0.6, z, { r1: 9, dur: 0.3, color: 0xffd6d6 }));
  groundWave(x, y, z, 11, 0.4, 0.8);
  dustRing(x, y, z, 30, 6, 15, groundCol(x, y, z), 1.5);
  lightPulse(x, y + 1, z, 10, 0xff3348);
  for (let k = 0; k < 24; k++) { const an = Math.random() * Math.PI * 2, sp = 6 + Math.random() * 10; spawnP(GLOW, x, y + 0.6, z, Math.sin(an) * sp, 3 + Math.random() * 6, Math.cos(an) * sp, 0.45, 0.35, 0.05, [1, 0.12, 0.18]); }
  impactFrame(0.06, '#ffd6d6'); hitstop = 0.1; shake = Math.max(shake, 1.8); zoomPunch = Math.max(zoomPunch, 0.12);
  sSlam(); sSonic(1); sSlash();
}
SK.assassin = (s) => {
  // 순간이동이 아니라 아주 빠른 도약으로 하늘 높이 솟구친다
  const t = dashTarget(s.range), a0 = pl.pos.clone(), RISE = 0.34;
  const top = Math.min(H - 3, Math.max(a0.y, t.y) + 24);
  shockwave(a0.x, a0.y + 0.2, a0.z, { r1: 5, dur: 0.25, color: 0xff6a78 });
  dustRing(a0.x, a0.y, a0.z, 14, 5, 10, [0.75, 0.7, 0.65]);
  afterimage(a0.x, a0.y, a0.z, pl.yaw, 0xff2a3a, 0.35); sWhoosh(1.3);
  pl.vel.set(0, 0, 0);
  ultDimSet(0.35);
  // 떨어질 곳 표시 (내려오는 동안 따라 움직인다)
  const mark = new THREE.Mesh(fxPlane, fxMat(0xff2a3a, ringTex, 0.9));
  mark.rotation.x = -Math.PI / 2; mark.scale.set(9, 9, 1); scene.add(mark);
  const killMark = () => { scene.remove(mark); mark.material.dispose(); };
  startAct({ id: 'assassin', dur: 3, busy: true, scripted: true, moveMul: 0, vy: 0, update(a, dt) {
    const p = pl.pos;
    // 핏빛 소용돌이에 감싸인다
    for (let j = 0; j < 3; j++) {
      const an = a.t * 16 + j * 2.1, r = 1.3;
      spawnP(GLOW, p.x + Math.sin(an) * r, p.y + 0.4 + Math.random() * 1.6, p.z + Math.cos(an) * r, Math.cos(an) * 4, 3, -Math.sin(an) * 4, 0.3, 0.3, 0.05, [1, 0.1 + Math.random() * 0.15, 0.15]);
    }
    let gy = standY(p.x, p.z, p.y);
    if (gy > p.y) gy = p.y;
    mark.position.set(p.x, gy + 0.08, p.z); mark.rotation.z += dt * 4;
    if (a.t < RISE) {
      // 수평은 부드럽게, 수직은 처음에 확 튀어 오르고 꼭대기에서 느려진다
      const k = a.t / RISE, kh = k * k * (3 - 2 * k), kv = 1 - (1 - k) ** 2.4;
      const nx = a0.x + (t.x - a0.x) * kh, nz = a0.z + (t.z - a0.z) * kh, ny = a0.y + (top - a0.y) * kv;
      if (collides(nx, ny, nz)) explode(nx, ny + 0.8, nz, 1.6, 2.0, { kind: 'hit', debris: 6, self: false, silent: true });
      p.set(nx, ny, nz); pl.visY = ny; pl.vel.set(0, 0, 0);
      pl.yaw = Math.atan2(t.x - a0.x, t.z - a0.z) || pl.yaw;
      if (Math.random() < 0.7) speedLine(p.x + rnd(0.6), p.y - 1.5, p.z + rnd(0.6), Y_AXIS, 6, { dur: 0.14, w: 0.12, color: Math.random() < 0.5 ? 0xff2a3a : 0xffd6d6 });
      return true;
    }
    if (a.t < RISE + 0.14) {
      if (!a.apex) { a.apex = true; shockwave(p.x, p.y + 1, p.z, { r1: 7, dur: 0.3, color: 0xff3348 }); sPop(); }
      pl.vel.set(0, 0, 0); return true;
    }
    if (!a.land) {
      if (!a.dive) { a.dive = true; sWhoosh(1); }
      // 내려오는 동안 커서 쪽으로 방향을 튼다
      const dx = aim.p.x - p.x, dz = aim.p.z - p.z, d = Math.hypot(dx, dz), sp = Math.min(d / Math.max(dt, 1e-3), 20);
      if (d > 0.3) {
        const nx = p.x + dx / d * sp * dt, nz = p.z + dz / d * sp * dt;
        if (!collides(nx, p.y, nz)) { p.x = nx; p.z = nz; pl.yaw = Math.atan2(dx, dz); }
      }
      a.vy = Math.min(70, a.vy + 95 * dt);
      p.y = Math.max(gy, p.y - a.vy * dt);
      pl.vel.set(0, 0, 0); pl.visY = p.y;
      // 내려가는 길에 있는 블록은 베어 낸다
      if (collides(p.x, p.y, p.z)) explode(p.x, p.y + 0.8, p.z, 1.6, 2.0, { kind: 'hit', debris: 6, self: false, silent: true });
      if (Math.random() < 0.5) speedLine(p.x + rnd(0.7), p.y + 2.5, p.z + rnd(0.7), Y_AXIS, 5, { dur: 0.16, w: 0.12, color: Math.random() < 0.5 ? 0xff2a3a : 0xffd6d6 });
      if (p.y <= gy + 1e-3 || a.t > 2.6) {
        a.land = true; a.lt = a.t;
        killMark();
        bloodBurst(p.x, p.y, p.z);
        ultDimSet(0);
      }
      return true;
    }
    return a.t - a.lt < 0.35;
  }, pose(Q, a) {
    if (a.t < RISE) { Q.arx = 0.5; Q.alx = 0.5; Q.brx = -0.3; Q.llx = -1.4; Q.lrx = 0.3; Q.cape = 1.8; }
    else if (!a.land) { Q.arx = -2.8; Q.alx = -2.8; Q.wp = 1.5; Q.brx = 0.6; Q.llx = -0.7; Q.lrx = -0.7; Q.by = 0.1; Q.cape = 1.6; }
    else { Q.arx = 0.7; Q.alx = 0.7; Q.arz = 1.1; Q.alz = -1.1; Q.wp = 1.5; Q.by = -0.45; Q.brx = 0.7; Q.llx = 1.2; Q.lrx = -0.9; }
  }, end(a) { ultDimSet(0); if (!a.land) killMark(); } });
};

// ---------- 4. 파이널 히트: 그때그때 커서 쪽으로 순간이동 → 한 박자 뒤 "슈~왁" 베임 → 마지막에 지나온 길 전부가 터진다 ----------
// 커서 쪽 부채꼴 안에 있는 가장 가까운 적
function coneEnemy(p, dx, dz, r, cosMin) {
  if (typeof enemies === 'undefined') return null;
  let best = null, bd = r;
  for (const e of enemies) {
    if (e.dead) continue;
    const ex = e.pos.x - p.x, ez = e.pos.z - p.z, d = Math.hypot(ex, ez);
    if (d < 1 || d > bd || (ex * dx + ez * dz) / d < cosMin) continue;
    bd = d; best = e;
  }
  return best;
}
SK.finalhit = () => {
  const N = 5, GAP = 0.26, HIT = 0.12, paths = [];
  let n = 0;
  ultDimSet(0.25);
  startAct({ id: 'final', dur: N * GAP + 0.6, busy: true, scripted: true, moveMul: 0, update(a) {
    while (n < N && a.t >= n * GAP) {
      const p0 = pl.pos.clone();
      let dx = aim.p.x - p0.x, dz = aim.p.z - p0.z, d = Math.hypot(dx, dz);
      if (d < 1) { dx = Math.sin(pl.yaw); dz = Math.cos(pl.yaw); d = 1; }
      dx /= d; dz /= d;
      let L = Math.min(Math.max(d, 5), 9);
      // 커서 쪽에 적이 있으면 그 적을 지나쳐 등 뒤로
      const e = coneEnemy(p0, dx, dz, 11, 0.8);
      if (e) { const ex = e.pos.x - p0.x, ez = e.pos.z - p0.z, ed = Math.hypot(ex, ez); dx = ex / ed; dz = ez / ed; L = ed + 2; }
      afterimage(p0.x, p0.y, p0.z, pl.yaw, RG_COL, 0.35); blinkFx(p0.x, p0.y, p0.z);
      pl.yaw = Math.atan2(dx, dz);
      standAt(p0.x + dx * L, p0.z + dz * L);
      const p1 = pl.pos.clone();
      // 이동은 소리 없이 가는 선 하나만
      slashMark(p0.x, p0.y + 1.1, p0.z, p1.x, p1.y + 1.1, p1.z, 0.3, { dur: 0.25, draw: 0.03, color: 0xffffff });
      sDash();
      paths.push([p0, p1]);
      // 한 박자 뒤 "슈~왁": 지나온 길과 도착한 곳 주변이 베인다
      later(HIT, () => {
        slashMark(p0.x - dx, p0.y + 1.1, p0.z - dz, p1.x + dx * 2, p1.y + 1.1, p1.z + dz * 2, 1.8, { up: 2.4, dur: 0.45, draw: 0.05 });
        carveLine(p0.x, p0.y + 1, p0.z, p1.x, p1.y + 1, p1.z, 2.2, 1.9, { push: { x: dx, z: dz } });
        spinSlash(p1.x, p1.y, p1.z, 4.2, 1.6);
        lineBurst(p0.x, p0.z, p1.x, p1.z, p0.y, RG_COL, 0, 3);
        sSlash(); sSonic(0.5);
        hitstop = Math.max(hitstop, 0.05); shake = Math.max(shake, 0.7); impactFrame(0.025, '#e8e0ff');
      });
      n++;
    }
    // 마무리: 잠깐 멈췄다가, 지나온 길 전부가 한꺼번에 베이며 터진다
    if (n >= N && !a.fin && a.t >= N * GAP + 0.18) {
      a.fin = true;
      const p = pl.pos;
      for (const [p0, p1] of paths) {
        slashMark(p0.x, p0.y + 1.1, p0.z, p1.x, p1.y + 1.1, p1.z, 2.4, { up: 3, dur: 0.6, draw: 0.06, color: RG_LT });
        lineBurst(p0.x, p0.z, p1.x, p1.z, p0.y, RG_COL, 0.03, 3);
        const m = p0.clone().lerp(p1, 0.5);
        explode(m.x, m.y + 1, m.z, 3.0, 2.1, { kind: 'hit', up: 1.5, down: 0.6, debris: 12, speed: 12, force: 9, self: false, dust: 2, silent: true });
      }
      spinSlash(p.x, p.y, p.z, 7, 2.2, 0xffffff);
      impactFrame(0.06, '#e8e0ff'); hitstop = 0.1; shake = Math.max(shake, 1.6); zoomPunch = Math.max(zoomPunch, 0.1);
      sBoom(0.7, 0.7); sSlash();
      ultDimSet(0);
    }
    return a.t < a.dur;
  }, pose(Q, a) {
    // 이동 직후엔 낮게 웅크린 채 멈춰 있다가, 베일 때 한 바퀴
    const ph = a.t % GAP, spin = !a.fin && ph > HIT && ph < HIT + 0.1;
    Q.bry = spin ? (ph - HIT) * 60 : a.fin ? (a.t - N * GAP) * 30 : 0;
    Q.arx = -1.3; Q.alx = 0.6; Q.arz = 1.2; Q.alz = -0.8; Q.wp = 1.5; Q.by = -0.35; Q.brx = 0.5; Q.llx = 1.0; Q.lrx = -0.8; Q.cape = 1.6;
  }, end() { ultDimSet(0); } });
};

// ---------- 5. 기폭찰: 부적을 흩뿌려 붙인 뒤 연쇄 폭발, 마지막에 한 번 더 크게 ----------
const tagGeo = new THREE.PlaneGeometry(0.5, 0.86), tagMat = new THREE.MeshBasicMaterial({ color: 0xf5e7b8, side: THREE.DoubleSide });
const tagMarkGeo = new THREE.PlaneGeometry(0.14, 0.6), tagMarkMat = new THREE.MeshBasicMaterial({ color: 0xd02a2a, side: THREE.DoubleSide });
const tagGlowMat = new THREE.SpriteMaterial({ map: glowTex, color: 0xff5a2a, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true });
function tagBoom(x, y, z, big) {
  explode(x, y, z, big ? 3.6 : 2.7, big ? 2.1 : 1.8, { debris: big ? 110 : 60, up: 1.3, lightColor: 0xff7040 });
  shockwave(x, y + 0.2, z, { r1: big ? 8 : 5, dur: 0.3, color: 0xff6a3a });
}
function throwTags(from, c, n, spread, delay = 0.45, finale = true) {
  for (let k = 0; k < n; k++) {
    const a = Math.random() * Math.PI * 2, r = k === 0 ? 0 : Math.sqrt(Math.random()) * spread;
    const tx = c.x + Math.cos(a) * r, tz = c.z + Math.sin(a) * r, ty = standY(tx, tz, c.y);
    const stick = nearestEnemy({ x: tx, z: tz }, 1.8, null);
    const g = new THREE.Group();
    const p1 = new THREE.Mesh(tagGeo, tagMat), p2 = new THREE.Mesh(tagMarkGeo, tagMarkMat), gl = new THREE.Sprite(tagGlowMat);
    p2.position.z = 0.003; gl.scale.setScalar(1.4);
    g.add(p1, p2, gl); g.position.copy(from); scene.add(g);
    const FLY = 0.2 + Math.random() * 0.08, fuse = delay + k * 0.1, start = from.clone(), last = finale && k === n - 1;
    addFx({ dispose: () => scene.remove(g), update(f) {
      const end = stick && !stick.dead ? new V3(stick.pos.x, stick.pos.y + 1.0, stick.pos.z) : new V3(tx, ty + 0.05, tz);
      if (f.t < FLY) {
        const q = f.t / FLY;
        g.position.lerpVectors(start, end, q); g.position.y += Math.sin(q * Math.PI) * 2.5;
        g.rotation.set(f.t * 20, f.t * 14, 0);
        return true;
      }
      g.position.copy(end);
      if (!stick) g.rotation.set(-Math.PI / 2, 0, a);
      if (!f.lit) { f.lit = true; sparkBurst(end.x, end.y, end.z, 5, 6, [1, 0.7, 0.3]); }
      gl.scale.setScalar(1 + Math.abs(Math.sin(f.t * 22)) * 0.8);
      if (f.t >= FLY + fuse) {
        scene.remove(g);
        tagBoom(end.x, end.y + 0.3, end.z, last);
        return false;
      }
      return true;
    } });
  }
  sWhoosh(0.7);
}
SK.tag = (s) => {
  castAct('thrust', 0.25);
  const c = groundPoint(aim.p, aim.n);
  throwTags(tipPos(), c, 5, s.R * 0.8);
};

// ---------- 6. 진필살기 그림자 군단: 플레이어는 사라지고, 새까만 암살자들이 사방에서 나타나 치고 바로 사라진다 ----------
// 그림자는 가벼운 상자 인형 (몸·칼 모두 완전히 검은 재질 하나를 같이 쓴다)
const SH_DUR = 4.6, SH_N = 10, SH_GEO = new THREE.BoxGeometry(1, 1, 1);
function makeShadow(mat) {
  const g = new THREE.Group();
  const box = (w, h, d, x, y, z, parent = g) => { const b = new THREE.Mesh(SH_GEO, mat); b.scale.set(w, h, d); b.position.set(x, y, z); parent.add(b); return b; };
  const limb = (x, y) => { const l = new THREE.Group(); l.position.set(x, y, 0); g.add(l); return l; };
  box(0.6, 0.62, 0.36, 0, 1.05, 0);                       // 몸통
  box(0.5, 0.48, 0.48, 0, 1.62, 0);                       // 두건 쓴 머리
  box(0.14, 0.8, 0.04, 0.14, 1.15, -0.26);                // 목도리 자락
  const legL = limb(-0.15, 0.72), legR = limb(0.15, 0.72), armL = limb(-0.42, 1.32), armR = limb(0.42, 1.32);
  for (const l of [legL, legR]) box(0.22, 0.72, 0.24, 0, -0.36, 0, l);
  for (const l of [armL, armR]) { box(0.17, 0.56, 0.2, 0, -0.28, 0, l); box(0.05, 0.08, 0.62, 0, -0.56, 0.28, l); }
  g.visible = false;
  scene.add(g);
  return { g, legL, legR, armL, armR, from: new V3(), to: new V3(), t: 0, dur: 0, kind: '', arc: 0, wait: 0, hold: 0, hit: false };
}
// 나타나고 사라질 때의 검은 연기 (가볍게: 입자만)
function shadowPuff(x, y, z) {
  for (let k = 0; k < 5; k++) spawnP(SMOKE, x + rnd(0.4), y + 0.4 + Math.random() * 1.3, z + rnd(0.4), rnd(2), 0.4 + Math.random(), rnd(2), 0.35 + Math.random() * 0.2, 0.45, 1.1, [0.02, 0.02, 0.03]);
}
// 노릴 곳: 범위 안의 적(있으면 대부분) 또는 아무 곳
function shadowPick(c, R) {
  if (typeof enemies !== 'undefined' && Math.random() < 0.75) {
    const inR = enemies.filter(e => !e.dead && Math.hypot(e.pos.x - c.x, e.pos.z - c.z) < R * 1.2);
    if (inR.length) { const e = inR[(Math.random() * inR.length) | 0]; return new V3(e.pos.x, e.pos.y, e.pos.z); }
  }
  const an = Math.random() * Math.PI * 2, rr = Math.sqrt(Math.random()) * R;
  const x = c.x + Math.cos(an) * rr, z = c.z + Math.sin(an) * rr;
  return new V3(x, standY(x, z, c.y), z);
}
// 목표 곁에 불쑥 나타나 한 번 치기 시작한다
function shadowStrike(sh, c, R) {
  const tgt = shadowPick(c, R), r = Math.random(), an = Math.random() * Math.PI * 2, ca = Math.cos(an), sa = Math.sin(an);
  sh.t = 0; sh.arc = 0; sh.hit = false; sh.hold = 0.07;
  if (r < 0.3) {
    // 일섬: 목표 한쪽에서 나타나 꿰뚫고 반대편까지
    const x0 = tgt.x - ca * 6, z0 = tgt.z - sa * 6, x1 = tgt.x + ca * 6, z1 = tgt.z + sa * 6;
    sh.from.set(x0, standY(x0, z0, tgt.y), z0); sh.to.set(x1, standY(x1, z1, tgt.y), z1); sh.kind = 'issen'; sh.dur = 0.08;
  } else if (r < 0.48) {
    // 암살격: 목표 머리 위에서 나타나 내리꽂는다
    sh.from.set(tgt.x, tgt.y + 6, tgt.z); sh.to.copy(tgt); sh.kind = 'dive'; sh.dur = 0.13;
  } else if (r < 0.6) {
    // 조금 떨어진 곳에서 나타나 표창을 던지고 사라진다
    const x = tgt.x - ca * 7, z = tgt.z - sa * 7;
    sh.from.set(x, standY(x, z, tgt.y), z); sh.to.copy(sh.from); sh.kind = 'throw'; sh.dur = 0.05; sh.hold = 0.16; sh.tgt = tgt;
  } else {
    // 목표 바로 뒤에서 나타나 벤다
    const x0 = tgt.x - ca * 2.2, z0 = tgt.z - sa * 2.2, x1 = tgt.x - ca * 0.9, z1 = tgt.z - sa * 0.9;
    sh.from.set(x0, standY(x0, z0, tgt.y), z0); sh.to.set(x1, standY(x1, z1, tgt.y), z1); sh.kind = 'slash'; sh.dur = 0.05;
  }
  sh.g.position.copy(sh.from);
  const dx = sh.to.x - sh.from.x || tgt.x - sh.from.x, dz = sh.to.z - sh.from.z || tgt.z - sh.from.z;
  if (Math.abs(dx) + Math.abs(dz) > 0.01) sh.g.rotation.y = Math.atan2(dx, dz);
  sh.g.visible = true;
  shadowPuff(sh.from.x, sh.from.y, sh.from.z);
}
// 도착한 순간의 타격
function shadowHit(sh) {
  const p = sh.g.position, f = sh.from;
  if (sh.kind === 'issen') {
    slashMark(f.x, f.y + 1.1, f.z, p.x, p.y + 1.1, p.z, 1.4, { up: 1.6, dur: 0.4, draw: 0.03, color: RG_LT });
    carveLine(f.x, f.y + 1, f.z, p.x, p.y + 1, p.z, 1.7, 1.8);
    sSlash();
  } else if (sh.kind === 'dive') {
    xMark(p.x, p.y + 0.3, p.z, sh.g.rotation.y, 7, 1.4, { dur: 0.45, draw: 0.05, gap: 0.03 });
    carveArc(p.x, p.y + 1, p.z, 3.4, 0, Math.PI * 2, 2.0, { hh: 1.2, debris: 8 });
    damageArc(p.x, p.y + 1, p.z, 3.4, 0, Math.PI * 2, 1.8, { gap: 0 });
    shockwave(p.x, p.y + 0.3, p.z, { r1: 6, dur: 0.28, color: RG_COL });
    sSlash();
  } else if (sh.kind === 'throw') {
    shuriVolley(new V3(p.x, p.y + 1.3, p.z), new V3(sh.tgt.x, sh.tgt.y + 1, sh.tgt.z), 0.14);
  } else {
    const yaw = sh.g.rotation.y, sg = Math.random() < 0.5 ? 1 : -1;
    swordTrail(p.x, p.y + 1.1, p.z, 3, yaw, 2.8 * sg, { tilt: rnd(0.6), minY: p.y + 0.3, w: 0.28, color: Math.random() < 0.5 ? RG_COL : RG_LT, dur: 0.24, draw: 0.05 });
    damageArc(p.x, p.y + 1.1, p.z, 3, yaw, 2.8, 1.6, { gap: 0 });
    carveArc(p.x, p.y + 1.1, p.z, 3, yaw, 2.8, 1.7, { hh: 1.0, debris: 4 });
    if (Math.random() < 0.4) sSlash();
  }
}
SK.shadow = (s) => {
  const c = groundPoint(aim.p, aim.n), R = s.R;
  const a0 = pl.pos.clone();
  blinkFx(a0.x, a0.y, a0.z); afterimage(a0.x, a0.y, a0.z, pl.yaw, RG_COL, 0.5);
  plVanish = true; pg.visible = false; plHp.inv = 99;
  standAt(c.x, c.z);
  ultDimSet(0.55);
  runeCircle(c.x, c.y + 0.12, c.z, Y_AXIS, R, 0x7a5cff, SH_DUR + 0.8);
  shockwave(c.x, c.y + 0.3, c.z, { r1: R * 2, dur: 0.5, color: 0x7a5cff });
  sUltCharge(0.8); sPop();
  const mat = new THREE.MeshBasicMaterial({ color: 0x000000 });
  const shadows = [];
  for (let i = 0; i < SH_N; i++) { const sh = makeShadow(mat); sh.wait = i * 0.045; shadows.push(sh); }
  let cleaned = false;
  const cleanup = () => {
    if (cleaned) return;
    cleaned = true;
    for (const sh of shadows) scene.remove(sh.g);
    shadows.length = 0; mat.dispose();
    plVanish = false; pg.visible = true; plHp.inv = Math.min(plHp.inv, 0.6);
  };
  startAct({ id: 'shadow', dur: SH_DUR + 1.0, busy: true, scripted: true, moveMul: 0, update(a, dt) {
    pl.vel.x = pl.vel.z = 0;
    const fin = a.t >= SH_DUR;
    for (const sh of shadows) {
      const p = sh.g.position;
      if (!sh.g.visible) {
        // 숨어 있다가 다음 타격
        sh.wait -= dt;
        if (sh.wait <= 0 && !fin) shadowStrike(sh, c, R);
        continue;
      }
      sh.t += dt;
      const k = Math.min(1, sh.t / sh.dur);
      p.lerpVectors(sh.from, sh.to, k);
      if (sh.kind === 'dive') p.y = sh.to.y + (sh.from.y - sh.to.y) * (1 - k) ** 2;
      // 돌진 자세 → 칠 때 팔을 휘두른다
      sh.legL.rotation.x = 0.7; sh.legR.rotation.x = -0.5;
      sh.armL.rotation.x = sh.hit ? -0.3 : 0.9; sh.armR.rotation.x = sh.hit ? -1.6 : 0.9;
      if (k >= 1 && !sh.hit) { sh.hit = true; if (sh.kind !== 'final') shadowHit(sh); }
      if (sh.hit) {
        sh.hold -= dt;
        // 치자마자 연기 속으로 사라진다
        if (sh.hold <= 0) { shadowPuff(p.x, p.y, p.z); sh.g.visible = false; sh.wait = 0.05 + Math.random() * 0.2; }
      }
    }
    // 마무리: 모든 그림자가 가장자리에서 한꺼번에 나타나 중심을 꿰뚫고 → 별 모양으로 교차한 칼날 자국 → 범위 전체가 베인다
    if (fin && !a.done) {
      a.done = true;
      shadows.forEach((sh, i) => {
        const an = i / SH_N * Math.PI * 2, x = c.x + Math.cos(an) * R, z = c.z + Math.sin(an) * R;
        const ox = c.x - Math.cos(an) * R, oz = c.z - Math.sin(an) * R;
        sh.from.set(x, standY(x, z, c.y), z); sh.to.set(ox, standY(ox, oz, c.y), oz);
        sh.t = 0; sh.dur = 0.12; sh.kind = 'final'; sh.hit = false; sh.hold = 0.05;
        sh.g.position.copy(sh.from); sh.g.rotation.y = Math.atan2(ox - x, oz - z); sh.g.visible = true;
        shadowPuff(x, sh.from.y, z);
        later(0.04 + i * 0.01, () => slashMark(x, c.y + 1.1, z, ox, c.y + 1.1, oz, 1.6, { up: 2.6, dur: 0.7, draw: 0.07, color: i % 2 ? RG_COL : RG_LT }));
      });
      later(0.22, () => {
        carveArc(c.x, c.y + 1.2, c.z, R, 0, Math.PI * 2, 2.4, { hh: 1.5, debris: 60 });
        damageArc(c.x, c.y + 1.2, c.z, R + 1, 0, Math.PI * 2, 4, { gap: 0, band: 8 });
        ultImpact(c.x, c.y, c.z, 6, 0xb070ff, 2.5);
        sBoom(1, 0.9); sSonic(1);
      });
      later(0.5, () => {
        cleanup();
        const p = pl.pos;
        blinkFx(p.x, p.y, p.z);
        spinSlash(p.x, p.y, p.z, 7, 2.2, 0xffffff);
        later(0.4, () => ultDimSet(0));
      });
    }
    return a.t < a.dur;
  }, pose(Q) { Q.arx = -0.6; Q.alx = -0.6; Q.by = -0.2; }, end() { if (plVanish) { cleanup(); ultDimSet(0); } } });
};

// ================= 직업 등록 =================
defineClass('rogue', {
  name: '도적',
  desc: '순간이동과 표창, 그림자로 몰아치는 암살자',
  icon: '<path d="M12 2 L14 10 L22 12 L14 14 L12 22 L10 14 L2 12 L10 10 Z" fill="currentColor" stroke="none"/>',
  color: ['#3d3560', '#221d3a'],
  order: 1,
  unlock: { cls: 'warrior', lv: 10, gold: 3000 },   // 열기 조건 (meta.js)
  look: { shirt: 0x2f2b3d, pants: 0x23212d, boots: 0x16141c, belt: 0x6a4630 },
  skills: [
    { id: 'shuriken', lv: 1, proj: true, name: '표창', tip: '표창 날리기 — 표창 세 개를 슈슈슉 던집니다', cd: 0.35, aim: 'box', lock: 0.15 },
    { id: 'issen', lv: 5, name: '일섬', tip: '일섬 — 커서 쪽으로 최대 거리를 순식간에 돌진, 뒤따라온 거대한 칼날 검기가 길을 통째로 가릅니다', cd: 1.1, aim: 'none', range: 17, lock: 0.1 },
    { id: 'assassin', lv: 10, name: '암살격', tip: '암살격 — 하늘 높이 순간이동한 뒤 핏빛에 휘감겨 내리꽂힙니다. 내려오는 동안 커서 쪽으로 방향을 틀 수 있습니다', cd: 2.4, aim: 'leap', R: 9, range: 26, lock: 0.1 },
    { id: 'finalhit', lv: 15, name: '파이널 히트', tip: '파이널 히트 — 커서 쪽으로 다섯 번 순간이동, 이동할 때마다 한 박자 뒤 베이고 마지막에 지나온 길이 전부 터집니다', cd: 4.5, aim: 'none', lock: 0.1 },
    { id: 'tag', lv: 3, name: '기폭찰', tip: '기폭찰 — 부적을 흩뿌려 붙입니다. 적에게 붙으면 따라다니다 연달아 터집니다', cd: 2.4, aim: 'ring', R: 4.5 },
    { id: 'shadow', lv: 20, name: '그림자 군단', tip: '진필살기 그림자 군단 — 모습을 감추고 그림자 군단을 불러 범위 안을 쉴 새 없이 휘저어 몰살합니다', cd: 15, aim: 'ring', R: 12, lock: 0.3, ult: true },
    { id: 'heavenfall', lv: 25, name: '천붕', tip: '각성기 천붕 — 한 줄기 빛만 남기고 커서 쪽 끝까지 베고 지나간 뒤, 칼을 거두는 순간 그 선을 따라 땅이 갈라져 무너집니다', cd: 30, aim: 'none', lock: 0.5, awk: true }
  ],
  // 기본 공격 (좌클릭). 다음 공격까지 기다릴 시간(초)을 돌려준다
  basic: (hd) => {
    comboN = comboT > 0 ? (comboN + 1) % 3 : 0;
    const n = comboN, heavy = n === 2, flip = n === 1;
    sWhoosh(heavy ? 0.7 : 0.45);
    startAct({ id: 'basic', dur: heavy ? 0.26 : 0.16, busy: true, moveMul: 0.6, flip: !flip, hd: hd.clone(), update(a) {
      if (!a.hit && a.t > (heavy ? 0.08 : 0.04)) {
        a.hit = true;
        const ox = pl.pos.x, oy = pl.pos.y, oz = pl.pos.z, yaw = Math.atan2(a.hd.x, a.hd.z);
        sSlash();
        if (heavy) {
          for (const sg of [1, -1]) swordTrail(ox, oy + 1.1, oz, 2.6, yaw, Math.PI * 2 * sg, { tilt: sg * 0.2, minY: oy + 0.4, w: 0.2, color: sg > 0 ? 0x9a7bff : 0xd9ccff, dur: 0.22, draw: 0.06 });
          damageArc(ox, oy + 1.1, oz, 2.6, yaw, Math.PI * 2, 1.4, { gap: 0 });
          carveArc(ox, oy + 1.1, oz, 2.6, yaw, Math.PI * 2, 1.6, { hh: 1.1, debris: 14 });
          sparkBurst(ox, oy + 1, oz, 8, 10, [0.85, 0.75, 1]);
          hitstop = 0.03; shake = Math.max(shake, 0.35);
        } else {
          const sp = a.flip ? -1.9 : 1.9;
          swordTrail(ox, oy + 1.15, oz, 2.3, yaw, sp, { tilt: a.flip ? -0.3 : 0.3, minY: oy + 0.4, w: 0.14, color: 0xd9ccff, dur: 0.16, draw: 0.04 });
          damageArc(ox, oy + 1.15, oz, 2.3, yaw, sp, 0.9, { gap: 0 });
          carveArc(ox, oy + 1.15, oz, 2.3, yaw, sp, 1.4, { hh: 1.0, debris: 8 });
          shake = Math.max(shake, 0.15);
        }
      }
      return a.t < a.dur;
    }, pose: slashPose });
    comboT = 0.6;
    return heavy ? 0.24 : 0.13;
  },
  // 몸에 붙는 장비·무기. 망토(cape)·빛(glow)·총(guns)이 있으면 돌려준다
  gear({ root, hips, torsoG, headG, armL, armR, legL, legR, hand, tip, L }) {
    let cape = null, glow = null, guns = null;
    const HOOD = 0x3a3450, SCARF = 0x9a2436;
    part(headG, 0.54, 0.28, 0.54, HOOD, 0, 0.38, -0.01);                          // 두건
    for (const sx of [-0.26, 0.26]) part(headG, 0.06, 0.34, 0.5, HOOD, sx, 0.18, -0.03);
    part(headG, 0.5, 0.36, 0.08, HOOD, 0, 0.2, -0.25);
    part(headG, 0.5, 0.17, 0.04, SCARF, 0, 0.07, 0.24);                           // 복면
    part(torsoG, 0.66, 0.14, 0.42, SCARF, 0, 0.6, 0);                             // 목도리
    part(torsoG, 0.1, 0.5, 0.44, 0x4a3a2a, 0.2, 0.32, 0).rotation.x = 0;
    cape = grp(torsoG, 0.14, 0.6, -0.22);                                          // 목도리 자락 (망토처럼 펄럭)
    part(cape, 0.16, 0.9, 0.04, SCARF, 0, -0.45, 0);
    part(cape, 0.14, 0.7, 0.04, SCARF, -0.2, -0.35, 0.01);
    part(hand, 0.08, 0.1, 0.2, 0x2a1e18, 0, 0, 0);                                // 단검 (오른손)
    part(hand, 0.24, 0.06, 0.06, 0x8a8f9a, 0, 0, 0.11);
    part(hand, 0.05, 0.11, 0.62, 0xd8dee8, 0, 0, 0.45);
    const handL = grp(armL, 0, -0.6, 0);                                           // 단검 (왼손, 역수)
    part(handL, 0.08, 0.1, 0.2, 0x2a1e18, 0, 0, 0);
    part(handL, 0.05, 0.5, 0.11, 0xd8dee8, 0, -0.3, 0.02);
    tip.position.set(0, 0, 0.75);
    return { cape, glow, guns };
  },
  // 서 있을 때 무기 드는 자세
  hold(P) {
    P.arx = -0.5 + P.arx * 0.3; P.alx = -0.5 + P.alx * 0.3; P.arz = 0.18; P.alz = -0.18; P.wp = 1.2; P.by = (P.by || 0) - 0.05;
  },
});
BASIC.rogue = CLASSES.rogue.basic;
