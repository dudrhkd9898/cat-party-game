// 냥봉산 말판 (2026-12-02): 산 모양 절벽에 튀어나온 돌 = 칸
// - 아래는 이끼 낀 화강암 → 가운데 회색 화강암 → 위는 밝은 바위 → 꼭대기 근처는 눈 (바위 A + C 섞기)
// - 칸(돌) 사이 높이 차이 = 체력 소모(1~3). 휴식 바위(넓은 바위 턱)는 8칸마다. 갈림길은 두 갈래가 다시 만남
// - 안개: 칸마다 구름 뭉치가 덮고 있다가 걷힌다. 길은 암벽 등반가처럼 분필 점으로 표시
import * as THREE from 'three';
import { noise } from './from-quilt/noise.js';
import { loadRockKit, buildCliff, buildStepStone } from './board-cliff.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const C = (h) => new THREE.Color(h);
const sstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const fbm = (x, y) => noise(x, y) * 0.6 + noise(x * 2.1 + 7, y * 2.1 + 3) * 0.28 + noise(x * 4.3 + 1, y * 4.3 + 9) * 0.12;
export const rnd = (i, s = 1) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };

export const WALL_Z = -0.75;      // 절벽 앞면
export const STONE_Z = 0.0;       // 고양이가 서는 깊이(돌 위 가운데)
const DY = [0.75, 1.05, 1.4];      // 칸 높이 차 → 체력 1, 2, 3

/** 높이 y에서 산의 반폭 */
export function halfWidth(y, top) {
  const k = Math.min(1, Math.max(0, (y + 1.5) / (top + 2.5)));
  return (17 * (1 - k) ** 1.35 + 1.8) + fbm(y * 0.15, 3.3) * 1.4;
}

/** 칸 비용: 두 돌의 높이 차로 */
export const costOf = (a, b) => { const d = b.y - a.y; return d < 0.9 ? 1 : d < 1.25 ? 2 : 3; };

/** 말판 만들기 (매번 같은 모양: 시드 고정. 게임에선 판마다 바꿈) */
export function makeBoard(seed = 3) {
  const nodes = [];
  const add = (x, y, type = 'step') => { nodes.push({ id: nodes.length, x, y, type, next: [], prev: [] }); return nodes.length - 1; };
  const link = (a, b) => { nodes[a].next.push(b); nodes[b].prev.push(a); };
  let cur = add(0, 0, 'rest');
  let x = 0, y = 0, side = 1, i = 1, k = 0;
  const TOP = 30;
  while (y < TOP) {
    k++;
    if (i === 10 || i === 23) {
      // 갈림길: 왼쪽 갈래, 오른쪽 갈래 3칸씩 → 다시 만남
      const fork = cur; nodes[fork].fork = true;
      const ends = [];
      for (const dir of [-1, 1]) {
        let bx = nodes[fork].x, by = nodes[fork].y, prev = fork;
        for (let j = 0; j < 3; j++) {
          const c = Math.floor(rnd(k * 7 + j + (dir > 0 ? 50 : 0), seed) * 3);
          bx += dir * (0.95 + rnd(j, k + seed) * 0.35) * (j === 0 ? 1.1 : 0.55);
          by += DY[c];
          const n = add(bx, by, j === 1 && dir > 0 ? 'box' : j === 1 ? 'crown' : 'step');
          link(prev, n); prev = n;
        }
        ends.push(prev);
      }
      y = Math.max(nodes[ends[0]].y, nodes[ends[1]].y) + DY[1];
      x = nodes[fork].x;
      const m = add(x, y);
      for (const e of ends) link(e, m);
      cur = m; i += 4;
      continue;
    }
    const c = Math.floor(rnd(k, seed) * 3);
    y += DY[c];
    if (rnd(k, seed + 1) < 0.78) side = -side;
    const hw = halfWidth(y, TOP) * 0.55;
    x = Math.max(-hw, Math.min(hw, x + side * (0.85 + rnd(k, seed + 2) * 0.45)));
    const r = rnd(k, seed + 3);
    const type = i % 8 === 0 ? 'rest' : r < 0.1 ? 'box' : r < 0.17 ? 'crown' : 'step';
    const n = add(x, y, type);
    link(cur, n); cur = n; i++;
  }
  const top = add(0, y + 1.3, 'top');
  link(cur, top);
  for (const n of nodes) n.index = n.id;
  return { nodes, top: nodes[top].y };
}

