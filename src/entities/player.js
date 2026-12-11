'use strict';
// 플레이어 이동·점프·대시 물리

// ================= 플레이어 물리 =================
const pl = { pos: new V3(), vel: new V3(), onGround: false, yaw: Math.PI, walk: 0, visY: 0, land: 0, landK: 0, dj: false, flipT: 0 };
const RUN = 12, JUMP_V = 14, DJUMP_V = 16, DASH_V = 32, DASH_T = 0.17, DASH_CD = 0.55;
let jumpQ = 0, dashQ = 0, dashCd = 0;
const CLS_TINT = { warrior: 0x8fc8ff, mage: 0xc08aff, gunner: 0xffb347, rogue: 0x9a7bff };
const PR = 0.3, PH = 1.7;
function solidP(ix, iy, iz) {
  if (iy < 0 || iy >= H) return false;
  return getS(ix, iy, iz) !== 0;   // 아직 안 만들어진 곳(-1)은 벽 취급
}
function collides(x, y, z) {
  const ax = Math.floor(x - PR), bx = Math.floor(x + PR - 1e-4);
  const ay = Math.floor(y), by = Math.floor(y + PH - 1e-4);
  const az = Math.floor(z - PR), bz = Math.floor(z + PR - 1e-4);
  for (let iy = ay; iy <= by; iy++) for (let iz = az; iz <= bz; iz++) for (let ix = ax; ix <= bx; ix++)
    if (solidP(ix, iy, iz)) return true;
  return false;
}
// 2단 점프: 발밑에서 펑 터지며 한 바퀴 돈다
function doubleJump() {
  const p = pl.pos, col = CLS_TINT[cls];
  pl.vel.y = DJUMP_V; pl.flipT = 0.42;
  shockwave(p.x, p.y + 0.1, p.z, { r1: 5, dur: 0.3, color: col });
  shockwave(p.x, p.y + 0.3, p.z, { r1: 2.6, dur: 0.2, color: 0xffffff });
  for (let j = 0; j < 18; j++) {
    const a = j / 18 * Math.PI * 2;
    spawnP(GLOW, p.x + Math.cos(a) * 0.4, p.y + 0.1, p.z + Math.sin(a) * 0.4, Math.cos(a) * 7, -1.5, Math.sin(a) * 7, 0.35, 0.22, 0.05, hexRgb(col));
  }
  for (let j = 0; j < 6; j++) spawnP(SMOKE, p.x + rnd(0.5), p.y, p.z + rnd(0.5), rnd(2), -1, rnd(2), 0.6, 0.3, 0.9);
  shake = Math.max(shake, 0.15);
  sPop();
}
// 대시: 커서 쪽으로 샥
function dash() {
  let dx = aim.p.x - pl.pos.x, dz = aim.p.z - pl.pos.z, d = Math.hypot(dx, dz);
  if (d < 0.3) { dx = Math.sin(pl.yaw); dz = Math.cos(pl.yaw); d = 1; }
  dx /= d; dz /= d;
  dashCd = DASH_CD;
  pl.yaw = Math.atan2(dx, dz);
  const dir = new V3(dx, 0, dz), col = CLS_TINT[cls], p = pl.pos;
  shockwave(p.x - dx * 0.5, p.y + 1, p.z - dz * 0.5, { dir, r1: 2.6, dur: 0.18, color: col, opacity: 0.8 });
  if (pl.onGround) dustRing(p.x, p.y, p.z, 12, 3, 6, groundCol(p.x, p.y, p.z), 0.4);
  sDash();
  startAct({ id: 'dash', dur: DASH_T, moveMul: 1, vel: { x: dx * DASH_V, z: dz * DASH_V }, update(a) {
    pl.vel.y = Math.max(0, pl.vel.y * 0.5);
    for (let j = 0; j < 2; j++) speedLine(pl.pos.x - dx * 0.6 + rnd(0.4), pl.pos.y + 0.3 + Math.random() * 1.4, pl.pos.z - dz * 0.6 + rnd(0.4), dir, 1.6 + Math.random() * 1.6, { dur: 0.14, color: col, w: 0.05 });
    spawnP(GLOW, pl.pos.x + rnd(0.3), pl.pos.y + 0.5 + Math.random(), pl.pos.z + rnd(0.3), -dx * 3, 0.5, -dz * 3, 0.25, 0.18, 0.04, hexRgb(col));
    return a.t < a.dur;
  }, end() { pl.vel.x *= 0.45; pl.vel.z *= 0.45; },
  pose(Q) { Q.brx = 0.45; Q.by = -0.08; Q.llx = -0.6; Q.lrx = 0.7; Q.alx = 0.8; Q.arx = Math.min(Q.arx, 0.4); Q.cape = 1.5; } });
}
function unstick() {
  let guard = 0;
  while (collides(pl.pos.x, pl.pos.y, pl.pos.z) && guard++ < H) pl.pos.y = Math.floor(pl.pos.y) + 1;
}

