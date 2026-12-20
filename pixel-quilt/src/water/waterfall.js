// 폭포 부품 (Three.js). 사용자가 받은 "Stylized Waterfall in Ghibli Style" 블렌더 파일을 코드로 옮김.
//   폭포 판 = 원본 재질을 노드 그대로 계산(waterfall-shader.js, 블렌더 그림과 점 단위로 같음)
//   물보라 = 원본처럼 납작한 반구를 움직이는 보로노이로 밀어 올림(모양은 닮게, 난수는 다름) + 원본 재질
//
// 쓰는 법:
//   const fall = createWaterfall({ width: 2, height: 4 });   // 원본 크기 = 가로 2 × 세로 4, 물보라는 판 아래 끝에
//   scene.add(fall.group);  매 그림마다 fall.update(dt)
//   fall.group 을 옮기고·돌리고·키워서 놓음(판은 +z 를 봄). 색: top·bottom, 블렌더 화면 색 처리(AgX): agx
import * as THREE from 'three';
import { FALL_VERT, FALL_FRAG, FOAM_VERT, FOAM_FRAG } from './waterfall-shader.js';

const linear = (r, g, b) => new THREE.Color().setRGB(r, g, b, THREE.LinearSRGBColorSpace);
export const WATERFALL_DEFAULTS = {
  width: 2, height: 4,
  top: [0.456, 0.604, 0.25], bottom: [0.16, 0.209, 0.09],   // 원본 색(선형 RGB). '#hex' 도 됨
  agx: true,          // 블렌더 기본 화면 색 처리(AgX)를 폭포에만 입힘. 끄면 원본 색 그대로(더 진함)
  hash: 'new',        // 'new' = 요즘 블렌더(5.x)의 난수: 기준 그림과 점 단위로 맞춰 봄 / 'old' = 원본 파일을 저장한 블렌더 4.1 의 난수(큰 물줄기 층이 보임, 견줘 보지는 못함)
  foam: true, fps: 30, speed: 1, opacity: 1, tile: false,
};
const col = (c) => (Array.isArray(c) ? linear(...c) : new THREE.Color(c));

// 물보라 모양용 보로노이(가장 가까운 점까지 거리)
function hash3(x, y, z) {
  let h = Math.imul(x | 0, 0x8da6b343) ^ Math.imul(y | 0, 0xd8163841) ^ Math.imul(z | 0, 0xcb1ab31f);
  const out = [0, 0, 0];
  for (let i = 0; i < 3; i++) { h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d); h = Math.imul(h ^ (h >>> 12), 0x297a2d39); h ^= h >>> 15; out[i] = (h >>> 0) / 4294967296; }
  return out;
}
function voronoi(x, y, z) {
  const cx = Math.floor(x), cy = Math.floor(y), cz = Math.floor(z); let d = 1e9;
  for (let k = -1; k <= 1; k++) for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
    const h = hash3(cx + i, cy + j, cz + k), dx = cx + i + h[0] - x, dy = cy + j + h[1] - y, dz = cz + k + h[2] - z;
    d = Math.min(d, dx * dx + dy * dy + dz * dz);
  }
  return Math.sqrt(d);
}

