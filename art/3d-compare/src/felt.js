// 펠트 인형 감성: 퀼트로 꿰맨 절벽에 펠트 고양이 인형이 매달린 장면
// 천 무늬는 모두 코드로 짜고(사진 없음), 바늘땀 하나하나를 실 조각으로 놓는다
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/examples/jsm/postprocessing/GTAOPass.js';
import { BokehPass } from 'three/examples/jsm/postprocessing/BokehPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { catSDF, catColor, clayMesh, CLAY_C, CLAY_S, EYES, NOSE, hash3, noise2 } from './cats.js';
import { normalMap } from './rockpaint.js';

const rnd = (() => { let s = 12345; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
const V = (x, y, z) => new THREE.Vector3(x, y, z);

// ---------- 천 무늬 짜기 (색 + 올의 높낮이) ----------
const FABRICS = {};
function fabric(name, base, kind, accent) {
  const key = name;
  if (FABRICS[key]) return FABRICS[key];
  const S = 128;
  const c = document.createElement('canvas'); c.width = c.height = S;
  const ctx = c.getContext('2d'), img = ctx.createImageData(S, S);
  const h = new Float32Array(S * S);
  const b = new THREE.Color(base), a = new THREE.Color(accent || base);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    let col = b.clone(), hh = 0.5;
    const fuzz = hash3(x, y, 3) - 0.5;
    if (kind === 'felt') { hh = 0.5 + fuzz * 0.6 + (noise2(x * 0.3, y * 0.3) - 0.5) * 0.5; col.offsetHSL(0, 0, fuzz * 0.05); }
    if (kind === 'linen') { hh = ((x % 4 < 2) !== (y % 4 < 2) ? 0.8 : 0.3) + fuzz * 0.3; col.offsetHSL(0, 0, fuzz * 0.04); }
    if (kind === 'cord') { hh = 0.5 + 0.5 * Math.sin((x / S) * Math.PI * 2 * 16); col.offsetHSL(0, 0, (hh - 0.5) * 0.06); }
    if (kind === 'gingham') {
      const gx = Math.floor(x / 16) % 2, gy = Math.floor(y / 16) % 2;
      col = gx && gy ? a.clone() : gx || gy ? b.clone().lerp(a, 0.5) : b.clone();
      hh = ((x % 4 < 2) !== (y % 4 < 2) ? 0.7 : 0.35);
    }
    if (kind === 'plaid') {
      const sx = (x % 32) < 6, sy = (y % 32) < 6, tx = (x % 32) === 14, ty = (y % 32) === 14;
      if (sx || sy) col = b.clone().lerp(a, sx && sy ? 0.9 : 0.55);
      if (tx || ty) col = new THREE.Color('#F3E6C8');
      hh = ((x + y) % 4 < 2 ? 0.7 : 0.35);
    }
    if (kind === 'dots') {
      const dx = (x % 32) - 16, dy = (y % 32) - 16;
      if (dx * dx + dy * dy < 22) col = a.clone();
      hh = 0.5 + fuzz * 0.4;
    }
    h[y * S + x] = hh;
    img.data.set([col.r * 255, col.g * 255, col.b * 255, 255], (y * S + x) * 4);
  }
  ctx.putImageData(img, 0, 0);
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace;
  const nrm = new THREE.CanvasTexture(normalMap(h, S, S, kind === 'felt' ? 1.2 : 2));
  for (const t of [map, nrm]) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; }
  return (FABRICS[key] = { map, nrm, base: b });
}
function clothMat(f, repeat = 1, sheen = '#FFF1DC') {
  const map = f.map.clone(), nrm = f.nrm.clone();
  map.repeat.set(repeat, repeat); nrm.repeat.set(repeat, repeat);
  map.needsUpdate = nrm.needsUpdate = true;
  return new THREE.MeshPhysicalMaterial({ map, normalMap: nrm, normalScale: new THREE.Vector2(0.6, 0.6), roughness: 0.95, sheen: 1, sheenColor: new THREE.Color(sheen), sheenRoughness: 0.55 });
}