const keys = {};
function updatePlayer(dt) {
  if (act && act.scripted) return;
  const fx = -Math.sin(camYaw), fz = -Math.cos(camYaw), rx = Math.cos(camYaw), rz = -Math.sin(camYaw);
  let ix = 0, iz = 0;
  if (keys.KeyW || keys.ArrowUp) { ix += fx; iz += fz; }
  if (keys.KeyS || keys.ArrowDown) { ix -= fx; iz -= fz; }
  if (keys.KeyD || keys.ArrowRight) { ix += rx; iz += rz; }
  if (keys.KeyA || keys.ArrowLeft) { ix -= rx; iz -= rz; }
  // 모바일 이동 스틱 (화면 위 = 카메라 앞)
  if (touchMove.x || touchMove.y) { ix += fx * -touchMove.y + rx * touchMove.x; iz += fz * -touchMove.y + rz * touchMove.x; }
  const il = Math.hypot(ix, iz);
  castLock -= dt;
  const SPEED = castLock > 0 ? 0 : RUN * (pl.spdMul || 1) * (dragon ? 1.55 : 1) * (act ? act.moveMul ?? 1 : 1) * (bzHold ? 0.35 : 1);
  const tx = il ? ix / il * SPEED : 0, tz = il ? iz / il * SPEED : 0;
  if (act && act.vel) { pl.vel.x = act.vel.x; pl.vel.z = act.vel.z; }
  else {
    const k = 1 - Math.exp(-(pl.onGround ? 14 : 2.5) * dt);
    pl.vel.x += (tx - pl.vel.x) * k;
    pl.vel.z += (tz - pl.vel.z) * k;
  }
  jumpQ -= dt; dashQ -= dt; dashCd -= dt;
  if (jumpQ > 0 && !(act && act.busy)) {
    if (pl.onGround) { jumpQ = 0; pl.vel.y = JUMP_V; pl.onGround = false; pl.dj = true; sJump(); }
    else if (pl.dj) { jumpQ = 0; pl.dj = false; doubleJump(); }
  }
  if (dashQ > 0 && dashCd <= 0 && !(act && act.busy)) { dashQ = 0; dash(); }
  pl.vel.y = Math.max(-45, pl.vel.y - GRAV * dt);
  const p = pl.pos;
  // 한 칸 턱은 점프 없이 올라간다. 방금 턱을 올랐거나 살짝 떨어지는 중(0.15초)이어도 허용
  pl.gT = pl.onGround ? 0 : (pl.gT || 0) + dt;
  const canStep = pl.onGround || (pl.gT < 0.15 && pl.vel.y <= 0.5);
  const nx = p.x + pl.vel.x * dt;
  if (!collides(nx, p.y, p.z)) p.x = nx;
  else if (canStep && !collides(nx, p.y + 1.02, p.z) && !collides(p.x, p.y + 1.02, p.z)) { p.y = Math.floor(p.y + 0.02) + 1.02; p.x = nx; pl.vel.y = Math.max(pl.vel.y, 0); }
  else pl.vel.x = 0;
  const nz = p.z + pl.vel.z * dt;
  if (!collides(p.x, p.y, nz)) p.z = nz;
  else if (canStep && !collides(p.x, p.y + 1.02, nz) && !collides(p.x, p.y + 1.02, p.z)) { p.y = Math.floor(p.y + 0.02) + 1.02; p.z = nz; pl.vel.y = Math.max(pl.vel.y, 0); }
  else pl.vel.z = 0;
  const ny = p.y + pl.vel.y * dt;
  if (!collides(p.x, ny, p.z)) { p.y = ny; pl.onGround = false; }
  else {
    if (pl.vel.y < 0) {
      const sy = Math.floor(ny) + 1;
      if (!collides(p.x, sy, p.z) && sy <= p.y + 0.01) p.y = sy;
      if (!pl.onGround && pl.vel.y < -7) {
        pl.land = 0.22; pl.landK = Math.min(1, -pl.vel.y / 24);
        if (pl.vel.y < -15) { dustRing(p.x, p.y, p.z, 14, 3, 6, groundCol(p.x, p.y, p.z), 0.4); shake = Math.max(shake, 0.2); }
      }
      pl.onGround = true; pl.dj = false;
    }
    pl.vel.y = 0;
  }
  unstick();
  if (p.y < -20) spawnPlayer();
}
