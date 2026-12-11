'use strict';
// 영구 성장 (판이 끝나도 남는 것): 직업별 캐릭터 레벨·경험치, 골드, 직업 해금. 브라우저(localStorage)에 저장.
// - 기술은 직업 정의의 skills[].lv 레벨이 되어야 쓸 수 있다
// - 직업은 defineClass의 unlock 조건을 채우고 골드를 내면 열린다 (없으면 처음부터 열림)
// - 블록을 부수면 그때그때 경험치가 조금씩 쌓인다 (모든 모드). 레벨이 오를수록 필요 경험치가 커져 점점 티가 안 남
// - 웨이브 모드에서 쓰러지면(또는 도중에 그만두면) 그 판의 처치·웨이브로 경험치, 처치·웨이브·부순 블록으로 골드를 받는다
// 주소 끝에 ?unlock=all 을 붙이면 저장은 그대로 두고 모든 직업·기술을 열어서 시험할 수 있다

const META_KEY = 'sq-meta-v1';
const META_ALL = /[?&]unlock=all/.test(location.search);
let META = { gold: 0, cls: {}, unlocked: {} };
try { const s = JSON.parse(localStorage.getItem(META_KEY)); if (s && typeof s === 'object') META = Object.assign(META, s); } catch (e) {}
function saveMeta() { try { localStorage.setItem(META_KEY, JSON.stringify(META)); } catch (e) {} }
function clsMeta(id) { return META.cls[id] || (META.cls[id] = { lv: 1, xp: 0 }); }

// 다음 레벨까지 필요한 경험치 (Lv1→2: 76, Lv9→10: 796, Lv19→20: 2776)
function xpNeed(lv) { return Math.round(40 + 30 * lv + 6 * lv * lv); }
const MAX_LV = 30;

// 샌드박스는 연습장: 모든 직업·기술이 열리고 쿨타임도 없다 (직업 화면에선 고른 모드 기준)
function freeMode() { return (pickerOpen ? pendingMode : gameMode) === 'sandbox'; }
function classOwned(id) { return !CLASSES[id].unlock || !!META.unlocked[id]; }   // 실제로 연 직업인지
function skillOpen(id, s) { return META_ALL || freeMode() || clsMeta(id).lv >= s.lv; }
function classOpen(id) { return META_ALL || freeMode() || classOwned(id); }
// 해금 조건을 채웠는지: { anyLv: 15 } 아무 직업이나 Lv15 / { cls: 'warrior', lv: 10 } 전사 Lv10
function unlockReqMet(id) {
  const u = CLASSES[id].unlock;
  if (!u) return true;
  if (u.cls) return clsMeta(u.cls).lv >= u.lv;
  if (u.anyLv) return Object.keys(CLASSES).some(k => classOpen(k) && clsMeta(k).lv >= u.anyLv);
  return true;
}
function unlockReqText(id) {
  const u = CLASSES[id].unlock;
  if (!u) return '';
  const req = u.cls ? `${CLASSES[u.cls].name} Lv${u.lv}` : u.anyLv ? `아무 직업 Lv${u.anyLv}` : '';
  return `${req}${req ? ' + ' : ''}골드 ${u.gold}`;
}
// 직업 열기 시도. 열렸으면 true
function tryUnlockClass(id) {
  const u = CLASSES[id].unlock;
  if (classOpen(id)) return true;
  if (!unlockReqMet(id)) { toast(`${CLASSES[id].name}은(는) ${unlockReqText(id)}로 열 수 있어요`); return false; }
  if (META.gold < u.gold) { toast(`골드가 ${u.gold - META.gold} 모자라요 (가진 골드 ${META.gold})`); return false; }
  META.gold -= u.gold; META.unlocked[id] = true; saveMeta();
  sUnlock(); toast(`${CLASSES[id].name} 해금! 골드 ${u.gold} 사용`);
  return true;
}

// ---------- 한 판 기록 ----------
const run = { on: false, kills: 0, blocks: 0, blockXp: 0, waves: 0, cls: 'warrior' };
function runStart() { run.on = gameMode === 'wave'; run.kills = 0; run.blocks = 0; run.blockXp = 0; run.waves = 0; run.cls = cls; resetBattle(); }