// 바위와 흙 느낌의 천들
const ROCKS = [
  () => fabric('r1', '#8C6A52', 'felt'), () => fabric('r2', '#A47E5E', 'cord'), () => fabric('r3', '#D8C3A0', 'linen'),
  () => fabric('r4', '#7A5A4C', 'plaid', '#C8A07A'), () => fabric('r5', '#C9A27E', 'dots', '#F2E4CC'), () => fabric('r6', '#9C7A6A', 'gingham', '#E3CDB4'),
  () => fabric('r7', '#8E9A78', 'felt'), () => fabric('r8', '#B5876A', 'linen'), () => fabric('r9', '#C47A5A', 'cord'),
  () => fabric('r10', '#7E8C9A', 'linen'), () => fabric('r11', '#E6D2B0', 'plaid', '#B86A4A'),
];
const SKIES = [() => fabric('s1', '#BFD9EE', 'gingham', '#8FB8DC'), () => fabric('s2', '#F6D9B5', 'linen'), () => fabric('s3', '#E9B9A8', 'dots', '#F6E2CC')];

// ---------- 장면 ----------
const scene = new THREE.Scene();
scene.background = new THREE.Color('#3A2A24');
const wallStitches = [], catStitches = [];   // 바늘땀 (시작, 끝, 색). 고양이 몸의 땀은 고양이와 함께 흔들림
let stitchList = wallStitches;
const threadCol = new THREE.Color('#F4E7CF');

function addStitch(a, b, col = threadCol) { stitchList.push({ a: a.clone(), b: b.clone(), col }); }
function runStitch(pts, gap = 0.13, len = 0.075, col) {
  // 점들을 이은 선을 따라 꿰맨 땀
  for (let i = 0; i < pts.length - 1; i++) {
    const p = pts[i], q = pts[i + 1];
    const L = p.distanceTo(q);
    for (let s = gap / 2; s + len < L; s += gap) {
      addStitch(p.clone().lerp(q, s / L), p.clone().lerp(q, (s + len) / L), col);
    }
  }
}

// 퀼트 절벽: 줄마다 폭이 다른 천 조각을 붙이고, 가운데를 볼록하게 솜을 넣는다
const WALL_Z = -0.35;
const patches = [];
let y = 4.6;
while (y > -7.6) {
  const rh = 0.9 + rnd() * 0.8;
  let x = -8.2 + rnd() * 0.6 - 0.6;
  while (x < 8.4) {
    const w = 0.9 + rnd() * 1.3;
    const cx = x + w / 2, cy = y - rh / 2;
    const sky = cy > 2.1 - (cx - 2.5) * 0.35 && cx > 1.5;
    patches.push({ x: cx, y: cy, w, h: rh, sky, f: (sky ? SKIES : ROCKS)[Math.floor(rnd() * (sky ? SKIES.length : ROCKS.length))]() });
    x += w;
  }
  y -= rh;
}
const puffZ = (u, v, puff) => puff * Math.pow(Math.max(0, Math.sin(Math.PI * u) * Math.sin(Math.PI * v)), 0.55);
for (const p of patches) {
  const puff = 0.1 + rnd() * 0.12;
  const g = new THREE.PlaneGeometry(p.w - 0.03, p.h - 0.03, 10, 10);
  const P = g.attributes.position;
  for (let i = 0; i < P.count; i++) {
    const u = P.getX(i) / (p.w - 0.03) + 0.5, v = P.getY(i) / (p.h - 0.03) + 0.5;
    P.setZ(i, puffZ(u, v, puff));
  }
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, clothMat(p.f, Math.max(p.w, p.h) * 0.9, p.sky ? '#FFFFFF' : '#FFE6C8'));
  m.position.set(p.x, p.y, WALL_Z);
  m.castShadow = m.receiveShadow = true;
  scene.add(m);
  // 가장자리 안쪽을 한 바퀴 꿰맴
  const ins = 0.08, hw = (p.w - 0.03) / 2 - ins, hh = (p.h - 0.03) / 2 - ins;
  const zAt = (lx, ly) => WALL_Z + puffZ(lx / (p.w - 0.03) + 0.5, ly / (p.h - 0.03) + 0.5, puff) + 0.012;
  const ring = [];
  const N = 24;
  for (let k = 0; k <= N; k++) {
    const t = k / N * 4, side = Math.floor(t) % 4, f = t - Math.floor(t);
    const lx = side === 0 ? -hw + 2 * hw * f : side === 1 ? hw : side === 2 ? hw - 2 * hw * f : -hw;
    const ly = side === 0 ? -hh : side === 1 ? -hh + 2 * hh * f : side === 2 ? hh : hh - 2 * hh * f;
    ring.push(V(p.x + lx, p.y + ly, zAt(lx, ly)));
  }
  runStitch(ring);
}

