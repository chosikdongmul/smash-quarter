'use strict';
// 게임 모드: 샌드박스(부수기만) / 웨이브(몰려오는 적과 싸우기)
// 웨이브: 쉬는 시간 → 웨이브 n (적이 사방에서 몇 명씩 나옴) → 모두 잡으면 다시 쉬는 시간. 갈수록 많고 섞여서 나온다.
// 쓰러지면 잠시 뒤 같은 월드를 처음 모습으로 되돌리고 웨이브 1부터 다시.

let gameMode = 'sandbox', pendingMode = 'sandbox';
const WAVE_REST = 6, MAX_ALIVE = 90;
const wave = { n: 0, toSpawn: 0, spawnT: 0, rest: 0, dir: 0, best: 0 };
const waveEl = document.getElementById('wavebox'), waveNoEl = document.getElementById('waveno'), waveLblEl = document.getElementById('wavelbl');
let shownWave = '';

// 시작 화면의 모드 버튼
const modeBtns = [...document.querySelectorAll('#start .mode')];
function markMode(m) { pendingMode = m; for (const b of modeBtns) b.classList.toggle('on', b.dataset.m === m); renderPicker(); }
for (const b of modeBtns) b.addEventListener('click', () => markMode(b.dataset.m));
// 직업 버튼을 누르면(hud.js가 게임을 시작한 뒤) 고른 모드를 적용
document.getElementById('start').addEventListener('click', e => {
  if (!e.target.closest('.cls') || pickerOpen) return;   // 잠긴 직업을 눌렀을 때는 시작하지 않음
  if (pendingMode !== gameMode) setMode(pendingMode);
});

function setMode(m) {
  settleRun('판을 그만뒀어요');
  gameMode = m;
  clearEnemies();
  if (m === 'wave') {
    showHealth(true); waveEl.hidden = false;
    startWaves();
    spawnPlayer();
  } else {
    showHealth(false); waveEl.hidden = true;
  }
  shownWave = '';
  applySkillLocks();
}

function startWaves() {
  clearEnemies();
  resetHealth();
  wave.n = 0; wave.toSpawn = 0; wave.rest = 3; wave.dir = Math.random() * Math.PI * 2;
  runStart();
}

// 새 월드(R)나 재시작 때 reset.js의 newWorld가 부른다
function resetMode() {
  settleRun('새 월드로 가서 판이 끝났어요');
  clearEnemies();
  if (gameMode === 'wave') startWaves();
}
// 쓰러진 뒤 (health.js)
function modeRestart() {
  settleRun(`웨이브 ${wave.n}에서 쓰러졌어요`);
  toast(`웨이브 ${wave.n}에서 쓰러졌어요 · 최고 ${wave.best}웨이브 — 다시 시작!`);
  newWorld(worldSeed);
}

function waveSize(n) { return Math.min(150, Math.round(4 + n * 3.5 + n * n * 0.4)); }
function pickEnemyType(n) {
  const r = Math.random();
  if (n >= 3 && r < Math.min(0.2, 0.04 + n * 0.015)) return 'brute';
  if (n >= 2 && r < 0.35) return 'archer';
  return 'soldier';
}
function beginWave(n) {
  wave.n = n; wave.toSpawn = waveSize(n); wave.spawnT = 0;
  wave.dir += 1 + Math.random() * 2;
  toast(`웨이브 ${n} — 적 ${wave.toSpawn}명이 몰려와요!`);
  sRoar();
}
// 플레이어 둘레 30~42칸, 이번 웨이브 방향 쪽(가끔은 아무 데나)에서 나온다
function spawnWaveEnemy() {
  for (let tries = 0; tries < 6; tries++) {
    const a = Math.random() < 0.75 ? wave.dir + rnd(0.7) : Math.random() * Math.PI * 2, d = 30 + Math.random() * 12;
    const x = Math.floor(pl.pos.x + Math.sin(a) * d), z = Math.floor(pl.pos.z + Math.cos(a) * d);
    const c = chunkAt(x >> 4, z >> 4);
    if (!c || !c.data) continue;
    const y = topY(x, z);
    if (y >= H - 4) continue;
    return spawnEnemy(pickEnemyType(wave.n), x + 0.5, y, z + 0.5);
  }
  return null;
}

function updateWave(dt) {
  if (gameMode !== 'wave' || plHp.dead) return;
  if (wave.rest > 0) {
    wave.rest -= dt;
    if (wave.rest <= 0) beginWave(wave.n + 1);
  } else {
    if (wave.toSpawn > 0 && (wave.spawnT -= dt) <= 0 && enemies.length < MAX_ALIVE) {
      if (spawnWaveEnemy()) wave.toSpawn--;
      wave.spawnT = Math.max(0.08, 0.45 - wave.n * 0.03) * (0.5 + Math.random());
    }
    if (!wave.toSpawn && !enemies.length) {
      wave.best = Math.max(wave.best, wave.n);
      runWave(wave.n);
      wave.rest = WAVE_REST;
      healPlayer(30);
      toast(`웨이브 ${wave.n} 돌파! 체력 +30 · 잠깐 쉬어요`);
    }
  }
  const txt = wave.rest > 0 ? `${wave.n ? '쉬는 시간' : '곧 시작'} ${Math.ceil(wave.rest)}초` : `남은 적 ${wave.toSpawn + enemies.length}`;
  const key = wave.n + txt;
  if (key !== shownWave) { shownWave = key; waveNoEl.textContent = `웨이브 ${Math.max(1, wave.rest > 0 ? wave.n + 1 : wave.n)}`; waveLblEl.textContent = txt; }
}