// 경험치 주기 (레벨업이면 알림·기술 해금). quiet: 결과 창에서 따로 알릴 때
function gainXp(id, xp, quiet) {
  const m = clsMeta(id), D = CLASSES[id], lv0 = m.lv;
  m.xp += xp;
  while (m.lv < MAX_LV && m.xp >= xpNeed(m.lv)) { m.xp -= xpNeed(m.lv); m.lv++; }
  if (m.lv >= MAX_LV) m.xp = 0;
  const opened = D.skills.filter(s => s.lv > lv0 && s.lv <= m.lv);
  if (m.lv > lv0) {
    if (id === cls) applySkillLocks();
    if (!quiet) {
      sUnlock(); screenFlash(0.25, '#ffd27a');
      toast(`레벨 업! ${D.name} Lv${m.lv}${opened.length ? ' — 새 기술: ' + opened.map(s => s.name).join(', ') : ''}`);
    }
  }
  updateLvUI();
  return { lv0, opened };
}
// 블록 경험치: 블록 40개에 1 (BLOCK_XP). 매 프레임 부순 개수만큼 쌓아 두었다가 1이 넘으면 준다
const BLOCK_XP = 1 / 40;
let lastDestroyed = 0, blockXpAcc = 0, metaSaveT = 0;
function metaTick(dt) {
  if (destroyed < lastDestroyed) lastDestroyed = destroyed;   // 새 월드에서 0으로 돌아감
  const d = destroyed - lastDestroyed;
  lastDestroyed = destroyed;
  if (d > 0 && started && !pickerOpen) {
    if (run.on) run.blocks += d;
    if (classOwned(cls)) blockXpAcc += d * BLOCK_XP;   // 아직 안 연 직업(샌드박스에서 써 보는 중)은 경험치 없음
    if (blockXpAcc >= 1) {
      const x = Math.floor(blockXpAcc); blockXpAcc -= x;
      if (run.on) run.blockXp += x;
      gainXp(cls, x);
      metaSaveT = metaSaveT || 3;   // 3초 뒤 저장 (너무 자주 쓰지 않게)
    }
  }
  if (metaSaveT > 0 && (metaSaveT -= dt) <= 0) { metaSaveT = 0; saveMeta(); }
}
// 위쪽 직업 칸: "전사 Lv3" + 경험치 막대
let shownLv = '';
function updateLvUI() {
  const m = clsMeta(cls), pct = m.lv >= MAX_LV ? 100 : Math.floor(m.xp / xpNeed(m.lv) * 100), key = cls + m.lv + '/' + pct;
  if (key === shownLv) return;
  shownLv = key;
  document.getElementById('clsname').innerHTML = `${CLASSES[cls].name} <small>Lv${m.lv}</small>`;
  let bar = document.getElementById('clsxp');
  if (!bar) { bar = document.createElement('i'); bar.id = 'clsxp'; document.getElementById('clsbtn').appendChild(bar); }
  bar.style.width = pct + '%';
  document.getElementById('clsbtn').title = m.lv >= MAX_LV ? '최고 레벨' : `경험치 ${m.xp} / ${xpNeed(m.lv)}`;
}
function runKill() { if (run.on) run.kills++; }
function runWave(n) { if (run.on) run.waves = Math.max(run.waves, n); }
// 판 정산: 경험치·골드를 주고 레벨업·해금 소식을 결과 창에 띄운다
function settleRun(why) {
  if (!run.on) return;
  run.on = false;
  resetBattle();   // 판 안의 강화(전투 레벨·카드)는 판이 끝나면 사라짐
  const blocks = run.blocks;
  if (!run.kills && !run.waves && blocks < 40) return;   // 사실상 아무것도 안 한 판
  const xp = run.kills * 3 + run.waves * 25;   // 블록 경험치(run.blockXp)는 부술 때 이미 받음
  const gold = run.kills * 2 + run.waves * 15 + Math.floor(blocks / 80);
  const id = run.cls, m = clsMeta(id), D = CLASSES[id];
  META.gold += gold;
  const { lv0, opened } = gainXp(id, xp, true);
  saveMeta();
  const news = [];
  if (m.lv > lv0) {
    news.push(`<b class="up">레벨 업! ${D.name} Lv${lv0} → Lv${m.lv}</b>`);
    for (const s of opened) news.push(`<span class="new">새 기술: ${s.awk ? '각성기 ' : s.ult ? '진필살기 ' : ''}${s.name}</span>`);
  }
  for (const k of Object.keys(CLASSES)) if (!classOpen(k) && unlockReqMet(k) && META.gold >= CLASSES[k].unlock.gold) news.push(`<span class="new">${CLASSES[k].name}을(를) 열 수 있어요 (직업 고르기에서)</span>`);
  showResult(`<h2>${why}</h2>
    <div class="stats"><span>처치 <b>${run.kills}</b></span><span>돌파 웨이브 <b>${run.waves}</b></span><span>부순 블록 <b>${blocks}</b></span></div>
    <div class="gain"><span>경험치 <b>+${xp + run.blockXp}</b>${run.blockXp ? ` <small>(블록 ${run.blockXp})</small>` : ''}</span><span>골드 <b>+${gold}</b></span></div>
    <div class="xpbar"><i style="width:${m.lv >= MAX_LV ? 100 : Math.round(m.xp / xpNeed(m.lv) * 100)}%"></i><span>${D.name} Lv${m.lv}${m.lv >= MAX_LV ? ' (최고)' : ` · ${m.xp} / ${xpNeed(m.lv)}`}</span></div>
    ${news.join('')}`);
  if (m.lv > lv0) sUnlock();
}
let resultTimer = 0;
function showResult(html) {
  let el = document.getElementById('result');
  if (!el) {
    el = document.createElement('div'); el.id = 'result'; el.className = 'panel';
    el.addEventListener('click', () => el.classList.remove('show'));
    document.body.appendChild(el);
  }
  el.innerHTML = html; el.classList.add('show');
  clearTimeout(resultTimer); resultTimer = setTimeout(() => el.classList.remove('show'), 7000);
}
function sUnlock() {
  if (!actx || muted) return;
  const t = actx.currentTime;
  [523, 659, 784, 1047].forEach((f, i) => tone(t + i * 0.09, 0.35, f, f, 0.18, 'triangle'));
}

