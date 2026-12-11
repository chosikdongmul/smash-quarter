'use strict';
// 전사 기술 + 진필살기 블러디 크래셔

// ---------- 전사 ----------
// 근접 기술 판정: 위로 넉넉하게 (조금 낮은 곳에 서 있어도 위쪽 블록까지 벤다)
const MELEE = { up: 2.6, down: 1.4 };
let slashFlip = false;
function slashPose(Q, a) {
  const k = a.t / a.dur, sg = a.flip ? -1 : 1;
  const sw = k < 0.18 ? 1 : k < 0.42 ? 1 - (k - 0.18) / 0.24 * 2 : -1;
  Q.bry = sg * sw * 1.05; Q.arx = -1.5; Q.wp = 1.5; Q.arz = 0.1; Q.alx = -0.5; Q.alz = -0.4;
  Q.brx = 0.15; Q.by = -0.06; Q.llx = 0.45; Q.lrx = -0.35;
}

// 1. 메가블레이드: 커서 쪽으로 순식간에 돌진해 지나간 자리를 베고, 도착해서 한 바퀴 돌며 전 방향을 벤다
SK.mega = (s) => {
  const v = skVar('mega'), bomb = skEvo('bombblade');
  if (v === 'whirl') useCM({ ...CM, area: CM.area * 1.4 });   // 대회전: 돌진 없이 제자리에서 크게 두 바퀴
  if (bomb) evoMoment('bombblade');
  sWhoosh(1);
  if (v !== 'whirl') {
    const t = dashTarget(s.range), r = dashSlash(t.x, t.z, { color: 0x9fcfff, w: 2.0, power: 1.7 });
    // 지나온 길에 거대한 빛의 베기 자국 → 한순간 뒤 길 전체가 베이며 터진다
    slashMark(r.a.x - r.dx, r.a.y + 1.1, r.a.z - r.dz, r.b.x + r.dx * 2.5, r.b.y + 1.1, r.b.z + r.dz * 2.5, 1.6, { up: 2, color: 0x6aa8ff, dur: 0.5, draw: 0.05 });
    later(0.1, () => issenBurst(r.a, r.b, 0x6aa8ff, 0xd4ecff));
    if (bomb) bombPath(r.a, r.b);
  }
  // 연쇄 돌진: 끝나면 가까운 적에게 두 번 더 (추가 시전 예약을 빌려 씀)
  if (v === 'chain' && !extraCast) for (let k = 1; k <= 2; k++) BT.extraQ.push({ id: 'mega', t: 0.05 * k, aimFn: () => { const e = nearestEnemy(pl.pos, 18); return e && e.pos; } });
  startAct({ id: 'mega', dur: v === 'whirl' ? 0.66 : 0.5, busy: true, moveMul: 0, snap: ['bry'], v, bomb, update(a) {
    if ((!a.hit && a.t > 0.11) || (a.v === 'whirl' && a.hit === 1 && a.t > 0.34)) {
      a.hit = (a.hit || 0) + 1;
      const x = pl.pos.x, y = pl.pos.y, z = pl.pos.z;
      if (a.bomb) bombRing(x, y, z);
      sSlash(); sSonic(0.7);
      impactFrame(0.05, '#cfe4ff');
      // 높이 3단으로 겹친 회전 검기
      slashFx(x, y + 0.35, z, pl.yaw, { geo: megaGeo, dur: 0.36, spin: 10, grow: 0.3, scale: 1.25, color: 0xd4ecff });
      slashFx(x, y + 1.2, z, pl.yaw + 1, { geo: megaGeo, dur: 0.32, spin: 13, grow: 0.5, scale: 1.5, color: 0x9fcfff, tilt: 0.06 });
      slashFx(x, y + 2.3, z, pl.yaw + 2, { geo: megaGeo, dur: 0.3, spin: 9, grow: 0.25, scale: 1.05, color: 0x6aa8ff, tilt: -0.08 });
      later(0.08, () => slashFx(x, y + 0.9, z, pl.yaw + 3, { geo: megaGeo, dur: 0.3, spin: -11, grow: 0.7, scale: 1.7, color: 0x7fbfff, tilt: 0.12 }));
      shockwave(x, y + 0.5, z, { r1: 14, dur: 0.42, color: 0x9fcfff });
      later(0.07, () => shockwave(x, y + 0.9, z, { r1: 9, dur: 0.3, color: 0x7fbfff }));
      windWall(x, y, z, { r0: 1.5, r1: 10, h: 4, dur: 0.45, opacity: 0.9, spin: 9, color: 0xa8d4ff });
      for (let j = 0; j < 32; j++) {
        const an = j / 32 * Math.PI * 2;
        _w.set(Math.sin(an), 0, Math.cos(an));
        speedLine(x + _w.x * 2.2, y + 0.3 + Math.random() * 2.6, z + _w.z * 2.2, _w.clone(), 3.5 + Math.random() * 4, { dur: 0.24, w: 0.1, color: 0xb8dcff });
      }
      for (const [r, n] of [[1.9, 8], [3.7, 14]]) for (let j = 0; j < n; j++) {
        const an = (j + Math.random() * 0.3) / n * Math.PI * 2, dx = Math.sin(an), dz = Math.cos(an);
        explode(x + dx * r, y + 0.8, z + dz * r, 2.0, 1.55, { kind: 'hit', ...MELEE, debris: 18, speed: 12, push: { x: dx, z: dz }, force: 7, self: false, dust: 3, src: pl.pos });
        if (j % 2) sparkBurst(x + dx * r, y + 1, z + dz * r, 6, 10);
      }
      dustRing(x, y, z, 70, 9, 20, groundCol(x, y, z), 1.5);
      lightPulse(x, y + 1, z, 7, 0xd4ecff);
      shake = Math.max(shake, 1.1); hitstop = 0.08; zoomPunch = Math.max(zoomPunch, 0.1);
    }
    return a.t < a.dur;
  }, pose(Q, a) {
    const k = a.t / a.dur;
    Q.bry = k < 0.22 ? 0.7 * (k / 0.22) : k < 0.6 ? 0.7 - (k - 0.22) / 0.38 * (Math.PI * 2 + 0.7) : -Math.PI * 2;
    Q.arx = -1.5; Q.wp = 1.5; Q.arz = 0.35; Q.alz = -1.1; Q.alx = -0.2;
    Q.by = -0.18; Q.brx = 0.22; Q.llx = 0.6; Q.lrx = -0.5; Q.cape = 1.3;
  } });
};

// 2. 윈드 블레이드: X자로 교차하는 바람 검기 두 장을 날린다
function launchWindBlade(hd, y, tilt, ghost, big) {
  const mesh = new THREE.Mesh(bladeGeo, new THREE.MeshBasicMaterial({ color: 0xe6f8ff, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }));
  mesh.rotation.order = 'YXZ';
  mesh.rotation.y = Math.atan2(hd.x, hd.z); mesh.rotation.z = tilt;
  const p0 = new V3(pl.pos.x + hd.x * 0.8, y, pl.pos.z + hd.z * 0.8);
  mesh.position.copy(p0);
  scene.add(mesh);
  projs.push({ type: 'wind', mesh, pos: p0, dir: hd.clone(), tilt, speed: big ? 19 : 27, t: 0, life: big ? 1.5 : 1.05, acc: 0, trail: ghost ? 0.035 : 0, ghost, big });
}
SK.wind = (s, chest, dir, hd) => {
  slashFlip = !slashFlip;
  const flip = slashFlip;
  sWhoosh(1);
  startAct({ id: 'wind', dur: 0.32, busy: true, moveMul: 0, flip, hd: hd.clone(), v: skVar('wind'), update(a) {
    if (!a.hit && a.t > 0.07) {
      a.hit = true;
      const y = pl.pos.y + 1.1, t0 = flip ? -0.55 : 0.55;
      sSlash(); sSonic(0.5);
      impactFrame(0.04, '#cfe4ff');
      slashFx(pl.pos.x, y, pl.pos.z, pl.yaw, { flip, tilt: t0, color: 0xdff6ff, scale: 1.4 });
      if (a.v === 'storm') {
        // 폭풍 연사: 다섯 장이 부채꼴로
        for (const an of [-0.34, -0.17, 0, 0.17, 0.34]) { const c = Math.cos(an), sn = Math.sin(an); launchWindBlade(new V3(a.hd.x * c + a.hd.z * sn, 0, -a.hd.x * sn + a.hd.z * c), y, an < 0 ? -t0 : t0); }
      } else if (a.v === 'giant') {
        launchWindBlade(a.hd, y + 0.5, t0, false, 1.7);   // 거대 검기: 한 장이 크고 느리고 세게
        sSonic(1); shake = Math.max(shake, 0.8);
      } else {
        launchWindBlade(a.hd, y, t0);
        later(0.06, () => { launchWindBlade(a.hd, y + 0.2, -t0, true); sSlash(); });
      }
      const p0 = new V3(pl.pos.x + a.hd.x * 1.2, y, pl.pos.z + a.hd.z * 1.2);
      vaporCone(p0, a.hd, { dur: 0.28, opacity: 0.85 });
      shockwave(p0.x, y, p0.z, { dir: a.hd, r1: 5, dur: 0.26, opacity: 0.95 });
      later(0.05, () => shockwave(p0.x + a.hd.x * 2, y, p0.z + a.hd.z * 2, { dir: a.hd, r1: 3.5, dur: 0.2, color: 0xcfefff }));
      for (let j = 0; j < 16; j++) speedLine(p0.x + rnd(1.4), y + rnd(1.2), p0.z + rnd(1.4), a.hd, 3 + Math.random() * 4, { dur: 0.22, color: 0xd8f4ff });
      dustRing(pl.pos.x, pl.pos.y, pl.pos.z, 26, 5, 10, groundCol(pl.pos.x, pl.pos.y, pl.pos.z), 0.8);
      screenFlash(0.18, '#e6f8ff');
      shake = Math.max(shake, 0.5); hitstop = 0.05; zoomPunch = Math.max(zoomPunch, 0.05);
    }
    return a.t < a.dur;
  }, pose: slashPose });
};

