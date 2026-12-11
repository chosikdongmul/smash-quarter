'use strict';
// 직업별 기본 공격 (좌클릭)

// ---------- 기본 공격 (좌클릭) ----------
let basicCd = 0, comboN = 0, comboT = 0;
// 직업별 기본 공격 함수는 각 직업 파일의 defineClass(basic)에 있다
function useBasic() {
  const r = aimDirs();
  if (!r) return;
  basicCd = BASIC[cls](r.hd, r.dir);
}
const NO_COOLDOWN = true;
function useSkill(i) {
  const s = skills[i];
  if (!skillOpen(cls, s)) return;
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
