// 풀밭과 나무 (2026-12-05, beatender 영상 분석 + 사용자 관찰)
// 풀밭: 바닥 바탕색 위에, 윤곽선 없이 색으로만 된 "풀 그림 카드"를 화면을 보게 세워 빼곡히 겹친다.
//   풀 색 4가지(노란 연두 → 청록빛 진한 초록), 같은 색끼리 뭉친 무리 + 조금씩 섞임. 나무·덤불 둘레와 벽 밑은 어두운 무리.
//   카드마다 그림자를 따로 받아 계단처럼 끊겨 보임. 진한 풀포기(ψ)와 연보라 꽃 점을 따로 드문드문.
// 나무: 3D 줄기 + 속 덩어리(어두운 모양) 위에, 화면을 보는 "잎 그림 카드"를 모양보다 크게 쌓는다(가장자리가 잎 모양으로 들쑥날쑥).
//   카드 면 방향 = 나무 가운데에서 바깥 → 빛을 받으면 바깥·해 쪽이 밝고 안쪽이 어두움. 종류: 둥근 나무 / 침엽수 / 덤불(+분홍 꽃, 외곽선 있음)
// 그림은 모두 코드로 그림(투명 배경, 네모 픽셀 그대로). 카드는 한 덩어리 모양으로 합쳐서 한 번에 그림.
// sprite-look.js 와 함께: 카드 물체에 userData.cutMap = 그림 → 선 긋는 단계에서도 투명한 곳은 없는 것으로 봄.
import * as THREE from 'three';

const TEX = 128;                      // 1m = 128칸 (벽 그림과 같음)
const hash = (a, b, s) => { const v = Math.sin(a * 127.1 + b * 311.7 + s * 74.7) * 43758.5453; return v - Math.floor(v); };
function vnoise(x, y, s) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const h = (a, b) => hash(a, b, s);
  return (h(xi, yi) * (1 - u) + h(xi + 1, yi) * u) * (1 - v) + (h(xi, yi + 1) * (1 - u) + h(xi + 1, yi + 1) * u) * v;
}
const fbm = (x, y, s) => (vnoise(x, y, s) * 0.6 + vnoise(x * 2.1, y * 2.1, s + 7) * 0.3 + vnoise(x * 4.3, y * 4.3, s + 13) * 0.1);
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));

// ---------- 색 (스킬 팔레트: 밝은 쪽 노랑, 어두운 쪽 청록) ----------
export const GRASS = ['#aec457', '#95b04d', '#7b9748', '#5b7a47'];
const LEAF_ROUND = { dark: '#35583f', mid: '#4f7a46', light: '#7da14c', hi: '#a9c257' };
const LEAF_NEEDLE = { dark: '#244a3d', mid: '#356047', light: '#4f7d4c', hi: '#73a052' };
const LEAF_BUSH = { dark: '#3d6b42', mid: '#6b9142', light: '#98b549', hi: '#c3d35c' };
const FLOWER = ['#f2a2b8', '#e2577f', '#fbe3ea'];

// ---------- 그림 묶음(아틀라스) ----------
function atlas(cols, rows, cw, chh) {
  const cv = document.createElement('canvas'); cv.width = cols * cw; cv.height = rows * chh;
  const g = cv.getContext('2d'); const img = g.createImageData(cv.width, cv.height);
  const put = (x, y, c, a = 255) => { if (x < 0 || y < 0 || x >= cv.width || y >= cv.height) return; const i = (y * cv.width + x) * 4; img.data[i] = c[0]; img.data[i + 1] = c[1]; img.data[i + 2] = c[2]; img.data[i + 3] = a; };
  const done = () => { g.putImageData(img, 0, 0); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.magFilter = t.minFilter = THREE.NearestFilter; t.generateMipmaps = false; return t; };
  const uv = (c, r) => [c / cols, 1 - (r + 1) / rows, (c + 1) / cols, 1 - r / rows];
  return { put, done, uv, cw, chh, cv };
}

