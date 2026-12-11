'use strict';
// 캐릭터 모델 (직업별)

// ================= 캐릭터 (직업별 모델) =================
function mbox(w, h, d, color, basic) {
  const mat = basic ? new THREE.MeshBasicMaterial({ color }) : new THREE.MeshLambertMaterial({ color });
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.castShadow = true;
  return m;
}
const pg = new THREE.Group();
scene.add(pg);
const SKIN = 0xf3c89c, GOLDC = 0xf0bd3c, STEEL = 0xc5ccd6;
// 벽 뒤에 가려졌을 때만 보이는 실루엣: 캐릭터보다 먼저(불투명 단계에서) 그린다
const silMat = new THREE.MeshBasicMaterial({ color: 0xffe3c8, opacity: 0.45, depthWrite: false, depthFunc: THREE.GreaterDepth, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor });
let rig = null;
function grp(parent, x, y, z) { const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g); return g; }
function part(parent, w, h, d, color, x, y, z, basic) { const m = mbox(w, h, d, color, basic); m.position.set(x, y, z); parent.add(m); return m; }
function limb(parent, x, y, w, h, color, end) {
  const g = grp(parent, x, y, 0);
  part(g, w, h, w + 0.04, color, 0, -h / 2, 0);
  if (end) part(g, w + 0.01, 0.14, w + 0.05, end, 0, -h - 0.05, 0);
  return g;
}
function buildRig(c) {
  pg.traverse(o => {
    if (o.isMesh) { o.geometry.dispose(); if (o.material !== silMat) o.material.dispose(); }
    else if (o.isSprite) o.material.dispose();
  });
  pg.clear();
  const L = CLASSES[c].look;   // 옷 색 { shirt, pants, boots, belt }
  const body = grp(pg, 0, 0.85, 0); body.rotation.order = 'YXZ';
  const root = grp(body, 0, -0.85, 0);
  const hips = grp(root, 0, 0.66, 0);
  const legL = limb(hips, -0.15, 0, 0.24, 0.66, L.pants, L.boots), legR = limb(hips, 0.15, 0, 0.24, 0.66, L.pants, L.boots);
  const torsoG = grp(hips, 0, 0, 0); torsoG.rotation.order = 'YXZ';
  part(torsoG, 0.62, 0.66, 0.38, L.shirt, 0, 0.33, 0);
  part(torsoG, 0.64, 0.12, 0.4, L.belt, 0, 0.06, 0);
  const headG = grp(torsoG, 0, 0.72, 0);
  part(headG, 0.48, 0.46, 0.46, SKIN, 0, 0.2, 0);
  for (const sx of [-0.11, 0.11]) part(headG, 0.08, 0.1, 0.02, 0x1a1a1a, sx, 0.22, 0.235);
  const armL = limb(torsoG, -0.42, 0.62, 0.18, 0.5, L.shirt, SKIN), armR = limb(torsoG, 0.42, 0.62, 0.18, 0.5, L.shirt, SKIN);
  const hand = grp(armR, 0, -0.6, 0);
  const tip = new THREE.Object3D(); hand.add(tip);
  let cape = null, glow = null, guns = null;
  // 직업별 장비·무기 (각 직업 파일의 defineClass(gear))
  const D = CLASSES[c];
  ({ cape = null, glow = null, guns = null } = (D.gear && D.gear({ root, hips, torsoG, headG, armL, armR, legL, legR, hand, tip, L })) || {});
  const ms = [];
  pg.traverse(o => { if (o.isMesh) { o.renderOrder = 2; if (o.material.isMeshLambertMaterial) ms.push(o); } });
  for (const o of ms) { o.renderOrder = 2; const s = new THREE.Mesh(o.geometry, silMat); s.renderOrder = 1; o.add(s); }
  rig = { body, hips, torsoG, headG, armL, armR, legL, legR, hand, tip, cape, glow, guns, mats: ms.map(o => o.material) };
  if (dragon) setRigGlow(0.35, 0.19, 0.04);
}

// 거너가 들고 있는 총 바꾸기 (고른 기술에 맞춰)
const GUN_TIP = { rifle: [0, 0.06, 1.22], sniper: [0, 0.06, 2.5], bazooka: [0, 0.14, 1.28], flamer: [0, 0.04, 1.34] };
const GUN_OF = { sniper: 'sniper', bazooka: 'bazooka', flamer: 'flamer' };
function setGun(name) {
  if (!rig || !rig.guns) return;
  for (const k of ['rifle', 'sniper', 'bazooka', 'flamer']) rig.guns[k].visible = k === name;
  rig.guns.tank.visible = name === 'flamer';
  rig.tip.position.set(...GUN_TIP[name]);
}
