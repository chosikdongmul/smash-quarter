'use strict';
// 파편 (인스턴싱)

// ================= 파편 (인스턴싱) =================
const MAXD = 4500;
const debrisMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshLambertMaterial(), MAXD);
debrisMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
debrisMesh.castShadow = debrisMesh.receiveShadow = true;
debrisMesh.frustumCulled = false;
debrisMesh.setColorAt(0, new THREE.Color(1, 1, 1));
debrisMesh.count = 0;
scene.add(debrisMesh);
const dP = new Float32Array(MAXD * 3), dV = new Float32Array(MAXD * 3), dR = new Float32Array(MAXD * 3), dA = new Float32Array(MAXD * 3);
const dS = new Float32Array(MAXD), dL = new Float32Array(MAXD), dSl = new Uint8Array(MAXD);
let dN = 0, dColorDirty = false;
function spawnDebris(x, y, z, vx, vy, vz, col, s, rot, life) {
  const i = dN < MAXD ? dN++ : (Math.random() * MAXD) | 0, o = i * 3;
  dP[o] = x; dP[o + 1] = y; dP[o + 2] = z;
  dV[o] = vx; dV[o + 1] = vy; dV[o + 2] = vz;
  if (rot) { dR[o] = rot.x; dR[o + 1] = rot.y; dR[o + 2] = rot.z; }
  else { dR[o] = Math.random() * 6; dR[o + 1] = Math.random() * 6; dR[o + 2] = Math.random() * 6; }
  dA[o] = (Math.random() - 0.5) * 12; dA[o + 1] = (Math.random() - 0.5) * 12; dA[o + 2] = (Math.random() - 0.5) * 12;
  dS[i] = s; dL[i] = life ?? 8 + Math.random() * 6; dSl[i] = 0;
  const ca = debrisMesh.instanceColor.array;
  ca[o] = col[0]; ca[o + 1] = col[1]; ca[o + 2] = col[2];
  dColorDirty = true;
}
function removeDebris(i) {
  const j = --dN;
  if (i === j) return;
  const o = i * 3, p = j * 3, ca = debrisMesh.instanceColor.array, ma = debrisMesh.instanceMatrix.array;
  for (let k = 0; k < 3; k++) {
    dP[o + k] = dP[p + k]; dV[o + k] = dV[p + k]; dR[o + k] = dR[p + k]; dA[o + k] = dA[p + k]; ca[o + k] = ca[p + k];
  }
  dS[i] = dS[j]; dL[i] = dL[j]; dSl[i] = dSl[j];
  for (let k = 0; k < 16; k++) ma[i * 16 + k] = ma[j * 16 + k];
  dColorDirty = true;
}
const _e = new THREE.Euler(), _q = new THREE.Quaternion(), _p = new V3(), _s = new V3(), _m = new THREE.Matrix4();
const _v = new V3(), _w = new V3(), _ax = new V3();
function updateDebris(dt) {
  const ma = debrisMesh.instanceMatrix.array;
  const A = attractor;
  for (let i = dN - 1; i >= 0; i--) {
    const o = i * 3;
    dL[i] -= dt;
    if (dL[i] <= 0 || dP[o + 1] < -25) { removeDebris(i); continue; }
    const hs = dS[i] * 0.5;
    let pulled = false;
    if (A) {
      const ax = A.x - dP[o], ay = A.y - dP[o + 1], az = A.z - dP[o + 2], d2 = ax * ax + ay * ay + az * az;
      if (d2 < A.r * A.r) {
        pulled = true; dSl[i] = 0;
        const d = Math.sqrt(d2) + 0.01, acc = A.s * (1.25 - d / A.r) * dt / d;
        if (d < 1.2 && dL[i] > 0.12) dL[i] = 0.12;
        const dr = 1 - 1.8 * dt;
        dV[o] = (dV[o] + ax * acc - az * acc * 0.6) * dr;
        dV[o + 1] = (dV[o + 1] + ay * acc) * dr;
        dV[o + 2] = (dV[o + 2] + az * acc + ax * acc * 0.6) * dr;
        dP[o] += dV[o] * dt; dP[o + 1] += dV[o + 1] * dt; dP[o + 2] += dV[o + 2] * dt;
        for (let k = 0; k < 3; k++) dR[o + k] += dA[o + k] * dt * 2;
      }
    }
    if (pulled) { /* 블랙홀 안: 충돌 없이 끌려감 */ }
    else if (!dSl[i]) {
      let x = dP[o], y = dP[o + 1], z = dP[o + 2];
      let vx = dV[o], vy = dV[o + 1] - GRAV * dt, vz = dV[o + 2];
      let ground = false;
      const nx = x + vx * dt;
      if (solidF(nx + (vx > 0 ? hs : -hs), y, z)) vx *= -0.3; else x = nx;
      const nz = z + vz * dt;
      if (solidF(x, y, nz + (vz > 0 ? hs : -hs))) vz *= -0.3; else z = nz;
      const ny = y + vy * dt;
      if (vy < 0) {
        if (solidF(x, ny - hs, z)) {
          y = Math.floor(ny - hs) + 1 + hs; ground = true;
          vy = vy < -5 ? -vy * 0.28 : 0;
          vx *= 0.7; vz *= 0.7;
        } else y = ny;
      } else if (solidF(x, ny + hs, z)) vy *= -0.2;
      else y = ny;
      dP[o] = x; dP[o + 1] = y; dP[o + 2] = z;
      dV[o] = vx; dV[o + 1] = vy; dV[o + 2] = vz;
      const ra = ground ? 0.8 : 1;
      for (let k = 0; k < 3; k++) { dA[o + k] *= ra; dR[o + k] += dA[o + k] * dt; }
      if (ground && vy === 0 && vx * vx + vz * vz < 0.3) dSl[i] = 1;
    } else if (!solidF(dP[o], dP[o + 1] - hs - 0.08, dP[o + 2])) dSl[i] = 0;
    const sc = dS[i] * Math.min(1, dL[i] * 1.5);
    _e.set(dR[o], dR[o + 1], dR[o + 2]); _q.setFromEuler(_e);
    _p.set(dP[o], dP[o + 1], dP[o + 2]); _s.set(sc, sc, sc);
    _m.compose(_p, _q, _s); _m.toArray(ma, i * 16);
  }
  debrisMesh.count = dN;
  debrisMesh.instanceMatrix.needsUpdate = true;
  if (dColorDirty) { debrisMesh.instanceColor.needsUpdate = true; dColorDirty = false; }
}
