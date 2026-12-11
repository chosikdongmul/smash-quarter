'use strict';
// 적: 종류 정의, 만들기·맞기·죽기, 그리기(InstancedMesh 하나로 전부), 궁수 화살.
// 움직임과 공격 판단은 src/ai/enemy-ai.js
// 적은 combat/damage.js의 addCombatant로 등록되어, 기술의 explode()가 알아서 피해를 준다.

// 부위: [가로, 높이, 깊이, x, y(중심), z, 색, 움직임]  움직임: L/R 다리, W 무기(공격 때 앞으로)
// 모든 좌표는 발 위치 기준, +z가 앞
const ETYPES = {
  soldier: {
    name: '병사', hp: 30, r: 0.32, h: 1.7, speed: 4.4, mass: 1, reach: 1.6, dmg: 5, cd: 1.3, windup: 0.4, kb: 6,
    parts: [
      [0.22, 0.62, 0.24, -0.13, 0.31, 0, 0x4a3426, 'L'], [0.22, 0.62, 0.24, 0.13, 0.31, 0, 0x4a3426, 'R'],
      [0.56, 0.62, 0.32, 0, 0.93, 0, 0x8c2424],
      [0.4, 0.4, 0.4, 0, 1.44, 0, 0xf3c89c],
      [0.46, 0.14, 0.46, 0, 1.66, 0, 0x8f98a3],
      [0.09, 0.09, 1.0, 0.36, 0.95, 0.38, 0xd2d8e0, 'W'],
    ],
  },
  archer: {
    name: '궁수', hp: 18, r: 0.3, h: 1.7, speed: 3.8, mass: 0.8, ranged: true, range: 18, keep: 9, dmg: 4, cd: 2.6, windup: 0.6, kb: 4,
    parts: [
      [0.2, 0.62, 0.22, -0.12, 0.31, 0, 0x3d3020, 'L'], [0.2, 0.62, 0.22, 0.12, 0.31, 0, 0x3d3020, 'R'],
      [0.5, 0.62, 0.3, 0, 0.93, 0, 0x3f6b2f],
      [0.38, 0.38, 0.38, 0, 1.43, 0, 0xf3c89c],
      [0.44, 0.2, 0.44, 0, 1.62, -0.02, 0x2f5224],
      [0.08, 1.0, 0.08, -0.34, 1.0, 0.25, 0x7a5230, 'W'],
    ],
  },
  brute: {
    name: '방패병', hp: 150, r: 0.55, h: 2.5, speed: 2.6, mass: 3, reach: 2.3, dmg: 12, cd: 2.0, windup: 0.7, kb: 12, shield: true, breaker: true,
    parts: [
      [0.36, 0.9, 0.38, -0.22, 0.45, 0, 0x3a3f48, 'L'], [0.36, 0.9, 0.38, 0.22, 0.45, 0, 0x3a3f48, 'R'],
      [0.92, 0.9, 0.56, 0, 1.35, 0, 0x5a626e],
      [0.54, 0.54, 0.54, 0, 2.07, 0, 0x6e7884],
      [0.6, 0.1, 0.1, 0, 2.1, 0.27, 0x1a1c22],
      [1.1, 1.4, 0.14, -0.1, 1.25, 0.5, 0x7a5a32],
      [0.18, 0.18, 1.2, 0.6, 1.3, 0.3, 0x2b2b2b, 'W'],
    ],
  },
};
for (const k in ETYPES) ETYPES[k].cols = ETYPES[k].parts.map(p => { const c = new THREE.Color(p[6]); return [c.r, c.g, c.b]; });

