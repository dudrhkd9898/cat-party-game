// 보이는 모습은 그대로 두고 덜 그리기(2026-12-26 사용자: 노트북 최적화). 렌더러마다 thrift(renderer) 한 번, 많이 심은 것은 clump(…), 넓은 판은 trimSheet(…)
import * as THREE from 'three';

const QUIET = 30;      // 이만큼(그림자 그리기 횟수) 가만히 있으면 안 움직이는 것으로 봄
/**
 * 그림자 지도에서 안 움직이는 것은 한 번만 그려 두고, 매 장면에는 그 깊이를 옮겨 온 뒤 움직이는 것만 그 위에 그림.
 * 누가 안 움직이는지는 저절로 앎(자리·모양이 바뀌면 바로 움직이는 쪽으로 옮기고 다시 그려 둠). 해나 그림자 범위가 움직이는 동안은 전처럼 모두 그림.
 * 한 장면을 두 번 그리는 화면(바다 부품)에서도 그림자는 한 번만.
 */
export function thrift(renderer) {
  const SM = renderer.shadowMap, native = SM.render, gl = renderer.getContext(), sets = new WeakMap();
  if (window.__nothrift) return;      // 전후 견주기용
  const same = (a, b) => { for (let i = 0; i < 16; i++) if (a[i] !== b[i]) return false; return true; }, moving = (o) => o.isSkinnedMesh || o.customDepthMaterial || o.morphTargetInfluences || o.onBeforeShadow !== THREE.Object3D.prototype.onBeforeShadow;
  /** 자리 말고 모양이 바뀐 것도 알아채는 값 */
  const ver = (o) => { const g = o.geometry, r = g.drawRange; let v = (o.instanceMatrix?.version || 0) + (g.attributes.position?.version || 0) * 1e4 + (o.isInstancedMesh ? o.count : 0) * 1e8 + (r.count === Infinity ? 0 : r.count + r.start) * 0.01; if (o.isSkinnedMesh) for (const b of o.skeleton.bones) { const e = b.matrixWorld.elements; v += e[0] + e[5] * 1.7 + e[12] * 3.1 + e[13] * 5.3 + e[14] * 7.7; } return v; };
  /** 그림자를 만드는 것을 훑어 움직이는 것(live)과 가만히 있는 것(still)으로 나눔 */
  function look(Z, scene) {
    Z.n++; let ripe = false, kept = 0, all = 0, moved = false; Z.stale = false; Z.live.length = Z.still.length = 0;
    const walk = (o) => {
      if (!o.visible) return;
      if (o.castShadow && o.isMesh && o.geometry) {
        let q = Z.of.get(o); const e = o.matrixWorld.elements, v = ver(o); if (!q) Z.of.set(o, q = { m: new Float64Array(16), v: NaN, g: null, quiet: 0, in: false }); all++;
        if (q.v !== v || q.g !== o.geometry || !same(q.m, e)) { q.m.set(e); q.v = v; q.g = o.geometry; q.quiet = 0; moved = true; if (q.in) Z.stale = true; } else q.quiet++;
        if (q.in) kept++; const calm = q.quiet >= QUIET && !moving(o); if (calm && !q.in) ripe = true; (calm ? Z.still : Z.live).push(o);
      }
      for (const c of o.children) walk(c);
    };
    walk(scene); Z.heavy = Z.live.length > 90; if (kept !== Z.kept || (ripe && Z.n - Z.at > 90)) Z.stale = true;      // 치웠거나 숨긴 것이 있음 / 새로 가만히 있게 된 것이 있음
    Z.same = !moved && all === Z.all; Z.all = all;
  }
  const only = (list, f) => { for (const o of list) o.castShadow = false; try { f(); } finally { for (const o of list) o.castShadow = true; } };
  const fbo = (rt) => renderer.properties.get(rt).__webglFramebuffer;
  const copy = (from, to) => { const st = renderer.state; st.bindFramebuffer(gl.READ_FRAMEBUFFER, fbo(from)); st.bindFramebuffer(gl.DRAW_FRAMEBUFFER, fbo(to)); gl.blitFramebuffer(0, 0, from.width, from.height, 0, 0, to.width, to.height, gl.DEPTH_BUFFER_BIT, gl.NEAREST); st.bindFramebuffer(gl.READ_FRAMEBUFFER, null); };
  SM.render = function (lights, scene, camera) {
    if (!SM.enabled || (!SM.autoUpdate && !SM.needsUpdate) || !lights.length) return native.call(SM, lights, scene, camera);
    const L = lights[0]; if (lights.length > 1 || !L.isDirectionalLight || !L.shadow.autoUpdate) return native.call(SM, lights, scene, camera);
    L.shadow.updateMatrices(L); const key = L.shadow.matrix.elements.map((x) => x.toFixed(5)).join(); let Z = sets.get(L); if (!Z) sets.set(L, Z = { of: new WeakMap(), live: [], still: [], n: 0, at: 0, kept: -1, key: '', calm: 0, rt: null, now: false });
    if (Z.heavy && Z.key === key && !Z.now && Z.n % 2 && L.shadow.map) { Z.n++; SM.needsUpdate = false; return; }      // 바닥째 흔들려 거의 다 움직이는 장면(물고기 기계)은 두 장에 한 번만
    look(Z, scene); if (Z.now && Z.same && Z.key === key) { SM.needsUpdate = false; return; }      // 나눈 화면의 둘째 칸: 방금 그린 그림자를 그대로 씀
    if (!Z.now) { Z.now = true; queueMicrotask(() => { Z.now = false; }); }
    Z.calm = Z.key === key ? Z.calm + 1 : 0; Z.key = key; if (Z.calm < 3 || !L.shadow.map || !Z.still.length) { Z.kept = -1; return native.call(SM, lights, scene, camera); }
    if (Z.stale) {
      only(Z.live, () => { SM.needsUpdate = true; native.call(SM, lights, scene, camera); }); const m = L.shadow.map; Z.at = Z.n;
      if (Z.rt?.width !== m.width) { Z.rt?.dispose(); Z.rt = new THREE.WebGLRenderTarget(m.width, m.height, { depthTexture: new THREE.DepthTexture(m.width, m.height, THREE.UnsignedIntType) }); renderer.initRenderTarget(Z.rt); }
      copy(m, Z.rt); for (const o of Z.live) Z.of.get(o).in = false; for (const o of Z.still) Z.of.get(o).in = true; Z.kept = Z.still.length;
    }
    // 가만히 있게 된 지 얼마 안 된 것(아직 안 그려 둔 것)은 움직이는 것과 함께 그림
    const kept = Z.still.filter((o) => Z.of.get(o).in), clear = renderer.clear; renderer.clear = () => { renderer.clear = clear; copy(Z.rt, L.shadow.map); };
    try { only(kept, () => { SM.needsUpdate = true; native.call(SM, lights, scene, camera); }); } finally { renderer.clear = clear; }
  };
}

