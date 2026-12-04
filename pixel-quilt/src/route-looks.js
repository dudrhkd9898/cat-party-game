// 루트 말판 그림 방식 세 가지 비교 (2026-12-05 사용자 요청)
//  skill = 스킬대로: 면마다 한 색 + 빛 계산(툰) + 모든 물체 1px 외곽선 + 손그림 선(틈 어둡게, 해 받는 모서리 밝게)
//  video = 영상(beatender)대로: 배경 외곽선 없음, 빛은 약하게(평평), 명암·무늬는 그림에 그려 넣음,
//          그늘은 청록 쪽으로, 모서리로 흘러내리는 풀, 꽃 점, 나무 = 울퉁불퉁한 구에 잎 그림
//  mix   = 섞기: 그리는 틀은 스킬(툰 빛, 손그림 선) + 영상의 색·그림 무늬·풀·나무, 배경 외곽선만 끔
// 세 방식 모두 같은 바탕색(영상에서 잰 색)을 써서 "그리는 법"만 비교되게 함. 고양이 외곽선은 모두 그대로.
import * as THREE from 'three';

export const LOOKS = {
  skill: { name: '스킬대로', tex: false, noLine: false, paint: true, inner: 1, fringe: false, leafTex: false,
    key: 2.6, hemi: 1.25, sky: '#c9c2ff', ground: '#8f8a70' },
  video: { name: '영상대로', tex: true, noLine: true, paint: false, inner: 0, fringe: true, leafTex: true,
    key: 0.6, hemi: 2.7, sky: '#d3e3e2', ground: '#b09fab' },
  // 4 그림 절벽 (2026-12-05 사용자 결정): 지형 4판의 각진 벽 + 벽 무늬 그림(terrain.glb에 들어 있음, painted_wall3.py),
  //   해는 화면 왼쪽 앞에서(그림의 밝은 쪽과 맞춤), 모서리엔 밝은 선만, 그늘은 연보라(스킬 팔레트 점검), 지도 화면은 거리 안개
  painted: { name: '그림 절벽', tex: false, wallTex: true, noLine: true, paint: true, paintDark: false, inner: 1, fringe: true, leafTex: true,
    key: 2.4, hemi: 1.3, sky: '#c8c4dc', ground: '#a89aa0', sun: [-7, 6, 6], haze: true },
  mix: { name: '섞기', tex: true, noLine: true, paint: true, inner: 1, fringe: true, leafTex: true,
    key: 2.4, hemi: 1.3, sky: '#c4dcdc', ground: '#a8949c' },
};

// 영상에서 잰 바탕색
export const PAL = {
  wall: '#a08b92',      // 연보라 분홍빛 돌 (H 340, S 13%)
  wallP: '#a18a8f',     // 그림 절벽 벽 바탕 (색 단계 2)
  foot: '#b8a5a6',      // 발판은 한 단계 밝게
  footTop: '#cfc0bb',   // 발판 윗면은 더 밝게 (영상: 윗면이 가장 밝음)
  grass: '#9cb256',     // 노란빛 연두 (H 75, S 50%)
  snow: '#eef0f4',
  leaf: '#5f8a4e',      // 나무 (가운데 청록, 밝은 곳 노랑)
  trunk: '#7a5a48',
};

