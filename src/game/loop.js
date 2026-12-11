'use strict';
// 메인 루프 (매 프레임 갱신 순서)

// ================= 메인 루프 =================
const scoreEl = document.getElementById('score');
let shownScore = -1, last = performance.now();
setClass('warrior');
newWorld((Math.random() * 1e9) | 0);
setTimeout(warmShaders, 400);   // 시작 화면에 있는 동안 이펙트 셰이더를 미리 만든다

function frame(now) {
  requestAnimationFrame(frame);
  const realDt = Math.max(0, Math.min(0.05, (now - last) / 1000));
  last = now;
  let dt = realDt;
  if (hitstop > 0) { hitstop -= realDt; dt *= 0.06; }
  if (slowmo > 0) { slowmo -= realDt; dt *= 0.3; }   // 진화 첫 발동 (game/cards.js)
  if (cardOpen) dt = 0;   // 카드 고르는 동안 멈춤 (game/cards.js)
  updateStreaming(started ? 6 : 12);
  const live = started && !pickerOpen && !plHp.dead && !cardOpen;
  if (live) { updateAct(dt); updatePlayer(dt); }
  updatePlayerVisual(dt);
  updateCamera(dt);
  updateAim();
  if (live) {
    for (let i = 0; i < cds.length; i++) cds[i] -= dt;
    if (!act || !act.busy) {
      const dx = aim.p.x - pl.pos.x, dz = aim.p.z - pl.pos.z;
      if (dx * dx + dz * dz > 0.25) pl.yaw = Math.atan2(dx, dz);
    }
    { const dx = aim.p.x - pl.pos.x, dz = aim.p.z - pl.pos.z; aimPitch = Math.max(-0.9, Math.min(0.9, Math.atan2(aim.p.y - (pl.pos.y + 1.3), Math.hypot(dx, dz) + 0.01))); }
    castQ -= dt; basicQ -= dt; basicCd -= dt; comboT -= dt;
    const drawSk = skills[tool].aim === 'draw';
    if (drawSk) {
      if (firing && cds[tool] <= 0 && !(act && act.busy)) satDraw();
      else if (satPath.length) { if (satPath.length >= 2 && cds[tool] <= 0) useSkill(tool); satClear(); }
      castQ = 0;
    }
    const holdSk = !!skills[tool].hold;
    if (holdSk) {
      if (firing && cds[tool] <= 0 && !(act && act.busy)) { if (!bzHold) bzStart(); bzTick(dt); }
      else if (bzHold) { useSkill(tool); bzStop(); }
      castQ = 0;
    }
    if (!drawSk && !holdSk && (firing || castQ > 0) && cds[tool] <= 0 && !(act && act.busy)) { useSkill(tool); castQ = 0; }
    else if ((basicFiring || basicQ > 0) && basicCd <= 0 && !(act && act.busy) && !satPath.length && !bzHold) { useBasic(); basicQ = 0; }
  }
  if (muzzleT > 0) { muzzleT -= realDt; if (muzzleT <= 0) { muzzleSpr.visible = false; muzzleLight.intensity = 0; } }
  if (started && !pickerOpen) { updateAttractor(dt); updateWave(dt); updateEnemies(dt); updateArrows(dt); updateHealth(dt); }
  drawEnemies(dt);
  updateProjectiles(dt);
  updateDragon(dt);
  updateTNT(dt);
  updateIce(dt);
  updateFalling(dt);
  updateDebris(dt);
  updateParticles(dt);
  updateFlashes(dt);
  updateFx(dt);
  updateScreenFx(realDt);
  updateAimMarker();
  updateCooldownUI();
  metaTick(dt);
  updateCards(dt);
  for (const k of dirty) { const c = chunks.get(k); if (c && c.data && c.meshed && neighborsReady(c)) buildChunkMesh(c); }
  dirty.clear();
  renderer.render(scene, camera);
  updateCompass();
  if (destroyed !== shownScore) { shownScore = destroyed; scoreEl.textContent = destroyed.toLocaleString('ko-KR'); }
}
requestAnimationFrame(frame);
