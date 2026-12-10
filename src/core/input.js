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
  if (e.code === 'KeyC') { pickerOpen ? closePicker() : openPicker(); return; }
  if (e.code === 'Escape' && pickerOpen) { closePicker(); return; }
  if (pickerOpen) return;
  const n = parseInt(e.key, 10);
  if (n >= 1 && n <= skills.length) selectTool(n - 1);
  if (e.code === 'KeyF') { const u = skills.findIndex(t => t.ult); if (u >= 0) selectTool(u); }
  if (e.code === 'KeyQ') camYawT -= Math.PI / 2;
  if (e.code === 'KeyE') camYawT += Math.PI / 2;
  if (e.code === 'KeyR') { newWorld((Math.random() * 1e9) | 0); toast('새 월드를 만들었어요'); }
  if (e.code === 'KeyM') { muted = !muted; toast(muted ? '소리 끔' : '소리 켬'); }
});
addEventListener('keyup', e => { keys[e.code] = false; });
addEventListener('blur', () => { for (const k in keys) keys[k] = false; firing = false; bzStop(); basicFiring = false; btnBits = 0; });
const gameEl = document.getElementById('game');
function setMouse(e) {
  mouse.x = e.clientX / innerWidth * 2 - 1;
  mouse.y = -(e.clientY / innerHeight) * 2 + 1;
}
let btnBits = 0, basicFiring = false, basicQ = 0;
function readButtons(e) {
  const nb = started && !pickerOpen ? e.buttons & 3 : 0, rise = nb & ~btnBits;
  btnBits = nb;
  basicFiring = !!(nb & 1); firing = !!(nb & 2);
  if (rise & 1) basicQ = 0.4;
  if (rise & 2) castQ = 0.45;
}
addEventListener('pointermove', e => { setMouse(e); if (btnBits) readButtons(e); });
function pressOnGame(e) {
  if (!started || pickerOpen) return;
  setMouse(e); updateAim(); initAudio();
  readButtons(e);
}
gameEl.addEventListener('pointerdown', pressOnGame);
gameEl.addEventListener('mousedown', pressOnGame);
addEventListener('pointerup', readButtons);
addEventListener('mouseup', readButtons);
gameEl.addEventListener('contextmenu', e => e.preventDefault());
addEventListener('wheel', e => {
  zoom = Math.min(2.4, Math.max(0.45, zoom * (1 - Math.sign(e.deltaY) * 0.1)));
}, { passive: true });
document.getElementById('newmap').addEventListener('click', e => { e.currentTarget.blur(); newWorld((Math.random() * 1e9) | 0); toast('새 월드를 만들었어요'); });
document.getElementById('clsbtn').addEventListener('click', e => { e.currentTarget.blur(); if (started) openPicker(); });
