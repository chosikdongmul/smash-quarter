'use strict';
// 판 안의 성장 (웨이브 모드): 전투 레벨 → 레벨이 오를 때마다 게임이 멈추고 카드 3장 중 1장을 고른다.
// 고른 강화는 그 판에서만 유지되고, 판이 끝나면(runStart) 처음으로 돌아간다.
// - 기술 카드: 열린 기술 하나를 강화 (범위·대미지·쿨타임·추가 시전, 발사체 기술은 추가 발사·관통·분열). 기술당 최대 5장
// - 공용 카드: 최대 체력·이동 속도·모든 기술 범위·기본 공격·처치 시 폭발·흡혈
// - 변형 카드: 기술에 2장 이상 찍으면 등장. 같은 기술의 작동 방식을 바꾸는 갈래 (기술당 하나만). 각 직업 파일의 defineVariants
// - 진화 카드: 기술 5장(최고 단계) + 정해진 공용 카드가 있으면 다음 레벨업에 확정 등장. 각 직업 파일의 defineEvo
// 강화 수치는 시전할 때 useCM(skillMods(id))로 걸리고 (core/common.js), 폭발·베기·발사체가 그 값을 읽는다.

const BT = { lv: 1, xp: 0, queue: 0, rerolls: 1, sk: {}, pas: {}, evo: {}, extraQ: [], cache: {} };
let slowmo = 0;        // 진화 첫 발동 슬로모션 (game/loop.js)
let extraCast = null;  // 지금 실행 중인 추가 시전 예약 (기술이 자기 연쇄를 또 걸지 않게)
let cardOpen = false, cardDelay = 0, cardHand = [], btLastDestroyed = 0;
function btNeed(lv) { return 5 + lv * 3; }   // 전투 Lv1→2: 처치 8번쯤 (첫 웨이브 안에 첫 카드)

// ---------- 강화 수치 ----------
const SK_CARDS = [
  { k: 'area', name: '범위 +25%', max: 3, w: 3, desc: '범위와 부서지는 크기가 커져요' },
  { k: 'dmg', name: '대미지 +30%', max: 4, w: 3, desc: '적에게 주는 피해가 늘어요' },
  { k: 'cdr', name: '쿨타임 -20%', max: 3, w: 2, desc: '더 자주 쓸 수 있어요', ok: s => s.cd >= 0.5 },
  { k: 'extra', name: '추가 시전', max: 2, w: 1, rare: true, desc: '쓰고 나면 잠깐 뒤 한 번 더 저절로 나가요', ok: s => s.aim !== 'draw' && !s.hold && s.id !== 'dragon' },
  { k: 'shots', name: '투사체 +2', max: 2, w: 2.5, desc: '양옆으로 2개씩 더 날아가요', ok: s => s.proj },
  { k: 'pierce', name: '관통 +2', max: 2, w: 2, desc: '적을 2번 더 꿰뚫고 터지며 날아가요', ok: s => s.proj && s.id !== 'wind' },
  { k: 'split', name: '분열', max: 2, w: 1.5, rare: true, desc: '터질 때 작은 조각으로 갈라져 한 번 더 터져요', ok: s => s.proj && s.id !== 'wind' },
];
const PAS_CARDS = [
  { k: 'hp', name: '최대 체력 +25', max: 4, desc: '최대 체력이 늘고 그만큼 회복해요', icon: '<path d="M12 21 C5 15 2 11 2 7.5 A4.5 4.5 0 0 1 12 5 A4.5 4.5 0 0 1 22 7.5 C22 11 19 15 12 21z" fill="currentColor" stroke="none"/>' },
  { k: 'speed', name: '이동 속도 +12%', max: 3, desc: '더 빨리 달려요', icon: '<path d="M3 12h10M5 7h8M5 17h8" stroke-width="2" stroke-linecap="round"/><path d="M14 5l7 7-7 7z" fill="currentColor" stroke="none"/>' },
  { k: 'area', name: '모든 기술 범위 +10%', max: 3, desc: '모든 기술과 기본 공격이 조금씩 커져요', icon: '<circle cx="12" cy="12" r="9" stroke-width="2" stroke-dasharray="3 2.5"/><circle cx="12" cy="12" r="3.5" fill="currentColor" stroke="none"/>' },
  { k: 'basic', name: '기본 공격 대미지 +35%', max: 3, desc: '좌클릭 공격이 세져요', icon: '<path d="M4 20 L16 8 M14 4 L20 10" stroke-width="2.6" stroke-linecap="round"/>' },
  { k: 'boom', name: '처치 시 폭발', max: 2, rare: true, desc: '쓰러진 적이 터지며 주변을 날려요 (연쇄!)', icon: '<path d="M12 2l2 6 6-2-4 5 5 4-6 0-1 6-3-5-4 4 1-6-6-2 6-2z" fill="currentColor" stroke="none"/>' },
  { k: 'leech', name: '흡혈', max: 3, desc: '적을 쓰러뜨릴 때마다 체력 +2', icon: '<path d="M12 2 C8 8 6 11 6 14 a6 6 0 0 0 12 0 C18 11 16 8 12 2z" fill="currentColor" stroke="none"/>' },
];
const HEAL_CARD = { k: 'heal', name: '응급 처치', desc: '체력 +40', icon: '<path d="M9 3h6v6h6v6h-6v6H9v-6H3V9h6z" fill="currentColor" stroke="none"/>' };