/** 풀 그림: 4모양 × 4색 + 풀포기 + 꽃 점. 한 칸 32×12 (0.25m × 0.094m). 영상처럼 키가 낮고, 위 가장자리만 풀잎 끝처럼 들쑥날쑥 */
function grassAtlas() {
  const CH = 12, A = atlas(4, 5, 32, CH), cells = [];
  for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) {
    const col = hex(GRASS[r]), x0 = c * 32, y0 = r * CH;
    // 몸통(아래 3~5칸 꽉 참) + 위로 3~4칸 너비 풀잎 끝이 2~7칸 솟음. 양 끝은 낮게 (카드 테두리가 네모로 안 보이게)
    const body = 3 + Math.floor(hash(c, r, 1) * 3);
    let x = 0;
    while (x < 32) {
      const w = 3 + Math.floor(hash(x, c, r) * 2), edge = Math.min(x, 31 - x) < 4;
      const hgt = body + (edge ? 1 : 2 + Math.floor(hash(x, c + 9, r) * 6)), lean = Math.floor((hash(x, c, r + 5) - 0.5) * 3);
      for (let i = 0; i < w && x + i < 32; i++) {
        for (let yy = 0; yy < CH; yy++) {
          const fromBottom = CH - 1 - yy;
          const t = Math.max(0, (fromBottom - body) / Math.max(1, hgt - body)), half = (w / 2) * (1 - t);
          const cx = w / 2 - 0.5 + lean * t;
          const inBody = fromBottom < body - (Math.min(x + i, 31 - x - i) < 2 ? 2 : 0);
          if (inBody || (fromBottom < hgt && fromBottom >= body - 1 && Math.abs(i - cx) <= half + 0.3)) A.put(x0 + x + i, y0 + yy, col);
        }
      }
      x += w;
    }
    cells.push(A.uv(c, r));
  }
  // 진한 풀포기(ψ) 한 칸, 꽃 점 두 칸 (5번째 줄)
  const dk = hex('#46683f');
  for (const [dx, h] of [[13, 7], [16, 10], [19, 8], [11, 4], [21, 5]]) for (let yy = 0; yy < h; yy++) A.put(dx + Math.round((dx - 16) * yy / 30), 4 * CH + CH - 1 - yy, dk);
  const lav = hex('#b49ad8'), pk = hex('#e9a0b8');
  for (const [cx, col] of [[32 + 8, lav], [32 + 20, lav], [64 + 12, pk]]) for (const [dx, dy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) A.put(cx + dx, 4 * CH + CH - 3 + dy, col);
  return { tex: A.done(), cells, tuft: A.uv(0, 4), flowers: [A.uv(1, 4), A.uv(2, 4)] };
}

