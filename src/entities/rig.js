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
const LOOK = {
  warrior: { shirt: 0xb8342a, pants: 0x3a3f4a, boots: 0x4a3426, belt: 0x6b4a2a },
  mage: { shirt: 0x5b3fa8, pants: 0x3b2a6e, boots: 0x2a2030, belt: GOLDC },
  gunner: { shirt: 0x5f7a3a, pants: 0x7a6646, boots: 0x2f2a24, belt: 0x3a3a2e },
  rogue: { shirt: 0x2f2b3d, pants: 0x23212d, boots: 0x16141c, belt: 0x6a4630 },
};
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
  const L = LOOK[c];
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
  if (c === 'warrior') {
    part(torsoG, 0.66, 0.42, 0.08, STEEL, 0, 0.44, 0.2);                       // 흉갑
    part(armL, 0.3, 0.18, 0.44, STEEL, 0, 0, 0); part(armR, 0.3, 0.18, 0.44, STEEL, 0, 0, 0);
    part(headG, 0.54, 0.2, 0.54, STEEL, 0, 0.4, 0);                             // 투구
    for (const sx of [-0.27, 0.27]) part(headG, 0.06, 0.26, 0.5, STEEL, sx, 0.2, -0.02);
    part(headG, 0.08, 0.2, 0.46, 0xd9302a, 0, 0.58, -0.04);                     // 깃털
    cape = grp(torsoG, 0, 0.64, -0.22);
    part(cape, 0.58, 0.98, 0.05, 0xa81f2a, 0, -0.49, 0);
    part(hand, 0.09, 0.09, 0.3, 0x5a3a22, 0, 0, 0.02);                          // 대검
    part(hand, 0.12, 0.12, 0.12, GOLDC, 0, 0, -0.16);
    part(hand, 0.46, 0.09, 0.1, GOLDC, 0, 0, 0.2);
    part(hand, 0.18, 0.06, 1.25, 0xe3e9f0, 0, 0, 0.88);
    part(hand, 0.06, 0.07, 1.15, 0x9aa6b4, 0, 0, 0.86);
    tip.position.set(0, 0, 1.5);
  } else if (c === 'rogue') {
    const HOOD = 0x3a3450, SCARF = 0x9a2436;
    part(headG, 0.54, 0.28, 0.54, HOOD, 0, 0.38, -0.01);                          // 두건
    for (const sx of [-0.26, 0.26]) part(headG, 0.06, 0.34, 0.5, HOOD, sx, 0.18, -0.03);
    part(headG, 0.5, 0.36, 0.08, HOOD, 0, 0.2, -0.25);
    part(headG, 0.5, 0.17, 0.04, SCARF, 0, 0.07, 0.24);                           // 복면
    part(torsoG, 0.66, 0.14, 0.42, SCARF, 0, 0.6, 0);                             // 목도리
    part(torsoG, 0.1, 0.5, 0.44, 0x4a3a2a, 0.2, 0.32, 0).rotation.x = 0;
    cape = grp(torsoG, 0.14, 0.6, -0.22);                                          // 목도리 자락 (망토처럼 펄럭)
    part(cape, 0.16, 0.9, 0.04, SCARF, 0, -0.45, 0);
    part(cape, 0.14, 0.7, 0.04, SCARF, -0.2, -0.35, 0.01);
    part(hand, 0.08, 0.1, 0.2, 0x2a1e18, 0, 0, 0);                                // 단검 (오른손)
    part(hand, 0.24, 0.06, 0.06, 0x8a8f9a, 0, 0, 0.11);
    part(hand, 0.05, 0.11, 0.62, 0xd8dee8, 0, 0, 0.45);
    const handL = grp(armL, 0, -0.6, 0);                                           // 단검 (왼손, 역수)
    part(handL, 0.08, 0.1, 0.2, 0x2a1e18, 0, 0, 0);
    part(handL, 0.05, 0.5, 0.11, 0xd8dee8, 0, -0.3, 0.02);
    tip.position.set(0, 0, 0.75);
  } else if (c === 'mage') {
    part(hips, 0.66, 0.46, 0.44, L.shirt, 0, -0.2, 0);                          // 로브 자락
    part(headG, 0.36, 0.22, 0.08, 0xf2efe6, 0, 0.04, 0.24);                      // 수염
    part(headG, 0.8, 0.06, 0.8, 0x3f2a85, 0, 0.45, 0);                           // 고깔모자
    part(headG, 0.46, 0.24, 0.46, 0x4a3298, 0, 0.6, -0.02);
    part(headG, 0.32, 0.22, 0.32, 0x4a3298, 0, 0.82, -0.08);
    part(headG, 0.18, 0.2, 0.18, 0x4a3298, 0, 1.0, -0.16);
    part(headG, 0.12, 0.12, 0.04, GOLDC, 0, 0.62, 0.24);
    part(hand, 0.08, 1.8, 0.08, 0x6b4426, 0, 0.35, 0);                          // 지팡이
    part(hand, 0.06, 0.24, 0.06, GOLDC, 0.12, 1.3, 0); part(hand, 0.06, 0.24, 0.06, GOLDC, -0.12, 1.3, 0);
    const orb = part(hand, 0.24, 0.24, 0.24, 0xa8ecff, 0, 1.38, 0, true);
    glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: 0x6fd0ff, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
    glow.position.copy(orb.position); hand.add(glow);
    tip.position.copy(orb.position);
  } else {
    const strap = part(torsoG, 0.1, 0.82, 0.05, 0xc9a04a, 0, 0.36, 0.21); strap.rotation.z = 0.75;   // 탄띠
    part(torsoG, 0.5, 0.52, 0.24, 0x4a5a2e, 0, 0.38, -0.3);                      // 배낭
    part(headG, 0.52, 0.14, 0.52, 0x3d4f26, 0, 0.47, 0);                          // 모자
    part(headG, 0.5, 0.05, 0.22, 0x3d4f26, 0, 0.41, 0.34);
    part(headG, 0.5, 0.08, 0.05, 0x2a2a2a, 0, 0.33, 0.24);                        // 고글
    for (const sx of [-0.11, 0.11]) part(headG, 0.15, 0.11, 0.05, 0xffa53a, sx, 0.33, 0.255);
    const gR = grp(hand, 0, 0, 0), gS = grp(hand, 0, 0, 0), gB = grp(hand, 0, 0, 0), gF = grp(hand, 0, 0, 0), gT = grp(torsoG, 0, 0, 0);
    part(gR, 0.16, 0.2, 0.8, 0x30343c, 0, 0.02, 0.3);                             // 소총
    part(gR, 0.08, 0.08, 0.5, 0x1e2026, 0, 0.06, 0.92);
    part(gR, 0.2, 0.24, 0.22, 0x6b5a32, 0, -0.18, 0.28);
    part(gR, 0.12, 0.18, 0.3, 0x5a3a22, 0, -0.02, -0.22);
    part(gR, 0.05, 0.07, 0.12, 0x1e2026, 0, 0.15, 0.5);
    part(gS, 0.14, 0.2, 1.0, 0x2a2e36, 0, 0.02, 0.35);                            // 중저격총
    part(gS, 0.08, 0.08, 1.5, 0x1a1c22, 0, 0.06, 1.6);
    part(gS, 0.16, 0.14, 0.22, 0x1a1c22, 0, 0.06, 2.38);
    part(gS, 0.11, 0.11, 0.55, 0x111316, 0, 0.21, 0.4);
    part(gS, 0.13, 0.22, 0.36, 0x4a3a22, 0, -0.04, -0.3);
    for (const sx of [-0.07, 0.07]) part(gS, 0.04, 0.34, 0.04, 0x1e2026, sx, -0.16, 1.25);
    part(gB, 0.36, 0.36, 1.7, 0x3a5a7a, 0, 0.14, 0.35);                           // 레이저 바주카
    part(gB, 0.44, 0.44, 0.16, 0x5ef2ff, 0, 0.14, 1.18, true);
    part(gB, 0.44, 0.44, 0.12, 0x24384c, 0, 0.14, -0.5);
    part(gB, 0.14, 0.26, 0.16, 0x1e2026, 0, -0.12, 0.25);
    part(gB, 0.1, 0.12, 0.3, 0x5ef2ff, 0, 0.36, 0.3, true);
    part(gF, 0.16, 0.18, 0.9, 0x5a2a1e, 0, 0.02, 0.4);                            // 화염방사기
    part(gF, 0.1, 0.1, 0.42, 0x1e2026, 0, 0.04, 1.02);
    part(gF, 0.2, 0.2, 0.12, 0x2a2a2a, 0, 0.04, 1.26);
    part(gF, 0.06, 0.06, 0.08, 0x6fd0ff, 0, -0.05, 1.24, true);
    for (const sx of [-0.13, 0.13]) part(gT, 0.24, 0.56, 0.24, 0xc4402a, sx, 0.4, -0.46);   // 연료통
    guns = { rifle: gR, sniper: gS, bazooka: gB, flamer: gF, tank: gT };
    tip.position.set(0, 0.06, 1.22);
  }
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
