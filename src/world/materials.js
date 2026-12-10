'use strict';
// 블록 재질 정의와 색

// ================= 재질 =================
const AIR = 0, BEDROCK = 1, STONE = 2, DIRT = 3, GRASS = 4, SAND = 5, LOG = 6, LEAF = 7, LEAF2 = 8,
  PLANK = 9, BRICK = 10, GLASS = 11, METAL = 12, CRATE = 13, TNT = 14, ROOF = 15, WALL = 16, COBBLE = 17,
  SNOW = 18, PINE = 19, GOLD = 20, CLOTH = 21, ICE = 22;
const MAT = [];
function defMat(id, hex, hard, vary = 0.06) {
  const c = new THREE.Color(hex);
  MAT[id] = { r: c.r, g: c.g, b: c.b, hard, vary };
}
defMat(BEDROCK, 0x34343c, Infinity, 0.08);
defMat(STONE, 0x8a8d94, 0.55, 0.07);
defMat(DIRT, 0x8b5b3a, 0.28, 0.07);
defMat(GRASS, 0x6fc04b, 0.3, 0.08);
defMat(SAND, 0xe5cf8f, 0.2, 0.05);
defMat(LOG, 0x75492a, 0.42, 0.06);
defMat(LEAF, 0x3f9f3c, 0.06, 0.14);
defMat(LEAF2, 0xe0892c, 0.06, 0.14);
defMat(PLANK, 0xc9995b, 0.32, 0.05);
defMat(BRICK, 0xb8553d, 0.52, 0.07);
defMat(GLASS, 0xb4e4f4, 0.02, 0.03);
defMat(METAL, 0x9ba6b2, 0.8, 0.04);
defMat(CRATE, 0xb67b38, 0.22, 0.05);
defMat(TNT, 0xd9302a, 0.04, 0.04);
defMat(ROOF, 0x3f59a8, 0.38, 0.05);
defMat(WALL, 0xece4d2, 0.48, 0.04);
defMat(COBBLE, 0x6f737c, 0.5, 0.12);
defMat(SNOW, 0xf2f6fa, 0.15, 0.03);
defMat(PINE, 0x2c6a3c, 0.06, 0.12);
defMat(GOLD, 0xf0bd3c, 0.5, 0.1);
defMat(CLOTH, 0xc42538, 0.05, 0.05);
defMat(ICE, 0xa9dcff, 0.05, 0.07);

function hash3(x, y, z) {
  let h = Math.imul(x, 73856093) ^ Math.imul(y, 19349663) ^ Math.imul(z, 83492791);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}
const _col = [0, 0, 0];
function voxelColor(x, y, z, id) {
  const m = MAT[id];
  let f = 1 + (hash3(x, y, z) - 0.5) * 2 * m.vary;
  switch (id) {
    case BRICK: if (((x + z + (y & 1) * 2) & 3) === 0) f *= 0.8; break;
    case PLANK: if (y & 1) f *= 0.9; break;
    case CRATE: if ((x + y + z) & 1) f *= 0.82; break;
    case TNT: if ((x + y + z) & 1) f *= 0.78; break;
    case COBBLE: if (hash3(x + 7, y, z) > 0.7) f *= 0.85; break;
    case ROOF: if (y & 1) f *= 0.9; break;
    case ICE: if (hash3(x + 3, y, z) > 0.78) f *= 1.13; break;
  }
  _col[0] = m.r * f; _col[1] = m.g * f; _col[2] = m.b * f;
  return _col;
}
