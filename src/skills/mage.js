'use strict';
// 마법사 기술 + 진필살기 코즈믹 브레이크

// ---------- 마법사 ----------
const fbCoreGeo = new THREE.IcosahedronGeometry(0.42, 1), fbShellGeo = new THREE.IcosahedronGeometry(0.72, 1);
const fbCoreMat = new THREE.MeshBasicMaterial({ color: 0xfff2b0 });
const fbShellMat = new THREE.MeshBasicMaterial({ color: 0xff6a1a, transparent: true, opacity: 0.6, blending: THREE.AdditiveBlending, depthWrite: false });
const fbGlowMat = new THREE.SpriteMaterial({ map: glowTex, color: 0xff8a3a, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true });
SK.fireball = () => {
  castAct('thrust', 0.32); castGlow = 1;
  const o = tipPos(), d = aim.p.clone().sub(o).normalize();
  const g = new THREE.Group();
  g.add(new THREE.Mesh(fbCoreGeo, fbCoreMat), new THREE.Mesh(fbShellGeo, fbShellMat));
  const sp = new THREE.Sprite(fbGlowMat); sp.scale.setScalar(3.4); g.add(sp);
  scene.add(g);
  projs.push({ type: 'fireball', mesh: g, pos: o, dir: d, speed: 30, t: 0, life: 2.5, R: 4.0, power: 1.6, debris: 280, ult: 0xff7a2a, lvl: 1 });
  runeCircle(o.x + d.x * 0.6, o.y + d.y * 0.6, o.z + d.z * 0.6, d, 1.6, 0xff8a3a, 0.4);
  shockwave(o.x, o.y, o.z, { dir: d, r1: 3, dur: 0.2, color: 0xffb070 });
  sFire();
};
SK.lightning = () => {
  castAct('raise', 0.4); castGlow = 1;
  const t = groundPoint(aim.p, aim.n);
  const top = new V3(t.x + rnd(4), t.y + 46, t.z + rnd(4));
  impactFrame(0.05); hitstop = 0.06; zoomPunch = Math.max(zoomPunch, 0.09);
  runeCircle(t.x, t.y + 0.15, t.z, Y_AXIS, 4.5, 0x8ec8ff, 0.6);
  pillar(t.x, t.y - 0.5, t.z, { r: 1.3, h: 46, dur: 0.45, color: 0x9cc8ff });
  pillar(t.x, t.y - 0.5, t.z, { r: 0.5, h: 46, dur: 0.3, color: 0xffffff });
  shockwave(t.x, t.y + 0.3, t.z, { r1: 11, dur: 0.4, color: 0xa8d4ff });
  windWall(t.x, t.y, t.z, { r0: 1, r1: 7, h: 3, dur: 0.4, color: 0xa8d4ff, spin: 9 });
  groundWave(t.x, t.y, t.z, 7, 0.35, 0.5);
  bolt(top, t, { w: 0.34, depth: 6, dur: 0.4 });
  bolt(top, t, { w: 0.1, depth: 5, dur: 0.24, color: 0xbfa8ff });
  const o = tipPos();
  bolt(o, o.clone().add(new V3(rnd(1), 7, rnd(1))), { w: 0.07, depth: 3, dur: 0.16 });
  explode(t.x, t.y + 0.2, t.z, 3.2, 1.9, { up: 1.6, debris: 190, fire: false, ringColor: 0xa8d4ff, lightColor: 0x9cc8ff });
  for (let k = 0; k < 40; k++) {
    _w.set(rnd(1), Math.random(), rnd(1)).normalize();
    spawnP(GLOW, t.x, t.y + 0.4, t.z, _w.x * 16, _w.y * 16, _w.z * 16, 0.4 + Math.random() * 0.3, 0.16, 0.05, [0.75, 0.88, 1]);
  }
  screenFlash(0.45, '#dbe8ff'); shake = Math.max(shake, 0.8);
  sZap();
  later(0.07, () => {
    for (let k = 0; k < 6; k++) {
      const an = k / 6 * Math.PI * 2 + rnd(0.4), dd = 3.5 + Math.random() * 4;
      const qx = t.x + Math.cos(an) * dd, qz = t.z + Math.sin(an) * dd, qy = topY(Math.floor(qx), Math.floor(qz));
      if (Math.abs(qy - t.y) > 8) continue;
      bolt(t.clone().add(new V3(0, 0.6, 0)), new V3(qx, qy, qz), { w: 0.1, depth: 4, dur: 0.24, disp: 2.2 });
      explode(qx, qy + 0.2, qz, 2.1, 1.45, { kind: 'hit', up: 2, debris: 30, speed: 8, force: 5, self: false });
      pillar(qx, qy - 0.4, qz, { r: 0.45, h: 7, dur: 0.25, color: 0x9cc8ff });
      shockwave(qx, qy + 0.3, qz, { r1: 4, dur: 0.25, color: 0xa8d4ff });
      for (let j = 0; j < 10; j++) spawnP(GLOW, qx, qy + 0.3, qz, rnd(8), Math.random() * 8, rnd(8), 0.35, 0.14, 0.04, [0.75, 0.88, 1]);
    }
  });
};
const meteorGeo = new THREE.IcosahedronGeometry(1.4, 0), meteorMat = new THREE.MeshBasicMaterial({ color: 0xff8a3a });
SK.meteor = () => {
  castAct('both', 0.55); castGlow = 1;
  const tgt = groundPoint(aim.p, aim.n);
  const from = new V3(-0.35, 1, -0.25).normalize();
  const start = tgt.clone().addScaledVector(from, 85);
  const mesh = new THREE.Mesh(meteorGeo, meteorMat); scene.add(mesh);
  const warn = new THREE.Mesh(ring.geometry, new THREE.MeshBasicMaterial({ color: 0xff3b2f, transparent: true, opacity: 0.8, side: THREE.DoubleSide, depthWrite: false }));
  warn.position.copy(tgt); warn.position.y += 0.08; warn.quaternion.setFromUnitVectors(Z_AXIS, Y_AXIS); warn.scale.setScalar(7.5);
  scene.add(warn);
  projs.push({ type: 'meteor', mesh, warn, lock: lockNear(tgt, 8), tgt: tgt.clone(), pos: start, dir: from.clone().negate(), speed: 70, t: 0, life: 3, R: 7.5, power: 1.9, debris: 520, ult: 0xff6a1a, lvl: 2 });
  runeCircle(tgt.x, tgt.y + 0.12, tgt.z, Y_AXIS, 9, 0xff5a2a, 1.3);
  const o = tipPos(); pillar(o.x, o.y - 1, o.z, { r: 0.5, h: 20, dur: 0.5, color: 0xffa060 });
  sWhoosh(1);
};
const bhGeo = new THREE.IcosahedronGeometry(1, 2), bhCoreMat = new THREE.MeshBasicMaterial({ color: 0x07020f });
function eatBlocks(c, R) {
  for (let n = 0; n < 22; n++) {
    let dx, dy, dz;
    do { dx = rnd(1); dy = rnd(1); dz = rnd(1); } while (dx * dx + dy * dy + dz * dz > 1);
    const x = Math.floor(c.x + dx * R), y = Math.floor(c.y + dy * R), z = Math.floor(c.z + dz * R);
    const id = get(x, y, z);
    if (!id || id === BEDROCK || !breakable(x, y, z)) continue;
    setV(x, y, z, 0); destroyed++;
    if (id === TNT) triggerTNT(x + 0.5, y + 0.5, z + 0.5);
    if (Math.random() < 0.8) {
      const rx = x + 0.5 - c.x, rz = z + 0.5 - c.z;
      spawnDebris(x + 0.5, y + 0.5, z + 0.5, -rz * 2, 2, rx * 2, voxelColor(x, y, z, id), 0.75);
    }
  }
}
SK.blackhole = () => {
  castAct('push', 0.6); castGlow = 1;
  const c = aim.p.clone().addScaledVector(aim.n, 1.5); c.y += 1.5;
  const core = new THREE.Mesh(bhGeo, bhCoreMat); core.position.copy(c);
  const disk = new THREE.Mesh(fxPlane, new THREE.MeshBasicMaterial({ map: diskTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }));
  disk.position.copy(c); disk.rotation.x = -Math.PI / 2 + 0.45;
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: 0x8a4dff, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.85 }));
  halo.position.copy(c);
  scene.add(core, disk, halo);
  attractor = { x: c.x, y: c.y, z: c.z, r: 18, s: 40 };
  { const gp = groundPoint(new V3(c.x, c.y, c.z), Y_AXIS.clone().negate()); runeCircle(c.x, gp.y + 0.12, c.z, Y_AXIS, 6, 0xa070ff, 2.6); }
  sHum();
  const LIFE = 2.6;
  const kill = () => { scene.remove(core, disk, halo); disk.material.dispose(); halo.material.dispose(); };
  addFx({ acc: 0, cc: 0, hum: 0, R: 1, dispose: kill, update(f, dt) {
    if (f.t < LIFE) {
      const R = 1.2 + Math.min(1, f.t / 1.5) * 4.3; f.R = R;
      core.scale.setScalar(R * 0.45);
      disk.scale.setScalar(R * 4.2); disk.rotation.z += dt * 5;
      halo.scale.setScalar(R * 3.4);
      attractor.s = 35 + 70 * Math.min(1, f.t / 1.5);
      f.acc += dt;
      while (f.acc >= 0.05) { f.acc -= 0.05; eatBlocks(c, R); }
      f.cc += dt;
      if (f.cc >= 0.3) { f.cc = 0; collapse(Math.floor(c.x - R - 2), Math.floor(c.y - R - 2), Math.floor(c.z - R - 2), Math.ceil(c.x + R + 2), Math.ceil(c.y + R + 2), Math.ceil(c.z + R + 2), c); }
      f.hum += dt;
      if (f.hum > 0.45) { f.hum = 0; sHum(); }
      for (let k = 0; k < 5; k++) {
        const a = Math.random() * Math.PI * 2, rr = R * (1.8 + Math.random() * 1.4), ca = Math.cos(a), sa = Math.sin(a);
        const py = c.y + rnd(R * 0.4);
        spawnP(GLOW, c.x + ca * rr, py, c.z + sa * rr, -sa * rr * 2.2 - ca * rr * 1.6, (c.y - py) * 1.5, ca * rr * 2.2 - sa * rr * 1.6, 0.5, 0.2, 0.06, Math.random() < 0.5 ? [0.75, 0.45, 1] : [1, 0.62, 0.95]);
      }
      const dx = c.x - pl.pos.x, dz = c.z - pl.pos.z, d = Math.hypot(dx, dz);
      if (d < 14 && d > 1.5 && !(act && act.scripted)) { pl.vel.x += dx / d * 14 * dt; pl.vel.z += dz / d * 14 * dt; }
      shake = Math.max(shake, 0.12);
      return true;
    }
    const q = (f.t - LIFE) / 0.2;
    if (q < 1) {
      const s = 1 - q * q;
      core.scale.setScalar(f.R * 0.45 * s); disk.scale.setScalar(f.R * 4.2 * s); halo.scale.setScalar(f.R * 3.4 * (1 + q));
      return true;
    }
    attractor = null; kill();
    explode(c.x, c.y, c.z, 6.2, 1.75, { debris: 340, ringColor: 0xc89bff, lightColor: 0xb070ff });
    shockwave(c.x, c.y, c.z, { r1: 20, dur: 0.6, color: 0xb98cff });
    shockwave(c.x, c.y, c.z, { r1: 10, dur: 0.35, color: 0xffffff, dir: camera.getWorldDirection(new V3()).negate() });
    windWall(c.x, c.y - 2, c.z, { r0: 3, r1: 16, h: 5, dur: 0.6, color: 0xc9a8ff });
    for (let k = 0; k < 70; k++) {
      _w.set(rnd(1), rnd(1), rnd(1)).normalize();
      spawnP(GLOW, c.x, c.y, c.z, _w.x * 22, _w.y * 22, _w.z * 22, 0.5 + Math.random() * 0.4, 0.3, 0.08, Math.random() < 0.5 ? [0.75, 0.45, 1] : [1, 0.8, 1]);
    }
    screenFlash(0.5, '#eadcff');
    ultImpact(c.x, c.y - 1, c.z, 6.2, 0xb070ff, 2);
    return false;
  } });
};

