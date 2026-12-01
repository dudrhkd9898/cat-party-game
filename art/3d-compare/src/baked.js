// "구운 픽셀 + 실시간 빛" 데모
// 1) 시작할 때 3D 장면을 640×360으로 딱 한 번 그려서, 픽셀마다 색/면 방향/3D 위치를 저장한다 (굽기)
// 2) 그다음부터는 3D 장면을 다시 그리지 않는다. 저장된 픽셀 정보로 빛과 그림자만 매 순간 계산한다
// 3) 화면 이동은 픽셀 단위로 딱딱 맞춰서 → 지글거리지 않는다
// 고양이는 흔들리는 동작 8장면을 따로 구워 두고 번갈아 보여 준다
import * as THREE from 'three';
import { buildTexturedStage, catForTextured } from './rockpaint.js';

const BW = 640, BH = 360;       // 구운 그림 크기
const VW = 480, VH = 270;       // 화면에 보이는 창
const FRAMES = 8;

// ---------- 고정 카메라 (직교: 원근 없이 평평하게) ----------
const CENTER = new THREE.Vector3(0.3, -1.3, 0.3);
const HALF_W = 9, HALF_H = HALF_W * BH / BW;
function makeCamera() {
  const cam = new THREE.OrthographicCamera(-HALF_W, HALF_W, HALF_H, -HALF_H, 0.1, 60);
  cam.position.copy(CENTER).add(new THREE.Vector3(0.28, 0.32, 1).normalize().multiplyScalar(20));
  cam.lookAt(CENTER);
  cam.updateMatrixWorld();
  return cam;
}

// ---------- 굽기용 재질 ----------
const posMat = new THREE.ShaderMaterial({
  vertexShader: `varying vec3 vP; void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0); vP = mv.xyz; gl_Position = projectionMatrix * mv; }`,
  fragmentShader: `varying vec3 vP; void main(){ gl_FragColor = vec4(vP, 1.0); }`,
});
function swapMaterials(root, kind) {
  root.traverse((o) => {
    if (!o.isMesh) return;
    if (!o.userData.orig) o.userData.orig = o.material;
    const m = o.userData.orig;
    if (kind === 'orig') o.material = m;
    else if (kind === 'albedo') o.material = new THREE.MeshBasicMaterial({ map: m.map || null, color: m.color || 0xffffff, vertexColors: !!m.vertexColors });
    else if (kind === 'normal') o.material = new THREE.MeshNormalMaterial({ normalMap: m.normalMap || null, normalScale: m.normalScale || new THREE.Vector2(1, 1) });
    else if (kind === 'pos') o.material = posMat;
  });
}
const rtOpts = (w, h) => ({ type: THREE.FloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: true });
function bakeTargets(w, h) {
  return { albedo: new THREE.WebGLRenderTarget(w, h, rtOpts()), normal: new THREE.WebGLRenderTarget(w, h, rtOpts()), pos: new THREE.WebGLRenderTarget(w, h, rtOpts()) };
}

// ---------- 장면 만들기 ----------
const renderer = new THREE.WebGLRenderer({ antialias: false });
renderer.setSize(VW, VH, false);
renderer.outputColorSpace = THREE.SRGBColorSpace;

const camera = makeCamera();

// 배경(암벽, 발판)만 있는 장면
const bgScene = new THREE.Scene();
buildTexturedStage(bgScene);
bgScene.remove(bgScene.userData.dust);
bgScene.background = null; bgScene.fog = null;

// 고양이만 있는 장면 (흔들리는 받침에 매달림)
const catScene = new THREE.Scene();
const pivot = new THREE.Group();
pivot.position.set(0, 0.05, 0.8);
const cat = catForTextured();
cat.position.set(0, -0.05, -0.8);
pivot.add(cat); catScene.add(pivot);
const swayAt = (f) => Math.sin((f / FRAMES) * Math.PI * 2) * 0.07;