// 3. 크래셔: 기를 모은 뒤 번쩍! 부채꼴 안을 검기가 사방팔방 난무하고, 마지막에 통째로 날려버린다
const CR_CHARGE = 0.55, CR_FLURRY = 0.8;
function crusherSlash(ox, oy, oz, yaw) {
  // 캐릭터를 축으로 부채꼴 안을 휘두르는 검 궤적
  const mid = yaw + rnd(FAN_HALF * 0.85), r = 1.8 + Math.random() * (FAN_R - 2.5);
  const y = oy + 1.2 + Math.random() * 2.8, span = (1.0 + Math.random() * 1.0) * (Math.random() < 0.5 ? -1 : 1);
  const color = SLASH_COLS[(Math.random() * SLASH_COLS.length) | 0];
  swordTrail(ox, y, oz, r, mid, span, { tilt: rnd(1.0), minY: oy + 0.6, w: 0.12 + Math.random() * 0.16, color, dur: 0.2 + Math.random() * 0.1, draw: 0.06 });
  damageArc(ox, y, oz, r, mid, span, 0.6, { gap: 0.08 });
  carveArc(ox, y, oz, r, mid, span, 1.5, { hh: 1.0, debris: 6 });
  return { x: ox + Math.sin(mid) * r, y, z: oz + Math.cos(mid) * r };
}
function crusherBlast(hd, a) {
  const ox = pl.pos.x, oy = pl.pos.y, oz = pl.pos.z, yaw = Math.atan2(hd.x, hd.z);
  impactFrame(0.07, '#cfe4ff'); hitstop = 0.14; zoomPunch = 0.2; shake = Math.max(shake, 2.6);
  sSlam(); sZap(); sSonic(1);
  const fan = new THREE.Mesh(fanGeo, new THREE.MeshBasicMaterial({ color: 0xa8d8ff, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }));
  fan.position.set(ox, oy + 0.6, oz); fan.rotation.y = yaw;
  scene.add(fan);
  addFx({ mesh: fan, update(f) {
    const k = f.t / 0.42;
    if (k >= 1) return false;
    const s = 0.25 + 0.75 * (1 - (1 - Math.min(1, k * 2.2)) ** 3);
    fan.scale.set(s, 1, s);
    fan.material.opacity = k < 0.45 ? 1 : (1 - k) / 0.55;
  } });
  // 마무리: 캐릭터를 축으로 부채꼴을 통째로 휩쓰는 거대한 검 궤적
  [[4, 0.18, 2.0, 1], [7, -0.14, 2.9, -1], [10, 0.1, 2.3, 1]].forEach(([R, tl, h, sg], i) => later(i * 0.035, () =>
    (swordTrail(ox, oy + h, oz, R, yaw, (FAN_HALF * 2 + 0.6) * sg, { tilt: tl, minY: oy + 0.6, w: 0.55, color: 0x4f8fff, dur: 0.42, draw: 0.09 }),
     damageArc(ox, oy + h, oz, R, yaw, FAN_HALF * 2 + 0.6, 2.2, { gap: 0 }),
     carveArc(ox, oy + h, oz, R, yaw, FAN_HALF * 2 + 0.6, 1.9, { hh: 1.3, debris: 30 }))));
  for (const sg of [-1, 1]) { swordTrail(ox, oy + 2.6, oz, 8.5, yaw, FAN_HALF * 2 * sg, { tilt: sg * 0.65, minY: oy + 0.6, w: 0.4, color: 0x6aa8ff, dur: 0.4, draw: 0.1 }); damageArc(ox, oy + 2.6, oz, FAN_R, yaw, FAN_HALF * 2, 1.6, { gap: 0 }); carveArc(ox, oy + 2.6, oz, 8.5, yaw, FAN_HALF * 2, 1.7, { hh: 1.2, debris: 20 }); }
  for (let k = 0; k < 34; k++) {
    const an = yaw + rnd(FAN_HALF);
    _w.set(Math.sin(an), 0.03 + Math.random() * 0.2, Math.cos(an)).normalize();
    const r0 = 1.5 + Math.random() * 3;
    speedLine(ox + _w.x * r0, oy + 0.4 + Math.random() * 3, oz + _w.z * r0, _w.clone(), 5 + Math.random() * 5, { dur: 0.3, w: 0.12, color: 0xd8eeff });
  }
  for (let j = 0; j < 7; j++) {
    const an = yaw - FAN_HALF + j / 6 * FAN_HALF * 2, d = 4 + Math.random() * 6;
    pillar(ox + Math.sin(an) * d, oy - 0.5, oz + Math.cos(an) * d, { r: 0.5, h: 8, dur: 0.35, color: 0xd4ecff });
  }
  const col = groundCol(ox, oy, oz);
  for (let r = 2.5; r <= FAN_R - 0.5; r += 2) {
    const n = Math.max(3, Math.round(r * FAN_HALF) + 1), rr = r;
    later((r - 2.5) * 0.012, () => {
      for (let j = 0; j < n; j++) {
        const an = yaw - FAN_HALF + (j / (n - 1)) * FAN_HALF * 2, dx = Math.sin(an), dz = Math.cos(an);
        explode(ox + dx * rr, oy + 0.35, oz + dz * rr, 2.4, 1.85 - rr * 0.03, { kind: 'hit', up: 2.8, down: 1.4, debris: 30, speed: 14, push: { x: dx, z: dz }, lift: 1.3, force: 10, self: false, dust: 5, src: { x: ox, z: oz } });
        spawnP(DUST, ox + dx * rr, oy + 0.4, oz + dz * rr, dx * 12, 2 + Math.random() * 3, dz * 12, 0.7, 0.5, 1.3, col);
      }
    });
  }
  shockwave(ox, oy + 0.5, oz, { r1: 16, dur: 0.45, color: 0xd4ecff });
  lightPulse(ox + hd.x * 4, oy + 1, oz + hd.z * 4, 6, 0x7fbfff);
  pushAround(ox + hd.x * 5, oy + 1, oz + hd.z * 5, 10, 22, false);
  if (!a) return;
  if (a.v === 'rift') crusherRift(ox, oy, oz, hd);
  if (a.v === 'quake') { const qx = ox + hd.x * 6, qz = oz + hd.z * 6; later(0.45, () => crusherQuake(qx, oy, qz, 6)); later(0.9, () => crusherQuake(qx, oy, qz, 9)); }
  if (a.tect) tectonic(ox, oy, oz, hd);
}
SK.crusher = (s, chest, dir, hd) => {
  const aura = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: 0x5aa8ff, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0 }));
  const gring = new THREE.Mesh(fxPlane, fxMat(0x7fbfff, ringTex, 0));
  gring.rotation.x = -Math.PI / 2;
  scene.add(aura, gring);
  sCharge(CR_CHARGE);
  startAct({ id: 'crusher', busy: true, moveMul: 0, hd: hd.clone(), v: skVar('crusher'), tect: skEvo('tectonic'), phase: 0, acc: 0, sndT: 0, n: 0, update(a, dt) {
    const k = Math.min(1, a.t / CR_CHARGE);
    aura.position.set(pl.pos.x, pl.visY + 1.1, pl.pos.z);
    aura.scale.setScalar(1.5 + k * 3 + Math.sin(a.t * 40) * 0.2);
    aura.material.opacity = a.phase ? Math.max(0.25, aura.material.opacity - dt * 2) : 0.3 + k * 0.6;
    gring.position.set(pl.pos.x, pl.pos.y + 0.08, pl.pos.z);
    gring.scale.setScalar((4.5 - k * 3) * 2);
    gring.material.opacity = a.phase ? 0 : k * 0.9;
    if (a.phase === 0) {
      const tp = tipPos();
      for (let j = 0; j < 4; j++) {
        _w.set(rnd(1), rnd(1), rnd(1)).normalize();
        const r = 2.5 + Math.random() * 1.5;
        spawnP(GLOW, tp.x + _w.x * r, tp.y + _w.y * r, tp.z + _w.z * r, -_w.x * r * 4, -_w.y * r * 4, -_w.z * r * 4, 0.22, 0.2, 0.05, [0.6, 0.85, 1]);
      }
      if (Math.random() < 0.6) spawnP(DUST, pl.pos.x + rnd(2), pl.pos.y + 0.1, pl.pos.z + rnd(2), 0, 2 + Math.random() * 2, 0, 0.6, 0.2, 0.4, groundCol(pl.pos.x, pl.pos.y, pl.pos.z));
      shake = Math.max(shake, k * 0.25);
      if (a.t >= CR_CHARGE) {
        // 번쩍! 임팩트 프레임과 함께 난무 시작
        a.phase = 1;
        impactFrame(0.07, '#cfe4ff'); hitstop = 0.08; zoomPunch = 0.12;
        sSonic(0.8);
        pillar(pl.pos.x, pl.pos.y - 0.5, pl.pos.z, { r: 1.4, h: 14, dur: 0.5, color: 0xa8d8ff });
        shockwave(pl.pos.x, pl.pos.y + 0.5, pl.pos.z, { r1: 9, dur: 0.3, color: 0x7fbfff });
      }
      return true;
    }
    if (a.phase === 1) {
      const ox = pl.pos.x, oy = pl.pos.y, oz = pl.pos.z, yaw = Math.atan2(a.hd.x, a.hd.z);
      a.acc += dt * 64;
      while (a.acc >= 1) {
        a.acc -= 1; a.n++;
        const p = crusherSlash(ox, oy, oz, yaw);
        if (a.n % 3 === 0) explode(p.x, p.y - 0.4, p.z, 2.1, 1.6, { kind: 'hit', up: 2.2, down: 1.6, debris: 14, speed: 10, force: 6, self: false, dust: 3, src: { x: ox, z: oz } });
        if (a.n % 2 === 0) sparkBurst(p.x, p.y, p.z, 6, 11);
        if (a.n % 4 === 0) { _w.set(rnd(1), rnd(0.4), rnd(1)).normalize(); speedLine(p.x, p.y, p.z, _w.clone(), 4 + Math.random() * 3, { dur: 0.14, w: 0.08 }); }
      }
      a.sndT -= dt;
      if (a.sndT <= 0) { a.sndT = 0.055; sSlash(); }
      shake = Math.max(shake, 0.55);
      if (a.t >= CR_CHARGE + CR_FLURRY) { a.phase = 2; crusherBlast(a.hd, a); }
      return true;
    }
    return a.t < CR_CHARGE + CR_FLURRY + 0.45;
  }, end() { scene.remove(aura, gring); aura.material.dispose(); gring.material.dispose(); },
  pose(Q, a) {
    if (a.phase === 0) {
      const k = Math.min(1, a.t / CR_CHARGE);
      Q.bry = 0.8 * k; Q.arx = -2.7; Q.wp = 1.7; Q.alx = -0.5; Q.alz = -0.5; Q.by = -0.18 * k; Q.brx = -0.15;
      Q.llx = 0.6; Q.lrx = -0.5; Q.bsy = 1 - 0.05 * k; Q.cape = 0.6 + Math.sin(a.t * 30) * 0.15;
    } else if (a.phase === 1) {
      // 눈에 안 보일 만큼 빠르게 좌우로 휘두름
      const w = Math.sin(a.t * 52);
      Q.bry = w * 1.2; Q.arx = -1.6 + Math.cos(a.t * 52) * 0.9; Q.wp = 1.6; Q.arz = 0.2; Q.alx = -0.4; Q.alz = -0.6;
      Q.by = -0.22; Q.brx = 0.3; Q.llx = 0.7; Q.lrx = -0.6; Q.cape = 1.5;
    } else {
      Q.bry = -0.35; Q.arx = -0.8; Q.wp = 2.0; Q.alx = 0.6; Q.alz = -0.6; Q.by = -0.3; Q.brx = 0.5;
      Q.llx = 0.9; Q.lrx = -0.7; Q.cape = 1.5;
    }
  } });
};
// 4. 유성돌격 (아래 SK.leap)
function slamImpact(x, y, z) {
  hitstop = 0.11; zoomPunch = 0.16;
  impactFrame(0.06, '#cfe4ff');
  pillar(x, y - 0.5, z, { r: 2.2, h: 16, dur: 0.5, color: 0xd4ecff });
  screenFlash(0.6, '#eef6ff');
  shake = Math.max(shake, 2.4);
  const col = groundCol(x, y, z);
  explode(x, y + 0.2, z, 5.4, 2.3, { up: 1.6, debris: 420, lift: 1.8, speed: 12, self: false, force: 22, noRing: true, fire: false, src: { x, z } });
  shockwave(x, y + 0.35, z, { r1: 17, dur: 0.55, color: 0x9fcfff });
  shockwave(x, y + 0.5, z, { r1: 8, dur: 0.2, opacity: 0.9, color: 0xd4ecff });
  windWall(x, y, z, { r0: 2, r1: 15, h: 3.6, dur: 0.6, opacity: 0.95, color: 0xb8dcff });
  windWall(x, y, z, { r0: 1, r1: 8, h: 7, dur: 0.35, opacity: 0.6, spin: 7, color: 0x8fbfff });
  dustRing(x, y, z, 150, 12, 26, col, 2);
  for (let k = 0; k < 30; k++) {
    const a = Math.random() * Math.PI * 2;
    _w.set(Math.cos(a), 0.15 + Math.random() * 0.25, Math.sin(a)).normalize();
    speedLine(x + _w.x * 2, y + 0.6 + Math.random(), z + _w.z * 2, _w, 3 + Math.random() * 3, { dur: 0.25, w: 0.09 });
  }
  groundWave(x, y, z, 15, 0.5, 1.0);
  pushAround(x, y, z, 18, 26, false);
  sSlam();
}
SK.leap = (s) => {
  const v = skVar('leap'), dfall = skEvo('dragonfall') && !!dragon;
  // 연속 도약 수: 두 번 도약 1, 용성 낙하(드래곤모드 중) 2 — 연쇄로 나간 도약은 남은 수를 이어받음
  const chainN = extraCast ? (extraCast.chain || 0) : dfall ? 2 : v === 'twin' ? 1 : 0;
  if (dfall) evoMoment('dragonfall');
  const tg = leapTarget();
  const sx = pl.pos.x, sy = pl.pos.y, sz = pl.pos.z;
  const apex = Math.max(sy, tg.y) + 12;
  if (Math.hypot(tg.x - sx, tg.z - sz) > 0.5) pl.yaw = Math.atan2(tg.x - sx, tg.z - sz);
  const T1 = 0.12, T2 = T1 + 0.34, T3 = T2 + 0.14;
  pl.vel.set(0, 0, 0);
  startAct({ id: 'leap', busy: true, scripted: true, moveMul: 0, snap: ['brx'], phase: 0, update(a) {
    if (a.phase === 0) {
      if (a.t >= T1) {
        a.phase = 1;
        dustRing(sx, sy, sz, 40, 6, 12, groundCol(sx, sy, sz), 0.6);
        shockwave(sx, sy + 0.15, sz, { r1: 5, dur: 0.3, opacity: 0.8 });
        windWall(sx, sy, sz, { r0: 0.6, r1: 3.5, h: 2.5, dur: 0.3, opacity: 0.6 });
        sWhoosh(1); shake = Math.max(shake, 0.4);
      }
      return true;
    }
    if (a.phase === 1) {
      const k = Math.min(1, (a.t - T1) / (T2 - T1)), e = 1 - (1 - k) ** 3;
      pl.pos.set(sx + (tg.x - sx) * 0.22 * e, sy + (apex - sy) * e, sz + (tg.z - sz) * 0.22 * e);
      if (k < 0.75) for (let j = 0; j < 2; j++) speedLine(pl.pos.x + rnd(0.9), pl.pos.y + 0.4 + rnd(1), pl.pos.z + rnd(0.9), Y_AXIS, 2.2 + Math.random() * 1.5, { dur: 0.16, opacity: 0.7 });
      if (k >= 1) a.phase = 2;
      return true;
    }
    if (a.phase === 2) {
      pl.pos.y = apex + Math.sin(Math.min(1, (a.t - T2) / (T3 - T2)) * Math.PI) * 0.35;
      if (a.t >= T3) {
        a.phase = 3; a.t3 = a.t;
        a.from = pl.pos.clone(); a.to = new V3(tg.x, tg.y, tg.z);
        a.dir = a.to.clone().sub(a.from).normalize();
        a.dur = Math.max(0.1, a.from.distanceTo(a.to) / 75);
        const c = a.from.clone(); c.y += 0.9;
        vaporCone(c, a.dir, { r: 3.6, len: 5, dur: 0.38 });
        shockwave(c.x, c.y, c.z, { dir: a.dir, r1: 6.5, dur: 0.32 });
        shockwave(c.x, c.y, c.z, { dir: a.dir, r1: 3.2, dur: 0.2, opacity: 0.9, color: 0x8fbfff });
        screenFlash(0.18); sSonic(1); shake = Math.max(shake, 0.6);
      }
      return true;
    }
    if (a.phase === 3) {
      const k = Math.min(1, (a.t - a.t3) / a.dur);
      pl.pos.lerpVectors(a.from, a.to, k * k);
      for (let j = 0; j < 4; j++) speedLine(pl.pos.x + rnd(1.4), pl.pos.y + 0.9 + rnd(1.4), pl.pos.z + rnd(1.4), a.dir, 3 + Math.random() * 3, { dur: 0.2 });
      for (let j = 0; j < 2; j++) spawnP(GLOW, pl.pos.x + rnd(0.4), pl.pos.y + 0.8 + rnd(0.4), pl.pos.z + rnd(0.4), -a.dir.x * 6, -a.dir.y * 6, -a.dir.z * 6, 0.3, 0.35, 0.08, [0.55, 0.8, 1]);
      if (k >= 1) {
        slamImpact(a.to.x, a.to.y, a.to.z);
        leapAfter(a.to, v, chainN, dfall);
        a.phase = 4; a.t4 = a.t; a.scripted = false;
        pl.vel.set(0, 0, 0); pl.onGround = false;
        unstick();
      }
      return true;
    }
    return a.t - a.t4 < 0.34;
  }, pose(Q, a) {
    const ph = a.phase, TAU = Math.PI * 2;
    if (ph === 0) {
      const k = Math.min(1, a.t / T1);
      Q.by = -0.28 * k; Q.bsy = 1 - 0.14 * k; Q.bsx = 1 + 0.08 * k; Q.brx = 0.35 * k;
      Q.arx = -0.3; Q.wp = 1.2; Q.alx = 0.6; Q.llx = 0.5; Q.lrx = -0.3; Q.cape = 0.3;
    } else if (ph === 1) {
      const k = Math.min(1, (a.t - T1) / (T2 - T1));
      Q.brx = TAU * (1 - (1 - k) ** 2); Q.llx = 1.3; Q.lrx = 1.1; Q.arx = -2.2; Q.wp = 1.5; Q.alx = -2.0;
      Q.bsy = 1.1; Q.bsx = 0.94; Q.cape = 1.4;
    } else if (ph === 2) {
      Q.brx = TAU - 0.3; Q.arx = -3.0; Q.wp = 1.9; Q.alx = -2.7; Q.alz = -0.3; Q.llx = 0.5; Q.lrx = -0.4; Q.cape = 0.8;
    } else if (ph === 3) {
      Q.brx = TAU + 0.75; Q.arx = -1.0; Q.wp = 2.1; Q.alx = -0.3; Q.alz = -0.9; Q.llx = -0.6; Q.lrx = -0.8;
      Q.bsy = 1.15; Q.bsx = 0.9; Q.cape = 1.6;
    } else {
      const k = Math.min(1, (a.t - a.t4) / 0.34), e = k < 0.6 ? 1 : 1 - (k - 0.6) / 0.4;
      Q.brx = TAU + 0.55 * e; Q.by = -0.38 * e; Q.bsy = 1 - 0.1 * e;
      Q.arx = -1.2 * e + Q.arx * (1 - e); Q.wp = 2.2 * e; Q.alx = 0.4 * e; Q.alz = -0.7 * e; Q.llx = 1.1 * e; Q.lrx = -0.9 * e;
    }
  } });
};
// 5. 드래곤모드: 빨라지고, 주변을 기로 끊임없이 공격 (초록빛, 얇게 파지직거리는 번개)
let dragon = null;
const DG = 0x5dff8a, DG_LT = 0xb8ffcf, DG_RGB = [0.45, 1, 0.6];
function setRigGlow(r, g, b) { if (rig && rig.mats) for (const m of rig.mats) m.emissive.setRGB(r, g, b); }
// 얇은 번개를 짧은 간격으로 여러 번 다시 그어 "파지직" 거리게 한다
function crackle(a, b, o = {}) {
  const n = o.n ?? 3, gap = o.gap ?? 0.035, col = o.color ?? DG;
  for (let i = 0; i < n; i++) later(i * gap, () => bolt(a, b, { w: (o.w ?? 0.035) * (0.7 + Math.random() * 0.6), depth: o.depth ?? 4, disp: o.disp ?? a.distanceTo(b) * 0.18, dur: o.dur ?? 0.08, color: col }));
}
// 얇은 번개 기둥: 가는 빛기둥(깜빡임) + 세로 번개 여러 줄
function crackPillar(x, y, z, h, n = 3, col = DG) {
  pillar(x, y, z, { r: 0.16, h, dur: 0.26, color: col, flicker: true });
  for (let i = 0; i < n; i++) later(i * 0.03, () => bolt(new V3(x + rnd(0.35), y + h, z + rnd(0.35)), new V3(x + rnd(0.25), y, z + rnd(0.25)), { w: 0.028 + Math.random() * 0.02, depth: 3, disp: 0.8, dur: 0.08, color: col }));
}
function endDragon() {
  if (!dragon) return;
  for (const m of [dragon.a1, dragon.a2]) { scene.remove(m); m.material.dispose(); }
  scene.remove(dragon.glow); dragon.glow.material.dispose();
  dragon = null;
  setRigGlow(0, 0, 0);
}
SK.dragon = () => {
  endDragon();
  const x = pl.pos.x, y = pl.pos.y, z = pl.pos.z;
  castAct('roar', 0.6);
  sRoar(); sSonic(1); sZap();
  impactFrame(0.06, '#d2ffdf');
  screenFlash(0.45, '#c8ffd8'); hitstop = 0.08; zoomPunch = Math.max(zoomPunch, 0.16); shake = Math.max(shake, 1.8);
  crackPillar(x, y - 0.3, z, 26, 6, DG);
  later(0.12, () => crackPillar(x, y - 0.3, z, 20, 4, DG_LT));
  for (let j = 0; j < 10; j++) {
    const an = j / 10 * Math.PI * 2, r = 4 + Math.random() * 4;
    crackle(new V3(x, y + 1.2, z), new V3(x + Math.sin(an) * r, y + 0.2, z + Math.cos(an) * r), { n: 2, w: 0.03 });
  }
  shockwave(x, y + 0.4, z, { r1: 16, dur: 0.55, color: DG });
  later(0.1, () => shockwave(x, y + 0.6, z, { r1: 10, dur: 0.4, color: DG_LT }));
  shockwave(x, y + 1, z, { r1: 6, dur: 0.3, color: DG_LT, dir: camera.getWorldDirection(new V3()).negate() });
  windWall(x, y, z, { r0: 1, r1: 11, h: 6, dur: 0.55, color: DG, spin: 6 });
  dustRing(x, y, z, 70, 9, 20, groundCol(x, y, z), 1);
  sparkBurst(x, y + 1, z, 40, 16, DG_RGB);
  for (let j = 0; j < 10; j++) {
    const an = j / 10 * Math.PI * 2, dx = Math.sin(an), dz = Math.cos(an);
    explode(x + dx * 2.6, y + 0.6, z + dz * 2.6, 1.9, 1.4, { kind: 'hit', ...MELEE, debris: 12, speed: 10, push: { x: dx, z: dz }, self: false, dust: 2, src: { x, z } });
  }
  pushAround(x, y, z, 10, 14, false);
  const mk = (color, op) => { const m = new THREE.Mesh(fxCyl, fxMat(color, streakTex, op)); scene.add(m); return m; };
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: 0x3dff7a, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0 }));
  scene.add(glow);
  dragon = { t: 0, dur: 7, acc: 0, pulse: 1, a1: mk(DG, 0), a2: mk(DG_LT, 0), glow };
};
// 기 한 방: 몸에서 뻗은 가는 번개가 파지직 꽂히며 터진다
function kiStrike() {
  const cx = pl.pos.x, cy = pl.pos.y, cz = pl.pos.z;
  const an = Math.random() * Math.PI * 2, d = 2.5 + Math.random() * 4.5;
  const x = cx + Math.sin(an) * d, z = cz + Math.cos(an) * d;
  let y = topY(Math.floor(x), Math.floor(z));
  if (y > cy + 5) y = cy + 1 + Math.random() * 3;
  if (y < cy - 5) y = cy;
  crackle(new V3(cx, cy + 1.3, cz), new V3(x, y + 0.3, z), { n: 2, w: 0.04, disp: 1.1, gap: 0.045 });
  crackPillar(x, y - 0.2, z, 5 + Math.random() * 2, 2);
  explode(x, y + 0.3, z, 2.2, 1.6, { kind: 'hit', up: 2.2, down: 1.4, debris: 26, speed: 11, force: 6, self: false, dust: 5, src: { x: cx, z: cz } });
  shockwave(x, y + 0.35, z, { r1: 4.5, dur: 0.24, color: DG, opacity: 0.9 });
  sparkBurst(x, y + 0.5, z, 12, 9, DG_RGB);
}
function updateDragon(dt) {
  if (!dragon) return;
  const D = dragon;
  D.t += dt;
  const fade = Math.min(1, D.t / 0.2, Math.max(0, (D.dur - D.t) / 0.5));
  const px = pl.pos.x, py = pl.visY, pz = pl.pos.z;
  D.a1.position.set(px, py + 1.3, pz); D.a1.scale.set(1.05, 3.0, 1.05); D.a1.rotation.y += dt * 9;
  D.a1.material.opacity = 0.6 * fade * (0.7 + Math.random() * 0.3);
  D.a2.position.set(px, py + 1.7, pz); D.a2.scale.set(0.75, 3.8, 0.75); D.a2.rotation.y -= dt * 13;
  D.a2.material.opacity = 0.4 * fade;
  D.glow.position.set(px, py + 1.1, pz); D.glow.scale.setScalar(4 + Math.sin(D.t * 18) * 0.4);
  D.glow.material.opacity = 0.5 * fade;
  const gl = (0.32 + Math.sin(D.t * 14) * 0.1) * fade;
  setRigGlow(gl * 0.2, gl, gl * 0.4);
  // 몸을 휘감아 오르는 초록 기운 나선 (용)
  for (let j = 0; j < 2; j++) {
    const an = D.t * 11 + j * Math.PI, hh = (D.t * 3 + j * 0.5) % 2.6;
    spawnP(GLOW, px + Math.cos(an) * 0.95, py + 0.1 + hh, pz + Math.sin(an) * 0.95, -Math.sin(an) * 3, 2.5, Math.cos(an) * 3, 0.4, 0.22, 0.05, DG_RGB);
  }
  // 몸 주변에서 튀는 작은 스파크 번개
  if (Math.random() < 0.35 * fade) {
    const a = new V3(px + rnd(0.5), py + 0.4 + Math.random() * 1.6, pz + rnd(0.5));
    bolt(a, a.clone().add(new V3(rnd(1.4), rnd(1.2), rnd(1.4))), { w: 0.022, depth: 2, disp: 0.4, dur: 0.06, color: DG });
  }
  const sp = Math.hypot(pl.vel.x, pl.vel.z);
  if (sp > 4) {
    const dir = new V3(pl.vel.x / sp, 0, pl.vel.z / sp);
    for (let j = 0; j < 2; j++) speedLine(px - dir.x * 0.8 + rnd(0.6), py + 0.3 + Math.random() * 1.8, pz - dir.z * 0.8 + rnd(0.6), dir, 2 + Math.random() * 2, { dur: 0.16, color: 0xa8ffc4, opacity: 0.85, w: 0.05 });
    if (pl.onGround && Math.random() < 0.5) spawnP(GLOW, px - dir.x * 0.6, py + 0.15, pz - dir.z * 0.6, -dir.x * 2, 1, -dir.z * 2, 0.35, 0.2, 0.05, DG_RGB);
  }
  D.acc += dt;
  while (D.acc >= 0.14) { D.acc -= 0.14; kiStrike(); }
  // 1초마다 기의 파동: 사방으로 가는 번개가 뻗는다
  D.pulse -= dt;
  if (D.pulse <= 0 && D.t < D.dur - 0.3) {
    D.pulse = 1;
    const y = pl.pos.y;
    shockwave(px, y + 0.5, pz, { r1: 10, dur: 0.35, color: DG });
    windWall(px, y, pz, { r0: 1, r1: 6, h: 3, dur: 0.35, color: DG, spin: 8 });
    for (let j = 0; j < 8; j++) {
      const an = j / 8 * Math.PI * 2 + D.t, dx = Math.sin(an), dz = Math.cos(an);
      crackle(new V3(px, y + 1.2, pz), new V3(px + dx * 4.5, y + 0.3, pz + dz * 4.5), { n: 1, w: 0.03, depth: 3 });
      explode(px + dx * 2.8, y + 0.6, pz + dz * 2.8, 1.8, 1.4, { kind: 'hit', ...MELEE, debris: 10, speed: 10, push: { x: dx, z: dz }, self: false, dust: 2, src: { x: px, z: pz } });
    }
    sZap();
    shake = Math.max(shake, 0.5); zoomPunch = Math.max(zoomPunch, 0.04);
  }
  if (D.t >= D.dur) {
    const y = pl.pos.y;
    endDragon();
    shockwave(px, y + 0.5, pz, { r1: 7, dur: 0.3, color: DG });
  }
}

