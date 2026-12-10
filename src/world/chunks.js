'use strict';
// 청크 저장소 (블록 읽기·쓰기)

// ================= 청크 저장소 =================
// 세상은 16×16 기둥(청크)으로 나뉜다. 데이터 인덱스: lx + lz*16 + y*256
const chunks = new Map();
const ck = (cx, cz) => (cx + 32768) * 65536 + (cz + 32768);
let lastK = NaN, lastC = null;
function chunkAt(cx, cz) {
  const k = ck(cx, cz);
  if (k === lastK) return lastC;
  lastK = k; lastC = chunks.get(k) || null;
  return lastC;
}
function get(x, y, z) {
  if (y < 0 || y >= H) return 0;
  const c = chunkAt(x >> 4, z >> 4);
  if (!c || !c.data) return 0;
  return c.data[(x & 15) + ((z & 15) << 4) + (y << 8)];
}
// 아직 안 만들어진 청크는 -1
function getS(x, y, z) {
  if (y < 0 || y >= H) return 0;
  const c = chunkAt(x >> 4, z >> 4);
  if (!c || !c.data) return -1;
  return c.data[(x & 15) + ((z & 15) << 4) + (y << 8)];
}
const solidF = (x, y, z) => get(Math.floor(x), Math.floor(y), Math.floor(z)) !== 0;
const dirty = new Set();
function markDirty(x, z) {
  const cx = x >> 4, cz = z >> 4, lx = x & 15, lz = z & 15;
  for (let dx = lx === 0 ? -1 : 0; dx <= (lx === 15 ? 1 : 0); dx++)
    for (let dz = lz === 0 ? -1 : 0; dz <= (lz === 15 ? 1 : 0); dz++) dirty.add(ck(cx + dx, cz + dz));
}
function setV(x, y, z, v) {
  if (y < 0 || y >= H) return false;
  const c = chunkAt(x >> 4, z >> 4);
  if (!c || !c.data) return false;
  c.data[(x & 15) + ((z & 15) << 4) + (y << 8)] = v;
  c.modified = true;
  if (v && y >= c.maxY) c.maxY = y + 1;
  markDirty(x, z);
  return true;
}
