'use strict';
// 녹음된 효과음 (sounds/ 폴더, CC0 무료 소리)
// 기존 합성음 함수(sHit, sBoom …)를 감싸서, 소리 파일이 불러와졌으면 그걸 틀고 아니면 예전 합성음을 튼다
// (ogg를 못 여는 브라우저에서도 소리는 난다)
// 출처: Kenney "Sci-fi Sounds" (CC0), "80 CC0 RPG SFX" (CC0) — sounds/README.txt 참고

const SFX = {
  boom: ['explosionCrunch_000', 'explosionCrunch_001', 'explosionCrunch_003'],
  bigboom: ['lowFrequency_explosion_000', 'lowFrequency_explosion_001', 'explosionCrunch_004'],
  hit: ['impactMetal_001', 'impactMetal_002', 'impactMetal_004'],
  kill: ['impactMetal_000', 'impactMetal_003'],
  rubble: ['stones_01', 'stones_03', 'stones_04', 'item_stone_01'],
  blade: ['blade_01', 'blade_02', 'blade_03'],
  click: ['wood_02', 'wood_03'],
  zap: ['laserLarge_000', 'laserLarge_001'],
  laserBig: ['laserLarge_002'],
  gun: ['laserSmall_000', 'laserSmall_001'],
  launch: ['laserSmall_002'],
  fire: ['spell_fire_02', 'spell_fire_06', 'spell_fire_07'],
  frost: ['spell_01', 'spell_02'],
  ice: ['metal_01', 'metal_02', 'metal_03'],
};
const sfxBuf = {};
let sfxLoading = false, sfxOut = null;
function loadSfx() {
  if (sfxLoading || !actx) return;
  sfxLoading = true;
  // 효과음은 압축기를 거쳐 한 번에 커져도 찢어지지 않게
  sfxOut = actx.createDynamicsCompressor();
  sfxOut.threshold.value = -14; sfxOut.ratio.value = 4; sfxOut.attack.value = 0.003; sfxOut.release.value = 0.2;
  sfxOut.connect(master);
  const v = typeof VER !== 'undefined' ? '?v=' + VER : '';
  for (const k in SFX) {
    sfxBuf[k] = [];
    for (const f of SFX[k]) {
      fetch('sounds/' + f + '.ogg' + v).then(r => r.ok ? r.arrayBuffer() : Promise.reject())
        .then(ab => new Promise((ok, no) => actx.decodeAudioData(ab, ok, no)))
        .then(b => sfxBuf[k].push(b)).catch(() => {});
    }
  }
}
// k 묶음에서 하나를 골라 튼다 (음높이를 살짝 흔들어 같은 소리 반복이 덜 거슬리게). 아직 없으면 false
function smp(k, vol, rate = 1, delay = 0) {
  const L = sfxBuf[k];
  if (!actx || !L || !L.length) return false;
  const src = actx.createBufferSource(); src.buffer = L[(Math.random() * L.length) | 0];
  src.playbackRate.value = rate * (0.93 + Math.random() * 0.14);
  const g = actx.createGain(); g.gain.value = vol;
  src.connect(g).connect(sfxOut);
  src.start(actx.currentTime + delay);
  return true;
}
// 아래 함수들은 녹음 소리로 바꾼다 (낮은 쿵 소리는 합성음으로 받쳐 묵직하게)
const SFX_WRAP = {
  sBoom(size, vol) {
    const big = size >= 1.2;
    if (!smp(big ? 'bigboom' : 'boom', vol * (0.75 + size * 0.3), big ? 1 : 1.2 - size * 0.15)) return false;
    if (big) smp('boom', vol * 0.55, 0.8, 0.02);
    tone(actx.currentTime, 0.3 + size * 0.3, 110, 30, vol * (0.45 + size * 0.35));
    return true;
  },
  sHit(vol) {
    if (!smp('hit', vol * 1.1, 0.7)) return false;
    tone(actx.currentTime, 0.1, 150, 55, vol * 0.4);
    return true;
  },
  sCrash: (size, vol) => smp('rubble', vol * (0.55 + size * 0.4), 1.1 - Math.min(0.4, size * 0.15)),
  sPop() {
    if (!smp('kill', 0.9, 0.55)) return false;
    smp('rubble', 0.55, 1.2);
    tone(actx.currentTime, 0.16, 130, 50, 0.35);
    return true;
  },
  sSlash: () => smp('blade', 0.85, 1),
  sDash: () => smp('blade', 0.45, 0.75),
  sWhoosh: v => smp('blade', (v ?? 1) * 0.55, 0.6),
  sClick: () => smp('click', 0.5, 1.4),
  sSonic(v = 1) { if (!smp('blade', 0.9 * v, 0.55)) return false; smp('boom', 0.5 * v, 1.4); return true; },
  sSlam() {
    if (!smp('bigboom', 1.1, 0.9)) return false;
    smp('hit', 0.9, 0.5);
    tone(actx.currentTime, 0.9, 80, 22, 0.9);
    return true;
  },
  sZap() { if (!smp('zap', 0.8, 0.8)) return false; smp('boom', 0.5, 1.5, 0.03); return true; },
  sGun: () => smp('gun', 0.45, 1),
  sShotgun() { if (!smp('boom', 0.9, 1.7)) return false; tone(actx.currentTime, 0.2, 120, 35, 0.55); return true; },
  sLaunch: () => smp('launch', 0.5, 0.9),
  sFire: () => smp('fire', 0.6, 1),
  sFlame: () => smp('fire', 0.3, 1.25),
  sFrost: () => smp('frost', 0.85, 0.85),
  sShatter: () => smp('ice', 0.45, 1.1 + Math.random() * 0.3),
  sSniper() { if (!smp('laserBig', 0.8, 0.75)) return false; smp('boom', 0.6, 1.3); return true; },
  sBzFire(c) { if (!smp('laserBig', 0.9, 0.6)) return false; smp('bigboom', 0.5 + 0.4 * c, 1.2); return true; },
  sCosmicBang() {
    if (!smp('bigboom', 1.2, 0.8)) return false;
    smp('boom', 0.9, 0.7, 0.03);
    tone(actx.currentTime, 1.1, 95, 26, 0.75);
    return true;
  },
};
for (const name in SFX_WRAP) {
  const orig = window[name], rep = SFX_WRAP[name];
  if (typeof orig !== 'function') continue;
  window[name] = function (...a) {
    if (!actx || muted) return;
    // 녹음 소리를 틀었으면 끝, 아직 못 불러왔으면 예전 합성음
    if (sfxBuf.boom && sfxOut) {
      if (!canPlay()) return;
      if (rep(...a)) return;
      sndCount--;
    }
    orig(...a);
  };
}
// 첫 클릭 등으로 소리가 켜질 때 효과음 파일도 불러온다
{
  const init0 = initAudio;
  initAudio = function () { init0(); loadSfx(); };
}
