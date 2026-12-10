'use strict';
// 폭발과 붕괴 (블록 파괴의 중심). 피해 판정은 combat/damage.js

// ================= 폭발 / 붕괴 =================
let destroyed = 0, shake = 0;
const pendingTNT = [], tntRecent = [];
// ---- 땅 깊이 제한: 원래 지면 아래로는 FLOOR_DIG칸까지만 파인다 (깊은 구덩이에 적·플레이어가 갇히지 않게) ----
// digDeep: 지형을 무너뜨리는 일부 기술이 잠깐 더 깊이 파게 할 때
const FLOOR_DIG = 2, floorCache = new Map();
let digDeep = 0;
function floorY(x, z) {
  const k = x * 65536 + z;
  let v = floorCache.get(k);
  if (v === undefined) {
    if (floorCache.size > 60000) floorCache.clear();
    v = heightAt(x, z) - FLOOR_DIG; floorCache.set(k, v);
  }
  return v - digDeep;
}
function breakable(x, y, z) { return y >= floorY(x, z); }

function triggerTNT(x, y, z) {
  for (const p of pendingTNT) if ((p.x - x) ** 2 + (p.y - y) ** 2 + (p.z - z) ** 2 < 6.8) return;
  for (const p of tntRecent) if ((p.x - x) ** 2 + (p.y - y) ** 2 + (p.z - z) ** 2 < 6.8) return;
  pendingTNT.push({ x, y, z, t: 0.12 + Math.random() * 0.18 });
}
function updateTNT(dt) {
  for (let i = tntRecent.length - 1; i >= 0; i--) if ((tntRecent[i].age += dt) > 0.5) tntRecent.splice(i, 1);
  for (let i = pendingTNT.length - 1; i >= 0; i--) {
    const p = pendingTNT[i];
    if ((p.t -= dt) > 0) continue;
    pendingTNT.splice(i, 1);
    tntRecent.push({ x: p.x, y: p.y, z: p.z, age: 0 });
    explode(p.x, p.y, p.z, 4.4, 1.3, { debris: 220 });
  }
}

// 검기 궤적 안쪽(부채꼴)의 블록을 한꺼번에 벤다. 선이 아니라 선이 지나간 면 전체.
// 높이는 cy ± hh 띠, 각도 판정은 damageArc와 같다
function carveArc(cx, cy, cz, R, mid, span, power, o = {}) {
  R *= SKL;
  const hh = o.hh ?? 1.3, full = Math.abs(span) >= Math.PI * 2 - 0.01;
  const half = Math.abs(span) / 2 + 0.12, Rr = R + 0.5;
  const sm = Math.sin(mid), cm = Math.cos(mid);
  const x0 = Math.floor(cx - Rr), x1 = Math.floor(cx + Rr), z0 = Math.floor(cz - Rr), z1 = Math.floor(cz + Rr);
  const y0 = Math.max(1, Math.floor(cy - hh)), y1 = Math.min(H - 1, Math.floor(cy + hh));
  const chance = o.debris === undefined ? 0.06 : Math.min(1, o.debris / Math.max(1, half * Rr * Rr * hh));
  let removed = 0, bx0 = 1e9, by0 = 1e9, bz0 = 1e9, bx1 = -1e9, by1 = -1e9, bz1 = -1e9;
  for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) {
    const dx = x + 0.5 - cx, dz = z + 0.5 - cz, d = Math.hypot(dx, dz);
    if (d > Rr) continue;
    if (!full && d > 0.9 && Math.abs(Math.atan2(dx * cm - dz * sm, dx * sm + dz * cm)) > half) continue;
    const p = power * (1 - 0.35 * d / Rr), fy = floorY(x, z);
    for (let y = Math.max(y0, fy); y <= y1; y++) {
      const id = get(x, y, z);
      if (!id || id === BEDROCK || p + (Math.random() - 0.5) * 0.18 <= MAT[id].hard) continue;
      setV(x, y, z, 0); removed++;
      if (x < bx0) bx0 = x; if (x > bx1) bx1 = x; if (y < by0) by0 = y; if (y > by1) by1 = y; if (z < bz0) bz0 = z; if (z > bz1) bz1 = z;
      if (id === TNT) triggerTNT(x + 0.5, y + 0.5, z + 0.5);
      if (id === ICE) iceFront.push(x, y, z);
      if (Math.random() < chance) {
        const inv = d > 0.01 ? 1 / d : 0, sp = 6 + Math.random() * 6;
        spawnDebris(x + 0.5, y + 0.5, z + 0.5, dx * inv * sp + (Math.random() - 0.5) * 3, 3 + Math.random() * 5, dz * inv * sp + (Math.random() - 0.5) * 3, voxelColor(x, y, z, id), 0.45 + Math.random() * 0.35);
      }
    }
  }
  destroyed += removed;
  if (removed) collapse(bx0 - 1, by0 - 1, bz0 - 1, bx1 + 1, by1 + 1, bz1 + 1, { x: cx, z: cz });
  return removed;
}

