'use strict';
// 직업별 기본 공격 (좌클릭)

// ---------- 기본 공격 (좌클릭) ----------
let basicCd = 0, comboN = 0, comboT = 0;
// 직업별 기본 공격 함수는 각 직업 파일의 defineClass(basic)에 있다
function useBasic() {
  const r = aimDirs();
  if (!r) return;
  useCM(basicMods());
  basicCd = BASIC[cls](r.hd, r.dir);
  useCM(CM0);
}
// extra: 추가 시전 강화로 한 번 더 쓰는 것 (쿨타임·예약 없음)
function useSkill(i, extra) {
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
  // 샌드박스는 쿨타임 없음 (누르고 있으면 0.25초마다). 웨이브는 기술의 cd × 쿨타임 감소 강화
  if (!extra) cds[i] = gameMode === 'sandbox' ? Math.min(s.cd, 0.25) : s.cd * skillCdMul(s.id);
  if (!s.move) { pl.vel.x = 0; pl.vel.z = 0; castLock = Math.max(castLock, s.lock ?? 0.3); }
  useCM(skillMods(s.id));
  SK[s.id](s, chest, dir, hd);
  useCM(CM0);
  if (!extra) queueExtra(i);
}