// ---------- 전사: 블러디 크래셔 ----------
const BLOOD = [0xff1a2e, 0xff3348, 0xf0102a, 0xff5560];
const BC_CHARGE = 1.3, BC_FLURRY = 1.7, BC_R = 18;
function bloodSlash(ox, oy, oz) {
  // 캐릭터를 축으로 사방팔방 휘두르는 붉은 검 궤적
  const color = BLOOD[(Math.random() * BLOOD.length) | 0];
  const mid = Math.random() * Math.PI * 2, r = 2 + Math.sqrt(Math.random()) * (BC_R - 2.5);
  const y = oy + 1.2 + Math.random() * 4.0, span = (2 + Math.random() * 1.8) * (Math.random() < 0.5 ? -1 : 1);
  damageArc(ox, y, oz, r, mid, span, 0.8, { gap: 0.07 });
  carveArc(ox, y, oz, r, mid, span, 1.7, { hh: 1.0, debris: 5 });
  swordTrail(ox, y, oz, r, mid, span, { tilt: rnd(1.25), minY: oy + 0.6, w: 0.2 + Math.random() * 0.22, color, solid: true, core: 0xffe4e4, dur: 0.26 + Math.random() * 0.12, draw: 0.07 });
  return { x: ox + Math.sin(mid) * r, y, z: oz + Math.cos(mid) * r };
}
function bloodBlast(ox, oy, oz) {
  impactFrame(0.09, '#ffd6d6'); hitstop = 0.16; zoomPunch = 0.25; shake = Math.max(shake, 3.2);
  sSlam(); sZap(); sSonic(1); sBoom(1, 1);
  // 마무리: 캐릭터를 축으로 원 전체를 휩쓰는 거대한 붉은 검 궤적
  for (let i = 0; i < 8; i++) later(i * 0.04, () => {
    const R = BC_R * (0.4 + i / 7 * 0.6);
    const by = oy + 1.6 + Math.random() * 2.4, bm = Math.random() * Math.PI * 2, bs = (Math.PI * 1.6 + Math.random() * 0.8) * (i % 2 ? 1 : -1);
    damageArc(ox, by, oz, R, bm, bs, 2.6, { gap: 0 });
    carveArc(ox, by, oz, R, bm, bs, 2.1, { hh: 1.4, debris: 30 });
    swordTrail(ox, by, oz, R, bm, bs,
      { tilt: rnd(0.3), minY: oy + 0.6, w: 0.75, color: BLOOD[i % 4], solid: true, core: 0xffe4e4, dur: 0.6, draw: 0.12 });
  });
  for (let r = 2.5; r <= BC_R; r += 2.2) {
    const n = Math.max(4, Math.round(Math.PI * 2 * r / 2.5)), rr = r;
    later(rr * 0.014, () => {
      for (let j = 0; j < n; j++) {
        const an = j / n * Math.PI * 2 + rnd(0.1), dx = Math.sin(an), dz = Math.cos(an);
        explode(ox + dx * rr, oy + 0.35, oz + dz * rr, 2.6, 1.95 - rr * 0.02, { kind: 'hit', up: 2.8, down: 1.4, debris: 9, speed: 14, push: { x: dx, z: dz }, lift: 1.3, force: 10, self: false, dust: 1, src: { x: ox, z: oz } });
      }
    });
  }
  pillar(ox, oy - 0.5, oz, { r: 3.2, h: 34, dur: 0.7, color: 0xff3a4a });
  pillar(ox, oy - 0.5, oz, { r: 1.3, h: 40, dur: 0.5, color: 0xffffff });
  for (let j = 0; j < 10; j++) {
    const an = j / 10 * Math.PI * 2, d = BC_R * 0.6;
    pillar(ox + Math.sin(an) * d, oy - 0.5, oz + Math.cos(an) * d, { r: 0.7, h: 12, dur: 0.45, color: 0xff6070 });
  }
  shockwave(ox, oy + 0.4, oz, { r1: BC_R * 2.4, dur: 0.65, color: 0xff3a4a });
  later(0.08, () => shockwave(ox, oy + 0.7, oz, { r1: BC_R * 1.2, dur: 0.4, color: 0xffffff }));
  windWall(ox, oy, oz, { r0: 3, r1: BC_R * 1.6, h: 6, dur: 0.7, color: 0xff5060, spin: 5 });
  dustRing(ox, oy, oz, 180, 14, 30, groundCol(ox, oy, oz), 3);
  lightPulse(ox, oy + 2, oz, BC_R, 0xff3040, 260);
  groundWave(ox, oy, oz, BC_R * 1.3, 0.6, 1.1);
  pushAround(ox, oy + 1, oz, BC_R * 1.4, 30, false);
  screenFlash(0.3, '#ffb0b0');
  later(0.5, () => ultDimSet(0));
}
SK.bloody = (s, chest, dir, hd) => {
  ultDimSet(0.65);
  sUltCharge(BC_CHARGE);
  const aura = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: 0xff2a3a, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0 }));
  const gring = new THREE.Mesh(fxPlane, fxMat(0xff3a4a, ringTex, 0));
  gring.rotation.x = -Math.PI / 2;
  scene.add(aura, gring);
  const ox = pl.pos.x, oy = pl.pos.y, oz = pl.pos.z;
  runeCircle(ox, oy + 0.1, oz, Y_AXIS, 6, 0xff3040, BC_CHARGE + 0.2);
  startAct({ id: 'bloody', busy: true, moveMul: 0, phase: 0, acc: 0, sndT: 0, n: 0, update(a, dt) {
    const k = Math.min(1, a.t / BC_CHARGE);
    aura.position.set(pl.pos.x, pl.visY + 1.1, pl.pos.z);
    aura.scale.setScalar(2 + k * 5 + Math.sin(a.t * 40) * 0.3);
    aura.material.opacity = a.phase ? Math.max(0.3, aura.material.opacity - dt * 1.5) : 0.3 + k * 0.6;
    gring.position.set(pl.pos.x, pl.pos.y + 0.08, pl.pos.z);
    gring.scale.setScalar((BC_R - k * (BC_R - 2)) * 2);
    gring.material.opacity = a.phase ? 0 : k * 0.9;
    if (a.phase === 0) {
      // 기를 끌어모은다: 붉은 빛이 몸으로 빨려들고, 몸 주위로 붉은 스파크가 튄다
      const c = new V3(pl.pos.x, pl.pos.y + 1.1, pl.pos.z);
      for (let j = 0; j < 6; j++) {
        _w.set(rnd(1), rnd(0.7), rnd(1)).normalize();
        const r = 4 + Math.random() * 4;
        spawnP(GLOW, c.x + _w.x * r, c.y + _w.y * r, c.z + _w.z * r, -_w.x * r * 3, -_w.y * r * 3, -_w.z * r * 3, 0.32, 0.24, 0.05, [1, 0.25, 0.3]);
      }
      if (Math.random() < 0.15 + k * 0.4) {
        _w.set(rnd(1), Math.random() * 0.7, rnd(1)).normalize();
        bolt(c.clone().addScaledVector(_w, 0.7), c.clone().addScaledVector(_w, 2 + Math.random() * 2.5), { w: 0.05, depth: 3, dur: 0.12, color: 0xff3040 });
      }
      if (Math.random() < 0.7) spawnP(DUST, pl.pos.x + rnd(3), pl.pos.y + 0.1, pl.pos.z + rnd(3), 0, 2 + Math.random() * 3, 0, 0.7, 0.2, 0.5, groundCol(pl.pos.x, pl.pos.y, pl.pos.z));
      shake = Math.max(shake, 0.1 + k * 0.45);
      if (a.t >= BC_CHARGE) {
        a.phase = 1;
        impactFrame(0.07, '#ffd6d6'); hitstop = 0.1; zoomPunch = 0.14;
        sSonic(1);
        pillar(pl.pos.x, pl.pos.y - 0.5, pl.pos.z, { r: 1.8, h: 20, dur: 0.5, color: 0xff4050 });
        shockwave(pl.pos.x, pl.pos.y + 0.5, pl.pos.z, { r1: BC_R, dur: 0.35, color: 0xff3a4a });
      }
      return true;
    }
    if (a.phase === 1) {
      // 사방팔방 붉은 검기 방출 (몸은 팽이처럼 돈다)
      pl.yaw += dt * 22;
      a.acc += dt * 80;
      while (a.acc >= 1) {
        a.acc -= 1; a.n++;
        const p = bloodSlash(pl.pos.x, pl.pos.y, pl.pos.z);
        if (p && a.n % 2 === 0) explode(p.x, p.y - 0.5, p.z, 2.3, 1.7, { kind: 'hit', up: 2.2, down: 1.6, debris: 8, speed: 10, force: 6, self: false, dust: 2, src: { x: pl.pos.x, z: pl.pos.z } });
        if (p && a.n % 3 === 0) sparkBurst(p.x, p.y, p.z, 5, 11, [1, 0.35, 0.35]);
      }
      a.sndT -= dt;
      if (a.sndT <= 0) { a.sndT = 0.05; sSlash(); }
      shake = Math.max(shake, 0.7);
      if (a.t >= BC_CHARGE + BC_FLURRY) { a.phase = 2; bloodBlast(pl.pos.x, pl.pos.y, pl.pos.z); }
      return true;
    }
    return a.t < BC_CHARGE + BC_FLURRY + 0.6;
  }, end() { scene.remove(aura, gring); aura.material.dispose(); gring.material.dispose(); },
  pose(Q, a) {
    if (a.phase === 0) {
      const k = Math.min(1, a.t / BC_CHARGE);
      Q.bry = 0.9 * k; Q.arx = -2.8; Q.wp = 1.7; Q.alx = -0.5; Q.alz = -0.7; Q.by = -0.22 * k; Q.brx = -0.2;
      Q.llx = 0.7; Q.lrx = -0.6; Q.bsy = 1 - 0.06 * k; Q.cape = 0.8 + Math.sin(a.t * 30) * 0.2;
    } else if (a.phase === 1) {
      Q.arx = -1.6 + Math.cos(a.t * 52) * 0.9; Q.wp = 1.6; Q.arz = 0.5; Q.alx = -0.4; Q.alz = -1.0;
      Q.by = -0.22; Q.brx = 0.25; Q.llx = 0.7; Q.lrx = -0.6; Q.cape = 1.6;
    } else {
      Q.arx = -0.6; Q.wp = 2.0; Q.alx = 0.6; Q.alz = -0.8; Q.by = -0.32; Q.brx = 0.55; Q.llx = 0.9; Q.lrx = -0.7; Q.cape = 1.6;
    }
  } });
};