const rockMat = () => new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 1, metalness: 0 });

/** 높이에 따른 바위 색 (A 아래 + C 위) */
const BANDS = [[-2, '#59654f'], [4, '#6f776c'], [9, '#858781'], [17, '#9b9c97'], [23, '#a9b2c2'], [28, '#c3cddb']];
function bandColor(y, out) {
  for (let i = BANDS.length - 1; i >= 0; i--) {
    if (y >= BANDS[i][0]) {
      const n = BANDS[i + 1];
      out.set(BANDS[i][1]);
      if (n) out.lerp(C(n[1]), sstep(BANDS[i][0], n[0], y));
      return out;
    }
  }
  return out.set(BANDS[0][1]);
}
/** 위를 보는 면에 덮이는 것: 아래는 이끼, 위는 눈 */
function topCover(y) {
  const snow = sstep(19, 24, y);
  return C(y < 10 ? '#6f9a4a' : '#8fb05a').lerp(C('#f3f6fa'), snow);
}
const CRACK = '#3f4247';

function facetColor(geo, colorOf) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  g.computeVertexNormals();
  const P = g.getAttribute('position'), cols = new Float32Array(P.count * 3);
  const a = V(0, 0, 0), b = V(0, 0, 0), c = V(0, 0, 0), n = V(0, 0, 0), ctr = V(0, 0, 0), col = new THREE.Color();
  for (let i = 0; i < P.count; i += 3) {
    a.fromBufferAttribute(P, i); b.fromBufferAttribute(P, i + 1); c.fromBufferAttribute(P, i + 2);
    n.subVectors(c, b).cross(a.clone().sub(b)).normalize();
    ctr.copy(a).add(b).add(c).multiplyScalar(1 / 3);
    colorOf(ctr, n, col, i / 3);
    for (let k = 0; k < 3; k++) { cols[(i + k) * 3] = col.r; cols[(i + k) * 3 + 1] = col.g; cols[(i + k) * 3 + 2] = col.b; }
  }
  g.setAttribute('color', new THREE.BufferAttribute(cols, 3));
  return g;
}