// 해 아플리케 (펠트 동그라미 + 감침질)
{
  const c = V(5.6, 3.3, WALL_Z + 0.24);
  const sun = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.75, 0.06, 40), clothMat(fabric('sun', '#F6C04E', 'felt'), 1.5, '#FFF4C0'));
  sun.rotation.x = Math.PI / 2; sun.position.copy(c); sun.castShadow = true; scene.add(sun);
  for (let k = 0; k < 28; k++) {
    const a = k / 28 * Math.PI * 2;
    addStitch(V(c.x + Math.cos(a) * 0.6, c.y + Math.sin(a) * 0.6, c.z + 0.035), V(c.x + Math.cos(a) * 0.8, c.y + Math.sin(a) * 0.8, c.z), new THREE.Color('#B8631E'));
  }
}

// 이끼 아플리케 몇 장
for (const [mx, my] of [[-3.3, -0.4], [3.1, -2.6], [-1.6, 1.7], [-5.2, -4.4]]) {
  const shape = new THREE.Shape();
  for (let k = 0; k <= 24; k++) {
    const a = k / 24 * Math.PI * 2, r = 0.42 + Math.sin(a * 5) * 0.06 + Math.sin(a * 3 + 1) * 0.04;
    const px = Math.cos(a) * r * 1.4, py = Math.sin(a) * r * 0.7;
    k ? shape.lineTo(px, py) : shape.moveTo(px, py);
  }
  const m = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth: 0.05, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.03, bevelSegments: 2 }), clothMat(fabric('moss', '#6E8C4F', 'felt'), 1, '#D8F0B0'));
  m.position.set(mx, my, WALL_Z + 0.2); m.castShadow = true; scene.add(m);
  const ring = [];
  for (let k = 0; k <= 30; k++) { const a = k / 30 * Math.PI * 2, r = 0.34 + Math.sin(a * 5) * 0.05; ring.push(V(mx + Math.cos(a) * r * 1.4, my + Math.sin(a) * r * 0.7, WALL_Z + 0.29)); }
  runStitch(ring, 0.1, 0.06, new THREE.Color('#E9F2C8'));
}

// 발판: 솜 넣은 천 두루마리 + 윗면 땀
function ledge(x, yTop, w) {
  const g = new THREE.CapsuleGeometry(0.2, w - 0.4, 6, 16);
  g.rotateZ(Math.PI / 2);
  const m = new THREE.Mesh(g, clothMat(fabric('ledge', '#D9B486', 'plaid', '#A4744E'), 2, '#FFF0D0'));
  m.scale.set(1, 1, 2.2);
  m.position.set(x, yTop - 0.2, 0.25);
  m.castShadow = m.receiveShadow = true;
  scene.add(m);
  runStitch([V(x - w / 2 + 0.25, yTop + 0.005, 0.25), V(x + w / 2 - 0.25, yTop + 0.005, 0.25)], 0.14, 0.08, new THREE.Color('#7A3E2A'));
}
ledge(0, 0.02, 2.6); ledge(-2.2, -3.6, 2.0); ledge(2.4, 1.9, 2.0);