// 고양이가 차지하는 화면 영역 (흔들림까지 포함) 계산
function catRect() {
  const box = new THREE.Box3();
  for (let f = 0; f < FRAMES; f++) { pivot.rotation.z = swayAt(f); pivot.updateMatrixWorld(true); box.expandByObject(cat); }
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  for (let i = 0; i < 8; i++) {
    const p = new THREE.Vector3(i & 1 ? box.max.x : box.min.x, i & 2 ? box.max.y : box.min.y, i & 4 ? box.max.z : box.min.z).project(camera);
    const px = (p.x * 0.5 + 0.5) * BW, py = (p.y * 0.5 + 0.5) * BH;
    x0 = Math.min(x0, px); x1 = Math.max(x1, px); y0 = Math.min(y0, py); y1 = Math.max(y1, py);
  }
  const m = 6;
  x0 = Math.max(0, Math.floor(x0) - m); y0 = Math.max(0, Math.floor(y0) - m);
  x1 = Math.min(BW, Math.ceil(x1) + m); y1 = Math.min(BH, Math.ceil(y1) + m);
  return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };   // 아래쪽이 원점
}
const CAT = catRect();

// ---------- 굽기 ----------
const bg = bakeTargets(BW, BH);
const ct = bakeTargets(CAT.w * FRAMES, CAT.h);
renderer.setClearColor(0x000000, 0);
for (const kind of ['albedo', 'normal', 'pos']) {
  swapMaterials(bgScene, kind);
  renderer.setRenderTarget(bg[kind]); renderer.clear(); renderer.render(bgScene, camera);

  swapMaterials(catScene, kind);
  renderer.setRenderTarget(ct[kind]); renderer.clear();
  const sub = camera.clone();
  // 고양이 영역만 잘라서 찍기 (setViewOffset의 y는 위쪽이 원점)
  sub.setViewOffset(BW, BH, CAT.x, BH - CAT.y - CAT.h, CAT.w, CAT.h);
  ct[kind].scissorTest = true;
  for (let f = 0; f < FRAMES; f++) {
    pivot.rotation.z = swayAt(f); pivot.updateMatrixWorld(true);
    ct[kind].viewport.set(f * CAT.w, 0, CAT.w, CAT.h);
    ct[kind].scissor.set(f * CAT.w, 0, CAT.w, CAT.h);
    renderer.setRenderTarget(ct[kind]);
    renderer.render(catScene, sub);
  }
}
renderer.setRenderTarget(null);

// 등불 위치를 정하려고 배경의 3D 위치를 CPU로 한 번 읽어 둠
const bgPosCPU = new Float32Array(BW * BH * 4);
renderer.readRenderTargetPixels(bg.pos, 0, 0, BW, BH, bgPosCPU);

