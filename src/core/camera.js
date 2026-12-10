'use strict';
// 쿼터뷰 카메라

// ================= 카메라 =================
const camTarget = new V3();
let camYaw = Math.PI / 4, camYawT = camYaw, zoom = 1;
function updateCamera(dt) {
  camYaw += (camYawT - camYaw) * (1 - Math.exp(-10 * dt));
  _v.set(pl.pos.x, pl.visY + 1, pl.pos.z);
  camTarget.lerp(_v, 1 - Math.exp(-8 * dt));
  const dist = 80;
  camera.position.set(camTarget.x + Math.sin(camYaw) * dist, camTarget.y + dist * 0.85, camTarget.z + Math.cos(camYaw) * dist);
  camera.lookAt(camTarget);
  shake *= Math.exp(-5 * dt);
  const sh = calmFx ? shake * 0.3 : shake;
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