// ---------- 작은 노이즈 ----------
function hash(x, y, s) { const v = Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453; return v - Math.floor(v); }
/** 이어 붙여도 이음매 없는 값 노이즈 (주기 per) */
function vnoise(x, y, per, s) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const h = (a, b) => hash(((a % per) + per) % per, ((b % per) + per) % per, s);
  return (h(xi, yi) * (1 - u) + h(xi + 1, yi) * u) * (1 - v) + (h(xi, yi + 1) * (1 - u) + h(xi + 1, yi + 1) * u) * v;
}
function fbm(x, y, per, s, oct = 3) { let a = 0, w = 0.5, f = 1; for (let i = 0; i < oct; i++) { a += w * vnoise(x * f, y * f, per * f, s + i * 13); w *= 0.5; f *= 2; } return a / (1 - 0.5 ** oct); }
const mixc = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));   // '#rrggbb' → sRGB 0~255 (THREE.Color는 계산용 선형 색으로 바꿔 버려서 직접 읽음)
/** 어둡게 할 때 검정을 곱하지 않고 청록 쪽으로 옮기며 채도를 지킴 (영상·텍스처 팩 규칙) */
function shade(c, k) {
  if (k >= 1) return mixc(c, [255, 246, 214], Math.min(1, (k - 1) * 1.2));   // 밝게: 따뜻한 쪽으로
  const d = 1 - k;
  const cool = [c[0] * 0.80, c[1] * 0.92, c[2] * 1.0];                          // 청록 쪽
  return mixc(c, cool, Math.min(1, d * 3)).map((x) => x * (1 - d * 0.85));
}
/** 명도를 계단으로 (그림도 픽셀처럼 몇 단계만) */
const step = (k, n = 0.035) => Math.round(k / n) * n;

function canvasTex(cv, rep = true) {
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestMipmapNearestFilter;
  if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}
function paint(N, fn) {
  const cv = document.createElement('canvas'); cv.width = cv.height = N;
  const g = cv.getContext('2d'), img = g.createImageData(N, N);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const c = fn(x, y), i = (y * N + x) * 4;
    img.data[i] = c[0]; img.data[i + 1] = c[1]; img.data[i + 2] = c[2]; img.data[i + 3] = c.length > 3 ? c[3] : 255;
  }
  g.putImageData(img, 0, 0);
  return cv;
}

export const TEX_M = 4;          // 그림 한 장 = 4m
const N = 512;                   // 128칸 = 1m
const PX = N / TEX_M;

/** 절벽 벽: 세로로 쪼개진 판 + 판 사이 어두운 홈 + 홈 옆 밝은 테두리 + 약한 얼룩 + 가끔 가로 금 */
export function wallTexture(base = PAL.wall, seed = 1) {
  const c0 = rgb(base);
  // 판 나누기 (주기 안에서)
  const cuts = []; let x = 0;
  while (x < N - 20) { cuts.push(x); x += Math.round(PX * (0.22 + hash(x, 3, seed) * 0.36)); }
  const slabOf = (px) => { let i = 0; while (i + 1 < cuts.length && px >= cuts[i + 1]) i++; return i; };
  const slabK = cuts.map((c, i) => 1 + (hash(i, 7, seed) - 0.5) * 0.10);
  // 판마다 가로 금 0~1개
  const crack = cuts.map((c, i) => (hash(i, 11, seed) < 0.55 ? Math.round(hash(i, 13, seed) * N) : -99));
  return canvasTex(paint(N, (px, py) => {
    const i = slabOf(px), x0 = cuts[i], x1 = i + 1 < cuts.length ? cuts[i + 1] : N;
    const w = x1 - x0, dl = px - x0, dr = x1 - 1 - px;
    // 홈이 반듯하지 않게 살짝 흔들림
    const wob = Math.round((vnoise(py / 18, i, N / 18, seed + 5) - 0.5) * 4);
    let k = slabK[i];
    // 큰 얼룩(약하게) + 잔 얼룩(더 약하게)
    k += (fbm(px / 64, py / 64, N / 64, seed) - 0.5) * 0.10 + (vnoise(px / 6, py / 6, N / 6, seed + 9) - 0.5) * 0.025;
    // 판 가운데는 조금 어둡고 가장자리(테두리)는 밝게
    k -= 0.04 * Math.min(1, Math.min(dl, dr) / (w * 0.35));
    if (dl + wob <= 1) k = 0.70;                 // 홈 (어두운 2px)
    else if (dl + wob === 2) k = 0.80;
    else if (dl + wob === 3) k = 1.13;           // 홈 오른쪽 판의 밝은 테두리 (빛이 왼쪽 위에서)
    else if (dr <= 1) k *= 0.92;                 // 판 오른쪽 끝은 살짝 그늘
    const cy = crack[i];
    if (cy >= 0 && dl > 3 && dr > 2) {
      const yy = cy + Math.round((vnoise(px / 10, i, N / 10, seed + 3) - 0.5) * 6);
      if (py === yy) k = 0.74; else if (py === yy + 1) k = 1.1;
    }
    return shade(c0, step(k));
  }));
}

