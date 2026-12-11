'use strict';
// 기술 크기 배율: 이펙트·판정 반경을 한꺼번에 키운다 (SKL_B: 블록이 부서지는 반경은 덜 키움)
const SKL0 = 1.25, SKL_B0 = 1.12;
let SKL = SKL0, SKL_B = SKL_B0;
// 강화 수치 (game/cards.js): 지금 실행 중인 기술의 범위(area)·대미지(dmg)·투사체(shots·pierce·split) 배율.
// 기술이 나중에 터뜨리는 것(later·addFx·startAct·발사체)도 시전 순간의 값을 기억했다가 그대로 쓴다.
const CM0 = Object.freeze({ area: 1, dmg: 1, shots: 0, pierce: 0, split: 0 });
let CM = CM0;
function useCM(m) { CM = m || CM0; SKL = SKL0 * CM.area; SKL_B = SKL_B0 * (1 + (CM.area - 1) * 0.6); }
// 월드 상수, 공용 도구(V3·rnd), 연출 공용 상태(hitstop 등)

// ================= 월드 상수 =================
const H = 64;               // 월드 높이 (가로·세로는 무한)
const LOAD_R = 7;           // 플레이어 주변 몇 청크까지 그릴지
const GRAV = 30;
const CASTLE_G = 15;        // 왕성 지면 높이 (첫 빈칸 y)

// ================= 공용 =================
const V3 = THREE.Vector3;
const Y_AXIS = new V3(0, 1, 0), Z_AXIS = new V3(0, 0, 1);
const rnd = r => (Math.random() - 0.5) * 2 * r;
const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;
// calmFx: 섬광·화면 흔들림을 약하게 (시스템 "동작 줄이기" 또는 V 키, 브라우저에 기억)
let calmFx = REDUCED;
try { if (localStorage.getItem('sq-calm') === '1') calmFx = true; } catch (e) {}
let attractor = null;          // 블랙홀이 파편을 빨아들이는 지점
let hitstop = 0, zoomPunch = 0;
