// 냥봉산 섬 느낌 시험 (2026-12-02): 사용자 구상 그림(art/reference/cat-island-concept-2026-12-02.png) 기준
// - 작은 바위를 이어 붙이지 않고 구역마다 큰 덩어리: 아래 = 주상절리(육각 기둥) 계단 단, 윗면은 풀
// - 칸 = 단 앞에 홀로 선 육각 기둥 (밝은 돌 + 이끼 윗면 + 풀포기)
// - 휴식 공간 = 앞으로 넓게 나온 기둥 단 + 풀 + 고양이 물건(상자, 털실, 생선 말리는 대, 스크래처, 작은 도리이) + 나무
// - 위쪽 바위산·설산은 아직 자리만 잡은 임시 모양 (봉우리 두 개 = 고양이 귀)
// - 바다, 하얀 물거품, 앞쪽 작은 섬 세 개 = 고양이 발바닥 젤리
// 2판(사용자: "90년대 3D 게임 같다"): ① 고른 팔레트(따뜻한 빛·보랏빛 그늘, 기둥 아래로 갈수록 어둡게)
//   ② 반듯함 깨기(기둥 굵기·기울기·깨진 윗면, 모서리로 늘어진 풀) ③ 풀포기·잔돌·꽃 흩뿌리기 ④ 구름·하늘 디더·물결·거리 안개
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

// ---------- 판별 색·모양 설정 ----------
const STYLES = {
  v1: {
    basalt: ['#5f5550', '#6b6058', '#574e4a', '#73675d'], grass: ['#6fa53a', '#7cb340', '#62983a', '#86ba48'],
    stone: '#b3a28c', moss: '#a6d95e', bare: '#857a70', peak: '#6c625b', snow: '#eef3f8', core: '#3e3836',
    sea: '#2f6fb3', shallow: '#4c93d1', foam: '#f4f8fb', rough: false,
  },
  v2: {
    // 그림의 색: 따뜻한 갈색 현무암(아래는 보랏빛 어둠), 노란 기 도는 풀, 모래빛 칸 돌
    basalt: ['#74594f', '#6a5150', '#7e6257', '#634b4c'], basaltLow: '#3b2e3a', grass: ['#8fcf3e', '#7cbf3a', '#9bd84a', '#86c63c'],
    drip: '#5c9a34', stone: '#d6bf98', stoneLow: '#8d7466', moss: '#bfe85c', bare: '#a08876',
    peak: '#7c6a62', peakDark: '#4e4048', snow: '#f4f7ff', core: '#2e2430',
    sea: '#2a63b0', shallow: '#4aa0dc', foam: '#ffffff', rough: true,
  },
};
STYLES.v3 = { ...STYLES.v2, tex: true };   // 3판: 2판 + 손그림 표면 무늬 (아래 makeSideTex·makeTopTex)
let S = null;   // 지금 만드는 판의 설정
const col = (h) => C(h);
const pickC = (arr, i, s) => col(arr[Math.floor(rnd(i, s) * arr.length)]);

/** 육각 기둥 하나를 배열에 쌓음.
 *  o: {lean:[x,z] 기울기, tilt:[x,z] 깨진 윗면 기울기, drip: 풀이 옆으로 늘어지는 깊이, dripC: 그 색, low: 아래쪽 색} */
