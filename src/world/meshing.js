'use strict';
// 청크 메싱 (면 컬링 + AO)

// ================= 메싱 (면 컬링 + AO) =================
const DIRS = [];
for (let a = 0; a < 3; a++) for (const s of [1, -1]) {
  const u = (a + 1) % 3, v = (a + 2) % 3;
  const n = [0, 0, 0]; n[a] = s;
  const order = s > 0 ? [[0, 0], [1, 0], [1, 1], [0, 1]] : [[0, 0], [0, 1], [1, 1], [1, 0]];
  const corners = order.map(([cu, cv]) => {
    const c = [0, 0, 0]; c[a] = s > 0 ? 1 : 0; c[u] = cu; c[v] = cv;
    const s1 = [0, 0, 0]; s1[u] = cu ? 1 : -1;
    const s2 = [0, 0, 0]; s2[v] = cv ? 1 : -1;
    return { c, s1, s2, cr: [s1[0] + s2[0], s1[1] + s2[1], s1[2] + s2[2]] };
  });
  DIRS.push({ n, corners });
}
const AOF = [0.5, 0.68, 0.85, 1];
function meshVoxels(x0, y0, z0, x1, y1, z1, getv, ox, oy, oz) {
  const VP = [], VN = [], VC = [], VI = [];
  const ao = [0, 0, 0, 0];
  let vc = 0;
  for (let y = y0; y < y1; y++) for (let z = z0; z < z1; z++) for (let x = x0; x < x1; x++) {
    const id = getv(x, y, z);
    if (!id) continue;
    const col = voxelColor(x, y, z, id);
    const r = col[0], g = col[1], b = col[2];
    for (let f = 0; f < 6; f++) {
      const dd = DIRS[f], n = dd.n;
      const nx = x + n[0], ny = y + n[1], nz = z + n[2];
      if (getv(nx, ny, nz)) continue;
      for (let k = 0; k < 4; k++) {
        const cn = dd.corners[k];
        const a1 = getv(nx + cn.s1[0], ny + cn.s1[1], nz + cn.s1[2]) ? 1 : 0;
        const a2 = getv(nx + cn.s2[0], ny + cn.s2[1], nz + cn.s2[2]) ? 1 : 0;
        const a3 = getv(nx + cn.cr[0], ny + cn.cr[1], nz + cn.cr[2]) ? 1 : 0;
        const lv = (a1 && a2) ? 0 : 3 - (a1 + a2 + a3);
        ao[k] = lv;
        const L = AOF[lv];
        VP.push(x + cn.c[0] - ox, y + cn.c[1] - oy, z + cn.c[2] - oz);
        VN.push(n[0], n[1], n[2]);
        VC.push(r * L, g * L, b * L);
      }
      if (ao[0] + ao[2] < ao[1] + ao[3]) VI.push(vc + 1, vc + 2, vc + 3, vc + 1, vc + 3, vc);
      else VI.push(vc, vc + 1, vc + 2, vc, vc + 2, vc + 3);
      vc += 4;
    }
  }
  if (!vc) return null;
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(VP, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(VN, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(VC, 3));
  geo.setIndex(VI);
  geo.computeBoundingSphere();
  return geo;
}

const voxelMat = new THREE.MeshLambertMaterial({ vertexColors: true });
const PAD = new Uint8Array(18 * 18 * H);
function neighborsReady(c) {
  for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
    const n = chunks.get(ck(c.cx + dx, c.cz + dz));
    if (!n || !n.data) return false;
  }
  return true;
}
function buildChunkMesh(c) {
  const x0 = c.cx * 16, z0 = c.cz * 16, yc = Math.min(H, c.maxY + 2);
  const nb = [];
  for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) nb.push(chunks.get(ck(c.cx + dx, c.cz + dz)).data);
  for (let pz = 0; pz < 18; pz++) {
    const wz = pz - 1, sz = wz < 0 ? 0 : wz > 15 ? 2 : 1, lz = (wz + 16) & 15;
    for (let px = 0; px < 18; px++) {
      const wx = px - 1, sx = wx < 0 ? 0 : wx > 15 ? 2 : 1, lx = (wx + 16) & 15;
      const src = nb[sz * 3 + sx], so = lx + (lz << 4), po = px + pz * 18;
      for (let y = 0; y < yc; y++) PAD[po + y * 324] = src[so + (y << 8)];
    }
  }
  const getv = (x, y, z) => y < 0 ? 1 : y >= yc ? 0 : PAD[(x - x0 + 1) + (z - z0 + 1) * 18 + y * 324];
  const geo = meshVoxels(x0, 0, z0, x0 + 16, c.maxY, z0 + 16, getv, 0, 0, 0);
  if (c.mesh) {
    c.mesh.geometry.dispose();
    if (geo) c.mesh.geometry = geo;
    else { scene.remove(c.mesh); c.mesh = null; }
  } else if (geo) {
    c.mesh = new THREE.Mesh(geo, voxelMat);
    c.mesh.castShadow = c.mesh.receiveShadow = true;
    scene.add(c.mesh);
  }
  c.meshed = true;
}
