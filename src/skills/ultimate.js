'use strict';
// 진필살기 공용 (화면 어둡게, 사운드)

// ================= 진필살기 =================
// 느리게 모으고, 크게 터진다. 시전 중엔 화면 가장자리가 어두워진다.
const ultDim = document.getElementById('ultdim');
function ultDimSet(a) { ultDim.style.opacity = a; }
function sUltCharge(dur) {
  if (!canPlay()) return;
  const t = actx.currentTime;
  tone(t, dur, 46, 150, 0.4, 'sawtooth');
  tone(t, dur, 92, 300, 0.14, 'square');
  noise(t, dur, 'lowpass', 180, 2200, 0.45);
}
function sCosmicHum(dur) {
  if (!canPlay()) return;
  const t = actx.currentTime;
  tone(t, dur, 44, 88, 0.45, 'sawtooth');
  tone(t, dur, 45.5, 91, 0.32, 'sawtooth');
  tone(t, dur, 220, 70, 0.12, 'sine');
  noise(t, dur, 'bandpass', 110, 700, 0.35, 3);
}
function sCosmicBang() {
  if (!canPlay()) return;
  const t = actx.currentTime;
  noise(t, 0.09, 'highpass', 2500, 9000, 0.9);
  tone(t, 1.1, 95, 26, 0.95, 'sine');
  noise(t, 1.4, 'lowpass', 2600, 70, 1.0);
}
function sSatLock() {
  if (!canPlay()) return;
  const t = actx.currentTime;
  for (let k = 0; k < 4; k++) tone(t + k * 0.2, 0.09, 1760, 1700, 0.14, 'square');
}
function sBeam(dur) {
  if (!canPlay()) return;
  const t = actx.currentTime;
  tone(t, dur, 72, 52, 0.55, 'sawtooth');
  tone(t, dur, 640, 420, 0.07, 'sine');
  noise(t, dur, 'bandpass', 1100, 420, 0.55, 0.8);
}