function hexPrism(A, cx, cz, r, y0, y1, rot, side, top, o = {}) {
  const lean = o.lean || [0, 0], tilt = o.tilt || [0, 0];
  const h = y1 - y0;
  const P = (k, rr, y) => {
    const a = rot + k * Math.PI / 3, t = (y - y0) / h;
    return V(cx + Math.cos(a) * rr + lean[0] * t * h, y, cz + Math.sin(a) * rr + lean[1] * t * h);
  };
  const topY = (k, rr) => { const a = rot + k * Math.PI / 3; return y1 + (Math.cos(a) * tilt[0] + Math.sin(a) * tilt[1]) * rr; };
  const ch = Math.min(0.08, h * 0.3);
  const low = o.low || side.clone().multiplyScalar(0.62);
  // 옆면은 A(옆면 무늬), 윗면·늘어진 풀은 A.t(풀 무늬)에 쌓음. 무늬 좌표: 옆면 = (면 가로, 높이), 윗면 = 땅 위 x·z
  const vari = Math.floor(rnd(Math.floor(cx * 7.3) * 31 + Math.floor(cz * 5.1), 77) * (o.noMoss ? 3 : SIDE_VARS)), voff = rnd(Math.floor(cx * 3.7 + cz * 9.1), 78) * 4;
  let su = [0, 1];
  // 3판 옆면: 색은 무늬 그림(현무암·이끼)이 갖고, 점 색은 "기본 현무암 색에 대한 배율"(기둥마다 색 차이, 아래쪽 보랏빛 어둠)
  const put = (T, v, q, uv) => {
    T.p.push(v.x, v.y, v.z);
    if (S.tex && T === A) T.c.push(q.r / SIDE_BASE.r, q.g / SIDE_BASE.g, q.b / SIDE_BASE.b); else T.c.push(q.r, q.g, q.b);
    if (T.uv) T.uv.push(uv[0], uv[1]);
  };
  const sideUV = (v, j) => [(vari + 0.02 + su[j] * 0.96) / SIDE_VARS, v.y / 2 + voff];
  const topUV = (v) => [v.x / 2, v.z / 2];
  const tri = (a, b, c, ca, cb, cc, top = true, js = null) => {
    const T = top && A.t ? A.t : A;
    [[a, ca], [b, cb], [c, cc]].forEach(([v, q], i) => put(T, v, q, top ? topUV(v) : sideUV(v, js ? js[i] : 0)));
  };
  const sideAt = (y) => low.clone().lerp(side, sstep(y0, y0 + Math.min(h, 2.2), y));   // 아래로 갈수록 어둡게
  const centerTop = V(cx + lean[0] * h, y1, cz + lean[1] * h);
  for (let k = 0; k < 6; k++) {
    const k2 = (k + 1) % 6;
    const f = 0.95 + 0.1 * ((k * 37 + Math.floor(Math.abs(cx) * 9)) % 5) / 4;   // 면마다 아주 조금 다른 밝기
    const sc = (y) => sideAt(y).multiplyScalar(f);
    const yt1 = topY(k, r), yt2 = topY(k2, r);
    const b1 = P(k, r, y0), b2 = P(k2, r, y0);
    const m1 = P(k, r, yt1 - ch), m2 = P(k2, r, yt2 - ch);
    const t1 = P(k, r * 0.86, topY(k, r * 0.86)), t2 = P(k2, r * 0.86, topY(k2, r * 0.86));
    if (o.drip) {
      // 풀이 모서리 밖으로 늘어진 띠 (꼭짓점마다 깊이가 달라 들쭉날쭉)
      const q1 = o.drip * (0.3 + rnd(Math.floor(cx * 31 + cz * 17) + k, 3)), q2 = o.drip * (0.3 + rnd(Math.floor(cx * 31 + cz * 17) + k2, 3));
      const d1 = P(k, r * 1.02, yt1 - ch - q1), d2 = P(k2, r * 1.02, yt2 - ch - q2);
      tri(b1, d1, d2, sc(b1.y), sc(d1.y), sc(d2.y), false, [0, 0, 1]); tri(b1, d2, b2, sc(b1.y), sc(d2.y), sc(b2.y), false, [0, 1, 1]);
      const g = o.dripC;
      tri(d1, m1, m2, g, g, g); tri(d1, m2, d2, g, g, g);
    } else {
      tri(b1, m1, m2, sc(b1.y), sc(m1.y), sc(m2.y), false, [0, 0, 1]); tri(b1, m2, b2, sc(b1.y), sc(m2.y), sc(b2.y), false, [0, 1, 1]);
    }
    tri(m1, t1, t2, top, top, top); tri(m1, t2, m2, top, top, top);
    tri(centerTop, t2, t1, top, top, top);
  }
}
/** 쌓은 배열 → 물체. 무늬판(A.t 있음)이면 옆면(현무암 무늬)·윗면(풀 무늬) 두 재질 */
function meshFrom(A, mat) {
  const g = new THREE.BufferGeometry();
  const T = A.t || { p: [], c: [], uv: [] };
  const ns = A.p.length / 3, nt = T.p.length / 3;
  g.setAttribute('position', new THREE.Float32BufferAttribute([...A.p, ...T.p], 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute([...A.c, ...T.c], 3));
  if (A.uv) g.setAttribute('uv', new THREE.Float32BufferAttribute([...A.uv, ...T.uv], 2));
  g.computeVertexNormals();
  let m;
  if (A.t) { g.addGroup(0, ns, 0); g.addGroup(ns, nt, 1); m = new THREE.Mesh(g, texMats()); }
  else m = new THREE.Mesh(g, mat);
  m.castShadow = m.receiveShadow = true;
  return m;
}
const vmat = () => new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 1 });
/** 기둥 배열 시작: 3판이면 무늬 좌표·윗면 칸을 함께 */
const newA = () => (S.tex ? { p: [], c: [], uv: [], t: { p: [], c: [], uv: [] } } : { p: [], c: [] });