export function createWaterfall(o = {}) {
  o = { ...WATERFALL_DEFAULTS, ...o };
  const group = new THREE.Group();
  const U = {
    uFrame: { value: 1 }, uDbg: { value: o.debug || 0 }, uAgx: { value: o.agx ? 1 : 0 }, uOpacity: { value: o.opacity },
    uTop: { value: col(o.top) }, uBottom: { value: col(o.bottom) },
    uTile: { value: o.tile ? new THREE.Vector2(o.width / 2, o.height / 4) : new THREE.Vector2(1, 1) },
  };
  const sheetMat = new THREE.ShaderMaterial({ vertexShader: FALL_VERT, fragmentShader: FALL_FRAG, uniforms: U, side: THREE.DoubleSide, toneMapped: false, transparent: o.opacity < 1, defines: o.hash === 'new' ? { BL_HASH_PCG: 1 } : {} });
  const sheet = new THREE.Mesh(new THREE.PlaneGeometry(o.width, o.height), sheetMat);
  group.add(sheet);

  // ---- 물보라: 납작한 반구(반지름 1 · 높이 0.48)를 원본 크기 비율대로 ----
  let foam = null, base = null, nrm = null, SEG = 64, RING = 18;
  const k = o.width / 2;   // 원본 대비 크기
  if (o.foam) {
    const n = (SEG + 1) * (RING + 1), pos = new Float32Array(n * 3), gen = new Float32Array(n * 3), idx = [];
    base = new Float32Array(n * 3); nrm = new Float32Array(n * 3);
    for (let r = 0; r <= RING; r++) for (let s = 0; s <= SEG; s++) {
      const i = r * (SEG + 1) + s, ph = (r / RING) * Math.PI / 2, a = (s / SEG) * Math.PI * 2;
      const x = Math.cos(a) * Math.sin(ph), z = Math.sin(a) * Math.sin(ph), y = 0.48 * Math.cos(ph);
      base[i * 3] = x; base[i * 3 + 1] = y; base[i * 3 + 2] = z;
      // 타원체의 면 방향
      let nx = x, ny = y / (0.48 * 0.48), nz = z; const l = Math.hypot(nx, ny, nz); nrm[i * 3] = nx / l; nrm[i * 3 + 1] = ny / l; nrm[i * 3 + 2] = nz / l;
      gen[i * 3] = x * 0.5 + 0.5; gen[i * 3 + 1] = -z * 0.5 + 0.5; gen[i * 3 + 2] = y / 0.48;
    }
    for (let r = 0; r < RING; r++) for (let s = 0; s < SEG; s++) { const a = r * (SEG + 1) + s, b = a + 1, c = a + SEG + 1, d = c + 1; idx.push(a, b, c, b, d, c); }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('aGen', new THREE.BufferAttribute(gen, 3)); g.setIndex(idx);
    const fm = new THREE.ShaderMaterial({ vertexShader: FOAM_VERT, fragmentShader: FOAM_FRAG, uniforms: { uAgx: U.uAgx, uOpacity: U.uOpacity }, defines: o.hash === 'new' ? { BL_HASH_PCG: 1 } : {}, side: THREE.DoubleSide, transparent: true, depthWrite: false, toneMapped: false });
    foam = new THREE.Mesh(g, fm); foam.scale.setScalar(k); foam.position.y = -o.height / 2 - 0.04 * k; foam.renderOrder = 3; foam.frustumCulled = false;
    group.add(foam);
  }
  function shapeFoam(frame) {
    if (!foam) return;
    const p = foam.geometry.attributes.position, A = p.array, n = p.count;
    // 원본: 보로노이 무늬(크기 0.25)가 빈 물체를 따라 1초에 1 씩 흘러감. 블렌더 좌표 (x, y, z) = (x, -z, y)
    const ex = 2.81, ey = -1.97 - frame / 30, ez = -1.97 - frame / 30;
    for (let i = 0; i < n; i++) {
      const x = base[i * 3], y = base[i * 3 + 1], z = base[i * 3 + 2];
      const d = (voronoi((x - ex) / 0.25, (-z - ey) / 0.25, (y - 2.04 - ez) / 0.25) - 0.5) * 1.25;
      A[i * 3] = x + nrm[i * 3] * d; A[i * 3 + 1] = y + nrm[i * 3 + 1] * d; A[i * 3 + 2] = z + nrm[i * 3 + 2] * d;
    }
    // 원본의 둘째 '면 나누기'처럼 한 번 고르게 폄(이음매 줄은 같은 값으로)
    const S = new Float32Array(A.length), W = SEG + 1;
    for (let r = 0; r <= RING; r++) for (let s = 0; s <= SEG; s++) {
      const i = r * W + s, l = r * W + ((s + SEG - 1) % SEG), rr = r * W + ((s + 1) % SEG), up = Math.max(r - 1, 0) * W + s, dn = Math.min(r + 1, RING) * W + s;
      for (let c = 0; c < 3; c++) S[i * 3 + c] = A[i * 3 + c] * 0.8 + (A[l * 3 + c] + A[rr * 3 + c] + A[up * 3 + c] + A[dn * 3 + c]) * 0.05;
    }
    for (let r = 0; r <= RING; r++) for (let c = 0; c < 3; c++) S[(r * W + SEG) * 3 + c] = S[(r * W) * 3 + c];
    A.set(S); p.needsUpdate = true; foam.geometry.computeVertexNormals();
  }
  let frame = 1;
  const api = {
    group, sheet, foam, uniforms: U,
    setFrame(f) { frame = f; U.uFrame.value = f; shapeFoam(f); },
    update(dt) { api.setFrame(frame + dt * o.fps * o.speed); },
    dispose() { sheet.geometry.dispose(); sheetMat.dispose(); if (foam) { foam.geometry.dispose(); foam.material.dispose(); } },
  };
  api.setFrame(1);
  return api;
}
