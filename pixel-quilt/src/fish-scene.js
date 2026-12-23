// 물고기 선별 기계 장면(2026-12-23 2판): 바다 위에 떠서 물결 따라 출렁이는 좌대. 바다 = 바다 부품(water/ocean.js). 둥근 소품(props/fish.glb, plants.glb)과 맑은 낮 바다. 기준: 파스텔 구름 섬 영상 + art/reference/fish-raft-gemini-2026-12-20-v3.png
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { makeUniforms } from './camp-scene.js';
import { dayColors } from './raft-scene.js';
import { createOcean, floatOn } from './water/ocean.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { loadProps, propMaterial, prop } from './props.js';
import { rand, plainAO } from './hide-scene.js';
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const SEA_LOOK = { albedo: [0.42, 0.75, 0.73], deep: [0.24, 0.57, 0.60], shore: [0.74, 0.93, 0.87], shallowTint: [0.66, 0.90, 0.85], sss: [0.45, 0.78, 0.73], sky: [0.86, 0.94, 0.95], glint: 0.25, sparkle: 0.5, scattered: 0.05 };
export const TINT = [{ light: '#a9c4e6', mid: '#6f97c8', dark: '#4f74a8' }, { light: '#f0b3a6', mid: '#dd7a6a', dark: '#b85a52' }];
/** 색 하나로 칠한 모양(소품과 같은 재질을 쓰게 점 색을 넣음) */
export function tinted(g, hex, ao = 1) { const k = new THREE.Color(hex), n = g.attributes.position.count, c = new Float32Array(n * 4); for (let i = 0; i < n; i++) c.set([k.r, k.g, k.b, ao], i * 4); g.setAttribute('color', new THREE.BufferAttribute(c, 4)); return g; }
export async function buildFishScene(scene, deck) {
  const U = makeUniforms(), R = rand(11); plainAO(U); dayColors(U); const [F, P] = await Promise.all([loadProps('fish'), loadProps('plants')]), mat = propMaterial(U); 
  const mesh = (g, hex, ao) => { const m = new THREE.Mesh(tinted(g, hex, ao), mat); m.castShadow = m.receiveShadow = true; return m; }, put = (to, G, n, x, y, h = 0, r = 0, s = 1) => { const m = prop(G, n, mat); m.position.set(x, h, -y); m.rotation.y = r; m.scale.setScalar(s); to.add(m); return m; };
  const X = 3.22, Y0 = -1.52, Y1 = 1.52, SEA = -0.27; scene.background = new THREE.Color('#4aa9b4');
  // 바다: 고양이 0.4m 세계에 맞춰 8분의 1 크기
  const sunDir = new THREE.Vector3(-3.6, 8, 3.4).normalize(), ocean = createOcean({ size: 30, step: 0.085, center: [0, -2], y: SEA, scale: 0.125, sea: 'lively', ...SEA_LOOK }); ocean.setSun(sunDir, new THREE.Color('#fff3dc')); ocean.mesh.renderOrder = 5; scene.add(ocean.mesh);
  // 갑판: 널을 엇갈려 깖
  const D = 0.243, n = Math.round((Y1 - Y0) / D), slots = { PlankA: [], PlankB: [] }; for (let j = 0; j < n; j++) { let x = -X + (j % 2 ? 0 : -0.55); while (x < X - 0.1) { const k = R() < 0.6 ? 'PlankA' : 'PlankB', w = k === 'PlankA' ? 1.6 : 1.1, a = Math.max(x, -X), b = Math.min(x + w, X); if (b - a > 0.15) slots[k].push([(a + b) / 2, Y0 + D * (j + 0.5), (b - a - 0.012) / w, 0.92 + R() * 0.16]); x += w; } }
  for (const [k, L] of Object.entries(slots)) { const im = new THREE.InstancedMesh(F[k], mat, L.length), m4 = new THREE.Matrix4(), c = new THREE.Color(); L.forEach(([x, y, s, b], i) => { im.setMatrixAt(i, m4.makeScale(s, 1, 1).setPosition(x, 0, -y)); im.setColorAt(i, c.setScalar(b)); }); im.castShadow = im.receiveShadow = true; deck.add(im); }
  { const u = mesh(new THREE.BoxGeometry(X * 2 - 0.1, 0.02, Y1 - Y0 - 0.1), '#8a5f4a', 0.6); u.position.set(0, -0.075, -(Y0 + Y1) / 2); deck.add(u); }      // 널 사이로 물거품이 비쳐 보이지 않게
  for (let i = 0; i < 5; i++) put(deck, F, 'Barrel', -X + 0.62 + i * (X * 2 - 1.24) / 4, Y0 + 0.06, -0.42, 0, 1.1); for (let i = 0; i < 3; i++) for (const s of [-1, 1]) put(deck, F, 'Barrel', s * (X - 0.04), Y0 + 0.5 + i * 1.0, -0.42, Math.PI / 2, 1.1); for (let i = 0; i < 4; i++) put(deck, F, 'Barrel', -X + 1.1 + i * (X * 2 - 2.2) / 3, Y1 - 0.06, -0.42, 0, 1.1);
  { const L = [[X * 2 - 0.06, Y0 + 0.02], [X * 2 - 0.06, Y1 - 0.02]]; for (const [w, y] of L) { const m = mesh(new RoundedBoxGeometry(w, 0.11, 0.09, 3, 0.03), '#a87653', 0.9); m.position.set(0, -0.13, -y); deck.add(m); } }      // 널 밑의 굵은 가로대
  // 말뚝과 늘어진 밧줄, 모서리에서 바다로 내려간 닻줄, 그물
  const cord = (pts, r = 0.017, to = deck, c = '#ecd6ac') => { const m = mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, r, 8), c); to.add(m); return m; }, hang = (a, b, sag, r) => { const M = a.clone().lerp(b, 0.5); M.y -= sag; return cord([a, a.clone().lerp(M, 0.55).add(V(0, -sag * 0.12, 0)), M, b.clone().lerp(M, 0.55).add(V(0, -sag * 0.12, 0)), b], r); };
  const e = 0.12, masts = [[-X + e, Y0 + e], [-X + e, -0.1], [-X + e, Y1 - e], [X - e, Y1 - e], [X - e, -0.1], [X - e, Y0 + e], [-1.75, Y1 - e], [1.75, Y1 - e]]; masts.forEach(([x, y], i) => put(deck, F, 'Mast', x, y, 0, i, 1)); const top = (i) => V(masts[i][0], 0.33, -masts[i][1]); for (const [a, b, g] of [[0, 1, 0.2], [1, 2, 0.2], [3, 4, 0.2], [4, 5, 0.2], [2, 6, 0.16], [7, 3, 0.16]]) hang(top(a), top(b), g);
  for (const [i, sx, sy] of [[0, -1, -1], [2, -1, 1], [3, 1, 1], [5, 1, -1]]) { const a = top(i); cord([a, a.clone().add(V(sx * 0.16, -0.10, -sy * 0.10)), a.clone().add(V(sx * 0.42, -0.42, -sy * 0.32)), a.clone().add(V(sx * 0.78, -1.1, -sy * 0.62))]); }
  { const gs = [], N = 7, H = 5, at = (u, v) => V(0.72 + u * 0.72, 0.86 - v * 0.80 - 0.22 * Math.sin(u * Math.PI) * (1 - v * 0.4), -(1.36 - 0.10 * Math.sin(v * Math.PI))); for (let k = -H; k <= N; k++) for (const q of [0, 1]) { const pts = []; for (let v = 0; v <= H; v++) { const u = (k + v) / N; if (u >= -0.001 && u <= 1.001) pts.push(at(q ? 1 - u : u, v / H)); } if (pts.length > 1) gs.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), pts.length * 3, 0.0065, 5)); } const m = mesh(mergeGeometries(gs), '#cdb792'); deck.add(m); for (const x of [0.72, 1.44]) { const p = mesh(new THREE.CapsuleGeometry(0.026, 0.86, 4, 10), '#a87653'); p.position.set(x, 0.44, -1.36); deck.add(p); } }
  put(deck, F, 'Stall', 0, 1.18, 0, 0, 0.86); put(deck, F, 'Crate', -2.86, 1.08, 0, 0.2); put(deck, F, 'Crate', -2.58, 1.22, 0, -0.1, 0.8); put(deck, F, 'Crate', 2.86, 1.12, 0, -0.25); const tub = put(deck, F, 'Barrel', 2.36, 1.12, 0.30, 0, 1.0); tub.rotation.z = Math.PI / 2; tub.position.set(2.36 + 0.18, 0.25, -1.12);
  // 물에 뜬 것들: 물결 높이를 읽어 저마다 흔들림. 부표는 갑판에 줄로 묶여 있음
  const floats = [['BuoyBlue', -0.62, Y0 - 0.20, 0, 1.1], ['BuoyRed', -0.36, Y0 - 0.16, 0, 1.1], ['BuoyRed', 1.72, Y0 - 0.18, 0, 1.1], ['BuoyBlue', -X - 0.22, 0.42, 0, 1], ['Dinghy', 2.72, Y0 - 0.46, 0.16, 0.85]].map(([n2, x, y, r, s]) => { const m = put(scene, F, n2, x, y, SEA, r, s); m.userData.yaw = r; if (n2[0] === 'B' && y < 0) { const a = V(x, 0.0, -(Y0 + 0.02)); cord([a.clone().add(V(0, 0.02, -0.06)), a, V(x, -0.09, -(y + 0.02))], 0.012); } return floatOn(ocean, m, { sink: n2 === 'Dinghy' ? 0.0 : 0.10, radius: n2 === 'Dinghy' ? 0.3 : 0.12, follow: 5 }); });
  // 뒤쪽 바위섬
  put(scene, F, 'IsleA', -3.55, 3.15, SEA, 0.25, 1.0); put(scene, F, 'IsleB', 3.55, 3.05, SEA, -0.3, 1.05); for (const [x, y, s, r] of [[-2.35, 2.45, 0.42, 1], [2.45, 2.35, 0.36, 2.4], [-4.3, 1.75, 0.5, 0.2]]) put(scene, P, 'RockA', x, y, SEA - 0.10 * s, r, s);
  const sun = new THREE.DirectionalLight('#fff3d2', 2.5), hemi = new THREE.HemisphereLight('#e9f1ff', '#f0d6b8', 1.35), fill = new THREE.DirectionalLight('#cfe0f4', 0.4); sun.position.set(-3.6, 8, 3.4); fill.position.set(4, 5, 5); sun.castShadow = true; sun.shadow.mapSize.setScalar(navigator.maxTouchPoints > 0 ? 2048 : 4096); sun.shadow.radius = 4; sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.014; Object.assign(sun.shadow.camera, { left: -5, right: 5, top: 4.6, bottom: -4.6, near: 0.5, far: 18 }); scene.add(sun, hemi, fill);
  // 물고기: 가운데를 축으로 구르게 모양을 내려 둠
  const fishG = [0, 1, 2, 9].reduce((o, k) => { const g = F['Fish' + k].clone(), c = [0.048, 0.036, 0.067][k] ?? 0.048; g.translate(0, -c, 0); o[k] = [g, c]; return o; }, {});
  return { U, F, P, mat, mesh, box: (w, h, d, hex, r = 0.02) => mesh(new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2.01, h / 2.01, d / 2.01)), hex), prop: (n2) => prop(F, n2, mat), mirror(g) { const m = g.clone(); m.scale(-1, 1, 1); const N = g.attributes.normal, q = m.attributes.normal; for (let i = 0; i < N.count; i++) q.setXYZ(i, -N.getX(i), N.getY(i), N.getZ(i)); const ix = m.index; for (let i = 0; i < ix.count; i += 3) { const a = ix.getX(i); ix.setX(i, ix.getX(i + 1)); ix.setX(i + 1, a); } return m; }, tuft: (i) => prop(P, 'TuftS' + (1 + (i % 3)), mat),
    fish(kind, colored) { const [g, c] = fishG[colored ? kind : 9], o = new THREE.Group(), m = new THREE.Mesh(g, mat); m.position.y = c; m.castShadow = m.receiveShadow = true; o.add(m); return o; },
    // 좌대가 물결을 타는 양(앞뒤·좌우 네 귀퉁이의 물 높이로): [위아래, x 기울기, z 기울기]
    sway: [0, 0, 0],
    update(t, dt, cam) { U.uT.value = t; ocean.update(dt, cam, new THREE.Vector2(0, 0)); for (const f of floats) f.update(dt); const h = (x, z) => ocean.getHeight(x, z, 2) - SEA, a = h(-2.4, 1.1), b = h(2.4, 1.1), c = h(-2.4, -1.1), d = h(2.4, -1.1), k = 1 - Math.exp(-2.2 * dt), T = [(a + b + c + d) / 4 * 1.15, (a + b - c - d) / 4.4 * 0.85, (b + d - a - c) / 9.6 * 1.5], w = this.sway; for (let i = 0; i < 3; i++) w[i] += (T[i] - w[i]) * k; },
    render(renderer, cam) { renderer.shadowMap.autoUpdate = false; renderer.shadowMap.needsUpdate = true; ocean.render(renderer, scene, cam); }, ocean, sunDir, fit(w, h, dir) { U.uRes.value.set(w, h); U.uOrtho.value = 0; U.uCamDir.value.copy(dir); } };
}