/** 여기저기 많이 심어 두고 안 움직이는 InstancedMesh 를 가까운 것끼리 size m 덩이로 나눔: 화면 밖 덩이는 통째로 안 그림 */
export function clump(im, size) {
  const M = new THREE.Matrix4(), C = new THREE.Color(), by = new Map(), P = new THREE.Vector3(); for (let i = 0; i < im.count; i++) { im.getMatrixAt(i, M); P.setFromMatrixPosition(M); const k = [P.x, P.y, P.z].map((v) => Math.round(v / size)).join(); by.has(k) || by.set(k, []); by.get(k).push(i); }
  const out = new THREE.Group(); out.name = im.name; out.position.copy(im.position); out.quaternion.copy(im.quaternion); out.scale.copy(im.scale);
  for (const L of by.values()) { const q = new THREE.InstancedMesh(im.geometry, im.material, L.length); L.forEach((i, j) => { im.getMatrixAt(i, M); q.setMatrixAt(j, M); if (im.instanceColor) { im.getColorAt(i, C); q.setColorAt(j, C); } }); q.castShadow = im.castShadow; q.receiveShadow = im.receiveShadow; q.renderOrder = im.renderOrder; q.name = im.name; q.computeBoundingSphere(); out.add(q); }
  im.dispose(); return out;
}

