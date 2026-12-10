// 냥봉섬 풀결: 풀 면 전체를 덮는 '세운 풀 그림' (2026-12-10 사용자: 풀은 세운 그림이어야 한다. beatender 와 같은 방식)
//   - 넓적한 풀 조각(12×6칸 그림)을 화면을 보게 세워 풀 면에 고르게 심는다(화면에서 본 간격이 고르게: 가로 0.25m, 세로 0.12m 칸마다 하나).
//   - 조각마다 제 뿌리 자리의 풀 바탕색 한 가지를 띤다(색은 island-look.js 의 turfMaterial 이 뿌리 자리에서 계산) → 색 구역의 경계가 풀 모양이 됨.
//   - 겹친 조각의 앞뒤 = 선 자리 그대로(카메라에 가까운 조각이 앞). 자리가 칸 안에서 무작위라 겹치는 모양도 제각각.
//     (억지로 앞뒤를 섞으려고 조각을 카메라 쪽으로 당겨 보았으나, 뒤에 선 풀이 고양이 몸을 가로질러 그려져서 뺌)
//   - 다른 색 풀 몇 가닥(듬성듬성): 조금 떨어진 자리의 색을 띰 → 이웃 구역 가까이에서만 다른 색으로 보임.
//   - 심을 자리(풀 면, 바위 테·이끼·모래·마른 땅 제외)는 화면의 표면 규칙 그대로: 지형을 위에서 내려다보고 찍은 지도를 읽어 옴.
import * as THREE from 'three';

/** 그림 여덟 가지(12×6칸씩, a = 칠하는 칸): 앞의 넷 = 넓적한 풀 조각(위는 풀잎 끝), 뒤의 넷 = 풀 몇 가닥. 그림을 바꾸려면 이 글자만 고치면 됨 */
const TURF = [
  ['........a...', '..a.....aa..', '.aaa..a.aaa.', 'aaaaaaaaaaaa', 'aaaaaaaaaaaa', '.aaaaaaaaaa.'],
  ['...a........', '...aa....a..', 'a.aaaa..aaa.', 'aaaaaaaaaaaa', 'aaaaaaaaaaaa', '.aaaaaaaaaa.'],
  ['............', '.a....aa....', 'aaa..aaaa.a.', 'aaaaaaaaaaaa', 'aaaaaaaaaaaa', '..aaaaaaaa..'],
  ['.........a..', '....a...aa..', '.a.aaa.aaaa.', 'aaaaaaaaaaaa', 'aaaaaaaaaaaa', '.aaaaaaaaaa.'],
  ['............', '.....a......', '...a.a.a....', '...a.aa.....', '....aaa.....', '.....a......'],
  ['............', '....a..a....', '....a.a.....', '.....aa.a...', '.....aaa....', '......a.....'],
  ['............', '............', '.....a.a....', '.....a.a....', '......a.....', '......a.....'],
  ['............', '...a........', '...a..a.....', '....a.a.a...', '....aaaa....', '.....aa.....'],
];
const PX = 1 / 29;                     // 그림 한 칸(m): 거리 10m 화면에서 그림 1칸 = 화면 1칸
const CELL = [0.25, 0.12];             // 풀 조각을 심는 칸(화면에서 본 가로·세로 m)
const STRAY = { cell: [0.3, 0.2], chance: 0.3, reach: 0.8, lift: 0.04 };   // 다른 색 풀 가닥: 심는 칸 · 칸마다 있을 확률 · 색을 따오는 거리(그 절반 ~ 전부, m) · 같은 자리의 풀 조각보다 앞에 오게 카메라 쪽으로 당기는 거리(m)

