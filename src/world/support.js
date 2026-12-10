'use strict';
// 받침 검사 (공중에 뜬 덩어리 찾기)

// ================= 받침 검사 (공중에 뜬 덩어리 찾기) =================
const pk = (x, y, z) => ((x + 1048576) * 2097152 + (z + 1048576)) * 64 + y;
const NB = [[0, 1, 0], [1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1], [0, -1, 0]];   // 아래를 마지막에 넣어 먼저 탐색
const BUDGET = 15000;
function findFloating(x0, y0, z0, x1, y1, z1) {
  y0 = Math.max(0, y0); y1 = Math.min(H - 1, y1);
  const seen = new Set(), out = [];
  for (let y = y0; y <= y1; y++) for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) {
    if (get(x, y, z) <= 0) continue;
    const k0 = pk(x, y, z);
    if (seen.has(k0)) continue;
    seen.add(k0);
    const sx = [x], sy = [y], sz = [z], cells = [];
    let grounded = false;
    search: while (sx.length) {
      const cx = sx.pop(), cy = sy.pop(), cz = sz.pop();
      if (cy === 0) { grounded = true; break; }
      cells.push(cx, cy, cz);
      if (cells.length > BUDGET * 3) { grounded = true; break; }
      for (const n of NB) {
        const nx = cx + n[0], ny = cy + n[1], nz = cz + n[2];
        if (ny >= H) continue;
        const s = getS(nx, ny, nz);
        if (s === -1) { grounded = true; break search; }
        if (!s) continue;
        const k = pk(nx, ny, nz);
        if (seen.has(k)) continue;
        seen.add(k);
        sx.push(nx); sy.push(ny); sz.push(nz);
      }
    }
    if (!grounded) out.push(cells);
  }
  return out;
}
