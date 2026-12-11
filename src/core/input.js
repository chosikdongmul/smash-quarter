'use strict';
// 키보드·마우스 입력

// ================= 입력 =================
addEventListener('keydown', e => {
  if (e.code === 'Space' || e.code.startsWith('Arrow')) e.preventDefault();
  keys[e.code] = true;
  if (e.repeat || !started) return;
  if (e.code === 'Space' && !pickerOpen) jumpQ = 0.15;
  if ((e.code === 'ShiftLeft' || e.code === 'ShiftRight') && !pickerOpen) dashQ = 0.15;
  if (e.code === 'KeyV') {
    calmFx = !calmFx;
    try { localStorage.setItem('sq-calm', calmFx ? '1' : '0'); } catch (err) {}
    toast(calmFx ? '화면 섬광·흔들림 줄임' : '화면 섬광·흔들림 보통');
  }
  if (e.code === 'KeyT') { setView(viewMode === 'tps' ? 'quarter' : 'tps'); if (!pickerOpen) lockMouse(); toast(viewMode === 'tps' ? '3인칭 슈팅 시점 (클릭하면 마우스로 시점 조작)' : '쿼터뷰 시점'); }
  if (e.code === 'KeyC') { if (!pickerOpen && document.pointerLockElement) document.exitPointerLock(); pickerOpen ? closePicker() : openPicker(); return; }
  if (e.code === 'Escape' && pickerOpen) { closePicker(); return; }
  if (pickerOpen) return;
  const n = parseInt(e.key, 10);
  if (n >= 1 && n <= skills.length && !skills[n - 1].ult && !skills[n - 1].awk) selectTool(n - 1);
  if (e.code === 'KeyF') { const u = skills.findIndex(t => t.ult); if (u >= 0) selectTool(u); }
  if (e.code === 'KeyG') { const u = skills.findIndex(t => t.awk); if (u >= 0) selectTool(u); }
  if (e.code === 'KeyQ' && viewMode !== 'tps') camYawT -= Math.PI / 2;
  if (e.code === 'KeyE' && viewMode !== 'tps') camYawT += Math.PI / 2;
  if (e.code === 'KeyR') { newWorld((Math.random() * 1e9) | 0); toast('새 월드를 만들었어요'); }
  if (e.code === 'KeyM') { muted = !muted; toast(muted ? '소리 끔' : '소리 켬'); }
});
addEventListener('keyup', e => { keys[e.code] = false; });
addEventListener('blur', () => { for (const k in keys) keys[k] = false; firing = false; bzStop(); basicFiring = false; btnBits = 0; });
const gameEl = document.getElementById('game');
function setMouse(e) {
  if (viewMode === 'tps') { mouse.set(0, TPS_AIM_Y); return; }
  mouse.x = e.clientX / innerWidth * 2 - 1;
  mouse.y = -(e.clientY / innerHeight) * 2 + 1;
}
let btnBits = 0, basicFiring = false, basicQ = 0;
function readButtons(e) {
  if (touchMode) return;   // 터치는 ui/mobile.js 버튼이 맡는다
  const nb = started && !pickerOpen ? e.buttons & 3 : 0, rise = nb & ~btnBits;
  btnBits = nb;
  basicFiring = !!(nb & 1); firing = !!(nb & 2);
  if (rise & 1) basicQ = 0.4;
  if (rise & 2) castQ = 0.45;
}
addEventListener('pointermove', e => {
  // 잠겨 있지 않아도 마우스를 움직이면 시점이 돈다 (잠금이 풀린 직후 등)
  if (viewMode === 'tps' && started && !pickerOpen) lookBy(e.movementX || 0, e.movementY || 0);
  setMouse(e); if (btnBits) readButtons(e);
});
function pressOnGame(e) {
  if (touchMode) { initAudio(); return; }
  if (!started || pickerOpen) return;
  lockMouse();
  setMouse(e); updateAim(); initAudio();
  readButtons(e);
}
gameEl.addEventListener('pointerdown', pressOnGame);
gameEl.addEventListener('mousedown', pressOnGame);
addEventListener('pointerup', readButtons);
addEventListener('mouseup', readButtons);
gameEl.addEventListener('contextmenu', e => e.preventDefault());
addEventListener('wheel', e => {
  if (viewMode === 'tps') { tpsDist = Math.min(12, Math.max(2.5, tpsDist * (1 + Math.sign(e.deltaY) * 0.1))); return; }
  zoom = Math.min(2.4, Math.max(0.45, zoom * (1 - Math.sign(e.deltaY) * 0.1)));
}, { passive: true });
document.getElementById('newmap').addEventListener('click', e => { e.currentTarget.blur(); newWorld((Math.random() * 1e9) | 0); toast('새 월드를 만들었어요'); });
document.getElementById('clsbtn').addEventListener('click', e => { e.currentTarget.blur(); if (started) openPicker(); });
for (const b of document.querySelectorAll('#start .view')) b.addEventListener('click', e => { e.stopPropagation(); setView(b.dataset.v); });
{ let v = 'quarter'; try { v = localStorage.getItem('sq-view') || v; } catch (e) {} setView(v); }

// 브라우저 마우스 제스처 막기 (웨일 등: 우클릭한 채로 움직이면 새로고침·창 닫기가 되는 문제)
// 게임 화면 위에서는 우클릭과 관련된 기본 동작을 모두 끈다. 시작 화면 같은 메뉴 위에서는 그대로 둔다.
for (const t of ['contextmenu', 'mousedown', 'mouseup', 'auxclick']) window.addEventListener(t, e => {
  if (e.target.closest && e.target.closest('#start, .panel button')) return;
  if (e.type === 'contextmenu' || e.button === 2) e.preventDefault();
}, { capture: true });
window.addEventListener('mousemove', e => { if (e.buttons & 2) e.preventDefault(); }, { capture: true });
document.oncontextmenu = e => !!(e.target.closest && e.target.closest('#start'));