const MAX_E = 160, MAX_PARTS = 7;
const enemies = [];
const eMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshLambertMaterial(), MAX_E * MAX_PARTS);
eMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
eMesh.setColorAt(0, new THREE.Color(1, 1, 1));
eMesh.castShadow = true;
eMesh.frustumCulled = false;
eMesh.count = 0;
scene.add(eMesh);
// 지형에 가려진 적은 붉은 실루엣으로 보인다 (모양·위치는 eMesh와 같은 버퍼를 쓴다)
// 실루엣을 먼저(1), 적 본체를 나중에(2) 그려야 적 자기 몸이 실루엣을 가리지 않는다
const eSil = new THREE.InstancedMesh(eMesh.geometry, new THREE.MeshBasicMaterial({ color: 0xff4a4a, opacity: 0.55, depthWrite: false, depthFunc: THREE.GreaterDepth, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor }), MAX_E * MAX_PARTS);
eSil.instanceMatrix = eMesh.instanceMatrix;
eSil.frustumCulled = false; eSil.count = 0; eSil.renderOrder = 1; eMesh.renderOrder = 2;
scene.add(eSil);
// 화면 밖 적: 화면 가장자리에 방향 화살표
const edgeLayer = document.createElement('div');
edgeLayer.id = 'edgemarks';
document.body.appendChild(edgeLayer);
const edgeMarks = [];
for (let i = 0; i < 10; i++) { const el = document.createElement('i'); el.style.display = 'none'; edgeLayer.appendChild(el); edgeMarks.push(el); }
const _edge = new V3();
function updateEdgeMarks() {
  const W = innerWidth, Hh = innerHeight, M = 34, list = [];
  for (const e of enemies) {
    if (e.dead) continue;
    _edge.set(e.pos.x, e.pos.y + e.T.h * 0.6, e.pos.z).project(camera);
    const behind = _edge.z > 1;
    let x = _edge.x, y = _edge.y;
    if (behind) { x = -x; y = -y; }
    if (!behind && Math.abs(x) <= 1 && Math.abs(y) <= 1) continue;
    list.push([Math.hypot(e.pos.x - pl.pos.x, e.pos.z - pl.pos.z), x, y]);
  }
  list.sort((a, b) => a[0] - b[0]);
  for (let i = 0; i < edgeMarks.length; i++) {
    const el = edgeMarks[i], m = list[i];
    if (!m) { el.style.display = 'none'; continue; }
    // 화면 가운데에서 그 방향으로 쭉 가다 가장자리에 닿는 곳
    let x = m[1], y = m[2];
    const k = 1 / Math.max(Math.abs(x), Math.abs(y), 1e-3);
    x *= k; y *= k;
    const px = (x * 0.5 + 0.5) * W, py = (-y * 0.5 + 0.5) * Hh;
    el.style.display = 'block';
    el.style.transform = `translate(${Math.min(W - M, Math.max(M, px))}px, ${Math.min(Hh - M, Math.max(M, py))}px) rotate(${Math.atan2(x, y)}rad)`;
    el.style.opacity = Math.max(0.35, 1 - m[0] / 70);
  }
}
let enemyKills = 0;
// 늦게 터지는 기술: 시전 때 겨눈 자리 근처의 적을 기억해 두고, 터질 때까지 그 적을 따라간다
function lockNear(p, R) {
  let best = null, bd = R;
  for (const e of enemies) {
    if (e.dead) continue;
    const d = Math.hypot(e.pos.x - p.x, e.pos.z - p.z);
    if (d < bd) { bd = d; best = e; }
  }
  return best;
}
// p(땅 위 점)를 잠근 적 쪽으로 초당 sp만큼 옮긴다. 적이 죽었으면 false
function followLock(e, p, dt, sp = 30) {
  if (!e || e.dead) return false;
  const dx = e.pos.x - p.x, dz = e.pos.z - p.z, d = Math.hypot(dx, dz), m = Math.min(d, sp * dt);
  if (d > 1e-3) { p.x += dx / d * m; p.z += dz / d * m; }
  if (e.onGround) p.y += (e.pos.y - p.y) * Math.min(1, dt * 8);
  return true;
}
// 얼어붙은 적을 감싸는 얼음 덩어리 (InstancedMesh 하나)
const iceShell = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshLambertMaterial({ color: 0xcdeeff, emissive: 0x2a6a90, transparent: true, opacity: 0.55, depthWrite: false }), MAX_E);
iceShell.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
iceShell.frustumCulled = false; iceShell.count = 0; iceShell.renderOrder = 3;
scene.add(iceShell);
// 빙결: t초 동안 꼼짝 못 함 (공격도 끊김). 맞으면 그대로, 풀리거나 깨지면 얼음 조각이 튄다
function freezeEnemy(e, t) {
  if (e.dead) return;
  if (!(e.frozen > 0)) sparkBurst(e.pos.x, e.pos.y + e.T.h * 0.5, e.pos.z, 8, 6, [0.72, 0.9, 1]);
  e.frozen = Math.max(e.frozen || 0, t); e.atkT = 0; e.vel.x = e.vel.z = 0;
}
function iceBurst(e) {
  const p = e.pos, h = e.T.h;
  for (let k = 0; k < 10; k++) spawnDebris(p.x + rnd(e.r), p.y + Math.random() * h, p.z + rnd(e.r), rnd(6), 2 + Math.random() * 5, rnd(6), [0.75, 0.9, 1], 0.15 + Math.random() * 0.2, null, 1.5);
  sparkBurst(p.x, p.y + h * 0.5, p.z, 10, 9, [0.72, 0.9, 1]);
}
// 얼음째 깨뜨린다: 얼음 조각 + 피해
function shatterFrozen(e, dmg) {
  if (e.dead || !(e.frozen > 0)) return;
  e.frozen = 0; iceBurst(e);
  e.hit(dmg, new V3(0, 1, 0));
}