function explode(ex, ey, ez, R, power, o = {}) {
  damageArea(ex, ey, ez, R * SKL, power, o.src);
  R *= SKL_B;
  const x0 = Math.floor(ex - R), x1 = Math.floor(ex + R);
  // up / down: 위·아래로 판정을 늘리는 배율 (타원체). 근접 기술은 위로 넉넉하게.
  const UP = o.up ?? 1, DN = o.down ?? 1;
  const y0 = Math.max(0, Math.floor(ey - R * DN)), y1 = Math.min(H - 1, Math.floor(ey + R * UP));
  const z0 = Math.floor(ez - R), z1 = Math.floor(ez + R);
  const chance = Math.min(1, (o.debris ?? 260) / (4.19 * R * R * R * 0.6 * (UP + DN) / 2));
  const spd = o.speed ?? 10, lift = o.lift ?? 1;
  let removed = 0, bx0 = 1e9, by0 = 1e9, bz0 = 1e9, bx1 = -1e9, by1 = -1e9, bz1 = -1e9, hitCol = null;
  const nx = x1 - x0 + 1, flo = new Int16Array(nx * (z1 - z0 + 1));
  for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) flo[(z - z0) * nx + x - x0] = floorY(x, z);
  for (let y = y0; y <= y1; y++) for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) {
    if (y < flo[(z - z0) * nx + x - x0]) continue;
    const id = get(x, y, z);
    if (!id || id === BEDROCK) continue;
    const dx = x + 0.5 - ex, dy = y + 0.5 - ey, dz = z + 0.5 - ez, dyn = dy / (dy > 0 ? UP : DN);
    const d = Math.sqrt(dx * dx + dyn * dyn + dz * dz);
    if (d > R) continue;
    const p = power * (1 - d / R) + (Math.random() - 0.5) * 0.18;
    if (p <= MAT[id].hard) continue;
    setV(x, y, z, 0); removed++;
    if (x < bx0) bx0 = x; if (x > bx1) bx1 = x; if (y < by0) by0 = y; if (y > by1) by1 = y; if (z < bz0) bz0 = z; if (z > bz1) bz1 = z;
    if (id === TNT) triggerTNT(x + 0.5, y + 0.5, z + 0.5);
    if (id === ICE) iceFront.push(x, y, z);
    const col = voxelColor(x, y, z, id);
    if (!hitCol) hitCol = col.slice();
    if (Math.random() < chance) {
      const inv = d > 0.01 ? 1 / d : 0, sp = spd * (0.4 + Math.min(1.2, p));
      let vx = dx * inv * sp + (Math.random() - 0.5) * 3, vz = dz * inv * sp + (Math.random() - 0.5) * 3;
      if (o.push) { vx += o.push.x * sp * 0.8; vz += o.push.z * sp * 0.8; }
      const vy = dy * inv * sp * 0.6 + (3 + Math.random() * 6) * lift;
      spawnDebris(x + 0.5, y + 0.5, z + 0.5, vx, vy, vz, col, 0.5 + Math.random() * 0.4);
    }
  }
  destroyed += removed;
  if (removed) collapse(bx0 - 1, by0 - 1, bz0 - 1, bx1 + 1, by1 + 1, bz1 + 1, o.src || { x: ex, z: ez });
  pushAround(ex, ey, ez, R * 2.2, power * (o.force ?? 14), o.self !== false);

  const camD = Math.hypot(ex - camTarget.x, ez - camTarget.z);
  const att = 1 / (1 + camD / 25);
  if (o.kind === 'hit') {
    const c = hitCol || [0.6, 0.6, 0.6], nd = o.dust ?? 10;
    for (let k = 0; k < nd; k++) spawnP(DUST, ex, ey, ez, (Math.random() - 0.5) * 5, Math.random() * 4, (Math.random() - 0.5) * 5, 0.5 + Math.random() * 0.4, 0.25, 0.5, c);
    shake = Math.max(shake, 0.12);
    if (!o.silent) { if (removed) sHit(0.9 * att + 0.1); else sClick(); }
    return;
  }
  const fire = o.fire !== false;
  if (fire) flashSphere(ex, ey, ez, R);
  lightPulse(ex, ey, ez, R, o.lightColor ?? 0xffa64d);
  const nf = Math.min(80, 12 + R * 10) | 0;
  if (fire) for (let k = 0; k < nf; k++) {
    _v.set(Math.random() - 0.5, Math.random() - 0.3, Math.random() - 0.5).normalize();
    const sp = R * (1.5 + Math.random() * 3);
    spawnP(FIRE, ex + _v.x * R * 0.3, ey + _v.y * R * 0.3, ez + _v.z * R * 0.3, _v.x * sp, _v.y * sp + 2, _v.z * sp, 0.45 + Math.random() * 0.5, R * 0.18, R * 0.42);
  }
  for (let k = 0; k < nf * 0.45; k++) {
    _v.set(Math.random() - 0.5, Math.random() * 0.6, Math.random() - 0.5).normalize();
    const sp = R * (0.6 + Math.random() * 1.2);
    spawnP(SMOKE, ex + _v.x * R * 0.5, ey + _v.y * R * 0.3, ez + _v.z * R * 0.5, _v.x * sp, _v.y * sp + 2, _v.z * sp, 1.2 + Math.random() * 1.2, Math.min(0.9, R * 0.16), Math.min(2, R * 0.4));
  }
  for (let k = 0; k < 24; k++) {
    _v.set(Math.random() - 0.5, Math.random() * 0.8, Math.random() - 0.5).normalize();
    spawnP(SPARK, ex, ey, ez, _v.x * 18, _v.y * 18, _v.z * 18, 0.5 + Math.random() * 0.4, 0.16, 0.08);
  }
  if (!o.noRing) {
    shockwave(ex, ey, ez, { r1: R * 2.3, dur: 0.33 + R * 0.03, opacity: 0.75, color: o.ringColor ?? 0xfff0d0 });
    if (R >= 5) {
      windWall(ex, ey - R * 0.3, ez, { r0: R * 0.5, r1: R * 2.4, h: R * 0.7, dur: 0.55, color: o.ringColor ?? 0xffffff });
      screenFlash(Math.min(0.5, R * 0.06), '#fff4dc');
      zoomPunch = Math.max(zoomPunch, 0.05);
    }
  }
  shake = Math.max(shake, Math.min(1.6, R * 0.16) * (0.4 + att));
  sBoom(Math.min(1, R / 7.5), 0.35 + att * 0.65);
}

