'use strict';
// HUD, 안내 문구

// ================= HUD =================
const arrowEl = document.getElementById('arrow'), cdistEl = document.getElementById('cdist');
const _cp = new V3(), _pp = new V3();
let shownDist = '';
function updateCompass() {
  const dist = Math.hypot(pl.pos.x, pl.pos.z);
  _cp.set(0.5, CASTLE_G + 12, -4.5).project(camera);
  _pp.set(pl.pos.x, pl.pos.y + 1, pl.pos.z).project(camera);
  const ang = Math.atan2((_cp.x - _pp.x) * innerWidth, (_cp.y - _pp.y) * innerHeight);
  arrowEl.style.transform = `rotate(${ang}rad)`;
  const txt = dist < 31 ? '성 안' : Math.round(dist) + 'm';
  if (txt !== shownDist) { shownDist = txt; cdistEl.textContent = txt; }
}
const hotbar = document.getElementById('hotbar');
hotbar.addEventListener('click', e => { const b = e.target.closest('.slot'); if (b) { selectTool(+b.dataset.i); b.blur(); } });
const toastEl = document.getElementById('toast');
let toastTimer = 0;
function toast(msg) {
  toastEl.textContent = msg; toastEl.classList.add('show');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => toastEl.classList.remove('show'), 1800);
}
function selectTool(i, quiet) {
  const s = skills[i];
  if (!s) return;
  if (!skillOpen(cls, s)) { toast(`${s.name} — 캐릭터 Lv${s.lv}에 열려요 (지금 ${CLASSES[cls].name} Lv${clsMeta(cls).lv})`); return; }
  tool = i; satClear(); bzStop(); setGun(GUN_OF[skills[i].id] || 'rifle');
  hotbar.querySelectorAll('.slot').forEach((b, k) => b.classList.toggle('on', k === i));
  if (!quiet) toast(skills[i].tip + ' (우클릭)');
}
function setClass(c) {
  if (run.on && c !== cls) { settleRun('직업을 바꿔서 판이 끝났어요'); runStart(); }
  cls = c; skills = CLASSES[c].skills;
  cds = skills.map(() => 0); slotCd = skills.map(() => -1);
  hotbar.innerHTML = skills.map((t, i) =>
    `<button class="slot${t.ult ? ' ult' : ''}${t.awk ? ' awk' : ''}" type="button" data-i="${i}" aria-label="${t.name}"><kbd>${t.ult ? 'F' : t.awk ? 'G' : i + 1}</kbd><svg viewBox="0 0 24 24" aria-hidden="true">${ICON[t.id]}</svg>${t.name}<span class="cdv"></span></button>`).join('');
  cdEls = [...hotbar.querySelectorAll('.cdv')];
  if (act) endAct();
  endDragon(); satClear(); bzStop(); ultDimSet(0);
  buildRig(c);
  shownLv = ''; updateLvUI();
  tool = 0; setGun('rifle');
  hotbar.querySelectorAll('.slot').forEach((b, k) => b.classList.toggle('on', k === 0));
  applySkillLocks();
  if (run.on) run.cls = c;
}
function updateCooldownUI() {
  for (let i = 0; i < cdEls.length; i++) {
    const v = cds[i] > 0 && skills[i].cd >= 0.3 ? Math.round(cds[i] / skills[i].cd * 100) : 0;
    if (v !== slotCd[i]) { slotCd[i] = v; cdEls[i].style.height = v + '%'; }
  }
}
const startEl = document.getElementById('start');
function openPicker() {
  pickerOpen = true; firing = false;
  renderPicker();
  startEl.classList.remove('hide');
  const b = startEl.querySelector(`.cls.${cls}`); if (b) b.focus();
}
// 3인칭이면 바로 마우스를 잠근다 (클릭·키 입력 처리 안에서 불러야 브라우저가 허락한다)
function lockMouse() {
  if (viewMode !== 'tps' || !started || pickerOpen || document.pointerLockElement === gameEl) return;
  try { const p = gameEl.requestPointerLock(); if (p && p.catch) p.catch(() => {}); } catch (err) {}
}
function closePicker() { pickerOpen = false; startEl.classList.add('hide'); lockMouse(); }
startEl.addEventListener('click', e => {
  const b = e.target.closest('.cls');
  if (!b) return;
  initAudio();
  if (!classOpen(b.dataset.c)) { if (tryUnlockClass(b.dataset.c)) renderPicker(); return; }
  setClass(b.dataset.c);
  started = true;
  closePicker();
  toast(`${CLASSES[cls].name} — ${skills[0].tip}`);
});
