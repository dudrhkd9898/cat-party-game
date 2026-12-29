// 고양이에게 옷을 입힘: 저장(vault 의 wear)에 적힌 대로. 새로 입거나 벗으면 모든 기기에서 바로 바뀜
import * as THREE from 'three';
import { G } from './stage.js';
import { IDLE } from './actors.js';
import { WEAR } from './goods.js';
import { V, watch } from './vault.js';
import { X } from './net.js';
import { stars } from './mill.js';
const K = .4032;
/** 뼈에 물건을 닮 */
export function pin(cat, bone, o, [x, y, z] = [0, 0, 0], r = [0, 0, 0], s = 1) { const q = new THREE.Object3D(); q.position.set(x / K, y / K, z / K); q.rotation.set(...r); q.scale.setScalar(s / K); q.updateMatrix(); const g = new THREE.Group(); g.matrixAutoUpdate = false; g.matrix.copy(new THREE.Matrix4().fromArray(IDLE[bone]).invert()).multiply(q.matrix); g.add(o); cat.d.B[bone].add(g); return g; }
/** 머리 모양 셋: y 모자 높이를 더함, k 모자 크기, eye 눈의 [높이, 앞, 안경 크기] */
const HEADS = { cat: { y: 0, k: 1, eye: [.401, .093, .78] }, fold: { y: .004, k: 1.12, eye: [.390, .096, .96] }, sand: { y: -.010, k: 1.04, eye: [.378, .092, .84] } }, head = (k) => HEADS[/^fold/.test(k) ? 'fold' : /sand|manul/.test(k) ? 'sand' : 'cat'];
/** 손에 매단 것(풍선): 손을 따라다니되 조금 늦게 기울고, 늘 위를 봄 */
const hv = new THREE.Vector3(); function float(cat, g) { const b = cat.d.B[g.userData.hang], u = g.userData; if (!b) return; cat.g.updateMatrixWorld(); cat.g.worldToLocal(b.getWorldPosition(hv)); g.position.lerp(hv, u.on ? Math.min(1, G.dt * 18) : 1); u.on = true; const w = Math.min(1, (cat.sp || 0) / 1.9); u.k = (u.k || 0) + (w - (u.k || 0)) * Math.min(1, G.dt * 3); g.rotation.set(-.62 * u.k + Math.sin(G.t * 1.7) * .05, 0, -.10 + Math.sin(G.t * 1.3 + 1) * .06); }
const off = (cat, slot) => { const g = cat.fit?.[slot]; if (g) { g.parent?.remove(g); delete cat.fit[slot]; } };
/** 옷 한 벌. w = {hat, face, back, step}(없는 것은 벗음) */
export function outfit(cat, w = {}) {
  if (!cat?.d) return; cat.fit ??= {}; cat.on ??= {}; for (const slot of ['hat', 'face', 'back', 'step']) { const id = w[slot] || null; if ((cat.on[slot] || null) === id) continue; cat.on[slot] = id; off(cat, slot); const it = WEAR.find((q) => q.id === id); if (!it || slot === 'step') continue; const o = it.make(G.W); if (it.mesh) { const g = new THREE.Group(); g.matrixAutoUpdate = false; g.matrix.copy(new THREE.Matrix4().fromArray(IDLE.spine_03).invert()); g.add(o); cat.d.B.spine_03.add(g); cat.fit[slot] = g; } else if (it.hang) { const g = new THREE.Group(); g.add(o); g.userData.hang = it.hang; cat.g.add(g); cat.fit[slot] = g; float(cat, g); } else { const h = head(cat.kind), [x, y, z] = it.on; cat.fit[slot] = slot === 'back' ? pin(cat, it.bone || 'spine_03', o, it.on, it.rot, it.s) : slot === 'face' ? pin(cat, 'Head', o, [0, h.eye[0], h.eye[1]], it.rot, h.eye[2]) : pin(cat, 'Head', o, [x * h.k, y + h.y, z], it.rot, (it.s || 1) * h.k); } }
}
/** 그 아이가 지금 입은 것 */
export const worn = (kid) => Object.fromEntries(Object.entries(V.wear[kid] || {}).map(([s, o]) => [s, o.v]).filter(([, v]) => v));
export const dressTeam = () => { for (const s of [0, 1, 2]) { const c = G.team[s], k = X.get('slot' + s)?.kid; if (c && k) outfit(c, c.trying ? { ...worn(k), ...c.trying } : worn(k)); } };
G.onSeat = () => dressTeam();
watch((type) => { if (type === 'wear' || type === 'file') dressTeam(); });
/** 걸을 때 떨어지는 발자국 */
let t = 0; export const trail = (dt) => { for (const c of G.team) { const g = c?.fit?.back; if (g?.userData.hang) float(c, g); } t -= dt; if (t > 0 || G.dark || G.rush) return; t = .16; for (const c of G.team) { if (!c?.on?.step || !(c.sp > .3) || !c.g.visible) continue; const it = WEAR.find((q) => q.id === c.on.step); stars(c.x, c.y, .06, 2, it.c[Math.floor(Math.random() * it.c.length)]); } };