/** 풀 윗면: 약한 얼룩 + 청록빛 어두운 풀 덩어리 + 밝은 풀잎 획 + 연보라·분홍 꽃 점 */
export function grassTexture(seed = 2) {
  const c0 = rgb(PAL.grass), flower = [rgb('#b49ad8'), rgb('#e9a0b8'), rgb('#f2efe4')];
  const dots = new Map();
  for (let i = 0; i < 420; i++) {
    const x = Math.floor(hash(i, 1, seed) * N), y = Math.floor(hash(i, 2, seed) * N);
    const kind = hash(i, 3, seed);
    if (kind < 0.16) { dots.set(`${x},${y}`, ['f', Math.floor(hash(i, 4, seed) * 3)]); dots.set(`${x + 1},${y}`, ['f', Math.floor(hash(i, 4, seed) * 3)]); }
    else for (let k = 0; k < 3 + Math.floor(kind * 3); k++) dots.set(`${x},${y - k}`, ['l', k]);   // 세로 풀잎 획
  }
  return canvasTex(paint(N, (px, py) => {
    const d = dots.get(`${px},${py}`);
    if (d && d[0] === 'f') return flower[d[1]];
    let k = 1 + (fbm(px / 80, py / 80, N / 80, seed) - 0.5) * 0.12;
    const clump = fbm(px / 22, py / 22, N / 22, seed + 4);
    if (clump < 0.36) k -= 0.10; else if (clump < 0.42) k -= 0.05;
    if (d && d[0] === 'l') k = 1.12 - d[1] * 0.02;
    return shade(c0, step(k, 0.04));
  }));
}

export function snowTexture(seed = 3) {
  const c0 = rgb(PAL.snow);
  return canvasTex(paint(256, (px, py) => shade(c0, step(1 + (fbm(px / 40, py / 40, 256 / 40, seed) - 0.5) * 0.08, 0.03))));
}

/** 흘러내리는 풀 띠: 위는 꽉 차고 아래로 톱니처럼 들쭉날쭉 (알파로 자름) */
export function fringeTexture(seed = 4) {
  const W = 512, H = 16, c0 = rgb(PAL.grass);
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const g = cv.getContext('2d'), img = g.createImageData(W, H);
  for (let x = 0; x < W; x++) {
    // 1~3px 짧은 이빨 + 가끔 긴 줄기
    const len = 4 + Math.floor(vnoise(x / 3, 0, W / 3, seed) * 5) + (hash(x, 5, seed) < 0.08 ? 5 : 0);
    for (let y = 0; y < H; y++) {
      const i = (y * W + x) * 4;
      if (y >= len) { img.data[i + 3] = 0; continue; }
      const c = shade(c0, y >= len - 2 ? 0.86 : y === 0 ? 1.08 : 1 - y * 0.015);
      img.data[i] = c[0]; img.data[i + 1] = c[1]; img.data[i + 2] = c[2]; img.data[i + 3] = 255;
    }
  }
  g.putImageData(img, 0, 0);
  const t = canvasTex(cv, false); t.wrapS = THREE.RepeatWrapping; return t;
}

