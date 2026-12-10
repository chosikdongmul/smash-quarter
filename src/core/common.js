'use strict';
// 기술 크기 배율: 이펙트·판정 반경을 한꺼번에 키운다 (SKL_B: 블록이 부서지는 반경은 덜 키움)
const SKL = 1.25, SKL_B = 1.12;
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