/** 산 모양 절벽: 바위 덩어리를 산 실루엣 안에만 쌓는다 */
function buildMountain(top) {
  const grp = new THREE.Group();
  // 뒤판(틈 색): 산 모양
  const sh = new THREE.Shape();
  sh.moveTo(-16, -3);
  for (let y = -3; y <= top + 2.4; y += 0.5) sh.lineTo(-halfWidth(y, top) - 0.2, y);
  for (let y = top + 2.4; y >= -3; y -= 0.5) sh.lineTo(halfWidth(y, top) + 0.2, y);
  const back = new THREE.Mesh(new THREE.ShapeGeometry(sh), new THREE.MeshStandardMaterial({ color: CRACK, roughness: 1 }));
  back.position.z = WALL_Z - 0.45;
  grp.add(back);
  const mat = rockMat();
  let id = 0;
  for (let y0 = -3; y0 < top + 2.2;) {
    const rowH = 0.6 + rnd(id, 41) * 0.35;
    const hw = halfWidth(y0 + rowH / 2, top);
    let x = -hw - 0.3 + rnd(id, 2) * 0.5;
    while (x < hw) {
      const w = Math.min(0.8 + rnd(id, 5) * 1.3, hw + 0.2 - x);
      if (w < 0.35) break;
      const h = rowH * (0.85 + rnd(id, 6) * 0.35);
      const geo = new THREE.BoxGeometry(w, h, 0.7, 3, 2, 2);
      const P = geo.getAttribute('position');
      for (let i = 0; i < P.count; i++) {
        let px = P.getX(i), py = P.getY(i), pz = P.getZ(i);
        const ex = Math.abs(px) / (w / 2), ey = Math.abs(py) / (h / 2);
        pz -= Math.max(0, ex + ey - 1.3) * 0.35;
        if (pz > 0) pz += fbm((px + x) * 1.2, (py + y0) * 1.2 + id) * 0.18 + (py / h) * (rnd(id, 12) - 0.5) * 0.3;
        P.setXYZ(i, px * 0.97 + noise(py * 3 + id, pz * 3) * 0.03, py * 0.94, pz);
      }
      const wy0 = y0 + h / 2;
      const g = facetColor(geo, (ctr, n, col, f) => {
        const wy = ctr.y + wy0;
        bandColor(wy, col);
        col.multiplyScalar(0.86 + 0.2 * rnd(id, 9));
        const up = sstep(0.45, 0.8, n.y);
        col.lerp(topCover(wy), up * (wy < 16 ? 0.75 : 0.35 + 0.6 * sstep(19, 24, wy)));
        if (n.y < -0.4) col.lerp(C(CRACK), 0.4);
        col.multiplyScalar(0.95 + 0.08 * rnd(f, id));
      });
      const m = new THREE.Mesh(g, mat);
      m.position.set(x + w / 2, wy0 + (rnd(id, 13) - 0.5) * 0.12, WALL_Z - 0.35 + (rnd(id, 7) - 0.5) * 0.25);
      m.rotation.set((rnd(id, 14) - 0.5) * 0.25, (rnd(id, 15) - 0.5) * 0.2, (rnd(id, 16) - 0.5) * 0.2);
      m.receiveShadow = true;
      grp.add(m);
      x += w - 0.06; id++;
    }
    y0 += rowH;
  }
  return grp;
}

/** 칸 돌: 절벽에서 튀어나온 돌. 윗면은 평평(디딜 곳), 아래는 뾰족하게 좁아짐 */
export function buildStone(n) {
  const wide = n.type === 'rest' ? 1.7 : n.type === 'top' ? 2.6 : 0.95;
  const h = n.type === 'rest' || n.type === 'top' ? 0.55 : 0.42;
  const d = 1.25;
  const geo = new THREE.BoxGeometry(wide, h, d, 4, 3, 3);
  const P = geo.getAttribute('position');
  const s = n.id * 1.7 + 3;
  for (let i = 0; i < P.count; i++) {
    let x = P.getX(i), y = P.getY(i), z = P.getZ(i);
    const t = (y + h / 2) / h;
    const topFace = y > h / 2 - 1e-4;
    const k = 0.45 + 0.55 * t;                        // 아래로 갈수록 뾰족
    x *= k; z = z * (0.6 + 0.4 * t) - (1 - t) * 0.2;
    if (!topFace) { x += noise(y * 4 + s, z * 4) * 0.06; z += noise(x * 4, y * 4 + s) * 0.06; y -= (1 - t) * 0.12 * (0.5 + rnd(i, s)); }
    else y += noise(x * 3 + s, z * 3) * 0.01;
    P.setXYZ(i, x, y, z);
  }
  const g = facetColor(geo, (ctr, nn, col, f) => {
    bandColor(n.y + ctr.y, col);
    col.multiplyScalar(1.05);
    if (nn.y > 0.7) col.copy(topCover(n.y)).multiplyScalar(0.92 + 0.12 * rnd(f, s));
    else if (nn.y > 0.25) col.lerp(topCover(n.y), 0.45);
    if (nn.y < -0.3) col.lerp(C(CRACK), 0.5);
    col.multiplyScalar(0.94 + 0.1 * rnd(f, s + 5));
  });
  const m = new THREE.Mesh(g, rockMat());
  m.castShadow = m.receiveShadow = true;
  m.position.set(n.x, n.y - h / 2, STONE_Z - 0.2);
  return m;
}

