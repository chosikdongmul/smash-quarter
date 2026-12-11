'use strict';
// 모바일(터치) 조작
// - 왼쪽 아무 데나 누르면 그 자리에 이동 스틱이 생긴다
// - 기술 패드: 누른 채 끌면 그 방향·거리로 조준 → 떼면 시전. 그냥 톡 치면 가까운 적을 자동 조준
//   (선 긋기·충전 기술은 누르고 있는 동안 그리거나 충전)
// - 공격(가까운 적 자동 조준) · 점프 · 대시 · 시점 회전 버튼
// 터치 화면이면 자동으로 켜진다. 주소 끝에 ?touch=1 을 붙이면 PC에서도 켤 수 있다
const touchMove = { x: 0, y: 0 };
const TP = { pad: null, padVec: { x: 0, y: 0 }, padHold: 0, atk: false, face: { x: 0, z: 1 } };
const PAD_R = 70;   // 패드를 이만큼(px) 끌면 최대 사거리

function initTouch() {
  const forced = /[?&]touch=1/.test(location.search);
  if (!forced && !matchMedia('(pointer: coarse)').matches) return;
  touchMode = true;
  document.body.classList.add('touch');
  setView('quarter');
  for (const b of document.querySelectorAll('#start .view[data-v=tps]')) b.hidden = true;

  const L = document.createElement('div');
  L.id = 'touch';
  L.innerHTML = '<div class="zl"></div><div class="stick"><div class="knob"></div></div>' +
    '<button type="button" class="tb pad" aria-label="기술"></button>' +
    '<button type="button" class="tb atk">공격</button>' +
    '<button type="button" class="tb jump">점프</button>' +
    '<button type="button" class="tb dash">대시</button>' +
    '<button type="button" class="tb rotl" aria-label="시점 왼쪽으로">⟲</button>' +
    '<button type="button" class="tb rotr" aria-label="시점 오른쪽으로">⟳</button>';
  // #top·#hotbar 보다 아래에 깔리도록 그 앞에 넣는다 (z-index 없이 문서 순서로 겹침)
  document.body.insertBefore(L, document.getElementById('top'));
  const $ = s => L.querySelector(s);
  const stick = $('.stick'), knob = $('.knob'), pad = $('.pad');
  const live = () => started && !pickerOpen;
  // 이 층에서 일어난 터치는 PC용 마우스 처리(창 전체 리스너)로 새지 않게 막는다
  const own = (el, down, move, up) => {
    el.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); if (!live()) return; initAudio(); try { el.setPointerCapture(e.pointerId); } catch (err) {} down(e); });
    el.addEventListener('pointermove', e => { e.stopPropagation(); if (move) move(e); });
    const end = e => { e.stopPropagation(); if (up) up(e); };
    el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end);
    el.addEventListener('contextmenu', e => e.preventDefault());
  };
  // ---- 이동 스틱 ----
  let sId = null, sx = 0, sy = 0;
  own($('.zl'), e => {
    sId = e.pointerId; sx = e.clientX; sy = e.clientY;
    stick.style.display = 'block'; stick.style.left = sx + 'px'; stick.style.top = sy + 'px'; knob.style.transform = '';
  }, e => {
    if (e.pointerId !== sId) return;
    let dx = e.clientX - sx, dy = e.clientY - sy;
    const d = Math.hypot(dx, dy), R = 50;
    if (d > R) { dx *= R / d; dy *= R / d; }
    knob.style.transform = `translate(${dx}px,${dy}px)`;
    const k = d < 8 ? 0 : 1 / R;
    touchMove.x = dx * k; touchMove.y = dy * k;
  }, e => {
    if (e.pointerId !== sId) return;
    sId = null; touchMove.x = touchMove.y = 0; stick.style.display = 'none';
  });
  // ---- 기술 패드 ----
  const padKind = () => { const s = skills[tool]; return s.aim === 'draw' ? 'draw' : s.hold ? 'hold' : 'tap'; };
  own(pad, e => {
    TP.pad = { id: e.pointerId, x: e.clientX, y: e.clientY }; TP.padVec.x = TP.padVec.y = 0;
    pad.classList.add('on');
    if (padKind() !== 'tap') firing = true;
  }, e => {
    if (!TP.pad || e.pointerId !== TP.pad.id) return;
    let dx = (e.clientX - TP.pad.x) / PAD_R, dy = (e.clientY - TP.pad.y) / PAD_R;
    const d = Math.hypot(dx, dy); if (d > 1) { dx /= d; dy /= d; }
    TP.padVec.x = dx; TP.padVec.y = dy;
  }, e => {
    if (!TP.pad || e.pointerId !== TP.pad.id) return;
    if (padKind() === 'tap') { castQ = 0.45; TP.padHold = 0.2; } else firing = false;
    TP.pad = null; pad.classList.remove('on');
  });
  // ---- 공격 · 점프 · 대시 · 시점 ----
  own($('.atk'), () => { TP.atk = true; basicFiring = true; basicQ = 0.4; }, null, () => { TP.atk = false; basicFiring = false; });
  own($('.jump'), () => { jumpQ = 0.15; });
  own($('.dash'), () => { dashQ = 0.15; });
  own($('.rotl'), () => { camYawT -= Math.PI / 2; });
  own($('.rotr'), () => { camYawT += Math.PI / 2; });
  // 패드에 지금 고른 기술 아이콘
  let shown = '';
  setInterval(() => {
    const s = skills[tool], k = cls + s.id;
    if (k === shown) return;
    shown = k;
    pad.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${ICON[s.id] || ''}</svg><span>${s.name}</span>`;
  }, 150);
}

// 가까운 적 (없으면 null)
function touchNearest(R) {
  let best = null, bd = R;
  for (const e of enemies) {
    if (e.dead) continue;
    const d = Math.hypot(e.pos.x - pl.pos.x, e.pos.z - pl.pos.z);
    if (d < bd) { bd = d; best = e; }
  }
  return best;
}
// updateAim 대신: 터치 상태로 조준점을 정한다
function touchAimApply() {
  // 화면 위쪽 = 카메라 앞쪽
  const fx = -Math.sin(camYaw), fz = -Math.cos(camYaw), rx = Math.cos(camYaw), rz = -Math.sin(camYaw);
  if (touchMove.x || touchMove.y) {
    const mx = fx * -touchMove.y + rx * touchMove.x, mz = fz * -touchMove.y + rz * touchMove.x, ml = Math.hypot(mx, mz);
    if (ml > 0.2) { TP.face.x = mx / ml; TP.face.z = mz / ml; }
  }
  TP.padHold -= 1 / 60;
  let tx, tz, e = null;
  const s = skills[tool];
  if (TP.pad || TP.padHold > 0) {
    const v = TP.padVec, d = Math.hypot(v.x, v.y);
    if (TP.pad && d > 0.15 || TP.padHold > 0 && TP.lastPad) {
      // 끈 방향·거리 → 땅 위 지점 (떼고 시전하는 순간까지 그 자리를 유지)
      if (TP.pad) {
        const range = s.range || (s.aim === 'ring' ? 24 : 18), r = 2 + d * (range - 2);
        const dx = fx * -v.y + rx * v.x, dz = fz * -v.y + rz * v.x, dl = Math.hypot(dx, dz) || 1;
        TP.lastPad = { x: pl.pos.x + dx / dl * r, z: pl.pos.z + dz / dl * r };
      }
      tx = TP.lastPad.x; tz = TP.lastPad.z;
    } else {
      TP.lastPad = null;
      e = touchNearest(26);
      if (!e) { tx = pl.pos.x + TP.face.x * 8; tz = pl.pos.z + TP.face.z * 8; }
    }
  } else {
    TP.lastPad = null;
    if (TP.atk) e = touchNearest(14);
    if (!e) { tx = pl.pos.x + TP.face.x * 6; tz = pl.pos.z + TP.face.z * 6; }
  }
  aim.target = e;
  aim.n.set(0, 1, 0);
  if (e) {
    const ch = e.T.h * 0.55;
    aim.hit = null; aim.p.set(e.pos.x, e.pos.y + ch, e.pos.z); aim.lift = ch;
    return;
  }
  const h = raycastVoxel(tx, H - 0.5, tz, 0, -1, 0, H, false);
  aim.hit = h;
  const gy = h ? h.py : pl.pos.y;
  aim.p.set(tx, gy + AIM_LIFT, tz); aim.lift = AIM_LIFT;
}
initTouch();
