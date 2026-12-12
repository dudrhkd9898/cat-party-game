// 냥봉섬 · 벽에 바위 덧붙이기 시험 (2026-12-12 사용자: 돌 100개짜리를 여기 벽에다 넣는 건 어떨까 → 첫 선반의 모퉁이 높은 절벽 '마' 한 곳에 시험)
//   벽 전체를 바위로 다시 쌓지 않는다: 지금 지형 벽은 그대로 두고, 전에 만든 바위(tools/rocks/make_rocks.py) 가운데 몇 개를 벽에 반쯤 묻어 덧붙이고 발치에 잔돌을 둔다.
//   - 모양 = tools/island/rock_kit.py 가 고른 바위 묶음(public/island/island-rockkit.glb), 자리 = tools/island/rock_dress.py 가 계산한 island-rocks.json
//   - 색 = 벽과 같은 돌 한 가지(앞면 색 ~ 윗면 색을 서서히: 바위의 둥글린 면 방향이 위를 향할수록 윗면 색), 밝기 = 면마다 한 가지(각진 돌)
//   - 붙은 티가 나지 않게: 땅·벽과 맞닿는 곳으로 갈수록 서서히 어둡게(지형 윗면의 높이를 적은 지도를 화면이 읽어, 그리는 점마다 땅까지 높이·벽까지 거리를 잼), 그림자는 주고받음
//   - 바위의 틈·금은 어둡게(묶음에 점마다 적어 둔 '움푹한 정도')
//   - 매끈한 방식에서만 보임. 바위를 모두 합쳐 물체 하나로 만든다(자리마다 맞닿는 곳이 달라 모양을 함께 쓰지 않음)
import * as THREE from 'three';
import { loadGLB } from './load-glb.js';

/** 맞닿는 곳 그늘: 땅에서 이 높이(m)까지 · 벽에서 이 거리(m)까지 서서히 · 틈 그늘의 세기 · 높이 지도의 칸(m) */
export const ROCK_AO = { ground: 0.20, wall: 0.30, cav: 1.0, step: 0.03 };

/** 바위 묶음과 자리 읽기. 없으면 null */
export async function loadRockDress(dir = './island/') {
  try {
    const plan = await (await fetch(window.ISLAND_ROCKS || dir + 'island-rocks.json')).json();
    const gltf = await loadGLB(window.ISLAND_ROCKKIT || dir + plan.kit), kit = new Map();
    gltf.scene.traverse((o) => {
      if (!o.isMesh) return;
      const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry, uv = g.attributes.uv, cav = new Float32Array(g.attributes.position.count);
      if (uv) for (let i = 0; i < cav.length; i++) cav[i] = uv.getX(i);      // 움푹한 정도(tools/island/rock_kit.py 가 UV 의 첫 값에 적어 둠)
      kit.set(o.name, { pos: g.attributes.position.array, cav });
    });
    return plan.rocks && plan.rocks.length ? { plan, kit } : null;
  } catch (e) { console.warn('바위 덧붙이기 자료를 못 읽음', e); return null; }
}

/** 지형 윗면의 높이를 칸마다 적어 둔 것(위에서 내려다본 높이. 바위가 땅·벽과 맞닿는 곳을 찾는 데 씀). box = [x0, x1, z0, z1](화면 좌표) */
function heightGrid(meshes, [x0, x1, z0, z1], st) {
  const nx = Math.ceil((x1 - x0) / st) + 1, nz = Math.ceil((z1 - z0) / st) + 1, H = new Float32Array(nx * nz).fill(-1e9);
  for (const m of meshes) {
    const P = m.geometry.attributes.position.array;      // 지형은 제자리(옮기거나 돌리지 않음)
    for (let t = 0; t < P.length; t += 9) {
      const ax = P[t], ay = P[t + 1], az = P[t + 2], bx = P[t + 3], by = P[t + 4], bz = P[t + 5], cx = P[t + 6], cy = P[t + 7], cz = P[t + 8];
      const i0 = Math.max(0, Math.ceil((Math.min(ax, bx, cx) - x0) / st)), i1 = Math.min(nx - 1, Math.floor((Math.max(ax, bx, cx) - x0) / st));
      const j0 = Math.max(0, Math.ceil((Math.min(az, bz, cz) - z0) / st)), j1 = Math.min(nz - 1, Math.floor((Math.max(az, bz, cz) - z0) / st));
      if (i0 > i1 || j0 > j1) continue;
      const den = (bz - cz) * (ax - cx) + (cx - bx) * (az - cz); if (Math.abs(den) < 1e-12) continue;
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
        const px = x0 + i * st, pz = z0 + j * st;
        const w0 = ((bz - cz) * (px - cx) + (cx - bx) * (pz - cz)) / den, w1 = ((cz - az) * (px - cx) + (ax - cx) * (pz - cz)) / den, w2 = 1 - w0 - w1;
        if (w0 < -1e-6 || w1 < -1e-6 || w2 < -1e-6) continue;
        const y = w0 * ay + w1 * by + w2 * cy; if (y > H[j * nx + i]) H[j * nx + i] = y;
      }
    }
  }
  return { H, nx, nz };
}

