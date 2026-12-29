// 고양이에게 옷을 입힘: 저장(vault 의 wear)에 적힌 대로. 새로 입거나 벗으면 모든 기기에서 바로 바뀜
import * as THREE from 'three';
import { G } from './stage.js';
import { WEAR } from './goods.js';
import { V, watch } from './vault.js';
import { X } from './net.js';
import { stars } from './mill.js';
import { loadFine, drape } from './fine.js';
const K = .4032258, REST = { Head: [0, .7376, .0075], neck_01: [0, .6421, .0067], spine_03: [0, .5229, .0035] };
let F = null, asked = null;
/** 옷 모양을 불러 둠(처음 입을 때나 상점을 열 때) */
export const ready = () => asked ??= Promise.all(['fine_hat', 'fine_wear'].map((n) => loadFine(n))).then(([h, w]) => { F = { h, w }; });
const headOf = (k) => (/^fold/.test(k) ? 'fold' : /sand|manul/.test(k) ? 'sand' : 'cat'), TAIL = { cat: '', fold: '_f', sand: '_s' };
/** 옷 한 가지의 모양. head = 머리 모양(안경은 머리마다 따로 빚음) */
export function wearMesh(it, head = 'cat') {
  const f = it.slot === 'hat' ? F.h : F.w, one = (n) => { const g = new THREE.Group(), o = new THREE.Mesh(f.G[n], f.mix(false)); o.castShadow = o.receiveShadow = true; g.add(o); if (f.G[n + '_g']) { const q = new THREE.Mesh(f.G[n + '_g'], f.mix(true)); q.renderOrder = 2; g.add(q); } return g; };
  if (it.id === 'wings') { const g = new THREE.Group(), r = one('wing'), l = one('wing'); l.scale.x = -1; g.add(r, l); g.position.set(0, .212, -.101); g.rotation.x = .16; const q = new THREE.Group(); q.add(g); q.userData.flap = [r, l]; r.rotation.y = .42; l.rotation.y = -.42; return q; }
  return one(it.slot === 'face' ? it.id + TAIL[head] : it.id);
}
/** 똑바로 선 고양이의 자리(미터)로 빚은 것을 그 뼈에 닮 */
function hang(cat, bone, o) { const g = new THREE.Group(), [x, y, z] = REST[bone]; g.matrixAutoUpdate = false; g.matrix.makeScale(1 / K, 1 / K, 1 / K).setPosition(-x, -y, -z); g.add(o); cat.d.B[bone].add(g); return g; }
/** 손에 매단 것(풍선): 손을 따라다니되 조금 늦게 기울고, 늘 위를 봄 */
const hv = new THREE.Vector3(); function float(cat, g, dt = G.dt) { const b = cat.d.B[g.userData.hang], u = g.userData; if (!b) return; cat.g.worldToLocal(b.getWorldPosition(hv)); g.position.lerp(hv, u.on ? Math.min(1, dt * 18) : 1); u.on = true; const w = Math.min(1, (cat.sp || 0) / 1.9); u.k = (u.k || 0) + (w - (u.k || 0)) * Math.min(1, dt * 3); g.rotation.set(-.62 * u.k + Math.sin(G.t * 1.7) * .05, 0, -.10 + Math.sin(G.t * 1.3 + 1) * .06); }
let capeG = null; const cape = (cat) => { capeG ??= F.w.G.cape.clone().scale(1 / K, 1 / K, 1 / K); return drape(cat, capeG, F.w.mix(false), F.w.fit, 1.05, { at: [0, .300 / K, -.050 / K], top: .285 / K, low: .110 / K }); };
const off = (cat, slot) => { const g = cat.fit?.[slot]; if (g) { g.parent?.remove(g); delete cat.fit[slot]; } if (slot === 'back') cat.sway = null; if (slot === 'hat') cat.top = 0; };
/** 입은 것이 움직임: 풍선, 날갯짓, 망토 */
function live(cat) { const old = cat.tick.bind(cat); cat.tick = (dt, t) => { old(dt, t); const g = cat.fit?.back; if (!g || !g.visible) return; const run = Math.min(1, (cat.sp || 0) / 1.9); if (g.userData.hang) { cat.g.updateMatrixWorld(); float(cat, g, dt); } else if (g.userData.flap) { cat.beat = (cat.beat || 0) + dt * (2.2 + run * 13); const a = .42 + (.10 + run * .22) * Math.sin(cat.beat); g.userData.flap[0].rotation.y = a; g.userData.flap[1].rotation.y = -a; } else if (cat.sway) { cat.g.updateMatrixWorld(); cat.blow = (cat.blow || 0) + (run - (cat.blow || 0)) * Math.min(1, dt * 5); cat.sway(.03 + Math.sin(t * 1.6) * .02 + cat.blow * (.50 + Math.sin(t * 11) * .07)); } }; cat.lively = true; }
/** 옷 한 벌. w = {hat, face, back, step}(없는 것은 벗음) */
export function outfit(cat, w = {}) {
  if (!cat?.d) return; cat.later = null; if (!F && (w.hat || w.face || w.back)) { cat.later = w; ready().then(() => { if (cat.later === w) outfit(cat, w); }); return; } cat.fit ??= {}; cat.on ??= {}; if (!cat.lively) live(cat); const h = headOf(cat.kind);
  for (const slot of ['hat', 'face', 'back', 'step']) {
    const id = w[slot] || null; if ((cat.on[slot] || null) === id) continue; cat.on[slot] = id; off(cat, slot); const it = WEAR.find((q) => q.id === id); if (!it || slot === 'step') continue;
    if (id === 'cape') { const s = cape(cat); cat.sway = s; cat.fit.back = s.mesh; continue; } const o = wearMesh(it, h);
    if (it.hang) { const g = new THREE.Group(); g.add(o); g.userData.hang = it.hang; cat.g.add(g); cat.fit[slot] = g; cat.g.updateMatrixWorld(); float(cat, g); continue; }
    if (slot === 'hat') { const [y, z, s, rx, rz, x] = (it[h] || it).on; o.position.set(x, y, z); o.scale.setScalar(s); o.rotation.set(rx, x ? .22 : 0, rz); const g = F.h.G[id]; g.boundingBox || g.computeBoundingBox(); cat.top = Math.max(0, y + g.boundingBox.max.y * s - .53); }
    const g = hang(cat, slot === 'back' ? it.bone || 'spine_03' : 'Head', o); if (o.userData.flap) g.userData.flap = o.userData.flap; cat.fit[slot] = g;
  }
}
/** 그 아이가 지금 입은 것 */
export const worn = (kid) => Object.fromEntries(Object.entries(V.wear[kid] || {}).map(([s, o]) => [s, o.v]).filter(([, v]) => v));
export const dressTeam = () => { for (const s of [0, 1, 2]) { const c = G.team[s], k = X.get('slot' + s)?.kid; if (c && k) outfit(c, c.trying ? { ...worn(k), ...c.trying } : worn(k)); } };
G.onSeat = () => dressTeam();
watch((type) => { if (type === 'wear' || type === 'file') dressTeam(); });
/** 걸을 때 떨어지는 발자국 */
let t = 0; export const trail = (dt) => { t -= dt; if (t > 0 || G.dark || G.rush) return; t = .16; for (const c of G.team) { if (!c?.on?.step || !(c.sp > .3) || !c.g.visible) continue; const it = WEAR.find((q) => q.id === c.on.step); stars(c.x, c.y, .06, 2, it.c[Math.floor(Math.random() * it.c.length)]); } };
