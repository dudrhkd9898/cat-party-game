// 퀼트 산을 "구운 픽셀 + 실시간 빛"으로 그리는 시제품
// 1) 원본(Patchwork Quilt)의 천 무늬와 퀼트 바느질 코드로 산을 만든다
// 2) 시작할 때 딱 한 번 480×270으로 그려서, 픽셀마다 색 / 면 방향 / 3D 위치를 저장한다 (굽기)
// 3) 그다음부터는 저장된 픽셀 정보로 햇빛과 그림자만 매 순간 계산한다
import * as THREE from 'three';
import { createFabrics } from './from-quilt/fabric.js';
import { buildMountain } from './mountain.js';

const W = 480, H = 270; // 화면 픽셀 크기

// ---------- 장면 ----------
const { scene } = buildMountain(createFabrics());

// ---------- 고정 카메라 (직교: 원근 없이 평평하게) ----------
const HALF_W = 12.6, HALF_H = HALF_W * H / W;
const CENTER = new THREE.Vector3(0, 3.4, -0.6);
const camera = new THREE.OrthographicCamera(-HALF_W, HALF_W, HALF_H, -HALF_H, 0.1, 120);
camera.position.copy(CENTER).add(new THREE.Vector3(0, 0.3, 1).normalize().multiplyScalar(45));
camera.lookAt(CENTER);
camera.updateMatrixWorld();

// ---------- 굽기 ----------
const canvas = document.getElementById('view');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false });
renderer.setSize(W, H, false);
renderer.outputColorSpace = THREE.SRGBColorSpace;

const posMat = new THREE.ShaderMaterial({
  vertexShader: `
    varying vec3 vP;
    void main(){
      vec4 p = vec4(position, 1.0);
      #ifdef USE_INSTANCING
        p = instanceMatrix * p; // 바늘땀처럼 같은 모양을 여러 개 찍은 것
      #endif
      vec4 mv = modelViewMatrix * p;
      vP = mv.xyz; gl_Position = projectionMatrix * mv;
    }`,
  fragmentShader: `varying vec3 vP; void main(){ gl_FragColor = vec4(vP, 1.0); }`,
});
// 굽는 동안 재질을 바꿔 끼운다: 색만 / 면 방향만 / 3D 위치만
function swapMaterials(kind) {
  scene.traverse((o) => {
    if (!o.isMesh) return;
    if (!o.userData.orig) o.userData.orig = o.material;
    const m = o.userData.orig;
    if (kind === 'albedo') o.material = new THREE.MeshBasicMaterial({ map: m.map || null, color: m.color || 0xffffff, vertexColors: !!m.vertexColors, side: m.side });
    else if (kind === 'normal') o.material = new THREE.MeshNormalMaterial({ side: m.side }); // 천의 올 무늬는 빼서 픽셀이 깔끔하게
    else o.material = posMat;
  });
}
const target = () => new THREE.WebGLRenderTarget(W, H, { type: THREE.FloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
const bake = { albedo: target(), normal: target(), pos: target() };
renderer.setClearColor(0x000000, 0);
for (const kind of ['albedo', 'normal', 'pos']) {
  swapMaterials(kind);
  renderer.setRenderTarget(bake[kind]);
  renderer.clear();
  renderer.render(scene, camera);
}
renderer.setRenderTarget(null);

// ---------- 실시간 빛 (화면 전체를 덮는 사각형 하나) ----------
const lightMat = new THREE.ShaderMaterial({
  uniforms: {
    tAlb: { value: bake.albedo.texture }, tNrm: { value: bake.normal.texture }, tPos: { value: bake.pos.texture },
    uSize: { value: new THREE.Vector2(W, H) },
    uOrtho: { value: new THREE.Vector4(-HALF_W, HALF_W, -HALF_H, HALF_H) },
    uSunDir: { value: new THREE.Vector3() }, uSunCol: { value: new THREE.Color() },
    uAmbTop: { value: new THREE.Color() }, uAmbBot: { value: new THREE.Color() },
    uSkyTop: { value: new THREE.Color() }, uSkyBot: { value: new THREE.Color() },
    uShadows: { value: 1 },
  },
  vertexShader: `void main(){ gl_Position = vec4(position.xy, 0.0, 1.0); }`,
  fragmentShader: `
    uniform sampler2D tAlb, tNrm, tPos;
    uniform vec2 uSize; uniform vec4 uOrtho;
    uniform vec3 uSunDir, uSunCol, uAmbTop, uAmbBot, uSkyTop, uSkyBot;
    uniform float uShadows;

    // 4×4 점무늬: 밝기 경계를 픽셀 점으로 섞는다
    float bayer(vec2 p) {
      vec2 q = mod(floor(p), 4.0);
      int i = int(q.x + q.y * 4.0);
      int m[16] = int[16](0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5);
      return (float(m[i]) + 0.5) / 16.0;
    }
    vec2 toPx(vec3 q) { return vec2((q.x - uOrtho.x) / (uOrtho.y - uOrtho.x), (q.y - uOrtho.z) / (uOrtho.w - uOrtho.z)) * uSize; }
    // 해 쪽으로 조금씩 걸어가며, 그 사이에 더 앞에 있는 픽셀이 있으면 그림자
    float shadow(vec3 p, vec3 dir) {
      if (uShadows < 0.5) return 1.0;
      for (int i = 1; i <= 48; i++) {
        vec3 q = p + dir * (float(i) * 0.16);
        vec2 px = toPx(q);
        if (px.x < 0.0 || px.y < 0.0 || px.x >= uSize.x || px.y >= uSize.y) break;
        vec4 o = texture2D(tPos, (floor(px) + 0.5) / uSize);
        if (o.a > 0.5 && o.z > q.z + 0.06 && o.z < q.z + 2.0) return 0.0;
      }
      return 1.0;
    }
    void main() {
      vec2 px = floor(gl_FragCoord.xy) + 0.5;
      vec2 uv = px / uSize;
      vec4 pos = texture2D(tPos, uv);
      vec3 col;
      if (pos.a < 0.5) {
        float k = floor(uv.y * 6.0 + bayer(px)) / 6.0;   // 하늘도 디더 띠로
        col = mix(uSkyBot, uSkyTop, k);
      } else {
        vec3 alb = texture2D(tAlb, uv).rgb;
        vec3 N = normalize(texture2D(tNrm, uv).xyz * 2.0 - 1.0);
        float d = max(dot(N, uSunDir), 0.0);
        float s = d > 0.0 ? shadow(pos.xyz + N * 0.05, uSunDir) : 0.0;
        float sun = floor(d * s * 3.0 + bayer(px)) / 3.0;   // 3단계 명암 + 점무늬 경계
        vec3 amb = mix(uAmbBot, uAmbTop, N.y * 0.5 + 0.5);
        col = alb * (amb + uSunCol * sun);
      }
      gl_FragColor = vec4(col, 1.0);
      #include <colorspace_fragment>
    }`,
});
const quadScene = new THREE.Scene();
quadScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), lightMat));
const quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

