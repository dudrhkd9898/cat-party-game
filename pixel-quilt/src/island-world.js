// 냥봉산 섬 느낌 시험 (2026-12-02): 사용자 구상 그림(art/reference/cat-island-concept-2026-12-02.png) 기준
// - 작은 바위를 이어 붙이지 않고 구역마다 큰 덩어리: 아래 = 주상절리(육각 기둥) 계단 단, 윗면은 풀
// - 칸 = 단 앞에 홀로 선 육각 기둥 (밝은 돌 + 이끼 윗면 + 풀포기)
// - 휴식 공간 = 앞으로 넓게 나온 기둥 단 + 풀 + 고양이 물건(상자, 털실, 생선 말리는 대, 스크래처, 작은 도리이) + 나무
// - 위쪽 바위산·설산은 아직 자리만 잡은 임시 모양 (봉우리 두 개 = 고양이 귀)
// - 바다, 하얀 물거품, 앞쪽 작은 섬 세 개 = 고양이 발바닥 젤리
import * as THREE from 'three';
import { noise } from './from-quilt/noise.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const C = (h) => new THREE.Color(h);
export const rnd = (i, s = 1) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
const sstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// ---------- 크기 ----------
export const SEA_Y = 0;
export const TIERS = 9;
export const TIER_H = 1.25;                     // 단 하나 높이
export const tierY = (i) => 0.9 + i * TIER_H;   // 단 윗면 높이
const R0 = 17, STEP_IN = 1.3;                   // 맨 아래 단 반지름, 단마다 안으로 물러나는 정도
export const tierR = (i, th) => (R0 - i * STEP_IN) * (1 + 0.035 * noise(Math.cos(th) * 2 + i * 0.7, Math.sin(th) * 2));
const COL_R = 0.55;                             // 육각 기둥 (꼭짓점까지) → 마주 보는 면 사이 약 0.95

// ---------- 색 ----------
const BASALT = [C('#5f5550'), C('#6b6058'), C('#574e4a'), C('#73675d')];   // 기둥 옆면 (갈색 도는 회색)
const GRASS = [C('#6fa53a'), C('#7cb340'), C('#62983a'), C('#86ba48')];
const STONE = C('#b3a28c'), MOSS = C('#a6d95e'), BARE = C('#857a70');   // 칸 돌은 밝은 돌 + 연두 이끼로 단(진한 풀)과 구분
const SNOW = C('#eef3f8'), PEAK = C('#6c625b');

/** 육각 기둥 하나를 배열에 쌓음 (윗모서리는 살짝 깎아 부드럽게) */
function hexPrism(A, cx, cz, r, y0, y1, rot, side, top) {
  const ring = (rr, y) => Array.from({ length: 6 }, (_, k) => { const a = rot + k * Math.PI / 3; return V(cx + Math.cos(a) * rr, y, cz + Math.sin(a) * rr); });
  const ch = Math.min(0.08, (y1 - y0) * 0.3);
  const b = ring(r, y0), m = ring(r, y1 - ch), t = ring(r * 0.86, y1);
  const tri = (p, q, s, col) => { for (const v of [p, q, s]) { A.p.push(v.x, v.y, v.z); A.c.push(col.r, col.g, col.b); } };
  const quad = (p, q, s, u, col) => { tri(p, q, s, col); tri(p, s, u, col); };
  for (let k = 0; k < 6; k++) {
    const k2 = (k + 1) % 6;
    const sd = side.clone().multiplyScalar(0.94 + 0.12 * ((k * 37 + Math.floor(cx * 9)) % 5) / 4);   // 면마다 아주 조금 다른 밝기
    quad(b[k], m[k], m[k2], b[k2], sd);
    quad(m[k], t[k], t[k2], m[k2], top);
    tri(V(cx, y1, cz), t[k2], t[k], top);
  }
}
function meshFrom(A, mat) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(A.p, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(A.c, 3));
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, mat);
  m.castShadow = m.receiveShadow = true;
  return m;
}
const vmat = () => new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 1 });
const pick = (arr, i, s) => arr[Math.floor(rnd(i, s) * arr.length)];