// ---------- 변형 · 진화 (직업 파일에서 등록) ----------
// VARIANTS · EVOS · defineVariants · defineEvo 는 skills/classes.js (직업 파일보다 먼저 읽혀야 해서)
function skVar(id) { return run.on && BT.sk[id] ? BT.sk[id].v || null : null; }
function skEvo(k) { return run.on && !!BT.evo[k]; }
// 진화 기술을 처음 쓸 때 한 번: 슬로모션 + 금빛 섬광
function evoMoment(k) {
  if (!run.on || BT.evo[k] !== 1) return;
  BT.evo[k] = 2; slowmo = 0.75;
  screenFlash(0.3, '#ffd27a');
}
function evoNeedMet(o) {
  return o.needPas ? (BT.pas[o.needPas] || 0) > 0 : o.needSkill ? skills.some(s => s.id === o.needSkill && skillOpen(cls, s)) : true;
}
function evoReady() {
  return EVOS.filter(o => !BT.evo[o.k] && skState(o.skill).n >= 5 && evoNeedMet(o) && skills.some(s => s.id === o.skill && skillOpen(cls, s)));
}

function skState(id) { return BT.sk[id] || (BT.sk[id] = { n: 0 }); }
// 이 기술을 쓸 때 걸리는 강화 수치 (core/common.js의 CM). 바뀔 때만 새로 만든다
function skillMods(id) {
  if (!run.on) return CM0;   // 샌드박스 등 판 밖에서는 강화 없음
  const c = BT.cache[id];
  if (c) return c;
  const t = BT.sk[id] || {}, gA = 1 + 0.1 * (BT.pas.area || 0);
  return (BT.cache[id] = {
    area: (1 + 0.25 * (t.area || 0)) * gA, dmg: 1 + 0.3 * (t.dmg || 0),
    shots: 2 * (t.shots || 0), pierce: 2 * (t.pierce || 0), split: t.split ? 1 + 2 * t.split : 0,
  });
}
function basicMods() {
  if (!run.on) return CM0;
  return BT.cache._basic || (BT.cache._basic = { area: 1 + 0.1 * (BT.pas.area || 0), dmg: 1 + 0.35 * (BT.pas.basic || 0), shots: 0, pierce: 0, split: 0 });
}
function skillCdMul(id) { return Math.pow(0.8, (BT.sk[id] && BT.sk[id].cdr) || 0); }

// 추가 시전: 기술을 쓰면 0.3초 간격으로 강화 수만큼 한 번 더 (움직임 중인 동작이 끝나기를 기다림)
function queueExtra(i) {
  const n = (BT.sk[skills[i].id] && BT.sk[skills[i].id].extra) || 0;
  for (let k = 1; k <= n; k++) BT.extraQ.push({ i, id: skills[i].id, t: 0.3 * k });
}