// 3. 프로스트 노바: 땅을 얼리고, 언 곳을 때리면 이어진 얼음이 우수수 부서진다
function sFrost() {
  if (!canPlay()) return;
  const t = actx.currentTime;
  noise(t, 0.55, 'highpass', 5200, 1400, 0.5);
  tone(t, 0.45, 2300, 900, 0.14, 'sine');
}
function sShatter() {
  if (!canPlay()) return;
  const t = actx.currentTime;
  noise(t, 0.14, 'highpass', 6500, 2500, 0.4);
  tone(t, 0.09, 2000 + Math.random() * 1600, 1400, 0.07, 'triangle');
}
const ICE_COL = [0.72, 0.9, 1];
// 프로스트 노바: 가운데부터 촤라라락 번지는 얼음 필드 → 가운데 얼음꽃이 피어남 → 필드 안의 적은 꽁꽁 언다
// → 잠시 뒤 얼음꽃이 깨지며 얼어 있는 적도 함께 산산조각
const FROST_R = 12, FROST_SPREAD = 0.6, FROST_HOLD = 2.4;
const shardGeo = new THREE.OctahedronGeometry(0.5, 0);
const shardMat = new THREE.MeshLambertMaterial({ color: 0xcdeeff, emissive: 0x3a86b8, transparent: true, opacity: 0.85 });
const flowerMat = new THREE.MeshLambertMaterial({ color: 0xe4f6ff, emissive: 0x4aa0d8, transparent: true, opacity: 0.9 });
// (x, z)에서 yRef 근처의 땅 높이 (위에서부터 처음 만나는 블록 위)
function surfY(x, z, yRef) {
  const ix = Math.floor(x), iz = Math.floor(z);
  for (let y = Math.min(H - 1, Math.floor(yRef) + 4); y > Math.max(0, yRef - 6); y--) if (get(ix, y, iz)) return y + 1;
  return yRef;
}
// 고리 하나를 얼린다: 땅 윗면 근처 블록만 (필드)
function freezeRing(c, r0, r1) {
  const R = Math.ceil(r1);
  for (let z = Math.floor(c.z - R); z <= Math.floor(c.z + R); z++)
    for (let x = Math.floor(c.x - R); x <= Math.floor(c.x + R); x++) {
      const d = Math.hypot(x + 0.5 - c.x, z + 0.5 - c.z);
      if (d < r0 || d >= r1) continue;
      for (let y = Math.max(1, Math.floor(c.y) - 2); y <= Math.min(H - 1, Math.floor(c.y) + 3); y++) {
        const id = get(x, y, z);
        if (!id || id === BEDROCK || id === ICE) continue;
        // 땅속 깊은 곳은 그대로: 위가 비었거나 옆이 빈 블록만 (겉면)
        if (get(x, y + 1, z) && get(x + 1, y, z) && get(x - 1, y, z) && get(x, y, z + 1) && get(x, y, z - 1)) continue;
        setV(x, y, z, ICE);
      }
    }
}
// 땅에서 비스듬히 솟는 얼음 결정 하나 (필드가 끝날 때 가라앉는다)
function iceShard(x, y, z, s, outA, life) {
  const m = new THREE.Mesh(shardGeo, shardMat);
  m.position.set(x, y, z);
  m.rotation.set(Math.cos(outA) * 0.5 + rnd(0.25), Math.random() * 6, -Math.sin(outA) * 0.5 + rnd(0.25), 'YXZ');
  const sx = s * (0.35 + Math.random() * 0.2), sy = s * (1 + Math.random() * 0.8);
  m.scale.set(0.01, 0.01, 0.01);
  scene.add(m);
  addFx({ dispose: () => scene.remove(m), update(f) {
    const k = f.t < 0.12 ? f.t / 0.12 : f.t > life ? 1 - (f.t - life) / 0.25 : 1;
    if (k <= 0) { scene.remove(m); return false; }
    const g = f.t < 0.12 ? 1 + Math.sin(k * Math.PI) * 0.25 : 1;
    m.scale.set(sx * k * g, sy * k * g, sx * k * g);
    return true;
  } });
}
// 가운데 얼음꽃: 꽃잎 두 겹 + 가운데 기둥. 피어났다가 life초 뒤 산산조각
function iceFlower(x, y, z, life) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  const petal = (len, wid, tilt, yaw, h) => {
    const p = new THREE.Group(); p.rotation.set(0, yaw, 0); g.add(p);
    const m = new THREE.Mesh(shardGeo, flowerMat);
    m.scale.set(wid, len, wid * 0.55); m.position.set(0, h, 0);
    m.rotation.x = tilt; m.position.z = Math.sin(tilt) * len * 0.5; m.position.y = h + Math.cos(tilt) * len * 0.5;
    p.add(m);
  };
  for (let i = 0; i < 8; i++) petal(3.2, 1.2, 1.15, i / 8 * Math.PI * 2, 0.1);                  // 바깥 꽃잎 (넓게 눕힘)
  for (let i = 0; i < 6; i++) petal(3.0, 0.9, 0.6, (i + 0.5) / 6 * Math.PI * 2, 0.3);           // 안쪽 꽃잎 (세움)
  for (let i = 0; i < 3; i++) petal(2.2, 0.55, 0.25, i / 3 * Math.PI * 2 + 0.4, 0.6);           // 꽃술
  const core = new THREE.Mesh(shardGeo, flowerMat); core.scale.set(0.8, 4.2, 0.8); core.position.y = 2.2; g.add(core);
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: 0x9fe0ff, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
  glow.position.y = 2; glow.scale.setScalar(7); g.add(glow);
  g.scale.setScalar(0.01);
  scene.add(g);
  const kill = () => { scene.remove(g); glow.material.dispose(); };
  addFx({ dispose: kill, update(f) {
    // 툭 튀어나오듯 피어난다 (살짝 넘쳤다 돌아옴)
    const k = Math.min(1, f.t / 0.35), s = k < 1 ? 1 - Math.pow(1 - k, 3) + Math.sin(k * Math.PI) * 0.18 : 1;
    g.scale.setScalar(Math.max(0.01, s * 1.35));
    g.rotation.y += 0.004;
    glow.material.opacity = 0.55 + Math.sin(f.t * 6) * 0.15;
    if (f.t >= life) { kill(); return false; }
    return true;
  } });
}
SK.frost = () => {
  castAct('push', 0.45); castGlow = 1;
  const c = groundPoint(aim.p, aim.n), R = FROST_R, N = 14;
  runeCircle(c.x, c.y + 0.12, c.z, Y_AXIS, 3, 0x9fe0ff, 0.6);
  sFrost();
  // 1. 가운데부터 고리를 하나씩 얼리며 번진다 (촤라라락)
  for (let i = 0; i < N; i++) later(i * FROST_SPREAD / N, () => {
    const r0 = i / N * R, r1 = (i + 1) / N * R, life = FROST_HOLD - i * FROST_SPREAD / N;
    freezeRing(c, r0, r1);
    // 번지는 앞자락에 솟는 얼음 결정
    const n = Math.round(3 + r1 * 1.3);
    for (let k = 0; k < n; k++) {
      const a = Math.random() * Math.PI * 2, r = r0 + Math.random() * (r1 - r0), x = c.x + Math.cos(a) * r, z = c.z + Math.sin(a) * r;
      iceShard(x, surfY(x, z, c.y), z, 0.6 + Math.random() * 0.9 * (1 - r / R * 0.5), a, life);
    }
    for (let k = 0; k < 6; k++) {
      const a = Math.random() * Math.PI * 2, x = c.x + Math.cos(a) * r1, z = c.z + Math.sin(a) * r1;
      spawnP(GLOW, x, c.y + 0.3, z, Math.cos(a) * 4, 1 + Math.random() * 2, Math.sin(a) * 4, 0.4, 0.25, 0.04, ICE_COL);
    }
    // 앞자락이 지나간 적은 꽁꽁 언다
    if (typeof enemies !== 'undefined') for (const e of enemies) {
      if (e.dead || e.frozen > 0) continue;
      const d = Math.hypot(e.pos.x - c.x, e.pos.z - c.z);
      if (d < r1 + e.r && Math.abs(e.pos.y - c.y) < 4) { e.hit(10, new V3(0, 1, 0)); freezeEnemy(e, life + 0.2); }
    }
    if (i % 3 === 0) sShatter();
  });
  shockwave(c.x, c.y + 0.15, c.z, { r1: R * 2.1, dur: FROST_SPREAD + 0.2, color: 0xbfe8ff });
  // 2. 가운데 얼음꽃
  later(0.12, () => {
    iceFlower(c.x, c.y, c.z, FROST_HOLD);
    lightPulse(c.x, c.y + 2, c.z, R, 0x9fe0ff, 140);
    for (let k = 0; k < 24; k++) { const a = Math.random() * Math.PI * 2, sp = 3 + Math.random() * 5; spawnP(GLOW, c.x, c.y + 1.5, c.z, Math.cos(a) * sp, 2 + Math.random() * 5, Math.sin(a) * sp, 0.6, 0.3, 0.04, ICE_COL); }
  });
  for (let k = 0; k < 10; k++) spawnP(SMOKE, c.x + rnd(R), c.y + 0.3, c.z + rnd(R), rnd(1), 0.4, rnd(1), 1.6, 1.4, 2.6, [0.9, 0.97, 1]);
  // 3. 얼음꽃이 깨지며, 얼어 있는 적도 함께 산산조각
  later(FROST_HOLD, () => {
    for (let k = 0; k < 30; k++) spawnDebris(c.x + rnd(1.5), c.y + 0.5 + Math.random() * 4, c.z + rnd(1.5), rnd(9), 3 + Math.random() * 7, rnd(9), [0.8, 0.93, 1], 0.2 + Math.random() * 0.3, null, 1.8);
    for (let k = 0; k < 30; k++) { const a = Math.random() * Math.PI * 2, sp = 5 + Math.random() * 8; spawnP(GLOW, c.x, c.y + 2, c.z, Math.cos(a) * sp, 1 + Math.random() * 6, Math.sin(a) * sp, 0.5, 0.3, 0.04, ICE_COL); }
    shockwave(c.x, c.y + 0.5, c.z, { r1: R * 1.6, dur: 0.35, color: 0xdff4ff });
    if (typeof enemies !== 'undefined') for (const e of enemies) if (e.frozen > 0 && Math.hypot(e.pos.x - c.x, e.pos.z - c.z) < R + 2) shatterFrozen(e, 30);
    impactFrame(0.04, '#e6f8ff'); shake = Math.max(shake, 0.7); sShatter();
  });
  shake = Math.max(shake, 0.4);
};
// 깨진 얼음에서 이어진 얼음으로 한 겹씩 번지며 부서진다 (우수수수)
const iceFront = [];
let iceT = 0;
function updateIce(dt) {
  if (!iceFront.length) return;
  iceT -= dt;
  if (iceT > 0) return;
  iceT = 0.04;
  const cur = iceFront.splice(0);
  let n = 0, x0 = 1e9, y0 = 1e9, z0 = 1e9, x1 = -1e9, y1 = -1e9, z1 = -1e9;
  for (let i = 0; i < cur.length; i += 3) {
    const cx = cur[i], cy = cur[i + 1], cz = cur[i + 2];
    for (const [ax, ay, az] of NB6) {
      const x = cx + ax, y = cy + ay, z = cz + az;
      if (get(x, y, z) !== ICE || !breakable(x, y, z)) continue;
      setV(x, y, z, 0); n++;
      iceFront.push(x, y, z);
      if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; if (z < z0) z0 = z; if (z > z1) z1 = z;
      if (Math.random() < 0.55) spawnDebris(x + 0.5, y + 0.5, z + 0.5, rnd(4), 2 + Math.random() * 5, rnd(4), voxelColor(x, y, z, ICE), 0.35 + Math.random() * 0.35);
      if (Math.random() < 0.12) spawnP(GLOW, x + 0.5, y + 0.8, z + 0.5, rnd(2), 2 + Math.random() * 2, rnd(2), 0.4, 0.22, 0.03, ICE_COL);
    }
  }
  if (n) {
    destroyed += n; sShatter();
    shake = Math.max(shake, 0.12);
    collapse(x0 - 1, y0 - 1, z0 - 1, x1 + 1, y1 + 1, z1 + 1, { x: (x0 + x1) / 2, z: (z0 + z1) / 2 });
  }
}
const NB6 = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];

