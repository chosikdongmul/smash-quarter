'use strict';
// 전투: 피해 판정의 연결점.
// 체력이 있는 대상(적, 상대 플레이어)은 addCombatant로 등록한다.
// 기술은 블록을 부술 때 explode()를 거치고, explode가 damageArea()를 부르므로
// 기술을 따로 고치지 않아도 등록된 대상에게 범위 피해가 들어간다.
//
// 대상 모양: { pos: V3(발 위치), r: 몸 반지름, team: 'p1' 같은 편 이름, hit(dmg, dir, src) }
// src: 피해를 준 쪽 ({ team } 정도). 같은 편이면 피해를 주지 않는다.

const combatants = new Set();
function addCombatant(t) { combatants.add(t); return t; }
function removeCombatant(t) { combatants.delete(t); }

// 몸통 상자 (발 위치에서 높이 h, 가로 반지름 r에 여유 조금)
const UNIT_PAD = 0.15;
function unitAt(x, y, z) {
  for (const t of combatants) {
    const r = t.r + UNIT_PAD, dy = y - t.pos.y;
    if (Math.abs(x - t.pos.x) < r && Math.abs(z - t.pos.z) < r && dy >= 0 && dy <= (t.h ?? 1.8)) return t;
  }
  return null;
}
// 광선이 처음 닿는 대상과 거리 (상자 슬랩 검사). 총알처럼 바로 맞는 공격이 적 몸에서 멈추게 한다
function rayUnit(ox, oy, oz, dx, dy, dz, maxDist) {
  let best = null, bt = maxDist;
  for (const t of combatants) {
    const r = t.r + UNIT_PAD, lo = [t.pos.x - r, t.pos.y, t.pos.z - r], hi = [t.pos.x + r, t.pos.y + (t.h ?? 1.8), t.pos.z + r];
    const o = [ox, oy, oz], d = [dx, dy, dz];
    let t0 = 0, t1 = bt;
    for (let a = 0; a < 3 && t0 <= t1; a++) {
      if (Math.abs(d[a]) < 1e-9) { if (o[a] < lo[a] || o[a] > hi[a]) t0 = Infinity; continue; }
      let ta = (lo[a] - o[a]) / d[a], tb = (hi[a] - o[a]) / d[a];
      if (ta > tb) { const s = ta; ta = tb; tb = s; }
      if (ta > t0) t0 = ta; if (tb < t1) t1 = tb;
    }
    if (t0 <= t1 && t0 < bt) { bt = t0; best = t; }
  }
  return best ? { unit: best, t: bt } : null;
}

// 반경 R 안의 대상에게 거리에 따라 줄어드는 피해 (power는 explode의 위력과 같은 단위)
const DMG_PER_POWER = 10;
function damageArea(x, y, z, R, power, src = null) {
  if (!combatants.size) return;
  for (const t of combatants) {
    if (src && t.team && t.team === src.team) continue;
    const dx = t.pos.x - x, dy = t.pos.y + 1 - y, dz = t.pos.z - z;
    const d = Math.hypot(dx, dy, dz);
    if (d > R + t.r) continue;
    const k = 1 - Math.max(0, d - t.r) / R;
    const dir = d > 1e-3 ? new V3(dx / d, dy / d, dz / d) : new V3(0, 1, 0);
    t.hit(power * k * DMG_PER_POWER, dir, src);
  }
}
