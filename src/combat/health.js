'use strict';
// 플레이어 체력 (웨이브 모드에서만 켜짐)
// 맞으면 넉백 + 잠깐 무적, 체력이 0이 되면 쓰러지고 잠시 뒤 모드가 처음부터 다시 시작한다 (modeRestart, game/modes/wave.js).
// 플레이어는 addCombatant로 등록하지 않는다: 플레이어 기술의 explode는 편 정보 없이 불리므로 자기 기술에 맞게 된다.
// 적의 공격은 hurtPlayer()를 직접 부른다.

const PL_MAX_HP = 100, PL_INVULN = 0.7, PL_DEAD_T = 2.6;
const plHp = { hp: PL_MAX_HP, max: PL_MAX_HP, inv: 0, on: false, dead: false, deadT: 0 };
const hpEl = document.getElementById('hpbar'), hpFill = hpEl.querySelector('.hpfill'), hpTxt = hpEl.querySelector('.hptxt');
let shownHp = -1;

function showHealth(on) { plHp.on = on; hpEl.hidden = !on; shownHp = -1; if (!on) pg.visible = true; }
function resetHealth() { plHp.max = PL_MAX_HP; plHp.hp = PL_MAX_HP; plHp.inv = 1.5; plHp.dead = false; pg.visible = true; shownHp = -1; }
function healPlayer(n) { plHp.hp = Math.min(plHp.max, plHp.hp + n); }

// dir: 밀려날 수평 방향(대략 단위 벡터), kb: 넉백 세기
function hurtPlayer(dmg, dir, kb = 8) {
  if (!plHp.on || plHp.dead || plHp.inv > 0 || !started) return false;
  plHp.hp = Math.max(0, plHp.hp - dmg);
  plHp.inv = PL_INVULN;
  if (!(act && act.scripted)) {
    pl.vel.x += dir.x * kb; pl.vel.z += dir.z * kb;
    pl.vel.y = Math.max(pl.vel.y, 4 + kb * 0.4); pl.onGround = false;
  }
  screenFlash(0.3, '#ff2a2a');
  shake = Math.max(shake, 0.35);
  sparkBurst(pl.pos.x, pl.pos.y + 1.1, pl.pos.z, 10, 6, [1, 0.3, 0.25]);
  sHit(0.8);
  if (plHp.hp <= 0) killPlayer();
  return true;
}

function killPlayer() {
  plHp.dead = true; plHp.deadT = PL_DEAD_T;
  if (act) endAct();
  satClear(); bzStop(); firing = false; basicFiring = false;
  const p = pl.pos;
  // 몸이 블록 조각처럼 흩어진다
  for (let i = 0; i < 40; i++) {
    const c = i % 3 ? [0.75, 0.2, 0.18] : [0.95, 0.78, 0.6];
    spawnDebris(p.x + rnd(0.3), p.y + 0.3 + Math.random() * 1.4, p.z + rnd(0.3), rnd(6), 4 + Math.random() * 6, rnd(6), c, 0.22 + Math.random() * 0.12, null, 3 + Math.random() * 2);
  }
  shockwave(p.x, p.y + 0.2, p.z, { r1: 5, dur: 0.4, color: 0xff5040 });
  screenFlash(0.6, '#ff2020'); hitstop = 0.15; shake = Math.max(shake, 0.8);
  pg.visible = false;
  toast('쓰러졌어요…');
}

function updateHealth(dt) {
  if (!plHp.on) return;
  if (plHp.dead) {
    if ((plHp.deadT -= dt) <= 0) modeRestart();
  } else {
    plHp.inv -= dt;
    pg.visible = plVanish ? false : plHp.inv > 0 && plHp.inv < PL_INVULN ? Math.floor(plHp.inv * 20) % 2 === 0 : true;
  }
  const v = Math.ceil(plHp.hp);
  if (v !== shownHp) {
    shownHp = v;
    hpFill.style.width = (v / plHp.max * 100) + '%';
    hpFill.classList.toggle('low', v <= 30);
    hpTxt.textContent = `체력 ${v} / ${plHp.max}`;
  }
}
