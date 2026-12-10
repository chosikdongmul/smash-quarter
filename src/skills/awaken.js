'use strict';
// 각성기 (G): 직업마다 하나씩, 진필살기보다도 한 단계 위의 연출
// 이름은 임시 (사용자가 나중에 정함)

const AW_ADD = { transparent: true, blending: THREE.AdditiveBlending, depthWrite: false };
const easeOut = (k, p = 2) => 1 - Math.pow(1 - Math.min(1, Math.max(0, k)), p);
// 커서 쪽 수평 방향 (커서가 발밑이면 바라보는 쪽)
function awDir() {
  const dx = aim.p.x - pl.pos.x, dz = aim.p.z - pl.pos.z, d = Math.hypot(dx, dz);
  const yaw = d > 0.6 ? Math.atan2(dx, dz) : pl.yaw;
  pl.yaw = yaw;
  return { yaw, dx: Math.sin(yaw), dz: Math.cos(yaw) };
}
// 이 점에서 가까운 살아 있는 적 (없으면 null)
function nearestAlive(x, z, R) {
  let best = null, bd = R;
  for (const e of enemies) { if (e.dead) continue; const d = Math.hypot(e.pos.x - x, e.pos.z - z); if (d < bd) { bd = d; best = e; } }
  return best;
}

// ================= 전사 — 천단(天斷) =================
// 기를 모으면 머리 위로 빛의 거대검이 점점 형체를 갖추고, 내리치기 직전 번쩍 → 앞으로 콰과과과광
const swordGeo = (() => {
  const s = new THREE.Shape();
  // 길이 1 기준: 손잡이(-0.07~0.05) · 날밑(0.05~0.08) · 칼날(0.08~1, 끝이 뾰족)
  s.moveTo(-0.012, -0.07); s.lineTo(0.012, -0.07); s.lineTo(0.012, 0.05); s.lineTo(0.09, 0.05); s.lineTo(0.09, 0.08);
  s.lineTo(0.042, 0.08); s.lineTo(0.042, 0.9); s.lineTo(0, 1); s.lineTo(-0.042, 0.9); s.lineTo(-0.042, 0.08);
  s.lineTo(-0.09, 0.08); s.lineTo(-0.09, 0.05); s.lineTo(-0.012, 0.05); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.018, bevelEnabled: false });
  g.translate(0, 0, -0.009);
  return g;
})();
SK.radiant = () => {
  const { yaw, dx, dz } = awDir(), o = pl.pos.clone();
  const CH = 1.5, SW = 0.13, L = 30;
  const g = new THREE.Group(); g.rotation.order = 'YXZ'; g.rotation.y = yaw; g.rotation.x = -0.18;
  g.position.set(o.x, o.y + 2.2, o.z);
  const bladeMat = new THREE.MeshBasicMaterial({ color: 0xfff2c8, opacity: 0, ...AW_ADD });
  const edgeMat = new THREE.MeshBasicMaterial({ color: 0xffa83a, opacity: 0, ...AW_ADD });
  const blade = new THREE.Mesh(swordGeo, bladeMat), edge = new THREE.Mesh(swordGeo, edgeMat);
  edge.scale.set(1.5, 1.02, 2.5);
  g.add(edge, blade);
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: 0xffd27a, opacity: 0, ...AW_ADD }));
  g.add(glow);
  g.scale.setScalar(0.01);
  scene.add(g);
  const kill = () => { scene.remove(g); bladeMat.dispose(); edgeMat.dispose(); glow.material.dispose(); };
  runeCircle(o.x, o.y + 0.12, o.z, Y_AXIS, 6, 0xffd27a, CH + 0.3);
  ultDimSet(0.55); sUltCharge(CH);
  startAct({ id: 'radiant', dur: CH + SW + 0.5, busy: true, moveMul: 0, update: a => a.t < a.dur, pose(Q, a) {
    if (a.t < CH + 0.08) { Q.arx = -3.0; Q.alx = -3.0; Q.wp = 0; Q.hx = -0.35; Q.by = 0.05; Q.cape = 1.6; }
    else { const k = Math.min(1, (a.t - CH - 0.08) / SW); Q.arx = -3.0 + 3.6 * k; Q.alx = Q.arx; Q.brx = 0.5 * k; Q.by = -0.4 * k; Q.llx = 1.1 * k; Q.lrx = -0.8 * k; }
  } });
  addFx({ dispose: kill, update(f, dt) {
    const t = f.t;
    if (t < CH) {
      // 빛이 모여 칼의 모양이 점점 잡혀 간다
      const k = t / CH, s = L * easeOut(k, 1.6);
      g.scale.setScalar(Math.max(0.01, s));
      bladeMat.opacity = 0.15 + 0.65 * k * (0.85 + Math.random() * 0.15);
      edgeMat.opacity = 0.1 + 0.35 * k;
      glow.position.y = 0.5; glow.scale.setScalar(0.5 + k * 0.4); glow.material.opacity = 0.4 * k;
      for (let j = 0; j < 7; j++) {
        const hy = 2.2 + Math.random() * s, px = o.x, py = o.y + hy, pz = o.z;
        const ax = rnd(1), ay = rnd(1), az = rnd(1), an = Math.hypot(ax, ay, az) || 1, rr = 6 + Math.random() * 6, life = 0.35;
        const sx = px + ax / an * rr, sy = py + ay / an * rr, sz = pz + az / an * rr;
        spawnP(GLOW, sx, sy, sz, (px - sx) / life, (py - sy) / life, (pz - sz) / life, life, 0.32, 0.08, Math.random() < 0.5 ? [1, 0.88, 0.55] : [1, 1, 0.92]);
      }
      if ((t * 10 | 0) !== ((t - dt) * 10 | 0)) lightPulse(o.x, o.y + 6, o.z, 3 + k * 6, 0xffd27a, 120);
      shake = Math.max(shake, 0.15 + k * 0.25);
      return true;
    }
    if (!f.flash) {
      // 번쩍 — 한 박자 멈춘다
      f.flash = true; g.scale.setScalar(L); bladeMat.opacity = 1; edgeMat.opacity = 0.7; bladeMat.color.setHex(0xffffff);
      impactFrame(0.09, '#ffffff'); hitstop = Math.max(hitstop, 0.08); sSonic(1.6);
      lightPulse(o.x, o.y + 10, o.z, 16, 0xffffff, 260);
    }
    const ts = t - CH - 0.08;
    if (ts < 0) return true;
    if (ts < SW) { g.rotation.x = -0.18 + (Math.PI / 2 + 0.26) * easeOut(ts / SW, 3); return true; }
    if (!f.hit) {
      f.hit = true; g.rotation.x = Math.PI / 2 + 0.08;
      sSlam(); sBoom(3, 1);
      // 앞으로 줄줄이 콰과과과광
      for (let i = 0; i < 12; i++) later(i * 0.04, () => {
        const d = 3 + i * (L - 3) / 11, x = o.x + dx * d, z = o.z + dz * d, y = standY(x, z, o.y);
        explode(x, y + 0.5, z, 3.6, 2.6, { up: 1.5, down: 1.2, debris: 80, speed: 13, self: false, force: 10, src: { x: o.x, z: o.z } });
        pillar(x, y, z, { r: 2.2, h: 16, dur: 0.35, color: 0xffe3a0 });
        shockwave(x, y + 0.3, z, { r1: 6, dur: 0.3, color: 0xffd27a });
        if (i % 3 === 0) lightPulse(x, y + 2, z, 8, 0xffd27a, 200);
        if (i === 11) ultImpact(x, y, z, 7, 0xffd27a, 3);
      });
      slashMark(o.x + dx * 2, o.y + 0.3, o.z + dz * 2, o.x + dx * L, o.y + 0.3, o.z + dz * L, 6, { up: 5, color: 0xffd27a, core: 0xffffff, dur: 0.9, draw: 0.12 });
      shake = Math.max(shake, 1.4);
      ultDimSet(0);
    }
    const tf = ts - SW;
    bladeMat.opacity = Math.max(0, 1 - tf / 0.45); edgeMat.opacity = bladeMat.opacity * 0.7; glow.material.opacity = bladeMat.opacity * 0.5;
    return tf < 0.45;
  } });
};

