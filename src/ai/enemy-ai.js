'use strict';
// 적 AI: 플레이어 쪽으로 걸어오고, 1칸 턱은 올라서고, 더 높으면 뛰어넘거나 부수고, 붙으면 공격.
// 궁수는 거리를 두고 화살을 쏜다. 방패병은 막히면 바로 부수며 밀고 들어온다.

function eCollides(x, y, z, r, h) {
  const ax = Math.floor(x - r), bx = Math.floor(x + r - 1e-4);
  const ay = Math.floor(y), by = Math.floor(y + h - 1e-4);
  const az = Math.floor(z - r), bz = Math.floor(z + r - 1e-4);
  for (let iy = ay; iy <= by; iy++) for (let iz = az; iz <= bz; iz++) for (let ix = ax; ix <= bx; ix++) {
    if (iy < 0 || iy >= H) continue;
    if (getS(ix, iy, iz) !== 0) return true;   // 아직 안 만들어진 곳(-1)도 벽
  }
  return false;
}

// 앞을 막은 블록을 부순다 (폭발 없이 조용히: 수십 명이 동시에 부숴도 화면이 흔들리지 않게)
function eBreak(e, fx, fz) {
  const T = e.T, cx = e.pos.x + fx * (T.r + 0.6), cz = e.pos.z + fz * (T.r + 0.6);
  const w = Math.ceil(T.r), x0 = Math.floor(cx) - w, x1 = Math.floor(cx) + w, z0 = Math.floor(cz) - w, z1 = Math.floor(cz) + w;
  const y0 = Math.floor(e.pos.y), y1 = Math.floor(e.pos.y + T.h);
  let any = false, bx0 = 1e9, by0 = 1e9, bz0 = 1e9, bx1 = -1e9, by1 = -1e9, bz1 = -1e9;
  for (let y = y0; y <= y1; y++) for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) {
    const id = get(x, y, z);
    if (!id || id === BEDROCK || MAT[id].hard > 1.6) continue;
    setV(x, y, z, 0); any = true;
    if (id === TNT) triggerTNT(x + 0.5, y + 0.5, z + 0.5);
    if (x < bx0) bx0 = x; if (x > bx1) bx1 = x; if (y < by0) by0 = y; if (y > by1) by1 = y; if (z < bz0) bz0 = z; if (z > bz1) bz1 = z;
    if (Math.random() < 0.5) spawnDebris(x + 0.5, y + 0.5, z + 0.5, fx * 4 + rnd(2), 2 + Math.random() * 3, fz * 4 + rnd(2), voxelColor(x, y, z, id), 0.4 + Math.random() * 0.3);
  }
  if (any) collapse(bx0 - 1, by0 - 1, bz0 - 1, bx1 + 1, by1 + 1, bz1 + 1, { x: e.pos.x, z: e.pos.z });
  return any;
}

function enemyAttack(e, dist, dx, dz) {
  const T = e.T, p = e.pos;
  if (T.ranged) {
    const hx = p.x + Math.sin(e.yaw) * 0.4, hz = p.z + Math.cos(e.yaw) * 0.4;
    shootArrow(hx, p.y + 1.25, hz, pl.pos.x + pl.vel.x * 0.2, pl.pos.y + 0.9, pl.pos.z + pl.vel.z * 0.2, 24, T.dmg);
    sWhoosh(0.25);
    return;
  }
  const ddy = pl.pos.y - p.y;
  if (T.breaker) shockwave(p.x + dx / dist * 1.2, p.y + 0.15, p.z + dz / dist * 1.2, { r1: 3, dur: 0.25, color: 0xd8c8a8 });
  if (dist < T.reach + 0.5 && ddy > -1.5 && ddy < T.h) hurtPlayer(T.dmg, { x: dx / dist, z: dz / dist }, T.kb);
}