// ---------- 판 시작 · 경험치 ----------
function resetBattle() {
  BT.lv = 1; BT.xp = 0; BT.queue = 0; BT.rerolls = 1; BT.sk = {}; BT.pas = {}; BT.evo = {}; BT.extraQ = []; BT.cache = {}; slowmo = 0;
  pl.spdMul = 1; plHp.max = PL_MAX_HP; plHp.hp = Math.min(plHp.hp, plHp.max);
  btLastDestroyed = destroyed; cardDelay = 0;
  if (cardOpen) closeCards();
  updateBtUI(true);
}
function btGain(x) {
  if (!run.on) return;
  BT.xp += x;
  while (BT.xp >= btNeed(BT.lv)) {
    BT.xp -= btNeed(BT.lv); BT.lv++; BT.queue++;
    cardDelay = 0.45;
    toast(`전투 레벨 ${BT.lv}!`); sUnlock();
    screenFlash(0.18, '#ffe9a8');
  }
  updateBtUI();
}
// 적을 쓰러뜨렸을 때 (enemies.js의 killEnemy)
function battleKill(e) {
  if (!run.on) return;
  btGain(Math.max(1, Math.round(e.T.hp / 30)));   // 병사·궁수 1, 방패병 5
  const P = BT.pas;
  if (P.leech) healPlayer(2 * P.leech);
  if (P.boom) {
    const x = e.pos.x, y = e.pos.y + 0.8, z = e.pos.z, R = 2 + P.boom * 0.8;
    later(0.06, () => { useCM(CM0); explode(x, y, z, R, 1.3, { debris: 30, up: 1.2, src: { x, z } }); });
  }
}

// ---------- 카드 뽑기 ----------
// 3장: 기술 카드를 최소 1장 보장, 많이 찍은 기술일수록 조금 더 잘 나옴, 같은 카드는 두 번 안 나옴
function cardPool() {
  const skc = [], pas = [];
  for (const s of skills) {
    if (s.ult || s.awk || !skillOpen(cls, s)) continue;
    const t = skState(s.id);
    if (t.n >= 5) continue;
    for (const c of SK_CARDS) {
      if ((t[c.k] || 0) >= c.max || (c.ok && !c.ok(s))) continue;
      skc.push({ kind: 'skill', s, c, w: c.w * (1 + 0.5 * t.n) });
    }
    // 변형: 2장 이상 찍은 기술에 갈래가 나옴 (고르면 다른 갈래는 다시 안 나옴)
    if (VARIANTS[s.id] && !t.v && t.n >= 2) for (const c of VARIANTS[s.id]) skc.push({ kind: 'var', s, c, w: 2.2 });
  }
  for (const c of PAS_CARDS) if ((BT.pas[c.k] || 0) < c.max) pas.push({ kind: 'pas', c, w: c.rare ? 1 : 2 });
  return { skc, pas };
}
function pickW(list) {
  let sum = 0; for (const o of list) sum += o.w;
  let r = Math.random() * sum;
  for (const o of list) if ((r -= o.w) <= 0) return o;
  return list[list.length - 1];
}
function drawHand() {
  const { skc, pas } = cardPool(), hand = [];
  const take = list => { const o = pickW(list); hand.push(o); list.splice(list.indexOf(o), 1); };
  // 진화 조건을 채웠으면 첫 칸에 확정
  const ev = evoReady()[0];
  if (ev) hand.push({ kind: 'evo', c: ev, s: skills.find(s => s.id === ev.skill) });
  if (skc.length) take(skc);
  while (hand.length < 3 && (skc.length || pas.length)) take(skc.length && (!pas.length || Math.random() < 0.6) ? skc : pas);
  // 카드가 모자라거나 체력이 낮으면 회복 카드
  if (hand.length < 3) hand.push({ kind: 'heal', c: HEAL_CARD });
  else if (plHp.hp < plHp.max * 0.4) hand[2] = { kind: 'heal', c: HEAL_CARD };
  return hand;
}
function applyCard(o) {
  if (o.kind === 'skill') {
    const t = skState(o.s.id); t[o.c.k] = (t[o.c.k] || 0) + 1; t.n++;
  } else if (o.kind === 'var') {
    const t = skState(o.s.id); t.v = o.c.k; t.n++;
  } else if (o.kind === 'evo') {
    BT.evo[o.c.k] = 1;
    screenFlash(0.5, '#ffd27a'); sUnlock(); shake = Math.max(shake, 0.6);
  } else if (o.kind === 'pas') {
    const k = o.c.k; BT.pas[k] = (BT.pas[k] || 0) + 1;
    if (k === 'hp') { plHp.max += 25; healPlayer(25); }
    if (k === 'speed') pl.spdMul = 1 + 0.12 * BT.pas.speed;
  } else healPlayer(40);
  BT.cache = {};
}