// ================= 마법사 — 그라비톤 레퀴엠 =================
// 땅을 한 번 쿵 → 블록들이 사사삭 떠올라 무중력 → 복잡한 마법진이 빠르게 그어짐
// → 떠오른 블록이 하늘 한가운데로 빨려 들어가 구체가 되고 → 그대로 내리꽂혀 대폭발
function magicStrokes() {
  const S = [], TAU = Math.PI * 2;
  const add = (p, s, d, w) => S.push({ p, s, d, w });
  const circ = (r, s, d, w = 3, cx = 0, cy = 0, n = 72) => { const p = []; for (let i = 0; i <= n; i++) { const a = i / n * TAU; p.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); } add(p, s, d, w); };
  const poly = (r, n, k, a0, s, d, w = 2.4) => { const p = []; for (let i = 0; i <= n; i++) { const a = a0 + (i * k % n) / n * TAU; p.push([Math.cos(a) * r, Math.sin(a) * r]); } add(p, s, d, w); };
  const glyph = (cx, cy, sz, s) => { const p = [[cx + rnd(sz), cy + rnd(sz)]]; for (let j = 0; j < 3; j++) p.push([cx + rnd(sz), cy + rnd(sz)]); add(p, s, 0.08, 1.8); };
  circ(0.98, 0, 0.22, 4); circ(0.93, 0.04, 0.22, 2.5);
  for (let i = 0; i < 72; i++) { const a = i / 72 * TAU, r1 = i % 6 ? 0.955 : 0.94; add([[Math.cos(a) * 0.93, Math.sin(a) * 0.93], [Math.cos(a) * r1, Math.sin(a) * r1]], 0.1 + i / 72 * 0.25, 0.05, 2); }
  poly(0.93, 7, 3, -Math.PI / 2, 0.18, 0.28, 2.6);
  circ(0.62, 0.22, 0.2, 3); circ(0.57, 0.26, 0.2, 2);
  for (let i = 0; i < 48; i++) { const a = i / 48 * TAU; glyph(Math.cos(a) * 0.595, Math.sin(a) * 0.595, 0.018, 0.3 + i / 48 * 0.3); }
  for (let i = 0; i < 12; i++) {
    const a = i / 12 * TAU + 0.13, cx = Math.cos(a) * 0.775, cy = Math.sin(a) * 0.775;
    circ(0.075, 0.35 + i * 0.025, 0.12, 2, cx, cy, 28);
    glyph(cx, cy, 0.045, 0.45 + i * 0.025); glyph(cx, cy, 0.045, 0.48 + i * 0.025);
  }
  poly(0.57, 3, 1, -Math.PI / 2, 0.4, 0.2, 2.6); poly(0.57, 3, 1, Math.PI / 2, 0.45, 0.2, 2.6);
  for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; add([[Math.cos(a) * 0.3, Math.sin(a) * 0.3], [Math.cos(a) * 0.57, Math.sin(a) * 0.57]], 0.55 + i * 0.012, 0.1, 1.8); }
  circ(0.3, 0.6, 0.15, 3); circ(0.26, 0.62, 0.15, 1.6);
  poly(0.26, 4, 1, 0, 0.68, 0.12, 2); poly(0.26, 4, 1, Math.PI / 4, 0.7, 0.12, 2);
  circ(0.08, 0.78, 0.1, 3);
  add([[-0.16, 0], [0.16, 0]], 0.82, 0.08, 2); add([[0, -0.16], [0, 0.16]], 0.84, 0.08, 2);
  return S;
}
function magicCircleTex() {
  const W = 1024, cv = document.createElement('canvas'); cv.width = cv.height = W;
  const ctx = cv.getContext('2d'), tex = new THREE.CanvasTexture(cv), S = magicStrokes();
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const X = v => (v * 0.5 + 0.5) * W;
  // P: 0~1 진행도. 획마다 시작 시점이 달라서 여러 곳에서 동시에 빠르게 그어진다
  const draw = P => {
    ctx.clearRect(0, 0, W, W);
    for (const pass of [0, 1]) {
      ctx.strokeStyle = pass ? '#f3ebff' : 'rgba(150,100,255,0.35)';
      for (const st of S) {
        const f = Math.min(1, (P - st.s) / st.d);
        if (f <= 0) continue;
        ctx.lineWidth = st.w * (pass ? 2 : 7);
        const p = st.p, m = f * (p.length - 1), n = Math.floor(m);
        ctx.beginPath(); ctx.moveTo(X(p[0][0]), X(p[0][1]));
        for (let i = 1; i <= n; i++) ctx.lineTo(X(p[i][0]), X(p[i][1]));
        if (n < p.length - 1) { const q = m - n, a = p[n], b = p[n + 1]; ctx.lineTo(X(a[0] + (b[0] - a[0]) * q), X(a[1] + (b[1] - a[1]) * q)); }
        ctx.stroke();
      }
    }
    tex.needsUpdate = true;
  };
  return { tex, draw };
}
const awBoxGeo = new THREE.BoxGeometry(1, 1, 1);
// 하늘에서 내리꽂히는 빛기둥: 위에서 아래로 순식간에 뻗고 → 굵게 번쩍 → 가늘어지며 사라진다
const beamGeo = new THREE.CylinderGeometry(1, 1, 1, 18, 1, true);
function skyBeam(x, y, z, r, color, dur = 0.5, h = 70) {
  const g = new THREE.Group(); g.position.set(x, y, z);
  const outer = new THREE.Mesh(beamGeo, new THREE.MeshBasicMaterial({ color, opacity: 0.55, side: THREE.DoubleSide, ...AW_ADD }));
  const core = new THREE.Mesh(beamGeo, new THREE.MeshBasicMaterial({ color: 0xffffff, opacity: 1, side: THREE.DoubleSide, ...AW_ADD }));
  const base = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color, opacity: 1, ...AW_ADD }));
  base.position.y = 0.5; g.add(outer, core, base); scene.add(g);
  const kill = () => { scene.remove(g); outer.material.dispose(); core.material.dispose(); base.material.dispose(); };
  addFx({ dispose: kill, update(f) {
    const drop = Math.min(1, f.t / 0.07), k = Math.max(0, (f.t - 0.07) / dur);
    if (k >= 1) return false;
    const len = h * drop, w = r * (k < 0.15 ? 1 + k / 0.15 * 0.5 : 1.5 * (1 - (k - 0.15) / 0.85) ** 1.5);
    outer.scale.set(w, len, w); outer.position.y = h - len / 2;
    core.scale.set(w * 0.4, len, w * 0.4); core.position.y = h - len / 2;
    outer.material.opacity = 0.6 * (1 - k * 0.5); core.material.opacity = 1 - k * 0.3;
    base.visible = drop >= 1; base.scale.setScalar(r * 5 * (1 - k * 0.6)); base.material.opacity = 1 - k;
    return true;
  } });
}
SK.graviton = (s) => {
  const c = groundPoint(aim.p, aim.n), R = 14;
  castAct('both', 0.9); castGlow = 1;
  // 1. 쿵
  sSlam(); sBoom(2.5, 0.9); shake = Math.max(shake, 1);
  shockwave(c.x, c.y + 0.2, c.z, { r1: R * 1.3, dur: 0.45, color: 0xc9b0ff });
  groundWave(c.x, c.y, c.z, R * 0.5, 0.4, 0.9);
  lightPulse(c.x, c.y + 2, c.z, R, 0xa070ff, 200);
  ultDimSet(0.45);
  for (const e of enemies) if (!e.dead && Math.hypot(e.pos.x - c.x, e.pos.z - c.z) < R) e.hit(12, new V3(0, 1, 0));
  // 2. 땅 윗면 블록을 뜯어 띄운다
  const cells = [];
  const x0 = Math.floor(c.x - R), x1 = Math.floor(c.x + R), z0 = Math.floor(c.z - R), z1 = Math.floor(c.z + R);
  for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) {
    const d = Math.hypot(x + 0.5 - c.x, z + 0.5 - c.z);
    if (d > R || Math.random() > 0.6) continue;
    const y = topY(x, z) - 1;
    if (Math.abs(y - c.y) > 7 || !breakable(x, y, z)) continue;
    const id = get(x, y, z);
    if (!id || id === BEDROCK) continue;
    cells.push({ x: x + 0.5, y: y + 0.5, z: z + 0.5, d, col: voxelColor(x, y, z, id), h: 3 + Math.random() * 8 + (1 - d / R) * 3,
      ax: rnd(4), ay: rnd(4), az: rnd(4), a: Math.random() * 6.28, sp: 0.6 + Math.random() * 0.8 });
    setV(x, y, z, 0);
    if (cells.length >= 260) break;
  }
  collapse(x0, Math.floor(c.y) - 8, z0, x1, Math.min(H - 1, Math.floor(c.y) + 20), z1, { x: c.x, z: c.z });
  const N = cells.length;
  const im = new THREE.InstancedMesh(awBoxGeo, new THREE.MeshLambertMaterial(), Math.max(1, N));
  im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); im.frustumCulled = false; im.castShadow = true;
  const _c = new THREE.Color();
  cells.forEach((b, i) => im.setColorAt(i, _c.setRGB(b.col[0], b.col[1], b.col[2])));
  im.count = N; scene.add(im);
  // 떠오르는 적 (처음 순간 범위 안에 있던 적)
  const floaters = enemies.filter(e => !e.dead && Math.hypot(e.pos.x - c.x, e.pos.z - c.z) < R).map((e, i) => ({ e, gy: e.pos.y, h: 3 + (i % 3) * 1.4 }));
  // 3. 마법진
  const mc = magicCircleTex();
  const disc = new THREE.Mesh(new THREE.PlaneGeometry(R * 2.3, R * 2.3), new THREE.MeshBasicMaterial({ map: mc.tex, color: 0xd8c4ff, opacity: 1, side: THREE.DoubleSide, ...AW_ADD }));
  disc.rotation.x = -Math.PI / 2; disc.position.set(c.x, c.y + 0.25, c.z);
  const sky = new THREE.Mesh(disc.geometry, disc.material.clone());
  sky.rotation.x = -Math.PI / 2; sky.position.set(c.x, c.y + 11, c.z); sky.scale.setScalar(0.01);
  const core = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: 0xb48cff, opacity: 0, ...AW_ADD }));
  core.position.set(c.x, c.y + 11, c.z);
  scene.add(disc, sky, core);
  const kill = () => { scene.remove(im, disc, sky, core); im.material.dispose(); im.dispose(); disc.geometry.dispose(); disc.material.dispose(); sky.material.dispose(); mc.tex.dispose(); core.material.dispose(); };
  const T_DRAW = [0.25, 1.15], T_STRIKE = 1.55, T_PULL = 1.95, T_BALL = 2.55, T_DROP = 2.8, T_HIT = 3.05, S = R * 1.15;
  const M = new THREE.Matrix4(), Qt = new THREE.Quaternion(), E = new THREE.Euler(), P = new V3(), Sc = new V3(1, 1, 1);
  const ball = new V3(c.x, c.y + 11, c.z);
  sCosmicHum(T_HIT);
  addFx({ dispose: kill, update(f, dt) {
    const t = f.t;
    // 마법진: 빠르게 그어진다 → 하늘에도 하나 더
    if (t >= T_DRAW[0] && t <= T_DRAW[1] + 0.05) mc.draw((t - T_DRAW[0]) / (T_DRAW[1] - T_DRAW[0]));
    disc.rotation.z += dt * 0.25;
    // 마법진이 빛날 때 (빛줄기에 맞으면 번쩍)
    f.fl = Math.max(0, (f.fl || 0) - dt * 2.5);
    disc.material.color.setRGB(0.85 + f.fl * 1.4, 0.77 + f.fl * 1.4, 1 + f.fl);
    // 마법진이 완성되면 작은 원 12개에 빛줄기가 차례로 내리꽂힌다
    if (t >= T_DRAW[1]) {
      const n = Math.min(12, Math.floor((t - T_DRAW[1]) / 0.035) + 1);
      for (f.rb = f.rb || 0; f.rb < n; f.rb++) {
        const a = f.rb / 12 * Math.PI * 2 + 0.13, p = disc.localToWorld(new V3(Math.cos(a) * 0.775 * S, -Math.sin(a) * 0.775 * S, 0));
        skyBeam(p.x, c.y, p.z, 0.9, 0xc9a8ff, 0.4);
        shockwave(p.x, c.y + 0.3, p.z, { r1: 2.4, dur: 0.25, color: 0xe8dcff });
        sparkBurst(p.x, c.y + 0.5, p.z, 8, 9, [0.85, 0.7, 1]);
        f.fl = Math.max(f.fl, 0.5);
        if (f.rb % 3 === 0) sZap();
      }
    }
    // 그리고 한가운데로 거대한 빛기둥이 마법진을 강타
    if (t >= T_STRIKE && !f.strike) {
      f.strike = true; f.fl = 1.6;
      skyBeam(c.x, c.y, c.z, 4.2, 0xd8c4ff, 0.8, 90);
      shockwave(c.x, c.y + 0.4, c.z, { r1: R * 1.6, dur: 0.5, color: 0xf0e8ff });
      shockwave(c.x, c.y + 0.8, c.z, { r1: R * 0.9, dur: 0.3, color: 0xffffff });
      windWall(c.x, c.y, c.z, { r0: 2, r1: R * 1.2, h: 5, dur: 0.5, color: 0xc9a8ff });
      lightPulse(c.x, c.y + 4, c.z, R, 0xe0d0ff, 220);
      for (let k = 0; k < 36; k++) { const a = Math.random() * 6.28, sp = 6 + Math.random() * 10; spawnP(GLOW, c.x, c.y + 1, c.z, Math.cos(a) * sp, 2 + Math.random() * 8, Math.sin(a) * sp, 0.6, 0.35, 0.05, Math.random() < 0.5 ? [0.85, 0.7, 1] : [1, 1, 1]); }
      for (const e of enemies) if (!e.dead && Math.hypot(e.pos.x - c.x, e.pos.z - c.z) < R) e.hit(25, new V3(0, 1, 0));
      impactFrame(0.06, '#f2eaff'); hitstop = Math.max(hitstop, 0.06); shake = Math.max(shake, 0.9);
      sBoom(2.5, 0.9); sCosmicBang();
    }
    if (t > T_DRAW[1]) { const k = easeOut((t - T_DRAW[1]) / 0.35, 3); sky.scale.setScalar(Math.max(0.01, k * 0.55)); sky.rotation.z -= dt * 0.8; }
    // 블록
    const ballY = t < T_DROP ? ball.y : ball.y - (ball.y - c.y - 1) * Math.min(1, ((t - T_DROP) / (T_HIT - T_DROP)) ** 2);
    for (let i = 0; i < N; i++) {
      const b = cells[i], lk = easeOut((t - b.d / R * 0.35) / 0.7, 3);
      let x = b.x, y = b.y + b.h * lk + Math.sin(t * 2 + b.a) * 0.35 * lk, z = b.z;
      if (t > T_PULL) {
        // 하늘 한가운데로 소용돌이치며 빨려 든다
        const k = easeOut((t - T_PULL) / (T_BALL - T_PULL), 2.5), ang = b.a + t * 3 * k, rr = 1.6 + (i % 7) * 0.25;
        const tx = c.x + Math.cos(ang) * rr * (1 - 0.4 * k), ty = ballY + Math.sin(b.a * 3 + t) * rr * 0.6, tz = c.z + Math.sin(ang) * rr * (1 - 0.4 * k);
        x += (tx - x) * k; y += (ty - y) * k; z += (tz - z) * k;
      }
      E.set(b.ax * t * b.sp, b.ay * t * b.sp, b.az * t * b.sp); Qt.setFromEuler(E);
      P.set(x, y, z); Sc.setScalar(t > T_BALL ? Math.max(0.3, 1 - (t - T_BALL) * 1.2) : 1);
      M.compose(P, Qt, Sc); im.setMatrixAt(i, M);
    }
    im.instanceMatrix.needsUpdate = true;
    // 떠오른 적: 무중력으로 둥둥
    if (t < T_HIT) for (const fl of floaters) {
      const e = fl.e;
      if (e.dead) continue;
      let ty = fl.gy + fl.h * easeOut(t / 0.8, 2) + Math.sin(t * 2.4 + fl.h) * 0.3;
      if (t > T_PULL) ty = Math.max(ty, ty + (ballY - 2 - ty) * easeOut((t - T_PULL) / (T_BALL - T_PULL)) * 0.5);
      e.pos.y += (ty - e.pos.y) * Math.min(1, dt * 5); e.vel.set(e.vel.x * 0.9, 0, e.vel.z * 0.9);
      e.onGround = false; e.stun = Math.max(e.stun, 0.25); e.atkT = 0;
    }
    // 떠다니는 보랏빛 가루
    if (t < T_BALL && Math.random() < 0.8) spawnP(GLOW, c.x + rnd(R), c.y + 0.5, c.z + rnd(R), 0, 2 + Math.random() * 3, 0, 1.2, 0.25, 0.05, [0.75, 0.55, 1]);
    // 구체 빛
    if (t > T_PULL && !f.hit) {
      const k = Math.min(1, (t - T_PULL) / (T_BALL - T_PULL));
      core.position.set(c.x, ballY, c.z); core.material.opacity = 0.9 * k; core.scale.setScalar(4 + k * 6 + Math.sin(t * 30) * 0.4);
      if (Math.random() < 0.6) { const a = Math.random() * 6.28, r = 7; spawnP(GLOW, c.x + Math.cos(a) * r, ballY + rnd(4), c.z + Math.sin(a) * r, -Math.cos(a) * r * 2.5, 0, -Math.sin(a) * r * 2.5, 0.4, 0.3, 0.05, [0.8, 0.6, 1]); }
    }
    if (t >= T_HIT && !f.hit) {
      f.hit = true;
      // 4. 내리꽂혀 대폭발
      explode(c.x, c.y + 0.5, c.z, 4.8, 3.2, { up: 1.3, down: 0.8, debris: 300, speed: 16, self: false, force: 14, src: { x: c.x, z: c.z } });
      ultImpact(c.x, c.y, c.z, 9, 0xa070ff, 3);
      shockwave(c.x, c.y + 0.4, c.z, { r1: R * 1.5, dur: 0.5, color: 0xd8c4ff });
      groundWave(c.x, c.y, c.z, R * 0.6, 0.5, 1.2);
      for (const fl of floaters) if (!fl.e.dead) { fl.e.vel.y = -25; fl.e.hit(70, new V3(0, -1, 0)); }
      for (let i = 0; i < N; i += 2) { const b = cells[i], a = Math.random() * 6.28, sp = 8 + Math.random() * 12; spawnDebris(c.x + rnd(2), c.y + 1 + Math.random() * 2, c.z + rnd(2), Math.cos(a) * sp, 6 + Math.random() * 10, Math.sin(a) * sp, b.col, 0.6 + Math.random() * 0.3); }
      im.visible = false; core.material.opacity = 0; f.fl = 1.6;
      skyBeam(c.x, c.y, c.z, 6, 0xb48cff, 0.9, 90);
      sCosmicBang(); shake = Math.max(shake, 1.6); ultDimSet(0);
    }
    if (t > T_HIT) { const k = (t - T_HIT) / 0.6; disc.material.opacity = sky.material.opacity = Math.max(0, 1 - k); return k < 1; }
    return true;
  } });
};