/** 계단 단: 단마다 바깥 둘레에 육각 기둥 한 줄 + 그 안쪽은 풀 덮인 평평한 땅 */
function buildTiers(rest) {
  const grp = new THREE.Group();
  for (let i = 0; i < TIERS; i++) {
    const A = { p: [], c: [] };
    const y1 = tierY(i), y0 = i ? tierY(i - 1) - 0.3 : SEA_Y - 0.6;
    const rMid = R0 - i * STEP_IN;
    const n = Math.floor((2 * Math.PI * rMid) / (COL_R * 1.72));
    for (let j = 0; j < n; j++) {
      const th = (j / n) * Math.PI * 2;
      if (Math.cos(th - Math.PI / 2) < -0.55) continue;      // 카메라 반대쪽은 생략
      const R = tierR(i, th) - COL_R * 0.9;
      const cx = Math.cos(th) * R, cz = Math.sin(th) * R;
      const id = i * 1000 + j;
      // 윗면 높이: 대부분 단 높이, 가끔 한 마디 낮거나 높아 기둥 느낌
      const u = rnd(id, 2);
      const top = y1 + (u < 0.12 ? -0.32 : u > 0.9 ? 0.18 : (rnd(id, 3) - 0.5) * 0.12);
      const bare = rnd(id, 4) < 0.18;                          // 풀이 벗겨진 기둥 머리
      hexPrism(A, cx, cz, COL_R, y0, top, th, pick(BASALT, id, 5), bare ? BARE : pick(GRASS, id, 6));
    }
    // 안쪽 풀밭 (다음 단 앞까지 덮음)
    const inner = new THREE.RingGeometry(Math.max(0.5, rMid - STEP_IN - 1.2), rMid - COL_R * 1.2, 72, 1);
    inner.rotateX(-Math.PI / 2); inner.translate(0, y1 - 0.03, 0);
    const P = inner.getAttribute('position');
    for (let k = 0; k < P.count; k += 1) { /* 그대로 */ }
    const g = inner.toNonIndexed(); const cnt = g.getAttribute('position').count;
    for (let k = 0; k < cnt; k++) { const c = GRASS[(k / 3 | 0) % 3]; A.c.push(c.r, c.g, c.b); }
    A.p.push(...g.getAttribute('position').array);
    const m = meshFrom(A, vmat());
    m.userData.paint = 'rock';
    grp.add(m);
  }
  // 속을 채우는 원뿔 (틈으로 바다가 비치지 않게)
  const core = new THREE.Mesh(new THREE.CylinderGeometry(R0 - TIERS * STEP_IN, R0 - 0.6, tierY(TIERS - 1), 40), new THREE.MeshStandardMaterial({ color: '#3e3836', roughness: 1 }));
  core.position.y = tierY(TIERS - 1) / 2 - 0.2;
  grp.add(core);
  return grp;
}

/** 휴식 공간: 단 앞으로 넓게 나온 기둥 무리 (윗면 높이 같게) */
function buildRestShelf(rest) {
  const A = { p: [], c: [] };
  const { x, tier, w, d } = rest;
  const y1 = tierY(tier), y0 = tierY(Math.max(0, tier - 2)) - 0.3;
  const R = tierR(tier, Math.PI / 2);
  const zBack = Math.sqrt(Math.max(0, R * R - x * x)) - 1.2;
  let id = 0;
  // 육각 벌집 배치
  const dx = COL_R * Math.sqrt(3), dz = COL_R * 1.5;
  for (let row = 0; row * dz < d; row++) {
    for (let col = -Math.ceil(w / dx); col <= Math.ceil(w / dx); col++) {
      const cx = x + col * dx + (row % 2 ? dx / 2 : 0);
      const cz = zBack + d - row * dz;
      if (Math.abs(cx - x) > w / 2 + noise(row, col) * 0.5) continue;
      const tid = 5000 + id++;
      const top = y1 + (rnd(tid, 2) - 0.5) * 0.05;   // 물건을 올려 둘 수 있게 거의 평평
      hexPrism(A, cx, cz, COL_R, y0, top, Math.PI / 6, pick(BASALT, tid, 5), pick(GRASS, tid, 6));
    }
  }
  const m = meshFrom(A, vmat());
  m.userData.paint = 'rock';
  return { mesh: m, top: y1, z: zBack + d / 2 };
}

