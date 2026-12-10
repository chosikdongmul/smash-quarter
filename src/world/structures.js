'use strict';
// 구조물, 왕성, 지역 배치

// ================= 구조물 =================
function roundTower(cx, cz, g, h, R, top) {
  const inner = R - 1.3;
  gcyl(cx, cz, g - 1, g - 1, R, COBBLE);
  gcyl(cx, cz, g, g + h - 1, R, STONE, inner);
  gcyl(cx, cz, g, g + h - 1, inner, AIR);
  for (let y = g + 5; y < g + h; y += 5) gcyl(cx, cz, y, y, inner, PLANK);
  const a = Math.ceil(inner), b = Math.floor(R);
  for (let y = g + 3; y < g + h - 1; y += 4) for (let s = a; s <= b; s++) {
    put(cx + s, y, cz, AIR); put(cx - s, y, cz, AIR); put(cx, y, cz + s, AIR); put(cx, y, cz - s, AIR);
  }
  if (top === 'cone') {
    const ty = gcone(cx, cz, g + h, R + 0.8, 0.55, ROOF);
    put(cx, ty + 1, cz, GOLD);
    gbox(cx, ty + 2, cz, cx, ty + 4, cz, METAL);
    gbox(cx + 1, ty + 3, cz, cx + 2, ty + 4, cz, CLOTH);
  } else {
    gcyl(cx, cz, g + h, g + h, R, COBBLE);
    gcyl(cx, cz, g + h + 1, g + h + 1, R, STONE, inner, (x, z) => (Math.round((Math.atan2(z - cz, x - cx) + Math.PI) * R * 0.9) & 1) === 0);
  }
}
function buildHouse(x0, z0, w, d, g, rnd) {
  const wh = 4 + (rnd() * 2 | 0);
  const wm = [BRICK, WALL, PLANK, COBBLE][rnd() * 4 | 0];
  const tnt = rnd() < 0.5, crate = rnd() < 0.6;
  fbox(x0, g - 1, z0, w, 1, d, PLANK);
  const doorX = x0 + (w >> 1);
  for (let y = g; y < g + wh; y++) for (let z = z0; z < z0 + d; z++) for (let x = x0; x < x0 + w; x++) {
    const ex = x === x0 || x === x0 + w - 1, ez = z === z0 || z === z0 + d - 1;
    if (!ex && !ez) continue;
    let m = wm;
    if (ex && ez) m = LOG;
    else {
      const along = ex ? z - z0 : x - x0;
      if (y >= g + 1 && y <= g + 2 && along % 3 === 2) m = GLASS;
      if (z === z0 && x === doorX && y < g + 2) m = AIR;
    }
    put(x, y, z, m);
  }
  const top = g + wh;
  for (let k = 0; ; k++) {
    const za = z0 - 1 + k, zb = z0 + d - k;
    if (za > zb) break;
    const y = top + k;
    gbox(x0 - 1, y, za, x0 + w, y, za, ROOF); gbox(x0 - 1, y, zb, x0 + w, y, zb, ROOF);
    if (k > 0) { gbox(x0 - 1, y - 1, za, x0 + w, y - 1, za, ROOF); gbox(x0 - 1, y - 1, zb, x0 + w, y - 1, zb, ROOF); }
    if (zb - za > 1) { gbox(x0, y, za + 1, x0, y, zb - 1, wm); gbox(x0 + w - 1, y, za + 1, x0 + w - 1, y, zb - 1, wm); }
  }
  if (tnt) fbox(x0 + 1, g, z0 + d - 2, 1, 1, 1, TNT);
  if (crate) fbox(x0 + w - 3, g, z0 + 2, 2, 1, 1, CRATE);
}
function buildWaterTower(x0, z0, g) {
  const LH = 9;
  for (const [lx, lz] of [[1, 1], [5, 1], [1, 5], [5, 5]]) fbox(x0 + lx, g, z0 + lz, 1, LH, 1, METAL);
  gbox(x0 + 1, g + 4, z0 + 1, x0 + 5, g + 4, z0 + 1, METAL); gbox(x0 + 1, g + 4, z0 + 5, x0 + 5, g + 4, z0 + 5, METAL);
  gbox(x0 + 1, g + 4, z0 + 1, x0 + 1, g + 4, z0 + 5, METAL); gbox(x0 + 5, g + 4, z0 + 1, x0 + 5, g + 4, z0 + 5, METAL);
  const cx = x0 + 3, cz = z0 + 3;
  gcyl(cx, cz, g + LH, g + LH, 3.3, PLANK);
  gcyl(cx, cz, g + LH + 1, g + LH + 4, 3.3, PLANK, 2.2);
  gcone(cx, cz, g + LH + 5, 3.3, 1, ROOF);
}
function buildTree(x, z, rnd) {
  const g = heightAt(x, z);
  if (g <= 9) return;
  if (g >= 24) {                                       // 산에는 침엽수
    const th = 5 + (rnd() * 3 | 0);
    fbox(x, g, z, 1, th, 1, LOG);
    let k = 0;
    for (let rr = 2.6 + rnd() * 0.6; rr >= 0.5; rr -= 0.45, k++)
      gcyl(x, z, g + 2 + k, g + 2 + k, rr, PINE, k + 2 < th ? 0.5 : -1);
    if (g >= 31) put(x, g + 2 + k, z, SNOW);
    return;
  }
  const th = 4 + (rnd() * 3 | 0), r = 2.2 + rnd() * 0.9, leaf = rnd() < 0.25 ? LEAF2 : LEAF;
  fbox(x, g, z, 1, th, 1, LOG);
  const cy = g + th, ri = Math.ceil(r);
  for (let dy = -ri; dy <= ri; dy++) for (let dz = -ri; dz <= ri; dz++) for (let dx = -ri; dx <= ri; dx++)
    if (dx * dx + dy * dy * 1.4 + dz * dz <= r * r && !peek(x + dx, cy + dy, z + dz)) put(x + dx, cy + dy, z + dz, leaf);
}
function buildCrates(x0, z0, g, rnd) {
  const base = [[0, 0], [2, 0], [0, 2], [2, 2]].filter(() => rnd() < 0.85);
  for (const [ux, uz] of base) fbox(x0 + ux, g, z0 + uz, 2, 2, 2, CRATE);
  for (const [ux, uz] of base) if (rnd() < 0.45) fbox(x0 + ux, g + 2, z0 + uz, 2, 2, 2, CRATE);
}
function buildRock(x, z, rnd) {
  const g = heightAt(x, z), r = 1.4 + rnd() * 1.3, ri = Math.ceil(r);
  for (let dy = -ri; dy <= ri; dy++) for (let dz = -ri; dz <= ri; dz++) for (let dx = -ri; dx <= ri; dx++) {
    const m = rnd() < 0.5 ? STONE : COBBLE;
    if (dx * dx + dy * dy * 1.3 + dz * dz <= r * r) put(x + dx, g + dy, z + dz, m);
  }
}

