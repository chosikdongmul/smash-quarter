'use strict';
// 사운드 (WebAudio 합성)

// ================= 사운드 (WebAudio 합성) =================
let actx = null, master = null, noiseBuf = null, muted = false, sndCount = 0, sndWin = 0;
function initAudio() {
  if (actx) { if (actx.state === 'suspended') actx.resume(); return; }
  try {
    actx = new (window.AudioContext || window.webkitAudioContext)();
    master = actx.createGain(); master.gain.value = 0.5; master.connect(actx.destination);
    noiseBuf = actx.createBuffer(1, actx.sampleRate * 2, actx.sampleRate);
    const ch = noiseBuf.getChannelData(0);
    for (let i = 0; i < ch.length; i++) ch[i] = Math.random() * 2 - 1;
  } catch (e) { actx = null; }
}
function canPlay() {
  if (!actx || muted) return false;
  const now = performance.now();
  if (now - sndWin > 70) { sndWin = now; sndCount = 0; }
  return ++sndCount <= 4;
}
function noise(t, dur, type, f0, f1, vol, q = 0.7) {
  const src = actx.createBufferSource(); src.buffer = noiseBuf;
  const fl = actx.createBiquadFilter(); fl.type = type; fl.Q.value = q;
  fl.frequency.setValueAtTime(f0, t); fl.frequency.exponentialRampToValueAtTime(f1, t + dur);
  const gn = actx.createGain();
  gn.gain.setValueAtTime(0.0001, t); gn.gain.exponentialRampToValueAtTime(vol, t + 0.008); gn.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(fl).connect(gn).connect(master);
  src.start(t, Math.random()); src.stop(t + dur + 0.05);
}
function tone(t, dur, f0, f1, vol, type = 'sine') {
  const o = actx.createOscillator(); o.type = type;
  o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur);
  const gn = actx.createGain(); gn.gain.setValueAtTime(vol, t); gn.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(gn).connect(master); o.start(t); o.stop(t + dur + 0.05);
}
function sBoom(size, vol) {
  if (!canPlay()) return;
  const t = actx.currentTime;
  noise(t, 0.5 + size * 1.3, 'lowpass', 700 + size * 1400, 60, vol * (0.5 + size * 0.5));
  tone(t, 0.35 + size * 0.4, 120, 28, vol * (0.6 + size * 0.5));
}
function sHit(vol) {
  if (!canPlay()) return;
  const t = actx.currentTime;
  noise(t, 0.16, 'bandpass', 1400, 300, vol * 0.7, 1.2);
  tone(t, 0.12, 180, 60, vol * 0.5, 'triangle');
}
function sCrash(size, vol) {
  if (!canPlay()) return;
  noise(actx.currentTime, 0.4 + size * 0.8, 'lowpass', 2600, 200, vol * (0.35 + size * 0.35));
}
function sJump() {
  if (!canPlay()) return;
  noise(actx.currentTime, 0.12, 'bandpass', 900, 1800, 0.12, 1);
}
function sPop() {
  if (!canPlay()) return;
  const t = actx.currentTime;
  tone(t, 0.18, 140, 60, 0.45, 'sine');
  noise(t, 0.22, 'lowpass', 1800, 200, 0.4);
}
function sDash() {
  if (!canPlay()) return;
  noise(actx.currentTime, 0.2, 'bandpass', 2400, 700, 0.35, 1.2);
}
function sWhoosh(vol) {
  if (!canPlay()) return;
  noise(actx.currentTime, 0.3, 'bandpass', 600, 2400, vol * 0.4, 1.5);
}
function sClick() {
  if (!canPlay()) return;
  tone(actx.currentTime, 0.07, 900, 500, 0.25, 'square');
}
function sSlash() {
  if (!canPlay()) return;
  noise(actx.currentTime, 0.2, 'bandpass', 700, 3400, 0.55, 1.4);
}
function sSonic(v = 1) {
  if (!canPlay()) return;
  const t = actx.currentTime;
  noise(t, 0.1, 'highpass', 3000, 1200, 0.8 * v, 0.8);
  tone(t, 0.3, 180, 45, 0.6 * v, 'triangle');
  noise(t, 0.6, 'bandpass', 3200, 350, 0.4 * v, 0.9);
}
function sSlam() {
  if (!canPlay()) return;
  const t = actx.currentTime;
  tone(t, 1.1, 85, 20, 1.2);
  noise(t, 1.5, 'lowpass', 1800, 40, 1.1);
  noise(t, 0.14, 'highpass', 3500, 1200, 0.7);
}
function sZap() {
  if (!canPlay()) return;
  const t = actx.currentTime;
  noise(t, 0.09, 'highpass', 7000, 2500, 0.9, 0.7);
  tone(t, 0.14, 2200, 180, 0.25, 'sawtooth');
  noise(t + 0.03, 1.2, 'lowpass', 1300, 45, 0.85);
}
function sGun() {
  if (!canPlay()) return;
  const t = actx.currentTime;
  noise(t, 0.08, 'bandpass', 2600, 700, 0.5, 1);
  tone(t, 0.06, 160, 60, 0.3, 'square');
}
function sShotgun() {
  if (!canPlay()) return;
  const t = actx.currentTime;
  noise(t, 0.45, 'lowpass', 3800, 150, 1);
  tone(t, 0.22, 120, 35, 0.8);
}
function sLaunch() {
  if (!canPlay()) return;
  const t = actx.currentTime;
  tone(t, 0.18, 240, 70, 0.6, 'triangle');
  noise(t, 0.25, 'lowpass', 1500, 200, 0.5);
}
function sFire() {
  if (!canPlay()) return;
  noise(actx.currentTime, 0.4, 'bandpass', 450, 1900, 0.5, 0.8);
}
function sHum() {
  if (!canPlay()) return;
  const t = actx.currentTime;
  tone(t, 0.55, 58, 44, 0.4, 'sawtooth');
  tone(t, 0.55, 87, 70, 0.2, 'sine');
}
function sCharge(dur) {
  if (!canPlay()) return;
  const t = actx.currentTime;
  tone(t, dur, 160, 900, 0.28, 'triangle');
  noise(t, dur, 'bandpass', 300, 3000, 0.35, 2);
}
function sRoar() {
  if (!canPlay()) return;
  const t = actx.currentTime;
  tone(t, 1.0, 95, 50, 0.7, 'sawtooth');
  tone(t, 1.0, 142, 70, 0.35, 'square');
  noise(t, 1.1, 'lowpass', 1200, 90, 0.8);
}