// ---------- 손그림 표면 무늬 (3판) ----------
// Low Poly Stones·Stylized Free Rocks 색 그림을 보고 따온 그리는 법 (그림을 복사하지 않고 규칙만):
//  ① 면 하나는 거의 한 색으로 평평하게, ② 모서리를 따라 조금 밝은 테두리(닳은 자리),
//  ③ 면 안쪽에 모양이 들쭉날쭉한 어두운 얼룩 하나(경계는 또렷하게, 바깥 1px은 살짝 밝게),
//  ④ 가는 금 몇 줄과 작은 구멍 점 몇 개, ⑤ 대비는 작게(가장 어둡고 밝은 곳이 평균의 ±15% 안팎).
// 무늬는 밝기만 담은 회색이고, 색(현무암 갈색·풀 초록)은 점 색이 정한다 → 같은 무늬를 여러 색에 씀.
// 크기: 1m = 64칸 (칸 확대 화면에서 무늬 1칸 ≈ 화면 1~2픽셀)
const SIDE_VARS = 8, TP = 64;
const SIDE_BASE = new THREE.Color('#6f5650');   // 옆면 무늬 그림의 기본 현무암 색 (점 색은 이것에 대한 배율)
let _tex = null;
function texMats() {
  if (!_tex) {
    const side = canvasTex(makeSideTex(), THREE.ClampToEdgeWrapping, THREE.RepeatWrapping);
    side.colorSpace = THREE.SRGBColorSpace;   // 옆면 무늬는 진짜 색 그림 (현무암 + 이끼)
    const top = canvasTex(makeTopTex(), THREE.RepeatWrapping, THREE.RepeatWrapping);
    // 윗면 무늬는 밝기만(기본 0.85로 담음) → 재질 색을 1/0.85로 올려 평균 밝기를 2판과 같게
    _tex = [new THREE.MeshStandardMaterial({ map: side, vertexColors: true, flatShading: true, roughness: 1 }),
            new THREE.MeshStandardMaterial({ map: top, color: new THREE.Color(1, 1, 1).multiplyScalar(1 / 0.85), vertexColors: true, flatShading: true, roughness: 1 })];
  }
  return _tex;
}
function canvasTex(cv, ws, wt) {
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.NoColorSpace;   // 밝기 배율 그대로 (색 공간 변환 없이)
  t.wrapS = ws; t.wrapT = wt;
  t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestMipmapNearestFilter;   // 멀리서도 지글거리지 않게
  return t;
}
/** 값 배열(1 = 기본 밝기) → 회색 그림. 밝기는 0.03 단위로 끊어 색 수를 줄임 */
function toCanvas(val, w, h) {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  const g = cv.getContext('2d'), im = g.createImageData(w, h);
  for (let i = 0; i < w * h; i++) {
    const v = Math.round(Math.min(1.17, Math.max(0.6, val[i])) / 0.04) * 0.04;
    const c = Math.round(Math.min(1, v * 0.85) * 255);   // 0.85 = 기본 밝기 (1.17까지 밝게 담을 여유)
    im.data.set([c, c, c, 255], i * 4);
  }
  g.putImageData(im, 0, 0);
  return cv;
}
/** 이어 붙여도 이음매 없는 낮은 주파수 얼룩 (위아래·좌우 주기) */
function tileNoise(x, y, w, h, f, seed) {
  const a = (x / w) * Math.PI * 2, b = (y / h) * Math.PI * 2, R = f * w / (Math.PI * 2);
  return noise(Math.cos(a) * R + seed + Math.cos(b) * R * 0.7, Math.sin(a) * R + Math.sin(b) * R * 0.7 + seed * 1.7);
}
function inPoly(px, py, poly) {
  let c = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i], [xj, yj] = poly[j];
    if ((yi > py) !== (yj > py) && px < ((xj - xi) * (py - yi)) / (yj - yi) + xi) c = !c;
  }
  return c;
}
/** 현무암 기둥 옆면 무늬: 가로 SIDE_VARS가지 × 세로 2m (세로로 이어 붙음) */
export function makeSideTex() {
  const TW = TP, TH = TP * 2, W = TW * SIDE_VARS;
  const val = new Float32Array(W * TH).fill(1);
  const moss = new Uint8Array(W * TH);
  for (let v = 0; v < SIDE_VARS; v++) {
    const at = (x, y) => v * TW + ((x % TW) + TW) % TW + (((y % TH) + TH) % TH) * W;
    const add = (x, y, d) => { if (x < 0 || x >= TW) return; val[at(x, y)] += d; };
    const R = (k) => rnd(v * 97 + k, 301);
    // ① 바탕 + 아주 약한 구름 얼룩
    for (let y = 0; y < TH; y++) for (let x = 0; x < TW; x++) val[at(x, y)] = 0.97 + Math.round(tileNoise(x, y, TW, TH, 3, v * 11) * 2) * 0.02;
    // ③ 어두운 얼룩: 세로로 긴 들쭉날쭉 다각형 (위아래로 이어 붙게 두 번 그림)
    const cx = TW * (0.38 + R(1) * 0.24), cy = TH * R(2), rx = TW * (0.16 + R(3) * 0.12), ry = TH * (0.14 + R(4) * 0.12);
    const poly = Array.from({ length: 8 }, (_, i) => { const a = (i / 8) * Math.PI * 2 + (R(10 + i) - 0.5) * 0.5, k = 0.7 + R(20 + i) * 0.45; return [cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k]; });
    for (const dy of [-TH, 0, TH]) {
      const pp = poly.map(([x, y]) => [x, y + dy]);
      for (let y = Math.floor(cy + dy - ry * 1.3); y < cy + dy + ry * 1.3; y++) for (let x = 0; x < TW; x++) {
        if (y < 0 || y >= TH) continue;
        if (inPoly(x + 0.5, y + 0.5, pp)) val[at(x, y)] -= 0.12;
        else if (inPoly(x + 1.5, y + 0.5, pp) || inPoly(x - 0.5, y + 0.5, pp) || inPoly(x + 0.5, y + 1.5, pp)) val[at(x, y)] += 0.05;   // 얼룩 바깥 1px 밝게
      }
    }
    // ② 세로 모서리(기둥의 꺾인 곳) 테두리: 들쭉날쭉한 폭으로 조금 밝게 (2단계)
    for (let y = 0; y < TH; y++) {
      for (const side of [0, 1]) {
        const j = 2 + Math.round((tileNoise(side * 17, y, 64, TH, 4, v * 5 + side) + 1) * 2.5);
        for (let e = 0; e < j; e++) add(side ? TW - 1 - e : e, y, e < j / 2 ? 0.1 : 0.05);
      }
    }
    // ④ 가로 마디 금(주상절리의 마디): 어두운 1px + 바로 아래 밝은 1px, 한쪽 모서리에서 시작
    const nj = 1 + Math.floor(R(30) * 2);
    for (let q = 0; q < nj; q++) {
      let y = Math.floor(R(31 + q) * TH);
      const fromLeft = R(35 + q) < 0.5, len = Math.floor(TW * (0.35 + R(40 + q) * 0.6));
      for (let i = 0; i < len; i++) {
        const x = fromLeft ? i : TW - 1 - i;
        if (R(50 + q * 64 + i) < 0.12) y += R(150 + q * 64 + i) < 0.5 ? 1 : -1;
        add(x, y, -0.25); add(x, y + 1, 0.08);
      }
    }
    // ④ 갈라지는 잔금 하나 (3~4갈래) + 작은 구멍 점
    if (R(60) < 0.7) {
      const sx = Math.floor(TW * (0.3 + R(61) * 0.4)), sy = Math.floor(R(62) * TH);
      for (let b = 0; b < 3 + Math.floor(R(63) * 2); b++) {
        let x = sx, y = sy; const dx = Math.cos(R(64 + b) * 6.28), dy = Math.sin(R(64 + b) * 6.28);
        for (let i = 0; i < 4 + R(70 + b) * 6; i++) { x += dx; y += dy; add(Math.round(x), Math.round(y), -0.15); }
      }
    }
    for (let q = 0; q < 3; q++) add(Math.floor(R(80 + q) * TW), Math.floor(R(85 + q) * TH), -0.14);
    // ⑥ 이끼 (사용자 Gemini 절벽 그림에서: 기둥 사이 틈(세로 모서리)과 금을 따라 자람, 경계는 또렷, 안에 어두운 점, 위쪽 가장자리 밝게)
    if (v >= 3) {   // 0~2번 무늬는 이끼 없음 (칸 돌처럼 밝은 기둥에 쓰면 이끼가 형광색이 되어서)
      const fromLeft = R(91) < 0.5, y0 = R(92) * TH, len = TH * (0.15 + R(93) * 0.3), wid = TW * (0.12 + R(94) * 0.18);
      const pts = [];
      for (let i = 0; i <= 10; i++) {
        const t = i / 10, w = wid * Math.sin(Math.PI * t) * (0.6 + R(100 + i) * 0.7);
        pts.push([fromLeft ? w : TW - 1 - w, y0 + t * len]);
      }
      const poly = fromLeft ? [[-2, y0], ...pts, [-2, y0 + len]] : [[TW + 1, y0], ...pts, [TW + 1, y0 + len]];
      for (const dy of [-TH, 0, TH]) {
        const pp = poly.map(([x, y]) => [x, y + dy]);
        for (let y = Math.floor(y0 + dy - 1); y < y0 + dy + len + 1; y++) for (let x = 0; x < TW; x++) {
          if (y < 0 || y >= TH || !inPoly(x + 0.5, y + 0.5, pp)) continue;
          const top = !inPoly(x + 0.5, y - 0.5, pp);
          moss[at(x, y)] = top ? 3 : rnd(x * 13 + y * 7 + v, 95) < 0.18 ? 1 : 2;
        }
      }
    }
  }
  // 색 그림으로: 바탕 = 기본 현무암 색 × 밝기, 이끼 = 이끼 색 (1 어두운 점, 2 보통, 3 위쪽 가장자리 밝게)
  const MOSSC = [null, new THREE.Color('#38582a'), new THREE.Color('#4d7533'), new THREE.Color('#67903d')];
  const cv = document.createElement('canvas'); cv.width = W; cv.height = TH;
  const g = cv.getContext('2d'), im = g.createImageData(W, TH), base = SIDE_BASE.clone().convertLinearToSRGB(), tmp = new THREE.Color();
  for (let i = 0; i < W * TH; i++) {
    const v = Math.round(Math.min(1.15, Math.max(0.7, val[i])) / 0.03) * 0.03;
    if (moss[i]) tmp.copy(MOSSC[moss[i]]).convertLinearToSRGB(); else tmp.copy(SIDE_BASE).convertLinearToSRGB().multiplyScalar(v);   // 밝기는 눈에 보이는 색(sRGB) 기준으로 곱함 (참고 그림 대비 ±15%)
    im.data.set([tmp.r * 255, tmp.g * 255, tmp.b * 255, 255].map((x) => Math.round(Math.min(255, x))), i * 4);
  }
  void base;
  g.putImageData(im, 0, 0);
  return cv;
}
/** 풀 윗면 무늬 (가로세로 이어 붙음, 2m): 약한 얼룩 + 밝은 풀잎 획 + 어두운 점 */
export function makeTopTex() {
  const N = TP * 2;
  const val = new Float32Array(N * N);
  const at = (x, y) => (((x % N) + N) % N) + (((y % N) + N) % N) * N;
  // (윗면 무늬는 선형 밝기 배율이라, 눈에 ±15% 보이게 하려면 숫자를 더 크게)
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) val[at(x, y)] = 0.95 + Math.round(tileNoise(x, y, N, N, 4, 3) * 2) * 0.05;
  // 어두운 풀 덩어리 몇 개 (경계 또렷, 바깥 1px 밝게)
  for (let k = 0; k < 6; k++) {
    const cx = rnd(k, 401) * N, cy = rnd(k, 402) * N, r = 7 + rnd(k, 403) * 9;
    const poly = Array.from({ length: 7 }, (_, i) => { const a = (i / 7) * 6.28 + rnd(k * 9 + i, 404) * 0.6; const q = r * (0.65 + rnd(k * 9 + i, 405) * 0.5); return [cx + Math.cos(a) * q, cy + Math.sin(a) * q * 0.8]; });
    for (let y = Math.floor(cy - r); y < cy + r; y++) for (let x = Math.floor(cx - r); x < cx + r; x++) {
      if (inPoly(x + 0.5, y + 0.5, poly)) val[at(x, y)] -= 0.16;
      else if (inPoly(x + 0.5, y + 1.5, poly)) val[at(x, y)] += 0.1;
    }
  }
  // 풀잎 획: 2~3픽셀 세로, 맨 위가 가장 밝음
  for (let k = 0; k < 420; k++) {
    const x = Math.floor(rnd(k, 411) * N), y = Math.floor(rnd(k, 412) * N), L = 2 + Math.floor(rnd(k, 413) * 2);
    for (let i = 0; i < L; i++) val[at(x, y + i)] += i === 0 ? 0.22 : 0.1;
    val[at(x, y + L)] -= 0.1;   // 잎 밑동 그늘
  }
  for (let k = 0; k < 160; k++) val[at(Math.floor(rnd(k, 421) * N), Math.floor(rnd(k, 422) * N))] -= 0.18;
  return toCanvas(val, N, N);
}
const shad = (m) => { m.traverse((o) => { if (o.isMesh) o.castShadow = o.receiveShadow = true; }); return m; };
function A_push(A, g, c) {
  const P = g.getAttribute('position');
  for (let i = 0; i < P.count; i++) { A.p.push(P.getX(i), P.getY(i), P.getZ(i)); A.c.push(c.r, c.g, c.b); }
}

