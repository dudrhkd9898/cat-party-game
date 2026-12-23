// 물고기 선별 기계 장면(2026-12-23): 바다 위 좌대. 둥근 소품(props/fish.glb, plants.glb)과 맑은 낮 바다. 기준: 파스텔 구름 섬 영상 + art/reference/fish-raft-gemini-2026-12-20-v3.png
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { makeUniforms } from './camp-scene.js';
import { dayColors } from './raft-scene.js';
import { makeSea } from './clay-look.js';
import { loadProps, propMaterial, prop } from './props.js';
import { rand, plainAO } from './hide-scene.js';
const V = (x, y, z) => new THREE.Vector3(x, y, z);
export const TINT = [{ light: '#a9c4e6', mid: '#6f97c8', dark: '#4f74a8' }, { light: '#f0b3a6', mid: '#dd7a6a', dark: '#b85a52' }];
/** 색 하나로 칠한 모양(소품과 같은 재질을 쓰게 점 색을 넣음) */
export function tinted(g, hex, ao = 1) { const k = new THREE.Color(hex), n = g.attributes.position.count, c = new Float32Array(n * 4); for (let i = 0; i < n; i++) c.set([k.r, k.g, k.b, ao], i * 4); g.setAttribute('color', new THREE.BufferAttribute(c, 4)); return g; }
export async function buildFishScene(scene, deck) {
  const U = makeUniforms(), R = rand(11); plainAO(U); dayColors(U); const [F, P] = await Promise.all([loadProps('fish'), loadProps('plants')]), mat = propMaterial(U); U.uHorizon.value = 1.35; U.uShore.value = U.uAoMap.value; U.uShoreMax.value = 2;
  const mesh = (g, hex, ao) => { const m = new THREE.Mesh(tinted(g, hex, ao), mat); m.castShadow = m.receiveShadow = true; return m; }, put = (to, G, n, x, y, h = 0, r = 0, s = 1) => { const m = prop(G, n, mat); m.position.set(x, h, -y); m.rotation.y = r; m.scale.setScalar(s); to.add(m); return m; };
  const X = 3.55, Y0 = -1.78, Y1 = 1.62, SEA = -0.24; scene.background = new THREE.Color('#5fc3c4'); scene.add(makeSea(U, SEA)); U.uRaft.value.set(-X, Y0, X, Y1);
  // 갑판: 널을 엇갈려 깖
  const D = 0.243, n = Math.round((Y1 - Y0) / D), slots = { PlankA: [], PlankB: [] }; for (let j = 0; j < n; j++) { let x = -X + (j % 2 ? 0 : -0.55); while (x < X - 0.1) { const k = R() < 0.6 ? 'PlankA' : 'PlankB', w = k === 'PlankA' ? 1.6 : 1.1, a = Math.max(x, -X), b = Math.min(x + w, X); if (b - a > 0.15) slots[k].push([(a + b) / 2, Y0 + D * (j + 0.5), (b - a - 0.012) / w, 0.92 + R() * 0.16]); x += w; } }
  for (const [k, L] of Object.entries(slots)) { const im = new THREE.InstancedMesh(F[k], mat, L.length), m4 = new THREE.Matrix4(), c = new THREE.Color(); L.forEach(([x, y, s, b], i) => { im.setMatrixAt(i, m4.makeScale(s, 1, 1).setPosition(x, 0, -y)); im.setColorAt(i, c.setScalar(b)); }); im.castShadow = im.receiveShadow = true; deck.add(im); }
  { const u = mesh(new THREE.BoxGeometry(X * 2 - 0.1, 0.02, Y1 - Y0 - 0.1), '#8a5f4a', 0.6); u.position.set(0, -0.075, -(Y0 + Y1) / 2); deck.add(u); }      // 널 사이로 물거품이 비쳐 보이지 않게
  for (let i = 0; i < 6; i++) put(deck, F, 'Barrel', -X + 0.62 + i * (X * 2 - 1.24) / 5, Y0 + 0.02, -0.44, 0, 1.05); for (let i = 0; i < 3; i++) for (const s of [-1, 1]) put(deck, F, 'Barrel', s * (X - 0.02), Y0 + 0.6 + i * 1.1, -0.44, Math.PI / 2, 1.05);
  // 말뚝과 늘어진 밧줄
  const masts = [[-X + 0.1, Y0 + 0.12], [-X + 0.1, -0.35], [-X + 0.1, Y1 - 0.12], [X - 0.1, Y1 - 0.12], [X - 0.1, -0.35], [X - 0.1, Y0 + 0.12]]; masts.forEach(([x, y], i) => put(deck, F, 'Mast', x, y, 0, i, 1));
  const rope = (a, b, sag) => { const A = V(a[0], 0.33, -a[1]), B = V(b[0], 0.33, -b[1]), M = A.clone().lerp(B, 0.5); M.y -= sag; deck.add(mesh(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(A, M, B), 20, 0.017, 8), '#ecd6ac')); }; rope(masts[0], masts[1], 0.32); rope(masts[1], masts[2], 0.36); rope(masts[3], masts[4], 0.36); rope(masts[4], masts[5], 0.32);
  put(deck, F, 'Stall', 0, 1.24, 0, 0, 0.92); put(deck, F, 'Crate', -3.12, 1.12, 0, 0.2); put(deck, F, 'Crate', -2.84, 1.32, 0, -0.1, 0.8); put(deck, F, 'Crate', 3.10, 1.18, 0, -0.25); put(deck, F, 'Barrel', 2.72, 1.34, 0, 0.3, 0.9);
  const floats = [put(scene, F, 'BuoyBlue', -0.35, Y0 - 0.22, SEA - 0.06), put(scene, F, 'BuoyRed', 0.02, Y0 - 0.17, SEA - 0.06), put(scene, F, 'BuoyRed', -3.0, Y0 - 0.2, SEA - 0.06), put(scene, F, 'Dinghy', 2.75, Y0 - 0.42, SEA - 0.05, 0.12, 0.85)];
  put(scene, P, 'RockB', -3.3, 2.5, SEA - 0.1, 0.4, 1.3); put(scene, P, 'RockB', -2.3, 2.65, SEA - 0.1, 2, 0.8); put(scene, P, 'RockB', 3.2, 2.55, SEA - 0.1, 1.4, 1.2); put(scene, P, 'RockA', 2.2, 2.6, SEA - 0.1, 1, 0.9);
  const sun = new THREE.DirectionalLight('#fff3d2', 2.5), hemi = new THREE.HemisphereLight('#e9f1ff', '#f0d6b8', 1.35), fill = new THREE.DirectionalLight('#cfe0f4', 0.4); sun.position.set(-3.6, 8, 3.4); fill.position.set(4, 5, 5); sun.castShadow = true; sun.shadow.mapSize.setScalar(navigator.maxTouchPoints > 0 ? 2048 : 4096); sun.shadow.radius = 4; sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.014; Object.assign(sun.shadow.camera, { left: -4.6, right: 4.6, top: 4.4, bottom: -4.4, near: 0.5, far: 18 }); scene.add(sun, hemi, fill);
  // 물고기: 가운데를 축으로 구르게 모양을 내려 둠
  const fishG = [0, 1, 2, 9].reduce((o, k) => { const g = F['Fish' + k].clone(), c = [0.048, 0.036, 0.067][k] ?? 0.048; g.translate(0, -c, 0); o[k] = [g, c]; return o; }, {});
  return { U, F, P, mat, mesh, box: (w, h, d, hex, r = 0.02) => mesh(new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2.01, h / 2.01, d / 2.01)), hex), prop: (n2) => prop(F, n2, mat), tuft: (i) => prop(P, 'TuftS' + (1 + (i % 3)), mat),
    fish(kind, colored) { const [g, c] = fishG[colored ? kind : 9], o = new THREE.Group(), m = new THREE.Mesh(g, mat); m.position.y = c; m.castShadow = m.receiveShadow = true; o.add(m); return o; },
    update(t) { U.uT.value = t; floats.forEach((f, i) => { f.position.y = SEA - 0.055 + 0.018 * Math.sin(t * 1.3 + i * 1.7); f.rotation.z = 0.05 * Math.sin(t * 1.1 + i); f.rotation.x = 0.04 * Math.cos(t * 0.9 + i * 2); }); }, fit(w, h, dir) { U.uRes.value.set(w, h); U.uOrtho.value = 1; U.uCamDir.value.copy(dir); } };
}
