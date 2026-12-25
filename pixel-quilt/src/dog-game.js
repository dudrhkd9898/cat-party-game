// 개인전 미니게임 "잠든 강아지의 간식" 화면(2026-12-25 첫 판). 규칙 game/dog-rules.js, 뼈대 mini-kit.js.
// 강아지 = 사용자 그림대로 빚은 불독(dozy-dog.js, props/dozy-dog.glb). 굴·덩굴·울타리·그릇·뼈다귀·깡통·방석 = props/den.glb(tools/props/make_den.py, 사용자 그림 art/reference/dog-scene·dog-props-2026-12-25.png). 마당과 풀밭의 물결 경계는 EDGE 표
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { runMini, W } from './mini-kit.js';
import { createDog, dogBot, DOG as D } from './game/dog-rules.js';
import { loadProps, prop } from './props.js';
import { createDozyDog, loadDozyDog } from './dozy-dog.js';
import { tinted } from './fish-scene.js';
import { clamp01, lerp, smooth, turn, hyp, TAU, rng } from './game/mini-util.js';

const SIZE = 0.52, V = (x, y, z) => new THREE.Vector3(x, y, z), C = (h) => new THREE.Color(h), NOSE = V(0, 0, 0);
// 마당 가장자리(그림에서 잰 자리, 앞왼쪽부터 한 바퀴). 안쪽은 흙, 바깥은 도톰한 풀
const EDGE = [[-3.16, 2.7], [-3.17, 2.16], [-3.06, 1.82], [-3.09, 1.39], [-3.27, 0.92], [-3.32, 0.44], [-3.2, -0.03], [-3.05, -0.46], [-3.1, -0.99], [-3.24, -1.44], [-3.0, -1.74], [-2.33, -1.79], [-1.47, -1.87], [-0.74, -1.94], [0.05, -1.81], [0.85, -1.76], [1.51, -1.83], [2.17, -1.92], [2.78, -1.83], [3.12, -1.46], [3.21, -0.99], [3.1, -0.51], [3.03, -0.1], [3.07, 0.35], [3.23, 0.73], [3.31, 1.11], [3.18, 1.42], [3.04, 1.7], [3.05, 2.1], [3.1, 2.7]];
const one = (L) => mergeGeometries(L.map((g) => (g.index ? g.toNonIndexed() : g)));