/** 기둥 하나 모양 흔들기 (2판만) */
function roughOf(id, grassTop) {
  if (!S.rough) return {};
  const o = { low: col(S.basaltLow) };
  if (rnd(id, 41) < 0.35) o.lean = [(rnd(id, 42) - 0.5) * 0.08, (rnd(id, 43) - 0.5) * 0.06];
  if (rnd(id, 44) < 0.22) o.tilt = [(rnd(id, 45) - 0.5) * 0.5, (rnd(id, 46) - 0.3) * 0.4];   // 깨진 윗면
  if (grassTop && rnd(id, 47) < 0.85) { o.drip = 0.1 + rnd(id, 48) * 0.22; o.dripC = col(S.drip); }
  return o;
}

/** 계단 단: 단마다 바깥 둘레에 육각 기둥 한 줄 + 그 안쪽은 풀 덮인 평평한 땅 */
function buildTiers() {
  const grp = new THREE.Group();
  for (let i = 0; i < TIERS; i++) {
    const A = newA();
    const y1 = tierY(i), y0 = i ? tierY(i - 1) - 0.3 : SEA_Y - 0.6;
    const rMid = R0 - i * STEP_IN;
    const n = Math.floor((2 * Math.PI * rMid) / (COL_R * 1.72));
    for (let j = 0; j < n; j++) {
      const th = (j / n) * Math.PI * 2;
      if (Math.cos(th - Math.PI / 2) < -0.55) continue;      // 카메라 반대쪽은 생략
      const id = i * 1000 + j;
      const rr = S.rough ? COL_R * (0.9 + rnd(id, 49) * 0.18) : COL_R;
      const R = tierR(i, th) - rr * 0.9;
      const cx = Math.cos(th) * R, cz = Math.sin(th) * R;
      // 윗면 높이: 대부분 단 높이, 가끔 한 마디 낮거나 높아 기둥 느낌
      const u = rnd(id, 2);
      const top = y1 + (u < 0.12 ? -0.32 : u > 0.9 ? 0.18 : (rnd(id, 3) - 0.5) * 0.12) + (S.rough && u < 0.05 ? -0.35 : 0);
      const bare = rnd(id, 4) < 0.18;                          // 풀이 벗겨진 기둥 머리
      hexPrism(A, cx, cz, rr, y0, top, th + (S.rough ? (rnd(id, 50) - 0.5) * 0.3 : 0), pickC(S.basalt, id, 5), bare ? col(S.bare) : pickC(S.grass, id, 6), roughOf(id, !bare));
    }
    // 안쪽 풀밭 (다음 단 앞까지 덮음)
    const inner = new THREE.RingGeometry(Math.max(0.5, rMid - STEP_IN - 1.2), rMid - COL_R * 1.2, 72, 1).toNonIndexed();
    inner.rotateX(-Math.PI / 2); inner.translate(0, y1 - 0.03, 0);
    const cnt = inner.getAttribute('position').count;
    const T = A.t || A, IP = inner.getAttribute('position');
    for (let k = 0; k < cnt; k++) { const c = col(S.grass[(k / 3 | 0) % 3]); T.c.push(c.r, c.g, c.b); if (T.uv) T.uv.push(IP.getX(k) / 2, IP.getZ(k) / 2); }
    T.p.push(...IP.array);
    const m = meshFrom(A, vmat());
    m.userData.paint = 'rock';
    grp.add(m);
  }
  // 속을 채우는 원기둥 (틈으로 바다가 비치지 않게)
  const core = new THREE.Mesh(new THREE.CylinderGeometry(R0 - TIERS * STEP_IN, R0 - 0.6, tierY(TIERS - 1), 40), new THREE.MeshStandardMaterial({ color: S.core, roughness: 1 }));
  core.position.y = tierY(TIERS - 1) / 2 - 0.2;
  grp.add(core);
  return grp;
}