// ---------- 카드 화면 ----------
let cardsEl = null;
// 이 기술로 갈 수 있는 진화 (기술 카드에 조건을 보여 줘서 노릴 수 있게)
function evoHint(id) {
  const o = EVOS.find(e => e.skill === id && !BT.evo[e.k]);
  return o ? `<span class="hint">진화 「${o.name}」 ← 이 기술 5장 + ${o.needText}</span>` : '';
}
function cardHtml(o, i) {
  const icon = o.s ? `<svg viewBox="0 0 24 24" aria-hidden="true">${ICON[o.s.id] || ''}</svg>` : '';
  if (o.kind === 'skill' || o.kind === 'var') {
    const t = skState(o.s.id), pips = '●'.repeat(t.n) + '○'.repeat(5 - t.n), isV = o.kind === 'var';
    return `<button class="card ${isV ? 'var' : 'skill'}${o.c.rare ? ' rare' : ''}" type="button" data-i="${i}">
      <kbd>${i + 1}</kbd><span class="tag">${icon}${o.s.name}${isV ? ' · 변형' : ''}</span>
      <b>${o.c.name}</b><span class="d">${o.c.desc}${isV ? '<br><small>기술마다 변형은 하나만 고를 수 있어요</small>' : ''}</span>${evoHint(o.s.id)}<span class="pips" title="이 기술에 찍은 카드">${pips}</span></button>`;
  }
  if (o.kind === 'evo') {
    return `<button class="card evo" type="button" data-i="${i}">
      <kbd>${i + 1}</kbd><span class="tag">${icon}진화 · ${o.s.name}</span>
      <b>${o.c.name}</b><span class="d">${o.c.desc}</span><span class="pips">★ 진화</span></button>`;
  }
  const evoUse = o.kind === 'pas' ? EVOS.filter(e => e.needPas === o.c.k && !BT.evo[e.k] && skills.some(s => s.id === e.skill)) : [];
  const lvl = o.kind === 'pas' ? (evoUse.length ? `<span class="hint">진화 재료: ${evoUse.map(e => e.name).join(', ')}</span>` : '') + `<span class="pips">${'●'.repeat(BT.pas[o.c.k] || 0)}${'○'.repeat(o.c.max - (BT.pas[o.c.k] || 0))}</span>` : '';
  return `<button class="card ${o.kind}${o.c.rare ? ' rare' : ''}" type="button" data-i="${i}">
    <kbd>${i + 1}</kbd><span class="tag"><svg viewBox="0 0 24 24" aria-hidden="true">${o.c.icon}</svg>${o.kind === 'heal' ? '회복' : '공용'}</span>
    <b>${o.c.name}</b><span class="d">${o.c.desc}</span>${lvl}</button>`;
}
function renderCards() {
  cardsEl.innerHTML = `<div class="cwrap">
    <h2>전투 레벨 ${BT.lv - BT.queue + 1}</h2><p>강화를 하나 고르세요 <span>(1 · 2 · 3)</span></p>
    <div class="row">${cardHand.map(cardHtml).join('')}</div>
    <button class="reroll" type="button" ${BT.rerolls ? '' : 'disabled'}>다시 뽑기 (${BT.rerolls}회 남음 · R)</button></div>`;
}
function openCards() {
  if (!cardsEl) {
    cardsEl = document.createElement('div'); cardsEl.id = 'cards';
    cardsEl.addEventListener('click', e => {
      const b = e.target.closest('.card');
      if (b) return chooseCard(+b.dataset.i);
      if (e.target.closest('.reroll')) reroll();
    });
    document.body.appendChild(cardsEl);
  }
  cardHand = drawHand();
  if (!cardHand.length) { BT.queue = 0; return; }
  cardOpen = true; firing = false; basicFiring = false; castQ = 0; basicQ = 0;
  if (document.pointerLockElement) document.exitPointerLock();
  renderCards();
  cardsEl.classList.add('show');
}
function closeCards() { cardOpen = false; if (cardsEl) cardsEl.classList.remove('show'); }
function chooseCard(i) {
  const o = cardHand[i];
  if (!o) return;
  applyCard(o);
  BT.queue--;
  sClick();
  closeCards();
  toast(o.kind === 'evo' ? `진화! ${o.c.name}` : o.kind === 'skill' || o.kind === 'var' ? `${o.s.name} — ${o.c.name}` : o.c.name);
  if (BT.queue > 0) cardDelay = 0.25;
  else lockMouse();
  updateBtUI(true);
}
function reroll() {
  if (!BT.rerolls) return;
  BT.rerolls--; cardHand = drawHand(); renderCards(); sClick();
}
// 카드가 떠 있을 땐 1·2·3·R 키를 카드가 먼저 받는다 (기술 고르기·새 월드로 새지 않게)
addEventListener('keydown', e => {
  if (!cardOpen) return;
  const n = { Digit1: 0, Digit2: 1, Digit3: 2, Numpad1: 0, Numpad2: 1, Numpad3: 2 }[e.code];
  if (n !== undefined) chooseCard(n);
  else if (e.code === 'KeyR') reroll();
  e.stopImmediatePropagation(); e.preventDefault();
}, true);

