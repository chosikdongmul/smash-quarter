'use strict';
// 발사체

// ================= 발사체 =================
const projs = [];
// ---- 투사체 강화 (game/cards.js의 CM): 추가 발사(shots) · 관통(pierce) · 분열(split) ----
// 기술이 projs.push로 발사체를 넣는 순간의 강화 수치를 붙이고, 추가 발사면 옆으로 벌려 복사본을 더 넣는다
let projUpdating = false;   // 발사체가 터지며 만드는 것(집속탄 등)에는 추가 발사를 붙이지 않음
const _push = Array.prototype.push;
projs.push = function (...ps) {
  for (const p of ps) {
    p.cm = CM;
    if (p.pierce === undefined) p.pierce = CM.pierce;
    if (p.split === undefined) p.split = CM.split;
    _push.call(this, p);
    if (CM.shots > 0 && !projUpdating && !p.child && !p.warn)
      for (let k = 1; k <= CM.shots; k++) _push.call(this, cloneProj(p, Math.ceil(k / 2) * 0.17 * (k % 2 ? 1 : -1)));
  }
  return this.length;
};
// 발사체 복사 (ang: 수평으로 돌릴 각도)
function cloneProj(p, ang) {
  const q = Object.assign({}, p);
  q.mesh = p.mesh.clone();
  if (p.type === 'grenade' || p.type === 'wind') q.mesh.material = p.mesh.material.clone();
  q.mesh.rotation.y += ang;
  scene.add(q.mesh);
  q.pos = p.pos.clone(); q.t = 0; q.warn = null;
  const c = Math.cos(ang), s = Math.sin(ang);
  if (p.dir) q.dir = new V3(p.dir.x * c + p.dir.z * s, p.dir.y, -p.dir.x * s + p.dir.z * c);
  if (p.vel) q.vel = new V3(p.vel.x * c + p.vel.z * s, p.vel.y, -p.vel.x * s + p.vel.z * c);
  return q;
}
// 분열: 터진 자리에서 작은 조각 n개가 사방으로 튀어 나가 한 번 더 터진다
function splitProj(p) {
  const n = p.split, a0 = Math.random() * Math.PI * 2;
  for (let k = 0; k < n; k++) {
    const a = a0 + k / n * Math.PI * 2, q = cloneProj(p, 0);
    Object.assign(q, { child: true, split: 0, pierce: 0, lock: null, ult: null, onBoom: null, life: 0.4, speed: (p.speed || 30) * 0.55,
      R: (p.R || 3) * 0.55, power: (p.power || 1) * 0.6, debris: (p.debris || 60) >> 2 });
    q.dir = new V3(Math.sin(a), 0.3, Math.cos(a)).normalize();
    q.pos.addScaledVector(q.dir, 0.8); q.pos.y += 0.5;
    q.mesh.scale.multiplyScalar(0.6);
    _push.call(projs, q);
  }
}
const grenadeGeo = new THREE.BoxGeometry(0.32, 0.36, 0.32), grenadeMat = new THREE.MeshLambertMaterial({ color: 0x3f6b2e, emissive: 0x000000 });
function updateProjectiles(dt) { projUpdating = true; updateProjectiles0(dt); projUpdating = false; useCM(CM0); }
function updateProjectiles0(dt) {
  for (let i = projs.length - 1; i >= 0; i--) {
    const p = projs[i];
    p.t += dt;
    useCM(p.cm);
    if (p.skipT > 0) p.skipT -= dt;
    let boom = false;
    if (p.type === 'wind') {
      // 꿰뚫고 나아가며 길을 가르는 검기
      const step = p.speed * dt, q = p.pos;
      q.addScaledVector(p.dir, step);
      p.acc += step;
      // 가볍게: 1.4칸마다 한 번 (블록이 부서지는 반경이 커서 이어짐). X자의 두 번째 검기(ghost)는 블록은 안 깎고 피해만
      while (p.acc >= 1.4) {
        p.acc -= 1.4;
        const bx = q.x - p.dir.x * p.acc, bz = q.z - p.dir.z * p.acc;
        p.stepN = (p.stepN || 0) + 1;
        if (p.ghost) { damageArea(bx, q.y - 0.3, bz, 1.9 * SKL, 1.5, { x: bx - p.dir.x, z: bz - p.dir.z }); continue; }
        explode(bx, q.y - 0.3, bz, 1.9 * (p.big || 1), 1.5 * Math.sqrt(p.big || 1), { kind: 'hit', up: 2.8, down: 1.5, debris: 14, speed: 9, push: { x: p.dir.x, z: p.dir.z }, force: 5, self: false, dust: 2, src: { x: bx - p.dir.x, z: bz - p.dir.z } });
        if (p.stepN % 2) speedLine(bx + rnd(0.6), q.y + rnd(0.5), bz + rnd(0.6), p.dir, 2.5, { dur: 0.2, color: 0xd8f4ff, opacity: 0.7 });
      }
      const k = p.t / p.life;
      p.mesh.scale.setScalar((1.3 + k * 0.9) * (p.big || 1));
      // 잔상
      p.trail -= dt;
      if (p.trail <= 0) {
        p.trail = 0.07;   // 잔상은 듬성듬성 (크고 겹치는 반투명 면이 많으면 그래픽 부담)
        slashFx(q.x - p.dir.x * 0.6, q.y, q.z - p.dir.z * 0.6, p.mesh.rotation.y, { geo: bladeGeo, tilt: p.tilt, scale: (1.3 + k * 0.9) * (p.big || 1), color: 0x7fc8ff, dur: 0.14, spin: 0, grow: -0.2 });
        const sx = p.dir.z, sz = -p.dir.x, gy = q.y - 1;
        spawnP(DUST, q.x + sx * 1.2, gy, q.z + sz * 1.2, sx * 6, 2, sz * 6, 0.5, 0.3, 0.8, groundCol(q.x, gy, q.z));
        spawnP(DUST, q.x - sx * 1.2, gy, q.z - sz * 1.2, -sx * 6, 2, -sz * 6, 0.5, 0.3, 0.8, groundCol(q.x, gy, q.z));
      }
      if (Math.random() < 0.35) spawnP(GLOW, q.x + rnd(1.5), q.y + rnd(0.4), q.z + rnd(1.5), p.dir.x * 6, 0.5, p.dir.z * 6, 0.3, 0.18, 0.04, [0.8, 0.95, 1]);
      p.mesh.material.opacity = k < 0.75 ? 1 : (1 - k) / 0.25;
      if (p.t > p.life) {
        boom = true;
        shockwave(q.x, q.y, q.z, { dir: p.dir, r1: 3.5, dur: 0.22, color: 0xd8f4ff, opacity: 0.7 });
      }
    } else if (p.type === 'grenade') {
      const hs = 0.18, v = p.vel, q = p.pos;
      v.y -= GRAV * dt;
      const nx = q.x + v.x * dt;
      if (solidF(nx + Math.sign(v.x) * hs, q.y, q.z)) v.x *= -0.45; else q.x = nx;
      const nz = q.z + v.z * dt;
      if (solidF(q.x, q.y, nz + Math.sign(v.z) * hs)) v.z *= -0.45; else q.z = nz;
      const ny = q.y + v.y * dt;
      if (solidF(q.x, ny + Math.sign(v.y) * hs, q.z)) {
        if (v.y < 0) { v.y = v.y < -3 ? -v.y * 0.4 : 0; v.x *= 0.7; v.z *= 0.7; } else v.y *= -0.3;
      } else q.y = ny;
      p.mesh.rotation.x += dt * Math.hypot(v.x, v.z) * 2;
      const left = p.fuse - p.t;
      p.mesh.material.emissive.setHex(left < 0.6 && (left * 12 | 0) % 2 ? 0xff2200 : 0x000000);
      if (left <= 0 || q.y < -10) boom = true;
      if (boom) {
        explode(q.x, q.y + 0.2, q.z, p.R ?? 4, p.power ?? 1.15, { debris: p.debris ?? 240, up: 1.4 });
        if (p.ult) ultImpact(q.x, q.y, q.z, p.R, p.ult, 1);
        if (p.cluster) for (let k = 0; k < p.cluster; k++) {
          const a = k / p.cluster * Math.PI * 2 + Math.random() * 0.5, sp = 5 + Math.random() * 4;
          const mesh = new THREE.Mesh(grenadeGeo, grenadeMat.clone()); mesh.scale.setScalar(0.7); mesh.castShadow = true; scene.add(mesh);
          projs.push({ type: 'grenade', mesh, pos: new V3(q.x, q.y + 0.8, q.z), vel: new V3(Math.cos(a) * sp, 9 + Math.random() * 4, Math.sin(a) * sp), t: 0, fuse: 0.55 + Math.random() * 0.45, R: 2.5, power: 1.25, debris: 80 });
        }
      }
    } else {
      // 표적을 따라 꺾는다 (메테오 등)
      if (p.lock && followLock(p.lock, p.tgt, dt, 24)) {
        p.dir.set(p.tgt.x - p.pos.x, p.tgt.y + 0.5 - p.pos.y, p.tgt.z - p.pos.z).normalize();
        if (p.warn) p.warn.position.set(p.tgt.x, p.tgt.y + 0.08, p.tgt.z);
      }
      const step = p.speed * dt, n = Math.ceil(step / 0.25), sub = step / n;
      for (let k = 0; k < n; k++) {
        p.pos.addScaledVector(p.dir, sub);
        const cx = Math.floor(p.pos.x), cy = Math.floor(p.pos.y), cz = Math.floor(p.pos.z), id = get(cx, cy, cz);
        if (id && p.type === 'meteor' && MAT[id].hard < 0.1 && breakable(cx, cy, cz)) {
          setV(cx, cy, cz, 0); destroyed++;
          if (id === TNT) triggerTNT(cx + 0.5, cy + 0.5, cz + 0.5);
          spawnDebris(cx + 0.5, cy + 0.5, cz + 0.5, (Math.random() - 0.5) * 8, 4 + Math.random() * 4, (Math.random() - 0.5) * 8, voxelColor(cx, cy, cz, id), 0.6);
          continue;
        }
        if (id || p.pos.y < 0.5) { boom = true; break; }
        if (combatants.size && !(p.skipT > 0) && unitAt(p.pos.x, p.pos.y, p.pos.z)) {
          // 관통: 맞은 자리에서 터지고 그대로 계속 날아간다
          if (p.pierce > 0) { p.pierce--; p.skipT = 0.12; explode(p.pos.x, p.pos.y, p.pos.z, (p.R || 3) * 0.8, p.power, { debris: (p.debris || 60) >> 1, up: p.up ?? 1.5, ...(p.exo || {}) }); continue; }
          boom = true; break;
        }
      }
      const q = p.pos, d = p.dir;
      if (p.type === 'rocket') {
        spawnP(SMOKE, q.x - d.x * 0.6, q.y - d.y * 0.6, q.z - d.z * 0.6, rnd(0.5), Math.random(), rnd(0.5), 0.8, 0.25, 0.7);
        spawnP(FIRE, q.x - d.x * 0.5, q.y - d.y * 0.5, q.z - d.z * 0.5, -d.x * 4, -d.y * 4, -d.z * 4, 0.18, 0.3, 0.1);
      } else if (p.type === 'shuriken') {
        p.mesh.rotation.y += dt * 45;
        if (Math.random() < 0.6) spawnP(GLOW, q.x, q.y, q.z, -d.x * 3, 0, -d.z * 3, 0.18, 0.15, 0.04, [0.85, 0.8, 1]);
      } else if (p.type === 'mana') {
        for (let k = 0; k < 2; k++) spawnP(GLOW, q.x + rnd(0.15), q.y + rnd(0.15), q.z + rnd(0.15), -d.x * 4 + rnd(1), -d.y * 4 + rnd(1), -d.z * 4 + rnd(1), 0.3, 0.2, 0.04, [0.75, 0.5, 1]);
      } else if (p.type === 'fireball') {
        for (let k = 0; k < 3; k++) spawnP(FIRE, q.x + rnd(0.4), q.y + rnd(0.4), q.z + rnd(0.4), -d.x * 5 + rnd(1), -d.y * 5 + rnd(1), -d.z * 5 + rnd(1), 0.35, 0.55, 0.15);
        spawnP(SMOKE, q.x, q.y, q.z, rnd(0.5), 0.5, rnd(0.5), 0.6, 0.2, 0.6);
        p.mesh.children[1].scale.setScalar(1 + Math.sin(p.t * 30) * 0.14);
      } else {
        for (let k = 0; k < 3; k++) spawnP(FIRE, q.x + rnd(1), q.y + rnd(1), q.z + rnd(1), -d.x * 8, -d.y * 8, -d.z * 8, 0.5, 0.9, 0.4);
        spawnP(SMOKE, q.x, q.y, q.z, rnd(1), 1, rnd(1), 1.6, 0.8, 2.2);
        p.mesh.rotation.x += dt * 3; p.mesh.rotation.y += dt * 2;
        p.warn.material.opacity = 0.45 + 0.4 * Math.abs(Math.sin(p.t * 14));
      }
      if (boom || p.t > p.life) {
        explode(q.x, q.y, q.z, p.R, p.power, { debris: p.debris, up: p.up ?? 1.5, ...(p.exo || {}) });
        if (p.ult) ultImpact(q.x, q.y, q.z, p.R, p.ult, p.lvl ?? 1);
        if (p.onBoom) p.onBoom(q, p);
        if (p.split > 0 && !p.child) splitProj(p);
        if (p.type === 'meteor') { hitstop = 0.06; zoomPunch = Math.max(zoomPunch, 0.1); }
        boom = true;
      }
    }
    if (boom) {
      scene.remove(p.mesh);
      if (p.type === 'grenade' || p.type === 'wind') p.mesh.material.dispose();
      if (p.warn) { scene.remove(p.warn); p.warn.material.dispose(); }
      projs.splice(i, 1);
      continue;
    }
    p.mesh.position.copy(p.pos);
    if (p.type === 'rocket') p.mesh.lookAt(_v.copy(p.pos).add(p.dir));
  }
}