/** 칸 돌: 단 앞에 홀로 선 육각 기둥 (밝은 돌, 이끼 윗면) */
export function buildStepColumn(n, plants) {
  const grp = new THREE.Group();
  const A = { p: [], c: [] };
  hexPrism(A, n.x, n.z, COL_R, n.base, n.y, Math.PI / 6 + (rnd(n.id, 7) - 0.5) * 0.4, STONE.clone().multiplyScalar(0.92 + rnd(n.id, 8) * 0.14), MOSS);
  const m = meshFrom(A, vmat());
  m.userData.paint = 'rock';
  grp.add(m);
  // 풀포기 하나 (고양이 서는 가운데를 피해 뒤쪽 가장자리)
  const nm = rnd(n.id, 9) < 0.2 ? 'Flowers' : rnd(n.id, 10) < 0.5 ? 'Tuft_A' : 'Tuft_B';
  if (plants[nm]) {
    const t = plants[nm].clone();
    t.scale.setScalar(nm === 'Flowers' ? 0.3 : 0.24);
    const s = rnd(n.id, 11) > 0.5 ? 1 : -1;
    t.position.set(n.x + s * 0.32, n.y, n.z - 0.28);
    t.rotation.y = rnd(n.id, 12) * 6.28;
    t.castShadow = true;
    grp.add(t);
  }
  return grp;
}

