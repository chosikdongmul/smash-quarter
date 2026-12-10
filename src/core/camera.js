'use strict';
// 쿼터뷰 카메라

// ================= 카메라 =================
const camTarget = new V3();
let camYaw = Math.PI / 4, camYawT = camYaw, zoom = 1;

// 시점: 'quarter' 쿼터뷰 / 'tps' 3인칭 슈팅 (마우스로 시점, 화면 가운데 조준점). T 키로 바꾼다
let viewMode = 'quarter', camPitch = 0.14, tpsDist = 6.5;
// TPS_AIM_Y: 조준점 높이 (화면 좌표, 0 = 가운데). 가운데보다 위라서 멀리까지 겨눌 수 있다 (CSS #crosshair top과 맞출 것)
const TPS_SENS = 0.0024, TPS_SHOULDER = 0.85, TPS_HEIGHT = 1.95, TPS_AIM_Y = 0.18, TPS_FOG = new THREE.Fog(0xb8e0f4, 50, 108);
function setView(m) {
  viewMode = m === 'tps' ? 'tps' : 'quarter';
  const tps = viewMode === 'tps';
  camera = tps ? camPersp : camOrtho;
  scene.fog = tps ? TPS_FOG : null;
  document.body.classList.toggle('tps', tps);
  if (tps) { mouse.set(0, TPS_AIM_Y); camYawT = camYaw; }
  else { camYawT = Math.round((camYaw - Math.PI / 4) / (Math.PI / 2)) * (Math.PI / 2) + Math.PI / 4; if (document.pointerLockElement) document.exitPointerLock(); }
  for (const b of document.querySelectorAll('#start .view')) b.classList.toggle('on', b.dataset.v === viewMode);
  try { localStorage.setItem('sq-view', viewMode); } catch (e) {}
}
// 마우스를 움직인 만큼 시점을 돌린다 (포인터 잠금 중일 때)
function lookBy(mx, my) {
  camYaw -= mx * TPS_SENS; camYawT = camYaw;
  camPitch = Math.max(-0.85, Math.min(1.15, camPitch + my * TPS_SENS));
}
const _tp = new V3();
function updateCameraTPS(dt) {
  _v.set(pl.pos.x, pl.visY + TPS_HEIGHT, pl.pos.z);
  camTarget.lerp(_v, 1 - Math.exp(-22 * dt));
  const cp = Math.cos(camPitch), bx = Math.sin(camYaw) * cp, by = Math.sin(camPitch), bz = Math.cos(camYaw) * cp;
  // 오른쪽 어깨 너머 (벽에 막히면 그만큼 당겨 온다)
  _tp.set(camTarget.x + Math.cos(camYaw) * TPS_SHOULDER, camTarget.y, camTarget.z - Math.sin(camYaw) * TPS_SHOULDER);
  let d = tpsDist;
  const h = raycastVoxel(_tp.x, _tp.y, _tp.z, bx, by, bz, tpsDist + 0.4, false);
  if (h) d = Math.max(0.5, Math.hypot(h.px - _tp.x, h.py - _tp.y, h.pz - _tp.z) - 0.4);
  camera.position.set(_tp.x + bx * d, _tp.y + by * d, _tp.z + bz * d);
  camera.lookAt(_tp.x - bx * 20, _tp.y - by * 20, _tp.z - bz * 20);
}
function updateCamera(dt) {
  if (viewMode === 'tps') {
    updateCameraTPS(dt);
    shake *= Math.exp(-8 * dt);
    // 흔들림은 약하게, 상한을 둔다 (큰 기술이 겹쳐도 화면이 요동치지 않게)
    const sh = Math.min(0.12, (calmFx ? shake * 0.3 : shake) * 0.08);
    if (sh > 0.003) { camera.position.x += (Math.random() - 0.5) * sh; camera.position.y += (Math.random() - 0.5) * sh; camera.position.z += (Math.random() - 0.5) * sh; }
    zoomPunch *= Math.exp(-6 * dt);
    camera.zoom = 1 + (calmFx ? 0 : zoomPunch * 0.6);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    sun.position.set(pl.pos.x + 26, pl.pos.y + 60, pl.pos.z + 16);
    sun.target.position.copy(pl.pos);
    return;
  }
  camYaw += (camYawT - camYaw) * (1 - Math.exp(-10 * dt));
  _v.set(pl.pos.x, pl.visY + 1, pl.pos.z);
  camTarget.lerp(_v, 1 - Math.exp(-8 * dt));
  const dist = 80;
  camera.position.set(camTarget.x + Math.sin(camYaw) * dist, camTarget.y + dist * 0.85, camTarget.z + Math.cos(camYaw) * dist);
  camera.lookAt(camTarget);
  shake *= Math.exp(-8 * dt);
  const sh = Math.min(0.5, (calmFx ? shake * 0.3 : shake) * 0.35);
  if (sh > 0.01) {
    camera.position.x += (Math.random() - 0.5) * sh;
    camera.position.y += (Math.random() - 0.5) * sh;
    camera.position.z += (Math.random() - 0.5) * sh;
  }
  zoomPunch *= Math.exp(-6 * dt);
  camera.zoom = zoom * (1 + (calmFx ? 0 : zoomPunch));
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld();
  sun.position.set(camTarget.x + 26, camTarget.y + 60, camTarget.z + 16);
  sun.target.position.copy(camTarget);
}