let texture = null;
function turfTexture() {
  if (texture) return texture;
  const d = new Uint8Array(96 * 6 * 4);
  TURF.forEach((rows, k) => rows.forEach((row, r) => [...row].forEach((ch, x) => { d.fill(255, ((5 - r) * 96 + k * 12 + x) * 4, ((5 - r) * 96 + k * 12 + x) * 4 + (ch === 'a' ? 4 : 3)); })));   // 아래 줄이 0번. 흰색, 칠하지 않는 칸만 투명
  texture = new THREE.DataTexture(d, 96, 6); texture.needsUpdate = true;
  return texture;
}
/** 칸마다 정해진 무작위 값 0~1 (같은 칸·같은 번호면 늘 같은 값) */
function rnd(i, j, s) {
  let h = Math.imul(i, 0x8da6b343) ^ Math.imul(j, 0xd8163841) ^ Math.imul(s, 0xcb1ab31f);
  h ^= h >>> 15; h = Math.imul(h, 0x2c1b3c6d); h ^= h >>> 12; h = Math.imul(h, 0x297a2d39); h ^= h >>> 15;
  return (h >>> 0) / 4294967296;
}
/** 풀을 심을 자리 지도: 지형을 위에서 내려다보고 찍음(island-look 의 표면 규칙 그대로). 돌려주는 함수 (x, y, z) → 그 자리가 풀 면인지 */
function grassMask(renderer, look, group) {
  const box = new THREE.Box3().setFromObject(group), U = look.uniforms;
  const sx = box.max.x - box.min.x, sz = box.max.z - box.min.z, pxm = Math.min(25, 2048 / Math.max(sx, sz));
  const w = Math.ceil(sx * pxm), h = Math.ceil(sz * pxm);
  const cam = new THREE.OrthographicCamera(box.min.x, box.max.x, -box.min.z, -box.max.z, 0.1, box.max.y - box.min.y + 20);
  cam.position.set(0, box.max.y + 10, 0); cam.up.set(0, 0, -1); cam.lookAt(0, 0, 0); cam.updateMatrixWorld();
  const rt = new THREE.WebGLRenderTarget(w, h), buf = new Uint8Array(w * h * 4);
  const keep = [U.uIslDebug.value, U.uIslGrassOn.value, renderer.getRenderTarget()];
  U.uIslDebug.value = 4; U.uIslGrassOn.value = 1;
  renderer.setRenderTarget(rt); renderer.clear(); renderer.render(group, cam);
  renderer.readRenderTargetPixels(rt, 0, 0, w, h, buf);
  renderer.setRenderTarget(keep[2]); U.uIslDebug.value = keep[0]; U.uIslGrassOn.value = keep[1]; rt.dispose();
  return (x, y, z) => {
    const px = Math.floor((x - box.min.x) / sx * w), py = Math.floor((box.max.z - z) / sz * h);
    if (px < 0 || py < 0 || px >= w || py >= h) return false;
    const k = (py * w + px) * 4;
    return buf[k] > 127 && Math.abs((buf[k + 1] / 255 - 0.25) * 16 - y) < 0.3;      // 같은 자리 위쪽의 다른 면(지붕처럼 덮인 곳)은 빼고
  };
}

/**
 * 풀결 만들기. group = 지금 보이는 지형(바위 면 + 땅 면), ground = 그 가운데 땅 면, dir = 카메라가 보는 방향.
 * 돌려주는 것 = 풀 조각을 모두 합친 물체 하나(풀 면이 없으면 null). 지형·바위 테가 바뀌면 다시 불러야 함.
 * shortcut: 카메라 방향이 고정이라고 보고 조각을 그 방향에 맞춰 세워 둠. 카메라를 돌리게 되면 조각이 화면을 따라 돌게 바꿀 것
 */
