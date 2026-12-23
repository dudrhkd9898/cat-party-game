// 종이배 개울 경주 장면(2026-12-23): 규칙의 물길(C)과 물(층 폭포 물길)은 그대로 두고 둑·들판·절벽·동굴·나무를 둥근 소품(props/boat.glb, plants.glb)으로 꾸밈.
// 기준: 파스텔 구름 섬 영상(부푼 덩어리, 지층 줄이 있는 보라 절벽, 부드럽게 번지는 색), 배치는 art/reference/minigame-maps/boat-creek-v2-a-2026-12-21.png
import * as THREE from 'three';
import { makeUniforms } from './camp-scene.js';
import { dayColors } from './raft-scene.js';
import { clayMaterial, makeSea } from './clay-look.js';
import { loadProps, propMaterial, prop } from './props.js';
import { rand, blotch, plainAO } from './hide-scene.js';
import { tinted } from './fish-scene.js';
const K = (h) => new THREE.Color(h), smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, mixC = (a, b, t) => a.clone().lerp(b, t);
const G1 = K('#a9c878'), G2 = K('#86b272'), LIP = K('#c3d98c'), SOIL = K('#b98a6c'), ROCK = K('#a08aa6'), ROCK2 = K('#8a7596'), CREAM = K('#f6e6cd'), SAND = K('#efd3a2'), SAND2 = K('#e2bf8c');
const BEACH = new Set(['geyser', 'mouth']);
export async function buildBoatScene(scene, C, avoid = []) {
  const U = makeUniforms(), R = rand(23), [B, P0, F, LO] = await Promise.all([loadProps('boat'), loadProps('plants'), loadProps('fish'), loadProps('far')]), P = { ...P0, ...LO }; plainAO(U); dayColors(U); U.uOrtho.value = 0; U.uHorizon.value = 0.75; U.uShore.value = U.uAoMap.value;
  const mat = propMaterial(U), land = clayMaterial('plain', U), sky = '#cfe6ec'; scene.background = K(sky); scene.fog = new THREE.Fog(sky, 24, 74);
  // 절벽의 지층 줄: 보라 바위 자리(점 색의 파랑이 초록보다 큰 곳)에만 높이를 따라 부드러운 띠
  { const before = land.onBeforeCompile; land.onBeforeCompile = (sh) => { before(sh); sh.uniforms.uCliff = { value: ROCK }; sh.fragmentShader = sh.fragmentShader.replace('varying vec3 vClayWp;', 'varying vec3 vClayWp; uniform vec3 uCliff;').replace('clayAO = vColor.a; diffuseColor.a = 1.0;', `clayAO = vColor.a; diffuseColor.a = 1.0;
  { float steep = smoothstep(0.52, 0.34, vClayWn.y) * smoothstep(-0.2, 0.0, vClayWn.y); vec3 rc = diffuseColor.rgb; diffuseColor.rgb = mix(rc, uCliff, steep);
    float rk = max(steep, smoothstep(0.02, 0.10, vColor.b - vColor.g)) * smoothstep(0.92, 0.7, abs(vClayWn.y)); vec3 w = vClayWp; float y = w.y + 0.16 * sin(w.x * 0.8 + w.z * 0.5) + 0.09 * sin(w.z * 1.7 - w.x * 1.1) + 0.02 * sin(w.x * 5.0 + w.z * 4.0);
    float b1 = smoothstep(0.30, 0.42, abs(fract(y * 1.15) - 0.5)), b2 = smoothstep(0.36, 0.44, abs(fract(y * 0.53 + 0.3) - 0.5)); diffuseColor.rgb *= mix(vec3(1.0), mix(vec3(1.0), vec3(0.80, 0.76, 0.84), max(b1, b2 * 0.7)), rk); }`); }; land.customProgramCacheKey = () => 'boat-land'; }
  const mesh = (g, hex, m = mat, ao = 1) => { const o = new THREE.Mesh(tinted(g, hex, ao), m); o.castShadow = o.receiveShadow = true; return o; };
  const xz = (q, lat) => [q.x - q.ty * lat, q.y + q.tx * lat], bankH = (q) => (q.high ? 1.3 : BEACH.has(q.sec) ? 0.42 : 0.6);
  // 심을 소품: 24m 네모마다 묶어서 한 번에 그림
  const slots = new Map(), plant = (set, n, x, y, h, s, r = R() * 6.283, sq = 1) => { if (avoid.some(([ax, ay, ar]) => Math.hypot(x - ax, y - ay) < ar)) return; const k = `${n}|${Math.floor(x / 24)}|${Math.floor(y / 24)}`; if (!slots.has(k)) slots.set(k, { g: set[n], list: [] }); slots.get(k).list.push([x, y, h, s, r, sq]); };
  // ---------- 둑과 들판 ----------
  const T = [0, 0.33, 0.55, 0.72, 0.84, 0.93], W = T.length + 7;
  for (const path of C.paths) {
    const pts = path.pts, bh = pts.map((_, i) => { let s = 0, n = 0; for (let k = Math.max(0, i - 12); k <= Math.min(pts.length - 1, i + 12); k++) { s += bankH(pts[k]); n++; } return s / n; }), hi = pts.map((_, i) => { let s = 0, n = 0; for (let k = Math.max(0, i - 12); k <= Math.min(pts.length - 1, i + 12); k++) { s += pts[k].high ? 1 : 0; n++; } return s / n; });
    const rows = []; for (let i = 0; i < pts.length; i += 2) rows.push(i); if (rows.at(-1) !== pts.length - 1) rows.push(pts.length - 1);
    for (const sd of [1, -1]) {
      let ext = rows.map((i) => { const q = pts[i]; let d = 0.3; while (d < 13) { const [x, y] = xz(q, sd * (q.hw + d + 0.4)); if (C.locate(x, y).inside > -0.45) break; d += d < 3 ? 0.35 : 0.8; } return d; });
      ext = ext.map((_, j) => Math.min(...ext.slice(Math.max(0, j - 2), j + 3))); ext = ext.map((_, j) => { const a = ext.slice(Math.max(0, j - 2), j + 3); return a.reduce((s, v) => s + v, 0) / a.length; });
      const topAt = (j, d) => { const i = rows[j], q = pts[i], far = smooth(4, 12, ext[j]), [x, y] = xz(q, sd * (q.hw + d)); return q.z + bh[i] + 0.05 * smooth(0.3, 0.9, d) + (blotch(x * 0.6, y * 0.6, 3) - 0.45) * 0.35 * smooth(0.8, 3, d) + far * 3.4 * smooth(3.4, 11, d) * (BEACH.has(q.sec) ? 0.3 : 1); };
      for (let c0 = 0; c0 < rows.length - 1; c0 += 48) {
        const c1 = Math.min(rows.length - 1, c0 + 48), pos = [], col = [], idx = [];
        for (let j = c0; j <= c1; j++) {
          const i = rows[j], q = pts[i], sandy = BEACH.has(q.sec) ? 1 : 0, H = bh[i];
          for (let w = 0; w < W; w++) {
            let d, z, c; const under = w < T.length;
            if (under) { d = -0.6 + 0.9 * T[w]; z = q.z - 0.3 + (H + 0.3) * T[w]; } else { const f = [0.02, 0.09, 0.2, 0.36, 0.55, 0.77, 1][w - T.length]; d = 0.3 + 0.03 + (ext[j] - 0.3) * f; z = topAt(j, d); }
            const [x, y] = xz(q, sd * (q.hw + d)), n1 = blotch(x * 0.9, y * 0.9, 7), n2 = blotch(x * 0.35, y * 0.35, 1);
            const g = mixC(G1, G2, smooth(0.25, 0.8, n2)).lerp(LIP, smooth(1.1, 0.2, d) * 0.55), st = Math.sin((z + n1 * 0.12) * 17) > 0.35 ? 1 : 0, rock = mixC(ROCK, ROCK2, st * 0.7), wall = mixC(mixC(SOIL, rock, 0.25 + 0.75 * hi[i]), CREAM, hi[i] * smooth(0.78, 0.9, under ? T[w] : 1));
            c = mixC(wall, hi[i] > 0.5 && d < 0.7 ? CREAM : g, under ? smooth(0.5, 0.75, T[w] + (n1 - 0.5) * 0.25) * (1 - hi[i]) : 1); if (sandy) c.lerp(mixC(SAND, SAND2, n1), under ? 1 : smooth(4.6, 2.6, d + n1)); if (q.sec === 'cave') c.lerp(mixC(SOIL, ROCK, 0.45 + 0.4 * n1), smooth(3.4, 2.4, d)); if (w < 2) c.multiplyScalar(0.92);
            pos.push(x, z, -y); col.push(c.r, c.g, c.b, under ? 0.72 + 0.28 * T[w] : 1);
          }
          if (j > c0) for (let w = 0; w < W - 1; w++) { const a = (j - c0 - 1) * W + w, b = a + W; sd > 0 ? idx.push(a, b, a + 1, b, b + 1, a + 1) : idx.push(a, a + 1, b, b, a + 1, b + 1); }
        }
        const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 4)); g.setIndex(idx); g.computeVertexNormals(); const m = new THREE.Mesh(g, land); m.castShadow = m.receiveShadow = true; scene.add(m);
      }
      // 심기: 물가(부들·연잎·돌) → 가까운 풀 → 덤불 → 먼 나무
      const near = (i) => (path.pts === C.paths[0].pts && i < 40);
      for (let j = 1; j < rows.length - 1; j++) {
        const i = rows[j], q = pts[i], e = ext[j], cave = q.sec === 'cave', beach = BEACH.has(q.sec); if (q.fall) continue; const put = (set, n, d, s, o = {}) => { if (d > e - 0.05) return; const [x, y] = xz(q, sd * (q.hw + d)); plant(set, n, x, y, (d > 0.3 ? topAt(j, d) : q.z - 0.3 + (bh[i] + 0.3) * (d + 0.6) / 0.9) + (o.h || 0), s, o.r, o.sq); };
        if (cave) { if (j % 7 === 0 && e > 3.2) put(P, 'TreeB', 3 + R() * (e - 3), 1.5 + R() * 0.5); continue; }
        if (R() < 0.09) put(P, R() < 0.5 ? 'RockB' : 'RockA', 0.10 + R() * 0.15, 0.34 + R() * 0.28, { h: -0.10 });
        if (!q.fast && !beach && R() < 0.07) put(B, 'Cattail', -0.10, 0.55 + R() * 0.25);
        if (R() < 0.55) put(P, beach ? ['RockC', 'TuftS1', 'TuftS3'][Math.floor(R() * 3)] : ['TuftS1', 'TuftS2', 'TuftS3', 'FlowerS1', 'FlowerS2', 'FlowerS3', 'TuftS1'][Math.floor(R() * 7)], 0.5 + R() * 1.6, 1.0 + R() * 0.7);
        if (R() < 0.11) put(P, beach ? ['RockA', 'Snail', 'RockC'][Math.floor(R() * 3)] : ['BushA', 'BushB', 'BushC', 'Fern', 'GrainPink', 'GrainBlue'][Math.floor(R() * 6)], 0.95 + R() * 1.1, 0.9 + R() * 0.6);
        if (near(i) ? 0 : R() < 0.085 && e > 2.4) put(P, beach ? (R() < 0.5 ? 'PalmA' : 'PalmB') : ['TreeA', 'TreeB', 'TreeC', 'PineA', 'PineB'][Math.floor(R() * 5)], 1.9 + R() * Math.min(1.6, e - 2.2), 1.25 + R() * 0.6);
        if (e > 5 && R() < (beach ? 0.05 : 0.20)) put(P, beach ? 'PalmA' : ['TreeA', 'TreeB', 'PineA', 'TreeC'][Math.floor(R() * 4)], 4.2 + R() * (e - 4.4), 1.7 + R() * 1.0);
        if (q.high && R() < 0.14) put(P, 'RockB', 0.75 + R() * 0.7, 0.8 + R() * 0.8, { h: -0.15 });
      }
    }
  }
  // 연잎: 물살이 느린 곳 물가
  const lilies = []; for (const [pi, a, b] of [[0, 3, 11], [0, C.secRange(0, 'dam')[0] + 2, C.secRange(0, 'dam')[0] + 14], [2, 8, C.paths[2].len * 0.44], [3, C.secRange(3, 'whirl')[0] + 14, C.secRange(3, 'whirl')[1] - 4]]) for (let s = a; s < b; s += 1.3 + R() * 1.6) { const q = C.at(pi, s), sd = R() < 0.5 ? 1 : -1, lat = sd * (q.hw - 0.42), [x, y] = xz(q, lat), m = prop(B, R() < 0.4 ? 'LilyB' : 'LilyA', mat); m.scale.setScalar(0.8 + R() * 0.5); m.position.set(x, q.z + C.surf(pi, s, lat) + 0.045, -y); m.rotation.y = R() * 6; m.castShadow = false; scene.add(m); lilies.push(m); }
  const m4 = new THREE.Matrix4(), qt = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0); for (const { g, list } of slots.values()) { const im = new THREE.InstancedMesh(g, mat, list.length); list.forEach(([x, y, h, s, r, sq], i) => im.setMatrixAt(i, m4.compose(new THREE.Vector3(x, h, -y), qt.setFromAxisAngle(up, r), new THREE.Vector3(s, s * sq, s)))); im.castShadow = im.receiveShadow = true; im.computeBoundingSphere(); scene.add(im); }
  // ---------- 동굴: 안쪽은 지층 줄 바위, 바깥은 풀 덮인 둥근 언덕 ----------
  { const cave = C.paths[1].pts.filter((q) => q.sec === 'cave'), N = 20; for (const out of [0, 1]) { const pos = [], col = [], idx = []; cave.forEach((q, i) => { const t = Math.min(i, cave.length - 1 - i) * 0.25, Rr = q.hw + 0.3 + out * (0.5 + 0.4 * smooth(0, 3, t)), top = (q.hw + 0.3) * 1.1 + 0.8 + out * (0.4 + 0.5 * smooth(0, 3, t)); for (let k = 0; k <= N; k++) { const a = Math.PI * k / N, lump = (blotch(q.s * 0.9 + k * 0.4, k * 0.8, out) - 0.5) * (out ? 0.35 : 0.28), lat = Math.cos(a) * (Rr + lump), h = Math.sin(a) * (top + lump), [x, y] = xz(q, lat), z = q.z - 0.3 + h; pos.push(x, z, -y); const st = Math.sin((z + lump) * 13) > 0.4 ? 1 : 0, c = mixC(ROCK, ROCK2, st * 0.7); if (out) c.lerp(mixC(G1, G2, blotch(x, y, 4)), smooth(0.35, 0.6, h / top)); else c.multiplyScalar(0.9); col.push(c.r, c.g, c.b, out ? 1 : 0.7); } if (i) for (let k = 0; k < N; k++) { const a = (i - 1) * (N + 1) + k, b = a + N + 1; out ? idx.push(a, a + 1, b, b, a + 1, b + 1) : idx.push(a, b, a + 1, b, b + 1, a + 1); } });
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 4)); g.setIndex(idx); g.computeVertexNormals(); const m = new THREE.Mesh(g, land); m.castShadow = !!out; m.receiveShadow = true; scene.add(m); }
    // 입구 테: 울퉁불퉁한 둥근 바위 아치(위는 크림색으로 덮임) + 발치의 바위
    for (const [q, sg] of [[cave[0], 1], [cave.at(-1), -1]]) { const Rr = q.hw + 0.62, top = (q.hw + 0.3) * 1.1 + 1.02, nu = 72, nv = 18, pos = [], col = [], idx = [], fx = q.tx * sg, fy = q.ty * sg;
      for (let u = 0; u <= nu; u++) { const a = -0.12 + (Math.PI + 0.24) * u / nu, r = 0.62 + 0.13 * Math.abs(Math.sin(a * 4.5 + 0.6)) + 0.06 * Math.sin(a * 11 + 2), ca = Math.cos(a), sa = Math.sin(a); for (let v = 0; v <= nv; v++) { const b = v / nv * Math.PI * 2, o = Math.cos(b) * r, f = Math.sin(b) * r * 1.25, lat = ca * (Rr + o), h = sa * (top + o), [x0, y0] = xz(q, lat), x = x0 + fx * (f + 0.3), y = y0 + fy * (f + 0.3), z = q.z - 0.3 + h; pos.push(x, z, -y); const c = mixC(ROCK, CREAM, smooth(0.62, 0.74, sa * Math.max(0, Math.cos(b)) + 0.10 * Math.sin(u * 0.8 + v))); col.push(c.r, c.g, c.b, 1); } if (u) for (let v = 0; v < nv; v++) { const A = (u - 1) * (nv + 1) + v, B2 = A + nv + 1; sg > 0 ? idx.push(A, B2, A + 1, B2, B2 + 1, A + 1) : idx.push(A, A + 1, B2, B2, A + 1, B2 + 1); } }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 4)); g.setIndex(idx); g.computeVertexNormals(); const m = new THREE.Mesh(g, mat); m.castShadow = m.receiveShadow = true; m.name = 'CaveLip'; scene.add(m);
      for (const s2 of [-1, 1]) for (const [d, f, k] of [[1.5, -0.7, 1.5], [2.5, -0.3, 1.1], [1.9, -1.6, 0.8]]) { const lat = s2 * (q.hw + d), [x, y] = xz(q, lat), r = prop(P, 'RockB', mat); r.position.set(x + fx * f, q.z + 0.30, -(y + fy * f)); r.scale.setScalar(k); r.rotation.y = R() * 6; scene.add(r); } } }
  // ---------- 바다 ----------
  const end = C.paths[3].pts.at(-1), sea = makeSea(U, end.z - 0.02); sea.position.x = end.x + end.tx * 60; sea.position.z = -(end.y + end.ty * 60); scene.add(sea);
  // ---------- 빛: 해는 보고 있는 배를 따라다님 ----------
  const sun = new THREE.DirectionalLight('#fff1cf', 2.5), hemi = new THREE.HemisphereLight('#e6eeff', '#e8d6b4', 1.35), fill = new THREE.DirectionalLight('#cfe0f4', 0.35); fill.position.set(4, 5, -5); sun.castShadow = true; sun.shadow.mapSize.setScalar(2048); sun.shadow.radius = 3; sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.03; Object.assign(sun.shadow.camera, { left: -13, right: 13, top: 13, bottom: -13, near: 1, far: 50 }); scene.add(sun, sun.target, hemi, fill); const D = new THREE.Vector3(-0.42, 0.80, 0.42).normalize(), step = 26 / 2048 * 8;
  return { U, B, P, F, mat, mesh, own: () => propMaterial(U), prop: (n, m = mat) => prop(B, n, m), plant: (n, m = mat) => prop(P, n, m), fish: (k) => prop(F, 'Fish' + (k % 3), mat), ROCK: '#a08aa6', WOOD: '#c08a60',
    view(x, y, z) { const q = (v) => Math.round(v / step) * step; sun.target.position.set(q(x), q(y), q(z)); sun.position.copy(sun.target.position).addScaledVector(D, 24); sun.target.updateMatrixWorld(); sun.updateMatrixWorld(); }, update(t) { U.uT.value = t; }, size(w, h) { U.uRes.value.set(w, h); } };
}