/** 칸 위 표시: 상자(골판지), 왕관 조각, 꼭대기 해 */
function buildMarks(nodes) {
  const grp = new THREE.Group();
  const flat = (c) => new THREE.MeshStandardMaterial({ color: c, flatShading: true, roughness: 0.9 });
  for (const n of nodes) {
    if (n.type === 'box') {
      const b = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.2, 0.22), flat('#c79a5b'));
      b.position.set(n.x + 0.28, n.y + 0.1, STONE_Z - 0.32); b.rotation.y = 0.4; b.castShadow = true; grp.add(b);
      const tape = new THREE.Mesh(new THREE.BoxGeometry(0.27, 0.035, 0.225), flat('#e8d7a8'));
      tape.position.copy(b.position).add(V(0, 0.07, 0)); tape.rotation.y = 0.4; grp.add(tape);
    }
    if (n.type === 'crown') {
      const cr = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.09, 0.09, 5, 1, true), flat('#f2c230'));
      cr.material.side = THREE.DoubleSide;
      cr.position.set(n.x + 0.3, n.y + 0.06, STONE_Z - 0.3); grp.add(cr);
      cr.userData.spin = true;
    }
  }
  return grp;
}

/** 길 표시: 이어진 두 칸 사이에 분필 점 */
function chalkDots(nodes) {
  const grp = new THREE.Group();
  const mat = new THREE.MeshBasicMaterial({ color: '#f4f1e8' });
  const geo = new THREE.SphereGeometry(0.035, 6, 4);
  for (const a of nodes) for (const bi of a.next) {
    const b = nodes[bi];
    const A = V(a.x, a.y + 0.1, WALL_Z + 0.06), B = V(b.x, b.y - 0.25, WALL_Z + 0.06);
    const n = Math.max(2, Math.round(A.distanceTo(B) / 0.22));
    const dots = [];
    for (let i = 1; i < n; i++) {
      const p = A.clone().lerp(B, i / n);
      const m = new THREE.Mesh(geo, mat); m.position.copy(p); grp.add(m); dots.push(m);
    }
    a.dotsTo = a.dotsTo || {}; a.dotsTo[bi] = dots;
  }
  return grp;
}

/** 안개: 칸마다 구름 뭉치. reveal(id, k) 로 0(덮임)~1(걷힘) */
function buildFog(nodes, top) {
  const grp = new THREE.Group();
  const mats = [new THREE.MeshStandardMaterial({ color: '#f2f3f6', flatShading: true, roughness: 1 }), new THREE.MeshStandardMaterial({ color: '#dfe3ea', flatShading: true, roughness: 1 })];
  const geo = new THREE.IcosahedronGeometry(1, 1);
  const puffs = [];
  for (const n of nodes) {
    n.fog = [];
    const cnt = n.type === 'rest' ? 7 : 5;
    for (let i = 0; i < cnt; i++) {
      const m = new THREE.Mesh(geo, mats[i % 2]);
      const r = 0.24 + rnd(i, n.id + 7) * 0.2;
      m.userData.base = V(n.x + (rnd(i, n.id) - 0.5) * (n.type === 'rest' ? 1.8 : 1.1), n.y + 0.15 + (rnd(i, n.id + 3) - 0.3) * 0.6, 0.35 + rnd(i, n.id + 5) * 0.4);
      m.userData.r = r; m.userData.dir = rnd(i, n.id + 9) > 0.5 ? 1 : -1;
      m.scale.set(r * 1.7, r * 0.75, r);
      m.position.copy(m.userData.base);
      grp.add(m); n.fog.push(m); puffs.push(m);
    }
  }
  // 산 위쪽 하늘을 덮는 큰 안개 띠 (말판 칸이 없는 곳까지)
  const band = [];
  for (let i = 0; i < 160; i++) {
    const y = 5 + rnd(i, 77) * (top + 1), hw = halfWidth(y, top) + 4 + rnd(i, 81) * 6;
    const m = new THREE.Mesh(geo, mats[i % 2]);
    const r = 0.7 + rnd(i, 78) * 0.9;
    m.userData.base = V((rnd(i, 79) - 0.5) * 2 * hw, y, -0.2 + rnd(i, 80) * 0.8);
    m.userData.r = r; m.userData.y = y;
    m.scale.set(r * 2.6, r * 0.55, r); m.position.copy(m.userData.base);
    grp.add(m); band.push(m);
  }
  function setReveal(n, k) {
    for (const m of n.fog) {
      const r = m.userData.r * (1 - k);
      m.visible = r > 0.02;
      m.scale.set(r * 1.7, r * 0.75, r);
      m.position.copy(m.userData.base).add(V(m.userData.dir * k * 0.6, k * 0.4, 0));
    }
  }
  /** 큰 안개 띠는 가장 높이 걷힌 칸 위로만 */
  function setFrontier(y) {
    for (const m of band) { const k = sstep(y + 1.0, y + 3.0, m.userData.y); m.visible = k > 0.05; const r = m.userData.r * k; m.scale.set(r * 2.6, r * 0.55, r); }
  }
  return { grp, setReveal, setFrontier };
}

