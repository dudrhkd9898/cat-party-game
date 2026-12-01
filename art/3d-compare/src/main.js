// 3D 고양이 만드는 방법 6가지 비교: 같은 암벽, 같은 빛, 고양이만 다르게
import * as THREE from 'three';
import { MarchingCubes } from 'three/examples/jsm/objects/MarchingCubes.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

// ---------- 공통 ----------
const COL = {
  orange: new THREE.Color('#F29E38'),
  dark: new THREE.Color('#C46F1C'),
  cream: new THREE.Color('#FFEBCB'),
  pink: new THREE.Color('#F29BAE'),
  eye: new THREE.Color('#2A1D18'),
};

// 4단계 계단식 명암 (툰)
const gradientMap = (() => {
  const d = new Uint8Array([70, 140, 205, 255]);
  const t = new THREE.DataTexture(d, 4, 1, THREE.RedFormat);
  t.minFilter = t.magFilter = THREE.NearestFilter;
  t.needsUpdate = true;
  return t;
})();

// 결정적 난수와 값 노이즈
function hash3(x, y, z) {
  let h = (x * 374761393 + y * 668265263 + z * 2147483647) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
function noise2(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const s = (t) => t * t * (3 - 2 * t);
  const a = hash3(xi, yi, 7), b = hash3(xi + 1, yi, 7), c = hash3(xi, yi + 1, 7), d = hash3(xi + 1, yi + 1, 7);
  const u = s(xf), v = s(yf);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

// ---------- 고양이 모양을 거리 함수로 (게임 좌표: y 위, z 앞, 발판 윗면 y=0) ----------
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const tmp = new THREE.Vector3();
function sdEllipsoid(p, c, r) {
  const x = (p.x - c.x) / r.x, y = (p.y - c.y) / r.y, z = (p.z - c.z) / r.z;
  const k0 = Math.hypot(x, y, z);
  const k1 = Math.hypot(x / r.x, y / r.y, z / r.z);
  return k0 * (k0 - 1) / Math.max(k1, 1e-6);
}
function sdCapsule(p, a, b, r) {
  const pa = tmp.copy(p).sub(a), ba = b.clone().sub(a);
  const h = Math.min(1, Math.max(0, pa.dot(ba) / ba.dot(ba)));
  return pa.sub(ba.multiplyScalar(h)).length() - r;
}
function sdRoundCone(p, a, b, r1, r2) {
  const ba = b.clone().sub(a), l2 = ba.dot(ba), rr = r1 - r2, a2 = l2 - rr * rr, il2 = 1 / l2;
  const pa = p.clone().sub(a), y = pa.dot(ba), z = y - l2;
  const w = pa.clone().multiplyScalar(l2).sub(ba.clone().multiplyScalar(y));
  const x2 = w.dot(w), y2 = y * y * l2, z2 = z * z * l2;
  const k = Math.sign(rr) * rr * rr * x2;
  if (Math.sign(z) * a2 * z2 > k) return Math.sqrt(x2 + z2) * il2 - r2;
  if (Math.sign(y) * a2 * y2 < k) return Math.sqrt(x2 + y2) * il2 - r1;
  return (Math.sqrt(x2 * a2 * il2) + y * rr) * il2 - r1;
}
function smin(a, b, k) {
  const h = Math.max(k - Math.abs(a - b), 0) / k;
  return Math.min(a, b) - h * h * k * 0.25;
}

const TAIL = [V(0.35, -2.55, 0.35), V(0.85, -2.75, 0.45), V(1.12, -2.3, 0.55), V(1.05, -1.8, 0.62)];
const EYES = [V(-0.22, -0.98, 1.2), V(0.22, -0.98, 1.2)];
const NOSE = V(0, -1.13, 1.27);

function catSDF(p, k = 0.12) {
  let d = sdEllipsoid(p, V(0, -1.05, 0.75), V(0.62, 0.55, 0.55));
  d = smin(d, sdEllipsoid(p, V(0, -2.0, 0.6), V(0.55, 0.75, 0.5)), k);
  for (const s of [-1, 1]) {
    d = smin(d, sdCapsule(p, V(s * 0.45, -1.5, 0.68), V(s * 0.5, -0.05, 0.78), 0.17), k);
    d = smin(d, sdEllipsoid(p, V(s * 0.5, 0.05, 0.82), V(0.24, 0.18, 0.22)), k * 0.6);
    d = smin(d, sdCapsule(p, V(s * 0.28, -2.45, 0.62), V(s * 0.3, -3.0, 0.72), 0.18), k);
    d = smin(d, sdRoundCone(p, V(s * 0.3, -0.75, 0.72), V(s * 0.44, -0.4, 0.7), 0.2, 0.04), k * 0.5);
  }
  for (let i = 0; i < TAIL.length - 1; i++) d = smin(d, sdCapsule(p, TAIL[i], TAIL[i + 1], 0.11), k * 0.6);
  return d;
}

// 몸 색: 주황 바탕, 머리 위와 옆구리 줄무늬, 배와 발끝은 크림
function catColor(p, withFace = true) {
  if (withFace) {
    for (const e of EYES) if (p.distanceTo(e) < 0.11) return COL.eye;
    if (p.distanceTo(NOSE) < 0.07) return COL.pink;
  }
  if (p.y > -0.15) return COL.cream;
  if (p.z > 1.0 && p.y < -1.15 && p.y > -2.6 && Math.abs(p.x) < 0.35) return COL.cream;
  if ((p.y > -1.2 && p.y < -0.7 && p.z < 0.95 && Math.sin(p.x * 14) > 0.55) ||
      (p.y < -1.6 && p.y > -2.5 && Math.abs(p.x) > 0.32 && Math.sin(p.y * 11) > 0.5)) return COL.dark;
  return COL.orange;
}

const toon = (opts) => new THREE.MeshToonMaterial({ gradientMap, ...opts });

function faceBits(group, scale = 1, push = 0) {
  const eyeMat = new THREE.MeshBasicMaterial({ color: COL.eye });
  const shine = new THREE.MeshBasicMaterial({ color: 0xffffff });
  for (const e of EYES) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.085 * scale, 12, 8), eyeMat);
    m.position.copy(e).add(V(0, 0, 0.03 + push)); m.scale.set(1, 1.3, 0.7); group.add(m);
    const s = new THREE.Mesh(new THREE.SphereGeometry(0.025 * scale, 6, 4), shine);
    s.position.copy(e).add(V(0.03, 0.05, 0.1 + push)); group.add(s);
  }
  const n = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), toon({ color: COL.pink }));
  n.position.copy(NOSE).add(V(0, 0, 0.02 + push)); n.scale.set(1.2, 0.8, 0.8); group.add(n);
}