// ---------- 고양이 물건 (단순한 모양, 굵직하게) ----------
const std = (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 1, flatShading: true });
const shad = (m) => { m.castShadow = m.receiveShadow = true; return m; };
function box(w, h, d, c) { return shad(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), std(c))); }
function cardboardBox() {
  const g = new THREE.Group();
  const b = box(0.6, 0.38, 0.45, '#c79a5b'); b.position.y = 0.19; g.add(b);
  for (const s of [-1, 1]) { const f = box(0.6, 0.02, 0.2, '#d4a96a'); f.position.set(0, 0.42, s * 0.29); f.rotation.x = s * 0.9; g.add(f); }
  const tape = box(0.62, 0.02, 0.06, '#e8dcc0'); tape.position.set(0, 0.385, 0); g.add(tape);
  return g;
}
function yarnBall(c = '#e07a9a') {
  const g = new THREE.Group();
  const b = shad(new THREE.Mesh(new THREE.IcosahedronGeometry(0.16, 1), std(c))); b.position.y = 0.16; g.add(b);
  const th = box(0.5, 0.02, 0.03, c); th.position.set(0.3, 0.01, 0.05); th.rotation.y = 0.4; g.add(th);
  return g;
}
function fishRack() {
  const g = new THREE.Group();
  for (const s of [-1, 1]) { const p = box(0.07, 0.9, 0.07, '#7a5636'); p.position.set(s * 0.55, 0.45, 0); g.add(p); }
  const bar = box(1.25, 0.06, 0.06, '#8a6440'); bar.position.y = 0.86; g.add(bar);
  for (let i = 0; i < 3; i++) {
    const f = shad(new THREE.Mesh(new THREE.OctahedronGeometry(0.15, 0), std('#8fa3b8')));
    f.scale.set(0.45, 1.25, 0.18); f.position.set(-0.35 + i * 0.35, 0.62, 0); g.add(f);
    const tail = shad(new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.1, 3), std('#7d91a6'))); tail.position.set(-0.35 + i * 0.35, 0.44, 0); tail.rotation.z = Math.PI; g.add(tail);
  }
  return g;
}
function scratchPost() {
  const g = new THREE.Group();
  const base = box(0.55, 0.08, 0.55, '#8a6b52'); base.position.y = 0.04; g.add(base);
  const post = shad(new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.8, 8), std('#d9c08f'))); post.position.y = 0.48; g.add(post);
  const plat = box(0.45, 0.07, 0.45, '#a8846a'); plat.position.y = 0.9; g.add(plat);
  const pom = shad(new THREE.Mesh(new THREE.IcosahedronGeometry(0.06, 0), std('#e05d5d'))); pom.position.set(0.18, 0.75, 0.1); g.add(pom);
  return g;
}
function torii() {
  const g = new THREE.Group(), red = '#c8412f';
  for (const s of [-1, 1]) { const p = shad(new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 1.05, 8), std(red))); p.position.set(s * 0.42, 0.52, 0); g.add(p); }
  const k = box(1.25, 0.08, 0.12, '#2e2a2a'); k.position.y = 1.08; g.add(k);
  const k2 = box(1.1, 0.07, 0.1, red); k2.position.y = 1.0; g.add(k2);
  const n = box(1.0, 0.06, 0.08, red); n.position.y = 0.82; g.add(n);
  return g;
}
function catLantern() {   // 고양이 귀가 달린 작은 돌등
  const g = new THREE.Group(), st = '#a49c90';
  const b = box(0.22, 0.3, 0.22, st); b.position.y = 0.15; g.add(b);
  const lamp = box(0.3, 0.22, 0.3, '#b9b0a2'); lamp.position.y = 0.41; g.add(lamp);
  const glow = box(0.16, 0.1, 0.31, '#ffd77a'); glow.position.y = 0.42; g.add(glow);
  const roof = box(0.4, 0.08, 0.4, st); roof.position.y = 0.56; g.add(roof);
  for (const s of [-1, 1]) { const e = shad(new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.14, 4), std(st))); e.position.set(s * 0.11, 0.67, 0); e.rotation.y = Math.PI / 4; g.add(e); }
  return g;
}

/** 휴식 공간 꾸밈 */
function dressRest(shelf, rest, plants) {
  const g = new THREE.Group();
  const y = shelf.top, x0 = rest.x, z0 = shelf.z;
  const put = (o, dx, dz, ry = 0, s = 1) => { o.position.set(x0 + dx, y, z0 + dz); o.rotation.y = ry; o.scale.multiplyScalar(s); g.add(o); return o; };
  const plant = (nm, h, dx, dz, ry = 0) => { const p = plants[nm]; if (!p) return; const m = p.clone(); m.traverse((o) => { if (o.isMesh) o.castShadow = o.receiveShadow = true; }); m.scale.setScalar(h); put(m, dx, dz, ry); };
  put(torii(), -1.9, -0.7, 0.15);
  put(cardboardBox(), 1.35, 0.35, -0.3);
  put(yarnBall(), 0.75, 0.75);
  put(yarnBall('#7fb6e0'), 1.9, 0.9, 1.0, 0.8);
  put(fishRack(), -0.6, -0.95, 0.05);
  put(scratchPost(), 2.4, -0.6, 0.3);
  put(catLantern(), -2.7, 0.55, 0.2);
  plant('Tree_A', 2.3, -3.0, -1.0); plant('Tree_B', 2.0, 3.1, -1.1, 1.2);
  plant('Bush_Berry', 0.55, -3.2, 0.3); plant('Bush', 0.6, 3.3, 0.4, 2);
  plant('Flowers', 0.35, -1.2, 0.9); plant('Flowers', 0.3, 0.2, 1.0, 1.5); plant('Grass_Short', 0.3, 2.7, 0.9);
  plant('Stump', 0.35, -2.2, 0.95);
  return g;
}