/** 단 위 풀포기·잔돌·꽃 (2판만): 앞쪽 보이는 곳에만 */
function scatter(plants, rest) {
  const grp = new THREE.Group();
  if (!S.rough) return grp;
  const peb = { p: [], c: [] };
  for (let i = 0; i < TIERS; i++) {
    const rMid = R0 - i * STEP_IN;
    for (let j = 0; j < 70; j++) {
      const id = 9000 + i * 100 + j;
      const th = Math.PI / 2 + (rnd(id, 1) - 0.5) * 2.6;
      const r = rMid - COL_R * 1.4 - rnd(id, 2) * (STEP_IN - 0.5);
      const x = Math.cos(th) * r, z = Math.sin(th) * r, y = tierY(i) - 0.03;
      if (i === rest.tier && Math.abs(x - rest.x) < rest.w / 2 + 0.5 && th > 1.1 && th < 2.0) continue;
      const u = rnd(id, 3);
      if (u < 0.55) {
        const nm = u < 0.08 ? 'Flowers' : u < 0.3 ? 'Grass_Short' : u < 0.45 ? 'Tuft_A' : 'Tuft_B';
        const p = plants[nm]; if (!p) continue;
        const t = shad(p.clone()); t.scale.setScalar(nm === 'Flowers' ? 0.26 : 0.17 + rnd(id, 4) * 0.12);
        t.position.set(x, y, z); t.rotation.y = rnd(id, 5) * 6.28; grp.add(t);
      } else if (u < 0.8) {
        // 잔돌: 작은 각진 돌
        const g = new THREE.DodecahedronGeometry(0.07 + rnd(id, 6) * 0.07, 0).toNonIndexed();
        g.scale(1, 0.6, 1); g.rotateY(rnd(id, 7) * 6); g.translate(x, y + 0.03, z);
        A_push(peb, g, col(S.bare).multiplyScalar(0.85 + rnd(id, 8) * 0.3));
      }
    }
  }
  if (peb.p.length) grp.add(meshFrom(peb, vmat()));
  return grp;
}