// ---------- 왕성 ----------
function buildCastle() {
  const g = CASTLE_G;
  gbox(-2, g - 1, 7, 2, g - 1, 52, COBBLE);                                // 왕성 → 아랫마을 길
  // 성벽과 총안
  gbox(-30, g, -30, 30, g + 9, -29, STONE);
  gbox(-30, g, 29, 30, g + 9, 30, STONE);
  gbox(-30, g, -28, -29, g + 9, 28, STONE);
  gbox(29, g, -28, 30, g + 9, 28, STONE);
  for (let t = -30; t <= 30; t += 2) { put(t, g + 10, -30, STONE); put(t, g + 10, 30, STONE); put(-30, g + 10, t, STONE); put(30, g + 10, t, STONE); }
  for (const x of [-22, -14, 14, 22]) { gbox(x, g + 3, 31, x, g + 8, 31, CLOTH); put(x, g + 9, 31, GOLD); }
  // 성문루
  gbox(-5, g, 28, 5, g + 11, 31, STONE);
  for (let x = -5; x <= 5; x += 2) put(x, g + 12, 31, STONE);
  gbox(-2, g, 27, 2, g + 6, 32, AIR);
  gbox(-2, g + 5, 30, 2, g + 6, 30, METAL);
  gbox(-3, g + 7, 32, 3, g + 7, 32, GOLD);
  roundTower(-7, 30, g, 14, 3.8, 'cone');
  roundTower(7, 30, g, 14, 3.8, 'cone');
  // 모서리 탑, 중간 탑
  for (const [x, z] of [[-30, -30], [30, -30], [-30, 30], [30, 30]]) roundTower(x, z, g, 17, 5, 'cone');
  for (const [x, z] of [[-30, 0], [30, 0], [0, -30]]) roundTower(x, z, g, 13, 3.6, 'flat');
  // 본궁
  gbox(-13, g - 1, -16, 13, g - 1, 6, PLANK);
  gbox(-13, g, -16, 13, g + 13, 6, WALL);
  gbox(-12, g, -15, 12, g + 13, 5, AIR);
  gbox(-12, g + 5, -15, 12, g + 5, 5, PLANK);
  gbox(-12, g + 10, -15, 12, g + 10, 5, PLANK);
  for (const [x, z] of [[-13, -16], [13, -16], [-13, 6], [13, 6]]) gbox(x, g, z, x, g + 12, z, STONE);
  gbox(-13, g + 13, -16, 13, g + 13, 6, GOLD);
  gbox(-12, g + 13, -15, 12, g + 13, 5, AIR);
  for (const y of [g + 2, g + 3, g + 7, g + 8]) {
    for (let x = -11; x <= 11; x += 3) { put(x, y, -16, GLASS); if (Math.abs(x) > 3) put(x, y, 6, GLASS); }
    for (let z = -14; z <= 4; z += 3) { put(-13, y, z, GLASS); put(13, y, z, GLASS); }
  }
  gbox(-2, g, 6, 2, g + 3, 6, AIR);
  gbox(-3, g + 4, 7, 3, g + 4, 7, GOLD);
  for (let k = 0; ; k++) {
    const za = -17 + k, zb = 7 - k;
    if (za > zb) break;
    const y = g + 14 + k;
    gbox(-14, y, za, 14, y, za, ROOF); gbox(-14, y, zb, 14, y, zb, ROOF);
    if (k > 0) { gbox(-14, y - 1, za, 14, y - 1, za, ROOF); gbox(-14, y - 1, zb, 14, y - 1, zb, ROOF); }
    if (zb - za > 1) { gbox(-13, y, za + 1, -13, y, zb - 1, WALL); gbox(13, y, za + 1, 13, y, zb - 1, WALL); }
  }
  for (const [x, z] of [[-13, -16], [13, -16], [-13, 6], [13, 6]]) roundTower(x, z, g, 20, 2.6, 'cone');
  roundTower(0, -5, g, 30, 4.2, 'cone');                                     // 대탑
  gbox(-1, g, -10, 1, g + 2, 0, AIR);                                         // 대탑을 지나는 통로
  gbox(-1, g - 1, -11, 1, g - 1, 6, CLOTH);                                   // 붉은 융단
  gbox(-1, g, -12, 1, g, -11, GOLD);                                          // 옥좌
  gbox(-1, g, -13, 1, g + 3, -13, GOLD);
  put(0, g + 4, -13, GOLD);
  fbox(8, g, -14, 3, 1, 2, GOLD); put(9, g + 1, -14, GOLD);                   // 보물
  // 안뜰
  [[17, -25, 9, 7], [-26, -25, 9, 7], [18, 11, 8, 6], [-26, 11, 8, 6]].forEach(([x, z, w, d], i) => buildHouse(x, z, w, d, g, mulberry32(1000 + i)));
  [[9, 16], [-9, 16], [9, 24], [-9, 24], [22, 22], [-22, 22]].forEach(([x, z], i) => buildTree(x, z, mulberry32(2000 + i)));
  gcyl(21, -6, g, g, 1.6, COBBLE, 0.7);
  gbox(19, g, -6, 19, g + 2, -6, LOG); gbox(23, g, -6, 23, g + 2, -6, LOG); gbox(19, g + 3, -6, 23, g + 3, -6, PLANK);
  fbox(-24, g, -8, 2, 2, 2, TNT); fbox(-21, g, -8, 2, 2, 2, CRATE); fbox(-24, g, -4, 2, 2, 2, CRATE);
  // 성 아랫마을
  [[-21, 35, 8, 6], [-12, 36, 7, 6], [6, 36, 7, 6], [14, 35, 8, 6]].forEach(([x, z, w, d], i) => buildHouse(x, z, w, d, g, mulberry32(3000 + i)));
  [[-30, 40], [27, 42], [-5, 42], [5, 44]].forEach(([x, z], i) => buildTree(x, z, mulberry32(4000 + i)));
}

