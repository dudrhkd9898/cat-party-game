// 냥봉산 말판 암벽 (2026-12-02): tools/rocks/make_rocks.py 로 만든 바위로 산을 쌓는다.
// - 넓은 벽(BigWall)을 산 모양 안에 엇갈려 쌓아 절벽 면을 만들고, 가장자리에는 기둥·덩어리를 붙여 윤곽을 거칠게
// - 칸 돌 = 발판(Foothold) 모델. 윗면을 이끼로 덮고(가장자리는 들쭉날쭉 흘러내림) 풀포기·꽃(Quaternius, CC0)을 얹어
//   "밟을 수 있는 바위"를 표시한다 (분필 점 대신, 사용자 결정). 다른 바위는 이끼를 줄여 칸 돌과 구분
// - 높이에 따라: 아래는 이끼 조금 → 가운데 맨 바위 → 위는 눈 (바위 A + C 섞기)
import * as THREE from 'three';
import { loadGLB } from './load-glb.js';
import { noise } from './from-quilt/noise.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const sstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const rnd = (i, s = 1) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
const lin = (h) => new THREE.Color(h);   // 색 이름 → 계산용(선형) 색

const TINT = { low: [1.0, 1.0, 0.9], mid: [1.04, 1.0, 0.95], snow: [0.95, 0.98, 1.06] };   // 높이별 바위 색감 (아래 따뜻·푸릇, 위 푸르스름)
/** 바위 하나마다 재질을 복사해 밝기를 조금씩 다르게 (같은 모양이 반복돼도 덜 티 나게) */
function instMat(src, band, i, salt) {
  const m = src.material.clone();
  const k = 0.9 + rnd(i, salt) * 0.16, t = TINT[band];
  m.color.setRGB(k * t[0], k * t[1], k * t[2]);
  return m;
}
const MOSS = [lin('#4f7428'), lin('#6c8a34'), lin('#3f5f22')];
const SNOW = lin('#e9eef6');
export const WALL_SCALE = 0.42;        // 바위 모델(m) → 말판 크기 (칸 돌 너비 약 1)

/** 바위 묶음 불러오기: 종류별로 나눠 둠 */
export async function loadRockKit(url = window.ROCKS_URL || './rocks/rocks-100.glb', plantsUrl = window.PLANTS_URL || './board/plants.glb') {
  const [g, p] = await Promise.all([loadGLB(url), loadGLB(plantsUrl)]);
  const kit = { BigWall: [], Foothold: [], Pillar: [], Chunk: [], Rubble: [], plants: {} };
  g.scene.traverse((o) => {
    if (!o.isMesh) return;
    const k = o.name.split('_')[1];
    if (!kit[k]) return;
    o.geometry.computeBoundingBox();
    kit[k].push(o);
  });
  for (const k of Object.keys(kit)) if (Array.isArray(kit[k])) kit[k].sort((a, b) => a.name.localeCompare(b.name));
  p.scene.traverse((o) => { if (o.isMesh) { o.geometry.computeBoundingBox(); kit.plants[o.name] = o; } });
  return kit;
}

/** 색 바꾼 복사본: fn(색, 높이 비율 0~1, 위쪽 정도 -1~1, 점 위치) 로 점마다 색을 고침 */
function recolor(src, fn) {
  const geo = src.geometry.clone();
  if (!geo.getAttribute('normal')) geo.computeVertexNormals();
  const P = geo.getAttribute('position'), N = geo.getAttribute('normal'), C = geo.getAttribute('color');
  const bb = geo.boundingBox || (geo.computeBoundingBox(), geo.boundingBox);
  const h = bb.max.y - bb.min.y || 1;
  const col = new THREE.Color(), p = V(0, 0, 0);
  for (let i = 0; i < P.count; i++) {
    col.setRGB(C.getX(i), C.getY(i), C.getZ(i));
    p.set(P.getX(i), P.getY(i), P.getZ(i));
    fn(col, (p.y - bb.min.y) / h, N.getY(i), p);
    C.setXYZ(i, col.r, col.g, col.b);
  }
  C.needsUpdate = true;
  return geo;
}