/** 위쪽: 바위산 + 설산 (임시: 봉우리 두 개 = 고양이 귀) */
function buildPeak() {
  const grp = new THREE.Group();
  const baseY = tierY(TIERS - 1) - 0.5;
  const parts = [{ x: -3.2, r: 5.6, h: 15.5, rot: 0.3 }, { x: 3.4, r: 5.4, h: 14.5, rot: 1.1 }, { x: 0, r: R0 - TIERS * STEP_IN + 0.8, h: 7.5, rot: 0.7 }];
  for (const [k, p] of parts.entries()) {
    const g = new THREE.ConeGeometry(p.r, p.h, 7, 4).toNonIndexed();
    g.rotateY(p.rot);
    const P = g.getAttribute('position');
    for (let i = 0; i < P.count; i++) {
      const v = V(P.getX(i), P.getY(i), P.getZ(i));
      const t = (v.y + p.h / 2) / p.h;
      const n = noise(v.x * 0.5 + k * 5, v.z * 0.5 + v.y * 0.3);
      if (t < 0.98) { v.x *= 1 + n * 0.12; v.z *= 1 + n * 0.12; }
      P.setXYZ(i, v.x + p.x, v.y + baseY + p.h / 2, v.z);
    }
    const col = [];
    for (let i = 0; i < P.count; i += 3) {
      const yy = (P.getY(i) + P.getY(i + 1) + P.getY(i + 2)) / 3;
      const s = sstep(19.5, 21, yy + noise(P.getX(i) * 0.6, P.getZ(i) * 0.6) * 2.2);
      const c = PEAK.clone().lerp(SNOW, s).multiplyScalar(0.92 + rnd(i, k) * 0.12);
      for (let j = 0; j < 3; j++) col.push(c.r, c.g, c.b);
    }
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.computeVertexNormals();
    const m = shad(new THREE.Mesh(g, vmat()));
    m.userData.paint = 'rock';
    grp.add(m);
  }
  return grp;
}

/** 바다, 물거품, 발바닥 젤리 섬 세 개 */
function buildSea() {
  const grp = new THREE.Group();
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), new THREE.MeshStandardMaterial({ color: '#2f6fb3', roughness: 0.9 }));
  sea.rotation.x = -Math.PI / 2; sea.position.y = SEA_Y - 0.05; sea.receiveShadow = true; grp.add(sea);
  const ringAt = (rIn, rOut, y, color, seed) => {
    const g = new THREE.RingGeometry(rIn, rOut, 96, 1);
    const P = g.getAttribute('position');
    for (let i = 0; i < P.count; i++) { const a = Math.atan2(P.getY(i), P.getX(i)), r = Math.hypot(P.getX(i), P.getY(i)); const k = 1 + noise(Math.cos(a) * 3 + seed, Math.sin(a) * 3) * 0.05; P.setXY(i, Math.cos(a) * r * k, Math.sin(a) * r * k); }
    g.rotateX(-Math.PI / 2); g.translate(0, y, 0);
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color, roughness: 1 })); m.receiveShadow = true; return m;
  };
  grp.add(ringAt(R0 - 1, R0 + 3.2, SEA_Y - 0.03, '#4c93d1', 1));
  grp.add(ringAt(R0 - 1, R0 + 0.9, SEA_Y - 0.01, '#f4f8fb', 2));
  // 발바닥 젤리 섬: 육각 기둥 무리, 윗면 풀
  const pads = [[-5.2, R0 + 5.2, 1.9], [0, R0 + 6.2, 2.1], [5.2, R0 + 5.2, 1.9]];
  pads.forEach(([px, pz, pr], k) => {
    const A = { p: [], c: [] };
    const dx = COL_R * Math.sqrt(3), dz = COL_R * 1.5;
    for (let row = -4; row <= 4; row++) for (let col = -4; col <= 4; col++) {
      const cx = px + col * dx + (row & 1 ? dx / 2 : 0), cz = pz + row * dz;
      const d = Math.hypot(cx - px, (cz - pz) * 1.15);
      if (d > pr) continue;
      const id = 7000 + k * 100 + row * 10 + col;
      hexPrism(A, cx, cz, COL_R, SEA_Y - 0.6, 0.75 - d * 0.12 + (rnd(id, 2) - 0.5) * 0.1, Math.PI / 6, pick(BASALT, id, 5), pick(GRASS, id, 6));
    }
    const m = meshFrom(A, vmat()); m.userData.paint = 'rock'; grp.add(m);
    grp.add(ringAt(pr + 0.1, pr + 0.7, SEA_Y - 0.01, '#f4f8fb', 5 + k).translateX(px).translateZ(pz));
  });
  return grp;
}