/** 휴식 공간: 단 앞으로 넓게 나온 기둥 무리 (윗면 높이 같게) */
function buildRestShelf(rest) {
  const A = newA();
  const { x, tier, w, d } = rest;
  const y1 = tierY(tier), y0 = tierY(Math.max(0, tier - 2)) - 0.3;
  const R = tierR(tier, Math.PI / 2);
  const zBack = Math.sqrt(Math.max(0, R * R - x * x)) - 1.2;
  let id = 0;
  const dx = COL_R * Math.sqrt(3), dz = COL_R * 1.5;
  for (let row = 0; row * dz < d; row++) {
    for (let c = -Math.ceil(w / dx); c <= Math.ceil(w / dx); c++) {
      const cx = x + c * dx + (row % 2 ? dx / 2 : 0);
      const cz = zBack + d - row * dz;
      if (Math.abs(cx - x) > w / 2 + noise(row, c) * 0.5) continue;
      const tid = 5000 + id++;
      const top = y1 + (rnd(tid, 2) - 0.5) * 0.05;   // 물건을 올려 둘 수 있게 거의 평평
      const front = row === 0 || Math.abs(cx - x) > w / 2 - 0.9;
      const o = S.rough ? { low: col(S.basaltLow), ...(front ? { drip: 0.12 + rnd(tid, 7) * 0.2, dripC: col(S.drip) } : {}) } : {};
      hexPrism(A, cx, cz, COL_R, y0, top, Math.PI / 6, pickC(S.basalt, tid, 5), pickC(S.grass, tid, 6), o);
    }
  }
  const m = meshFrom(A, vmat());
  m.userData.paint = 'rock';
  return { mesh: m, top: y1, z: zBack + d / 2 };
}

/** 칸 돌: 단 앞에 홀로 선 육각 기둥 (밝은 돌, 이끼 윗면) */
function buildStepColumn(n, plants) {
  const grp = new THREE.Group();
  const A = newA();
  const side = col(S.stone).multiplyScalar(0.92 + rnd(n.id, 8) * 0.14);
  hexPrism(A, n.x, n.z, COL_R, n.base, n.y, Math.PI / 6 + (rnd(n.id, 7) - 0.5) * 0.4, side, col(S.moss),
    S.rough ? { drip: 0.08 + rnd(n.id, 13) * 0.12, dripC: col(S.moss).multiplyScalar(0.78), low: col(S.stoneLow), noMoss: true } : {});
  const m = meshFrom(A, vmat());
  m.userData.paint = 'rock';
  grp.add(m);
  // 풀포기 하나 (고양이 서는 가운데를 피해 뒤쪽 가장자리)
  const nm = rnd(n.id, 9) < 0.2 ? 'Flowers' : rnd(n.id, 10) < 0.5 ? 'Tuft_A' : 'Tuft_B';
  if (plants[nm]) {
    const t = shad(plants[nm].clone());
    t.scale.setScalar(nm === 'Flowers' ? 0.3 : 0.24);
    const s = rnd(n.id, 11) > 0.5 ? 1 : -1;
    t.position.set(n.x + s * 0.32, n.y, n.z - 0.28);
    t.rotation.y = rnd(n.id, 12) * 6.28;
    grp.add(t);
  }
  return grp;
}