// ---------- 1. 복셀 ----------
function buildVoxel() {
  const g = new THREE.Group();
  const step = 0.105;
  const cells = [];
  const filled = (x, y, z) => catSDF(V(x, y, z), 0.06) < 0;
  for (let x = -0.9; x <= 1.35; x += step) for (let y = -3.2; y <= 0.35; y += step) for (let z = 0.05; z <= 1.45; z += step) {
    if (!filled(x, y, z)) continue;
    // 겉에 드러난 블록만
    if (filled(x + step, y, z) && filled(x - step, y, z) && filled(x, y + step, z) && filled(x, y - step, z) && filled(x, y, z + step) && filled(x, y, z - step)) continue;
    cells.push(V(x, y, z));
  }
  const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(step, step, step), toon({}), cells.length);
  const m = new THREE.Matrix4();
  cells.forEach((c, i) => {
    m.makeTranslation(c.x, c.y, c.z);
    mesh.setMatrixAt(i, m);
    const col = catColor(c).clone();
    if (col.equals(COL.eye)) col.set('#1A120E');
    mesh.setColorAt(i, col);
  });
  mesh.castShadow = true;
  g.add(mesh);
  // 귀 안쪽 분홍 블록 몇 개
  return g;
}

// ---------- 2. 점토 (거리 함수 → 매끈한 면) ----------
const CLAY_C = V(0.2, -1.4, 0.75), CLAY_S = 1.9;
function clayMesh(material, res = 60, withColors = true) {
  const mc = new MarchingCubes(res, material, false, withColors, 120000);
  mc.isolation = 80;
  const half = mc.halfsize;
  const p = new THREE.Vector3();
  for (let z = 0; z < res; z++) for (let y = 0; y < res; y++) for (let x = 0; x < res; x++) {
    p.set((x - half) / half, (y - half) / half, (z - half) / half).multiplyScalar(CLAY_S).add(CLAY_C);
    const q = z * mc.size2 + y * mc.size + x;
    mc.field[q] = 80 - catSDF(p) * 500;
    if (withColors) {
      const c = catColor(p, false);
      mc.palette[q * 3] = c.r; mc.palette[q * 3 + 1] = c.g; mc.palette[q * 3 + 2] = c.b;
    }
  }
  mc.update();
  mc.position.copy(CLAY_C);
  mc.scale.setScalar(CLAY_S);
  return mc;
}
function buildClay() {
  const g = new THREE.Group();
  const mc = clayMesh(toon({ vertexColors: true }));
  mc.castShadow = true;
  g.add(mc);
  faceBits(g);
  return g;
}