/** 잎 그림: 한 칸 32×32 (0.25m). 종류마다 밝은 칸(바깥·해 쪽)과 어두운 칸(안쪽) */
function leafAtlas() {
  const A = atlas(4, 3, 32, 32);
  const kinds = [['round', LEAF_ROUND], ['needle', LEAF_NEEDLE], ['bush', LEAF_BUSH]];
  const out = {};
  kinds.forEach(([name, P], r) => {
    out[name] = [];
    for (let c = 0; c < 4; c++) {        // c: 0 아주 어둡게 … 3 아주 밝게
      const tones = [P.dark, P.mid, P.light, P.hi].map(hex), base = Math.min(2, c), x0 = c * 32, y0 = r * 32;
      const leaves = name === 'needle' ? 14 : 12;
      for (let k = 0; k < leaves; k++) {
        const s = r * 100 + c * 10 + k;
        // 잎 덩어리: 가운데 둥근 영역(침엽수는 아래로 넓은 세모) 안에 잎을 촘촘히. 바깥 잎이 실루엣을 잎 모양으로 들쑥날쑥하게
        const ra = hash(s, 1, 2) * Math.PI * 2, rd = Math.sqrt(hash(s, 3, 4)) * 9;
        let cx = 16 + Math.cos(ra) * rd, cy = 16 + Math.sin(ra) * rd;
        if (name === 'needle') { const t = hash(s, 3, 4); cy = 6 + t * 18; cx = 16 + (hash(s, 1, 2) - 0.5) * (4 + t * 18); }
        const ang = name === 'needle' ? Math.PI / 2 + Math.sign(cx - 16 || 1) * (0.55 + hash(s, 5, 6) * 0.45) : hash(s, 5, 6) * Math.PI;   // 침엽수: 바깥 아래로 비스듬한 가지
        const len = name === 'needle' ? 6 + hash(s, 7, 8) * 4 : 5 + hash(s, 7, 8) * 3, wid = name === 'needle' ? 1.8 : 3.0 + hash(s, 9, 1) * 1.2;
        const tone = Math.max(0, Math.min(3, base + (hash(s, 2, 9) < 0.35 ? 1 : 0) - (hash(s, 4, 9) < 0.25 ? 1 : 0)));
        for (let yy = -12; yy <= 12; yy++) for (let xx = -12; xx <= 12; xx++) {
          const u = (xx * Math.cos(ang) + yy * Math.sin(ang)) / len, v = (-xx * Math.sin(ang) + yy * Math.cos(ang)) / wid;
          // 잎 모양: 한쪽이 뾰족한 타원
          const w = 1 - Math.abs(u);
          if (Math.abs(u) <= 1 && Math.abs(v) <= w * (u < 0 ? 1.0 : 0.8)) {
            // 잎 안: 위쪽 가장자리 1칸 한 단계 밝게(빛), 아래쪽 한 단계 어둡게
            let t = tone;
            if (v < -w * 0.55) t = Math.min(3, t + 1); else if (v > w * 0.6) t = Math.max(0, t - 1);
            A.put(Math.round(x0 + cx + xx), Math.round(y0 + cy + yy), tones[t]);
          }
        }
      }
      out[name].push(A.uv(c, r));
    }
  });
  // 꽃 (덤불용): 4번째 칸 자리를 쓰지 않고 별도 작은 그림
  const F = atlas(2, 1, 8, 8);
  for (let k = 0; k < 2; k++) {
    const pet = hex(FLOWER[k]), mid = hex(FLOWER[1 - k === 0 ? 1 : 2]);
    for (const [dx, dy] of [[3, 1], [4, 1], [1, 3], [1, 4], [6, 3], [6, 4], [2, 6], [5, 6], [3, 2], [4, 2], [2, 3], [5, 3], [2, 4], [5, 4], [3, 5], [4, 5]]) F.put(k * 8 + dx, dy, pet);
    for (const [dx, dy] of [[3, 3], [4, 3], [3, 4], [4, 4]]) F.put(k * 8 + dx, dy, mid);
  }
  return { tex: A.done(), cells: out, flowerTex: F.done(), flowerCells: [F.uv(0, 0), F.uv(1, 0)] };
}

let GA = null, LA = null;
const grassA = () => (GA ||= grassAtlas());
const leafA = () => (LA ||= leafAtlas());

// ---------- 카드 묶음 만들기 ----------
/** cards: [{ p: Vector3(아래 가운데), w, h, uv:[u0,v0,u1,v1], n: Vector3(빛 계산용 면 방향), flip }] → 한 물체 */
function cardMesh(cards, tex, { outline = false } = {}) {
  const pos = [], nor = [], uvs = [], idx = [];
  cards.forEach((c, i) => {
    const hw = c.w / 2, [u0, v0, u1, v1] = c.uv;
    const L = c.flip ? [u1, u0] : [u0, u1];
    // 화면을 보게 세움 (카메라는 앞(+z)에서 봄)
    pos.push(c.p.x - hw, c.p.y, c.p.z, c.p.x + hw, c.p.y, c.p.z, c.p.x + hw, c.p.y + c.h, c.p.z, c.p.x - hw, c.p.y + c.h, c.p.z);
    for (let k = 0; k < 4; k++) nor.push(c.n.x, c.n.y, c.n.z);
    uvs.push(L[0], v0, L[1], v0, L[1], v1, L[0], v1);
    const b = i * 4; idx.push(b, b + 1, b + 2, b, b + 2, b + 3);
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  g.setIndex(idx);
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: tex, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 1 }));
  m.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: tex, alphaTest: 0.5 });
  m.castShadow = m.receiveShadow = true;
  m.userData.cutMap = tex;
  if (!outline) m.userData.noLine = true;
  return m;
}

const UP = new THREE.Vector3(0, 1, 0);