/** 나무 잎 그림 (구의 위도·경도 그림): 어두운 청록 바탕 위에 잎 덩어리, 위쪽일수록 밝은 잎이 많음 */
export function leafTexture(seed = 5) {
  const W = 256, H = 128, base = rgb(PAL.leaf);
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const g = cv.getContext('2d');
  const col = (k) => { const c = shade(base, k); return `rgb(${c[0] | 0},${c[1] | 0},${c[2] | 0})`; };
  g.fillStyle = col(0.72); g.fillRect(0, 0, W, H);
  // 잎 하나 = 작은 기울어진 타원(나뭇잎 모양), 3~4단계 명암
  for (let i = 0; i < 900; i++) {
    const x = hash(i, 1, seed) * W, y = hash(i, 2, seed) * H;
    const up = 1 - y / H;   // 위쪽일수록 밝게
    const r = hash(i, 3, seed);
    const k = r < 0.3 ? 0.80 : up * 0.6 + r * 0.5 > 0.75 ? 1.15 : up * 0.6 + r * 0.5 > 0.45 ? 1.0 : 0.88;
    g.fillStyle = col(k);
    for (const dx of [-W, 0, W]) {
      g.beginPath(); g.ellipse(x + dx, y, 5 + r * 4, 2.6 + r * 1.5, hash(i, 4, seed) * Math.PI, 0, Math.PI * 2); g.fill();
    }
  }
  // 픽셀처럼 보이게 계단으로 (부드러운 가장자리를 가장 가까운 색으로)
  const img = g.getImageData(0, 0, W, H);
  for (let i = 0; i < img.data.length; i += 4) for (let j = 0; j < 3; j++) img.data[i + j] = Math.round(img.data[i + j] / 12) * 12;
  g.putImageData(img, 0, 0);
  const t = canvasTex(cv, false); t.wrapS = THREE.RepeatWrapping; return t;
}

/** 벽·윗면 무늬를 붙일 수 있게 지형 면마다 무늬 좌표(UV)를 세상 좌표로 매김.
 *  윗면 = (x, z), 정면을 보는 벽 = (x, y), 옆을 보는 벽 = (z, y). 면 종류별로 재질 칸을 나눔(0 벽, 1 풀, 2 눈) */
export function worldUV(mesh, { tops = true, snowY = 12 } = {}) {
  let g = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry.clone();
  mesh.updateMatrixWorld(true);
  const pos = g.attributes.position, n = pos.count / 3;
  const uv = new Float32Array(pos.count * 2), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), nn = new THREE.Vector3();
  const kinds = [];
  for (let t = 0; t < n; t++) {
    a.fromBufferAttribute(pos, t * 3).applyMatrix4(mesh.matrixWorld);
    b.fromBufferAttribute(pos, t * 3 + 1).applyMatrix4(mesh.matrixWorld);
    c.fromBufferAttribute(pos, t * 3 + 2).applyMatrix4(mesh.matrixWorld);
    nn.subVectors(b, a).cross(c.clone().sub(a)).normalize();
    const top = tops && nn.y > 0.7;
    kinds.push(top ? ((a.y + b.y + c.y) / 3 > snowY ? 2 : 1) : 0);
    for (const [k, p] of [[0, a], [1, b], [2, c]]) {
      let u, v;
      if (top) { u = p.x; v = p.z; } else if (Math.abs(nn.x) > Math.abs(nn.z)) { u = p.z; v = p.y; } else { u = p.x; v = p.y; }
      uv[(t * 3 + k) * 2] = u / TEX_M; uv[(t * 3 + k) * 2 + 1] = v / TEX_M;
    }
  }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  // 같은 종류끼리 모아 재질 칸으로
  const order = [...kinds.keys()].sort((p, q) => kinds[p] - kinds[q]);
  const ng = new THREE.BufferGeometry();
  for (const name of Object.keys(g.attributes)) {
    const src = g.attributes[name], it = src.itemSize, arr = new Float32Array(src.count * it);
    order.forEach((t, j) => { for (let k = 0; k < 3 * it; k++) arr[j * 3 * it + k] = src.array[t * 3 * it + k]; });
    ng.setAttribute(name, new THREE.BufferAttribute(arr, it));
  }
  let start = 0;
  for (const kind of [0, 1, 2]) { const cnt = kinds.filter((k) => k === kind).length * 3; if (cnt) ng.addGroup(start, cnt, kind); start += cnt; }
  return ng;
}