// ---------- 3. 로우폴리 ----------
function buildLowPoly() {
  const g = new THREE.Group();
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true });
  const r = (() => { let s = 3; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
  const add = (geo, pos, jitter = 0) => {
    let gg = geo.index ? geo.toNonIndexed() : geo;
    const P = gg.attributes.position;
    if (jitter) for (let i = 0; i < P.count; i++) {
      // 같은 자리 꼭짓점은 같이 움직이게 좌표로 난수를 정함
      const k = hash3(Math.round(P.getX(i) * 100), Math.round(P.getY(i) * 100), Math.round(P.getZ(i) * 100));
      P.setXYZ(i, P.getX(i) * (1 + (k - 0.5) * jitter), P.getY(i) * (1 + (hash3(k * 1e6 | 0, 1, 2) - 0.5) * jitter), P.getZ(i));
    }
    const m = new THREE.Mesh(gg, mat);
    m.position.copy(pos);
    m.updateMatrixWorld();
    const cols = new Float32Array(P.count * 3);
    const w = new THREE.Vector3();
    for (let i = 0; i < P.count; i += 3) {
      w.set(0, 0, 0);
      for (let j = 0; j < 3; j++) w.add(V(P.getX(i + j), P.getY(i + j), P.getZ(i + j)));
      w.multiplyScalar(1 / 3).applyMatrix4(m.matrixWorld);
      const c = catColor(w, false);
      for (let j = 0; j < 3; j++) cols.set([c.r, c.g, c.b], (i + j) * 3);
    }
    gg.setAttribute('color', new THREE.BufferAttribute(cols, 3));
    m.castShadow = true;
    g.add(m);
    return m;
  };
  const ico = (d, sx, sy, sz) => { const geo = new THREE.IcosahedronGeometry(1, d); geo.scale(sx, sy, sz); return geo; };
  add(ico(1, 0.62, 0.55, 0.55), V(0, -1.05, 0.75), 0.12);
  add(ico(1, 0.55, 0.75, 0.5), V(0, -2.0, 0.6), 0.1);
  const limb = (a, b, r1, r2, seg) => {
    const len = a.distanceTo(b);
    const geo = new THREE.CylinderGeometry(r2, r1, len, seg, 1);
    const m = add(geo, a.clone().add(b).multiplyScalar(0.5));
    m.quaternion.setFromUnitVectors(V(0, 1, 0), b.clone().sub(a).normalize());
    return m;
  };
  for (const s of [-1, 1]) {
    limb(V(s * 0.45, -1.5, 0.68), V(s * 0.5, -0.05, 0.78), 0.17, 0.15, 5);
    add(ico(0, 0.24, 0.18, 0.22), V(s * 0.5, 0.05, 0.82));
    limb(V(s * 0.28, -2.45, 0.62), V(s * 0.3, -3.0, 0.72), 0.18, 0.16, 5);
    const ear = add(new THREE.ConeGeometry(0.22, 0.44, 4), V(s * 0.37, -0.56, 0.72));
    ear.rotation.z = -s * 0.35;
  }
  const curve = new THREE.CatmullRomCurve3(TAIL);
  add(new THREE.TubeGeometry(curve, 6, 0.11, 4, false), V(0, 0, 0));
  const eyeMat = new THREE.MeshBasicMaterial({ color: COL.eye });
  for (const e of EYES) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.17, 0.08), eyeMat); m.position.copy(e).add(V(0, 0, 0.04)); g.add(m); }
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.08, 3), new THREE.MeshLambertMaterial({ color: COL.pink, flatShading: true }));
  nose.position.copy(NOSE); nose.rotation.x = Math.PI; g.add(nose);
  return g;
}

