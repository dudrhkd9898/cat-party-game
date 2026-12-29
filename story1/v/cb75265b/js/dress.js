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
const off = (cat, slot) => { const g = cat.fit?.[slot]; if (g) { g.parent?.remove(g); delete cat.fit[slot]; } };
/** 옷 한 벌. w = {hat, face, back, step}(없는 것은 벗음) */
export function outfit(cat, w = {}) {
  if (!cat?.d) return; cat.fit ??= {}; cat.on ??= {}; for (const slot of ['hat', 'face', 'back', 'step']) { const id = w[slot] || null; if ((cat.on[slot] || null) === id) continue; cat.on[slot] = id; off(cat, slot); const it = WEAR.find((q) => q.id === id); if (!it || slot === 'step') continue; const o = it.make(G.W); if (it.mesh) { const g = new THREE.Group(); g.matrixAutoUpdate = false; g.matrix.copy(new THREE.Matrix4().fromArray(IDLE.spine_03).invert()); g.add(o); cat.d.B.spine_03.add(g); cat.fit[slot] = g; } else cat.fit[slot] = pin(cat, slot === 'back' ? 'spine_03' : 'Head', o, it.on, it.rot, it.s); }
}
/** 그 아이가 지금 입은 것 */
export const worn = (kid) => Object.fromEntries(Object.entries(V.wear[kid] || {}).map(([s, o]) => [s, o.v]).filter(([, v]) => v));
export const dressTeam = () => { for (const s of [0, 1, 2]) { const c = G.team[s], k = X.get('slot' + s)?.kid; if (c && k) outfit(c, c.trying ? { ...worn(k), ...c.trying } : worn(k)); } };
G.onSeat = () => dressTeam();
watch((type) => { if (type === 'wear' || type === 'file') dressTeam(); });
/** 걸을 때 떨어지는 발자국 */
let t = 0; export const trail = (dt) => { t -= dt; if (t > 0 || G.dark || G.rush) return; t = .16; for (const c of G.team) { if (!c?.on?.step || !(c.sp > .3) || !c.g.visible) continue; const it = WEAR.find((q) => q.id === c.on.step); stars(c.x, c.y, .06, 2, it.c[Math.floor(Math.random() * it.c.length)]); } };