/** 단 윗면 가장자리에서 아래로 흘러내리는 풀 띠 (윗면 삼각형의 바깥 모서리마다 세로 띠) */
export function buildFringe(mesh, tex, depth = 0.075) {
  mesh.updateMatrixWorld(true);
  const g = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry;
  const pos = g.attributes.position, P = [], key = (v) => `${v.x.toFixed(3)},${v.y.toFixed(3)},${v.z.toFixed(3)}`;
  const edges = new Map();
  for (let t = 0; t < pos.count / 3; t++) {
    const v = [0, 1, 2].map((k) => new THREE.Vector3().fromBufferAttribute(pos, t * 3 + k).applyMatrix4(mesh.matrixWorld));
    const nn = v[1].clone().sub(v[0]).cross(v[2].clone().sub(v[0])).normalize();
    if (nn.y < 0.9) continue;
    const cen = v[0].clone().add(v[1]).add(v[2]).multiplyScalar(1 / 3);
    for (let k = 0; k < 3; k++) {
      const p = v[k], q = v[(k + 1) % 3], kk = [key(p), key(q)].sort().join('|');
      if (edges.has(kk)) edges.get(kk).n++; else edges.set(kk, { p, q, cen, n: 1 });
    }
  }
  let u0 = 0;
  for (const { p, q, cen, n } of edges.values()) {
    if (n !== 1) continue;
    const d = q.clone().sub(p); d.y = 0; const len = d.length(); if (len < 1e-4) continue;
    const out = V3(-d.z, 0, d.x).normalize(); if (out.dot(cen.clone().sub(p)) > 0) out.negate();
    const o = out.multiplyScalar(0.006);
    const a = p.clone().add(o), b = q.clone().add(o), a2 = a.clone().add(V3(0, -depth, 0)), b2 = b.clone().add(V3(0, -depth, 0));
    const u1 = u0 + len / TEX_M;
    P.push([a, u0, 0], [b, u1, 0], [b2, u1, 1], [a, u0, 0], [b2, u1, 1], [a2, u0, 1]);
    u0 = u1;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(P.flatMap(([v]) => [v.x, v.y, v.z]), 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(P.flatMap(([, u, v]) => [u, 1 - v]), 2));
  geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: tex, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 1 }));
  m.userData.noLine = true;
  return m;
}
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);

/** 나무: 울퉁불퉁한 구(잎) + 짧은 줄기. 영상처럼 3D 구에 잎 그림을 입힘(leafTex), 스킬 방식은 한 색 */
export function makeTree(r, seed, leafTex) {
  const grp = new THREE.Group();
  const geo = new THREE.SphereGeometry(r, 18, 12);
  const p = geo.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const n = v.clone().normalize();
    const bump = 1 + (vnoise(n.x * 3 + 5, n.y * 3 + n.z * 2 + 5, 999, seed) - 0.5) * 0.28;
    v.copy(n).multiplyScalar(r * bump); v.y *= 0.92;
    p.setXYZ(i, v.x, v.y, v.z);
  }
  geo.computeVertexNormals();
  const leaf = new THREE.Mesh(geo, new THREE.MeshStandardMaterial(leafTex ? { map: leafTex, roughness: 1 } : { color: PAL.leaf, roughness: 1 }));
  leaf.position.y = r * 0.55 + r * 0.9;
  leaf.rotation.y = seed * 1.7;
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.12, r * 0.16, r * 0.9, 6), new THREE.MeshStandardMaterial({ color: PAL.trunk, roughness: 1 }));
  trunk.position.y = r * 0.45;
  for (const m of [leaf, trunk]) { m.castShadow = m.receiveShadow = true; grp.add(m); }
  return grp;
}