function spawnEnemy(type, x, y, z) {
  if (enemies.length >= MAX_E) return null;
  const T = ETYPES[type];
  const e = {
    type, T, team: 'enemy', pos: new V3(x, y, z), vel: new V3(), r: T.r, h: T.h,
    yaw: Math.atan2(pl.pos.x - x, pl.pos.z - z), hp: T.hp, walk: Math.random() * 6,
    cd: 0.5 + Math.random(), atkT: 0, atkAnim: 0, flash: 0, stun: 0, dmgAcc: 0, numT: 0, stuck: 0, breakCd: 0, onGround: false, dead: false,
    hit(dmg, dir) { hitEnemy(e, dmg, dir); },
  };
  enemies.push(e);
  addCombatant(e);
  dustRing(x, y, z, 10, 2, 4, [0.7, 0.65, 0.58], 0.5);
  return e;
}

// 타격감 연출은 한 프레임에 여러 번 맞아도 한 번만 (기술 하나가 explode를 여러 번 부르므로)
let hitFxCd = 0, hitSndCd = 0;
function hitEnemy(e, dmg, dir) {
  if (e.dead) return;
  dmg *= CM.dmg;   // 기술 대미지 강화
  const T = e.T, p = e.pos;
  let blocked = false;
  // 방패병: 앞에서 오는 공격은 방패로 많이 막는다 (dir은 폭발 → 적 방향)
  if (T.shield && Math.sin(e.yaw) * dir.x + Math.cos(e.yaw) * dir.z < -0.3) {
    dmg *= 0.3; blocked = true;
    sparkBurst(p.x + Math.sin(e.yaw) * 0.6, p.y + 1.3, p.z + Math.cos(e.yaw) * 0.6, 8, 9);
  }
  e.hp -= dmg;
  e.dmgAcc += dmg;
  e.flash = 0.16;
  // 경직: 공격 준비가 끊기고 잠깐 조종을 잃는다 (방패로 막으면 짧게)
  const st = blocked ? 0.08 : Math.min(0.6, 0.18 + dmg * 0.012) / Math.sqrt(T.mass);
  // 이미 경직 중(연속으로 맞는 중)이면 거의 안 밀린다 → 후속타가 그대로 들어간다
  const combo = e.stun > 0.05 || e.frozen > 0;
  e.stun = Math.max(e.stun, st);
  if (!blocked && e.atkT > 0) { e.atkT = 0; e.cd = Math.max(e.cd, 0.5); }
  const kb = Math.min(8, 2 + dmg * 0.18) / T.mass * (blocked ? 0.4 : 1) * (combo ? 0.3 : 1);
  if (e.frozen > 0) { e.vel.x = e.vel.z = 0; }
  else {
    // 누적 속도도 상한을 둔다 (여러 판정이 한꺼번에 들어와도 멀리 날아가지 않게)
    e.vel.x += dir.x * kb; e.vel.z += dir.z * kb;
    const hv = Math.hypot(e.vel.x, e.vel.z), cap = 9 / Math.sqrt(T.mass);
    if (hv > cap) { e.vel.x *= cap / hv; e.vel.z *= cap / hv; }
    e.vel.y = Math.max(e.vel.y, Math.min(combo ? 2 : 5, 1.5 + Math.max(0, dir.y) * kb) / (blocked ? 2 : 1));
    e.onGround = false;
  }
  // 맞은 자리에서 튀는 피와 불꽃 (몸 쪽, 때린 방향 반대에서)
  const hx = p.x - dir.x * T.r, hy = p.y + T.h * 0.55, hz = p.z - dir.z * T.r;
  if (!blocked) {
    for (let j = 0; j < 5; j++) spawnP(GLOW, hx, hy, hz, dir.x * 6 + rnd(3), 2 + Math.random() * 3, dir.z * 6 + rnd(3), 0.22, 0.2, 0.03, [1, 0.85, 0.6]);
    for (let j = 0; j < 3; j++) spawnDebris(hx, hy, hz, dir.x * 5 + rnd(2), 3 + Math.random() * 3, dir.z * 5 + rnd(2), [0.7, 0.08, 0.06], 0.12 + Math.random() * 0.08, null, 1.2);
  }
  if (hitFxCd <= 0) {
    hitFxCd = 0.06;
    hitstop = Math.max(hitstop, blocked ? 0.02 : Math.min(0.07, 0.03 + dmg * 0.001));
    shake = Math.max(shake, 0.22);
    shockwave(hx, hy, hz, { r1: 1.4, dur: 0.12, color: blocked ? 0xbfd8ff : 0xffffff, opacity: 0.9 });
  }
  if (hitSndCd <= 0) { hitSndCd = 0.05; blocked ? sClick() : sHit(0.9); }
  if (e.hp <= 0) killEnemy(e, dir);
}

