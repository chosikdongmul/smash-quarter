'use strict';
// 캐릭터 애니메이션 (자세 섞기, 행동 act)

// ================= 애니메이션 (자세 섞기) =================
const POSE0 = { by: 0, bsx: 1, bsy: 1, brx: 0, bry: 0, brz: 0, tx: 0, ty: 0, hx: 0, alx: 0, alz: -0.08, arx: 0, arz: 0.08, llx: 0, lrx: 0, wp: 0, cape: 0.1 };
const PKEYS = Object.keys(POSE0);
const P = { ...POSE0 }, CUR = { ...POSE0 };
let act = null, animT = 0, castGlow = 0, recoil = 0, stepPhase = 0, aimPitch = 0;
const wrapA = a => Math.atan2(Math.sin(a), Math.cos(a));
function startAct(o) { if (act) endAct(); act = Object.assign({ t: 0 }, o); }
function endAct() {
  if (!act) return;
  const a = act; act = null;
  if (a.end) a.end(a);
  CUR.brx = wrapA(CUR.brx); CUR.bry = wrapA(CUR.bry);
}
function updateAct(dt) {
  if (!act) return;
  act.t += dt;
  if (act.update(act, dt) === false) endAct();
}
function footDust() {
  const col = groundCol(pl.pos.x, pl.pos.y, pl.pos.z);
  for (let k = 0; k < 3; k++) spawnP(DUST, pl.pos.x + rnd(0.2), pl.pos.y + 0.1, pl.pos.z + rnd(0.2), rnd(0.8), 0.8 + Math.random(), rnd(0.8), 0.4 + Math.random() * 0.2, 0.15, 0.32, col);
}
function applyPose(Q) {
  const r = rig;
  r.body.position.y = 0.85 + Q.by;
  r.body.scale.set(Q.bsx, Q.bsy, Q.bsx);
  r.body.rotation.set(Q.brx, Q.bry, Q.brz);
  r.torsoG.rotation.set(Q.tx, Q.ty, 0);
  r.headG.rotation.x = Q.hx;
  r.armL.rotation.set(Q.alx, 0, Q.alz);
  r.armR.rotation.set(Q.arx, 0, Q.arz);
  r.legL.rotation.x = Q.llx; r.legR.rotation.x = Q.lrx;
  r.hand.rotation.x = Q.wp;
  if (r.cape) r.cape.rotation.x = Q.cape;
}
function lerpAngle(a, b, t) { return a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * t; }
function updatePlayerVisual(dt) {
  const p = pl.pos;
  pl.visY = (act && act.scripted) || Math.abs(p.y - pl.visY) > 3 ? p.y : pl.visY + (p.y - pl.visY) * Math.min(1, dt * 16);
  pg.position.set(p.x, pl.visY, p.z);
  pg.rotation.y = lerpAngle(pg.rotation.y, pl.yaw, 1 - Math.exp(-18 * dt));
  animT += dt;
  const sp = Math.hypot(pl.vel.x, pl.vel.z), amt = Math.min(1, sp / 6);
  if (pl.onGround) pl.walk += sp * dt * 1.45;
  const run = Math.min(1, Math.max(0, (sp - 7) / 5));
  Object.assign(P, POSE0);
  const s = Math.sin(pl.walk);
  if (pl.onGround || (act && act.vel)) {
    P.llx = s * (0.9 + run * 0.35) * amt; P.lrx = -s * (0.9 + run * 0.35) * amt;
    P.alx = -s * (0.7 + run * 0.5) * amt; P.arx = s * (0.7 + run * 0.5) * amt;
    P.by = -Math.abs(s) * (0.06 + run * 0.05) * amt + 0.02 * amt;
    P.brx = (0.12 + run * 0.2) * amt; P.ty = s * 0.15 * amt;
    const br = Math.sin(animT * 2.2) * (1 - amt);
    P.by += br * 0.015; P.alz -= br * 0.04; P.arz += br * 0.04; P.hx = br * 0.03;
  } else if (pl.vel.y > 0) {
    P.llx = 0.9; P.lrx = -0.5; P.alz = -1.1; P.arz = 1.1; P.bsy = 1.07; P.bsx = 0.96;
  } else {
    P.llx = 0.35; P.lrx = 0.15; P.alz = -0.75; P.arz = 0.75; P.brx = -0.06;
  }
  if (pl.land > 0) {
    pl.land -= dt;
    const k = Math.max(0, pl.land / 0.22) * pl.landK;
    P.bsy -= 0.26 * k; P.bsx += 0.14 * k; P.by -= 0.22 * k; P.alz -= 0.4 * k; P.arz += 0.4 * k;
  }
  P.cape = 0.1 + Math.min(1.1, sp * 0.12) + (pl.onGround ? 0 : 0.35) + Math.sin(animT * 8) * 0.06 * amt;
  const ph = Math.floor(pl.walk / Math.PI);
  if (ph !== stepPhase) { stepPhase = ph; if (pl.onGround && sp > 3) footDust(); }
  recoil = Math.max(0, recoil - dt * 6);
  castGlow = Math.max(0, castGlow - dt * 2.5);
  // 직업별 무기 드는 자세
  if (cls === 'warrior') { P.arx = -0.45 + P.arx * 0.3; P.arz = 0.12; }
  else if (cls === 'mage') { P.arx = -0.35 + P.arx * 0.3; P.arz = 0.12; }
  else if (cls === 'rogue') { P.arx = -0.5 + P.arx * 0.3; P.alx = -0.5 + P.alx * 0.3; P.arz = 0.18; P.alz = -0.18; P.wp = 1.2; P.by = (P.by || 0) - 0.05; }
  else {
    const up = -Math.PI / 2 - aimPitch - recoil * 0.3;
    P.arx = up; P.alx = up + 0.05; P.alz = 0.55; P.arz = -0.05; P.wp = Math.PI / 2; P.ty = -0.12;
    P.brx -= recoil * 0.07;
  }
  if (act && act.pose) act.pose(P, act);
  if (cls === 'mage' && !(act && act.keepWp)) P.wp = -P.arx * 0.85;
  const a = 1 - Math.exp(-(act ? 30 : 15) * dt), snap = act && act.snap;
  for (const k of PKEYS) CUR[k] = snap && snap.includes(k) ? P[k] : CUR[k] + (P[k] - CUR[k]) * a;
  applyPose(CUR);
  // 2단 점프 공중제비
  if (pl.flipT > 0) {
    pl.flipT -= dt;
    const k = 1 - Math.max(0, pl.flipT) / 0.42;
    rig.body.rotation.x += (1 - (1 - k) ** 2) * Math.PI * 2;
  }
  if (rig.glow) rig.glow.scale.setScalar(0.8 + castGlow * 2 + Math.sin(animT * 6) * 0.08);
}

const SPAWN = { x: 0, z: 48 };
function spawnPlayer() {
  const x = SPAWN.x, z = SPAWN.z;
  pl.pos.set(x + 0.5, heightAt(x, z) + 0.01, z + 0.5);
  unstick();
  pl.vel.set(0, 0, 0);
  pl.yaw = Math.PI;
  pl.visY = pl.pos.y;
  camTarget.set(pl.pos.x, pl.pos.y + 1, pl.pos.z);
}