// ---------- 4. 점토 + 털 (껍질 여러 겹) ----------
function buildFur(lightDir) {
  const g = new THREE.Group();
  const base = clayMesh(toon({ vertexColors: true }), 56);
  base.castShadow = true;
  g.add(base);
  const geo = base.geometry.clone();
  geo.setDrawRange(0, base.count);
  const LAYERS = 16;
  for (let i = 1; i <= LAYERS; i++) {
    const mat = new THREE.ShaderMaterial({
      uniforms: { uLayer: { value: i / LAYERS }, uLen: { value: 0.11 / CLAY_S }, uLight: { value: lightDir } },
      vertexShader: `
        uniform float uLayer; uniform float uLen;
        attribute vec3 color;
        varying vec3 vCol; varying vec3 vN; varying vec3 vP;
        void main() {
          vec3 nn = normalize(normal);
          vec3 p = position + nn * uLayer * uLen;
          p.y -= uLayer * uLayer * uLen * 0.35;
          vCol = color; vP = position;
          vN = normalize(mat3(modelMatrix) * nn);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
        }`,
      fragmentShader: `
        uniform float uLayer; uniform vec3 uLight;
        varying vec3 vCol; varying vec3 vN; varying vec3 vP;
        float h(vec3 q) { return fract(sin(dot(q, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }
        void main() {
          float strand = h(floor(vP * 70.0));
          if (strand < uLayer * 1.05) discard;
          float d = max(dot(normalize(vN), normalize(uLight)), 0.0);
          d = floor(d * 3.0 + 0.5) / 3.0;
          vec3 c = vCol * mix(0.55, 1.0, uLayer) * (0.55 + 0.6 * d) * vec3(1.05, 0.98, 0.9);
          gl_FragColor = vec4(c, 1.0);
          #include <colorspace_fragment>
        }`,
    });
    const shell = new THREE.Mesh(geo, mat);
    shell.position.copy(base.position);
    shell.scale.copy(base.scale);
    g.add(shell);
  }
  faceBits(g, 1.2, 0.09);
  return g;
}

// ---------- 5. HD-2D (픽셀 고양이를 3D 공간에 세움) ----------
function buildSprite() {
  const g = new THREE.Group();
  const spr = SCENES.climber('cheese', 2);
  const c = document.createElement('canvas');
  c.width = spr.w; c.height = spr.h;
  const ctx = c.getContext('2d');
  for (let y = 0; y < spr.h; y++) for (let x = 0; x < spr.w; x++) {
    const col = spr.data[y][x];
    if (col) { ctx.fillStyle = col; ctx.fillRect(x, y, 1, 1); }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.magFilter = tex.minFilter = THREE.NearestFilter;
  tex.colorSpace = THREE.SRGBColorSpace;
  const px = 0.1;
  const plane = new THREE.Mesh(
    new THREE.PlaneGeometry(spr.w * px, spr.h * px),
    new THREE.MeshLambertMaterial({ map: tex, alphaTest: 0.5, side: THREE.DoubleSide, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.45 })
  );
  plane.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: tex, alphaTest: 0.5 });
  plane.castShadow = true;
  // 앞발(그림 맨 위)이 발판 윗면에 오도록
  plane.position.set(0.05, 0.25 - (spr.h * px) / 2, 0.95);
  g.add(plane);
  g.userData.billboard = plane;
  return g;
}

// ---------- 6. Blender에서 만든 모델 ----------
function buildBlender(done) {
  const g = new THREE.Group();
  const bin = Uint8Array.from(atob(window.CAT_GLB_B64), (ch) => ch.charCodeAt(0));
  new GLTFLoader().parse(bin.buffer, '', (gltf) => {
    gltf.scene.traverse((o) => {
      if (!o.isMesh) return;
      o.castShadow = true;
      const old = o.material;
      // 장면의 다른 고양이와 같은 계단식 명암으로 맞춤
      o.material = toon({ color: old.color, map: old.map || null, vertexColors: !!o.geometry.attributes.color });
    });
    g.add(gltf.scene);
    done && done();
  }, (e) => console.error(e));
  return g;
}