export function buildTurf(renderer, look, group, ground, dir) {
  const isGrass = grassMask(renderer, look, group);
  const right = new THREE.Vector3().crossVectors(dir, new THREE.Vector3(0, 1, 0)).normalize(), up = new THREE.Vector3().crossVectors(right, dir);
  const geo = ground.geometry, pos = geo.attributes.position, dat = geo.attributes.aIslData, idx = geo.index;
  const A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(), P = new THREE.Vector3();
  const W = 12 * PX, H = 6 * PX / up.y;                    // 세운 그림이 화면에서 12×6칸으로 보이게(비스듬히 내려다보므로 키를 그만큼 늘림)
  const vp = [], vn = [], vu = [], vt = [], vf = [], vi = [];
  ground.updateMatrixWorld();
  for (let t = 0, n = idx ? idx.count : pos.count; t < n; t += 3) {
    const ia = idx ? idx.getX(t) : t, ib = idx ? idx.getX(t + 1) : t + 1, ic = idx ? idx.getX(t + 2) : t + 2;
    A.fromBufferAttribute(pos, ia).applyMatrix4(ground.matrixWorld); B.fromBufferAttribute(pos, ib).applyMatrix4(ground.matrixWorld); C.fromBufferAttribute(pos, ic).applyMatrix4(ground.matrixWorld);
    // 화면에서 본 좌표(오른쪽, 위쪽)로 삼각형을 옮겨, 그 안에 들어오는 칸마다 풀 하나
    const ax = A.dot(right), ay = A.dot(up), bx = B.dot(right), by = B.dot(up), cx = C.dot(right), cy = C.dot(up);
    const den = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy);
    if (Math.abs(den) < 1e-9) continue;
    for (const stray of [false, true]) {
      const cs = stray ? STRAY.cell : CELL, seed = stray ? 83 : 71;
      for (let j = Math.floor(Math.min(ay, by, cy) / cs[1]), j1 = Math.floor(Math.max(ay, by, cy) / cs[1]); j <= j1; j++) {
        for (let i = Math.floor(Math.min(ax, bx, cx) / cs[0]), i1 = Math.floor(Math.max(ax, bx, cx) / cs[0]); i <= i1; i++) {
          if (stray && rnd(i, j, seed + 3) >= STRAY.chance) continue;
          const qx = (i + rnd(i, j, seed)) * cs[0], qy = (j + rnd(i, j, seed + 1)) * cs[1];
          const w0 = ((by - cy) * (qx - cx) + (cx - bx) * (qy - cy)) / den, w1 = ((cy - ay) * (qx - cx) + (ax - cx) * (qy - cy)) / den, w2 = 1 - w0 - w1;
          if (w0 < 0 || w1 < 0 || w2 < 0) continue;
          P.set(0, 0, 0).addScaledVector(A, w0).addScaledVector(B, w1).addScaledVector(C, w2);
          if (!isGrass(P.x, P.y, P.z)) continue;
          // 색을 따올 자리(Blender 좌표: x 오른쪽, y 안쪽, z 위)와 민물까지 거리. 다른 색 풀 가닥은 조금 떨어진 자리의 색
          const a = rnd(i, j, seed + 4) * Math.PI * 2, r = stray ? STRAY.reach * (0.5 + 0.5 * rnd(i, j, seed + 5)) : 0;
          const tint = [P.x + r * Math.cos(a), -P.z + r * Math.sin(a), P.y, dat.getX(ia) * w0 + dat.getX(ib) * w1 + dat.getX(ic) * w2], fy = P.y, fz = P.z;
          if (stray) P.addScaledVector(dir, -STRAY.lift);
          const k = (stray ? 4 : 0) + Math.floor(rnd(i, j, seed + 6) * 4), flip = rnd(i, j, seed + 7) < 0.5, b = vp.length / 3;
          const u0 = (k + (flip ? 1 : 0)) / 8, u1 = (k + (flip ? 0 : 1)) / 8, y0 = P.y - 0.01;
          vp.push(P.x - W / 2, y0, P.z, P.x + W / 2, y0, P.z, P.x + W / 2, y0 + H, P.z, P.x - W / 2, y0 + H, P.z);
          vu.push(u0, 0, u1, 0, u1, 1, u0, 1);
          for (let v = 0; v < 4; v++) { vn.push(0, 1, 0); vt.push(...tint); vf.push(fy, fz); }
          vi.push(b, b + 1, b + 2, b, b + 2, b + 3);
        }
      }
    }
  }
  if (!vi.length) return null;
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(vp, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(vn, 3));      // 빛 계산은 땅처럼(위를 보는 면)
  g.setAttribute('uv', new THREE.Float32BufferAttribute(vu, 2));
  g.setAttribute('aTurf', new THREE.Float32BufferAttribute(vt, 4));
  g.setAttribute('aTurfFoot', new THREE.Float32BufferAttribute(vf, 2));      // 조각이 선 자리의 땅(높이, 앞뒤): 그림자를 그 자리에서 받음
  g.setIndex(vi);
  const tex = turfTexture(), m = new THREE.Mesh(g, look.turfMaterial(tex));
  m.name = 'Turf'; m.receiveShadow = true;
  m.userData.cutMap = tex;             // 선 긋는 단계에서도 투명한 곳은 없는 것으로(sprite-look.js)
  m.userData.noLine = true;
  m.userData.count = vi.length / 6;
  return m;
}
