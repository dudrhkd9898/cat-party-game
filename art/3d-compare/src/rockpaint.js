// 코드로 그린 픽셀 바위 무늬와, 그 무늬를 입힌 암벽 무대 (Pixel Village 방식)
import * as THREE from 'three';
import { noise2, clayMesh, faceBits } from './cats.js';

const { PAL, bayer, rockField } = PIX;
const PPM = 32; // 1미터당 픽셀 수 (Pixel Village와 같은 밀도)

// ---------- 코드로 그린 픽셀 무늬 + 높이 ----------
// 바위 덩어리: 가운데가 높고 금(틈)이 낮다. 색은 시안 팔레트를 디더로 섞는다
function paintRock(wPx, hPx, seed, cell) {
  const c = document.createElement('canvas'); c.width = wPx; c.height = hPx;
  const ctx = c.getContext('2d');
  const img = ctx.createImageData(wPx, hPx);
  const height = new Float32Array(wPx * hPx);
  const field = rockFieldSized(seed, cell, wPx, hPx);
  const shades = [PAL.r2, PAL.r3, PAL.r4, PAL.r5].map(hex);
  for (let y = 0; y < hPx; y++) for (let x = 0; x < wPx; x++) {
    const f = field(x, y);
    const i = y * wPx + x;
    let h = Math.min(1, f.edge / (cell * 0.35));         // 금에서 0, 덩어리 안쪽으로 갈수록 1
    h = Math.sqrt(h) * (0.7 + f.cell.base * 0.3);
    let b = 0.38 + f.cell.base * 0.3 + (noise2(x * 0.15, y * 0.15) - 0.5) * 0.2 + (f.nx * 0.6 - f.ny * 0.8) * 0.25;
    let col;
    if (f.edge < 0.9) { col = hex(PAL.r1); h = 0; }
    else {
      const k = Math.max(0, Math.min(0.999, b)) * (shades.length - 1);
      const j = Math.floor(k);
      col = shades[bayer(x, y) < k - j ? Math.min(j + 1, shades.length - 1) : j];
      if (f.cell.moss < 0.18 && f.ny < -0.3 && f.edge < cell * 0.25) col = hex(f.nx > 0 ? PAL.moss2 : PAL.moss1);
    }
    height[i] = h;
    img.data.set([col[0], col[1], col[2], 255], i * 4);
  }
  ctx.putImageData(img, 0, 0);
  return { color: c, height };
}

// pix.js의 rockField는 480×270 화면 기준이라 크기를 맞춘 버전
function rockFieldSized(seed, S, w, h) {
  let s = seed >>> 0;
  const r = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const cols = Math.ceil(w / S) + 2, rows = Math.ceil(h / S) + 2, pts = [];
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) pts.push({ x: (i - 1 + 0.15 + r() * 0.7) * S, y: (j - 1 + 0.15 + r() * 0.7) * S, base: r(), moss: r() });
  const at = (i, j) => (i < 0 || j < 0 || i >= cols || j >= rows) ? null : pts[j * cols + i];
  return (x, y) => {
    const gi = Math.floor(x / S) + 1, gj = Math.floor(y / S) + 1;
    let d1 = 1e9, d2 = 1e9, best = null;
    for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
      const p = at(gi + di, gj + dj); if (!p) continue;
      const d = Math.hypot(x - p.x, y - p.y);
      if (d < d1) { d2 = d1; d1 = d; best = p; } else if (d < d2) d2 = d;
    }
    return { edge: (d2 - d1) / 2, nx: (x - best.x) / S, ny: (y - best.y) / S, cell: best };
  };
}

function hex(h) { return [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]; }

// 높이 → 입체감 정보(노멀 맵): 낮은 해가 비추면 금과 덩어리가 도드라진다
function normalMap(height, w, h, strength = 3) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const ctx = c.getContext('2d'), img = ctx.createImageData(w, h);
  const H = (x, y) => height[((y + h) % h) * w + ((x + w) % w)];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const dx = (H(x + 1, y) - H(x - 1, y)) * strength, dy = (H(x, y + 1) - H(x, y - 1)) * strength;
    const n = new THREE.Vector3(-dx, dy, 1).normalize();
    img.data.set([(n.x * 0.5 + 0.5) * 255, (n.y * 0.5 + 0.5) * 255, (n.z * 0.5 + 0.5) * 255, 255], (y * w + x) * 4);
  }
  ctx.putImageData(img, 0, 0);
  return c;
}