function killEnemy(e, dir) {
  runKill(); battleKill(e);
  e.dead = true;
  removeCombatant(e);
  enemyKills++;
  const T = e.T, cy = Math.cos(e.yaw), sy = Math.sin(e.yaw);
  // 몸이 블록 조각으로 산산이 부서져 맞은 방향으로 확 날아간다
  // 부위마다 0.3칸짜리 정육면체로 쪼개고 (부위 색 그대로), 맞은 방향 + 위 + 몸 가운데서 바깥으로 튄다
  const C = 0.3, hx = dir.x, hz = dir.z, hl = Math.hypot(hx, hz) || 1, fx = hx / hl, fz = hz / hl;
  const kick = (12 + Math.random() * 5) / Math.sqrt(T.mass), cyM = e.pos.y + T.h * 0.5;
  for (let i = 0; i < T.parts.length; i++) {
    const p = T.parts[i], nx = Math.max(1, Math.round(p[0] / C)), ny = Math.max(1, Math.round(p[1] / C)), nz = Math.max(1, Math.round(p[2] / C));
    const sx = p[0] / nx, sy2 = p[1] / ny, sz = p[2] / nz;
    for (let a = 0; a < nx; a++) for (let b = 0; b < ny; b++) for (let c = 0; c < nz; c++) {
      // 부위 안에서의 위치 → 몸 방향(yaw)으로 돌려서 세계 좌표
      const lx = p[3] - p[0] / 2 + (a + 0.5) * sx, ly = p[4] - p[1] / 2 + (b + 0.5) * sy2, lz = p[5] - p[2] / 2 + (c + 0.5) * sz;
      const wx = e.pos.x + lx * cy + lz * sy, wz = e.pos.z - lx * sy + lz * cy, wy = e.pos.y + ly;
      const ox = wx - e.pos.x, oy = wy - cyM, oz = wz - e.pos.z;
      spawnDebris(wx, wy, wz,
        fx * kick + ox * 5 + rnd(3), 5 + Math.random() * 7 + oy * 4 + Math.max(0, dir.y) * kick * 0.6, fz * kick + oz * 5 + rnd(3),
        T.cols[i], Math.min(sx, sy2, sz) * 0.95, null, 2.5 + Math.random() * 1.5);
    }
  }
  spawnP(SMOKE, e.pos.x, e.pos.y + 0.8, e.pos.z, 0, 1.5, 0, 0.7, 0.4, 1.1);
  sparkBurst(e.pos.x, e.pos.y + T.h * 0.5, e.pos.z, 14, 10, [1, 0.9, 0.6]);
  shockwave(e.pos.x, e.pos.y + T.h * 0.5, e.pos.z, { r1: 2.2 + T.r * 2, dur: 0.2, color: 0xffe2b0 });
  hitstop = Math.max(hitstop, T.mass > 2 ? 0.1 : 0.05);
  shake = Math.max(shake, T.mass > 2 ? 0.6 : 0.3);
  sPop();
}

function removeEnemyAt(i) {
  const e = enemies[i];
  if (!e.dead) removeCombatant(e);
  enemies[i] = enemies[enemies.length - 1]; enemies.pop();
}
function clearEnemies() {
  for (const e of enemies) removeCombatant(e);
  enemies.length = 0; eMesh.count = 0;
  clearArrows(); clearDmgNumbers();
  aim.target = null;
}