/** 원래 칠한 이끼(초록 기운)를 회색 쪽으로 빼거나 눈으로 바꿈 */
function wallTint(band) {
  return (c, t, up, p) => {
    const green = Math.max(0, c.g - (c.r + c.b) / 2);           // 이끼 정도
    const lum = (c.r + c.g + c.b) / 3;
    const k = sstep(0.004, 0.03, green);
    if (band === 'snow') {
      const s = sstep(0.25, 0.65, up + noise(p.x * 1.3, p.z * 1.3 + p.y) * 0.25);
      c.lerp(new THREE.Color(lum, lum, lum * 1.04), k);
      c.lerp(SNOW, Math.max(s, k * 0.8));
    } else {
      // 아래는 이끼를 조금(절반), 가운데부터는 거의 없앰
      const keep = band === 'low' ? 0.45 : 0.12;
      c.lerp(new THREE.Color(lum * 1.02, lum, lum * 0.98), k * (1 - keep));
    }
  };
}

/** 칸 돌: 윗면 전체 이끼 + 가장자리는 들쭉날쭉 조금 흘러내림 */
function stoneMoss(seed) {
  return (c, t, up, p) => {
    const n = noise(p.x * 2.2 + seed, p.z * 2.2 - seed);
    const top = sstep(0.2, 0.55, up + n * 0.25);
    const droop = up > -0.35 && t > 0.82 - (n * 0.5 + 0.5) * 0.25 ? 0.85 : 0;   // 윗모서리 바로 밑으로 들쭉날쭉
    const k = Math.max(top, droop);
    if (k <= 0) return;
    const m = MOSS[(n > 0.25) ? 1 : (n < -0.3 ? 2 : 0)].clone();
    const lum = (c.r + c.g + c.b) / 3;
    m.multiplyScalar(0.8 + lum * 0.9);        // 원래 밝기(튀어나옴·틈)를 조금 살림
    c.lerp(m, k);
  };
}

/** 산 모양 절벽: 넓은 벽을 줄마다 엇갈려 쌓음 */
export function buildCliff(kit, top, halfWidth, WALL_Z) {
  const grp = new THREE.Group();
  const bands = {};
  const geoOf = (src, band) => {
    const key = src.name + band;
    if (!bands[key]) bands[key] = recolor(src, wallTint(band));
    return bands[key];
  };
  const bandAt = (y) => (y > top - 6.5 + rnd(Math.floor(y * 3), 5) * 2 ? 'snow' : y < 8 ? 'low' : 'mid');
  const walls = kit.BigWall;
  let id = 0, prevType = -1;
  for (let y0 = -3.2, row = 0; y0 < top + 1.5; row++) {
    const hw = halfWidth(y0 + 1.2, top) + 0.6;
    let x = -hw + (row % 2 ? 0.9 : 0) - rnd(row, 3) * 0.8;
    let rowH = 9;
    while (x < hw) {
      let ti = Math.floor(rnd(id, 11) * walls.length);
      if (ti === prevType) ti = (ti + 3) % walls.length;
      prevType = ti;
      const src = walls[ti], bb = src.geometry.boundingBox;
      const s = WALL_SCALE * (0.85 + rnd(id, 12) * 0.3);
      const w = (bb.max.x - bb.min.x) * s, h = (bb.max.y - bb.min.y) * s, d = (bb.max.z - bb.min.z) * s;
      const cx = x + w / 2;
      const band = bandAt(y0 + h * 0.8);
      const m = new THREE.Mesh(geoOf(src, band), instMat(src, band, id, 17));
      m.scale.setScalar(s);
      m.rotation.y = (rnd(id, 13) - 0.5) * 0.35;
      // 앞면이 절벽 앞면(WALL_Z) 근처에 오게, 줄마다 조금씩 앞뒤로
      m.position.set(cx - (bb.min.x + bb.max.x) / 2 * s, y0 - 0.25 - rnd(id, 14) * 0.3, WALL_Z - bb.max.z * s + (rnd(id, 15) - 0.6) * 0.3);
      m.castShadow = m.receiveShadow = true;
      m.userData.paint = 'rock';
      // 산 윤곽 밖으로 너무 나간 벽은 뺌 (가장자리는 아래 기둥·덩어리로 거칠게)
      if (Math.abs(cx) - w * 0.35 < halfWidth(y0 + h / 2, top) + 0.5) grp.add(m);
      rowH = Math.min(rowH, h);
      x += w * (0.78 + rnd(id, 16) * 0.12);
      id++;
    }
    y0 += rowH * 0.78;
  }
  // 산 가장자리: 기둥·덩어리를 비스듬히 붙여 윤곽을 거칠게
  const side = [...kit.Pillar, ...kit.Chunk];
  for (let y = -2.5, j = 0; y < top; j++) {
    for (const dir of [-1, 1]) {
      const src = side[Math.floor(rnd(j * 2 + (dir > 0), 21) * side.length)], bb = src.geometry.boundingBox;
      const s = WALL_SCALE * (0.8 + rnd(j, 22 + dir) * 0.4);
      const m = new THREE.Mesh(geoOf(src, bandAt(y)), instMat(src, bandAt(y), j * 2 + (dir > 0), 28));
      m.scale.setScalar(s);
      m.rotation.set(0, (rnd(j, 23 + dir) - 0.5) * 0.8, dir * (0.05 + rnd(j, 24) * 0.15));
      const hw = halfWidth(y + 0.8, top);
      m.position.set(dir * (hw + 0.1 + rnd(j, 25 + dir) * 0.5) - (bb.min.x + bb.max.x) / 2 * s, y - 0.2, WALL_Z - bb.max.z * s * 0.7 + rnd(j, 26) * 0.2);
      m.castShadow = m.receiveShadow = true; m.userData.paint = 'rock';
      grp.add(m);
    }
    y += 1.6 + rnd(j, 27) * 0.8;
  }
  return grp;
}