function pushAround(ex, ey, ez, radius, force, affectPlayer) {
  const r2 = radius * radius;
  for (let i = 0; i < dN; i++) {
    const o = i * 3, dx = dP[o] - ex, dy = dP[o + 1] - ey, dz = dP[o + 2] - ez, d2 = dx * dx + dy * dy + dz * dz;
    if (d2 > r2 || d2 < 1e-4) continue;
    const d = Math.sqrt(d2), f = force * (1 - d / radius) / d;
    dV[o] += dx * f; dV[o + 1] += dy * f + force * 0.3 * (1 - d / radius); dV[o + 2] += dz * f;
    dSl[i] = 0;
  }
  for (const fc of falling) {
    const dx = fc.pos.x - ex, dz = fc.pos.z - ez, d = Math.hypot(dx, dz) + 0.1;
    if (d > radius * 1.5) continue;
    const f = force * 0.25 * (1 - d / (radius * 1.5)) / d;
    fc.vel.x += dx * f; fc.vel.z += dz * f;
    fc.ang.x += (Math.random() - 0.5) * force * 0.05; fc.ang.z += (Math.random() - 0.5) * force * 0.05;
  }
  for (const pj of projs) if (pj.type === 'grenade') {
    const dx = pj.pos.x - ex, dy = pj.pos.y - ey, dz = pj.pos.z - ez, d = Math.hypot(dx, dy, dz) + 0.1;
    if (d < radius) { const f = force * (1 - d / radius) / d; pj.vel.x += dx * f; pj.vel.y += dy * f + 4; pj.vel.z += dz * f; }
  }
  forceArea(ex, ey, ez, radius, force);
  if (affectPlayer && !(act && act.scripted)) {
    const dx = pl.pos.x - ex, dy = pl.pos.y + 0.9 - ey, dz = pl.pos.z - ez, d = Math.hypot(dx, dy, dz) + 0.1;
    if (d < radius) {
      const f = force * 0.9 * (1 - d / radius) / d;
      pl.vel.x += dx * f; pl.vel.z += dz * f; pl.vel.y += Math.max(0, dy * f) + force * 0.45 * (1 - d / radius);
      pl.onGround = false;
    }
  }
}