/** 넓은 판(바다)을 tile 칸씩 묶어, 카메라마다 화면에 걸치는 묶음만 그림. pad = 물결로 움직이는 거리(m). 반환 aim(camera): 그리기 직전에 부름 */
export function trimSheet(mesh, { tile = 700, pad = 0.6 } = {}) {
  mesh.userData.trimmed = true; const g0 = mesh.geometry, src = g0.index?.array; if (!src || window.__nothrift) return () => {};
  const P = g0.attributes.position, T = [], n = src.length / 3, v = new THREE.Vector3(), F = new THREE.Frustum(), VP = new THREE.Matrix4(), sp = new THREE.Sphere(), of = new WeakMap();
  // 삼각형을 자리(가로세로 칸)로 묶음
  const cells = Math.max(1, Math.round(Math.sqrt(n / tile)));
  const xs = Float32Array.from({ length: P.count }, (_, i) => P.getX(i)).sort(), zs = Float32Array.from({ length: P.count }, (_, i) => P.getZ(i)).sort(), cut = (a) => Array.from({ length: cells - 1 }, (_, i) => a[Math.floor(((i + 1) / cells) * (a.length - 1))]), cx = cut(xs), cz = cut(zs), at = (c, x) => { let i = 0; while (i < c.length && x >= c[i]) i++; return i; };      // 가장자리를 멀리 늘린 판도 묶음마다 비슷한 수가 되게 순서로 가름
  const bins = Array.from({ length: cells * cells }, () => []); for (let t = 0; t < n; t++) { const a = src[t * 3]; bins[at(cx, P.getX(a)) + at(cz, P.getZ(a)) * cells].push(t); }
  for (const b of bins) if (b.length) { const q = new THREE.Box3(), idx = new Uint32Array(b.length * 3); b.forEach((t, i) => { for (let k = 0; k < 3; k++) { idx[i * 3 + k] = src[t * 3 + k]; q.expandByPoint(v.fromBufferAttribute(P, src[t * 3 + k])); } }); T.push({ idx, s: q.getBoundingSphere(new THREE.Sphere()) }); }
  return (camera, view = camera) => {      // view = 카메라 하나로 화면 둘을 그릴 때 그 화면
    let Q = of.get(view); if (!Q) { const g = new THREE.BufferGeometry(); for (const k in g0.attributes) g.setAttribute(k, g0.attributes[k]); g.setIndex(new THREE.BufferAttribute(new Uint32Array(src.length), 1).setUsage(THREE.DynamicDrawUsage)); g.boundingSphere = g0.boundingSphere; of.set(view, Q = { g, on: '' }); g0.addEventListener('dispose', () => g.dispose()); }
    mesh.updateWorldMatrix(true, false); F.setFromProjectionMatrix(VP.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)); let on = ''; const vis = T.map((t) => { sp.copy(t.s).applyMatrix4(mesh.matrixWorld); sp.radius += pad; const y = F.intersectsSphere(sp); on += y ? '1' : '0'; return y; });
    if (on !== Q.on) { Q.on = on; let k = 0; const I = Q.g.index; T.forEach((t, i) => { if (vis[i]) { I.array.set(t.idx, k); k += t.idx.length; } }); I.clearUpdateRanges(); I.addUpdateRange(0, k); I.needsUpdate = true; Q.g.setDrawRange(0, k); }
    mesh.geometry = Q.g;
  };
}
/** 장면에 놓인 안 움직이는 큰 판(모래밭·바닥)을 모두 찾아 trimSheet. all = 그림자를 안 쓰는 장면(그림자를 만드는 것도 잘라도 됨). 반환 (camera) => 그리기 직전 */
export function trimScene(scene, { all = false, min = 5000 } = {}) {
  const L = []; scene.updateMatrixWorld(true); scene.traverse((m) => { if (m.isMesh && !m.isSkinnedMesh && !m.isInstancedMesh && !m.userData.trimmed && (all || !m.castShadow) && m.frustumCulled && m.geometry.index?.count > min * 3 && !m.geometry.groups.length) L.push(trimSheet(m, { pad: 0.15 })); });
  return (camera, view) => { camera.updateMatrixWorld(); for (const f of L) f(camera, view); };
}