// ---------- 마법사: 코즈믹 브레이크 ----------
// 블랙홀이 순식간에 생겨나 우우웅~ 떨다가, 팍! 하고 구 안의 모든 것을 지운다 (빨아들이지 않음)
const CB_R = 13, CB_HUM = 1.5;
const voidGeo = new THREE.SphereGeometry(1, 40, 20);
function warpRing(c, r0, r1, dur, col) {
  const m = new THREE.Mesh(fxPlane, fxMat(col, ringTex, 0));
  m.position.copy(c); m.quaternion.copy(camera.quaternion);
  scene.add(m);
  addFx({ mesh: m, update(f) {
    const k = f.t / dur;
    if (k >= 1) return false;
    m.scale.setScalar((r0 + (r1 - r0) * k * k) * 2);
    m.material.opacity = Math.sin(k * Math.PI) * 0.75;
  } });
}
// 구 껍질(r0 ~ r1) 안의 블록을 남김없이 지운다. 파편 대신 빛 알갱이만 남는다
function annihilate(c, r0, r1) {
  const R = Math.ceil(r1);
  let n = 0;
  for (let y = Math.max(1, Math.floor(c.y - R)); y <= Math.min(H - 1, Math.floor(c.y + R)); y++)
    for (let z = Math.floor(c.z - R); z <= Math.floor(c.z + R); z++)
      for (let x = Math.floor(c.x - R); x <= Math.floor(c.x + R); x++) {
        const dx = x + 0.5 - c.x, dy = y + 0.5 - c.y, dz = z + 0.5 - c.z, d = Math.sqrt(dx * dx + dy * dy + dz * dz);
        if (d < r0 || d >= r1) continue;
        const id = get(x, y, z);
        if (!id || id === BEDROCK || !breakable(x, y, z)) continue;
        setV(x, y, z, 0); n++;
        if (Math.random() < 0.05) {
          const inv = 1 / (d + 0.01);
          spawnP(GLOW, x + 0.5, y + 0.5, z + 0.5, dx * inv * 2, 1 + Math.random() * 2.5, dz * inv * 2, 0.8 + Math.random() * 0.8, 0.22, 0.02, Math.random() < 0.5 ? [0.75, 0.5, 1] : [1, 0.9, 1]);
        }
      }
  destroyed += n;
}
function cosmicBlast(c) {
  impactFrame(0.08, '#e6d8ff'); hitstop = 0.12; zoomPunch = 0.28; shake = Math.max(shake, 3.4);
  sCosmicBang();
  damageArea(c.x, c.y, c.z, CB_R, 12); // 소멸: 폭발을 안 거치므로 적 피해만 따로
  const voidM = new THREE.Mesh(voidGeo, new THREE.MeshBasicMaterial({ color: 0x06010e, transparent: true, opacity: 1, depthWrite: false }));
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: 0xa060ff, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 1 }));
  voidM.position.copy(c); halo.position.copy(c);
  voidM.renderOrder = 2; halo.renderOrder = 1;
  scene.add(halo, voidM);
  const kill = () => { scene.remove(voidM, halo); voidM.material.dispose(); halo.material.dispose(); };
  const shells = [0, CB_R * 0.45, CB_R * 0.75, CB_R];
  let si = 0;
  addFx({ dispose: kill, update(f) {
    const k = Math.min(1, f.t / 0.24), R = 0.5 + (CB_R - 0.5) * (1 - (1 - k) ** 3);
    while (si < 3 && R >= shells[si + 1] - 0.01) { annihilate(c, shells[si], shells[si + 1]); si++; }
    voidM.scale.setScalar(R);
    halo.scale.setScalar(R * 3.2);
    halo.material.opacity = Math.max(0, 1 - f.t / 0.9);
    if (f.t > 0.45) voidM.material.opacity = Math.max(0, 1 - (f.t - 0.45) / 0.5);
    if (f.t > 1.0) {
      kill();
      collapse(Math.floor(c.x - CB_R - 2), Math.floor(c.y - CB_R - 2), Math.floor(c.z - CB_R - 2), Math.ceil(c.x + CB_R + 2), Math.ceil(c.y + CB_R + 2), Math.ceil(c.z + CB_R + 2), c);
      return false;
    }
  } });
  shockwave(c.x, c.y, c.z, { r1: CB_R * 2.8, dur: 0.7, color: 0xb98cff });
  shockwave(c.x, c.y, c.z, { r1: CB_R * 1.6, dur: 0.4, color: 0xffffff, dir: camera.getWorldDirection(new V3()).negate() });
  windWall(c.x, c.y - CB_R * 0.5, c.z, { r0: CB_R * 0.8, r1: CB_R * 2.2, h: 6, dur: 0.7, color: 0xc9a8ff });
  pillar(c.x, c.y - CB_R, c.z, { r: 4, h: 50, dur: 0.6, color: 0xa070ff });
  pillar(c.x, c.y - CB_R, c.z, { r: 1.5, h: 56, dur: 0.4, color: 0xffffff });
  for (let k = 0; k < 90; k++) {
    _w.set(rnd(1), rnd(1), rnd(1)).normalize();
    spawnP(GLOW, c.x + _w.x * CB_R, c.y + _w.y * CB_R, c.z + _w.z * CB_R, _w.x * 16, _w.y * 16, _w.z * 16, 0.5 + Math.random() * 0.4, 0.32, 0.06, Math.random() < 0.5 ? [0.75, 0.45, 1] : [1, 0.85, 1]);
  }
  lightPulse(c.x, c.y, c.z, CB_R, 0xb070ff, 300);
  pushAround(c.x, c.y, c.z, CB_R * 1.7, 28, false);
  screenFlash(0.3, '#e2d0ff');
  later(0.6, () => ultDimSet(0));
}
SK.cosmic = () => {
  const gp = groundPoint(aim.p, aim.n), c = new V3(gp.x, gp.y + 2.5, gp.z);
  ultDimSet(0.7);
  sCosmicHum(CB_HUM);
  castGlow = 1;
  runeCircle(c.x, gp.y + 0.12, c.z, Y_AXIS, CB_R, 0xa070ff, CB_HUM + 0.3);
  runeCircle(c.x, gp.y + 0.16, c.z, Y_AXIS, CB_R * 0.55, 0xff8af0, CB_HUM + 0.3);
  const core = new THREE.Mesh(bhGeo, bhCoreMat); core.position.copy(c);
  const disk = new THREE.Mesh(fxPlane, new THREE.MeshBasicMaterial({ map: diskTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }));
  disk.position.copy(c); disk.rotation.x = -Math.PI / 2 + 0.45;
  const rim = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: 0x9a5cff, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.9 }));
  rim.position.copy(c);
  scene.add(core, disk, rim);
  // 순식간에 생겨남
  shockwave(c.x, c.y, c.z, { r1: 9, dur: 0.25, color: 0xc8a0ff, dir: camera.getWorldDirection(new V3()).negate() });
  screenFlash(0.15, '#d8c0ff'); sPop();
  const kill = () => { scene.remove(core, disk, rim); disk.material.dispose(); rim.material.dispose(); };
  startAct({ id: 'cosmic', busy: true, moveMul: 0, dur: CB_HUM + 0.45, keepWp: true, update: a => a.t < a.dur, pose(Q, a) {
    const k = Math.min(1, a.t / 0.3), pu = a.t > CB_HUM ? 1 : 0;
    Q.arx = -2.9 * k + 1.4 * pu; Q.alx = -2.9 * k + 1.4 * pu; Q.alz = -0.3 * k; Q.arz = 0.3 * k; Q.hx = -0.3 * k;
    Q.wp = 1.4; Q.by = -0.08 * k + Math.sin(a.t * 40) * 0.015; Q.cape = 0.9 + Math.sin(a.t * 20) * 0.2; Q.brx = 0.2 * pu;
  } });
  addFx({ rr: 0, dispose: kill, update(f, dt) {
    if (f.t < CB_HUM) {
      const k = f.t / CB_HUM, R = 2.2 + k * 1.6 + Math.sin(f.t * 38) * 0.14 * (0.3 + k);
      core.scale.setScalar(R);
      rim.scale.setScalar(R * 4.5 * (1 + 0.1 * Math.sin(f.t * 22)));
      disk.scale.setScalar(R * 5); disk.rotation.z += dt * (4 + k * 16);
      // 공간이 일그러지는 고리 (빨아들이지는 않는다)
      f.rr -= dt;
      if (f.rr <= 0) { f.rr = 0.24 - k * 0.13; warpRing(c, CB_R * 1.3, R, 0.45, Math.random() < 0.5 ? 0xa070ff : 0xff8af0); }
      if (Math.random() < 0.25 + k * 0.5) {
        _w.set(rnd(1), rnd(1), rnd(1)).normalize();
        bolt(c.clone().addScaledVector(_w, R * 0.9), c.clone().addScaledVector(_w, R + 1.5 + Math.random() * 3 * (0.4 + k)), { w: 0.05, depth: 3, dur: 0.12, color: 0xc890ff });
      }
      shake = Math.max(shake, 0.1 + k * 0.5);
      return true;
    }
    const q = (f.t - CB_HUM) / 0.12;
    if (q < 1) {
      // 한 점으로 확 쪼그라들었다가
      const s = 1 - q;
      core.scale.setScalar(3.8 * s + 0.1); disk.scale.setScalar(19 * s); rim.scale.setScalar(17 * (1 + q));
      return true;
    }
    kill();
    cosmicBlast(c); // 팍!
    return false;
  } });
};