// ---------- 사용자가 그린 풀 (2026-12-05) ----------
// public/flora/grass_1~4.png: 같은 풀 모양을 영상 풀밭 색 4가지로(밝은 → 어두운), flower_blue.png: 파란 꽃.
// 그림 한 장 64×64. 화면 높이 1.3m(360줄)에서 1m ≈ 277픽셀이라 그림 한 칸 = 화면 한 픽셀이 되게 64칸 = 0.231m.
export const USER_PX = 277;
let userGrassP = null;
export function loadUserGrass(base = window.FLORA_BASE || './flora/') {
  userGrassP ??= (async () => {
    const names = ['grass_1', 'grass_2', 'grass_3', 'grass_4', 'flower_blue'];
    const imgs = await Promise.all(names.map((n) => new Promise((ok, bad) => { const im = new Image(); im.onload = () => ok(im); im.onerror = bad; im.src = `${base}${n}.png`; })));
    const cv = document.createElement('canvas'); cv.width = 64 * imgs.length; cv.height = 64;
    const g = cv.getContext('2d'); imgs.forEach((im, i) => g.drawImage(im, i * 64, 0));
    const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.magFilter = tex.minFilter = THREE.NearestFilter; tex.generateMipmaps = false;
    const cell = (i) => [i / imgs.length, 0, (i + 1) / imgs.length, 1];
    return { tex, cells: [0, 1, 2, 3].map(cell), flower: cell(4), size: 64 / USER_PX };
  })();
  return userGrassP;
}
/** 사용자 그림 풀밭: grassField와 같은 색 무리 규칙, 카드 = 그린 풀 한 장(좌우 뒤집기로 모양 2가지) */
export function userGrassField(U, { sample, area, density = 22, dark = () => 0, seed = 1, flowerRate = 0.03 }) {
  const cards = [], extra = [], S = U.size;
  const n = Math.round(area * density);
  for (let i = 0; i < n; i++) {
    const p = sample(i); if (!p) continue;
    const f = fbm(p.x * 0.9 + 11, p.z * 0.9 + 3, seed) + dark(p.x, p.z) * 0.6;
    let k = Math.min(3, Math.max(0, Math.floor((f - 0.15) * 5.2)));
    if (hash(i, seed, 3) < 0.12) k = Math.min(3, Math.max(0, k + (hash(i, seed, 4) < 0.5 ? -1 : 1)));
    // 크기는 그림 그대로(픽셀이 1:1로 맞게). 아래 투명한 15칸만큼 땅속으로 내림
    const y = p.y - S * 16 / 64;
    cards.push({ p: new THREE.Vector3(p.x, y, p.z), w: S, h: S, uv: U.cells[k], n: UP, flip: hash(i, seed, 7) < 0.5 });
    if (hash(i, seed, 8) < flowerRate) extra.push({ p: new THREE.Vector3(p.x + (hash(i, 2, 9) - 0.5) * 0.08, p.y - 0.01, p.z + 0.012), w: S, h: S, uv: U.flower, n: UP, flip: hash(i, 3, 9) < 0.5 });
  }
  const grp = new THREE.Group();
  if (cards.length) grp.add(cardMesh(cards, U.tex));
  if (extra.length) grp.add(cardMesh(extra, U.tex));
  return grp;
}
/**
 * 풀밭 카드 깔기.
 * sample(i) → {x, y, z} 또는 null : 땅 위 점 (바닥 높이 y). density 개/㎡ 로 area ㎡ 만큼 뽑음.
 * dark(x, z) → 0~1 : 어두운 무리로 밀어 줄 정도 (벽 밑, 나무 둘레)
 */