async function build(K) {
  const { S, scene, cats } = K, [E, P, B, dog] = await Promise.all([loadProps('den'), loadProps('plants'), loadProps('board'), loadDozyDog()]), rand = rng(17);
  K.light({ at: [-4.6, 7.2, 4.4], area: 5.4, sun: 2.6, sky: 1.3, warm: '#ffe6b8' }); scene.background = C('#bfd98a');
  // ───────── 땅: 흙 마당 한 장 + 그 둘레의 도톰한 풀(물결 경계) ─────────
  { const g = new THREE.PlaneGeometry(8, 6, 60, 46).rotateX(-Math.PI / 2), q = g.attributes.position, col = new Float32Array(q.count * 4), DIRT = C('#eed3aa'), WARM = C('#e6c596'), k = new THREE.Color();
    for (let i = 0; i < q.count; i++) { const x = q.getX(i), y = -q.getZ(i); k.copy(DIRT).lerp(WARM, 0.5 + 0.5 * Math.sin(x * 1.3 + y * 1.9)); col.set([k.r, k.g, k.b, 1], i * 4); }
    g.setAttribute('color', new THREE.BufferAttribute(col, 4)); const m = new THREE.Mesh(g, K.mat); m.receiveShadow = true; scene.add(m); }
  { const N = 300, P0 = new THREE.CatmullRomCurve3(EDGE.map(([x, y]) => V(x, y, 0)), true, 'centripetal').getSpacedPoints(N).slice(0, N), R = [[0, -0.01], [-0.004, 0.022], [0.012, 0.046], [0.045, 0.060], [0.10, 0.064], [0.24, 0.062], [0.55, 0.07], [1.1, 0.09], [2.4, 0.12], [6, 0.12], [12, 0.1]], LIP = C('#e2e98e'), GRASS = C('#cfe07f'), DEEP = C('#aecf74'), pos = [], col = [], ix = [], k = new THREE.Color();      // R = [바깥으로, 높이]
    R.forEach(([o, h], r) => P0.forEach((p, i) => { const a = P0[(i + N - 1) % N], b = P0[(i + 1) % N], l = hyp(b.x - a.x, b.y - a.y), f = Math.atan2(p.y - 0.3, p.x), z = smooth((o - 0.2) / 1.2), nx = lerp((b.y - a.y) / l, Math.cos(f), z), ny = lerp(-(b.x - a.x) / l, Math.sin(f), z), x = p.x + nx * o, y = p.y + ny * o, w = 0.5 + 0.5 * Math.sin(x * 1.7 + y * 1.1); pos.push(x, h + (o > 0.5 ? 0.02 * Math.sin(x * 2.1 + y) : 0), -y); k.copy(r < 3 ? GRASS : LIP).lerp(GRASS, smooth((o - 0.04) / 0.2)).lerp(DEEP, smooth((o - 0.7) / 3) * 0.75 + 0.18 * w * smooth(o / 0.6)); col.push(k.r, k.g, k.b, r < 2 ? 0.75 : 1); if (r) { const c = r * N + i, d = r * N + (i + 1) % N; ix.push(c - N, c, d, c - N, d, d - N); } }));
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 4)); g.setIndex(ix); g.computeVertexNormals(); const m = new THREE.Mesh(g, K.mat); m.castShadow = m.receiveShadow = true; scene.add(m); }
  // 굴: 층진 바위 셋 + 흘러내린 풀 + 어두운 속 + 방석. 자리는 모양 안에 들어 있음
  for (const n of ['RockL', 'RockR', 'RockB', 'CapL', 'CapR', 'CapB']) K.put(E, n, 0, 0); { const h = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 20).scale(1.9, 1.75, 0.7).translate(0, 0.1, -3.42), new THREE.MeshBasicMaterial({ color: '#54344f' })); scene.add(h); } K.put(E, 'Cushion', 0, 3.25, { s: 0.98 });
  // 바람: [물체, 흔들림(라디안), 빠르기, 어긋남, 축]. 천천히, 작게
  const wind = [], sway = (m, k, v = 1.1, ax = 'z') => { wind.push([m, k, v, m.position.x * 1.7 + m.position.z, ax]); return m; };
  for (const n of ['VineA', 'VineB', 'VineC', 'VineD', 'VineE']) { const g = E[n].clone(); g.computeBoundingBox(); const b = g.boundingBox, c = V((b.min.x + b.max.x) / 2, b.max.y, b.min.z + 0.06); g.translate(-c.x, -c.y, -c.z); const m = new THREE.Mesh(g, K.mat); m.position.copy(c); m.castShadow = m.receiveShadow = true; scene.add(m); sway(m, n === 'VineA' || n === 'VineB' ? 0.03 : 0.055, 1.2); }
  const LAND = [[P, 'PineA', -4.75, 2.6, 1.1], [P, 'TreeA', 4.85, 2.5, 1.05], [P, 'BushA', -3.78, 1.12, 1], [B, 'BushLime', -2.78, 1.86, 0.92], [P, 'BushC', 3.85, 0.95, 1.05], [P, 'BushB', -3.95, -0.74, 1], [P, 'BushA', 3.98, -0.94, 0.86], [B, 'BushRose', -3.62, -2.0, 0.95], [B, 'BushLime', 3.6, -2.15, 1.05], [P, 'Fern', -4.55, 1.35, 1.2], [P, 'Fern', -4.6, -0.2, 1.15], [P, 'Fern', 4.55, 0.55, 1.25]]; for (const [G, n, x, y, s] of LAND) sway(K.put(G, n, x, y, { r: x * 2.3, s, h: 0.05 }), n === 'Fern' ? 0.03 : 0.010, 0.9);
  for (const [n, x, y, s] of [['RockA', -3.72, 0.18, 0.86], ['RockA', 2.5, 1.86, 0.78], ['RockC', 2.84, 1.68, 0.72], ['RockC', 3.66, 0.17, 0.95], ['RockC', -3.0, 1.62, 0.34]]) K.put(P, n, x, y, { r: x * 3, s, h: n === 'RockC' && s < 0.5 ? 0 : 0.03 });
  for (const [n, x, y] of [['FlowerS1', 3.36, 1.6], ['FlowerS2', 3.56, 1.76], ['FlowerS3', -3.83, -1.3], ['FlowerS1', -3.62, -1.36], ['FlowerS2', -3.5, -1.02], ['FlowerS2', -2.61, -2.05], ['FlowerS3', -0.59, -2.1], ['FlowerS1', 1.39, -2.05], ['FlowerS2', 3.51, -1.36], ['FlowerS3', 3.88, -1.5]]) sway(K.put(B, n, x, y, { r: x * 5, s: 1.25, h: 0.05 }), 0.045, 1.4);
  const tuft = P.TuftB.clone(); { const c = tuft.attributes.color = tuft.attributes.color.clone(), k = new THREE.Color(), L = C('#b5d765'); for (let i = 0; i < c.count; i++) { k.setRGB(c.getX(i), c.getY(i), c.getZ(i)).lerp(L, 0.6); c.setXYZ(i, k.r, k.g, k.b); } }      // 가장자리 풀은 풀밭과 같은 연두
  for (const [x, y, s = 1] of [[-3.49, 2.16, 1.2], [-2.08, 2.12, 1.1], [-1.67, 2.2, 1.2], [-3.4, 0.05], [-3.16, -1.86], [-4.0, -1.05], [-3.6, 0.8], [0.78, -1.9], [2.31, -2.02], [3.43, 2.02, 1.3], [3.14, 1.95, 0.9], [2.1, 2.2, 1.2], [3.36, 1.36, 0.9], [3.78, 0.62], [3.5, -0.02, 0.9], [-4.05, 0.3], [-2.46, -2.05, 0.9], [3.32, -0.6, 0.9], [-1.2, -2.08, 0.9]]) sway(K.put({ t: tuft }, 't', x, y, { r: x * 4, s: 1.05 * s, h: 0.04 }), 0.06, 1.5);
  // 밧줄 울타리(둘씩), 나무 그릇, 모래 속 뼈다귀: 모두 마당 밖
  for (const [x, y, u, v] of [[-3.86, 2.04, -4.28, 1.55], [-4.42, -1.5, -4.06, -2.02], [3.86, 2.06, 4.28, 1.55], [4.42, -1.5, 4.06, -2.02]]) { K.put(E, 'Post', x, y, { h: 0.05 }); K.put(E, 'Post', u, v, { h: 0.05, r: 1 }); const r = K.put(E, 'Rope', x, y, { h: 0.445, r: Math.atan2(v - y, u - x) }), l = hyp(u - x, v - y); r.scale.set(l, 0.9, 1); }
  K.put(E, 'Bowl', -4.36, 0.56, { h: 0.06 }); K.put(E, 'Bone', 3.86, -0.2, { h: 0.05, r: 0.15 });
  // ───────── 풀숲(조용)·자갈밭(시끄러움) ─────────
  const inst = (g, L, f) => { const m = new THREE.InstancedMesh(g, K.mat, L.length), o = new THREE.Object3D(), c = new THREE.Color(); L.forEach((q, i) => { f(o, q, c.setRGB(1, 1, 1)); o.updateMatrix(); m.setMatrixAt(i, o.matrix); m.setColorAt(i, c); }); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; scene.add(m); return m; }, inside = (z, n) => { const L = []; for (let k = 0; L.length < n && k < 4000; k++) { const x = rand.range(-1, 1), y = rand.range(-1, 1); if (x * x + y * y < 0.98 && !L.some((q) => hyp((q[0] - x) * z.a, (q[1] - y) * z.b) < 0.075)) L.push([x, y]); } return L.map(([x, y]) => [z.x + x * z.a, z.y + y * z.b]); };
  const tufts = S.grass.map((z) => { K.decal(z.a * 2.3, z.b * 2.5, (c, w, h) => { const g = c.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2); g.addColorStop(0, '#8fbf5e'); g.addColorStop(0.74, '#8fbf5eee'); g.addColorStop(1, '#8fbf5e00'); c.save(); c.translate(0, h / 2); c.scale(1, h / w); c.translate(0, -w / 2); c.fillStyle = g.constructor && c.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); c.fillStyle.addColorStop(0, '#8fbf5e'); c.fillStyle.addColorStop(0.76, '#8fbf5ee0'); c.fillStyle.addColorStop(1, '#8fbf5e00'); c.fillRect(0, 0, w, w); c.restore(); }, 100).position.copy(W(z.x, z.y, 0.006)); const L = inside(z, Math.round(z.a * z.b * 95)); return { L, m: inst(P.TuftB, L, (o, q) => { o.position.copy(W(q[0], q[1], 0)); o.rotation.y = rand() * 6; o.scale.setScalar(1.25 + rand() * 0.55); }) }; });
  for (const z of S.gravel) { const L = inside(z, Math.round(z.a * z.b * 260)); const g = tinted(new THREE.SphereGeometry(0.052, 10, 7).scale(1, 0.62, 0.85), '#ffffff'), cols = ['#b9b0cf', '#d6cfe2', '#a79bc0', '#c9bfd8']; inst(g, L, (o, q, c) => { o.position.copy(W(q[0], q[1], 0.008)); o.rotation.set(rand(), rand() * 6, rand()); o.scale.setScalar(0.7 + rand() * 0.75); c.set(cols[Math.floor(rand() * 4)]); }); }
  // ───────── 강아지 ─────────
  const dozy = createDozyDog(scene, K.U, dog, { rest: D.PAWS });
  const bubble = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 18), new THREE.MeshPhongMaterial({ color: '#d9f3ff', transparent: true, opacity: 0.55, shininess: 120, specular: '#ffffff', emissive: '#7fb6d8', emissiveIntensity: 0.25, depthWrite: false })); scene.add(bubble);
  // 밟을 자리: 앞발마다 그늘과 빨간 고리
  const paws = [0, 1].map((k) => ({ k, spot: K.decal(D.STOMP_R * 2.2, D.STOMP_R * 2.2, (c, w) => { c.fillStyle = '#5b2f52'; c.globalAlpha = 0.5; c.beginPath(); c.arc(w / 2, w / 2, w * 0.45, 0, 7); c.fill(); }, 120), ring: K.ring(D.STOMP_R - 0.05, D.STOMP_R, '#ff5a4a', 0.95) }));
  // ───────── 소시지·깡통 ─────────
  const sausage = (() => { const L = [[0, -0.112], [0.017, -0.110], [0.019, -0.102], [0.009, -0.094], [0.030, -0.084], [0.047, -0.064], [0.054, -0.034], [0.055, 0]], g = new THREE.LatheGeometry([...L, ...L.slice(0, -1).reverse().map(([r, z]) => [r, -z])].map(([r, z]) => new THREE.Vector2(r, z)), 14).rotateZ(Math.PI / 2); return tinted(g, '#ea5a44'); })();      // 통통하고 양 끝을 묶은 모양
  const link = one([sausage, tinted(new THREE.CapsuleGeometry(0.011, 0.066, 4, 8).rotateZ(Math.PI / 2).translate(0, 0.045, 0.018), '#ff9c84')]), MAX = 260, saus = new THREE.InstancedMesh(link, K.mat, MAX), so = new THREE.Object3D(); saus.castShadow = saus.receiveShadow = true; saus.frustumCulled = false; scene.add(saus);
  const tor = (R, r, y, hex) => tinted(new THREE.TorusGeometry(R, r, 8, 28).rotateX(Math.PI / 2).translate(0, y, 0), hex), tubeY = (R, y0, y1, hex, flip) => { const g = new THREE.CylinderGeometry(R, R, y1 - y0, 28, 1, true).translate(0, (y0 + y1) / 2, 0); if (flip) { g.scale(-1, 1, 1); g.computeVertexNormals(); } return tinted(g, hex); };
  const lid = [new THREE.CylinderGeometry(0.084, 0.084, 0.008, 28), new THREE.TorusGeometry(0.084, 0.0075, 8, 28).rotateX(Math.PI / 2), new THREE.TorusGeometry(0.052, 0.004, 6, 24).rotateX(Math.PI / 2).translate(0, 0.005, 0)].map((g, i) => tinted(g.translate(0, 0, -0.088).rotateX(1.15).translate(0, 0.098, -0.086), i === 1 ? '#c3ced8' : '#dbe3ea'));
  const canG = one([tubeY(0.088, -0.09, -0.066, '#cfd8e0'), tubeY(0.0895, -0.066, 0.066, '#ea5648'), tubeY(0.088, 0.066, 0.09, '#cfd8e0'), tubeY(0.078, -0.06, 0.09, '#a9b4c2', true), tinted(new THREE.CircleGeometry(0.079, 28).rotateX(-Math.PI / 2).translate(0, -0.05, 0), '#8e9aab'), tor(0.085, 0.0085, 0.092, '#dfe6ec'), tor(0.085, 0.0085, -0.09, '#c3ced8'), tor(0.0885, 0.0035, 0.066, '#dfe6ec'), tor(0.0885, 0.0035, -0.066, '#dfe6ec'), ...lid]), cans = S.cans.map(() => { const g = new THREE.Group(), m = new THREE.Mesh(canG, K.mat); m.castShadow = true; g.add(m); scene.add(g); return { g, m }; });
  // 소리 물결(누가 얼마나 시끄러웠는지)·힘 모으는 고리·발밑 고리
  const waves = Array.from({ length: 18 }, () => ({ m: K.ring(0.86, 1, '#ffffff', 0), t: 9, k: 0 })); let wn = 0; const wave = (x, y, k, c = '#ffffff') => { const w = waves[wn = (wn + 1) % waves.length]; w.t = 0; w.k = k; w.m.position.copy(W(x, y, 0.02)); w.m.material.color.set(c); }; const step = {}, tug = {};
  const rings = Object.fromEntries(S.players.map((p) => [p.kind, K.ring(0.15, 0.19, K.LOOK[p.kind].color, 0.95)])); for (const p of S.players) { const m = new THREE.Mesh(new THREE.RingGeometry(0.2, 0.26, 36, 1, Math.PI / 2, -TAU), new THREE.MeshBasicMaterial({ color: '#ff8a5a', transparent: true, depthWrite: false, side: THREE.DoubleSide })); m.rotation.x = -Math.PI / 2; m.renderOrder = 7; scene.add(m); tug[p.kind] = m; }
  const bar = K.gauge('speaker');
  const G = S.dog, who = (k) => S.players.find((p) => p.kind === k), at = (p, h = SIZE * 1.1) => W(p.x, p.y, h); let bub = 0;

  function draw(dt) {
    if (S.t > 2) K.tip('ground', 'speaker', '풀숲은 조용하고 자갈은 시끄러워요', '#6fae5a');
    const t = S.t, T = K.t, wide = K.asp > 1.15; if (wide) K.frame({ w: 7.4, h: 5.0, cy: 1.25, z: 0.25, pitch: 44 }); else K.frame({ w: 6.4, h: 5.2, cy: 0.62, z: 0.3, pitch: 48 });
    // 소음 게이지
    const N = G.mode === 'sleep' ? S.noise : 1, hot = N > 0.75; bar.set(N, N < 0.5 ? '#7fce7a' : N < 0.75 ? '#ffc94a' : '#ff6a52', { hot, dim: S.snore });
    // 강아지: 움직임은 dozy-dog.js. 여기서는 콧방울과 밟을 자리
    const awake = G.mode === 'hunt' || G.mode === 'aim', gu = t - G.t0; dozy.update(dt, T, { mode: G.mode, u: gu, snore: S.snore ? clamp01(1 - S.snT / D.SNORE) : -1, paws: S.paws, D });
    bub += (((S.snore ? 0.13 + 0.30 * smooth(1 - S.snT / D.SNORE) : G.mode === 'sleep' ? 0.07 : 0)) - bub) * Math.min(1, dt * (S.snore ? 9 : 16)); bubble.visible = bub > 0.02; bubble.scale.set(bub, bub * (1 + 0.05 * Math.sin(T * 3)), bub); dozy.nose.getWorldPosition(bubble.position); bubble.position.add(NOSE.set(0.05 + bub * 0.5, bub * 0.35, bub * 0.7));
    for (const w of paws) { const q = S.paws.find((o) => o.k === w.k); w.spot.visible = w.ring.visible = !!q && awake; if (!w.spot.visible) continue; const aim = G.mode === 'aim', s = aim ? 1 : 0.62 + 0.38 * smooth(gu / 0.6); w.spot.position.copy(W(q.x, q.y, 0.014)); w.spot.scale.setScalar(s); w.ring.position.copy(W(q.x, q.y, 0.018)); w.ring.scale.setScalar(s); w.ring.material.opacity = aim ? 0.6 + 0.4 * Math.sin(gu / D.AIM * TAU * 2) : 0.75; }
    // 소시지: 땅에 놓인 것 + 꼬리 뒤에 끌려오는 줄
    let n = 0; const put = (x, y, h, a, tilt = 0, s = 1) => { if (n >= MAX) return; so.position.copy(W(x, y, h)); so.rotation.set(0, a, tilt, 'YXZ'); so.scale.setScalar(s); so.updateMatrix(); saus.setMatrixAt(n++, so.matrix); };
    for (const s of S.snacks) { const u = clamp01((t - s.t) / 0.4); if (t < s.t) continue; const x = lerp(s.ox, s.x, u), y = lerp(s.oy, s.y, u), h = 0.05 + (u < 1 ? 0.75 * Math.sin(u * Math.PI) : 0.018 * Math.max(0, Math.sin(T * 4 + s.id))), a = s.id * 2.4 + u * 6; for (let i = 0; i < s.v; i++) { const o = (i - (s.v - 1) / 2) * 0.115; put(x - Math.sin(a) * o, y + Math.cos(a) * o, h + (i % 2) * 0.012, a, 0, 1.12); } }
    for (const p of S.players) { let ax = p.x - Math.cos(p.face) * 0.13, ay = p.y - Math.sin(p.face) * 0.13; const big = 1 + Math.min(0.4, Math.max(0, p.links - D.NODES) * 0.014), up = 0; p.rope.forEach((r, i) => { const a = Math.atan2(r.y - ay, r.x - ax), k = Math.max(0, 1 - i / 5), hop = 0.055 + (0.14 + up) * k * k + 0.014 * Math.sin(T * 10 + i * 1.3) * Math.min(1, (p.v || 0) * 2); put((ax + r.x) / 2, (ay + r.y) / 2, hop, a, 0, big); ax = r.x; ay = r.y; }); }
    saus.count = n; saus.instanceMatrix.needsUpdate = true;
    // 고양이
    for (const p of S.players) {
      const c = cats[p.kind], u = t - p.t0, ch = p.ch != null ? t - p.ch : 0, pw = ch >= D.FULL ? 1 : clamp01(ch / D.FULL); let x = p.x, y = p.y, h = 0, mix = null, tilt = 0, sy = 1, sx = 1;
      if (p.st === 'punch') mix = [['Punch_Cross', Math.min(u, 0.34), 1]]; if (p.st === 'fly') { mix = [['Hit_Knockback', Math.min(u, 0.4), 1]]; h = 0.45 * Math.sin(clamp01(u / D.FLY) * Math.PI); } if (p.st === 'lie') mix = [['Hit_Knockback', 0.5, 1]]; if (p.st === 'rise') mix = [['LayToIdle', u, 1]];
      if (p.st === 'stag') mix = [['Wobble', u, 1]];
      if (ch > 0.12) { x += 0.012 * pw * Math.sin(T * 70); sy = 1 - 0.13 * pw; sx = 1 + 0.09 * pw; if ((p.v || 0) < 0.15) mix = [['Punch_Cross', 0.05, 1]]; }      // 몸을 움츠리며 힘을 모음
      if (p.st === 'flat') { const z = clamp01((u - D.FLAT + 0.28) / 0.28), sp = u < 0.1 ? 0 : z; sy = lerp(0.1, 1, sp) + (z > 0 && z < 1 ? 0.35 * Math.sin(z * Math.PI) : 0); sx = lerp(1.5, 1, sp); mix = [['Idle_Loop', 0, 1]]; h = z > 0 ? 0.28 * Math.sin(z * Math.PI) : 0; }
      const f = p.face;
      const F0 = c.yaw ?? f; K.pose(p.kind, x, y, h, F0 + turn(F0, f) * Math.min(1, dt * 15), dt, mix, 0.8); c.g.scale.set(sx, sy, sx); c.g.rotation.z = tilt; if (p.safe > t && !mix && Math.sin(T * 26) > 0.4) c.g.visible = false; else c.g.visible = true;
      K.dizzy(p.kind, p.st === 'lie' ? 0.9 : p.st === 'rise' ? 0.9 * (1 - u / D.RISE) : 0); const r = rings[p.kind]; r.position.copy(W(p.x, p.y, 0.012)); const g = tug[p.kind]; g.visible = ch > 0.12; if (g.visible) { g.position.copy(W(p.x, p.y, 0.02)); g.geometry.setDrawRange(0, Math.round(pw * 36) * 6); g.material.color.set(ch >= D.FULL ? '#ff5a3c' : ch >= D.CHARGE ? '#ff9d43' : '#ffe27a'); g.scale.setScalar(1 + (ch >= D.FULL ? 0.12 * Math.abs(Math.sin(T * 16)) : 0)); }
      // 시끄럽게 달리면 발소리 물결
      if (dt && p.st === 'run' && (p.v || 0) > D.SNEAK * 1.12) { step[p.kind] = (step[p.kind] || 0) + p.v * dt; if (step[p.kind] > 0.62) { step[p.kind] = 0; const q = K.G.terrain(p.x, p.y); if (q > 0.5) wave(p.x, p.y, q > 1 ? 0.55 : 0.24, q > 1 ? '#ff9a6a' : '#ffffff'); K.bits.add(W(p.x, p.y, 0.03), q > 1 ? 5 : 2, { c: q < 1 ? '#a9d07a' : q > 1 ? '#cfc6de' : '#e6cfa6', v: 0.45, up: q > 1 ? 1 : 0.5, s: 0.03, d: 0.4 }); } }
    }
    for (const w of waves) { w.t += dt; const u = w.t / 0.5; w.m.visible = u < 1; if (u < 1) { w.m.scale.setScalar(0.12 + w.k * (1 - (1 - u) ** 2)); w.m.material.opacity = 0.7 * (1 - u); } }
    S.cans.forEach((c, i) => { const q = cans[i], roll = c.go; q.g.position.copy(W(c.x, c.y, roll ? 0.09 : 0.095)); q.g.rotation.y = roll ? Math.atan2(c.vy, c.vx) + Math.PI / 2 : q.g.rotation.y; q.m.rotation.set(0, roll ? -c.r : 0.4, roll ? Math.PI / 2 : 0); });
    for (const [m, k, v, o, ax] of wind) m.rotation[ax] = k * (Math.sin(T * v + o) + 0.35 * Math.sin(T * v * 2.3 + o * 1.7)); tufts.forEach((q, i) => { q.m.rotation.z = 0.012 * Math.sin(T * 1.9 + i); });
  }
  // 말판의 시연 장면(mini-scenes.js): 첫 고양이가 주인공, 나머지는 멀리 서 있음
  const me = S.players[0], foe = S.players[1], calm = () => { Object.assign(G, { mode: 'sleep', t0: S.t }); S.paws = []; S.noise = 0; S.snore = false; S.snT = 9; }, stand = (p, x, y, face, n = 0) => { Object.assign(p, { x, y, face, vx: 0, vy: 0, st: 'run', ch: null, cd: 0, safe: 0, loud: 0, links: n, rope: [] }); },
    stage = (n, m) => { calm(); stand(me, -0.9, -0.2, 0, n); stand(foe, 0.0, -0.2, Math.PI, m); stand(S.players[2], -2.7, -1.5, 1, 2); stand(S.players[3], 2.7, -1.5, 2, 2); }, to = (x, y, k = 1) => { const dx = x - me.x, dy = y - me.y, d = hyp(dx, dy) || 1; return { x: dx / d * k, y: dy / d * k }; }, only = (f) => (k) => (k === me.kind ? { x: 0, y: 0, act: false, hold: false, ...f() } : { x: 0, y: 0, act: false, hold: false }); let t0 = 0;
  const scenes = (on) => [
    { s: '소시지를 주우면 꼬리에 이어져요', set: () => { stage(3, 0); S.snacks.length = 0; [0.1, 0.55, 1.0].forEach((x, i) => S.snacks.push({ id: S.nid++, x, y: 0.1 - i * 0.12, v: 1, ox: x, oy: 0, t: S.t - 1 })); stand(foe, 2.6, 0.4, 2, 1); }, see: (e) => e.type === 'pick' && me.links > 4 && on(() => at(me, 0.3)), input: only(() => (S.snacks[0] ? to(S.snacks[0].x, S.snacks[0].y) : {})) },
    { s: '꾹 눌렀다 떼면 더 세게 때려요', set: () => { stage(2, 7); t0 = S.t; }, see: (e) => e.type === 'slap' && on(() => at(foe, 0.3)), input: only(() => { const u = S.t - t0; return { ...(hyp(foe.x - me.x, foe.y - me.y) > 0.42 ? to(foe.x, foe.y, 0.55) : {}), hold: u > 0.3 && u < 1.6, act: u > 0.3 && u < 0.4 }; }) },
    { s: '시끄러우면 강아지가 깨요', set: () => { stage(4, 4); stand(foe, 2.6, 0.2, 2, 4); S.noise = 0.9; t0 = S.t; }, now: () => G.mode === 'wake' && S.t - G.t0 > 1.35 && on(V(0, 1.75, -1.6)), input: only(() => { if (G.mode === 'sleep') S.noise = Math.min(1, S.noise + 0.0012); return to(1.8, -0.6); }) },
    { s: '밟히면 소시지를 흘려요', set: () => { stage(9, 2); stand(foe, 2.6, -0.4, 2, 2); me.loud = 9; Object.assign(G, { mode: 'hunt', t0: S.t, end: S.t + 1.1 }); S.paws = [{ k: 0, x: -1.5, y: 1.0, who: me.kind, down: 0 }]; }, see: (e) => e.type === 'flat' && on(() => at(me, 0.2)), input: only(() => ({})) },
    { s: '코를 고는 동안은 시끄러워도 괜찮아요', set: () => { stage(3, 3); stand(foe, 2.6, -0.4, 2, 3); S.noise = 0.4; S.snore = true; S.snT = D.SNORE; }, now: (t) => t > 1.0 && on(V(0, 1.2, -1.6)), input: only(() => to(1.8, -0.6)) },
  ];
  return {
    scenes, draw, hud: (p) => ({ num: p.score, alive: p.st !== 'flat' }), holder: () => null,
    on(e) {
      const p = e.who && typeof e.who === 'string' ? who(e.who) : null, col = p && K.LOOK[p.kind].color;
      if (e.type === 'pick') { K.fx.pop(W(e.x, e.y, 0.1), 5, 0.5, { c: ['#ffd9b8', '#fff3b0'], s: 0.03 }); K.pop(at(p, 0.7), `+${e.v}${K.icon('sausage')}`, e.v > 2 ? '#ffe27a' : '#fff'); wave(e.x, e.y, 0.16); K.buzz(e.who, 15); }
      if (e.type === 'charge') { K.buzz(e.who, 15 * e.k); K.bits.add(at(p, 0.25), 4, { c: e.k > 2 ? '#ff8a5a' : '#ffd25a', v: 0.6, up: 0.9, s: 0.03, d: 0.3, star: true }); }
      if (e.type === 'punch') K.dash(e.who, { k: 0.45 + 0.28 * e.pw, wind: 0.05, ghosts: 2 + e.pw });
      if (e.type === 'slap') { const k = e.pw; K.hit(e.to, { dir: Math.atan2(e.y - p.y, e.x - p.x), k: 0.6 + 0.25 * k }); K.bits.add(W(e.x, e.y, 0.3), 5 + k * 5, { c: '#fff3b0', v: 0.9 + 0.35 * k, up: 0.8 + 0.2 * k, s: 0.035 + 0.008 * k, d: 0.42, star: true }); wave(e.x, e.y, 0.35 + 0.3 * k, '#ffd25a'); K.shake(0.25 + 0.4 * (k - 1)); if (e.n) K.pop(at(who(e.to), 0.72), `-${e.n}${K.icon('sausage')}`, '#ffb3a8'); K.feel(e.to, 'wow', 0.8, true); K.feel(e.who, 'smug', 1.2); K.buzz(e.to, 50 * k); }
      if (e.type === 'land') { wave(e.x, e.y, 0.35 + e.k * 6, e.k > 0.09 ? '#ff8a5a' : '#ffffff'); K.bits.add(W(e.x, e.y, 0.05), 8, { c: '#e6cfa6', v: 0.9, up: 0.9, s: 0.045 }); if (e.k > 0.09) K.shake(0.7); }
      if (e.type === 'kick') { K.bits.add(W(e.x, e.y, 0.1), 5, { c: '#ffffff', v: 0.9, up: 0.7, s: 0.03 }); } if (e.type === 'clang') { wave(e.x, e.y, 1.05, '#ffd25a'); K.bits.add(W(e.x, e.y, 0.2), 8, { c: '#fff3b0', v: 1.1, up: 1.2, s: 0.04, star: true }); if (e.who) K.feel(e.who, 'fluster', 1); }
      if (e.type === 'bump') { wave(e.x, e.y, 0.32); K.bits.add(W(e.x, e.y, 0.25), 3, { c: '#ffffff', v: 0.6, up: 0.6, s: 0.025, d: 0.3 }); }
      if (e.type === 'hush') { K.bits.add(bubble.position.clone(), 6, { c: '#d9f3ff', v: 0.6, up: 0.5, s: 0.03, d: 0.35 }); } if (e.type === 'wake') { K.pop(V(0, 2.0, -1.6), K.icon('eye'), '#ff9a86'); for (const o of S.players) K.feel(o.kind, 'fluster', 1.4); K.shake(0.5); }
      if (e.type === 'stomp') { K.fx.puff(W(e.x, e.y, 0.05), 14, 1.5, { k: 1.4 }); K.fx.stones(W(e.x, e.y, 0.05), 10, 1.1, { k: 1.1 }); K.shake(2.4); K.bits.add(W(e.x, e.y, 0.08), 26, { c: '#e9d2a8', v: 2.3, up: 1.5, s: 0.07, d: 0.7 }); wave(e.x, e.y, 1.5); for (const o of S.players) K.buzz(o.kind, e.hit.includes(o.kind) ? 300 : 60); }
      if (e.type === 'flat' && e.lost) K.pop(at(p, 0.6), `-${e.lost}${K.icon('sausage')}`, '#ffb3a8'); if (e.type === 'pop') { K.bits.add(at(p, 0.1), 8, { c: '#ffffff', v: 0.7, up: 1.2, s: 0.035 }); K.feel(e.who, 'fluster', 1); }
    },
  };
}
export const runDogGame = (o) => runMini(o, { game: 'dog', size: SIZE, rules: createDog, bot: dogBot, pad: 'stick', build, buttons: (p, S) => [{ mode: 'hit', hold: true, i: 'paw', left: Math.max(0, p.cd - S.t), of: D.CD, hot: p.ch != null && S.t - p.ch >= D.CHARGE }] });