// ---------- 지역(48×48)마다 내용 배치 ----------
const regions = new Map();
function planRegion(rx, rz) {
  const key = ck(rx, rz);
  let R = regions.get(key);
  if (R) return R;
  R = { structs: [], zones: [] };
  regions.set(key, R);
  const x0 = rx * REG, z0 = rz * REG;
  if (x0 < 62 && x0 + REG > -62 && z0 < 62 && z0 + REG > -62) return R;    // 왕성 주변은 비움
  const r = mulberry32(Math.imul(rx, 73856093) ^ Math.imul(rz, 19349663) ^ worldSeed);
  const occ = new Uint8Array(REG * REG);
  const spot = (w, d) => {
    for (let t = 0; t < 40; t++) {
      const lx = 6 + Math.floor(r() * (REG - 12 - w)), lz = 6 + Math.floor(r() * (REG - 12 - d));
      let ok = true;
      for (let z = lz - 2; z < lz + d + 2 && ok; z++) for (let x = lx - 2; x < lx + w + 2; x++) if (occ[x + z * REG]) { ok = false; break; }
      if (!ok) continue;
      for (let z = lz; z < lz + d; z++) for (let x = lx; x < lx + w; x++) occ[x + z * REG] = 1;
      return [x0 + lx, z0 + lz];
    }
    return null;
  };
  const flat = (x, z, w, d) => {
    const h = Math.max(10, Math.round(baseH(x + w / 2, z + d / 2)));
    R.zones.push({ x0: x - 1, z0: z - 1, x1: x + w, z1: z + d, h });
    return h;
  };
  const add = (bx0, bz0, bx1, bz1, fn) => R.structs.push({ x0: bx0, z0: bz0, x1: bx1, z1: bz1, seed: (r() * 1e9) | 0, fn });
  const steep = (x, z) => baseH(x, z) > 27;
  const house = () => {
    const w = 7 + (r() * 4 | 0), d = 6 + (r() * 3 | 0), p = spot(w + 2, d + 2);
    if (!p) return;
    const x = p[0] + 1, z = p[1] + 1;
    if (steep(x + w / 2, z + d / 2)) return;
    const g = flat(x, z, w, d);
    add(x - 1, z - 1, x + w, z + d, rr => buildHouse(x, z, w, d, g, rr));
  };
  const tree = () => { const p = spot(1, 1); if (p) add(p[0] - 3, p[1] - 3, p[0] + 3, p[1] + 3, rr => buildTree(p[0], p[1], rr)); };
  const rock = () => { const p = spot(3, 3); if (p) add(p[0] - 2, p[1] - 2, p[0] + 4, p[1] + 4, rr => buildRock(p[0] + 1, p[1] + 1, rr)); };
  const crates = () => {
    const p = spot(4, 4); if (!p || steep(p[0] + 2, p[1] + 2)) return;
    const g = flat(p[0], p[1], 4, 4); add(p[0], p[1], p[0] + 3, p[1] + 3, rr => buildCrates(p[0], p[1], g, rr));
  };
  const tnt = () => {
    const p = spot(2, 2); if (!p || steep(p[0] + 1, p[1] + 1)) return;
    const g = flat(p[0], p[1], 2, 2); add(p[0], p[1], p[0] + 1, p[1] + 1, () => fbox(p[0], g, p[1], 2, 2, 2, TNT));
  };
  const outpost = () => {
    const p = spot(9, 9); if (!p || steep(p[0] + 4, p[1] + 4)) return;
    const g = flat(p[0], p[1], 9, 9), h = 12 + (r() * 6 | 0);
    add(p[0], p[1], p[0] + 8, p[1] + 8, () => { roundTower(p[0] + 4, p[1] + 4, g, h, 3.6, 'flat'); put(p[0] + 4, g, p[1] + 4, TNT); });
  };
  const waterTower = () => {
    const p = spot(7, 7); if (!p || steep(p[0] + 3, p[1] + 3)) return;
    const g = flat(p[0], p[1], 7, 7); add(p[0], p[1], p[0] + 6, p[1] + 6, () => buildWaterTower(p[0], p[1], g));
  };
  const rep = (n, f) => { for (let i = 0; i < n; i++) f(); };
  const t = r();
  if (t < 0.3) { rep(2 + (r() * 3 | 0), house); rep(2, crates); tnt(); rep(6, tree); }        // 마을
  else if (t < 0.55) { rep(14 + (r() * 9 | 0), tree); rep(2, rock); }                         // 숲
  else if (t < 0.7) { outpost(); rep(2, tnt); crates(); rep(4, tree); }                       // 초소
  else if (t < 0.8) { waterTower(); house(); crates(); rep(3, tree); }                        // 농장
  else { rep(3, rock); rep(4, tree); tnt(); }                                                 // 들판
  return R;
}

