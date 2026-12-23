// 덤불 숨바꼭질 장면(2026-12-23, 덤불 칸 판): 둥근 소품(props/hide.glb, plants.glb)으로 마당을 꾸밈. 규칙의 칸 자리는 그대로, 둘레의 돌 테두리·울타리·나무·풀은 보이기만 함.
// 기준: 파스텔 구름 섬 영상(부푼 덩어리, 부드럽게 번지는 바닥색), 배치는 맵 그림 art/reference/minigame-maps/hide-*-gemini-2026-12-19.png
import * as THREE from 'three';
import { makeUniforms } from './camp-scene.js';
import { clayMaterial } from './clay-look.js';
import { loadProps, propMaterial, prop } from './props.js';
export const rand = (s) => () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** 부드러운 얼룩 0~1 */
export const blotch = (x, y, s = 0) => 0.5 + 0.25 * (Math.sin(x * 1.7 + s) * Math.cos(y * 2.1 - s * 1.3) + Math.sin(x * 3.1 - y * 2.3 + s * 2.1) * 0.6 + Math.cos(x * 0.8 + y * 1.4 + s) * 0.7);
/** 색이 부드럽게 번지는 바닥. col(x, y) → THREE.Color, h(x, y) → 높이 */
export function ground(U, x0, y0, x1, y1, step, col, h = () => 0) {
  const nx = Math.round((x1 - x0) / step), ny = Math.round((y1 - y0) / step), g = new THREE.PlaneGeometry(x1 - x0, y1 - y0, nx, ny).rotateX(-Math.PI / 2).translate((x0 + x1) / 2, 0, -(y0 + y1) / 2), P = g.attributes.position, c = new Float32Array(P.count * 4);
  for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = -P.getZ(i), k = col(x, y); c.set([k.r, k.g, k.b, 1], i * 4); P.setY(i, h(x, y)); } g.setAttribute('color', new THREE.BufferAttribute(c, 4)); g.computeVertexNormals(); const m = new THREE.Mesh(g, clayMaterial('plain', U)); m.receiveShadow = true; return m;
}
export const plainAO = (U) => { const t = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); t.needsUpdate = true; U.uAoMap.value = t; };
const C = (h) => new THREE.Color(h), mixC = (a, b, t) => a.clone().lerp(b, t);
/** 시간대 빛: 해·하늘·땅에서 되비치는 색과 세기 */
export const TIMES = { day: { sun: C('#fff2cf'), sunK: 2.5, sky: C('#efeaff'), low: C('#ead9b0'), amb: 1.35, bg: C('#a8c98c') }, sunset: { sun: C('#ffc07a'), sunK: 2.2, sky: C('#f3c9d4'), low: C('#e8b98c'), amb: 1.12, bg: C('#b9a86f') }, night: { sun: C('#8fa4f0'), sunK: 0.16, sky: C('#7d8ce0'), low: C('#4a4a80'), amb: 0.26, bg: C('#1c2447') } };
export async function buildHideScene(scene, L, seed = 1) {
  const U = makeUniforms(), R = rand(seed * 977 + 5); plainAO(U); const [H, P] = await Promise.all([loadProps('hide'), loadProps('plants')]), mat = propMaterial(U), put = (G, n, x, y, o = {}) => { const m = prop(G, n, mat); m.position.set(x, o.h || 0, -y); m.rotation.y = o.r ?? R() * 6.283; m.scale.setScalar(o.s || 1); scene.add(m); return m; };
  const hx = L.W / 2, hy = L.H / 2, dirt = C('#e2bd8a'), dirt2 = C('#d3a673'), grass = C('#a9bd72'), grass2 = C('#8fae6c');
  scene.add(ground(U, -6, -4.6, 6, 5, 0.075, (x, y) => { const d = Math.max(Math.abs(x) - hx, Math.abs(y) - hy) + (blotch(x * 1.4, y * 1.4, 2) - 0.5) * 0.22; return mixC(mixC(dirt, dirt2, smooth(0.45, 0.85, blotch(x * 2, y * 2, 5))), mixC(grass, grass2, smooth(0.3, 0.8, blotch(x, y, 9))), smooth(0.02, 0.2, d)); }));
  // 돌 테두리: 한 바퀴. 앞 가운데는 비워 길을 냄
  const bx = hx + 0.34, by = hy + 0.30, E = ['EdgeA', 'EdgeB', 'EdgeC'];
  for (const [ax, ay, dx, dy, len] of [[-bx, by, 1, 0, bx * 2], [-bx, -by, 1, 0, bx * 2], [-bx, -by, 0, 1, by * 2], [bx, -by, 0, 1, by * 2]]) for (let s = 0.2; s < len - 0.1;) { const n = E[Math.floor(R() * 3)], w = P[n].boundingBox.max.x * 2 * 0.86, x = ax + dx * (s + w / 2), y = ay + dy * (s + w / 2); if (!(ay < 0 && dx && Math.abs(x) < 0.5)) put(P, n, x, y, { r: dx ? (R() - 0.5) * 0.12 : Math.PI / 2 + (R() - 0.5) * 0.12, s: 0.86, h: -0.015 }); s += w + 0.03; }
  for (const [x, y, r] of [[-bx - 0.02, by + 0.02, 0], [bx + 0.02, by + 0.02, 0]]) { put(H, 'Fence', x - Math.sign(x) * 0.42, y + 0.16, { r, s: 0.9 }); put(H, 'Fence', x + Math.sign(x) * 0.12, y - 0.36, { r: Math.PI / 2, s: 0.9 }); }
  // 뒤와 옆: 나무·고사리·바위·덤불
  for (const [n, x, y, s] of [['TreeA', -2.55, by + 0.75, 0.8], ['TreeB', -0.95, by + 0.95, 0.72], ['TreeC', 0.75, by + 0.78, 0.85], ['TreeA', 2.35, by + 0.85, 0.78], ['TreeB', -4.0, 0.9, 0.8], ['TreeC', 4.0, 0.6, 0.9], ['BushB', -1.75, by + 0.42, 0.8], ['BushC', 1.6, by + 0.40, 0.85], ['RockB', 0.0, by + 0.5, 0.55], ['Fern', -0.5, by + 0.32, 0.8], ['Fern', 2.85, by + 0.28, 0.8], ['RockB', -bx - 0.62, -0.6, 0.55], ['BushA', -bx - 0.5, 0.35, 0.8], ['BushC', bx + 0.52, -0.35, 0.8], ['RockA', bx + 0.55, 0.9, 0.7], ['Fern', bx + 0.45, -1.15, 0.8], ['Fern', -bx - 0.42, -1.35, 0.8], ['BushB', -1.9, -by - 0.42, 0.62], ['BushA', 2.0, -by - 0.40, 0.7], ['Snail', 1.25, -by - 0.36, 0.8], ['GrainBlue', 0.95, -by - 0.26, 1], ['GrainPink', -1.2, -by - 0.28, 1], ['GrainBlue', -1.05, by + 0.3, 1], ['GrainPink', 1.05, by + 0.3, 1]]) put(P, n, x, y, { s, r: n[0] === 'T' ? R() * 6 : undefined });
  for (let i = 0; i < 90; i++) { const x = (R() - 0.5) * 7.6, y = (R() - 0.5) * 5.4, d = Math.max(Math.abs(x) - bx, Math.abs(y) - by); if (d < 0.12 || (y < 0 && Math.abs(x) < 0.5)) continue; put(P, ['TuftS1', 'TuftS2', 'TuftS3', 'TuftS1', 'FlowerS1', 'FlowerS2', 'FlowerS3'][Math.floor(R() * 7)], x, y, { s: 0.75 + R() * 0.4 }); }
  // 덤불 칸(초록 / 단풍)과 막힌 칸
  const cells = L.mounds.map((m) => { const g = new THREE.Group(), k = 'ABC'[Math.floor(R() * 3)], a = prop(H, 'Cell' + k, mat), b = prop(H, 'Fall' + 'ABC'[Math.floor(R() * 3)], mat); a.rotation.y = b.rotation.y = Math.floor(R() * 4) * Math.PI / 2; b.visible = false; g.position.set(m.x, 0, -m.y); g.add(a, b); scene.add(g); return { g, green: a, fall: b }; });
  for (const b of L.blocks) b.kind === 'pot' ? put(H, 'PotCell', b.x, b.y, { r: (R() - 0.5) * 0.8 }) : put(H, 'RockCell', b.x, b.y);
  const leafM = [0, 1, 2, 3].map((i) => H['Leaf' + i]);
  const sun = new THREE.DirectionalLight('#ffffff', 1), hemi = new THREE.HemisphereLight('#ffffff', '#888888', 1); sun.position.set(-3.4, 7, 3.6); sun.castShadow = true; sun.shadow.mapSize.setScalar(navigator.maxTouchPoints > 0 ? 2048 : 4096); sun.shadow.radius = 4; sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.015; Object.assign(sun.shadow.camera, { left: -4.6, right: 4.6, top: 4.6, bottom: -4.6, near: 0.5, far: 16 }); scene.add(sun, hemi);
  const now = { sun: new THREE.Color(), sky: new THREE.Color(), low: new THREE.Color(), bg: new THREE.Color(), sunK: 0, amb: 0 }; let first = true; scene.background = now.bg;
  /** f = 이번 장면에 다가가는 정도(0~1) */
  function time(phase, f) { const T = TIMES[phase]; if (first) { f = 1; first = false; } for (const k of ['sun', 'sky', 'low', 'bg']) now[k].lerp(T[k], f); for (const k of ['sunK', 'amb']) now[k] += (T[k] - now[k]) * f; sun.color.copy(now.sun); sun.intensity = now.sunK; hemi.color.copy(now.sky); hemi.groundColor.copy(now.low); hemi.intensity = now.amb; mat.userData.rim.uRimK.value = phase === 'night' ? 0.1 : 0.32; }
  return { U, mat, H, P, cells, leafM, time, hammer: () => prop(H, 'Hammer', mat), leaf: () => prop(H, 'Leaf' + Math.floor(Math.random() * 4), mat), lantern: () => prop(H, 'Lantern', mat), firefly: () => prop(H, 'Firefly', mat) };
}