// ---- 그리기 ----
const _eM = new THREE.Matrix4(), _eQ = new THREE.Quaternion(), _eP = new V3(), _eS = new V3(), _eC = new THREE.Color();
function drawEnemies(dt) {
  hitFxCd -= dt; hitSndCd -= dt;
  let n = 0;
  for (const e of enemies) {
    const T = e.T, cy = Math.cos(e.yaw), sy = Math.sin(e.yaw);
    _eQ.setFromAxisAngle(Y_AXIS, e.yaw);
    const fz = e.frozen > 0, sw = fz ? 0 : Math.sin(e.walk) * 0.22, fl = e.flash > 0 && !fz;
    // 맞은 직후 납작·뚱뚱하게 찌그러졌다 돌아온다
    const sq = Math.max(0, e.flash) / 0.16, sxz = 1 + sq * 0.25, syy = 1 - sq * 0.2;
    if ((e.numT -= dt) <= 0 && e.dmgAcc >= 0.5) { dmgNumber(e.pos.x, e.pos.y + T.h + 0.3, e.pos.z, e.dmgAcc, e.hp <= 0); e.dmgAcc = 0; e.numT = 0.12; }
    for (let i = 0; i < T.parts.length; i++) {
      const p = T.parts[i];
      let ox = p[3], oy = p[4], oz = p[5];
      if (p[7] === 'L') { oz += sw; oy += Math.max(0, -sw) * 0.3; }
      else if (p[7] === 'R') { oz -= sw; oy += Math.max(0, sw) * 0.3; }
      else if (p[7] === 'W') { oz += e.atkAnim * 0.6 - (e.atkT > 0 ? 0.2 : 0); oy += e.atkAnim * 0.25; }
      ox *= sxz; oz *= sxz; oy *= syy;
      _eP.set(e.pos.x + ox * cy + oz * sy, e.pos.y + oy, e.pos.z - ox * sy + oz * cy);
      _eS.set(p[0] * sxz, p[1] * syy, p[2] * sxz);
      _eM.compose(_eP, _eQ, _eS);
      eMesh.setMatrixAt(n, _eM);
      const c = T.cols[i];
      if (fz) _eC.setRGB(c[0] * 0.35 + 0.5, c[1] * 0.35 + 0.6, c[2] * 0.3 + 0.7); else if (fl) _eC.setRGB(1, 0.95, 0.9); else if (e.atkT > 0 && p[7] === 'W') _eC.setRGB(1, 0.45, 0.3); else _eC.setRGB(c[0], c[1], c[2]);
      eMesh.setColorAt(n, _eC);
      n++;
    }
  }
  eMesh.count = n; eSil.count = n;
  let ni = 0;
  for (const e of enemies) {
    if (!(e.frozen > 0) || e.dead) continue;
    _eP.set(e.pos.x, e.pos.y + e.T.h * 0.52, e.pos.z); _eQ.setFromAxisAngle(Y_AXIS, e.yaw + 0.4);
    _eS.set(e.r * 2.7, e.T.h * 1.12, e.r * 2.7);
    _eM.compose(_eP, _eQ, _eS); iceShell.setMatrixAt(ni++, _eM);
  }
  iceShell.count = ni; iceShell.instanceMatrix.needsUpdate = true;
  eMesh.instanceMatrix.needsUpdate = true;
  if (eMesh.instanceColor) eMesh.instanceColor.needsUpdate = true;
  updateDmgNumbers(dt);
  updateLockMark(dt);
  updateEdgeMarks();
}