// ================= 직업 등록 =================
// ---------- 판 안 변형 · 진화 (game/cards.js) ----------
// 폭쇄검: 베기가 닿은 자리가 차례로 터진다
function bombBurst(pts) {
  pts.forEach((p, i) => later(0.06 + i * 0.035, () => {
    explode(p.x, p.y, p.z, 2.4, 1.7, { debris: 40, up: 1.4, speed: 13, self: false, force: 9, dust: 2, src: { x: p.x, z: p.z } });
    sparkBurst(p.x, p.y + 0.5, p.z, 8, 12);
    if (i % 4 === 0) { lightPulse(p.x, p.y, p.z, 4, 0xff8a3a); sBoom(2.4, 0.5); }
  }));
}
function bombRing(x, y, z) {
  const pts = [];
  for (let j = 0; j < 12; j++) { const an = Math.random() * Math.PI * 2, r = (3 + Math.random() * 5) * SKL; pts.push({ x: x + Math.sin(an) * r, y: y + 0.8, z: z + Math.cos(an) * r }); }
  bombBurst(pts);
}
function bombPath(a, b) {
  const L = a.distanceTo(b), n = Math.max(2, Math.round(L / 2.2)), pts = [];
  for (let k = 0; k <= n; k++) { const f = k / n; pts.push({ x: a.x + (b.x - a.x) * f, y: a.y + 1, z: a.z + (b.z - a.z) * f }); }
  bombBurst(pts);
}
// 크래셔 변형 「대지 균열」: 마무리 뒤 앞으로 일직선 균열이 뻗으며 차례로 터진다
function crusherRift(ox, oy, oz, hd) {
  for (let i = 0; i < 11; i++) later(0.05 + 0.045 * i, () => {
    const d = FAN_R * SKL * 0.8 + i * 2.3, x = ox + hd.x * d, z = oz + hd.z * d, y = standY(x, z, oy);
    explode(x, y + 0.3, z, 2.5, 2.0, { kind: 'hit', up: 2.4, down: 2.4, debris: 36, speed: 12, lift: 1.5, force: 9, self: false, fire: false, dust: 3, src: { x: ox, z: oz } });
    pillar(x, y - 0.5, z, { r: 0.8, h: 7, dur: 0.3, color: 0xa8d8ff });
    if (i % 3 === 0) { sSlam(); shake = Math.max(shake, 0.9); }
  });
}
// 크래셔 변형 「여진」: 같은 자리에 점점 커지는 여진
function crusherQuake(x, oy, z, R) {
  const y = standY(x, z, oy);
  shockwave(x, y + 0.4, z, { r1: R * 1.6, dur: 0.4, color: 0x9fcfff });
  groundWave(x, y, z, R * 1.4, 0.45, 0.9);
  explode(x, y + 0.3, z, R * 0.42, 1.8, { kind: 'hit', up: 1.6, down: 1.6, debris: 80, speed: 12, lift: 1.6, force: 12, self: false, fire: false, src: { x, z } });
  for (let j = 0; j < 10; j++) {
    const an = j / 10 * Math.PI * 2, dx = Math.sin(an), dz = Math.cos(an), r = R * 0.8;
    explode(x + dx * r, y + 0.3, z + dz * r, 2.2, 1.6, { kind: 'hit', up: 2, down: 1.6, debris: 22, speed: 12, push: { x: dx, z: dz }, force: 9, self: false, fire: false, dust: 2, src: { x, z } });
  }
  dustRing(x, y, z, 60, 8, 18, groundCol(x, y, z), 1.5);
  pushAround(x, y, z, R * 1.5, 18, false);
  shake = Math.max(shake, 1.2); sSlam();
}
// 진화 「지각 변동」: 땅이 길게 쩍 갈라지며 깊이 꺼진다 (땅 깊이 제한을 잠깐 풀어 줌)
function tectonic(ox, oy, oz, hd) {
  evoMoment('tectonic');
  const px = -hd.z, pz = hd.x;
  const crack = (sx, sz, dx, dz, L0, L1, w0, delay) => {
    for (let d = L0, i = 0; d <= L1; d += 2, i++) later(delay + Math.abs(d) * 0.022, () => {
      const wob = Math.sin(d * 0.7) * 0.7, x = sx + dx * d - dz * wob, z = sz + dz * d + dx * wob, y = standY(x, z, oy);
      digDeep = 9;
      explode(x, y + 0.5, z, w0, 2.6, { kind: 'hit', up: 2.2, down: 3.2, debris: 9, speed: 10, lift: 1.4, force: 6, self: false, fire: false, dust: 2, src: { x, z } });
      digDeep = 0;
      if (i % 2 === 0) pillar(x, y - 6, z, { r: 0.9, h: 13, dur: 0.45, color: 0xffa060 });
      if (i % 5 === 0) { shake = Math.max(shake, 1.8); sSlam(); }
    });
  };
  crack(ox, oz, hd.x, hd.z, -10, 34, 2.5, 0.12);
  // 곁가지 균열
  for (let b = 0; b < 3; b++) {
    const d = 5 + b * 10, sg = b % 2 ? 1 : -1, an = 0.9 * sg, c = Math.cos(an), sn = Math.sin(an);
    crack(ox + hd.x * d, oz + hd.z * d, hd.x * c + hd.z * sn, -hd.x * sn + hd.z * c, 2, 8, 1.7, 0.3 + d * 0.022);
  }
  later(0.12, () => { screenFlash(0.35, '#ffcf8a'); impactFrame(0.06, '#ffe2b8'); lightPulse(ox, oy, oz, 9, 0xffa060); groundWave(ox, oy, oz, 22, 0.7, 1.2); });
}
// 유성돌격 뒤: 충격파 고리 · 연속 도약 · 용성 낙하
function leapRing(p, r, n) {
  shockwave(p.x, p.y + 0.4, p.z, { r1: (r + 3) * 1, dur: 0.32, color: 0x9fcfff });
  for (let j = 0; j < n; j++) {
    const an = j / n * Math.PI * 2, dx = Math.sin(an), dz = Math.cos(an), x = p.x + dx * r * SKL, z = p.z + dz * r * SKL, y = standY(x, z, p.y);
    explode(x, y + 0.3, z, 2.3, 1.8, { kind: 'hit', up: 2, down: 1.6, debris: 22, speed: 12, push: { x: dx, z: dz }, force: 9, self: false, fire: false, dust: 2, src: p });
  }
  sSlam(); shake = Math.max(shake, 1);
}
function leapAfter(p, v, chainN, dfall) {
  if (v === 'ring') { later(0.2, () => leapRing(p, 7, 14)); later(0.42, () => leapRing(p, 11, 20)); }
  if (dfall) {
    shockwave(p.x, p.y + 0.4, p.z, { r1: 14, dur: 0.4, color: DG });
    pillar(p.x, p.y - 0.5, p.z, { r: 2.6, h: 18, dur: 0.5, color: DG_LT });
    for (let j = 0; j < 6; j++) { const an = j / 6 * Math.PI * 2; crackle(new V3(p.x, p.y + 0.5, p.z), new V3(p.x + Math.sin(an) * 9, p.y + 0.3, p.z + Math.cos(an) * 9), { color: DG }); }
  }
  if (chainN > 0) BT.extraQ.push({ id: 'leap', t: 0.05, chain: chainN - 1, aimFn: () => {
    const e = nearestEnemy(pl.pos, 24);
    return e ? e.pos : new V3(pl.pos.x + Math.sin(pl.yaw) * 12, pl.pos.y, pl.pos.z + Math.cos(pl.yaw) * 12);
  } });
}
defineVariants('mega', [
  { k: 'whirl', name: '대회전', desc: '돌진하지 않고 제자리에서 크게 두 바퀴 돌며 벱니다 (범위 +40%)' },
  { k: 'chain', name: '연쇄 돌진', desc: '베고 나면 가까운 적에게 두 번 더 돌진해요' },
]);
defineVariants('wind', [
  { k: 'storm', name: '폭풍 연사', desc: '검기 다섯 장이 부채꼴로 퍼져 나가요' },
  { k: 'giant', name: '거대 검기', desc: '한 장이 거대해져요. 느리지만 더 넓게, 세게, 멀리' },
]);
defineVariants('crusher', [
  { k: 'rift', name: '대지 균열', desc: '마무리 뒤 앞으로 일직선 균열이 뻗으며 차례로 터져요' },
  { k: 'quake', name: '여진', desc: '마무리 뒤 같은 자리에 여진이 두 번, 점점 크게 터져요' },
]);
defineVariants('leap', [
  { k: 'ring', name: '충격파 고리', desc: '착지 뒤 충격파 고리가 두 번 퍼지며 주변을 부숴요' },
  { k: 'twin', name: '두 번 도약', desc: '착지하면 곧바로 한 번 더 뛰어올라 가까운 적에게 내리꽂혀요' },
]);
defineEvo({ k: 'bombblade', skill: 'mega', name: '폭쇄검', needPas: 'boom', needText: '처치 시 폭발', desc: '베기가 닿은 자리가 줄줄이 연쇄 폭발해요' });
defineEvo({ k: 'tectonic', skill: 'crusher', name: '지각 변동', needPas: 'hp', needText: '최대 체력', desc: '마무리와 함께 땅이 길게 쩍 갈라지며 깊이 꺼져요' });
defineEvo({ k: 'dragonfall', skill: 'leap', name: '용성 낙하', needSkill: 'dragon', needText: '드래곤모드 해금', desc: '드래곤모드 중 유성돌격이 적을 찾아 연속 3번 내리꽂혀요' });