// ---------- 시간대와 해 ----------
const TIMES = {
  day:    { sun: '#FFF1D6', sunI: 1.1, ambT: '#B8C8D8', ambB: '#8A7464', skyT: '#9CC8E8', skyB: '#F3E4C8' },
  sunset: { sun: '#FFB366', sunI: 1.3, ambT: '#A890B8', ambB: '#6E5050', skyT: '#F7D7AE', skyB: '#D58C94' },
  night:  { sun: '#8FA6D8', sunI: 0.55, ambT: '#4A5280', ambB: '#2A2436', skyT: '#1B2144', skyB: '#3B3560' },
};
let time = 'day', sunAngle = 55;
const u = lightMat.uniforms;
function applyTime() {
  const T = TIMES[time];
  u.uSunCol.value.set(T.sun).multiplyScalar(T.sunI);
  u.uAmbTop.value.set(T.ambT).multiplyScalar(0.62);
  u.uAmbBot.value.set(T.ambB).multiplyScalar(0.62);
  u.uSkyTop.value.set(T.skyT); u.uSkyBot.value.set(T.skyB);
  document.querySelectorAll('[data-time]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.time === time));
}
function applySun() {
  const a = THREE.MathUtils.degToRad(sunAngle);
  const world = new THREE.Vector3(Math.cos(a), Math.sin(a) * 0.9 + 0.15, 0.6).normalize();
  u.uSunDir.value.copy(world).transformDirection(camera.matrixWorldInverse); // 빛 계산은 카메라 기준 방향으로
}
document.querySelectorAll('[data-time]').forEach((b) => b.addEventListener('click', () => { time = b.dataset.time; applyTime(); }));
const slider = document.getElementById('sun');
slider.addEventListener('input', () => { sunAngle = +slider.value; applySun(); });
const shadowBtn = document.getElementById('shadow');
shadowBtn.addEventListener('click', () => {
  const on = u.uShadows.value < 0.5;
  u.uShadows.value = on ? 1 : 0;
  shadowBtn.textContent = on ? '그림자 끄기' : '그림자 켜기';
});
applyTime(); applySun();

// ---------- 매 순간 ----------
function frame() {
  renderer.render(quadScene, quadCam);
  requestAnimationFrame(frame);
}
document.getElementById('loading').remove();
frame();
window.__ready = true;