// ---------- 암벽 무대 ----------
function buildStage(scene) {
  scene.background = new THREE.Color('#F4C9A0');
  scene.fog = new THREE.Fog('#F4C9A0', 9, 20);

  const wall = new THREE.PlaneGeometry(16, 12, 96, 72);
  const P = wall.attributes.position;
  const cols = new Float32Array(P.count * 3);
  const rock = ['#7A5A55', '#9A7663', '#BC9573', '#D9B486'].map((h) => new THREE.Color(h));
  for (let i = 0; i < P.count; i++) {
    const x = P.getX(i), y = P.getY(i);
    const n = noise2(x * 0.9, y * 0.9) * 0.6 + noise2(x * 2.2, y * 2.2) * 0.4;
    const block = Math.floor(n * 4) / 4;                       // 계단처럼 각진 바위
    P.setZ(i, block * 0.55 + noise2(x * 5, y * 5) * 0.06);
    const c = rock[Math.min(3, Math.floor(n * 4.2))];
    cols.set([c.r, c.g, c.b], i * 3);
  }
  wall.setAttribute('color', new THREE.BufferAttribute(cols, 3));
  wall.computeVertexNormals();
  const wallMesh = new THREE.Mesh(wall, toon({ vertexColors: true }));
  wallMesh.position.set(0, -1.5, -0.35);
  wallMesh.receiveShadow = true;
  scene.add(wallMesh);

  const ledgeMat = toon({ color: '#E3C394' });
  const ledge = (x, y, w) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, 0.32, 1.0), ledgeMat);
    m.position.set(x, y - 0.16, 0.42);
    m.castShadow = m.receiveShadow = true;
    scene.add(m);
  };
  ledge(0, 0, 2.6);
  ledge(-2.2, -3.6, 2.0);
  ledge(2.4, 1.9, 2.0);

  // 이끼 몇 덩이
  const moss = toon({ color: '#6E8C4F' });
  for (const [x, y] of [[-3.1, -0.6], [2.9, -2.4], [-1.6, 1.6]]) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.35, 8, 6), moss);
    m.position.set(x, y, 0.2); m.scale.set(1.4, 0.5, 0.6); scene.add(m);
  }

  scene.add(new THREE.HemisphereLight('#FFE9C8', '#7A5A55', 1.3));
  const sun = new THREE.DirectionalLight('#FFD9A0', 2.4);
  sun.position.set(5, 6, 6);
  sun.target.position.set(0, -1.5, 0);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5, near: 1, far: 25 });
  sun.shadow.bias = -0.002;
  scene.add(sun, sun.target);
  return sun.position.clone().sub(sun.target.position).normalize();
}

// ---------- 패널 6개 ----------
const LIGHT_DIR = new THREE.Vector3(5, 7.5, 6).normalize();
const builders = [buildVoxel, buildClay, buildLowPoly, () => buildFur(LIGHT_DIR), buildSprite, buildBlender];

const renderer = new THREE.WebGLRenderer({ antialias: false });
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;

let RES = [200, 150];
const panels = [...document.querySelectorAll('[data-panel]')].map((el, i) => {
  const scene = new THREE.Scene();
  buildStage(scene);
  const cat = builders[i]();
  // 앞발을 축으로 살짝 흔들리게 할 받침
  const pivot = new THREE.Group();
  pivot.position.set(0, 0.05, 0.8);
  cat.position.set(0, -0.05, -0.8);
  pivot.add(cat);
  scene.add(pivot);
  const camera = new THREE.PerspectiveCamera(34, 4 / 3, 0.1, 60);
  const canvas = el.querySelector('canvas');
  return { el, scene, camera, pivot, cat, canvas, ctx: canvas.getContext('2d'), phase: i * 0.7 };
});

function setRes(w, h) {
  RES = [w, h];
  renderer.setSize(w, h, false);
  for (const p of panels) { p.canvas.width = w; p.canvas.height = h; p.ctx.imageSmoothingEnabled = false; }
}
setRes(200, 150);

const toggle = document.getElementById('pixelToggle');
toggle.addEventListener('click', () => {
  const pixel = RES[0] !== 200;
  setRes(...(pixel ? [200, 150] : [600, 450]));
  toggle.textContent = pixel ? '픽셀 효과 끄기' : '픽셀 효과 켜기';
  document.body.classList.toggle('smooth', !pixel);
});

let orbit = true;
const orbitBtn = document.getElementById('orbitToggle');
orbitBtn.addEventListener('click', () => { orbit = !orbit; orbitBtn.textContent = orbit ? '카메라 멈추기' : '카메라 돌리기'; });

let t = 0, last = performance.now();
function frame() {
  const now = performance.now();
  if (orbit) t += Math.min(0.05, (now - last) / 1000);
  last = now;
  for (const p of panels) {
    const a = Math.sin(t * 0.45 + p.phase) * 0.55;
    p.camera.position.set(Math.sin(a) * 7.4, -0.9 + Math.sin(t * 0.3) * 0.3, Math.cos(a) * 7.4);
    p.camera.lookAt(0.15, -1.45, 0.6);
    p.pivot.rotation.z = Math.sin(t * 1.6 + p.phase) * 0.05;
    const bb = p.cat.userData.billboard;
    if (bb) bb.rotation.y = Math.atan2(p.camera.position.x - 0, p.camera.position.z - 0.95);
    renderer.render(p.scene, p.camera);
    p.ctx.drawImage(renderer.domElement, 0, 0);
  }
  requestAnimationFrame(frame);
}
frame();
window.__ready = true;
window.__panels = panels;