// ---------- 펠트 고양이 인형 ----------
const catRoot = new THREE.Group();
const pivot = new THREE.Group(); pivot.position.set(0, 0.05, 0.8);
catRoot.position.set(0, -0.05, -0.8);
pivot.add(catRoot); scene.add(pivot);
stitchList = catStitches;
{
  const feltN = fabric('catfelt', '#FFFFFF', 'felt');
  const nrm = feltN.nrm.clone(); nrm.repeat.set(3, 3); nrm.needsUpdate = true;
  const mat = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 1, sheen: 1, sheenColor: new THREE.Color('#FFD9AA'), sheenRoughness: 0.5, normalMap: nrm, normalScale: new THREE.Vector2(0.5, 0.5) });
  const body = clayMesh(mat, 60, true, true);
  body.castShadow = body.receiveShadow = true;
  catRoot.add(body);

  // 표면 위의 점 찾기: 앞쪽에서 안으로 들어가며 경계를 찾음
  const surf = (x, y, z0 = 2) => { for (let z = z0; z > -0.2; z -= 0.01) if (catSDF(V(x, y, z)) < 0) return V(x, y, z + 0.015); return null; };

  // 단추 눈 (구멍 4개 + 실)
  const btnMat = new THREE.MeshPhysicalMaterial({ color: '#1E1714', roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.15 });
  for (const e of EYES) {
    const p = surf(e.x, e.y); if (!p) continue;
    const b = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.045, 24), btnMat);
    b.rotation.x = Math.PI / 2; b.position.copy(p).add(V(0, 0, 0.02)); b.castShadow = true; catRoot.add(b);
    addStitch(p.clone().add(V(-0.035, -0.035, 0.05)), p.clone().add(V(0.035, 0.035, 0.05)), new THREE.Color('#E8DCC4'));
    addStitch(p.clone().add(V(0.035, -0.035, 0.05)), p.clone().add(V(-0.035, 0.035, 0.05)), new THREE.Color('#E8DCC4'));
  }
  // 수놓은 코와 입
  const n = surf(NOSE.x, NOSE.y);
  if (n) {
    const pink = new THREE.Color('#E07A8E');
    for (let k = -2; k <= 2; k++) addStitch(n.clone().add(V(k * 0.018, 0.03, 0.01)), n.clone().add(V(0, -0.025, 0.01)), pink);
    const m1 = surf(-0.08, NOSE.y - 0.1), m2 = surf(0.08, NOSE.y - 0.1), mc = surf(0, NOSE.y - 0.06);
    if (m1 && m2 && mc) { addStitch(mc, m1, new THREE.Color('#5A2E28')); addStitch(mc, m2, new THREE.Color('#5A2E28')); }
  }
  // 수염: 실 세 가닥씩
  for (const s of [-1, 1]) for (let k = -1; k <= 1; k++) {
    const a = surf(s * 0.17, NOSE.y - 0.03 + k * 0.03);
    if (a) addStitch(a, a.clone().add(V(s * 0.45, k * 0.08 + 0.03, -0.05)), new THREE.Color('#F7EEDD'));
  }
  // 배 가운데 솔기
  const seam = [];
  for (let yy = -1.55; yy > -2.6; yy -= 0.08) { const p = surf(0, yy); if (p) seam.push(p); }
  runStitch(seam, 0.1, 0.06, new THREE.Color('#B8631E'));
  // 머리와 몸이 만나는 목 둘레 솔기 (앞쪽 반 바퀴)
  const neck = [];
  for (let x = -0.42; x <= 0.42; x += 0.06) { const p = surf(x, -1.52 - Math.abs(x) * 0.15); if (p) neck.push(p); }
  runStitch(neck, 0.1, 0.06, new THREE.Color('#B8631E'));

  // 보풀: 몸 표면에서 삐져나온 짧은 털실
  const pos = body.geometry.attributes.position, nor = body.geometry.attributes.normal;
  const verts = [], cols = [];
  for (let i = 0; i < 1600; i++) {
    const vi = Math.floor(rnd() * body.count);
    const p = V(pos.getX(vi), pos.getY(vi), pos.getZ(vi)).multiplyScalar(CLAY_S).add(CLAY_C);
    const nn = V(nor.getX(vi), nor.getY(vi), nor.getZ(vi)).normalize();
    const dir = nn.clone().add(V(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).multiplyScalar(1.4)).normalize();
    const q = p.clone().add(dir.multiplyScalar(0.012 + rnd() * 0.025));
    verts.push(p.x, p.y, p.z, q.x, q.y, q.z);
    const c = catColor(p, false).clone().offsetHSL(0, -0.05, 0.05);
    cols.push(c.r, c.g, c.b, c.r, c.g, c.b);
  }
  const fz = new THREE.BufferGeometry();
  fz.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
  fz.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
  catRoot.add(new THREE.LineSegments(fz, new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.45 })));
}

// 바늘땀을 한 번에 그리기 (가는 막대 수천 개)
function stitchMesh(list) {
  const geo = new THREE.BoxGeometry(1, 0.016, 0.016);
  geo.translate(0.5, 0, 0);
  const im = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ roughness: 0.7 }), list.length);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3();
  list.forEach((st, i) => {
    const d = st.b.clone().sub(st.a);
    q.setFromUnitVectors(V(1, 0, 0), d.clone().normalize());
    s.set(d.length(), 1, 1);
    m.compose(st.a, q, s);
    im.setMatrixAt(i, m); im.setColorAt(i, st.col);
  });
  im.castShadow = true;
  return im;
}
scene.add(stitchMesh(wallStitches));
catRoot.add(stitchMesh(catStitches));