function generateChunk(c) {
  const x0 = c.cx * 16, z0 = c.cz * 16;
  c.data = new Uint8Array(16 * 16 * H);
  GEN.c = c; GEN.x0 = x0; GEN.z0 = z0; GEN.maxY = 0;
  for (let lz = 0; lz < 16; lz++) for (let lx = 0; lx < 16; lx++) {
    const h = heightAt(x0 + lx, z0 + lz);
    for (let y = 0; y < h; y++) c.data[lx + (lz << 4) + (y << 8)] = columnMat(y, h);
    if (h > GEN.maxY) GEN.maxY = h;
  }
  const hit = b => b.x0 <= x0 + 15 && b.x1 >= x0 && b.z0 <= z0 + 15 && b.z1 >= z0;
  if (hit(CASTLE_BB)) buildCastle();
  const rx0 = Math.floor(x0 / REG), rx1 = Math.floor((x0 + 15) / REG), rz0 = Math.floor(z0 / REG), rz1 = Math.floor((z0 + 15) / REG);
  for (let rz = rz0; rz <= rz1; rz++) for (let rx = rx0; rx <= rx1; rx++)
    for (const s of planRegion(rx, rz).structs) if (hit(s)) s.fn(mulberry32(s.seed));
  c.maxY = GEN.maxY;
  GEN.c = null;
}
