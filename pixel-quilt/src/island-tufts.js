// 냥봉섬 · 매끈한 방식의 풀 (2026-12-12 비교용: 픽셀 방식과 나란히 보려고 만든 것)
//   그림 대신 3D 풀포기: 통통한 풀잎 몇 장(세모 기둥이 끝으로 갈수록 가늘어지며 바깥으로 휨)을 한 포기로 묶어 풀 면에 흩어 심는다.
//   - 색 = 뿌리 자리의 풀 바탕색(island-look.js 의 tuftMaterial), 밑동은 조금 어둡게·끝은 밝게 → 땅의 색 구역과 저절로 어울림
//   - 빛은 땅처럼 받음(모든 면이 위를 본다고 침) → 잎마다 번쩍이지 않고 풀밭 전체가 한 덩어리로 밝아지고 어두워짐. 그림자도 뿌리 자리에서 받음
//   - 심는 자리 = 픽셀 방식과 같은 지도(island-turf.js 의 grassMask: 풀 면, 구역 번호). 짙은 초록 구역일수록 촘촘히
import * as THREE from 'three';

/** 구역마다 1㎡에 몇 포기(0 = 밝은 올리브 · 1 = 초록 · 2 = 짙은 초록 · 3 = 바위 위 이끼) · 큰 포기가 섞이는 비율 */
export const TUFT = { per: [8, 16, 28, 28], big: 0.08, blades: [4, 6], h: [0.06, 0.10], hBig: [0.14, 0.19], w: 0.02, lean: [0.2, 0.5] };

function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

/** 삼각형마다 제 자리로 난수의 씨앗을 정한다: 메시 안에서 면이 놓인 순서와 상관없이, 같은 자리의 같은 삼각형에는 늘 같은 풀포기가 난다
 *  (지형을 다시 내보내면 면의 순서가 달라지는데, 그때 손대지 않은 곳의 풀까지 자리를 옮기지 않게. 2026-12-12) */
function triSeed(a, b, c, seed) {
  const q = (v) => Math.round(v * 1000);
  return (Math.imul(q(a.x + b.x + c.x), 73856093) ^ Math.imul(q(a.y + b.y + c.y), 19349663) ^ Math.imul(q(a.z + b.z + c.z), 83492791) ^ Math.imul(seed, 2654435761)) >>> 0;
}

/** isGrass = grassMask 가 준 함수, ground = 땅 면 메시. 돌려주는 것 = 풀포기를 모두 합친 물체 하나(풀 면이 없으면 null) */
export function buildTufts(look, isGrass, ground, opt = {}) {
  const T = { ...TUFT, ...opt }, seed = opt.seed || 7, dmax = Math.max(...T.per);
  const geo = ground.geometry, pos = geo.attributes.position, dat = geo.attributes.aIslData;
  const V = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()], P = new THREE.Vector3(), E1 = new THREE.Vector3(), E2 = new THREE.Vector3();
  const vp = [], vn = [], vu = [], vt = [], vi = [], ord = [0, 1, 2];
  let count = 0;
  ground.updateMatrixWorld();
  for (let t = 0; t < pos.count; t += 3) {
    for (let c = 0; c < 3; c++) V[c].fromBufferAttribute(pos, t + c).applyMatrix4(ground.matrixWorld);
    ord.sort((i, j) => V[i].x - V[j].x || V[i].z - V[j].z || V[i].y - V[j].y);      // 세 점을 늘 같은 차례로(면 안에서 점이 적힌 차례와 상관없게)
    const A = V[ord[0]], B = V[ord[1]], C = V[ord[2]], tA = t + ord[0], tB = t + ord[1], tC = t + ord[2], R = rng(triSeed(A, B, C, seed));
    const area = E1.subVectors(B, A).cross(E2.subVectors(C, A)).length() / 2;
    for (let n = Math.floor(area * dmax + R()); n > 0; n--) {
      let u = R(), v = R(); if (u + v > 1) { u = 1 - u; v = 1 - v; }
      const w = 1 - u - v, pickD = R(), yaw = R() * Math.PI * 2, bigR = R(), nR = R(), hR = R();
      P.set(0, 0, 0).addScaledVector(A, w).addScaledVector(B, u).addScaledVector(C, v);
      const spot = isGrass(P.x, P.y, P.z);
      if (!spot) continue;
      const zone = Math.max(0, isGrass.zone(P.x, P.y, P.z));
      if (pickD >= T.per[zone] / dmax) continue;
      const fresh = dat.getX(tA) * w + dat.getX(tB) * u + dat.getX(tC) * v;
      const tint = [P.x, -P.z, P.y, fresh + (spot === 2 ? 2 : 0)];      // 색을 따올 자리(Blender 좌표)와 민물까지 거리. 이끼 자리는 2 를 더해 알림(픽셀 방식의 풀결과 같은 약속)
      const big = bigR < T.big, hr = big ? T.hBig : T.h, H = hr[0] + (hr[1] - hr[0]) * hR, nb = T.blades[0] + Math.floor(nR * (T.blades[1] - T.blades[0] + 1)), wd = T.w * (big ? 1.5 : 1);
      for (let b = 0; b < nb; b++) {
        const a = yaw + (b / nb) * Math.PI * 2 + (R() - 0.5) * 0.7, h = H * (0.7 + 0.5 * R()), lean = h * (T.lean[0] + (T.lean[1] - T.lean[0]) * R()), off = wd * 1.2;
        const dx = Math.cos(a), dz = Math.sin(a), base = vp.length / 3;
        // 세 단(밑동 세모 · 가운데 세모 · 끝 한 점): 위로 갈수록 가늘어지고 바깥으로 휨
        for (const [k, s, f] of [[0, 1, 0], [0.55, 0.62, 0.3]]) for (let c = 0; c < 3; c++) {
          const ca = a + c * Math.PI * 2 / 3;
          vp.push(P.x + dx * (off + lean * f) + Math.cos(ca) * wd * s, P.y + h * k - (k ? 0 : 0.01), P.z + dz * (off + lean * f) + Math.sin(ca) * wd * s);
          vu.push(0, k);
        }
        vp.push(P.x + dx * (off + lean), P.y + h, P.z + dz * (off + lean)); vu.push(0, 1);
        for (let i = 0; i < 7; i++) { vn.push(0, 1, 0); vt.push(...tint); }
        // 삼각형의 도는 방향을 바깥쪽으로(앞면만 그림: 뒷면까지 그리면 빛을 등진 면으로 쳐서 어두워짐). 각도가 늘어나는 쪽으로 돌면 위에서 볼 때 시계 방향이라 순서를 뒤집어 넣음
        for (let c = 0; c < 3; c++) { const c1 = (c + 1) % 3; vi.push(base + c1, base + c, base + 3 + c1, base + 3 + c1, base + c, base + 3 + c, base + 3 + c1, base + 3 + c, base + 6); }
      }
      count++;
    }
  }
  if (!vi.length) return null;
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(vp, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(vn, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(vu, 2));
  g.setAttribute('aTurf', new THREE.Float32BufferAttribute(vt, 4));
  g.setIndex(vi);
  const m = new THREE.Mesh(g, look.tuftMaterial());
  m.name = 'Tufts'; m.receiveShadow = true; m.userData.count = count; m.userData.tris = vi.length / 3;
  return m;
}