/** 바위들을 자리에 놓아 물체 하나로. terrain = 매끈한 방식 지형의 메시들(맞닿는 곳을 찾을 때 읽기만 함) */
export function buildRockDress(look, { plan, kit }, terrain) {
  const D = Math.PI / 180, M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = new THREE.Vector3(), S = new THREE.Vector3(), v = new THREE.Vector3();
  const parts = [], box = [1e9, -1e9, 1e9, -1e9];
  for (const e of plan.rocks) {
    const k = kit.get(e.id); if (!k) continue;
    const a = k.pos, s = Array.isArray(e.s) ? e.s : [e.s, e.s, e.s];
    P.set(e.p[0], e.p[2], -e.p[1]); E.set(-(e.lean || 0) * D, (e.rz || 0) * D, (e.roll || 0) * D, 'YXZ'); Q.setFromEuler(E);
    S.set(s[0] * (e.flip ? -1 : 1), s[2], s[1]); M.compose(P, Q, S);        // 묶음 좌표(glTF): x 가로 · y 높이 · z 앞(+)
    const W = new Float32Array(a.length), cav = Float32Array.from(k.cav);
    for (let i = 0; i < a.length; i += 3) { v.set(a[i], a[i + 1], a[i + 2]).applyMatrix4(M); W[i] = v.x; W[i + 1] = v.y; W[i + 2] = v.z; box[0] = Math.min(box[0], v.x); box[1] = Math.max(box[1], v.x); box[2] = Math.min(box[2], v.z); box[3] = Math.max(box[3], v.z); }
    if (e.flip) for (let t = 0; t < W.length; t += 9) {      // 뒤집으면 면이 도는 방향도 뒤집힘 → 바로잡음
      for (let c = 0; c < 3; c++) { const q = W[t + 3 + c]; W[t + 3 + c] = W[t + 6 + c]; W[t + 6 + c] = q; }
      const q = cav[t / 3 + 1]; cav[t / 3 + 1] = cav[t / 3 + 2]; cav[t / 3 + 2] = q;
    }
    parts.push({ W, cav });
  }
  if (!parts.length) return null;
  // 지형 윗면의 높이 지도(바위들이 놓인 둘레만) → 화면이 읽는 그림으로. 빈 칸은 아주 낮은 값
  const pad = ROCK_AO.wall + 0.15, st = ROCK_AO.step, x0 = box[0] - pad, z0 = box[2] - pad;
  const { H, nx, nz } = heightGrid(terrain, [x0, box[1] + pad, z0, box[3] + pad], st), half = new Uint16Array(nx * nz);
  for (let i = 0; i < half.length; i++) half[i] = THREE.DataUtils.toHalfFloat(H[i] < -1e8 ? -50 : H[i]);
  const tex = new THREE.DataTexture(half, nx, nz, THREE.RedFormat, THREE.HalfFloatType);
  tex.minFilter = tex.magFilter = THREE.LinearFilter; tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping; tex.needsUpdate = true;
  const hbox = [x0 - st / 2, z0 - st / 2, 1 / (nx * st), 1 / (nz * st)];
  look.setRockHeight(tex, hbox, ROCK_AO);
  const n = parts.reduce((s, p) => s + p.W.length, 0), pos = new Float32Array(n), tone = new Float32Array(n / 3), cavs = new Float32Array(n / 3);
  let off = 0;
  const A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(), N = new THREE.Vector3(), T = new THREE.Vector3();
  for (const { W, cav } of parts) {
    // 둥글린 면 방향: 같은 자리의 점끼리 둘레 면의 방향을 넓이로 평균(바위 하나 안에서) → 그 y = 위를 향한 정도(바위 바탕색을 고름)
    const ids = new Map(), vid = new Int32Array(W.length / 3), acc = [];
    for (let i = 0; i < W.length; i += 3) {
      const k = Math.round(W[i] * 2000) + ',' + Math.round(W[i + 1] * 2000) + ',' + Math.round(W[i + 2] * 2000);
      let id = ids.get(k); if (id === undefined) { id = ids.size; ids.set(k, id); acc.push(0, 0, 0); } vid[i / 3] = id;
    }
    for (let t = 0; t < W.length; t += 9) {
      A.fromArray(W, t); B.fromArray(W, t + 3); C.fromArray(W, t + 6); N.subVectors(B, A).cross(T.subVectors(C, A));      // 길이 = 넓이의 두 배
      for (let c = 0; c < 3; c++) { const id = vid[t / 3 + c] * 3; acc[id] += N.x; acc[id + 1] += N.y; acc[id + 2] += N.z; }
    }
    for (let i = 0; i < W.length / 3; i++) { const id = vid[i] * 3, l = Math.hypot(acc[id], acc[id + 1], acc[id + 2]) || 1; tone[off / 3 + i] = acc[id + 1] / l; }
    pos.set(W, off); cavs.set(cav, off / 3); off += W.length;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('aRkTone', new THREE.BufferAttribute(tone, 1));
  g.setAttribute('aRkCav', new THREE.BufferAttribute(cavs, 1));
  g.computeVertexNormals();                        // 점을 함께 쓰지 않으므로 면마다 한 방향(각진 돌)
  g.computeBoundingSphere(); g.computeBoundingBox();
  const m = new THREE.Mesh(g, look.rockMaterial());
  m.name = 'RockDress'; m.castShadow = m.receiveShadow = true; m.userData.noLine = true;
  m.userData.count = parts.length; m.userData.tris = n / 9; m.userData.heightMap = [nx, nz];
  m.userData.height = { tex, box: hbox };          // 지형을 바꿔 볼 때 화면이 다시 넘김(높이 지도는 재질이 함께 쓰는 값 하나라서)
  return m;
}
