'use strict';
// 조준 (복셀 레이캐스트)

// ================= 조준 (복셀 DDA 레이캐스트) =================
// units: true(기본)면 적 몸(combat/damage.js의 대상)에도 막힌다. 맞으면 결과에 unit이 들어감
function raycastVoxel(ox, oy, oz, dx, dy, dz, maxDist, units = true) {
  if (oy >= H && dy < 0) { const t0 = (oy - H + 0.001) / -dy; ox += dx * t0; oy += dy * t0; oz += dz * t0; }
  const u = units && combatants.size ? rayUnit(ox, oy, oz, dx, dy, dz, maxDist) : null;
  if (u) maxDist = u.t;
  const unitHit = () => {
    const px = ox + dx * u.t, py = oy + dy * u.t, pz = oz + dz * u.t, ax = Math.abs(dx), ay = Math.abs(dy), az = Math.abs(dz);
    const nx = ax >= ay && ax >= az ? -Math.sign(dx) : 0, ny = ay > ax && ay >= az ? -Math.sign(dy) : 0, nz = !nx && !ny ? -Math.sign(dz) : 0;
    return { x: Math.floor(px), y: Math.floor(py), z: Math.floor(pz), nx, ny, nz, px, py, pz, unit: u.unit };
  };
  let x = Math.floor(ox), y = Math.floor(oy), z = Math.floor(oz);
  const stX = dx > 0 ? 1 : -1, stY = dy > 0 ? 1 : -1, stZ = dz > 0 ? 1 : -1;
  const tdX = dx ? Math.abs(1 / dx) : Infinity, tdY = dy ? Math.abs(1 / dy) : Infinity, tdZ = dz ? Math.abs(1 / dz) : Infinity;
  let tmX = dx ? (dx > 0 ? x + 1 - ox : ox - x) * tdX : Infinity;
  let tmY = dy ? (dy > 0 ? y + 1 - oy : oy - y) * tdY : Infinity;
  let tmZ = dz ? (dz > 0 ? z + 1 - oz : oz - z) * tdZ : Infinity;
  let t = 0, nx = 0, ny = 0, nz = 0;
  for (let i = 0; i < 700 && t <= maxDist; i++) {
    if (y < 0 && dy < 0) return u ? unitHit() : null;
    if (get(x, y, z)) return { x, y, z, nx, ny, nz, px: ox + dx * t, py: oy + dy * t, pz: oz + dz * t };
    if (tmX < tmY && tmX < tmZ) { x += stX; t = tmX; tmX += tdX; nx = -stX; ny = 0; nz = 0; }
    else if (tmY < tmZ) { y += stY; t = tmY; tmY += tdY; nx = 0; ny = -stY; nz = 0; }
    else { z += stZ; t = tmZ; tmZ += tdZ; nx = 0; ny = 0; nz = -stZ; }
  }
  return u ? unitHit() : null;
}
function topY(x, z) { for (let y = H - 1; y > 0; y--) if (get(x, y, z)) return y + 1; return 1; }
const ray = new THREE.Raycaster();
const mouse = new THREE.Vector2(0, -0.2);
// aim.p: 기술이 겨누는 점. aim.lift: 그 점이 바닥에서 얼마나 띄워졌는지 (groundPoint가 다시 내려서 씀)
// aim.target: 자동 조준으로 붙은 적
const aim = { hit: null, p: new V3(), n: new V3(0, 1, 0), lift: 0, target: null };
const AIM_LIFT = 1.1, MAGNET_PX = 70, MAGNET_KEEP_PX = 110;
let touchMode = false;   // 모바일 조작 중이면 ui/mobile.js가 조준점을 정한다
function updateAim() {
  if (touchMode) { touchAimApply(); return; }
  ray.setFromCamera(mouse, camera);
  const o = ray.ray.origin, d = ray.ray.direction;
  const h = raycastVoxel(o.x, o.y, o.z, d.x, d.y, d.z, 500, false);
  aim.hit = h;
  if (h) { aim.p.set(h.px, h.py, h.pz); aim.n.set(h.nx, h.ny, h.nz); }
  else if (viewMode === 'tps') { aim.p.set(o.x + d.x * 90, o.y + d.y * 90, o.z + d.z * 90); aim.n.set(-d.x, -d.y, -d.z); }
  else if (Math.abs(d.y) > 1e-4) {
    const t = (pl.pos.y - o.y) / d.y;
    aim.p.set(o.x + d.x * t, pl.pos.y, o.z + d.z * t); aim.n.set(0, 1, 0);
  }
  aim.lift = 0;
  // 자동 조준: 커서 근처(화면에서 70px) 적이 있으면 그 적 가슴에 착 붙는다. 한 번 붙으면 110px까지 유지
  const sa = skills[tool] && skills[tool].aim;
  const e = sa === 'draw' || sa === 'ring' || sa === 'leap' ? null : magnetTarget();
  aim.target = e;
  if (e) { const ch = e.T.h * 0.55; aim.p.set(e.pos.x, e.pos.y + ch, e.pos.z); aim.n.set(0, 1, 0); aim.lift = ch; return; }
  // 바닥 윗면을 겨누면 그 자리에 선 사람의 가슴 높이를 겨눈 것으로 본다
  // (쿼터뷰라 가까운 곳을 겨누면 총알이 발밑으로 꽂히던 문제)
  if (aim.n.y > 0.5 && viewMode !== 'tps') { aim.p.y += AIM_LIFT; aim.lift = AIM_LIFT; }
}
const _mv = new V3();
function magnetTarget() {
  if (typeof enemies === 'undefined' || !enemies.length) return null;
  let best = null, bd = Infinity;
  for (const e of enemies) {
    if (e.dead) continue;
    _mv.set(e.pos.x, e.pos.y + e.T.h * 0.55, e.pos.z).project(camera);
    let d = Math.hypot((_mv.x - mouse.x) * innerWidth / 2, (_mv.y - mouse.y) * innerHeight / 2);
    if (e === aim.target) d *= MAGNET_PX / MAGNET_KEEP_PX;
    if (d < MAGNET_PX && d < bd) { bd = d; best = e; }
  }
  return best;
}
const aimBox = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1.04, 1.04, 1.04)), new THREE.LineBasicMaterial({ color: 0xffffff }));
const ghost = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ color: 0xff5544, transparent: true, opacity: 0.45, depthWrite: false }));
const ring = new THREE.Mesh(new THREE.RingGeometry(0.93, 1, 56), new THREE.MeshBasicMaterial({ color: 0xffd27a, transparent: true, opacity: 0.7, side: THREE.DoubleSide, depthWrite: false }));
scene.add(aimBox, ghost, ring);
const LEAP_MAX = 26;
// 벽 옆면이나 천장을 겨눠도 그 앞의 땅바닥 지점으로 내려서 돌려준다
function groundPoint(p, n) {
  if (n.y > 0.5) return new V3(p.x, p.y - (p === aim.p ? aim.lift : 0), p.z);
  const x = Math.floor(p.x + n.x * 0.5), z = Math.floor(p.z + n.z * 0.5);
  let y = Math.min(H - 1, Math.floor(p.y));
  while (y > 0 && !get(x, y, z)) y--;
  return new V3(p.x + n.x * 0.5, y + 1, p.z + n.z * 0.5);
}
function leapTarget(max = LEAP_MAX) {
  let tx = aim.p.x, tz = aim.p.z;
  const dx = tx - pl.pos.x, dz = tz - pl.pos.z, d = Math.hypot(dx, dz);
  if (d > max) { tx = pl.pos.x + dx / d * max; tz = pl.pos.z + dz / d * max; }
  const ty = d <= max && aim.hit && aim.n.y > 0.5 ? aim.p.y - aim.lift : topY(Math.floor(tx), Math.floor(tz));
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
    ring.scale.setScalar(s.R * SKL0 * skillMods(s.id).area);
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
    const t = leapTarget(s.range);
    ring.visible = true;
    ring.position.set(t.x, t.y + 0.06, t.z);
    ring.quaternion.setFromUnitVectors(Z_AXIS, Y_AXIS);
    ring.scale.setScalar(s.R);
  }
}