defineClass('warrior', {
  name: '전사',
  desc: '하늘로 솟구쳐 땅을 내리찍는 근접 파괴자',
  icon: '<path d="M20 3 L10 13" stroke-width="3.2" stroke-linecap="round"/><path d="M7 10 L14 17 M9 15 L4 20" stroke-width="2.6" stroke-linecap="round"/>',
  order: 0,
  look: { shirt: 0xb8342a, pants: 0x3a3f4a, boots: 0x4a3426, belt: 0x6b4a2a },
  skills: [
    { id: 'mega', lv: 1, name: '메가블레이드', tip: '메가블레이드 — 커서 쪽으로 순식간에 돌진해 지나간 자리와 주변을 벱니다', cd: 0.9, aim: 'leap', R: 4.2, range: 11 },
    { id: 'wind', lv: 5, proj: true, name: '윈드 블레이드', tip: '윈드 블레이드 — 바람을 일으켜 앞을 가르는 검기를 날립니다', cd: 0.45, aim: 'none' },
    { id: 'crusher', lv: 3, name: '크래셔', tip: '크래셔 — 기를 모았다가 앞쪽 부채꼴에 검기를 난무시킵니다', cd: 3.0, aim: 'none' },
    { id: 'leap', lv: 10, name: '유성돌격', tip: '유성돌격 — 하늘로 솟구쳤다가 유성처럼 내리꽂힙니다', cd: 1.5, aim: 'leap', R: 5.4 },
    { id: 'dragon', lv: 15, name: '드래곤모드', tip: '드래곤모드 — 7초간 빨라지고 주변을 기로 끊임없이 공격합니다', cd: 12, aim: 'none', lock: 0.6 },
    { id: 'bloody', lv: 20, name: '블러디 크래셔', tip: '진필살기 블러디 크래셔 — 기를 끌어모아 사방팔방 붉은 검기를 방출합니다', cd: 15, aim: 'self', R: 18, lock: 0.5, ult: true },
    { id: 'radiant', lv: 25, name: '천단', tip: '각성기 천단 — 기를 모아 빛의 거대검을 빚어내고, 번쩍이는 순간 커서 쪽으로 내리쳐 앞을 통째로 날려 버립니다', cd: 30, aim: 'none', lock: 0.5, awk: true }
  ],
  // 기본 공격 (좌클릭). 다음 공격까지 기다릴 시간(초)을 돌려준다
  basic: (hd) => {
    comboN = comboT > 0 ? (comboN + 1) % 3 : 0;
    const n = comboN, heavy = n === 2, flip = n === 1;
    sWhoosh(heavy ? 0.9 : 0.6);
    startAct({ id: 'basic', dur: heavy ? 0.34 : 0.24, busy: true, moveMul: 0.35, flip: !flip, hd: hd.clone(), update(a) {
      if (!a.hit && a.t > (heavy ? 0.12 : 0.06)) {
        a.hit = true;
        const x = pl.pos.x + a.hd.x * 1.6, z = pl.pos.z + a.hd.z * 1.6, y = pl.pos.y;
        sSlash();
        if (heavy) {
          slashFx(pl.pos.x, y + 1.1, pl.pos.z, pl.yaw, { tilt: Math.PI / 2 - 0.15, scale: 1.4, color: 0x8fc8ff, dur: 0.24 });
          explode(x, y + 0.6, z, 2.4, 1.6, { kind: 'hit', ...MELEE, debris: 24, speed: 11, push: { x: a.hd.x, z: a.hd.z }, force: 7, self: false, dust: 6, src: pl.pos });
          shockwave(x, y + 0.3, z, { r1: 4.5, dur: 0.24, color: 0x8fc8ff });
          sparkBurst(x, y + 1, z, 10, 10, [0.6, 0.85, 1]);
          hitstop = 0.04; shake = Math.max(shake, 0.45); zoomPunch = Math.max(zoomPunch, 0.03);
        } else {
          slashFx(pl.pos.x, y + 1.0, pl.pos.z, pl.yaw, { flip: a.flip, tilt: a.flip ? -0.25 : 0.25, color: 0xcfe6ff, scale: 1.05 });
          explode(x, y + 0.9, z, 1.8, 1.4, { kind: 'hit', ...MELEE, debris: 14, speed: 9, push: { x: a.hd.x, z: a.hd.z }, force: 5, self: false, dust: 3, src: pl.pos });
          shake = Math.max(shake, 0.18);
        }
      }
      return a.t < a.dur;
    }, pose: heavy ? (Q, a) => {
      const k = a.t / a.dur, sw = k < 0.35 ? k / 0.35 : 1;
      Q.arx = -2.9 + sw * 2.4; Q.wp = 1.5; Q.alx = -0.4; Q.brx = -0.15 + sw * 0.55; Q.by = -0.15 * sw; Q.llx = 0.6; Q.lrx = -0.5; Q.cape = 1.2;
    } : slashPose });
    comboT = 0.75;
    return heavy ? 0.36 : 0.26;
  },
  // 몸에 붙는 장비·무기. 망토(cape)·빛(glow)·총(guns)이 있으면 돌려준다
  gear({ root, hips, torsoG, headG, armL, armR, legL, legR, hand, tip, L }) {
    let cape = null, glow = null, guns = null;
    part(torsoG, 0.66, 0.42, 0.08, STEEL, 0, 0.44, 0.2);                       // 흉갑
    part(armL, 0.3, 0.18, 0.44, STEEL, 0, 0, 0); part(armR, 0.3, 0.18, 0.44, STEEL, 0, 0, 0);
    part(headG, 0.54, 0.2, 0.54, STEEL, 0, 0.4, 0);                             // 투구
    for (const sx of [-0.27, 0.27]) part(headG, 0.06, 0.26, 0.5, STEEL, sx, 0.2, -0.02);
    part(headG, 0.08, 0.2, 0.46, 0xd9302a, 0, 0.58, -0.04);                     // 깃털
    cape = grp(torsoG, 0, 0.64, -0.22);
    part(cape, 0.58, 0.98, 0.05, 0xa81f2a, 0, -0.49, 0);
    part(hand, 0.09, 0.09, 0.3, 0x5a3a22, 0, 0, 0.02);                          // 대검
    part(hand, 0.12, 0.12, 0.12, GOLDC, 0, 0, -0.16);
    part(hand, 0.46, 0.09, 0.1, GOLDC, 0, 0, 0.2);
    part(hand, 0.18, 0.06, 1.25, 0xe3e9f0, 0, 0, 0.88);
    part(hand, 0.06, 0.07, 1.15, 0x9aa6b4, 0, 0, 0.86);
    tip.position.set(0, 0, 1.5);
    return { cape, glow, guns };
  },
  // 서 있을 때 무기 드는 자세
  hold(P) {
    P.arx = -0.45 + P.arx * 0.3; P.arz = 0.12;
  },
});
BASIC.warrior = CLASSES.warrior.basic;
