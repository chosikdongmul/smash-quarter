'use strict';
// 적: 종류 정의, 만들기·맞기·죽기, 그리기(InstancedMesh 하나로 전부), 궁수 화살.
// 움직임과 공격 판단은 src/ai/enemy-ai.js
// 적은 combat/damage.js의 addCombatant로 등록되어, 기술의 explode()가 알아서 피해를 준다.

// 부위: [가로, 높이, 깊이, x, y(중심), z, 색, 움직임]  움직임: L/R 다리, W 무기(공격 때 앞으로)
// 모든 좌표는 발 위치 기준, +z가 앞
const ETYPES = {
  soldier: {
    name: '병사', hp: 30, r: 0.32, h: 1.7, speed: 4.4, mass: 1, reach: 1.6, dmg: 10, cd: 1.1, windup: 0.35, kb: 8,
    parts: [
      [0.22, 0.62, 0.24, -0.13, 0.31, 0, 0x4a3426, 'L'], [0.22, 0.62, 0.24, 0.13, 0.31, 0, 0x4a3426, 'R'],
      [0.56, 0.62, 0.32, 0, 0.93, 0, 0x8c2424],
      [0.4, 0.4, 0.4, 0, 1.44, 0, 0xf3c89c],
      [0.46, 0.14, 0.46, 0, 1.66, 0, 0x8f98a3],
      [0.09, 0.09, 1.0, 0.36, 0.95, 0.38, 0xd2d8e0, 'W'],
    ],
  },
  archer: {
    name: '궁수', hp: 18, r: 0.3, h: 1.7, speed: 3.8, mass: 0.8, ranged: true, range: 18, keep: 9, dmg: 8, cd: 2.2, windup: 0.55, kb: 5,
    parts: [
      [0.2, 0.62, 0.22, -0.12, 0.31, 0, 0x3d3020, 'L'], [0.2, 0.62, 0.22, 0.12, 0.31, 0, 0x3d3020, 'R'],
      [0.5, 0.62, 0.3, 0, 0.93, 0, 0x3f6b2f],
      [0.38, 0.38, 0.38, 0, 1.43, 0, 0xf3c89c],
      [0.44, 0.2, 0.44, 0, 1.62, -0.02, 0x2f5224],
      [0.08, 1.0, 0.08, -0.34, 1.0, 0.25, 0x7a5230, 'W'],
    ],
  },
  brute: {
    name: '방패병', hp: 150, r: 0.55, h: 2.5, speed: 2.6, mass: 3, reach: 2.3, dmg: 22, cd: 1.8, windup: 0.6, kb: 15, shield: true, breaker: true,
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
let enemyKills = 0;

function spawnEnemy(type, x, y, z) {
  if (enemies.length >= MAX_E) return null;
  const T = ETYPES[type];
  const e = {
    type, T, team: 'enemy', pos: new V3(x, y, z), vel: new V3(), r: T.r,
    yaw: Math.atan2(pl.pos.x - x, pl.pos.z - z), hp: T.hp, walk: Math.random() * 6,
    cd: 0.5 + Math.random(), atkT: 0, atkAnim: 0, flash: 0, stuck: 0, breakCd: 0, onGround: false, dead: false,
    hit(dmg, dir) { hitEnemy(e, dmg, dir); },
  };
  enemies.push(e);
  addCombatant(e);
  dustRing(x, y, z, 10, 2, 4, [0.7, 0.65, 0.58], 0.5);
  return e;
}

function hitEnemy(e, dmg, dir) {
  if (e.dead) return;
  const T = e.T;
  // 방패병: 앞에서 오는 공격은 방패로 많이 막는다 (dir은 폭발 → 적 방향)
  if (T.shield && Math.sin(e.yaw) * dir.x + Math.cos(e.yaw) * dir.z < -0.3) {
    dmg *= 0.3;
    sparkBurst(e.pos.x + Math.sin(e.yaw) * 0.6, e.pos.y + 1.3, e.pos.z + Math.cos(e.yaw) * 0.6, 4, 6);
  }
  e.hp -= dmg;
  e.flash = 0.12;
  const kb = Math.min(16, 2 + dmg * 0.45) / T.mass;
  e.vel.x += dir.x * kb; e.vel.z += dir.z * kb;
  e.vel.y = Math.max(e.vel.y, Math.min(10, 2 + Math.max(0, dir.y) * kb));
  e.onGround = false;
  if (e.hp <= 0) killEnemy(e, dir);
}

function killEnemy(e, dir) {
  e.dead = true;
  removeCombatant(e);
  enemyKills++;
  const T = e.T, cy = Math.cos(e.yaw), sy = Math.sin(e.yaw);
  // 부위마다 조각 몇 개씩 흩뿌린다
  for (let i = 0; i < T.parts.length; i++) {
    const p = T.parts[i], n = 1 + Math.round(p[0] * p[1] * p[2] * 14);
    const wx = e.pos.x + p[3] * cy + p[5] * sy, wz = e.pos.z - p[3] * sy + p[5] * cy;
    for (let k = 0; k < Math.min(5, n); k++)
      spawnDebris(wx + rnd(p[0] / 2), e.pos.y + p[4] + rnd(p[1] / 2), wz + rnd(p[2] / 2),
        dir.x * 6 + rnd(4), 3 + Math.random() * 5, dir.z * 6 + rnd(4), T.cols[i], 0.18 + Math.random() * 0.14, null, 2.5 + Math.random() * 2);
  }
  spawnP(SMOKE, e.pos.x, e.pos.y + 0.8, e.pos.z, 0, 1.5, 0, 0.7, 0.4, 1.1);
}

function removeEnemyAt(i) {
  const e = enemies[i];
  if (!e.dead) removeCombatant(e);
  enemies[i] = enemies[enemies.length - 1]; enemies.pop();
}
function clearEnemies() {
  for (const e of enemies) removeCombatant(e);
  enemies.length = 0; eMesh.count = 0;
  clearArrows();
}

// ---- 그리기 ----
const _eM = new THREE.Matrix4(), _eQ = new THREE.Quaternion(), _eP = new V3(), _eS = new V3(), _eC = new THREE.Color();
function drawEnemies() {
  let n = 0;
  for (const e of enemies) {
    const T = e.T, cy = Math.cos(e.yaw), sy = Math.sin(e.yaw);
    _eQ.setFromAxisAngle(Y_AXIS, e.yaw);
    const sw = Math.sin(e.walk) * 0.22, fl = e.flash > 0;
    for (let i = 0; i < T.parts.length; i++) {
      const p = T.parts[i];
      let ox = p[3], oy = p[4], oz = p[5];
      if (p[7] === 'L') { oz += sw; oy += Math.max(0, -sw) * 0.3; }
      else if (p[7] === 'R') { oz -= sw; oy += Math.max(0, sw) * 0.3; }
      else if (p[7] === 'W') { oz += e.atkAnim * 0.6 - (e.atkT > 0 ? 0.2 : 0); oy += e.atkAnim * 0.25; }
      _eP.set(e.pos.x + ox * cy + oz * sy, e.pos.y + oy, e.pos.z - ox * sy + oz * cy);
      _eS.set(p[0], p[1], p[2]);
      _eM.compose(_eP, _eQ, _eS);
      eMesh.setMatrixAt(n, _eM);
      const c = T.cols[i];
      if (fl) _eC.setRGB(1, 0.95, 0.9); else if (e.atkT > 0 && p[7] === 'W') _eC.setRGB(1, 0.45, 0.3); else _eC.setRGB(c[0], c[1], c[2]);
      eMesh.setColorAt(n, _eC);
      n++;
    }
  }
  eMesh.count = n;
  eMesh.instanceMatrix.needsUpdate = true;
  if (eMesh.instanceColor) eMesh.instanceColor.needsUpdate = true;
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