/** 하늘, 먼 산, 해 */
function buildSky(scene, top) {
  const cv = document.createElement('canvas'); cv.width = 4; cv.height = 256;
  const g = cv.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 256);
  gr.addColorStop(0, '#6aa6df'); gr.addColorStop(0.6, '#a9d0ef'); gr.addColorStop(1, '#f2ead2');
  g.fillStyle = gr; g.fillRect(0, 0, 4, 256);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace;
  scene.background = t;
  const grp = new THREE.Group();
  ['#9fb4cf', '#bccbdc'].forEach((h, k) => {
    const sh = new THREE.Shape();
    sh.moveTo(-60, -10);
    for (let i = 0; i <= 60; i++) { const x = -60 + i * 2; sh.lineTo(x, top * (0.38 - k * 0.1) + fbm(x * 0.06 + k * 9, 1.3) * 5 + Math.abs(noise(x * 0.2, k)) * 1.5); }
    sh.lineTo(60, -10);
    const m = new THREE.Mesh(new THREE.ShapeGeometry(sh), new THREE.MeshBasicMaterial({ color: h }));
    m.position.z = -8 - (1 - k) * 4; grp.add(m);
  });
  const sun = new THREE.Mesh(new THREE.CircleGeometry(1.6, 20), new THREE.MeshBasicMaterial({ color: '#ffe08a' }));
  sun.position.set(6.5, top + 3.5, -14); grp.add(sun);
  return grp;
}

/** 산 뒤판(틈 색): 바위 사이로 보이는 어두운 바탕 */
function buildBack(top) {
  const sh = new THREE.Shape();
  sh.moveTo(-16, -3);
  for (let y = -3; y <= top + 2.4; y += 0.5) sh.lineTo(-halfWidth(y, top) - 0.2, y);
  for (let y = top + 2.4; y >= -3; y -= 0.5) sh.lineTo(halfWidth(y, top) + 0.2, y);
  const back = new THREE.Mesh(new THREE.ShapeGeometry(sh), new THREE.MeshStandardMaterial({ color: CRACK, roughness: 1 }));
  back.position.z = WALL_Z - 1.6;
  return back;
}

/** 말판 세계. 기본: 만든 바위(rocks-100.glb)로 쌓은 암벽 + 이끼 덮인 칸 돌 (2026-12-02).
 *  ?cliff=old 이면 예전 상자 바위 + 분필 점 */
export async function buildBoardWorld(scene, board) {
  const { nodes, top } = board;
  scene.add(buildSky(scene, top));
  const old = new URLSearchParams(location.search).get('cliff') === 'old';
  if (old) {
    scene.add(buildMountain(top));
    for (const n of nodes) { n.mesh = buildStone(n); scene.add(n.mesh); }
    scene.add(chalkDots(nodes));
  } else {
    const kit = await loadRockKit();
    scene.add(buildBack(top));
    scene.add(buildCliff(kit, top, halfWidth, WALL_Z));
    for (const n of nodes) { n.mesh = buildStepStone(kit, n, STONE_Z, WALL_Z); scene.add(n.mesh); }
  }
  scene.add(buildMarks(nodes));
  const fog = buildFog(nodes, top);
  scene.add(fog.grp);
  return { fog };
}
