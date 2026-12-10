'use strict';
// 직업별 기본 공격 (좌클릭)

// ---------- 기본 공격 (좌클릭) ----------
let basicCd = 0, comboN = 0, comboT = 0;
const BASIC = {};
BASIC.warrior = (hd) => {
  comboN = comboT > 0 ? (comboN + 1) % 3 : 0;
  const n = comboN, heavy = n === 2, flip = n === 1;
  sWhoosh(heavy ? 0.9 : 0.6);
  startAct({ id: 'basic', dur: heavy ? 0.34 : 0.24, busy: true, moveMul: 0.35, flip: !flip, hd: hd.clone(), update(a) {
    if (!a.hit && a.t > (heavy ? 0.12 : 0.06)) {
      a.hit = true;
      const x = pl.pos.x + a.hd.x * 1.6, z = pl.pos.z + a.hd.z * 1.6, y = pl.pos.y;
      sSlash();
      if (heavy) {
        slashFx(pl.pos.x, y + 1.1, pl.pos.z, pl.yaw, { tilt: Math.PI / 2 - 0.15, scale: 1.4, color: 0x8fc8ff, dur: 0.24 });
        explode(x, y + 0.6, z, 2.4, 1.6, { kind: 'hit', ...MELEE, debris: 24, speed: 11, push: { x: a.hd.x, z: a.hd.z }, force: 7, self: false, dust: 6, src: pl.pos });
        shockwave(x, y + 0.3, z, { r1: 4.5, dur: 0.24, color: 0x8fc8ff });
        sparkBurst(x, y + 1, z, 10, 10, [0.6, 0.85, 1]);
        hitstop = 0.04; shake = Math.max(shake, 0.45); zoomPunch = Math.max(zoomPunch, 0.03);
      } else {
        slashFx(pl.pos.x, y + 1.0, pl.pos.z, pl.yaw, { flip: a.flip, tilt: a.flip ? -0.25 : 0.25, color: 0xcfe6ff, scale: 1.05 });
        explode(x, y + 0.9, z, 1.8, 1.4, { kind: 'hit', ...MELEE, debris: 14, speed: 9, push: { x: a.hd.x, z: a.hd.z }, force: 5, self: false, dust: 3, src: pl.pos });
        shake = Math.max(shake, 0.18);
      }
    }
    return a.t < a.dur;
  }, pose: heavy ? (Q, a) => {
    const k = a.t / a.dur, sw = k < 0.35 ? k / 0.35 : 1;
    Q.arx = -2.9 + sw * 2.4; Q.wp = 1.5; Q.alx = -0.4; Q.brx = -0.15 + sw * 0.55; Q.by = -0.15 * sw; Q.llx = 0.6; Q.lrx = -0.5; Q.cape = 1.2;
  } : slashPose });
  comboT = 0.75;
  return heavy ? 0.36 : 0.26;
};
// 도적: 빠른 단검 3연격 (마지막은 회전 베기)
BASIC.rogue = (hd) => {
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
};
const manaGeo = new THREE.IcosahedronGeometry(0.26, 1), manaMat = new THREE.MeshBasicMaterial({ color: 0xf2e6ff });
const manaGlowMat = new THREE.SpriteMaterial({ map: glowTex, color: 0xb070ff, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true });
BASIC.mage = () => {
  castAct('thrust', 0.22); castGlow = 0.6;
  const o = tipPos(), d = aim.p.clone().sub(o).normalize();
  const g = new THREE.Group();
  g.add(new THREE.Mesh(manaGeo, manaMat));
  const sp = new THREE.Sprite(manaGlowMat); sp.scale.setScalar(1.8); g.add(sp);
  scene.add(g);
  projs.push({ type: 'mana', mesh: g, pos: o, dir: d, speed: 38, t: 0, life: 1.6, R: 2.0, power: 1.4, debris: 60, exo: { fire: false, ringColor: 0xc08aff, lightColor: 0xa070ff } });
  sWhoosh(0.35);
  return 0.28;
};
BASIC.gunner = () => {
  for (let k = 0; k < 3; k++) later(k * 0.055, () => {
    const { m } = fireBullets(1, 0.012, 1.3, 1.05);
    muzzleFlash(m, 0.9); ejectCasing();
    recoil = Math.min(1.2, recoil + 0.4); shake = Math.max(shake, 0.06);
    sGun();
  });
  return 0.34;
};
function useBasic() {
  const r = aimDirs();
  if (!r) return;
  basicCd = BASIC[cls](r.hd, r.dir);
}
const NO_COOLDOWN = true;
function useSkill(i) {
  const s = skills[i];
  const chest = new V3(pl.pos.x, pl.pos.y + 1.15, pl.pos.z);
  const dir = aim.p.clone().sub(chest);
  if (dir.lengthSq() < 1e-4) return;
  dir.normalize();
  const hd = new V3(dir.x, 0, dir.z);
  if (hd.lengthSq() < 1e-4) hd.set(Math.sin(pl.yaw), 0, Math.cos(pl.yaw));
  hd.normalize();
  pl.yaw = Math.atan2(hd.x, hd.z);
  pg.rotation.y = lerpAngle(pg.rotation.y, pl.yaw, 0.6);
  pg.updateMatrixWorld(true);
  // 쿨타임 없음 (테스트용): 누르고 있으면 0.25초마다 다시 쓴다. 원래대로 하려면 NO_COOLDOWN = false
  cds[i] = NO_COOLDOWN ? Math.min(s.cd, 0.25) : s.cd;
  if (!s.move) { pl.vel.x = 0; pl.vel.z = 0; castLock = Math.max(castLock, s.lock ?? 0.3); }
  SK[s.id](s, chest, dir, hd);
}
