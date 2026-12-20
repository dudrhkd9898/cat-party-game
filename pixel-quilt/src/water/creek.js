// 개울 부품 (Three.js). Water.blend(CC0)의 물 재질을 코드로 옮김 — 층 설명은 creek-shader.js, 원본 분석은 docs/참고-물-셰이더.md
//
// 쓰는 법:
//   const creek = createCreek({ path: (t) => [x, z], len: 70, halfWidth: (t) => 1.1, speed: (t) => 0.25, rough: (t) => 0 });
//   scene.add(creek.mesh);
//   매 그림마다: creek.update(dt, camera); creek.render(renderer, scene, camera);   // 바닥 비침(refract)이 꺼져 있으면 그냥 renderer.render 해도 됨
//   돌·배 둘레 물결 고리: const h = creek.addRing({ x, z, r }) 또는 creek.addRing({ follow: obj, r }) → h.remove()
//   물 튀김 고리(한 번 퍼짐): creek.splash(x, z, r)
//
// path(t) 는 t = 0..len 에서 물길 가운데 [x, z]. 반폭·속도·급류는 같은 t 로 받음.
// unit = 원본 1 단위가 몇 m 인지(원본 개울 폭 1.112). 기본은 개울 폭에 맞춤.
import * as THREE from 'three';
import { CREEK_VERT, CREEK_FRAG, MAX_RINGS } from './creek-shader.js';

const lin = (hex) => { const c = new THREE.Color(); c.setStyle(hex, THREE.SRGBColorSpace); return c; };

export const CREEK_DEFAULTS = {
  // 색은 원본 영상에서 잰 값 기준(sRGB)
  tint: '#c2fff6',        // 유리 색: 원본 (0.52, 1.0, 0.93) 선형 → sRGB
  water: '#5a97ae',       // 바닥 비침을 끈 때의 물색(영상 가운데 밝기)
  waterAlpha: 0.62,
  deepA: '#2f6f7c', deepB: '#2a6470',   // 깊은 물색 두 가지(초록 얼룩을 파랑 쪽으로 옮긴 색)
  edgeGreen: '#0e3a14',   // 물가 쪽에 더해지는 초록
  skyTop: '#9fd2ee', skyLow: '#e6f6fb', sunDir: [-0.35, 0.8, 0.45], sunCol: '#fff6e0',
  env: 0.12, sun: 1.2, ior: 0.016, dotBright: 3, depthK: 0.25, deepMul: 0.72,
  streak: 0.3, speck: 1, lines: 1, edge: 1, rim: 0.35, ringK: 1,
  step: 0.25, cols: 14, overhang: 0.35, y: 0, flowLook: 1,
  refract: true, resolution: 1,
};