function updateEnemies(dt) {
  const n = enemies.length;
  for (let i = n - 1; i >= 0; i--) {
    const e = enemies[i];
    if (e.dead || e.pos.y < -20) { removeEnemyAt(i); continue; }
    const T = e.T, p = e.pos;
    e.cd -= dt; e.flash -= dt; e.breakCd -= dt; e.stun -= dt;
    e.atkAnim = Math.max(0, e.atkAnim - dt * 4);
    // 빙결: 공격·이동·회전 모두 멈춘다
    if (e.frozen > 0) {
      e.frozen -= dt; e.atkT = 0; e.stun = Math.max(e.stun, 0.05);
      if (e.frozen <= 0) iceBurst(e);
    }
    let dx = pl.pos.x - p.x, dz = pl.pos.z - p.z;
    const dist = Math.hypot(dx, dz) || 1e-3;
    // 너무 멀어지면(월드가 안 만들어진 곳) 없앤다: 웨이브가 다시 보낸다
    if (dist > 100) { removeEnemyAt(i); if (typeof wave !== 'undefined') wave.toSpawn++; continue; }
    const playerOk = !plHp.dead;

    // 공격 (준비 동작 뒤 판정)
    if (e.atkT > 0) {
      e.atkT -= dt;
      if (e.atkT <= 0) { e.atkAnim = 1; if (playerOk) enemyAttack(e, dist, dx, dz); e.cd = T.cd; }
    } else if (playerOk && e.cd <= 0 && e.onGround && e.stun <= 0 && !(e.frozen > 0)) {
      const ddy = pl.pos.y - p.y;
      if (T.ranged) {
        if (dist < T.range && dist > 3) {
          const hy = p.y + 1.3, ty = pl.pos.y + 1, L = Math.hypot(dx, ty - hy, dz);
          if (!raycastVoxel(p.x, hy, p.z, dx / L, (ty - hy) / L, dz / L, L - 0.5, false)) e.atkT = T.windup;
          else e.cd = 0.5;
        }
      } else if (dist < T.reach && ddy > -1.5 && ddy < T.h) e.atkT = T.windup;
    }

    // 원하는 이동 방향
    let want = playerOk ? 1 : 0;
    if (T.ranged) { if (dist < T.keep) want = -0.7; else if (dist < T.range * 0.85) want = 0; }
    else if (dist < T.reach * 0.7) want = 0;
    if (e.atkT > 0) want = 0;
    let tx = dx / dist * want, tz = dz / dist * want;
    // 서로 밀어내기
    for (let j = 0; j < enemies.length; j++) {
      const o = enemies[j];
      if (o === e || o.dead) continue;
      const ox = p.x - o.pos.x, oz = p.z - o.pos.z, rr = T.r + o.r + 0.15, d2 = ox * ox + oz * oz;
      if (d2 < rr * rr && d2 > 1e-6) { const d = Math.sqrt(d2), k = (rr - d) / rr * 2; tx += ox / d * k; tz += oz / d * k; }
    }
    { // 플레이어 몸에 겹치지 않게
      const rr = T.r + PR + 0.1;
      if (dist < rr) { tx -= dx / dist * 2; tz -= dz / dist * 2; }
    }
    tx *= T.speed; tz *= T.speed;
    const k = e.stun > 0 ? 1 - Math.exp(-(e.onGround ? 3 : 0.3) * dt) : 1 - Math.exp(-(e.onGround ? 10 : 1.5) * dt);
    if (e.stun > 0) { tx = 0; tz = 0; }
    e.vel.x += (tx - e.vel.x) * k; e.vel.z += (tz - e.vel.z) * k;
    e.vel.y = Math.max(-40, e.vel.y - GRAV * dt);
    if ((want !== 0 || dist < 6) && !(e.frozen > 0)) { const ty = Math.atan2(dx, dz); let dy = ty - e.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); e.yaw += dy * Math.min(1, dt * 8); }

    // 이동 (축마다, 1칸 턱은 올라섬)
    let blocked = false;
    const nx = p.x + e.vel.x * dt;
    if (!eCollides(nx, p.y, p.z, T.r, T.h)) p.x = nx;
    else if (e.onGround && !eCollides(nx, p.y + 1.02, p.z, T.r, T.h) && !eCollides(p.x, p.y + 1.02, p.z, T.r, T.h)) { p.y += 1.02; p.x = nx; }
    else { e.vel.x = 0; blocked = true; }
    const nz = p.z + e.vel.z * dt;
    if (!eCollides(p.x, p.y, nz, T.r, T.h)) p.z = nz;
    else if (e.onGround && !eCollides(p.x, p.y + 1.02, nz, T.r, T.h) && !eCollides(p.x, p.y + 1.02, p.z, T.r, T.h)) { p.y += 1.02; p.z = nz; }
    else { e.vel.z = 0; blocked = true; }
    const ny = p.y + e.vel.y * dt;
    if (!eCollides(p.x, ny, p.z, T.r, T.h)) { p.y = ny; e.onGround = false; }
    else {
      if (e.vel.y < 0) { const sy = Math.floor(ny) + 1; if (!eCollides(p.x, sy, p.z, T.r, T.h) && sy <= p.y + 0.01) p.y = sy; e.onGround = true; }
      e.vel.y = 0;
    }
    if (e.onGround && Math.hypot(e.vel.x, e.vel.z) > 0.5) e.walk += dt * Math.hypot(e.vel.x, e.vel.z) * 2.2;

    // 막혔을 때: 뛰어넘기 → 그래도 안 되면 부수기 (방패병은 바로 부숨)
    if (blocked && want > 0 && e.onGround) {
      e.stuck += dt;
      const fx = dx / dist, fz = dz / dist;
      if ((T.breaker ? e.stuck > 0.25 : e.stuck > 1.2) && e.breakCd <= 0) {
        if (eBreak(e, fx, fz)) { e.atkAnim = 1; e.breakCd = T.breaker ? 0.5 : 0.9; }
        e.stuck = 0;
      } else if (!T.breaker && e.stuck > 0.15 && e.stuck < 1.2) { e.vel.y = 11.5; e.onGround = false; }
    } else if (!blocked) e.stuck = Math.max(0, e.stuck - dt);
  }
}