const falling = [];
function collapse(x0, y0, z0, x1, y1, z1, src) {
  for (const cells of findFloating(x0, y0, z0, x1, y1, z1)) spawnFalling(cells, src);
}
function spawnFalling(cells, src) {
  const n = cells.length / 3, list = new Int32Array(n * 4);
  let minX = 1e9, minY = 1e9, minZ = 1e9, maxX = -1e9, maxY = -1e9, maxZ = -1e9, sx = 0, sz = 0;
  for (let k = 0; k < n; k++) {
    const x = cells[k * 3], y = cells[k * 3 + 1], z = cells[k * 3 + 2];
    list[k * 4] = x; list[k * 4 + 1] = y; list[k * 4 + 2] = z; list[k * 4 + 3] = get(x, y, z);
    setV(x, y, z, 0);
    if (x < minX) minX = x; if (x > maxX) maxX = x; if (y < minY) minY = y; if (y > maxY) maxY = y; if (z < minZ) minZ = z; if (z > maxZ) maxZ = z;
    sx += x; sz += z;
  }
  if (n <= 4) {
    for (let k = 0; k < n; k++) {
      const x = list[k * 4], y = list[k * 4 + 1], z = list[k * 4 + 2];
      spawnDebris(x + 0.5, y + 0.5, z + 0.5, (Math.random() - 0.5) * 2, 0, (Math.random() - 0.5) * 2, voxelColor(x, y, z, list[k * 4 + 3]), 0.85, { x: 0, y: 0, z: 0 });
    }
    destroyed += n;
    return;
  }
  const lx = maxX - minX + 1, ly = maxY - minY + 1, lz = maxZ - minZ + 1;
  const local = new Uint8Array(lx * ly * lz);
  for (let k = 0; k < n; k++) local[(list[k * 4] - minX) + (list[k * 4 + 2] - minZ) * lx + (list[k * 4 + 1] - minY) * lx * lz] = list[k * 4 + 3];
  const getv = (x, y, z) => {
    const a = x - minX, b = y - minY, c = z - minZ;
    if (a < 0 || b < 0 || c < 0 || a >= lx || b >= ly || c >= lz) return 0;
    return local[a + c * lx + b * lx * lz];
  };
  const px = (minX + maxX + 1) / 2, py = minY, pz = (minZ + maxZ + 1) / 2;
  const geo = meshVoxels(minX, minY, minZ, maxX + 1, maxY + 1, maxZ + 1, getv, px, py, pz);
  const mesh = new THREE.Mesh(geo, voxelMat);
  mesh.castShadow = mesh.receiveShadow = true;
  mesh.position.set(px, py, pz);
  scene.add(mesh);
  let dx = sx / n + 0.5 - src.x, dz = sz / n + 0.5 - src.z, L = Math.hypot(dx, dz);
  if (L < 0.3) { const a = Math.random() * Math.PI * 2; dx = Math.cos(a); dz = Math.sin(a); L = 1; }
  dx /= L; dz /= L;
  const tipK = (0.5 + Math.min(2.5, ly / Math.max(lx, lz)) * 1.1) * 1.3;
  const tip = new V3(dz, 0, -dx).multiplyScalar(tipK);
  const samples = [];
  const stride = Math.max(1, Math.floor(n / 300));
  let maxR = 0;
  for (let k = 0; k < n; k += stride) {
    const a = list[k * 4] + 0.5 - px, b = list[k * 4 + 1] + 0.5 - py, c = list[k * 4 + 2] + 0.5 - pz;
    samples.push(a, b, c);
    maxR = Math.max(maxR, Math.hypot(a, b, c));
  }
  falling.push({
    mesh, list, n, samples, maxR, px, py, pz, tip,
    pos: mesh.position, q: mesh.quaternion,
    vel: new V3(dx * 1.2, 0, dz * 1.2), ang: tip.clone().multiplyScalar(0.15),
    age: 0, supported: false,
  });
  sCrash(Math.min(1, n / 400), 0.5);
}
function updateFalling(dt) {
  for (let i = falling.length - 1; i >= 0; i--) {
    const f = falling[i];
    f.age += dt;
    f.vel.y -= GRAV * dt;
    if (f.supported) f.ang.addScaledVector(f.tip, dt);
    const oldY = f.pos.y;
    f.pos.addScaledVector(f.vel, dt);
    const w = f.ang.length();
    if (w > 1e-4) { _ax.copy(f.ang).divideScalar(w); _q.setFromAxisAngle(_ax, w * dt); f.q.premultiply(_q); }
    let support = false, hit = false;
    const s = f.samples;
    for (let k = 0; k < s.length; k += 3) {
      _v.set(s[k], s[k + 1], s[k + 2]).applyQuaternion(f.q).add(f.pos);
      if (_v.y < 0.2 || solidF(_v.x, _v.y, _v.z)) {
        if (Math.hypot(s[k], s[k + 1], s[k + 2]) < 2.2) support = true;
        else { hit = true; break; }
      }
    }
    const hard = support && (f.vel.y < -11 || f.maxR < 2.4);
    if (hit || hard || f.age > 4.5 || f.pos.y < -15) { shatter(f); falling.splice(i, 1); continue; }
    f.supported = support;
    if (support) { f.pos.y = oldY; f.vel.y = 0; f.vel.x *= 0.92; f.vel.z *= 0.92; }
  }
}
function shatter(f) {
  scene.remove(f.mesh);
  f.mesh.geometry.dispose();
  const keep = Math.min(1, 900 / f.n);
  _e.setFromQuaternion(f.q);
  const rot = { x: _e.x, y: _e.y, z: _e.z };
  const l = f.list;
  let cx = 0, cy = 0, cz = 0;
  for (let k = 0; k < f.n; k++) {
    const x = l[k * 4], y = l[k * 4 + 1], z = l[k * 4 + 2], id = l[k * 4 + 3];
    _v.set(x + 0.5 - f.px, y + 0.5 - f.py, z + 0.5 - f.pz).applyQuaternion(f.q);
    _w.crossVectors(f.ang, _v);
    _v.add(f.pos);
    cx += _v.x; cy += _v.y; cz += _v.z;
    if (id === TNT) triggerTNT(_v.x, _v.y, _v.z);
    if (Math.random() > keep) continue;
    spawnDebris(_v.x, _v.y + 0.15, _v.z,
      f.vel.x * 0.6 + _w.x * 0.6 + (Math.random() - 0.5) * 3,
      Math.max(0, f.vel.y * -0.15) + Math.random() * 4 + 1,
      f.vel.z * 0.6 + _w.z * 0.6 + (Math.random() - 0.5) * 3,
      voxelColor(x, y, z, id), 0.8 + Math.random() * 0.15, rot);
  }
  cx /= f.n; cy /= f.n; cz /= f.n;
  const nd = Math.min(40, 6 + f.n / 10) | 0;
  for (let k = 0; k < nd; k++) spawnP(SMOKE, cx + (Math.random() - 0.5) * 4, cy, cz + (Math.random() - 0.5) * 4, (Math.random() - 0.5) * 4, Math.random() * 2, (Math.random() - 0.5) * 4, 1 + Math.random() * 1.2, 0.6, 1.6);
  destroyed += f.n;
  const att = 1 / (1 + Math.hypot(cx - camTarget.x, cz - camTarget.z) / 25);
  shake = Math.max(shake, Math.min(0.9, f.n / 500) * (0.4 + att));
  sCrash(Math.min(1, f.n / 300), 0.4 + att * 0.6);
}