export function grassField({ sample, area, density = 40, dark = () => 0, seed = 1, scale = 1 }) {
  const A = grassA(), cards = [], extra = [];
  const n = Math.round(area * density);
  for (let i = 0; i < n; i++) {
    const p = sample(i); if (!p) continue;
    // 색 무리: 느린 노이즈(약 0.7m 덩어리) + 어두운 쪽으로 미는 힘 + 가끔 섞임
    let f = fbm(p.x * 0.9 + 11, p.z * 0.9 + 3, seed) + dark(p.x, p.z) * 0.6;
    let k = Math.min(3, Math.max(0, Math.floor((f - 0.15) * 5.2)));
    if (hash(i, seed, 3) < 0.12) k = Math.min(3, Math.max(0, k + (hash(i, seed, 4) < 0.5 ? -1 : 1)));
    const shape = Math.floor(hash(i, seed, 5) * 4);
    const s = (0.75 + hash(i, seed, 6) * 0.5) * scale;
    cards.push({ p: new THREE.Vector3(p.x, p.y - 0.01, p.z), w: 0.25 * s, h: 0.094 * s, uv: A.cells[k * 4 + shape], n: UP, flip: hash(i, seed, 7) < 0.5 });
    // 진한 풀포기 · 꽃 점
    const r = hash(i, seed, 8);
    if (r < 0.025) extra.push({ p: new THREE.Vector3(p.x, p.y - 0.005, p.z + 0.01), w: 0.25 * scale, h: 0.094 * scale, uv: A.tuft, n: UP });
    else if (r < 0.08) extra.push({ p: new THREE.Vector3(p.x + (hash(i, 2, 9) - 0.5) * 0.1, p.y + 0.01, p.z + 0.012), w: 0.25 * scale, h: 0.094 * scale, uv: A.flowers[r < 0.07 ? 0 : 1], n: UP, h2: 1 });
  }
  const grp = new THREE.Group();
  grp.add(cardMesh(cards, A.tex));
  if (extra.length) grp.add(cardMesh(extra, A.tex));
  return grp;
}