// ---------- 빛: 탁상 스탠드처럼 따뜻한 빛 하나 + 부드러운 채움빛 ----------
scene.add(new THREE.HemisphereLight('#FFEFDC', '#6A5048', 1.25));
const key = new THREE.DirectionalLight('#FFD2A0', 2.6);
key.position.set(6, 7, 7); key.target.position.set(0, -1.4, 0);
key.castShadow = true;
key.shadow.mapSize.set(2048, 2048);
Object.assign(key.shadow.camera, { left: -8, right: 8, top: 7, bottom: -8, near: 1, far: 30 });
key.shadow.radius = 6; key.shadow.blurSamples = 16; key.shadow.bias = -0.0005;
scene.add(key, key.target);

// ---------- 화면 ----------
const canvas = document.getElementById('felt');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(1.5, window.devicePixelRatio || 1));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.VSMShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.25;
const camera = new THREE.PerspectiveCamera(28, 16 / 9, 0.1, 80);

const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
const ao = new GTAOPass(scene, camera, 960, 540);
ao.updateGtaoMaterial({ radius: 0.5, distanceExponent: 1.5, thickness: 1, scale: 1.2 });
composer.addPass(ao);
const bokeh = new BokehPass(scene, camera, { focus: 9.5, aperture: 0.0035, maxblur: 0.008 });
composer.addPass(bokeh);
// 필름 느낌: 따뜻한 색 곡선, 가장자리 어둡게, 입자
const film = new ShaderPass({
  uniforms: { tDiffuse: { value: null }, uTime: { value: 0 } },
  vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
  fragmentShader: `
    uniform sampler2D tDiffuse; uniform float uTime; varying vec2 vUv;
    float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
    void main(){
      vec3 c = texture2D(tDiffuse, vUv).rgb;
      c = mix(c, c * c * (3.0 - 2.0 * c), 0.35);            // 살짝 S자 곡선
      c *= vec3(1.04, 1.0, 0.93);                          // 따뜻하게
      c += vec3(0.025, 0.015, 0.0) * (1.0 - c);             // 어두운 곳을 살짝 들어 올림
      float v = smoothstep(0.95, 0.35, length(vUv - 0.5)); c *= mix(0.78, 1.0, v);
      c += (h(vUv * 900.0 + uTime) - 0.5) * 0.035;          // 필름 입자
      gl_FragColor = vec4(c, 1.0);
    }`,
});
composer.addPass(film);
composer.addPass(new OutputPass());

function resize() {
  const w = canvas.clientWidth, h = canvas.clientHeight;
  renderer.setSize(w, h, false);
  composer.setSize(w, h);
  camera.aspect = w / h; camera.updateProjectionMatrix();
}
new ResizeObserver(resize).observe(canvas);

// ---------- 조작 ----------
let fps = 12, orbit = true;
document.getElementById('fps').addEventListener('input', (e) => {
  const v = +e.target.value;
  fps = v >= 30 ? 60 : v;
  document.getElementById('fpsLabel').textContent = v >= 30 ? '부드럽게' : `초당 ${v}장`;
});
document.getElementById('aoToggle').addEventListener('click', (e) => { ao.enabled = !ao.enabled; e.currentTarget.textContent = ao.enabled ? '주름 그림자 끄기' : '주름 그림자 켜기'; });
document.getElementById('lensToggle').addEventListener('click', (e) => { bokeh.enabled = !bokeh.enabled; e.currentTarget.textContent = bokeh.enabled ? '초점 흐림 끄기' : '초점 흐림 켜기'; });
document.getElementById('orbitToggle').addEventListener('click', (e) => { orbit = !orbit; e.currentTarget.textContent = orbit ? '카메라 멈추기' : '카메라 돌리기'; });

let t = 0, last = performance.now();
function frame(now) {
  now = now || performance.now();
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (orbit) t += dt;
  const a = Math.sin(t * 0.3) * 0.35;
  camera.position.set(Math.sin(a) * 10 + 0.2, -0.6 + Math.sin(t * 0.21) * 0.4, Math.cos(a) * 10);
  camera.lookAt(0.15, -1.35, 0.5);
  // 인형 동작은 스톱모션처럼 정해진 장 수로만 바뀜
  const st = Math.floor((now / 1000) * fps) / fps;
  pivot.rotation.z = Math.sin(st * 1.7) * 0.06;
  catRoot.scale.setScalar(1 + Math.sin(st * 3.1) * 0.008);
  film.uniforms.uTime.value = Math.floor(now / 80);
  composer.render();
  requestAnimationFrame(frame);
}
resize();
frame();
window.__ready = true;