function buildSky(scene) {
  const cv = document.createElement('canvas'); cv.width = 4; cv.height = 256;
  const g = cv.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 256);
  gr.addColorStop(0, '#4f93dc'); gr.addColorStop(0.7, '#9ccbef'); gr.addColorStop(1, '#d9eefa');
  g.fillStyle = gr; g.fillRect(0, 0, 4, 256);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace;
  scene.background = t;
}

/** 시험용 길: 아래에서 위로 지그재그, 갈림길 하나, 휴식 공간 하나 */
export function makePath() {
  const nodes = [];
  const add = (x, y, type = 'step') => { const n = { id: nodes.length, x, y, type }; nodes.push(n); return n; };
  let x = 0.4, y = tierY(0) + 0.45;
  const rest = { x: 0, tier: 3, w: 7.4, d: 3.4 };
  for (let i = 0; y < tierY(TIERS - 1) - 0.4; i++) {   // 계단 구역 안에서만 (위는 설산 구역)
    const n = add(x, y);
    if (Math.abs(y - tierY(rest.tier)) < 0.5 && !nodes.some((m) => m.type === 'rest')) { n.type = 'rest'; n.x = rest.x + 0.9; n.y = tierY(rest.tier); y = n.y; x = n.x; }
    const dy = (i % 2 ? 0.8 : 0.45) + rnd(i, 21) * 0.15;
    x += (rnd(i, 22) > 0.5 ? 1 : -1) * (0.85 + rnd(i, 23) * 0.4);
    x = Math.max(-3.6, Math.min(3.6, x));
    y += dy;
  }
  // 각 칸이 서는 단(아래 단의 풀밭 위)과 깊이
  for (const n of nodes) {
    let k = 0; while (k < TIERS - 1 && tierY(k + 1) <= n.y - 0.2) k++;
    n.tier = k;
    const R = tierR(k + 1, Math.PI / 2) + COL_R * 1.2;   // 단 앞면에서 떨어져 홀로 서게
    n.z = n.type === 'rest' ? 0 : Math.sqrt(Math.max(0, R * R - n.x * n.x));
    n.base = tierY(k) - 0.3;
  }
  return { nodes, rest };
}

export function buildIsland(scene, plants) {
  buildSky(scene);
  const { nodes, rest } = makePath();
  scene.add(buildSea());
  scene.add(buildTiers(rest));
  const shelf = buildRestShelf(rest);
  scene.add(shelf.mesh);
  scene.add(dressRest(shelf, rest, plants));
  const front = shelf.z + rest.d / 2;
  for (const n of nodes) {
    if (n.type === 'rest') { n.z = shelf.z + 0.6; continue; }
    if (n.tier + 1 === rest.tier && Math.abs(n.x - rest.x) < rest.w / 2 + 0.6) { n.z = front + COL_R * 0.95; n.base = tierY(Math.max(0, n.tier - 1)) - 0.3; }
    scene.add(buildStepColumn(n, plants));
  }
  scene.add(buildPeak());
  return { nodes, rest, shelf };
}