function pixelTex(canvas, colorSpace) {
  const t = new THREE.CanvasTexture(canvas);
  t.magFilter = THREE.NearestFilter;
  t.minFilter = THREE.NearestFilter;
  t.generateMipmaps = false;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  if (colorSpace) t.colorSpace = colorSpace;
  return t;
}

function skyTexture() {
  const c = document.createElement('canvas'); c.width = 4; c.height = 64;
  const g = c.getContext('2d').createLinearGradient(0, 0, 0, 64);
  g.addColorStop(0, '#F9E7C2'); g.addColorStop(0.55, '#F4C49A'); g.addColorStop(1, '#D58C94');
  const ctx = c.getContext('2d'); ctx.fillStyle = g; ctx.fillRect(0, 0, 4, 64);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// ---------- 무늬만 픽셀 무대 (Pixel Village 방식) ----------
function buildTexturedStage(scene) {
  scene.background = skyTexture();
  scene.fog = new THREE.Fog('#F4C49A', 10, 22);

  const W = 16, Hh = 12;
  const rock = paintRock(W * PPM, Hh * PPM, 5, 34);
  const wallGeo = new THREE.PlaneGeometry(W, Hh, 64, 48);
  const P = wallGeo.attributes.position;
  for (let i = 0; i < P.count; i++) {
    const x = P.getX(i), y = P.getY(i);
    P.setZ(i, (noise2(x * 0.5, y * 0.5) - 0.5) * 0.9);
  }
  wallGeo.computeVertexNormals();
  const wall = new THREE.Mesh(wallGeo, new THREE.MeshStandardMaterial({
    map: pixelTex(rock.color, THREE.SRGBColorSpace),
    normalMap: pixelTex(normalMap(rock.height, W * PPM, Hh * PPM)),
    normalScale: new THREE.Vector2(1.4, 1.4),
    roughness: 0.95,
  }));
  wall.position.set(0, -1.5, -0.35);
  wall.receiveShadow = true;
  scene.add(wall);

  // 발판: 같은 방식의 작은 돌판 무늬
  const slab = paintRock(96, 32, 9, 14);
  const slabColor = pixelTex(slab.color, THREE.SRGBColorSpace), slabNormal = pixelTex(normalMap(slab.height, 96, 32, 2));
  const ledge = (x, y, w) => {
    const mat = new THREE.MeshStandardMaterial({ map: slabColor.clone(), normalMap: slabNormal.clone(), roughness: 0.9, color: '#FFE2B8' });
    mat.map.repeat.set(w * PPM / 96, 1); mat.normalMap.repeat.copy(mat.map.repeat);
    mat.map.needsUpdate = mat.normalMap.needsUpdate = true;
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, 0.32, 1.0), mat);
    m.position.set(x, y - 0.16, 0.42);
    m.castShadow = m.receiveShadow = true;
    scene.add(m);
  };
  ledge(0, 0, 2.6); ledge(-2.2, -3.6, 2.0); ledge(2.4, 1.9, 2.0);

  // 낮은 노을 해: 비스듬히 비춰서 바위 무늬의 입체감이 산다
  scene.add(new THREE.HemisphereLight('#FFE3C0', '#6E5050', 0.9));
  const sun = new THREE.DirectionalLight('#FFC58A', 3.2);
  sun.position.set(9, 4, 5);
  sun.target.position.set(0, -1.5, 0);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6, near: 1, far: 30 });
  sun.shadow.bias = -0.0015;
  sun.shadow.radius = 3;
  scene.add(sun, sun.target);

  // 햇살에 반짝이는 먼지 몇 알 (빛 번짐 효과가 잡는다)
  const dust = new THREE.Points(
    new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(Array.from({ length: 120 }, (_, i) => [(hashf(i) - 0.5) * 9, (hashf(i + 99) - 0.5) * 7 - 1, 0.6 + hashf(i + 7) * 2.5]).flat(), 3)),
    new THREE.PointsMaterial({ color: '#FFF2C8', size: 0.05 })
  );
  scene.add(dust);
  scene.userData.dust = dust;
}
function hashf(i) { const x = Math.sin(i * 127.1) * 43758.5453; return x - Math.floor(x); }

// 고양이: 비교를 위해 세 화면 모두 2번(점토) 고양이. 무늬 방식에서는 툰 대신 일반 재질
function catForTextured() {
  const g = new THREE.Group();
  const mc = clayMesh(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75 }));
  mc.castShadow = true;
  g.add(mc);
  faceBits(g);
  return g;
}


export { paintRock, normalMap, pixelTex, skyTexture, buildTexturedStage, catForTextured };