// ---------- 나무 ----------
const TRUNK = '#7a6560', TRUNK_DARK = '#5a4a4a';
function trunkMesh(h, r0, r1) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r1, r0, h, 6), new THREE.MeshStandardMaterial({ color: TRUNK, roughness: 1, flatShading: true }));
  m.position.y = h / 2; m.castShadow = m.receiveShadow = true; m.userData.noLine = true;
  return m;
}
function innerMesh(geo, color) {
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color, roughness: 1, flatShading: true }));
  m.castShadow = m.receiveShadow = true; m.userData.noLine = true;
  return m;
}
/** 점 c(나무 가운데)에서 바깥 방향 dir로 놓인 잎 카드: 위·해 쪽·바깥일수록 밝은 칸 */
function leafCard(cells, c, dir, dist, size, sun, i, seed) {
  const p = c.clone().addScaledVector(dir, dist);
  const lit = dir.dot(sun) * 0.6 + dir.y * 0.4;                // -1 ~ 1
  let k = lit > 0.45 ? 3 : lit > 0.1 ? 2 : lit > -0.3 ? 1 : 0;
  if (hash(i, seed, 1) < 0.2) k = Math.max(0, Math.min(3, k + (hash(i, seed, 2) < 0.5 ? -1 : 1)));
  return { p: p.add(new THREE.Vector3(0, -size / 2, 0)), w: size, h: size, uv: cells[k], n: dir.clone(), flip: hash(i, seed, 3) < 0.5 };
}
/** 둥근 나무: 키 약 h (m) */
export function roundTree({ h = 1.0, seed = 1, sun = new THREE.Vector3(-0.6, 0.6, 0.5).normalize() } = {}) {
  const A = leafA(), grp = new THREE.Group(), r = h * 0.34, cy = h * 0.62;
  grp.add(trunkMesh(h * 0.55, h * 0.06, h * 0.04));
  const inner = innerMesh(new THREE.IcosahedronGeometry(r * 0.85, 1), LEAF_ROUND.dark); inner.position.y = cy; inner.scale.y = 0.85; grp.add(inner);
  const cards = [], c = new THREE.Vector3(0, cy, 0);
  const n = Math.round(80 * (r / 0.34) ** 2);
  for (let i = 0; i < n; i++) {
    // 앞쪽(카메라 쪽) 반구에 더 많이, 모양보다 크게(반지름 1.0~1.3배)
    const u = hash(i, seed, 4) * 2 - 1, a = hash(i, seed, 5) * Math.PI * 2, s = Math.sqrt(1 - u * u);
    const dir = new THREE.Vector3(s * Math.cos(a), u * 0.85, Math.abs(s * Math.sin(a)) * (hash(i, seed, 6) < 0.8 ? 1 : -1)).normalize();
    cards.push(leafCard(A.cells.round, c, dir, r * (0.8 + hash(i, seed, 7) * 0.3), r * (0.75 + hash(i, seed, 8) * 0.3), sun, i, seed));
  }
  cards.sort((p, q) => p.p.z - q.p.z);
  grp.add(cardMesh(cards, A.tex));
  return grp;
}
/** 침엽수: 층층이 */
export function pineTree({ h = 1.3, seed = 2, sun = new THREE.Vector3(-0.6, 0.6, 0.5).normalize() } = {}) {
  const A = leafA(), grp = new THREE.Group();
  grp.add(trunkMesh(h * 0.35, h * 0.05, h * 0.035));
  const cards = [], tiers = 3;
  for (let t = 0; t < tiers; t++) {
    const y0 = h * (0.22 + t * 0.22), rr = h * (0.3 - t * 0.075), hh = h * 0.34;
    const cone = innerMesh(new THREE.ConeGeometry(rr * 0.7, hh * 0.9, 7), LEAF_NEEDLE.dark); cone.position.y = y0 + hh / 2; grp.add(cone);
    const n = 44 - t * 9;
    for (let i = 0; i < n; i++) {
      const a = hash(i, seed + t, 1) * Math.PI * 2, f = i < 10 - t * 2 ? 0.02 : hash(i, seed + t, 2) * 0.9;   // f: 층 안 높이(0 아래 가장자리 ~ 1 위)
      const rad = rr * (1 - f * 0.85);
      const p = new THREE.Vector3(Math.cos(a) * rad, y0 + f * hh * 0.85, Math.abs(Math.sin(a)) * rad * (hash(i, seed, 3) < 0.85 ? 1 : -1));
      const dir = new THREE.Vector3(p.x, rr * 0.5, p.z).normalize();
      const card = leafCard(A.cells.needle, new THREE.Vector3(0, p.y, 0), dir, rad * 0.9, rr * (0.6 + hash(i, seed, 4) * 0.25) * (1 - f * 0.35), sun, i + t * 50, seed);
      cards.push(card);
    }
  }
  cards.sort((p, q) => p.p.z - q.p.z);
  grp.add(cardMesh(cards, A.tex));
  return grp;
}
/** 덤불: 낮고 넓은 덩어리 + 분홍 꽃, 외곽선 있음 */
export function bush({ w = 0.5, seed = 3, flowers = true, sun = new THREE.Vector3(-0.6, 0.6, 0.5).normalize() } = {}) {
  const A = leafA(), grp = new THREE.Group(), r = w / 2;
  grp.userData.spriteId = 8000 + seed;     // 덤불 하나 = 물체 하나 (외곽선은 덤불 둘레에만)
  const inner = innerMesh(new THREE.IcosahedronGeometry(r * 0.8, 1), LEAF_BUSH.dark); inner.scale.set(1, 0.65, 0.8); inner.position.y = r * 0.45; inner.userData.noLine = false; grp.add(inner);
  const cards = [], c = new THREE.Vector3(0, r * 0.45, 0);
  for (let i = 0; i < 26; i++) {
    const a = hash(i, seed, 1) * Math.PI, el = hash(i, seed, 2) * 1.2 - 0.2;
    const dir = new THREE.Vector3(Math.cos(a) * Math.cos(el), Math.sin(el) * 0.8, Math.sin(a) * Math.cos(el) * 0.7 + 0.25).normalize();
    cards.push(leafCard(A.cells.bush, c, dir, r * (0.7 + hash(i, seed, 3) * 0.3), r * (0.55 + hash(i, seed, 4) * 0.25), sun, i, seed));
  }
  cards.sort((p, q) => p.p.z - q.p.z);
  grp.add(cardMesh(cards, A.tex, { outline: true }));
  if (flowers) {
    const fl = [];
    for (let i = 0; i < 6; i++) {
      const a = 0.4 + hash(i, seed, 6) * 2.3, el = hash(i, seed, 7) * 0.9;
      const p = new THREE.Vector3(Math.cos(a) * r * 0.8, r * 0.45 + Math.sin(el) * r * 0.5, r * 0.75);
      fl.push({ p, w: 0.06, h: 0.06, uv: A.flowerCells[i % 3 === 0 ? 1 : 0], n: new THREE.Vector3(0, 0.6, 0.8).normalize() });
    }
    grp.add(cardMesh(fl, A.flowerTex, { outline: true }));
  }
  return grp;
}
