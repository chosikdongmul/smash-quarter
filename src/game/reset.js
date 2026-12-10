'use strict';
// 월드 리셋 (새 월드)

// ================= 월드 리셋 =================
function newWorld(seed) {
  for (const f of falling) { scene.remove(f.mesh); f.mesh.geometry.dispose(); }
  falling.length = 0;
  for (const p of projs) { scene.remove(p.mesh); if (p.warn) scene.remove(p.warn); }
  projs.length = 0;
  for (const f of FX) { if (f.mesh) { scene.remove(f.mesh); f.mesh.material.dispose(); } if (f.dispose) f.dispose(); }
  FX.length = 0; attractor = null;
  if (act) endAct();
  endDragon();
  pendingTNT.length = 0; tntRecent.length = 0;
  dN = 0; pN = 0; destroyed = 0;
  resetMode();
  for (const c of chunks.values()) if (c.mesh) { scene.remove(c.mesh); c.mesh.geometry.dispose(); }
  chunks.clear(); regions.clear(); dirty.clear(); floorCache.clear(); digDeep = 0;
  lastK = NaN; lastPC = NaN;
  worldSeed = seed; NS = seed % 977;
  preload(SPAWN.x >> 4, SPAWN.z >> 4, 2);
  spawnPlayer();
}