// ---------- 고양이 물건 (단순한 모양, 굵직하게) ----------
const std = (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 1, flatShading: true });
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
  const plant = (nm, h, dx, dz, ry = 0) => { const p = plants[nm]; if (!p) return; const m = shad(p.clone()); m.scale.setScalar(h); put(m, dx, dz, ry); };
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
  if (S.rough) { plant('Grass_Short', 0.22, -0.2, 1.3); plant('Tuft_A', 0.25, 1.0, 1.35); plant('Flowers', 0.28, 2.9, 1.2, 0.7); plant('Tuft_B', 0.22, -3.0, 1.2); }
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
    const cs = [];
    for (let i = 0; i < P.count; i += 3) {
      const yy = (P.getY(i) + P.getY(i + 1) + P.getY(i + 2)) / 3;
      const s = sstep(19.5, 21, yy + noise(P.getX(i) * 0.6, P.getZ(i) * 0.6) * 2.2);
      let base = col(S.peak);
      if (S.peakDark) base = col(S.peakDark).lerp(base, sstep(baseY, baseY + 6, yy));
      const c = base.lerp(col(S.snow), s).multiplyScalar(0.92 + rnd(i, k) * 0.12);
      for (let j = 0; j < 3; j++) cs.push(c.r, c.g, c.b);
    }
    g.setAttribute('color', new THREE.Float32BufferAttribute(cs, 3));
    g.computeVertexNormals();
    const m = shad(new THREE.Mesh(g, vmat()));
    m.userData.paint = 'rock';
    grp.add(m);
  }
  return grp;
}

/** 구름 (2판만): 둥근 덩어리를 뭉친 것. 툰 명암 + 보랏빛 그늘 */
function buildClouds() {
  const grp = new THREE.Group();
  if (!S.rough) return grp;
  const mat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 1 });
  const puff = (x, y, z, s, seed) => {
    const g = new THREE.Group();
    const n = 5 + Math.floor(rnd(seed, 1) * 4);
    for (let i = 0; i < n; i++) {
      const m = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 2), mat);
      const r = 0.6 + rnd(seed + i, 2) * 0.6;
      m.scale.set(r * 1.3, r * 0.8, r);
      m.position.set((i - n / 2) * 0.9 + (rnd(seed + i, 3) - 0.5) * 0.6, (rnd(seed + i, 4) - 0.3) * 0.5 + (1 - Math.abs(i - n / 2) / n) * 0.5, (rnd(seed + i, 5) - 0.5) * 0.8);
      g.add(m);
    }
    g.userData.spriteId = 8000 + seed;   // 구름 한 덩이는 한 물체 (안쪽에 선 없음)
    g.position.set(x, y, z); g.scale.setScalar(s);
    return g;
  };
  // 산허리를 감는 구름 + 하늘 멀리
  [[-8.5, 16.5, 2, 1.2], [7.5, 18.5, 1, 1.0], [-2, 14.6, 4.5, 0.9], [10.5, 14, -3, 1.1], [-12, 20, -6, 1.3],
   [-30, 26, -30, 2.4], [26, 29, -32, 2.0], [4, 33, -34, 1.6]].forEach(([x, y, z, s], i) => grp.add(puff(x, y, z, s, 100 + i * 10)));
  return grp;
}

