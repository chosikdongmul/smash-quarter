'use strict';
// 플레이어 주변 청크 불러오기·지우기

// ================= 청크 스트리밍 =================
let needList = [], lastPC = NaN;
function ensureChunk(cx, cz) {
  const k = ck(cx, cz);
  let c = chunks.get(k);
  if (!c) {
    c = { cx, cz, data: null, mesh: null, meshed: false, modified: false, maxY: 0 };
    chunks.set(k, c);
    lastK = NaN;
    generateChunk(c);
  }
  return c;
}
function unloadChunk(k, c) {
  if (c.mesh) { scene.remove(c.mesh); c.mesh.geometry.dispose(); c.mesh = null; }
  c.meshed = false;
  if (!c.modified) { chunks.delete(k); lastK = NaN; }
}
function updateStreaming(budgetMs) {
  const pcx = Math.floor(pl.pos.x) >> 4, pcz = Math.floor(pl.pos.z) >> 4, key = ck(pcx, pcz);
  if (key !== lastPC) {
    lastPC = key;
    needList = [];
    const R1 = LOAD_R + 1;
    for (let dz = -R1; dz <= R1; dz++) for (let dx = -R1; dx <= R1; dx++) {
      const d = dx * dx + dz * dz;
      if (d <= (R1 + 0.5) ** 2) needList.push({ cx: pcx + dx, cz: pcz + dz, d, mesh: d <= (LOAD_R + 0.5) ** 2 });
    }
    needList.sort((a, b) => a.d - b.d);
    for (const [k, c] of chunks) if (Math.abs(c.cx - pcx) > LOAD_R + 3 || Math.abs(c.cz - pcz) > LOAD_R + 3) unloadChunk(k, c);
  }
  const t0 = performance.now();
  for (const it of needList) {
    if (performance.now() - t0 > budgetMs) break;
    const c = chunks.get(ck(it.cx, it.cz));
    if (!c) { ensureChunk(it.cx, it.cz); continue; }
    if (it.mesh && !c.meshed && neighborsReady(c)) buildChunkMesh(c);
  }
}
function preload(cx, cz, r) {
  for (let dz = -r - 1; dz <= r + 1; dz++) for (let dx = -r - 1; dx <= r + 1; dx++) ensureChunk(cx + dx, cz + dz);
  for (let dz = -r; dz <= r; dz++) for (let dx = -r; dx <= r; dx++) buildChunkMesh(chunks.get(ck(cx + dx, cz + dz)));
}