// ================= 직업 등록 =================
const manaGeo = new THREE.IcosahedronGeometry(0.26, 1), manaMat = new THREE.MeshBasicMaterial({ color: 0xf2e6ff });
const manaGlowMat = new THREE.SpriteMaterial({ map: glowTex, color: 0xb070ff, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true });
defineClass('mage', {
  name: '마법사',
  desc: '번개와 운석, 블랙홀을 부르는 원거리 파괴자',
  icon: '<path d="M12 2 L18 17 H6z" fill="currentColor" stroke="none"/><rect x="3" y="17" width="18" height="3.2" rx="1.6" fill="currentColor" stroke="none"/>',
  color: ['#6a4bc4', '#3f2a85'],
  order: 3,
  unlock: { anyLv: 20, gold: 10000 },   // 열기 조건 (meta.js)
  look: { shirt: 0x5b3fa8, pants: 0x3b2a6e, boots: 0x2a2030, belt: GOLDC },
  skills: [
    { id: 'fireball', lv: 1, proj: true, name: '화염구', tip: '화염구 — 터지는 불덩이를 날립니다', cd: 0.4, aim: 'ring', R: 3.6 },
    { id: 'lightning', lv: 3, name: '번개', tip: '번개 — 벼락이 내리꽂히고 주변으로 번집니다', cd: 0.75, aim: 'ring', R: 2.8 },
    { id: 'frost', lv: 5, name: '프로스트 노바', tip: '프로스트 노바 — 가운데부터 얼음 필드가 번지고 얼음꽃이 피어납니다. 안의 적은 얼었다가 꽃이 깨질 때 함께 산산조각. 언 땅을 때리면 우수수 부서집니다', cd: 3.0, aim: 'ring', R: 9.6 },
    { id: 'meteor', lv: 10, name: '메테오', tip: '메테오 — 하늘에서 거대한 운석이 떨어집니다', cd: 1.6, aim: 'ring', R: 7.5 },
    { id: 'blackhole', lv: 15, name: '블랙홀', tip: '블랙홀 — 주변을 빨아들인 뒤 폭발합니다', cd: 3.4, aim: 'ring', R: 5.5 },
    { id: 'cosmic', lv: 20, name: '코즈믹 브레이크', tip: '진필살기 코즈믹 브레이크 — 블랙홀이 순식간에 생겨나 주변을 통째로 소멸시킵니다', cd: 15, aim: 'ring', R: 13, lock: 0.5, ult: true },
    { id: 'graviton', lv: 25, name: '그라비톤 레퀴엠', tip: '각성기 그라비톤 레퀴엠 — 땅을 내리쳐 블록과 적을 무중력으로 띄우고, 거대한 마법진을 그어 모든 것을 한 점으로 모아 내리꽂습니다', cd: 30, aim: 'ring', R: 11.2, lock: 0.5, awk: true }
  ],
  // 기본 공격 (좌클릭). 다음 공격까지 기다릴 시간(초)을 돌려준다
  basic: () => {
    castAct('thrust', 0.22); castGlow = 0.6;
    const o = tipPos(), d = aim.p.clone().sub(o).normalize();
    const g = new THREE.Group();
    g.add(new THREE.Mesh(manaGeo, manaMat));
    const sp = new THREE.Sprite(manaGlowMat); sp.scale.setScalar(1.8); g.add(sp);
    scene.add(g);
    projs.push({ type: 'mana', mesh: g, pos: o, dir: d, speed: 38, t: 0, life: 1.6, R: 2.0, power: 1.4, debris: 60, exo: { fire: false, ringColor: 0xc08aff, lightColor: 0xa070ff } });
    sWhoosh(0.35);
    return 0.28;
  },
  // 몸에 붙는 장비·무기. 망토(cape)·빛(glow)·총(guns)이 있으면 돌려준다
  gear({ root, hips, torsoG, headG, armL, armR, legL, legR, hand, tip, L }) {
    let cape = null, glow = null, guns = null;
    part(hips, 0.66, 0.46, 0.44, L.shirt, 0, -0.2, 0);                          // 로브 자락
    part(headG, 0.36, 0.22, 0.08, 0xf2efe6, 0, 0.04, 0.24);                      // 수염
    part(headG, 0.8, 0.06, 0.8, 0x3f2a85, 0, 0.45, 0);                           // 고깔모자
    part(headG, 0.46, 0.24, 0.46, 0x4a3298, 0, 0.6, -0.02);
    part(headG, 0.32, 0.22, 0.32, 0x4a3298, 0, 0.82, -0.08);
    part(headG, 0.18, 0.2, 0.18, 0x4a3298, 0, 1.0, -0.16);
    part(headG, 0.12, 0.12, 0.04, GOLDC, 0, 0.62, 0.24);
    part(hand, 0.08, 1.8, 0.08, 0x6b4426, 0, 0.35, 0);                          // 지팡이
    part(hand, 0.06, 0.24, 0.06, GOLDC, 0.12, 1.3, 0); part(hand, 0.06, 0.24, 0.06, GOLDC, -0.12, 1.3, 0);
    const orb = part(hand, 0.24, 0.24, 0.24, 0xa8ecff, 0, 1.38, 0, true);
    glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: 0x6fd0ff, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
    glow.position.copy(orb.position); hand.add(glow);
    tip.position.copy(orb.position);
    return { cape, glow, guns };
  },
  // 서 있을 때 무기 드는 자세
  hold(P) {
    P.arx = -0.35 + P.arx * 0.3; P.arz = 0.12;
  },
  afterPose(P) { if (!(act && act.keepWp)) P.wp = -P.arx * 0.85; },
});
BASIC.mage = CLASSES.mage.basic;