/** 바다, 물거품, 물결, 발바닥 젤리 섬 세 개 */
function buildSea() {
  const grp = new THREE.Group();
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), new THREE.MeshStandardMaterial({ color: S.sea, roughness: 0.9 }));
  sea.rotation.x = -Math.PI / 2; sea.position.y = SEA_Y - 0.05; sea.receiveShadow = true; grp.add(sea);
  const ringAt = (rIn, rOut, y, color, seed) => {
    const g = new THREE.RingGeometry(rIn, rOut, 96, 1);
    const P = g.getAttribute('position');
    for (let i = 0; i < P.count; i++) { const a = Math.atan2(P.getY(i), P.getX(i)), r = Math.hypot(P.getX(i), P.getY(i)); const k = 1 + noise(Math.cos(a) * 3 + seed, Math.sin(a) * 3) * 0.05; P.setXY(i, Math.cos(a) * r * k, Math.sin(a) * r * k); }
    g.rotateX(-Math.PI / 2); g.translate(0, y, 0);
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color, roughness: 1 })); m.receiveShadow = true; return m;
  };
  grp.add(ringAt(R0 - 1, R0 + 3.2, SEA_Y - 0.03, S.shallow, 1));
  grp.add(ringAt(R0 - 1, R0 + 0.9, SEA_Y - 0.01, S.foam, 2));
  if (S.rough) {
    // 물결: 하얀 짧은 줄
    const A = { p: [], c: [] }, w = col('#cfe6fb');
    for (let i = 0; i < 160; i++) {
      const a = Math.PI / 2 + (rnd(i, 61) - 0.5) * 3.4, r = R0 + 4 + rnd(i, 62) * 26;
      const g = new THREE.BoxGeometry(0.5 + rnd(i, 63) * 0.9, 0.02, 0.09).toNonIndexed();
      g.rotateY(-a + Math.PI / 2 + (rnd(i, 64) - 0.5) * 0.3); g.translate(Math.cos(a) * r, SEA_Y, Math.sin(a) * r);
      A_push(A, g, w);
    }
    const waves = meshFrom(A, vmat()); waves.castShadow = false; grp.add(waves);
  }
  // 발바닥 젤리 섬: 육각 기둥 무리, 윗면 풀
  const pads = [[-5.2, R0 + 5.2, 1.9], [0, R0 + 6.2, 2.1], [5.2, R0 + 5.2, 1.9]];
  pads.forEach(([px, pz, pr], k) => {
    const A = newA();
    const dx = COL_R * Math.sqrt(3), dz = COL_R * 1.5;
    for (let row = -4; row <= 4; row++) for (let c = -4; c <= 4; c++) {
      const cx = px + c * dx + (row & 1 ? dx / 2 : 0), cz = pz + row * dz;
      const d = Math.hypot(cx - px, (cz - pz) * 1.15);
      if (d > pr) continue;
      const id = 7000 + k * 100 + row * 10 + c;
      hexPrism(A, cx, cz, COL_R, SEA_Y - 0.6, 0.75 - d * 0.12 + (rnd(id, 2) - 0.5) * 0.1, Math.PI / 6, pickC(S.basalt, id, 5), pickC(S.grass, id, 6),
        S.rough ? { drip: 0.1 + rnd(id, 9) * 0.15, dripC: col(S.drip), low: col(S.basaltLow) } : {});
    }
    const m = meshFrom(A, vmat()); m.userData.paint = 'rock'; grp.add(m);
    grp.add(ringAt(pr + 0.1, pr + 0.7, SEA_Y - 0.01, S.foam, 5 + k).translateX(px).translateZ(pz));
  });
  return grp;
}

/** 하늘: 1판 = 부드러운 그라디언트, 2판 = 띠 몇 개로 끊고 경계는 바둑판 디더 */
export function skyTexture(style) {
  const W = 640, H = 360;
  const cv = document.createElement('canvas');
  const g = cv.getContext('2d');
  if (style !== 'v2') {
    cv.width = 4; cv.height = 256;
    const gr = g.createLinearGradient(0, 0, 0, 256);
    gr.addColorStop(0, '#4f93dc'); gr.addColorStop(0.7, '#9ccbef'); gr.addColorStop(1, '#d9eefa');
    g.fillStyle = gr; g.fillRect(0, 0, 4, 256);
  } else {
    cv.width = W; cv.height = H;
    const bands = ['#3d7fd6', '#4b8fdf', '#5c9fe6', '#70b0ec', '#87c1f1', '#a2d2f5', '#bfe2f8'];
    const bh = H * 0.62 / bands.length;
    for (let i = 0; i < bands.length; i++) { g.fillStyle = bands[i]; g.fillRect(0, Math.round(i * bh), W, Math.ceil(bh) + 1); }
    g.fillStyle = bands[bands.length - 1]; g.fillRect(0, Math.round(bands.length * bh), W, H);
    // 띠 경계 네 줄을 바둑판으로 섞음
    for (let i = 1; i < bands.length; i++) {
      const y0 = Math.round(i * bh);
      for (let yy = y0 - 2; yy < y0 + 2; yy++) for (let x = 0; x < W; x++) if ((x + yy) % 2 === 0) { g.fillStyle = yy < y0 ? bands[i] : bands[i - 1]; g.fillRect(x, yy, 1, 1); }
    }
  }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace;
  t.magFilter = t.minFilter = THREE.NearestFilter;
  return t;
}

/** 시험용 길: 아래에서 위로 지그재그, 휴식 공간 하나 */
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
  for (const n of nodes) {
    let k = 0; while (k < TIERS - 1 && tierY(k + 1) <= n.y - 0.2) k++;
    n.tier = k;
    const R = tierR(k + 1, Math.PI / 2) + COL_R * 1.2;   // 단 앞면에서 떨어져 홀로 서게
    n.z = n.type === 'rest' ? 0 : Math.sqrt(Math.max(0, R * R - n.x * n.x));
    n.base = tierY(k) - 0.3;
  }
  return { nodes, rest };
}

/** 섬 한 판(v1 또는 v2)을 만들어 묶음으로 돌려줌 */
export function buildIsland(plants, style = 'v2') {
  S = STYLES[style];
  const grp = new THREE.Group();
  const { nodes, rest } = makePath();
  grp.add(buildSea());
  grp.add(buildTiers());
  grp.add(scatter(plants, rest));
  const shelf = buildRestShelf(rest);
  grp.add(shelf.mesh);
  grp.add(dressRest(shelf, rest, plants));
  const front = shelf.z + rest.d / 2;
  for (const n of nodes) {
    if (n.type === 'rest') { n.z = shelf.z + 0.6; continue; }
    if (n.tier + 1 === rest.tier && Math.abs(n.x - rest.x) < rest.w / 2 + 0.6) { n.z = front + COL_R * 0.95; n.base = tierY(Math.max(0, n.tier - 1)) - 0.3; }
    grp.add(buildStepColumn(n, plants));
  }
  grp.add(buildPeak());
  grp.add(buildClouds());
  return { group: grp, nodes, rest, shelf };
}
