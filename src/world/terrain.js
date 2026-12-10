'use strict';
// 지형 생성

// ================= 지형 =================
function mulberry32(a) {
  return function () {
    a |= 0; a = a + 0x6D2B79F5 | 0;
    let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}
function vnoise(x, z, s) {
  const xi = Math.floor(x), zi = Math.floor(z), xf = x - xi, zf = z - zi;
  const u = xf * xf * (3 - 2 * xf), v = zf * zf * (3 - 2 * zf);
  const a = hash3(xi, s, zi), b = hash3(xi + 1, s, zi), c = hash3(xi, s, zi + 1), d = hash3(xi + 1, s, zi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
function fbm(x, z, s) {
  let t = 0, amp = 0.5, f = 1;
  for (let o = 0; o < 4; o++) { t += vnoise(x * f, z * f, s + o * 17) * amp; f *= 2; amp *= 0.5; }
  return t / 0.9375;
}
let worldSeed = 1, NS = 1;
function baseH(x, z) {
  let h = 10 + fbm(x * 0.018, z * 0.018, NS) * 6;                    // 기본 들판 (낮게)
  // 언덕: 중간 크기의 기복이 곳곳에 (완만해서 걸어 오를 수 있게)
  const hl = fbm(x * 0.03 + 11.3, z * 0.03 - 4.1, NS + 30);
  h += Math.max(0, hl - 0.42) * 34;
  // 넓은 고원·분지, 그리고 예전보다 자주 나오는 산
  const m = fbm(x * 0.006 + 31.7, z * 0.006 - 12.3, NS + 50);
  h += Math.max(0, m - 0.5) * 40;
  if (m > 0.62) h += (m - 0.62) * 70;
  return Math.min(H - 14, h);
}
function zoneBlend(h, x, z, zn, margin) {
  const dx = Math.max(zn.x0 - x, 0, x - zn.x1), dz = Math.max(zn.z0 - z, 0, z - zn.z1);
  if (dx === 0 && dz === 0) return zn.h;
  const d = Math.hypot(dx, dz);
  if (d >= margin) return h;
  const t = d / margin, s = t * t * (3 - 2 * t);
  return zn.h + (h - zn.h) * s;
}
const CASTLE_ZONE = { x0: -44, z0: -44, x1: 44, z1: 44, h: CASTLE_G };
const CASTLE_BB = { x0: -50, z0: -50, x1: 50, z1: 50 };
const REG = 48;
function heightAt(x, z) {
  let h = zoneBlend(baseH(x, z), x, z, CASTLE_ZONE, 14);
  for (const zn of planRegion(Math.floor(x / REG), Math.floor(z / REG)).zones) h = zoneBlend(h, x, z, zn, 3);
  return Math.max(3, Math.round(h));
}
function columnMat(y, h) {
  if (y === 0) return BEDROCK;
  if (y < h - 4) return STONE;
  if (y < h - 1) return h >= 28 ? STONE : DIRT;
  if (h <= 11) return SAND;
  if (h >= 33) return SNOW;
  return h >= 28 ? STONE : GRASS;
}

// ================= 생성용 쓰기 도구 (지금 만드는 청크 안에만 쓴다) =================
const GEN = { c: null, x0: 0, z0: 0, maxY: 0 };
function put(x, y, z, m) {
  if (y < 0 || y >= H) return;
  const lx = x - GEN.x0, lz = z - GEN.z0;
  if (lx < 0 || lx > 15 || lz < 0 || lz > 15) return;
  GEN.c.data[lx + (lz << 4) + (y << 8)] = m;
  if (m && y >= GEN.maxY) GEN.maxY = y + 1;
}
function peek(x, y, z) {
  if (y < 0 || y >= H) return 0;
  const lx = x - GEN.x0, lz = z - GEN.z0;
  if (lx < 0 || lx > 15 || lz < 0 || lz > 15) return 0;
  return GEN.c.data[lx + (lz << 4) + (y << 8)];
}
function gbox(x0, y0, z0, x1, y1, z1, m) {
  const ax = Math.max(x0, GEN.x0), bx = Math.min(x1, GEN.x0 + 15), az = Math.max(z0, GEN.z0), bz = Math.min(z1, GEN.z0 + 15);
  if (ax > bx || az > bz) return;
  for (let y = Math.max(0, y0); y <= Math.min(H - 1, y1); y++)
    for (let z = az; z <= bz; z++) for (let x = ax; x <= bx; x++) put(x, y, z, m);
}
const fbox = (x, y, z, sx, sy, sz, m) => gbox(x, y, z, x + sx - 1, y + sy - 1, z + sz - 1, m);
function gcyl(cx, cz, y0, y1, r, m, inner = -1, pred = null) {
  const ri = Math.ceil(r);
  const ax = Math.max(cx - ri, GEN.x0), bx = Math.min(cx + ri, GEN.x0 + 15), az = Math.max(cz - ri, GEN.z0), bz = Math.min(cz + ri, GEN.z0 + 15);
  if (ax > bx || az > bz) return;
  for (let z = az; z <= bz; z++) for (let x = ax; x <= bx; x++) {
    const d = Math.hypot(x - cx, z - cz);
    if (d > r || d <= inner || (pred && !pred(x, z))) continue;
    for (let y = Math.max(0, y0); y <= Math.min(H - 1, y1); y++) put(x, y, z, m);
  }
}
function gcone(cx, cz, y0, r, dr, m) {
  let y = y0;
  for (let rr = r; rr >= 0.5; rr -= dr, y++) gcyl(cx, cz, y, y, rr, m);
  return y - 1;
}
