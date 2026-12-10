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
// 판정은 보이는 것보다 넉넉하게 (그래야 맞은 느낌이 난다): 몸통 상자 여유, 폭발 반경 배율
const UNIT_PAD = 0.35, HIT_GROW = 1.3;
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
const DMG_PER_POWER = 22;
function damageArea(x, y, z, R, power, src = null) {
  if (!combatants.size) return;
  const Re = R * HIT_GROW;
  for (const t of combatants) {
    if (src && t.team && t.team === src.team) continue;
    const dx = t.pos.x - x, dy = t.pos.y + 1 - y, dz = t.pos.z - z;
    const d = Math.hypot(dx, dy, dz);
    if (d > Re + t.r) continue;
    const k = 1 - 0.6 * Math.max(0, d - t.r) / Re;   // 가장자리에서도 40%는 들어간다
    const dir = d > 1e-3 ? new V3(dx / d, dy / d, dz / d) : new V3(0, 1, 0);
    t.hit(power * k * DMG_PER_POWER, dir, src);
  }
}

// 밀어내기·끌어당기기: vel이 있는 대상(적)의 속도를 바꾸고 잠깐 조종을 잃게 한다 (stun)
// force > 0 이면 바깥으로, < 0 이면 중심으로
function forceArea(x, y, z, R, force, src = null) {
  for (const t of combatants) {
    if (!t.vel || (src && t.team && t.team === src.team)) continue;
    const dx = t.pos.x - x, dy = t.pos.y + 0.9 - y, dz = t.pos.z - z, d = Math.hypot(dx, dy, dz) + 0.1;
    if (d > R) continue;
    if (t.frozen > 0) continue;
    // 예전보다 훨씬 약하게: 밀려나서 후속타를 피하는 일이 없게
    const f = force * 0.4 * (1 - d / R) / d / Math.sqrt(t.T ? t.T.mass : 1);
    t.vel.x += dx * f; t.vel.z += dz * f;
    t.vel.y += Math.min(6, Math.max(0, dy * f) + Math.abs(force) * 0.15 * (1 - d / R));
    t.onGround = false;
    if (t.stun !== undefined) t.stun = Math.max(t.stun, 0.35);
  }
}
// 블랙홀(attractor)이 있으면 적을 빨아들이고, 중심 가까이에선 갈아 버린다
let attractTick = 0;
function updateAttractor(dt) {
  const A = attractor;
  if (!A || !combatants.size) return;
  attractTick -= dt;
  const grind = attractTick <= 0;
  if (grind) attractTick = 0.15;
  for (const t of combatants) {
    if (!t.vel) continue;
    const dx = A.x - t.pos.x, dy = A.y - (t.pos.y + 0.9), dz = A.z - t.pos.z, d = Math.hypot(dx, dy, dz) + 0.01;
    if (d > A.r) continue;
    const m = t.T ? Math.sqrt(t.T.mass) : 1;
    const a = A.s * 0.75 * (0.35 + 0.65 * (1 - d / A.r)) / m;
    t.vel.x += dx / d * a * dt; t.vel.z += dz / d * a * dt;
    t.vel.y += (dy / d * a * 0.8 + 6) * dt;
    t.onGround = false;
    if (t.stun !== undefined) t.stun = Math.max(t.stun, 0.2);
    if (grind && d < 3.2) t.hit(9, new V3(dx / d, dy / d, dz / d), null);
  }
}

// 검 궤적 판정: 선이 아니라, 캐릭터(중심)에서 반지름 R까지 각도 span만큼 휩쓴 부채꼴 전체를 때린다.
// 보이는 궤적보다 넉넉하게: 반지름 +padR, 각도 양쪽 +padA, 높이는 위아래로 band.
// 같은 대상은 gap초 안에 다시 맞지 않는다 (궤적이 아주 많이 나오는 연타 기술용)
function damageArc(cx, cy, cz, R, mid, span, power, o = {}) {
  R *= SKL;
  if (!combatants.size) return 0;
  const half = Math.abs(span) / 2 + (o.padA ?? 0.35), Rr = R + (o.padR ?? 1.4), band = o.band ?? 3.8 + R * 0.3;
  const sm = Math.sin(mid), cm = Math.cos(mid), now = performance.now(), gap = (o.gap ?? 0.07) * 1000;
  let n = 0;
  for (const t of combatants) {
    if (o.src && t.team && t.team === o.src.team) continue;
    const dx = t.pos.x - cx, dz = t.pos.z - cz, d = Math.hypot(dx, dz);
    if (d > Rr + t.r) continue;
    if (Math.abs(t.pos.y + (t.h ?? 1.8) / 2 - cy) > band) continue;
    // 궤적 평면의 각도 (swordTrail과 같은 기준: mid 방향이 0)
    if (d > t.r + 0.6 && Math.abs(Math.atan2(dx * cm - dz * sm, dx * sm + dz * cm)) > half) continue;
    if (gap > 0 && t._arcT && now - t._arcT < gap) continue;
    t._arcT = now;
    t.hit(power * DMG_PER_POWER, d > 1e-3 ? new V3(dx / d, 0.25, dz / d) : new V3(0, 1, 0), o.src || null);
    n++;
  }
  return n;
}