// ================= 거너 — 기갑강림 =================
// 디지털 차원문이 열리고, 위에서부터 훑어 내려가며 거대 이족보행 메카가 구현된다
// → 미사일 일제 사격 → 양팔 캐논 연사 → 가슴 주포 → 다시 차원문 너머로 사라진다
renderer.localClippingEnabled = true;
function gateTex() {
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 512;
  const ctx = cv.getContext('2d');
  const gr = ctx.createLinearGradient(0, 0, 256, 0);
  gr.addColorStop(0, 'rgba(80,220,255,0.9)'); gr.addColorStop(0.12, 'rgba(40,140,255,0.15)'); gr.addColorStop(0.88, 'rgba(40,140,255,0.15)'); gr.addColorStop(1, 'rgba(80,220,255,0.9)');
  ctx.fillStyle = gr; ctx.fillRect(0, 0, 256, 512);
  ctx.strokeStyle = 'rgba(140,240,255,0.55)'; ctx.lineWidth = 2;
  const r = 16, h = r * Math.sqrt(3);
  for (let y = 0, row = 0; y < 540; y += h / 2, row++) for (let x = (row % 2) * r * 1.5; x < 280; x += r * 3) {
    ctx.beginPath();
    for (let k = 0; k <= 6; k++) { const a = k / 6 * Math.PI * 2; ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); }
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(200,255,255,0.8)';
  for (let i = 0; i < 40; i++) ctx.fillRect(Math.random() * 256, Math.random() * 512, 6 + Math.random() * 40, 2);
  ctx.strokeStyle = '#bff8ff'; ctx.lineWidth = 8; ctx.strokeRect(4, 4, 248, 504);
  const tex = new THREE.CanvasTexture(cv); tex.wrapT = THREE.RepeatWrapping;
  return tex;
}
let _gateTex = null;
// 메카: 역관절 다리 · 앞으로 숙인 장갑 몸통 · 낮게 박힌 센서 머리 · 큰 어깨 장갑 · 등 미사일 포드 · 3연장 팔 캐논
// 단위는 블록 (키 약 13칸). 움직일 부위(다리·윗몸·팔·포신)는 각각 그룹
const mechCyl = new THREE.CylinderGeometry(0.5, 0.5, 1, 10), mechPrism = new THREE.CylinderGeometry(0.5, 0.5, 1, 4);
function buildMech(clip) {
  const cp = [clip];
  const armor = new THREE.MeshPhongMaterial({ color: 0x5c6773, specular: 0x8ea2b4, shininess: 55, flatShading: true, clippingPlanes: cp });
  const armor2 = new THREE.MeshPhongMaterial({ color: 0x7d8894, specular: 0x9fb2c4, shininess: 60, flatShading: true, clippingPlanes: cp });
  const frame = new THREE.MeshPhongMaterial({ color: 0x23282f, specular: 0x445566, shininess: 30, flatShading: true, clippingPlanes: cp });
  const hazard = new THREE.MeshPhongMaterial({ color: 0xe08a1e, specular: 0x664422, shininess: 30, flatShading: true, clippingPlanes: cp });
  const glass = new THREE.MeshPhongMaterial({ color: 0x0b2630, emissive: 0x0a4656, specular: 0xffffff, shininess: 120, clippingPlanes: cp });
  const lit = new THREE.MeshBasicMaterial({ color: 0x5ff2ff, clippingPlanes: cp });
  const mats = [armor, armor2, frame, hazard, glass, lit];
  const part = (par, m, sx, sy, sz, x, y, z, rx = 0, ry = 0, rz = 0, geo = awBoxGeo) => {
    const b = new THREE.Mesh(geo, m); b.scale.set(sx, sy, sz); b.position.set(x, y, z); b.rotation.set(rx, ry, rz); par.add(b); return b;
  };
  // a→b를 잇는 막대 (팔다리·피스톤)
  const limb = (par, m, a, b, w, d) => {
    const v = new V3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), L = v.length();
    const o = new THREE.Mesh(awBoxGeo, m); o.position.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
    o.quaternion.setFromUnitVectors(Y_AXIS, v.normalize()); o.scale.set(w, L, d); par.add(o); return o;
  };
  const g = new THREE.Group(), body = new THREE.Group(), lower = new THREE.Group(), upper = new THREE.Group();
  g.add(body); body.add(lower, upper);
  // ---- 다리 (역관절): 골반 → 앞으로 꺾인 무릎 → 뒤로 꺾인 발목 → 세 갈래 발가락 ----
  for (const s of [-1, 1]) {
    const hx = s * 2.1, hip = [hx, 7.0, 0], knee = [hx * 1.1, 4.6, 1.7], ank = [hx * 1.05, 1.5, -0.9];
    part(lower, frame, 1.3, 1.3, 1.3, hip[0], hip[1], hip[2], 0, 0, Math.PI / 2, mechCyl);
    limb(lower, armor, hip, knee, 1.7, 1.9);
    part(lower, armor2, 1.9, 1.5, 0.5, (hip[0] + knee[0]) / 2, (hip[1] + knee[1]) / 2 + 0.2, (hip[2] + knee[2]) / 2 + 0.9, -0.75);  // 허벅지 앞 장갑
    part(lower, frame, 1.25, 1.25, 1.25, knee[0], knee[1], knee[2], 0, 0, Math.PI / 2, mechCyl);
    part(lower, hazard, 1.3, 0.35, 0.9, knee[0], knee[1] + 0.2, knee[2] + 0.55, -0.3);
    limb(lower, armor, knee, ank, 1.25, 1.5);
    limb(lower, frame, [knee[0] + s * 0.75, knee[1] - 0.3, knee[2] - 0.5], [ank[0] + s * 0.75, ank[1] + 0.9, ank[2] + 0.2], 0.3, 0.3);  // 피스톤
    part(lower, frame, 1.0, 1.0, 1.0, ank[0], ank[1], ank[2], 0, 0, Math.PI / 2, mechCyl);
    part(lower, armor, 1.7, 0.7, 1.4, ank[0], 0.5, ank[2] + 0.1);
    for (const tx of [-0.6, 0, 0.6]) part(lower, armor2, 0.45, 0.45, 2.0, ank[0] + tx, 0.25, ank[2] + 1.6, 0.08, tx * 0.35);
    part(lower, armor2, 0.5, 0.45, 1.3, ank[0], 0.25, ank[2] - 1.0);
    part(lower, lit, 0.12, 1.6, 0.12, knee[0] - s * 0.9, (knee[1] + hip[1]) / 2, (knee[2] + hip[2]) / 2 + 0.2, -0.75);
  }
  part(lower, frame, 3.6, 1.2, 2.4, 0, 7.0, -0.1);
  // ---- 윗몸: 앞으로 살짝 숙인 장갑 몸통 ----
  upper.position.y = 7.6; upper.rotation.x = 0.12;
  const U = (m, sx, sy, sz, x, y, z, rx, ry, rz, geo) => part(upper, m, sx, sy, sz, x, y - 7.6, z, rx, ry, rz, geo);
  U(frame, 2.4, 1.6, 2.0, 0, 8.3, -0.1);                  // 허리
  U(armor, 6.0, 3.0, 3.8, 0, 10.1, 0.1);                  // 가슴
  U(armor2, 5.2, 1.4, 1.2, 0, 11.0, 2.0, -0.5);           // 위쪽 경사 장갑
  U(armor, 4.6, 1.6, 1.0, 0, 9.3, 2.05, 0.35);            // 아래쪽 경사 장갑
  U(glass, 2.6, 0.9, 0.3, 0, 10.4, 2.12, -0.15);          // 조종석 창
  U(hazard, 6.05, 0.35, 3.85, 0, 8.75, 0.1);              // 노란 띠
  for (let k = 0; k < 4; k++) U(frame, 0.12, 1.4, 1.6, (k < 2 ? -1 : 1) * (2.4 + (k % 2) * 0.3), 10.0, 0.4);  // 옆구리 통풍구
  U(frame, 2.0, 2.0, 1.4, 0, 10.2, -2.3, Math.PI / 2, 0, 0, mechCyl);   // 등 반응로
  U(lit, 1.5, 0.3, 1.5, 0, 10.2, -3.05, Math.PI / 2, 0, 0, mechCyl);
  // 머리: 몸통 앞에 낮게 박힌 센서
  U(frame, 1.2, 0.6, 1.0, 0, 11.6, 1.2);
  U(armor2, 1.9, 0.9, 1.6, 0, 12.0, 1.5, 0, Math.PI / 4, 0, mechPrism);
  U(lit, 1.4, 0.16, 0.1, 0, 12.0, 2.3);
  U(frame, 0.1, 1.8, 0.1, 0.7, 12.8, 0.9, -0.3);
  // 가슴 주포 (가운데 원통)
  const coreM = U(lit, 1.2, 0.3, 1.2, 0, 9.6, 2.35, Math.PI / 2, 0, 0, mechCyl);
  U(frame, 1.7, 0.5, 1.7, 0, 9.6, 2.2, Math.PI / 2, 0, 0, mechCyl);
  // 등 미사일 포드 (위로 살짝 들림), 구멍 3×2
  const pods = [];
  for (const s of [-1, 1]) {
    const pod = new THREE.Group(); pod.position.set(s * 2.0, 12.3 - 7.6, -1.2); pod.rotation.x = -0.45; upper.add(pod);
    part(pod, armor, 2.0, 1.4, 2.4, 0, 0, 0);
    part(pod, hazard, 2.05, 0.3, 0.3, 0, 0.55, 1.1);
    for (let k = 0; k < 6; k++) part(pod, frame, 0.42, 0.42, 0.1, ((k % 3) - 1) * 0.6, (k < 3 ? 0.25 : -0.3), 1.22);
    const muzzle = new THREE.Object3D(); muzzle.position.set(0, 0, 1.5); pod.add(muzzle);
    pods.push(muzzle);
  }
  // ---- 팔: 큰 어깨 장갑 → 위팔 → 팔꿈치 → 3연장 캐논 ----
  const muzzles = [], barrels = [];
  for (const s of [-1, 1]) {
    const sh = new THREE.Group(); sh.position.set(s * 3.9, 10.3 - 7.6, 0); upper.add(sh);
    part(sh, frame, 1.4, 1.4, 1.4, 0, 0, 0, 0, 0, Math.PI / 2, mechCyl);
    part(sh, armor2, 2.4, 1.8, 3.0, s * 0.5, 0.8, 0, 0, 0, -s * 0.28);           // 어깨 장갑
    part(sh, hazard, 2.45, 0.3, 3.05, s * 0.55, 1.5, 0, 0, 0, -s * 0.28);
    limb(sh, armor, [s * 0.3, -0.3, 0], [s * 0.4, -2.4, 0.4], 1.1, 1.2);
    part(sh, frame, 1.0, 1.0, 1.0, s * 0.4, -2.5, 0.4, 0, 0, Math.PI / 2, mechCyl);
    const gun = new THREE.Group(); gun.position.set(s * 0.4, -2.6, 0.6); sh.add(gun);
    part(gun, armor, 1.5, 1.4, 3.2, 0, 0, 1.3);
    part(gun, hazard, 1.55, 0.3, 0.6, 0, 0.55, 2.4);
    const br = new THREE.Group(); br.position.z = 2.9; gun.add(br);
    for (let k = 0; k < 3; k++) { const a = k / 3 * Math.PI * 2; part(br, frame, 0.34, 2.4, 0.34, Math.cos(a) * 0.32, Math.sin(a) * 0.32, 1.2, Math.PI / 2, 0, 0, mechCyl); }
    part(br, lit, 0.5, 0.1, 0.5, 0, 0, 2.42, Math.PI / 2, 0, 0, mechCyl);
    const muzzle = new THREE.Object3D(); muzzle.position.z = 2.6; br.add(muzzle);
    muzzles.push(muzzle); barrels.push(br);
  }
  g.traverse(o => { if (o.isMesh) o.castShadow = false; });
  return { g, body, lower, upper, mats, coreM, pods, muzzles, barrels };
}
const missileGeo = new THREE.BoxGeometry(0.35, 0.35, 1.1), missileMat = new THREE.MeshBasicMaterial({ color: 0xffd27a });
function mechMissile(from, target, lockE, delay) {
  later(delay, () => {
    const m = new THREE.Mesh(missileGeo, missileMat); scene.add(m);
    const p0 = from.clone(), p1 = from.clone().add(new V3(rnd(6), 9 + Math.random() * 5, rnd(6))), p2 = target.clone(), DUR = 0.55 + Math.random() * 0.2;
    const prev = new V3().copy(p0);
    sLaunch();
    addFx({ dispose: () => scene.remove(m), update(f, dt) {
      if (lockE && !lockE.dead) p2.set(lockE.pos.x, lockE.pos.y + 0.8, lockE.pos.z);
      const k = Math.min(1, f.t / DUR), u = 1 - k;
      m.position.set(u * u * p0.x + 2 * u * k * p1.x + k * k * p2.x, u * u * p0.y + 2 * u * k * p1.y + k * k * p2.y, u * u * p0.z + 2 * u * k * p1.z + k * k * p2.z);
      m.lookAt(m.position.x * 2 - prev.x, m.position.y * 2 - prev.y, m.position.z * 2 - prev.z); prev.copy(m.position);
      spawnP(SMOKE, m.position.x, m.position.y, m.position.z, rnd(0.5), 0.3, rnd(0.5), 0.5, 0.35, 0.9, [0.85, 0.85, 0.88]);
      if (k >= 1) {
        scene.remove(m);
        explode(p2.x, p2.y, p2.z, 2.6, 1.7, { up: 1.2, debris: 40, speed: 11, self: false, force: 4, src: { x: p0.x, z: p0.z } });
        sparkBurst(p2.x, p2.y, p2.z, 10, 10, [1, 0.8, 0.4]);
        return false;
      }
      return true;
    } });
  });
}
SK.mecha = () => {
  const c = groundPoint(aim.p, aim.n), { yaw } = awDir();
  castAct('raise', 0.6); sRadio();
  const H0 = c.y, TOPY = H0 + 14.2;
  const clip = new THREE.Plane(new V3(0, 1, 0), -(TOPY + 1));  // y >= 평면 높이만 보인다 (위에서부터 드러남)
  const M = buildMech(clip);
  M.g.position.set(c.x, H0, c.z); M.g.rotation.y = yaw;
  scene.add(M.g);
  // 차원문
  if (!_gateTex) _gateTex = gateTex();
  const gateMat = new THREE.MeshBasicMaterial({ map: _gateTex, color: 0x9ff4ff, opacity: 0.9, side: THREE.DoubleSide, ...AW_ADD });
  const gate = new THREE.Mesh(new THREE.PlaneGeometry(12, 16), gateMat);
  gate.position.set(c.x - Math.sin(yaw) * 1.2, H0 + 8, c.z - Math.cos(yaw) * 1.2); gate.rotation.y = yaw; gate.scale.set(0.01, 1, 1);
  const scan = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color: 0x8ff6ff, opacity: 0.9, side: THREE.DoubleSide, ...AW_ADD }));
  scan.rotation.x = -Math.PI / 2; scan.scale.set(11, 7, 1); scan.visible = false;
  scene.add(gate, scan);
  const kill = () => { scene.remove(M.g, gate, scan); M.mats.forEach(m => m.dispose()); gate.geometry.dispose(); gateMat.dispose(); scan.geometry.dispose(); scan.material.dispose(); };
  const T_OPEN = 0.45, T_BUILT = 1.35, T_MIS = 1.7, T_GUN = 3.2, T_BEAM = 4.3, T_FIRE = 4.75, T_END = 5.4, T_GONE = 6.2;
  const worldOf = (x, y, z) => M.upper.localToWorld(new V3(x, y, z));
  const wp = o => o.getWorldPosition(new V3());
  const coreP = () => wp(M.coreM).add(new V3(Math.sin(aimYaw) * 0.4, 0, Math.cos(aimYaw) * 0.4));
  let aimYaw = yaw;
  addFx({ dispose: kill, update(f, dt) {
    const t = f.t;
    // 차원문 열림 / 닫힘
    const open = t < T_OPEN ? easeOut(t / T_OPEN, 3) : t < T_BUILT + 0.2 ? 1 : t < T_END ? Math.max(0, 1 - (t - T_BUILT - 0.2) / 0.25) : t < T_END + 0.25 ? (t - T_END) / 0.25 : Math.max(0, 1 - (t - T_GONE + 0.3) / 0.3);
    gate.scale.x = Math.max(0.01, open); gate.visible = open > 0.02;
    gateMat.opacity = 0.7 + Math.random() * 0.3;
    _gateTex.offset.y = (t * 0.8) % 1;
    // 위에서부터 훑어 내려가며 구현 (끝날 땐 아래에서 위로 지워진다)
    let cy = TOPY + 1;
    if (t >= T_OPEN && t < T_BUILT) cy = TOPY - (TOPY - H0 + 0.5) * ((t - T_OPEN) / (T_BUILT - T_OPEN));
    else if (t >= T_BUILT && t < T_END + 0.15) cy = H0 - 1;
    else if (t >= T_END + 0.15) cy = H0 - 0.5 + (TOPY - H0 + 1.5) * Math.min(1, (t - T_END - 0.15) / 0.55);
    clip.constant = -cy;
    scan.visible = (t >= T_OPEN && t < T_BUILT) || (t >= T_END + 0.15 && t < T_END + 0.7);
    if (scan.visible) {
      scan.position.set(c.x, cy, c.z); scan.rotation.z = yaw;
      if (Math.random() < 0.9) spawnP(GLOW, c.x + rnd(4), cy, c.z + rnd(3), rnd(3), rnd(1), rnd(3), 0.3, 0.2, 0.04, [0.55, 0.95, 1]);
    }
    if (t >= T_BUILT && !f.land) {
      f.land = true; sSlam(); shake = Math.max(shake, 0.9);
      shockwave(c.x, H0 + 0.3, c.z, { r1: 10, dur: 0.4, color: 0x9ff4ff });
      dustRing(c.x, H0, c.z, 24, 6, 14, [0.7, 0.7, 0.72], 3);
      lightPulse(c.x, H0 + 6, c.z, 10, 0x6ff0ff, 200);
    }
    // 윗몸이 표적 쪽으로 돈다
    const tgt = t > T_BUILT ? nearestAlive(c.x, c.z, 34) : null;
    if (tgt) aimYaw = Math.atan2(tgt.pos.x - c.x, tgt.pos.z - c.z);
    M.upper.rotation.y += ((((aimYaw - yaw - M.upper.rotation.y) + Math.PI * 3) % (Math.PI * 2)) - Math.PI) * Math.min(1, dt * 6);
    const land = f.land ? Math.max(0, 1 - (t - T_BUILT) / 0.45) : 0;
    M.body.position.y = -Math.sin(land * Math.PI) * 0.9 + Math.sin(t * 2.2) * 0.08;
    for (const b of M.barrels) b.position.z += (2.9 - b.position.z) * Math.min(1, dt * 14);
    M.g.updateMatrixWorld(true);
    // 1) 어깨 미사일 일제 사격
    if (t >= T_MIS && !f.mis) {
      f.mis = true;
      const list = enemies.filter(e => !e.dead && Math.hypot(e.pos.x - c.x, e.pos.z - c.z) < 30);
      for (let k = 0; k < 20; k++) {
        const from = wp(M.pods[k % 2]);
        const e = list.length ? list[k % list.length] : null;
        const a = Math.random() * 6.28, r = 4 + Math.random() * 12;
        const p = e ? new V3(e.pos.x, e.pos.y + 0.8, e.pos.z) : new V3(c.x + Math.cos(a) * r, 0, c.z + Math.sin(a) * r);
        if (!e) p.y = standY(p.x, p.z, H0) + 0.3;
        mechMissile(from, p, e, k * 0.06);
      }
    }
    // 2) 양팔 캐논 연사
    if (t >= T_GUN && t < T_BEAM) {
      f.gn = (f.gn || 0) + dt;
      if (f.gn > 0.075) {
        f.gn = 0; f.side = -(f.side || 1);
        const si = f.side > 0 ? 1 : 0, from = wp(M.muzzles[si]), e = tgt;
        M.barrels[si].position.z = 2.2;
        const to = e ? new V3(e.pos.x + rnd(1.5), e.pos.y + 0.6, e.pos.z + rnd(1.5)) : worldOf(f.side * 3.8 + rnd(3), 0, 22 + rnd(4));
        if (!e) to.y = standY(to.x, to.z, H0) + 0.3;
        tracer(from, to, 0x8ff6ff, 0.35, 0.08); sGun();
        explode(to.x, to.y, to.z, 1.9, 1.4, { kind: 'hit', debris: 14, speed: 9, self: false, force: 3, src: { x: c.x, z: c.z } });
        spawnP(GLOW, from.x, from.y, from.z, 0, 0, 0, 0.08, 1.2, 0.2, [0.6, 1, 1]);
      }
    }
    // 3) 가슴 주포: 모으고 → 쏜다
    if (t >= T_BEAM && t < T_FIRE) {
      const k = (t - T_BEAM) / (T_FIRE - T_BEAM), cp = coreP();
      M.coreM.scale.set(1.2 + k * 1.3, 0.3, 1.2 + k * 1.3);
      for (let j = 0; j < 4; j++) { const v = new V3(rnd(1), rnd(1), rnd(1)).normalize().multiplyScalar(5); spawnP(GLOW, cp.x + v.x, cp.y + v.y, cp.z + v.z, -v.x / 0.25, -v.y / 0.25, -v.z / 0.25, 0.25, 0.3, 0.05, [0.6, 1, 1]); }
      if (!f.chg) { f.chg = true; sBzCharge(1); }
    }
    if (t >= T_FIRE && !f.beam) {
      f.beam = true; sBzFire(1); M.coreM.scale.set(1.2, 0.3, 1.2);
      const cp = coreP(), dx = Math.sin(aimYaw), dz = Math.cos(aimYaw);
      const L = 34, end = new V3(c.x + dx * L, H0, c.z + dz * L); end.y = standY(end.x, end.z, H0) + 0.3;
      tracer(cp, end, 0xbff8ff, 2.4, 0.5); tracer(cp, end, 0xffffff, 0.9, 0.5);
      for (let i = 0; i < 11; i++) later(i * 0.035, () => {
        const d = 5 + i * (L - 5) / 10, x = c.x + dx * d, z = c.z + dz * d, y = standY(x, z, H0);
        explode(x, y + 0.4, z, 3.2, 2.4, { up: 1.4, debris: 70, speed: 13, self: false, force: 8, src: { x: c.x, z: c.z } });
        pillar(x, y, z, { r: 1.6, h: 10, dur: 0.3, color: 0x9ff4ff });
        if (i === 10) ultImpact(x, y, z, 6, 0x6ff0ff, 2);
      });
      shake = Math.max(shake, 1.2); impactFrame(0.05, '#dffcff');
    }
    if (t >= T_END && !f.bye) { f.bye = true; sZap(); }
    if (t >= T_GONE) { kill(); return false; }
    return true;
  } });
};