export function createCreek(o = {}) {
  o = { ...CREEK_DEFAULTS, ...o };
  const len = o.len ?? 40;
  const f = (v, d) => (typeof v === 'function' ? v : () => (v ?? d));
  const path = o.path ?? ((t) => [0, -t]), hwF = f(o.halfWidth, 1.1), spF = f(o.speed, 0.25), roF = f(o.rough, 0);
  const vRef = spF(0) * o.flowLook;
  const unit = o.unit ?? (hwF(len * 0.5) * 2) / 1.112;

  // ---- 가운데 선을 걸음마다 뽑기: 실제 거리 s, 흐름 시각 tau ----
  const n = Math.max(2, Math.ceil(len / o.step) + 1);
  const P = [], S = [0], TAU = [0];
  for (let i = 0; i < n; i++) P.push(path((i / (n - 1)) * len));
  for (let i = 1; i < n; i++) {
    const ds = Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]);
    S.push(S[i - 1] + ds);
    const t = ((i - 0.5) / (n - 1)) * len;
    TAU.push(TAU[i - 1] + ds / Math.max(0.02, spF(t) * o.flowLook));
  }
  const cols = o.cols, nv = n * (cols + 1);
  const pos = new Float32Array(nv * 3), cr = new Float32Array(nv * 4), ro = new Float32Array(nv);
  for (let i = 0; i < n; i++) {
    const a = P[Math.max(0, i - 1)], b = P[Math.min(n - 1, i + 1)];
    let tx = b[0] - a[0], tz = b[1] - a[1]; const tl = Math.hypot(tx, tz) || 1; tx /= tl; tz /= tl;
    const nx = tz, nz = -tx;   // 흐름 방향의 왼쪽
    const t = (i / (n - 1)) * len, hw = hwF(t), W = hw + o.overhang, rough = roF(t);
    for (let j = 0; j <= cols; j++) {
      const k = i * (cols + 1) + j, ac = (j / cols) * 2 * W - W;
      pos[k * 3] = P[i][0] + nx * ac; pos[k * 3 + 1] = o.y; pos[k * 3 + 2] = P[i][1] + nz * ac;
      cr[k * 4] = ac; cr[k * 4 + 1] = S[i]; cr[k * 4 + 2] = TAU[i]; cr[k * 4 + 3] = hw; ro[k] = rough;
    }
  }
  const idx = [];
  for (let i = 0; i < n - 1; i++) for (let j = 0; j < cols; j++) {
    const a = i * (cols + 1) + j, b = a + 1, c = a + cols + 1, d = c + 1;
    idx.push(a, c, b, b, c, d);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('aCreek', new THREE.BufferAttribute(cr, 4));
  geo.setAttribute('aRough', new THREE.BufferAttribute(ro, 1));
  geo.setIndex(idx); geo.computeBoundingSphere();

  const rings = Array.from({ length: MAX_RINGS }, () => new THREE.Vector4());
  const ringT = Array.from({ length: MAX_RINGS }, () => new THREE.Vector4());
  const U = {
    uTime: { value: 0 }, uUnit: { value: unit }, uVRef: { value: vRef },
    uScreen: { value: null }, uRes: { value: new THREE.Vector2(1, 1) }, uRefract: { value: o.refract ? 1 : 0 },
    uTint: { value: lin(o.tint) }, uWater: { value: lin(o.water) }, uWaterA: { value: o.waterAlpha },
    uDeepA: { value: lin(o.deepA) }, uDeepB: { value: lin(o.deepB) }, uEdgeGreen: { value: lin(o.edgeGreen) },
    uSkyTop: { value: lin(o.skyTop) }, uSkyLow: { value: lin(o.skyLow) },
    uSunDir: { value: new THREE.Vector3(...o.sunDir).normalize() }, uSunCol: { value: lin(o.sunCol) },
    uEnv: { value: o.env }, uSun: { value: o.sun }, uIor: { value: o.ior }, uDotBright: { value: o.dotBright },
    uDepthK: { value: o.depthK }, uDeepMul: { value: o.deepMul },
    uStreak: { value: o.streak }, uSpeck: { value: o.speck }, uLines: { value: o.lines }, uEdge: { value: o.edge },
    uRim: { value: o.rim }, uRingK: { value: o.ringK },
    uRings: { value: rings }, uRingT: { value: ringT },
  };
  const material = new THREE.ShaderMaterial({
    vertexShader: CREEK_VERT, fragmentShader: CREEK_FRAG, uniforms: U,
    transparent: true, depthWrite: false,
  });
  const mesh = new THREE.Mesh(geo, material);
  mesh.renderOrder = 2; mesh.frustumCulled = false; mesh.castShadow = false; mesh.receiveShadow = false;

  // ---- 물결 고리 ----
  const live = [];   // { x, z, R, r, k, t0, once, life, age, follow }
  function addRing({ x = 0, z = 0, r = 0.2, R, k = 1, follow = null } = {}) {
    const h = { x, z, r, R: R ?? r * 1.75 + 0.1, k, t0: U.uTime.value - Math.random() * 3, once: false, follow,
      set(nx, nz) { h.x = nx; h.z = nz; }, remove() { const i = live.indexOf(h); if (i >= 0) live.splice(i, 1); } };
    live.push(h); return h;
  }
  function splash(x, z, r = 0.25, k = 1) {
    const h = { x, z, r: 0, R: r, R0: r, k, t0: U.uTime.value, once: true, life: 1.6, age: 0 };
    live.push(h); if (live.length > MAX_RINGS) { const i = live.findIndex((q) => q.once); live.splice(i >= 0 ? i : 0, 1); }
    return h;
  }

  let rt = null;
  function ensureRT(renderer) {
    const v = renderer.getDrawingBufferSize(new THREE.Vector2());
    const w = Math.max(1, Math.round(v.x * o.resolution)), h = Math.max(1, Math.round(v.y * o.resolution));
    if (!rt || rt.width !== w || rt.height !== h) {
      rt?.dispose();
      rt = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType });
      U.uScreen.value = rt.texture;
    }
    U.uRes.value.set(v.x, v.y);
  }

  return {
    mesh, material, uniforms: U, unit, len, sAt: S, path, halfWidth: hwF,
    addRing, splash,
    setRefract(on) { o.refract = on; U.uRefract.value = on ? 1 : 0; },
    update(dt) {
      U.uTime.value += dt;
      for (let i = live.length - 1; i >= 0; i--) {
        const h = live[i];
        if (h.follow) { h.x = h.follow.position.x; h.z = h.follow.position.z; }
        if (h.once) { h.age += dt; if (h.age >= h.life) { live.splice(i, 1); continue; } h.R = h.R0 * (0.5 + 1.6 * (h.age / h.life)); }
      }
      for (let i = 0; i < MAX_RINGS; i++) {
        const h = live[i];
        if (!h) { ringT[i].set(0, 0, 0, 0); continue; }
        rings[i].set(h.x, h.z, h.R, h.r);
        ringT[i].set(h.k, h.t0, h.once ? 1 : 0, h.once ? h.age / h.life : 0);
      }
    },
    // 바닥 비침: 물 없이 한 번 그려 두고 물이 그 그림을 읽음
    render(renderer, scene, camera) {
      if (o.refract) {
        ensureRT(renderer);
        mesh.visible = false;
        const prev = renderer.getRenderTarget();
        renderer.setRenderTarget(rt); renderer.render(scene, camera);
        renderer.setRenderTarget(prev); mesh.visible = true;
      }
      renderer.render(scene, camera);
    },
    dispose() { geo.dispose(); material.dispose(); rt?.dispose(); },
  };
}
