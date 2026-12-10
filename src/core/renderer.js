'use strict';
// 렌더러, 씬, 조명

// ================= 렌더러 / 씬 =================
const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.getElementById('game').appendChild(renderer.domElement);
const scene = new THREE.Scene();

const VIEW = 34;
// camera: 지금 쓰는 카메라 (시점을 바꾸면 camOrtho ↔ camPersp로 바뀐다, core/camera.js의 setView)
const camOrtho = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 500);
const camPersp = new THREE.PerspectiveCamera(62, 1, 0.1, 400);
let camera = camOrtho;
function onResize() {
  const a = innerWidth / innerHeight, vh = a < 1 ? VIEW * 0.85 / a : VIEW;
  camOrtho.left = -vh * a / 2; camOrtho.right = vh * a / 2;
  camOrtho.top = vh / 2; camOrtho.bottom = -vh / 2;
  camOrtho.updateProjectionMatrix();
  camPersp.aspect = a; camPersp.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
}
addEventListener('resize', onResize);
onResize();

scene.add(new THREE.HemisphereLight(0xdcefff, 0x6b5a48, 1.15));
const sun = new THREE.DirectionalLight(0xfff0d8, 2.1);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -60, right: 60, top: 60, bottom: -60, near: 1, far: 260 });
sun.shadow.bias = -0.0004;
sun.shadow.normalBias = 0.05;
scene.add(sun, sun.target);