/** 칸 돌 하나: 발판 모델 + 윗면 이끼 + 가장자리에 풀포기·꽃 */
export function buildStepStone(kit, n, STONE_Z, WALL_Z) {
  const grp = new THREE.Group();
  const wide = n.type === 'rest' ? 1.7 : n.type === 'top' ? 2.6 : 0.98;
  const list = kit.Foothold;
  // 넓은 칸은 넓적한 발판, 보통 칸은 아무 발판
  const pool = n.type === 'rest' || n.type === 'top'
    ? list.filter((o) => { const b = o.geometry.boundingBox; return b.max.x - b.min.x > 2.3; })
    : list;
  const src = pool[Math.floor(rnd(n.id, 31) * pool.length)];
  const bb = src.geometry.boundingBox;
  const s = wide / (bb.max.x - bb.min.x);
  const depth = (STONE_Z + 0.45) - (WALL_Z - 0.15);            // 앞(고양이 앞)부터 절벽 속까지
  const sz = depth / (bb.max.z - bb.min.z);
  const geo = recolor(src, stoneMoss(n.id * 3.1));
  const m = new THREE.Mesh(geo, src.material);
  m.scale.set(s, Math.min(s, 0.62), sz);
  m.position.set(n.x - (bb.min.x + bb.max.x) / 2 * s, n.y - bb.max.y * Math.min(s, 0.62) + 0.02, STONE_Z + 0.45 - bb.max.z * sz);
  m.castShadow = m.receiveShadow = true;
  m.userData.paint = 'rock';
  grp.add(m);
  // 풀포기·꽃: 고양이가 서는 가운데를 피해 양 끝 뒤쪽에 한두 개
  const P = kit.plants, names = ['Tuft_A', 'Tuft_B', 'Grass_Short'];
  const cnt = n.type === 'rest' || n.type === 'top' ? 3 : 1 + (rnd(n.id, 33) > 0.55 ? 1 : 0);
  for (let i = 0; i < cnt; i++) {
    const nm = rnd(n.id + i, 34) < 0.15 ? 'Flowers' : names[Math.floor(rnd(n.id + i, 35) * names.length)];
    const pl = P[nm]; if (!pl) continue;
    const t = new THREE.Mesh(pl.geometry, pl.material);
    const hgt = nm === 'Flowers' ? 0.32 : 0.22 + rnd(n.id + i, 36) * 0.12;
    t.scale.setScalar(hgt);
    const sideX = (i % 2 ? 1 : -1) * (rnd(n.id, 37) > 0.5 ? 1 : -1);
    t.position.set(n.x + sideX * wide * (0.36 + rnd(n.id + i, 38) * 0.08), n.y + 0.0, STONE_Z - 0.25 - rnd(n.id + i, 39) * 0.25);
    t.rotation.y = rnd(n.id + i, 40) * Math.PI * 2;
    t.castShadow = true;
    grp.add(t);
  }
  return grp;
}