// ---------- 기술 잠금 (기술 칸에 자물쇠 표시) ----------
function applySkillLocks() {
  const slots = hotbar.querySelectorAll('.slot');
  skills.forEach((s, i) => {
    const b = slots[i]; if (!b) return;
    const open = skillOpen(cls, s);
    b.classList.toggle('locked', !open);
    let lk = b.querySelector('.lk');
    if (!open && !lk) { lk = document.createElement('span'); lk.className = 'lk'; b.appendChild(lk); }
    if (lk) { lk.textContent = open ? '' : 'Lv' + s.lv; lk.hidden = open; }
  });
  // 고른 기술이 잠겨 있으면 열린 첫 기술로
  if (skills[tool] && !skillOpen(cls, skills[tool])) { const i = skills.findIndex(s => skillOpen(cls, s)); if (i >= 0) selectTool(i, true); }
}

// ---------- 직업 고르기 화면 ----------
function renderPicker() {
  const box = document.querySelector('#start .classes');
  const ids = Object.keys(CLASSES).sort((a, b) => CLASSES[a].order - CLASSES[b].order);
  box.innerHTML = ids.map(id => {
    const D = CLASSES[id], m = clsMeta(id), open = classOpen(id);
    const names = D.skills.map(s => {
      const nm = `${s.awk ? '각성기 ' : s.ult ? '진필살기 ' : ''}${s.name}`;
      return skillOpen(id, s) ? nm : `<s title="캐릭터 Lv${s.lv}에 열려요">${nm} <small>Lv${s.lv}</small></s>`;
    }).join(' · ');
    const style = D.color ? ` style="--bg:${D.color[0]};--sh:${D.color[1]}"` : '';
    const lvl = open ? `<span class="lv">Lv${m.lv}<i style="width:${m.lv >= MAX_LV ? 100 : Math.round(m.xp / xpNeed(m.lv) * 100)}%"></i></span>`
      : `<span class="lockreq">${unlockReqMet(id) ? '열기: ' : '잠김 · '}${unlockReqText(id)}</span>`;
    return `<button class="cls ${id}${open ? '' : ' locked'}" type="button" data-c="${id}"${style}>
      <svg viewBox="0 0 24 24" aria-hidden="true">${D.icon}</svg>
      <b>${D.name}</b>${lvl}<span class="d">${D.desc}</span>
      <span class="sk">${names}</span></button>`;
  }).join('');
  let g = document.getElementById('goldline');
  if (!g) { g = document.createElement('p'); g.id = 'goldline'; box.parentNode.insertBefore(g, box); }
  g.innerHTML = `골드 <b>${META.gold}</b>${META_ALL ? ' · <em>시험 모드: 전부 열림 (?unlock=all)</em>' : freeMode() ? ' · <em>샌드박스: 모든 직업·기술 열림, 쿨타임 없음</em>' : ''}`;
}

renderPicker();