// ---------- 위쪽 전투 레벨 표시 ----------
let btBox = null, btShown = '';
function updateBtUI(force) {
  if (!btBox) {
    btBox = document.createElement('div'); btBox.className = 'panel'; btBox.id = 'btbox'; btBox.hidden = true;
    btBox.innerHTML = '<div class="num"></div><div class="btbar"><i></i></div>';
    document.getElementById('top').insertBefore(btBox, document.getElementById('clsbtn'));
  }
  const on = run.on;
  const key = on + '|' + BT.lv + '|' + BT.xp;
  if (!force && key === btShown) return;
  btShown = key;
  btBox.hidden = !on;
  btBox.firstChild.textContent = `전투 Lv${BT.lv}`;
  btBox.querySelector('i').style.width = Math.round(BT.xp / btNeed(BT.lv) * 100) + '%';
}

// ---------- 매 프레임 (game/loop.js) ----------
function updateCards(dt) {
  // 블록 60개마다 전투 경험치 1
  if (destroyed < btLastDestroyed) btLastDestroyed = destroyed;
  if (run.on && destroyed - btLastDestroyed >= 60) { const n = Math.floor((destroyed - btLastDestroyed) / 60); btLastDestroyed += n * 60; btGain(n); }
  if (cardOpen || !started || pickerOpen) return;
  // 추가 시전 예약
  for (let k = BT.extraQ.length - 1; k >= 0; k--) {
    const q = BT.extraQ[k];
    q.t -= dt;
    if (q.t > 0 || (act && act.busy)) continue;
    BT.extraQ.splice(k, 1);
    const i = skills.findIndex(s => s.id === q.id);
    if (i < 0 || plHp.dead) continue;
    // 연쇄(돌진·도약)는 그 순간 가까운 적을 겨눈다. 겨눌 데가 없으면 건너뜀
    if (q.aimFn) { const p = q.aimFn(); if (!p) continue; aim.p.set(p.x, p.y + 1, p.z); aim.hit = null; aim.target = null; }
    extraCast = q; useSkill(i, true); extraCast = null;
  }
  // 레벨업 카드 (잠깐 숨 돌린 뒤, 큰 동작이 끝나면)
  if (BT.queue > 0 && !plHp.dead) {
    cardDelay -= dt;
    if (cardDelay <= 0 && !(act && act.busy)) openCards();
  }
}
