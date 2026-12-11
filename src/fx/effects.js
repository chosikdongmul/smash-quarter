'use strict';
// 충격파, 바람, 번개, 검 궤적 등 이펙트

// ================= 이펙트 (충격파·바람·소닉붐·번개·검기) =================
function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
const ringTex = canvasTex(256, 256, g => {
  const gr = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.6, 'rgba(255,255,255,0)');
  gr.addColorStop(0.84, 'rgba(255,255,255,0.45)'); gr.addColorStop(0.94, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
});
const streakTex = canvasTex(512, 128, (g, w, h) => {
  for (let i = 0; i < 110; i++) {
    const y = Math.random() * h, len = 40 + Math.random() * 220, x = Math.random() * w, a = 0.25 + Math.random() * 0.75, th = 1 + Math.random() * 3.5;
    for (const ox of [0, -w]) {
      const gr = g.createLinearGradient(x + ox, 0, x + ox + len, 0);
      gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.75, `rgba(255,255,255,${a})`); gr.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = gr; g.fillRect(x + ox, y, len, th);
    }
  }
  g.globalCompositeOperation = 'destination-in';
  const v = g.createLinearGradient(0, 0, 0, h);
  v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(0.3, 'rgba(0,0,0,1)'); v.addColorStop(0.7, 'rgba(0,0,0,1)'); v.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = v; g.fillRect(0, 0, w, h);
});
streakTex.wrapS = THREE.RepeatWrapping;
const glowTex = canvasTex(128, 128, g => {
  const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.25, 'rgba(255,255,255,0.6)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
});
const starTex = canvasTex(128, 128, g => {
  const gr = g.createRadialGradient(64, 64, 0, 64, 64, 40);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  g.fillStyle = 'rgba(255,255,255,0.9)';
  for (let k = 0; k < 4; k++) { g.save(); g.translate(64, 64); g.rotate(k * Math.PI / 4); g.beginPath(); g.moveTo(-64, 0); g.lineTo(0, -4); g.lineTo(64, 0); g.lineTo(0, 4); g.fill(); g.restore(); }
});
const diskTex = canvasTex(256, 256, g => {
  const gr = g.createRadialGradient(128, 128, 10, 128, 128, 128);
  gr.addColorStop(0, 'rgba(255,240,255,0)'); gr.addColorStop(0.16, 'rgba(255,230,255,1)'); gr.addColorStop(0.32, 'rgba(200,110,255,0.95)');
  gr.addColorStop(0.65, 'rgba(110,40,220,0.4)'); gr.addColorStop(1, 'rgba(40,0,120,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
  g.globalCompositeOperation = 'destination-out';
  for (let i = 0; i < 5; i++) {
    g.save(); g.translate(128, 128); g.rotate(i * Math.PI * 2 / 5); g.beginPath();
    for (let t = 0; t <= 1; t += 0.02) { const r = 26 + t * 104, a = t * 3.2; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
    g.lineWidth = 9; g.strokeStyle = 'rgba(0,0,0,0.65)'; g.stroke(); g.restore();
  }
});

const FX = [];
const fxPlane = new THREE.PlaneGeometry(1, 1);
const fxBox = new THREE.BoxGeometry(1, 1, 1);
const fxCyl = new THREE.CylinderGeometry(1, 1, 1, 48, 1, true);
const fxCone = new THREE.CylinderGeometry(1, 0.22, 1, 40, 1, true);
// 처음 보이는 재질은 그 순간 셰이더를 만드느라 한 프레임 멈칫한다 → 시작할 때 자주 쓰는 이펙트를 땅 밑에 한 번씩 만들어 미리 컴파일
function warmShaders() {
  const y = -60, P = new V3(0, y, 0), d = new V3(1, 0, 0);
  const tries = [
    () => slashFx(0, y, 0, 0, {}), () => slashFx(0, y, 0, 0, { geo: bladeGeo }), () => shockwave(0, y, 0, {}), () => shockwave(0, y, 0, { dir: d }),
    () => vaporCone(P, d, {}), () => speedLine(0, y, 0, d, 2, {}), () => windWall(0, y, 0, {}), () => pillar(0, y, 0, {}),
    () => bolt(P, new V3(2, y, 0), {}), () => swordTrail(0, y, 0, 2, 0, 1, {}), () => flashSphere(0, y, 0, 1), () => sparkBurst(0, y, 0, 2, 1),
  ];
  const kids = new Set(scene.children), nFx = FX.length, nFl = flashes.length;
  for (const f of tries) { try { f(); } catch (e) {} }
  try { renderer.compile(scene, camera); } catch (e) {}
  // 재질을 버리면 셰이더도 같이 지워지므로, 미리 만든 이펙트는 숨겨서 계속 들고 있는다 (그리지는 않음)
  FX.splice(nFx); flashes.splice(nFl);
  for (const o of scene.children) if (!kids.has(o)) o.visible = false;
}
function addFx(o) { o.t = 0; o.cm = CM; FX.push(o); return o; }
function updateFx(dt) { updateFx0(dt); useCM(CM0); }
function updateFx0(dt) {
  for (let i = FX.length - 1; i >= 0; i--) {
    const f = FX[i];
    f.t += dt;
    useCM(f.cm);
    if (f.update(f, dt) === false) {
      const j = FX.indexOf(f);
      if (j >= 0) FX.splice(j, 1);
      if (f.mesh) { scene.remove(f.mesh); f.mesh.material.dispose(); }
      // 끝난 효과도 정리 함수를 꼭 부른다 (빛·메시가 남던 문제)
      if (f.dispose && !f.disposed) { f.disposed = true; f.dispose(); }
    }
  }
}
function later(sec, fn) { addFx({ update(f) { if (f.t >= sec) { fn(); return false; } } }); }
function fxMat(color, map, opacity = 1) {
  return new THREE.MeshBasicMaterial({ color, map, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
}
// 퍼져 나가는 충격파 고리 (dir 없으면 땅과 평행)
function shockwave(x, y, z, o = {}) {
  const r0 = o.r0 ?? 0.5, r1 = (o.r1 ?? 10) * SKL, dur = o.dur ?? 0.4, op = o.opacity ?? 1;
  const m = new THREE.Mesh(fxPlane, fxMat(o.color ?? 0xffffff, ringTex, op));
  m.position.set(x, y, z);
  if (o.dir) m.quaternion.setFromUnitVectors(Z_AXIS, o.dir); else m.rotation.x = -Math.PI / 2;
  m.scale.set(r0 * 2, r0 * 2, 1);
  scene.add(m);
  addFx({ mesh: m, update(f) {
    const k = f.t / dur;
    if (k >= 1) return false;
    const r = r0 + (r1 - r0) * (1 - (1 - k) ** 3);
    m.scale.set(r * 2, r * 2, 1);
    m.material.opacity = op * (1 - k) ** 1.3;
  } });
}
// 땅을 쓸고 지나가는 바람 벽 (원통)
function windWall(x, y, z, o = {}) {
  const r0 = o.r0 ?? 1, r1 = (o.r1 ?? 10) * SKL, h = (o.h ?? 2.5) * SKL, dur = o.dur ?? 0.5, op = o.opacity ?? 0.9;
  const m = new THREE.Mesh(fxCyl, fxMat(o.color ?? 0xffffff, streakTex, op));
  m.position.set(x, y, z);
  m.rotation.y = Math.random() * 6;
  scene.add(m);
  const spin = (Math.random() < 0.5 ? -1 : 1) * (o.spin ?? 3);
  addFx({ mesh: m, update(f, dt) {
    const k = f.t / dur;
    if (k >= 1) return false;
    const r = r0 + (r1 - r0) * (1 - (1 - k) ** 2.5), hh = h * (1 - k * 0.7);
    m.scale.set(r, hh, r);
    m.position.y = y + hh * 0.5 - 0.2;
    m.rotation.y += spin * dt;
    m.material.opacity = op * (1 - k) ** 1.4;
  } });
}
// 음속 돌파 증기 원뿔
function vaporCone(p, dir, o = {}) {
  const dur = o.dur ?? 0.35, op = o.opacity ?? 1;
  const m = new THREE.Mesh(fxCone, fxMat(0xffffff, streakTex, op));
  const back = dir.clone().negate();
  m.quaternion.setFromUnitVectors(Y_AXIS, back);
  scene.add(m);
  const base = p.clone();
  addFx({ mesh: m, update(f, dt) {
    const k = f.t / dur;
    if (k >= 1) return false;
    const e = 1 - (1 - k) ** 2, r = 0.7 + e * (o.r ?? 4.5), len = 1.2 + e * (o.len ?? 5);
    m.scale.set(r, len, r);
    m.position.copy(base).addScaledVector(back, len * 0.5 - 0.6);
    m.rotateY(dt * 9);
    m.material.opacity = op * (1 - k) ** 1.5;
  } });
}
// 가는 빛줄기 (속도선·예광탄)
function speedLine(x, y, z, dir, len, o = {}) {
  const w = o.w ?? 0.07, dur = o.dur ?? 0.18, op = o.opacity ?? 0.85;
  const m = new THREE.Mesh(fxBox, new THREE.MeshBasicMaterial({ color: o.color ?? 0xffffff, transparent: true, opacity: op, depthWrite: false, blending: THREE.AdditiveBlending }));
  m.position.set(x, y, z);
  m.lookAt(x + dir.x, y + dir.y, z + dir.z);
  m.scale.set(w, w, len);
  scene.add(m);
  addFx({ mesh: m, update(f) {
    const k = f.t / dur;
    if (k >= 1) return false;
    m.material.opacity = op * (1 - k);
    m.scale.x = m.scale.y = w * (1 - k * 0.6);
  } });
}
function tracer(a, b, color = 0xffd27a, w = 0.08, dur = 0.07) {
  const len = a.distanceTo(b);
  if (len < 0.2) return;
  const d = b.clone().sub(a).divideScalar(len), c = a.clone().add(b).multiplyScalar(0.5);
  speedLine(c.x, c.y, c.z, d, len, { color, w, dur, opacity: 1 });
}
// 지그재그 번개
function boltPoints(a, b, disp, depth) {
  let pts = [a.clone(), b.clone()];
  for (let i = 0; i < depth; i++) {
    const np = [pts[0]];
    for (let j = 0; j < pts.length - 1; j++) {
      const p = pts[j], q = pts[j + 1], m = p.clone().add(q).multiplyScalar(0.5);
      m.x += rnd(disp); m.y += rnd(disp * 0.5); m.z += rnd(disp);
      np.push(m, q);
    }
    pts = np; disp *= 0.55;
  }
  return pts;
}
// 번개 마디들을 상자 하나하나가 아니라 한 덩어리 메시로 합친다 (그리기 호출 2번)
const _bo = new THREE.Object3D(), _bv = new V3();
function boltGeo(pts, w) {
  const bp = fxBox.attributes.position.array, bi = fxBox.index.array, nv = bp.length / 3, segs = pts.length - 1;
  const pos = new Float32Array(segs * bp.length), idx = new Uint32Array(segs * bi.length);
  for (let i = 0; i < segs; i++) {
    const p = pts[i], q = pts[i + 1];
    _bo.position.copy(p).add(q).multiplyScalar(0.5);
    _bo.lookAt(q);
    _bo.scale.set(w, w, p.distanceTo(q) + w * 0.5);
    _bo.updateMatrix();
    for (let v = 0; v < nv; v++) { _bv.fromArray(bp, v * 3).applyMatrix4(_bo.matrix); _bv.toArray(pos, (i * nv + v) * 3); }
    for (let j = 0; j < bi.length; j++) idx[i * bi.length + j] = bi[j] + i * nv;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setIndex(new THREE.BufferAttribute(idx, 1));
  return g;
}
function bolt(a, b, o = {}) {
  const pts = boltPoints(a, b, o.disp ?? a.distanceTo(b) * 0.22, o.depth ?? 5);
  const g = new THREE.Group();
  const w = o.w ?? 0.16, core = fxMat(0xffffff, null, 1), glow = fxMat(o.color ?? 0x7fb6ff, null, 0.4);
  const cm = new THREE.Mesh(boltGeo(pts, w), core), gm = new THREE.Mesh(boltGeo(pts, w * 4), glow);
  g.add(gm, cm);
  scene.add(g);
  const dur = o.dur ?? 0.32;
  const kill = () => { scene.remove(g); core.dispose(); glow.dispose(); cm.geometry.dispose(); gm.geometry.dispose(); };
  addFx({ dispose: kill, update(f) {
    const k = f.t / dur;
    if (k >= 1) { kill(); return false; }
    g.visible = k > 0.45 || ((f.t * 45) | 0) % 3 !== 2;
    core.opacity = 1 - k; glow.opacity = 0.4 * (1 - k);
  } });
}
// 검기 모양 (가산 혼합이라 어두운 색 = 투명)
//  shape 'tail': 끝으로 갈수록 밝음 / 'mid': 가운데가 가장 밝은 초승달 / 'fan': 바깥쪽이 밝은 부채꼴
function makeArcGeo(r0, r1, a0, a1, seg, shape = 'tail') {
  const P = [], C = [], I = [];
  for (let i = 0; i <= seg; i++) {
    const f = i / seg, a = a0 + (a1 - a0) * f, c = Math.cos(a), s = Math.sin(a);
    const b = shape === 'tail' ? f * f : Math.sin(f * Math.PI) ** 0.6;
    const bi = shape === 'fan' ? 0.12 : 0.3;
    P.push(c * r0, 0, s * r0, c * r1, 0, s * r1);
    C.push(b * bi, b * bi * 1.1, b * bi * 1.2, b, b, b);
    if (i < seg) { const k = i * 2; I.push(k, k + 1, k + 3, k, k + 3, k + 2); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
  g.setIndex(I);
  return g;
}
const slashGeo = makeArcGeo(0.5, 3.0, Math.PI / 2 - 1.5, Math.PI / 2 + 1.5, 32);
const megaGeo = makeArcGeo(0.6, 4.6, 0, Math.PI * 1.94, 72);
const bladeGeo = makeArcGeo(1.6, 3.6, Math.PI / 2 - 1.25, Math.PI / 2 + 1.25, 32, 'mid');
const FAN_HALF = 1.05, FAN_R = 11;
const fanGeo = makeArcGeo(0.8, FAN_R, Math.PI / 2 - FAN_HALF, Math.PI / 2 + FAN_HALF, 40, 'fan');
// 애니메이션 임팩트 프레임: 한순간 흑백 반전
let impactT = 0, impactCol = '#fffbea';
const gameWrap = document.getElementById('game');
function impactFrame(sec, col = '#fffbea') {
  if (calmFx) return;
  impactT = sec; impactCol = col;
  // 흑백 반전 대신: 잠깐 색이 빠지고 밝아지는 정도 (눈이 덜 아프게)
  gameWrap.style.filter = 'saturate(0.2) brightness(1.18) contrast(1.15)';
}
function slashFx(x, y, z, yaw, o = {}) {
  const m = new THREE.Mesh(o.geo ?? slashGeo, new THREE.MeshBasicMaterial({ color: o.color ?? 0xfff4dc, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }));
  m.position.set(x, y, z);
  m.rotation.order = 'YXZ';
  m.rotation.y = yaw; m.rotation.z = o.tilt ?? 0;
  const sc = o.scale ?? 1;
  m.scale.set(o.flip ? -sc : sc, sc, sc);
  scene.add(m);
  const dur = o.dur ?? 0.22, dirS = o.flip ? 1 : -1, grow = o.grow ?? 0.2, spin = o.spin ?? 3;
  addFx({ mesh: m, update(f, dt) {
    const k = f.t / dur;
    if (k >= 1) return false;
    m.rotation.y += dirS * dt * spin;
    const s = sc * (1 + k * grow);
    m.scale.set(o.flip ? -s : s, s, s);
    m.material.opacity = (1 - k) ** 1.2;
  } });
}
// 세로로 솟는 빛기둥
function pillar(x, y, z, o = {}) {
  const r = (o.r ?? 1) * SKL, h = (o.h ?? 10) * SKL, dur = o.dur ?? 0.4, op = o.opacity ?? 0.9;
  const m = new THREE.Mesh(fxCyl, fxMat(o.color ?? 0xffd27a, streakTex, op));
  m.position.set(x, y + h / 2, z); m.scale.set(r, h, r);
  scene.add(m);
  addFx({ mesh: m, update(f, dt) {
    const k = f.t / dur;
    if (k >= 1) return false;
    const rr = r * (1 + k * 0.6);
    m.scale.set(rr, h * (1 + k * 0.3), rr); m.rotation.y += dt * 9;
    m.material.opacity = op * (1 - k) ** 1.5 * (o.flicker && Math.random() < 0.4 ? 0.15 : 1);
  } });
}
// 불티 폭발 (col 주면 빛나는 입자)
function sparkBurst(x, y, z, n, sp, col) {
  for (let j = 0; j < n; j++) {
    _v.set(Math.random() - 0.5, Math.random() - 0.3, Math.random() - 0.5).normalize();
    spawnP(col ? GLOW : SPARK, x, y, z, _v.x * sp, _v.y * sp, _v.z * sp, 0.25 + Math.random() * 0.25, 0.14, 0.04, col);
  }
}
const SLASH_COLS = [0xb8dcff, 0x6aa8ff, 0x4f8fff, 0x3a6dff];
// 검 궤적: 캐릭터(중심)를 축으로 반지름 R의 원호를 따라 휙 그어지는 띠
//  칼끝 쪽(머리)이 굵고 밝고, 꼬리로 갈수록 가늘어지며, 사라질 때는 꼬리부터 지워진다.
//  mid = 원호 한가운데가 향하는 수평 방향, span = 원호 각도(음수면 반대로 휘두름), tilt = 비스듬히 기울인 정도
//  o.solid: 색을 덧칠(가산) 대신 그대로 칠함 — 붉은색이 풀밭 위에서 노랗게 섞이지 않게
const TRAIL_SEG = 48;
const trailGeo = (() => {
  const P = [], I = [];
  for (let i = 0; i <= TRAIL_SEG; i++) {
    const t = i / TRAIL_SEG;
    P.push(t, -1, 0, t, 1, 0);
    if (i < TRAIL_SEG) { const k = i * 2; I.push(k, k + 1, k + 3, k, k + 3, k + 2); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setIndex(I);
  return g;
})();
const TRAIL_VS = 'uniform float uR, uSpan, uW, uHead; varying float vT, vRel, vSide;\n' +
  'void main() { float t = position.x; float rel = clamp(t / max(uHead, 0.001), 0.0, 1.0);\n' +
  '  float w = uW * (0.1 + 0.9 * pow(rel, 0.8)) * clamp((1.0 - rel) * 12.0 + 0.3, 0.0, 1.0);\n' +
  '  float a = (t - 0.5) * uSpan; float r = uR + position.y * w;\n' +
  '  vT = t; vRel = rel; vSide = position.y;\n' +
  '  gl_Position = projectionMatrix * modelViewMatrix * vec4(cos(a) * r, 0.0, sin(a) * r, 1.0); }';
const TRAIL_FS = 'uniform vec3 uColor, uCoreCol; uniform float uHead, uOp, uHard, uCut; varying float vT, vRel, vSide;\n' +
  'void main() { if (vT > uHead) discard; float a = abs(vSide);\n' +
  '  float core = smoothstep(0.45, 0.1, a) * smoothstep(0.15, 0.8, vRel);\n' +
  '  float body = mix((1.0 - a * a) * 0.85, smoothstep(1.0, 0.55, a), uHard);\n' +
  '  float along = mix(pow(vRel, 1.3), 0.35 + 0.65 * vRel, uHard) * smoothstep(uCut, uCut + 0.25, vRel);\n' +
  '  gl_FragColor = vec4(mix(uColor, uCoreCol, core), uOp * along * max(body, core));\n' +
  '  #include <colorspace_fragment>\n}';
const _tb = new THREE.Matrix4(), _tx = new V3(), _ty = new V3(), _tz = new V3();
function swordTrail(cx, cy, cz, R, mid, span, o = {}) {
  R *= SKL;
  const dur = o.dur ?? 0.24, draw = o.draw ?? 0.08, w = (o.w ?? 0.2) * (o.solid ? 1.2 : 1) * SKL;
  let tilt = o.tilt ?? 0;
  // minY: 궤적 끝이 이 높이 밑으로 내려가지 않게 기울기를 줄인다
  if (o.minY !== undefined) { const mx = Math.asin(Math.min(1, Math.max(0, cy - o.minY) / R)); if (Math.abs(tilt) > mx) tilt = Math.sign(tilt) * mx; }
  const mat = new THREE.ShaderMaterial({
    vertexShader: TRAIL_VS, fragmentShader: TRAIL_FS, transparent: true, depthWrite: false, side: THREE.DoubleSide,
    blending: o.solid ? THREE.NormalBlending : THREE.AdditiveBlending,
    uniforms: { uR: { value: R }, uSpan: { value: span }, uW: { value: w }, uHead: { value: 0 }, uOp: { value: 1 }, uHard: { value: o.solid ? 1 : 0 }, uCut: { value: 0 },
      uColor: { value: new THREE.Color(o.color ?? 0x8fc8ff) }, uCoreCol: { value: new THREE.Color(o.core ?? 0xffffff) } },
  });
  const m = new THREE.Mesh(trailGeo, mat);
  // 로컬 x = 원호 한가운데 방향, 로컬 z = 옆 방향을 tilt만큼 위아래로 기울인 것
  _tx.set(Math.sin(mid), 0, Math.cos(mid));
  _tz.set(Math.cos(mid), 0, -Math.sin(mid)).multiplyScalar(Math.cos(tilt)).addScaledVector(Y_AXIS, Math.sin(tilt));
  _ty.crossVectors(_tz, _tx);
  _tb.makeBasis(_tx, _ty, _tz);
  m.quaternion.setFromRotationMatrix(_tb);
  m.position.set(cx, cy, cz);
  m.frustumCulled = false;
  scene.add(m);
  addFx({ mesh: m, update(f) {
    if (f.t >= dur) return false;
    mat.uniforms.uHead.value = Math.min(1, f.t / draw);
    const k = Math.max(0, (f.t - draw) / (dur - draw));
    mat.uniforms.uCut.value = k * 1.05;
    mat.uniforms.uOp.value = o.solid ? 1 : 1 - k * k * 0.6;
  } });
}
const hexCss = h => '#' + h.toString(16).padStart(6, '0');
const hexRgb = h => [(h >> 16 & 255) / 255, (h >> 8 & 255) / 255, (h & 255) / 255];
// 필살기급 착탄 연출: 임팩트 프레임 + 빛기둥 + 2중 충격파 + 바람 벽 + 지면 파동
function ultImpact(x, y, z, R, color, lvl = 1) {
  // 크기 배율(SKL)은 안에서 부르는 shockwave·pillar·groundWave가 각자 곱한다
  impactFrame(0.03 + 0.02 * lvl);
  hitstop = Math.max(hitstop, 0.04 + 0.03 * lvl); zoomPunch = Math.max(zoomPunch, 0.05 * lvl);
  shake = Math.max(shake, 0.6 + 0.5 * lvl);
  pillar(x, y - 0.5, z, { r: R * 0.32, h: R * 3.2, dur: 0.42, color });
  pillar(x, y - 0.5, z, { r: R * 0.14, h: R * 3.8, dur: 0.3, color: 0xffffff });
  shockwave(x, y + 0.3, z, { r1: R * 3.4, dur: 0.45, color });
  later(0.06, () => shockwave(x, y + 0.6, z, { r1: R * 1.9, dur: 0.3, color: 0xffffff }));
  windWall(x, y - 0.3, z, { r0: R * 0.4, r1: R * 2.7, h: R * 0.9, dur: 0.5, color, spin: 6 });
  sparkBurst(x, y + 0.3, z, 18 + 10 * lvl, 18, hexRgb(color));
  groundWave(x, y, z, R * 2.2, 0.4, 0.45 * lvl);
  screenFlash(0.1 + 0.12 * lvl, hexCss(color));
}
// 마법진: 돌아가는 고리 두 겹 + 별 문양
function runeCircle(x, y, z, n, R, color, dur = 0.5) {
  const g = new THREE.Group();
  g.position.set(x, y, z); g.quaternion.setFromUnitVectors(Z_AXIS, n);
  const a = new THREE.Mesh(fxPlane, fxMat(color, ringTex, 1)), b = new THREE.Mesh(fxPlane, fxMat(0xffffff, ringTex, 0.8)), c = new THREE.Mesh(fxPlane, fxMat(color, starTex, 0.9));
  a.scale.setScalar(R * 2); b.scale.setScalar(R * 1.3); c.scale.setScalar(R * 1.6);
  g.add(a, b, c); scene.add(g);
  addFx({ dispose() { scene.remove(g); for (const m of [a, b, c]) m.material.dispose(); }, update(f, dt) {
    const k = f.t / dur;
    if (k >= 1) { this.dispose(); return false; }
    const o = k < 0.15 ? k / 0.15 : (1 - k) / 0.85, s = 0.6 + 0.4 * Math.min(1, k * 4);
    a.material.opacity = o; b.material.opacity = o * 0.8; c.material.opacity = o * 0.9;
    g.scale.setScalar(s); a.rotation.z += dt * 2; b.rotation.z -= dt * 3.5; c.rotation.z += dt * 1.2;
  } });
}
// 땅이 물결처럼 들썩임
function kickSurface(x, cy, z, p, dx, dz) {
  const yt = Math.floor(cy);
  for (let y = Math.min(H - 1, yt + 3); y >= Math.max(1, yt - 4, floorY(x, z)); y--) {
    const id = get(x, y, z);
    if (!id) continue;
    const col = voxelColor(x, y, z, id);
    if (id !== BEDROCK && p > MAT[id].hard && Math.random() < 0.4) {
      setV(x, y, z, 0); destroyed++;
      if (id === TNT) triggerTNT(x + 0.5, y + 0.5, z + 0.5);
      spawnDebris(x + 0.5, y + 0.6, z + 0.5, dx * (2 + Math.random() * 3), 7 + Math.random() * 7, dz * (2 + Math.random() * 3), col, 0.8 + Math.random() * 0.15);
    } else if (Math.random() < 0.5) spawnP(DUST, x + 0.5, y + 1.1, z + 0.5, dx * 3, 2 + Math.random() * 2, dz * 3, 0.5 + Math.random() * 0.4, 0.4, 0.9, col.slice());
    return;
  }
}
function groundWave(cx, cy, cz, rMax, dur, power) {
  rMax *= SKL;
  addFx({ r: 2.5, update(f) {
    const k = Math.min(1, f.t / dur), r = 2.5 + (rMax - 2.5) * (1 - (1 - k) ** 2);
    for (let rr = Math.ceil(f.r); rr <= r; rr++) {
      const n = Math.ceil(rr * 6.3);
      for (let j = 0; j < n; j++) {
        const a = (j + Math.random() * 0.6) / n * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
        kickSurface(Math.floor(cx + c * rr), cy, Math.floor(cz + s * rr), power * (1 - rr / rMax * 0.7), c, s);
      }
      f.r = rr + 1;
    }
    if (k >= 1) {
      collapse(Math.floor(cx - rMax - 1), Math.floor(cy) - 6, Math.floor(cz - rMax - 1), Math.ceil(cx + rMax + 1), Math.floor(cy) + 6, Math.ceil(cz + rMax + 1), { x: cx, z: cz });
      return false;
    }
  } });
}

// 베기 자국: a에서 b로 순식간에 그어지는 빛줄기 (바닥에 눕힌 것 + 세운 막). 굵기가 고르고 양끝만 뾰족하며, 사라질 땐 전체가 고르게 가늘어진다
// W: 가운데 두께, o.up: 세운 칼날 막 높이(0이면 없음), o.draw: 그어지는 시간, o.dur: 전체 시간
const lensGeo = (() => {
  const N = 30, pos = [], idx = [];
  for (let i = 0; i <= N; i++) {
    const t = i / N, w = 0.5 * Math.min(1, t / 0.07, (1 - t) / 0.07);
    pos.push(-w, 0, t, w, 0, t);
    if (i < N) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
  return g;
})();
function slashMark(ax, ay, az, bx, by, bz, W, o = {}) {
  W *= SKL;
  const L = Math.hypot(bx - ax, by - ay, bz - az);
  if (L < 0.3) return;
  // 굵기가 고른 빛줄기라 같은 W면 렌즈 모양보다 두꺼워 보인다: 0.6배
  W *= 0.6;
  const dur = o.dur ?? 0.6, draw = o.draw ?? 0.06, up = (o.up ?? 0) * 0.6, col = o.color ?? 0x9a7bff;
  const g = new THREE.Group();
  g.position.set(ax, ay, az); g.lookAt(bx, by, bz);
  const mats = [], sheets = [];
  const add = (w, color, op, rotZ, y) => {
    const m = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: op, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
    const s = new THREE.Mesh(lensGeo, m); s.rotation.z = rotZ; s.position.y = y; s.userData.w = w;
    g.add(s); mats.push([m, op]); sheets.push(s);
  };
  add(W, col, 0.9, 0, 0); add(W * 0.32, o.core ?? 0xffffff, 1, 0, 0);
  if (up) { add(up, col, 0.75, Math.PI / 2, 0); add(up * 0.3, o.core ?? 0xffffff, 0.95, Math.PI / 2, 0); }
  scene.add(g);
  const kill = () => { scene.remove(g); for (const [m] of mats) m.dispose(); };
  addFx({ dispose: kill, update(f) {
    const k = f.t / dur;
    if (k >= 1) { kill(); return false; }
    const d = Math.min(1, f.t / draw), q = f.t < draw ? 0 : (f.t - draw) / (dur - draw);
    const thin = 1 - q, fade = q < 0.6 ? 1 : 1 - (q - 0.6) / 0.4;
    for (const s of sheets) s.scale.set(s.userData.w * thin, 1, L * d);
    for (const [m, op] of mats) m.opacity = op * Math.max(0, fade);
  } });
}
