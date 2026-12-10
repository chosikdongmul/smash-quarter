'use strict';
// 이펙트 파티클 (불꽃·연기·먼지·빛)

// ================= 이펙트 파티클 (불꽃·연기·먼지·빛) =================
const MAXP = 2200;
const pMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial(), MAXP);
pMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
pMesh.frustumCulled = false;
pMesh.setColorAt(0, new THREE.Color(1, 1, 1));
pMesh.count = 0;
scene.add(pMesh);
const pP = new Float32Array(MAXP * 3), pV = new Float32Array(MAXP * 3), pC = new Float32Array(MAXP * 3), pR = new Float32Array(MAXP * 3);
const pL = new Float32Array(MAXP), pML = new Float32Array(MAXP), pS0 = new Float32Array(MAXP), pS1 = new Float32Array(MAXP), pK = new Uint8Array(MAXP);
let pN = 0;
const FIRE = 0, SMOKE = 1, DUST = 2, SPARK = 3, GLOW = 4;
function spawnP(k, x, y, z, vx, vy, vz, life, s0, s1, col) {
  const i = pN < MAXP ? pN++ : (Math.random() * MAXP) | 0, o = i * 3;
  pP[o] = x; pP[o + 1] = y; pP[o + 2] = z; pV[o] = vx; pV[o + 1] = vy; pV[o + 2] = vz;
  pR[o] = Math.random() * 6; pR[o + 1] = Math.random() * 6; pR[o + 2] = Math.random() * 6;
  pL[i] = pML[i] = life; pS0[i] = s0; pS1[i] = s1; pK[i] = k;
  if (col) { pC[o] = col[0]; pC[o + 1] = col[1]; pC[o + 2] = col[2]; }
}
function updateParticles(dt) {
  const ma = pMesh.instanceMatrix.array, ca = pMesh.instanceColor.array;
  for (let i = pN - 1; i >= 0; i--) {
    pL[i] -= dt;
    if (pL[i] <= 0) {
      const j = --pN;
      if (i !== j) {
        const o = i * 3, p = j * 3;
        for (let k = 0; k < 3; k++) { pP[o + k] = pP[p + k]; pV[o + k] = pV[p + k]; pC[o + k] = pC[p + k]; pR[o + k] = pR[p + k]; }
        pL[i] = pL[j]; pML[i] = pML[j]; pS0[i] = pS0[j]; pS1[i] = pS1[j]; pK[i] = pK[j];
      } else continue;
    }
    const o = i * 3, k = pK[i], t = 1 - pL[i] / pML[i];
    let r, g, b;
    if (k === FIRE) {
      const dr = 1 - 2.6 * dt;
      pV[o] *= dr; pV[o + 1] = pV[o + 1] * dr + 5 * dt; pV[o + 2] *= dr;
      if (t < 0.2) { r = 1; g = 0.95 - t * 2; b = 0.6 - t * 2.5; }
      else if (t < 0.55) { const u = (t - 0.2) / 0.35; r = 1 - u * 0.2; g = 0.55 - u * 0.35; b = 0.1 - u * 0.07; }
      else { const u = (t - 0.55) / 0.45; r = 0.8 - u * 0.6; g = 0.2 - u * 0.02; b = 0.03 + u * 0.14; }
    } else if (k === SMOKE) {
      const dr = 1 - 1.6 * dt;
      pV[o] *= dr; pV[o + 1] = pV[o + 1] * dr + 1.4 * dt; pV[o + 2] *= dr;
      r = g = b = 0.22 + t * 0.3;
    } else if (k === DUST) {
      const dr = 1 - 2.2 * dt;
      pV[o] *= dr; pV[o + 1] = pV[o + 1] * dr - 3 * dt; pV[o + 2] *= dr;
      r = pC[o]; g = pC[o + 1]; b = pC[o + 2];
    } else if (k === GLOW) {
      const dr = 1 - 2.5 * dt;
      pV[o] *= dr; pV[o + 1] *= dr; pV[o + 2] *= dr;
      const f = 1 - t * 0.5;
      r = pC[o] * f; g = pC[o + 1] * f; b = pC[o + 2] * f;
    } else {
      pV[o + 1] -= GRAV * 0.6 * dt;
      r = 1; g = 0.85 - t * 0.4; b = 0.4 - t * 0.3;
    }
    pP[o] += pV[o] * dt; pP[o + 1] += pV[o + 1] * dt; pP[o + 2] += pV[o + 2] * dt;
    ca[o] = r; ca[o + 1] = g; ca[o + 2] = b;
    const sc = (pS0[i] + (pS1[i] - pS0[i]) * t) * Math.min(1, (1 - t) * 5);
    _e.set(pR[o] + t * 2, pR[o + 1], pR[o + 2]); _q.setFromEuler(_e);
    _p.set(pP[o], pP[o + 1], pP[o + 2]); _s.set(sc, sc, sc);
    _m.compose(_p, _q, _s); _m.toArray(ma, i * 16);
  }
  pMesh.count = pN;
  pMesh.instanceMatrix.needsUpdate = true;
  pMesh.instanceColor.needsUpdate = true;
}
function dustRing(x, y, z, n, sp0, sp1, col, r0 = 1) {
  for (let k = 0; k < n; k++) {
    const a = Math.random() * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), sp = sp0 + Math.random() * (sp1 - sp0);
    spawnP(DUST, x + c * r0, y + 0.3 + Math.random() * 0.5, z + s * r0, c * sp, 0.5 + Math.random() * 3, s * sp, 0.6 + Math.random() * 0.5, 0.45, 1.3, col);
  }
}
function groundCol(x, y, z) {
  const fx = Math.floor(x), fz = Math.floor(z), fy = Math.floor(y);
  for (let yy = fy; yy >= fy - 3; yy--) { const id = get(fx, yy, fz); if (id) return voxelColor(fx, yy, fz, id).slice(); }
  return [0.62, 0.56, 0.46];
}