// ---- 피해 숫자 (화면 위 글자, 몇 개를 돌려 씀) ----
const dmgLayer = document.createElement('div');
dmgLayer.id = 'dmgnums';
document.body.appendChild(dmgLayer);
const dmgNums = [];
for (let i = 0; i < 40; i++) { const el = document.createElement('span'); dmgLayer.appendChild(el); dmgNums.push({ el, t: 0, p: new V3() }); }
let dmgIdx = 0;
function dmgNumber(x, y, z, v, kill) {
  const d = dmgNums[dmgIdx++ % dmgNums.length];
  d.p.set(x + rnd(0.3), y, z + rnd(0.3)); d.t = 0.75;
  d.el.textContent = Math.round(v);
  d.el.className = kill ? 'kill' : v >= 25 ? 'big' : '';
  d.el.style.display = 'block';
}
const _dv = new V3();
function updateDmgNumbers(dt) {
  for (const d of dmgNums) {
    if (d.t <= 0) continue;
    if ((d.t -= dt) <= 0) { d.el.style.display = 'none'; continue; }
    d.p.y += dt * 2.2;
    _dv.copy(d.p).project(camera);
    const k = d.t / 0.75, pop = k > 0.8 ? 1 + (k - 0.8) * 3 : 1;
    d.el.style.transform = `translate(${(_dv.x + 1) / 2 * innerWidth}px,${(1 - _dv.y) / 2 * innerHeight}px) translate(-50%,-50%) scale(${pop})`;
    d.el.style.opacity = Math.min(1, k * 3);
  }
}
function clearDmgNumbers() { for (const d of dmgNums) { d.t = 0; d.el.style.display = 'none'; } }

// ---- 자동 조준 표시 (붙은 적 발밑에 도는 고리) ----
const lockMark = new THREE.Mesh(new THREE.RingGeometry(0.75, 1, 4, 1), new THREE.MeshBasicMaterial({ color: 0xff4a3a, transparent: true, opacity: 0.9, side: THREE.DoubleSide, depthWrite: false, depthTest: false }));
lockMark.renderOrder = 5;
lockMark.visible = false;
scene.add(lockMark);
function updateLockMark(dt) {
  const e = aim.target;
  lockMark.visible = !!(e && !e.dead && started && !pickerOpen);
  if (!lockMark.visible) return;
  lockMark.position.set(e.pos.x, e.pos.y + 0.08, e.pos.z);
  lockMark.rotation.set(-Math.PI / 2, 0, (lockMark.rotation.z || 0) + dt * 3);
  lockMark.scale.setScalar(e.r + 0.45);
}

// ---- 궁수 화살 ----
const MAX_ARROWS = 120, ARROW_G = 12;
const arrows = [];
const aMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(0.07, 0.07, 0.8), new THREE.MeshBasicMaterial({ color: 0x5a3a1e }), MAX_ARROWS);
aMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
aMesh.frustumCulled = false;
aMesh.count = 0;
scene.add(aMesh);
const _aDir = new V3();
function shootArrow(x, y, z, tx, ty, tz, speed, dmg) {
  if (arrows.length >= MAX_ARROWS) return;
  const d = Math.hypot(tx - x, tz - z), t = d / speed;
  const vel = new V3((tx - x) / t, (ty - y) / t + 0.5 * ARROW_G * t, (tz - z) / t);
  arrows.push({ pos: new V3(x, y, z), vel, dmg, life: 4, stuck: 0 });
}
function clearArrows() { arrows.length = 0; aMesh.count = 0; }
function updateArrows(dt) {
  let n = 0;
  for (let i = arrows.length - 1; i >= 0; i--) {
    const a = arrows[i];
    if ((a.life -= dt) <= 0) { arrows[i] = arrows[arrows.length - 1]; arrows.pop(); continue; }
    if (!a.stuck) {
      a.vel.y -= ARROW_G * dt;
      a.pos.addScaledVector(a.vel, dt);
      if (solidF(a.pos.x, a.pos.y, a.pos.z)) { a.stuck = 1; a.life = Math.min(a.life, 1.5); }
      const dx = a.pos.x - pl.pos.x, dz = a.pos.z - pl.pos.z, dy = a.pos.y - pl.pos.y;
      if (!a.stuck && dx * dx + dz * dz < 0.5 && dy > -0.1 && dy < PH + 0.1) {
        const l = Math.hypot(a.vel.x, a.vel.z) || 1;
        if (hurtPlayer(a.dmg, { x: a.vel.x / l, z: a.vel.z / l }, 5) || plHp.inv > 0) { arrows[i] = arrows[arrows.length - 1]; arrows.pop(); continue; }
      }
    }
  }
  for (const a of arrows) {
    _aDir.copy(a.vel).normalize();
    _eQ.setFromUnitVectors(Z_AXIS, _aDir);
    _eM.compose(a.pos, _eQ, _eS.set(1, 1, 1));
    aMesh.setMatrixAt(n++, _eM);
  }
  aMesh.count = n;
  aMesh.instanceMatrix.needsUpdate = true;
}