// ---------- 실시간 빛 계산 (화면 전체를 덮는 사각형 하나) ----------
const lightMat = new THREE.ShaderMaterial({
  uniforms: {
    tAlb: { value: bg.albedo.texture }, tNrm: { value: bg.normal.texture }, tPos: { value: bg.pos.texture },
    cAlb: { value: ct.albedo.texture }, cNrm: { value: ct.normal.texture }, cPos: { value: ct.pos.texture },
    uBake: { value: new THREE.Vector2(BW, BH) }, uOffset: { value: new THREE.Vector2() },
    uCat: { value: new THREE.Vector4(CAT.x, CAT.y, CAT.w, CAT.h) }, uFrame: { value: 0 }, uFrames: { value: FRAMES },
    uOrtho: { value: new THREE.Vector4(-HALF_W, HALF_W, -HALF_H, HALF_H) },
    uSunDir: { value: new THREE.Vector3() }, uSunCol: { value: new THREE.Color() },
    uAmbTop: { value: new THREE.Color() }, uAmbBot: { value: new THREE.Color() },
    uSkyTop: { value: new THREE.Color() }, uSkyBot: { value: new THREE.Color() },
    uLampPos: { value: new THREE.Vector3() }, uLampCol: { value: new THREE.Color('#FFB05A') }, uLampOn: { value: 1 },
    uShadows: { value: 1 },
  },
  vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`,
  fragmentShader: `
    uniform sampler2D tAlb, tNrm, tPos, cAlb, cNrm, cPos;
    uniform vec2 uBake, uOffset; uniform vec4 uCat, uOrtho; uniform float uFrame, uFrames;
    uniform vec3 uSunDir, uSunCol, uAmbTop, uAmbBot, uSkyTop, uSkyBot, uLampPos, uLampCol;
    uniform float uLampOn, uShadows;
    varying vec2 vUv;

    float bayer(vec2 p) {
      vec2 q = mod(floor(p), 4.0);
      int i = int(q.x + q.y * 4.0);
      int m[16] = int[16](0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5);
      return (float(m[i]) + 0.5) / 16.0;
    }
    vec2 catUV(vec2 px, out bool inside) {
      vec2 lc = px - uCat.xy;
      inside = lc.x >= 0.0 && lc.y >= 0.0 && lc.x < uCat.z && lc.y < uCat.w;
      return vec2((uFrame * uCat.z + lc.x) / (uCat.z * uFrames), lc.y / uCat.w);
    }
    // 이 픽셀에 보이는 것 (배경과 고양이 중 카메라에 더 가까운 쪽)
    void look(vec2 px, out vec3 alb, out vec3 n, out vec4 pos) {
      vec2 uv = px / uBake;
      alb = texture2D(tAlb, uv).rgb; n = texture2D(tNrm, uv).xyz * 2.0 - 1.0; pos = texture2D(tPos, uv);
      bool inside; vec2 cuv = catUV(px, inside);
      if (inside) {
        vec4 cp = texture2D(cPos, cuv);
        if (cp.a > 0.5 && (pos.a < 0.5 || cp.z > pos.z)) { alb = texture2D(cAlb, cuv).rgb; n = texture2D(cNrm, cuv).xyz * 2.0 - 1.0; pos = cp; }
      }
    }
    float depthAt(vec2 px) {
      float z = -1e9;
      vec4 p = texture2D(tPos, px / uBake); if (p.a > 0.5) z = p.z;
      bool inside; vec2 cuv = catUV(px, inside);
      if (inside) { vec4 c = texture2D(cPos, cuv); if (c.a > 0.5) z = max(z, c.z); }
      return z;
    }
    vec2 toPx(vec3 q) { return vec2((q.x - uOrtho.x) / (uOrtho.y - uOrtho.x), (q.y - uOrtho.z) / (uOrtho.w - uOrtho.z)) * uBake; }
    // 빛 쪽으로 조금씩 걸어가며, 그 사이에 더 앞에 있는 픽셀이 있으면 그림자
    float shadow(vec3 p, vec3 dir, float maxD) {
      if (uShadows < 0.5) return 1.0;
      for (int i = 1; i <= 36; i++) {
        float t = float(i) * 0.12;
        if (t > maxD) break;
        vec3 q = p + dir * t;
        vec2 px = toPx(q);
        if (px.x < 0.0 || px.y < 0.0 || px.x >= uBake.x || px.y >= uBake.y) break;
        float z = depthAt(floor(px) + 0.5);
        if (z > q.z + 0.05 && z < q.z + 1.4) return 0.0;
      }
      return 1.0;
    }
    void main() {
      vec2 px = floor(gl_FragCoord.xy) + 0.5 + uOffset;
      vec3 alb, n; vec4 pos;
      look(px, alb, n, pos);
      vec3 col;
      if (pos.a < 0.5) {
        float k = clamp(px.y / uBake.y, 0.0, 1.0);
        k = floor(k * 6.0 + bayer(px)) / 6.0;            // 하늘도 디더 띠로
        col = mix(uSkyBot, uSkyTop, k);
      } else {
        vec3 N = normalize(n);
        vec3 P = pos.xyz + N * 0.04;
        float d = max(dot(N, uSunDir), 0.0);
        float s = d > 0.0 ? shadow(P, uSunDir, 4.2) : 0.0;
        float sun = floor(d * s * 3.0 + bayer(px)) / 3.0;   // 3단계 명암 + 점무늬 경계
        vec3 amb = mix(uAmbBot, uAmbTop, N.y * 0.5 + 0.5);
        col = alb * (amb + uSunCol * sun);
        if (uLampOn > 0.5) {
          vec3 L = uLampPos - pos.xyz; float dist = length(L); L /= dist;
          float ld = max(dot(N, L), 0.0) / (1.0 + dist * dist * 0.28);
          float ls = ld > 0.01 ? shadow(P, L, dist - 0.2) : 0.0;
          col += alb * uLampCol * floor(ld * ls * 4.0 + bayer(px + 1.0)) / 4.0 * 1.6;
          // 등불 자체
          vec2 lp = toPx(uLampPos);
          float r = length(px - lp);
          if (r < 2.5) col = vec3(1.0, 0.92, 0.7);
          else if (r < 6.0 && bayer(px) < (6.0 - r) / 6.0) col = mix(col, uLampCol, 0.6);
        }
      }
      gl_FragColor = vec4(col, 1.0);
      #include <colorspace_fragment>
    }`,
});
const quadScene = new THREE.Scene();
quadScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), lightMat));
const quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

// ---------- 비교용: 매번 다시 그리는 방식 (A) ----------
const liveScene = new THREE.Scene();
buildTexturedStage(liveScene);
liveScene.remove(liveScene.userData.dust);
liveScene.fog = null;
const livePivot = new THREE.Group(); livePivot.position.copy(pivot.position);
const liveCat = catForTextured(); liveCat.position.copy(cat.position);
livePivot.add(liveCat); liveScene.add(livePivot);
const liveSun = liveScene.children.find((o) => o.isDirectionalLight);
const liveHemi = liveScene.children.find((o) => o.isHemisphereLight);
const liveLamp = new THREE.PointLight('#FFB05A', 6, 8, 1.6); liveLamp.castShadow = false;
liveScene.add(liveLamp);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
const liveCam = makeCamera();
const liveCanvas = document.getElementById('live');
const liveCtx = liveCanvas.getContext('2d');
liveCanvas.width = VW; liveCanvas.height = VH;

// ---------- 시간대 ----------
const TIMES = {
  day:    { sun: '#FFF1D6', sunI: 1.15, ambT: '#9FB4C8', ambB: '#6E5A50', skyT: '#9CC8E8', skyB: '#F3E4C8', lamp: 0 },
  sunset: { sun: '#FFB366', sunI: 1.35, ambT: '#8E7AA8', ambB: '#5A3E40', skyT: '#F7D7AE', skyB: '#D58C94', lamp: 1 },
  night:  { sun: '#8FA6D8', sunI: 0.45, ambT: '#2E3558', ambB: '#1A1626', skyT: '#1B2144', skyB: '#3B3560', lamp: 1 },
};
let time = 'sunset', sunAngle = 30, lampAuto = true;
const lampWorld = new THREE.Vector3();
const sunWorld = new THREE.Vector3();

function applyTime() {
  const T = TIMES[time];
  const u = lightMat.uniforms;
  u.uSunCol.value.set(T.sun).multiplyScalar(T.sunI);
  u.uAmbTop.value.set(T.ambT).multiplyScalar(0.55); u.uAmbBot.value.set(T.ambB).multiplyScalar(0.55);
  u.uSkyTop.value.set(T.skyT); u.uSkyBot.value.set(T.skyB);
  u.uLampOn.value = T.lamp;
  liveSun.color.set(T.sun); liveSun.intensity = 3 * T.sunI;
  liveHemi.color.set(T.ambT); liveHemi.groundColor.set(T.ambB); liveHemi.intensity = 0.9;
  liveLamp.visible = !!T.lamp;
  liveScene.background = new THREE.Color(T.skyB);
  document.querySelectorAll('[data-time]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.time === time));
}
function applySun() {
  const a = THREE.MathUtils.degToRad(sunAngle);
  sunWorld.set(Math.cos(a), Math.sin(a) * 0.85 + 0.12, 0.55).normalize();
  // 빛 계산은 카메라 기준 방향으로
  lightMat.uniforms.uSunDir.value.copy(sunWorld).transformDirection(camera.matrixWorldInverse);
  liveSun.position.copy(liveSun.target.position).add(sunWorld.clone().multiplyScalar(12));
}

document.querySelectorAll('[data-time]').forEach((b) => b.addEventListener('click', () => { time = b.dataset.time; applyTime(); }));
const sunSlider = document.getElementById('sun');
sunSlider.addEventListener('input', () => { sunAngle = +sunSlider.value; applySun(); });
const shadowBtn = document.getElementById('shadowToggle');
shadowBtn.addEventListener('click', () => {
  const on = lightMat.uniforms.uShadows.value < 0.5;
  lightMat.uniforms.uShadows.value = on ? 1 : 0;
  shadowBtn.textContent = on ? '그림자 끄기' : '그림자 켜기';
});
let panOn = true;
const panBtn = document.getElementById('panToggle');
panBtn.addEventListener('click', () => { panOn = !panOn; panBtn.textContent = panOn ? '화면 이동 멈추기' : '화면 이동하기'; });

// 화면을 누르거나 끌면 그 자리 앞에 등불을 둠
const bakedCanvas = document.getElementById('baked');
bakedCanvas.width = VW; bakedCanvas.height = VH;
const bakedCtx = bakedCanvas.getContext('2d');
let offset = new THREE.Vector2();
function placeLamp(ev) {
  const r = bakedCanvas.getBoundingClientRect();
  const sx = ((ev.clientX - r.left) / r.width) * VW, sy = (1 - (ev.clientY - r.top) / r.height) * VH;
  const bx = Math.floor(sx + offset.x), by = Math.floor(sy + offset.y);
  if (bx < 0 || by < 0 || bx >= BW || by >= BH) return;
  const i = (by * BW + bx) * 4;
  const hit = bgPosCPU[i + 3] > 0.5;
  // 카메라 기준 위치: 맞은 표면에서 카메라 쪽으로 1.1만큼 띄움 (빈 하늘이면 벽 높이쯤)
  const vx = -HALF_W + (bx + 0.5) / BW * HALF_W * 2, vy = -HALF_H + (by + 0.5) / BH * HALF_H * 2;
  const vz = hit ? bgPosCPU[i + 2] + 1.1 : -20 + 1.1;
  lightMat.uniforms.uLampPos.value.set(vx, vy, vz);
  lampAuto = false;
}
bakedCanvas.addEventListener('pointerdown', (e) => { bakedCanvas.setPointerCapture(e.pointerId); placeLamp(e); });
bakedCanvas.addEventListener('pointermove', (e) => { if (e.buttons) placeLamp(e); });

applyTime(); applySun();

// ---------- 매 순간 ----------
let t = 0, last = performance.now();
function frame() {
  const now = performance.now();
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (panOn) t += dt;

  // 화면 이동: 구운 쪽은 픽셀 단위로 딱 맞춤, 비교(A) 쪽은 소수점 그대로
  const fx = (Math.sin(t * 0.35) * 0.5 + 0.5) * (BW - VW), fy = (Math.sin(t * 0.23) * 0.5 + 0.5) * (BH - VH);
  offset.set(Math.round(fx), Math.round(fy));
  const u = lightMat.uniforms;
  u.uOffset.value.copy(offset);
  const frameF = (now / 1000 * 4) % FRAMES;
  u.uFrame.value = Math.floor(frameF);

  // 등불: 누르기 전까지는 고양이 주변을 천천히 맴돎
  if (lampAuto) {
    const a = now / 1000 * 0.6;
    lampWorld.set(Math.cos(a) * 2.2, -1.4 + Math.sin(a * 1.3) * 1.2, 1.9);
    u.uLampPos.value.copy(lampWorld).applyMatrix4(camera.matrixWorldInverse);
  } else {
    lampWorld.copy(u.uLampPos.value).applyMatrix4(camera.matrixWorld);
  }

  renderer.setRenderTarget(null);
  renderer.render(quadScene, quadCam);
  bakedCtx.drawImage(renderer.domElement, 0, 0);

  // 비교(A): 매번 3D를 480×270으로 새로 그림, 카메라는 소수점 단위로 이동
  const px = (2 * HALF_W) / BW;   // 픽셀 하나의 월드 크기
  liveCam.left = -HALF_W + fx * px; liveCam.right = liveCam.left + VW * px;
  liveCam.bottom = -HALF_H + fy * px; liveCam.top = liveCam.bottom + VH * px;
  liveCam.updateProjectionMatrix();
  livePivot.rotation.z = swayAt(Math.floor(frameF));
  liveLamp.position.copy(lampWorld);
  renderer.render(liveScene, liveCam);
  liveCtx.drawImage(renderer.domElement, 0, 0);

  requestAnimationFrame(frame);
}
frame();
window.__ready = true;