// ================= 도적 — 천붕(天崩) =================
// 자세를 잡고 → 한 줄기 빛만 남기고 반대편에 서 있다 → 시간이 멈춘 듯한 정적
// → 칼을 거두는 순간 그 선을 따라 땅이 통째로 갈라지며 무너진다
SK.heavenfall = () => {
  const { yaw, dx, dz } = awDir(), a = pl.pos.clone(), L = 26;
  let ex = a.x + dx * L, ez = a.z + dz * L;
  const b = new V3(ex, standY(ex, ez, a.y), ez);
  const T_GO = 0.55, T_SHEATHE = 1.25, T_SPLIT = 1.4;
  ultDimSet(0.75); sUltCharge(T_GO);
  let victims = [];
  startAct({ id: 'heavenfall', dur: T_SPLIT + 0.6, busy: true, scripted: true, moveMul: 0, update(st, dt) {
    const t = st.t, p = pl.pos;
    if (t < T_GO) {
      // 핏빛 기운이 칼끝으로 모인다
      for (let j = 0; j < 4; j++) { const v = new V3(rnd(1), Math.random(), rnd(1)).normalize().multiplyScalar(5); spawnP(GLOW, p.x + v.x, p.y + 1 + v.y, p.z + v.z, -v.x / 0.3, -v.y / 0.3, -v.z / 0.3, 0.3, 0.3, 0.05, Math.random() < 0.7 ? [1, 0.12, 0.18] : [1, 1, 1]); }
      return true;
    }
    if (!st.go) {
      st.go = true;
      // 한 줄기 빛만 남기고 반대편에 서 있다
      for (let k = 0; k < 6; k++) { const q = k / 6; afterimage(a.x + (b.x - a.x) * q, a.y + (b.y - a.y) * q, a.z + (b.z - a.z) * q, yaw, 0xff2a3a, 0.5); }
      standAt(b.x, b.z); pl.yaw = yaw;
      slashMark(a.x, a.y + 1, a.z, b.x, b.y + 1, b.z, 0.12, { color: 0xffffff, core: 0xffffff, dur: 1.0, draw: 0.04 });
      sSonic(1.4); impactFrame(0.05, '#000000');
      // 선 위의 적은 시간이 멈춘 듯 굳는다
      for (const e of enemies) {
        if (e.dead) continue;
        const rx = e.pos.x - a.x, rz = e.pos.z - a.z, along = rx * dx + rz * dz, side = Math.abs(rx * dz - rz * dx);
        if (along > -2 && along < L + 2 && side < 6) { victims.push(e); e.stun = Math.max(e.stun, 1.2); e.atkT = 0; e.vel.set(0, 0, 0); e.flash = 0.1; }
      }
      shake = Math.max(shake, 0.4);
    }
    if (t >= T_SHEATHE && !st.click) { st.click = true; sClick(); }
    if (t >= T_SPLIT && !st.split) {
      st.split = true;
      impactFrame(0.1, '#ffffff'); hitstop = Math.max(hitstop, 0.1);
      slashMark(a.x - dx * 3, a.y + 0.5, a.z - dz * 3, b.x + dx * 3, b.y + 0.5, b.z + dz * 3, 5, { up: 14, color: 0xff2a3a, core: 0xffffff, dur: 0.9, draw: 0.06 });
      sCosmicBang(); sBoom(3, 1);
      // 선을 따라 땅이 통째로 갈라진다 (잠깐 더 깊이 파이게)
      digDeep = 4;
      const NS = 14;
      for (let i = 0; i <= NS; i++) later(i * 0.025, () => {
        const q = i / NS, x = a.x + (b.x - a.x) * q, z = a.z + (b.z - a.z) * q, y = standY(x, z, a.y);
        explode(x, y - 1, z, 2.7, 3.6, { up: 1.5, down: 2.0, debris: 50, speed: 15, self: false, force: 6, src: { x, z } });
        if (i % 2 === 0) pillar(x, y, z, { r: 1.2, h: 14, dur: 0.3, color: 0xff3348 });
      });
      // 갈라진 금이 양옆으로 번진다
      for (let k = 0; k < 12; k++) {
        const q = Math.random(), x = a.x + (b.x - a.x) * q, z = a.z + (b.z - a.z) * q, s = k % 2 ? 1 : -1, len = 5 + Math.random() * 6, tw = rnd(0.5);
        const cx = -dz * s + dx * tw, cz = dx * s + dz * tw;
        slashMark(x, a.y + 0.3, z, x + cx * len, a.y + 0.3, z + cz * len, 0.6, { color: 0xff2a3a, core: 0xffd6d6, dur: 0.8, draw: 0.1 });
      }
      for (const e of victims) if (!e.dead) e.hit(160, new V3(0, 1, 0));
      const mx = (a.x + b.x) / 2, mz = (a.z + b.z) / 2;
      groundWave(mx, a.y, mz, 12, 0.6, 1.6);
      ultImpact(mx, a.y, mz, 8, 0xff2a3a, 3);
      shockwave(mx, a.y + 0.4, mz, { r1: 26, dur: 0.6, color: 0xff6a78 });
      shake = Math.max(shake, 1.8);
      later(NS * 0.025 + 0.15, () => {
        digDeep = 0;
        collapse(Math.floor(Math.min(a.x, b.x)) - 6, Math.max(1, Math.floor(a.y) - 10), Math.floor(Math.min(a.z, b.z)) - 6, Math.floor(Math.max(a.x, b.x)) + 6, Math.min(H - 1, Math.floor(a.y) + 25), Math.floor(Math.max(a.z, b.z)) + 6, { x: (a.x + b.x) / 2, z: (a.z + b.z) / 2 });
      });
      ultDimSet(0);
    }
    return t < st.dur;
  }, pose(Q, st) {
    const t = st.t;
    if (t < T_GO) { Q.by = -0.4; Q.brx = 0.6; Q.arx = 0.3; Q.arz = 0.9; Q.alx = 0.3; Q.wp = 1.5; Q.llx = 1.1; Q.lrx = -0.8; Q.cape = 1.2; }
    else if (t < T_SHEATHE) { Q.by = -0.3; Q.brx = 0.4; Q.arx = 0.5; Q.arz = -1.2; Q.alx = 0.6; Q.wp = 1.5; Q.llx = 0.8; Q.lrx = -0.6; Q.cape = 1.8; }
    else { Q.arx = 0.2; Q.arz = 0.2; Q.alx = 0.2; Q.wp = 0; Q.hx = -0.2; }
  }, end() { ultDimSet(0); } });
};
