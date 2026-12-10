'use strict';
// 조준 (복셀 레이캐스트)

// ================= 조준 (복셀 DDA 레이캐스트) =================
function raycastVoxel(ox, oy, oz, dx, dy, dz, maxDist) {
  if (oy >= H && dy < 0) { const t0 = (oy - H + 0.001) / -dy; ox += dx * t0; oy += dy * t0; oz += dz * t0; }
  let x = Math.floor(ox), y = Math.floor(oy), z = Math.floor(oz);
  const stX = dx > 0 ? 1 : -1, stY = dy > 0 ? 1 : -1, stZ = dz > 0 ? 1 : -1;
  const tdX = dx ? Math.abs(1 / dx) : Infinity, tdY = dy ? Math.abs(1 / dy) : Infinity, tdZ = dz ? Math.abs(1 / dz) : Infinity;
  let tmX = dx ? (dx > 0 ? x + 1 - ox : ox - x) * tdX : Infinity;
  let tmY = dy ? (dy > 0 ? y + 1 - oy : oy - y) * tdY : Infinity;
  let tmZ = dz ? (dz > 0 ? z + 1 - oz : oz - z) * tdZ : Infinity;
  let t = 0, nx = 0, ny = 0, nz = 0;
  for (let i = 0; i < 700 && t <= maxDist; i++) {
    if (y < 0 && dy < 0) return null;
    if (get(x, y, z)) return { x, y, z, nx, ny, nz, px: ox + dx * t, py: oy + dy * t, pz: oz + dz * t };
    if (tmX < tmY && tmX < tmZ) { x += stX; t = tmX; tmX += tdX; nx = -stX; ny = 0; nz = 0; }
    else if (tmY < tmZ) { y += stY; t = tmY; tmY += tdY; nx = 0; ny = -stY; nz = 0; }
    else { z += stZ; t = tmZ; tmZ += tdZ; nx = 0; ny = 0; nz = -stZ; }
  }
  return null;
}
function topY(x, z) { for (let y = H - 1; y > 0; y--) if (get(x, y, z)) return y + 1; return 1; }
const ray = new THREE.Raycaster();
const mouse = new THREE.Vector2(0, -0.2);
const aim = { hit: null, p: new V3(), n: new V3(0, 1, 0) };
function updateAim() {
  ray.setFromCamera(mouse, camera);
  const o = ray.ray.origin, d = ray.ray.direction;
  const h = raycastVoxel(o.x, o.y, o.z, d.x, d.y, d.z, 500);
  aim.hit = h;
  if (h) { aim.p.set(h.px, h.py, h.pz); aim.n.set(h.nx, h.ny, h.nz); }
  else if (Math.abs(d.y) > 1e-4) {
    const t = (pl.pos.y - o.y) / d.y;
    aim.p.set(o.x + d.x * t, pl.pos.y, o.z + d.z * t); aim.n.set(0, 1, 0);
  }
}
const aimBox = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1.04, 1.04, 1.04)), new THREE.LineBasicMaterial({ color: 0xffffff }));
const ghost = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ color: 0xff5544, transparent: true, opacity: 0.45, depthWrite: false }));
const ring = new THREE.Mesh(new THREE.RingGeometry(0.93, 1, 56), new THREE.MeshBasicMaterial({ color: 0xffd27a, transparent: true, opacity: 0.7, side: THREE.DoubleSide, depthWrite: false }));
scene.add(aimBox, ghost, ring);
const LEAP_MAX = 26;
// 벽 옆면이나 천장을 겨눠도 그 앞의 땅바닥 지점으로 내려서 돌려준다
function groundPoint(p, n) {
  if (n.y > 0.5) return p.clone();
  const x = Math.floor(p.x + n.x * 0.5), z = Math.floor(p.z + n.z * 0.5);
  let y = Math.min(H - 1, Math.floor(p.y));
  while (y > 0 && !get(x, y, z)) y--;
  return new V3(p.x + n.x * 0.5, y + 1, p.z + n.z * 0.5);
}
function leapTarget() {
  let tx = aim.p.x, tz = aim.p.z;
  const dx = tx - pl.pos.x, dz = tz - pl.pos.z, d = Math.hypot(dx, dz);
  if (d > LEAP_MAX) { tx = pl.pos.x + dx / d * LEAP_MAX; tz = pl.pos.z + dz / d * LEAP_MAX; }
  const ty = d <= LEAP_MAX && aim.hit && aim.n.y > 0.5 ? aim.p.y : topY(Math.floor(tx), Math.floor(tz));
  return { x: tx, y: ty, z: tz };
}
function updateAimMarker() {
  aimBox.visible = ghost.visible = ring.visible = false;
  if (!started || pickerOpen) return;
  const s = skills[tool];
  if (s.aim === 'ghost') {
    const h = aim.hit;
    if (h) { ghost.visible = true; ghost.position.set(h.x + h.nx + 0.5, h.y + h.ny + 0.5, h.z + h.nz + 0.5); }
  } else if (s.aim === 'box') {
    if (aim.hit) { aimBox.visible = true; aimBox.position.set(aim.hit.x + 0.5, aim.hit.y + 0.5, aim.hit.z + 0.5); }
  } else if (s.aim === 'ring') {
    if (aim.hit) { aimBox.visible = true; aimBox.position.set(aim.hit.x + 0.5, aim.hit.y + 0.5, aim.hit.z + 0.5); }
    ring.visible = true;
    ring.position.copy(groundPoint(aim.p, aim.n)); ring.position.y += 0.06;
    ring.quaternion.setFromUnitVectors(Z_AXIS, Y_AXIS);
    ring.scale.setScalar(s.R);
  } else if (s.aim === 'draw') {
    ring.visible = true;
    ring.position.copy(groundPoint(aim.p, aim.n)); ring.position.y += 0.06;
    ring.quaternion.setFromUnitVectors(Z_AXIS, Y_AXIS);
    ring.scale.setScalar(s.R);
  } else if (s.aim === 'self') {
    ring.visible = true;
    ring.position.set(pl.pos.x, pl.visY + 0.08, pl.pos.z);
    ring.quaternion.setFromUnitVectors(Z_AXIS, Y_AXIS);
    ring.scale.setScalar(s.R);
  } else if (s.aim === 'leap') {
    const t = leapTarget();
    ring.visible = true;
    ring.position.set(t.x, t.y + 0.06, t.z);
    ring.quaternion.setFromUnitVectors(Z_AXIS, Y_AXIS);
    ring.scale.setScalar(s.R);
  }
}
