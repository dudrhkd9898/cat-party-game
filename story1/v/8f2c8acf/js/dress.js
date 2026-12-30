// 고양이에게 옷을 입힘: 저장(vault 의 wear)에 적힌 대로. 새로 입거나 벗으면 모든 기기에서 바로 바뀜
import * as THREE from 'three';
import { G, height } from './stage.js';
import { at } from './world.js';
import { WEAR } from './goods.js';
import { V, watch } from './vault.js';
import { X } from './net.js';
import { stars } from './mill.js';
import { loadFine, drape } from './fine.js';
const K = .4032258, REST = { Head: [0, .7376, .0075], neck_01: [0, .6421, .0067], spine_03: [0, .5229, .0035] };
const F = {}, asked = {};
/** 그 옷이 든 묶음. 새 옷(two)은 따로 */
const packOf = (it) => it.pack || (it.slot === 'hat' ? 'fine_hat' : 'fine_wear') + (it.two ? '2' : ''), need = (w) => [...new Set(['hat', 'face', 'back'].map((s) => WEAR.find((q) => q.id === w[s])).filter(Boolean).map(packOf))];
/** 옷 모양을 불러 둠: 입은 것에 드는 묶음만, w 가 없으면 모두(상점을 열 때) */
const again = (n, k = 0) => loadFine(n).then((f) => { F[n] = f; }, (e) => { if (k > 5) { delete asked[n]; throw e; } return new Promise((r) => setTimeout(r, 1500 * (k + 1))).then(() => again(n, k + 1)); });
export const ready = (w) => Promise.all((w ? need(w) : ['fine_hat', 'fine_wear', 'fine_hat2', 'fine_wear2']).map((n) => asked[n] ??= again(n)));
const headOf = (k) => (/^fold/.test(k) ? 'fold' : /sand|manul/.test(k) ? 'sand' : 'cat'), TAIL = { cat: '', fold: '_f', sand: '_s' };
/** 옷 한 가지의 모양. head = 머리 모양(안경은 머리마다 따로 빚음) */
export function wearMesh(it, head = 'cat') {
  const f = F[packOf(it)], one = (n) => { const g = new THREE.Group(), o = new THREE.Mesh(f.G[n], f.mix(false)); o.castShadow = o.receiveShadow = true; g.add(o); if (f.G[n + '_g']) { const q = new THREE.Mesh(f.G[n + '_g'], f.mix(true)); q.renderOrder = 2; g.add(q); } return g; };
  if (it.flap) { const g = new THREE.Group(), r = one(it.flap), l = one(it.flap); l.scale.x = -1; g.add(r, l); g.position.set(0, .212, -.101); g.rotation.x = .16; const q = new THREE.Group(); q.add(g); q.userData.flap = [r, l]; r.rotation.y = .42; l.rotation.y = -.42; return q; }
  return one(it.slot === 'face' || it.per ? it.id + TAIL[head] : it.id);
}
/** 똑바로 선 고양이의 자리(미터)로 빚은 것을 그 뼈에 닮 */
function hang(cat, bone, o) { const g = new THREE.Group(), [x, y, z] = REST[bone]; g.matrixAutoUpdate = false; g.matrix.makeScale(1 / K, 1 / K, 1 / K).setPosition(-x, -y, -z); g.add(o); cat.d.B[bone].add(g); return g; }
/** 손에 매단 것(풍선): 손을 따라다니되 조금 늦게 기울고, 늘 위를 봄 */
const hv = new THREE.Vector3(); function float(cat, g, dt = G.dt) { const b = cat.d.B[g.userData.hang], u = g.userData; if (!b) return; cat.g.worldToLocal(b.getWorldPosition(hv)); if (u.it?.stiff) hv.y += Math.min(.05, cat.top || 0); g.position.lerp(hv, u.on ? Math.min(1, dt * 18) : 1); u.on = true; const w = Math.min(1, (cat.sp || 0) / 1.9); u.k = (u.k || 0) + (w - (u.k || 0)) * Math.min(1, dt * 3); const f = u.it?.stiff ?? 1; g.rotation.set((-.62 * u.k + Math.sin(G.t * 1.7) * .05) * f, 0, f < 1 ? .015 + Math.sin(G.t * 1.3 + 1) * .02 : -.10 + Math.sin(G.t * 1.3 + 1) * .06);
  /* 꽃비 우산: 걸으면 꽃잎이 흩날림 */ if (u.it?.rain && !G.rush) { u.r = (u.r || 0) - dt * (.7 + 4.2 * w); if (u.r < 0) { u.r = 1; const a = Math.random() * 6.283, d = .15 + Math.random() * .07; float1('petal', u.it.rain[Math.floor(Math.random() * 3)], cat.x + Math.cos(a) * d, cat.y + Math.sin(a) * d, height(cat.x, cat.y) + (cat.lift || 0) + .56, { w: .070, life: 2.0, up: -.50, sway: .05 }); } } }
const capeG = {}, cape = (cat, it) => { const f = F[packOf(it)]; capeG[it.id] ??= f.G[it.id].clone().scale(1 / K, 1 / K, 1 / K); return drape(cat, capeG[it.id], f.mix(false), f.fit, 1.05, { at: [0, .300 / K, -.050 / K], top: .285 / K, low: .110 / K }); };
const off = (cat, slot) => { const g = cat.fit?.[slot]; if (g) { g.parent?.remove(g); delete cat.fit[slot]; } if (slot === 'back') { cat.sway = null; cat.over = 0; } if (slot === 'hat') cat.top = 0; };
/** 입은 것이 움직임: 풍선, 날갯짓, 망토 */
function live(cat) { const old = cat.tick.bind(cat); cat.tick = (dt, t) => { old(dt, t); const g = cat.fit?.back; if (!g || !g.visible) return; const run = Math.min(1, (cat.sp || 0) / 1.9); if (g.userData.hang) { cat.g.updateMatrixWorld(); float(cat, g, dt); } else if (g.userData.flap) { cat.beat = (cat.beat || 0) + dt * (2.2 + run * 13); const a = .42 + (.10 + run * .22) * Math.sin(cat.beat); g.userData.flap[0].rotation.y = a; g.userData.flap[1].rotation.y = -a; } else if (cat.sway) { cat.g.updateMatrixWorld(); cat.blow = (cat.blow || 0) + (run - (cat.blow || 0)) * Math.min(1, dt * 5); cat.sway(.03 + Math.sin(t * 1.6) * .02 + cat.blow * (.50 + Math.sin(t * 11) * .07)); } }; cat.lively = true; }
/** 옷 한 벌. w = {hat, face, back, step}(없는 것은 벗음) */
export function outfit(cat, w = {}) {
  if (!cat?.d) return; cat.later = null; if (need(w).some((n) => !F[n])) { cat.later = w; ready(w).then(() => { if (cat.later === w) outfit(cat, w); }); return; } cat.fit ??= {}; cat.on ??= {}; if (!cat.lively) live(cat); const h = headOf(cat.kind);
  for (const slot of ['hat', 'face', 'back', 'step']) {
    const id = w[slot] || null; if ((cat.on[slot] || null) === id) continue; cat.on[slot] = id; off(cat, slot); const it = WEAR.find((q) => q.id === id); if (!it || slot === 'step') continue;
    if (it.drape) { const s = cape(cat, it); cat.sway = s; cat.fit.back = s.mesh; continue; } const o = wearMesh(it, h);
    if (it.hang) { const g = new THREE.Group(); g.add(o); g.userData.hang = it.hang; g.userData.it = it; if (it.stiff) cat.over = .17; cat.g.add(g); cat.fit[slot] = g; cat.g.updateMatrixWorld(); float(cat, g); continue; }
    if (slot === 'hat' && it.per) { const g = F[packOf(it)].G[id + TAIL[h]]; g.boundingBox || g.computeBoundingBox(); cat.top = Math.max(0, g.boundingBox.max.y - .53); } else if (slot === 'hat') { const [y, z, s, rx, rz, x] = (it[h] || it).on; o.position.set(x, y, z); o.scale.setScalar(s); o.rotation.set(rx, x ? .22 : 0, rz); const g = F[packOf(it)].G[id]; g.boundingBox || g.computeBoundingBox(); cat.top = Math.max(0, y + g.boundingBox.max.y * s - .53); }
    const g = hang(cat, slot === 'back' ? it.bone || 'spine_03' : 'Head', o); if (o.userData.flap) g.userData.flap = o.userData.flap; cat.fit[slot] = g;
  }
}
/** 그 아이가 지금 입은 것 */
export const worn = (kid) => Object.fromEntries(Object.entries(V.wear[kid] || {}).map(([s, o]) => [s, o.v]).filter(([, v]) => v));
export const dressTeam = () => { for (const s of [0, 1, 2]) { const c = G.team[s], k = X.get('slot' + s)?.kid; if (c && k) outfit(c, c.trying ? { ...worn(k), ...c.trying } : worn(k)); } };
G.onSeat = () => dressTeam();
watch((type) => { if (type === 'wear' || type === 'file') dressTeam(); });
/** 걸을 때 떨어지는 발자국. shape 가 있으면 그 모양의 작은 그림이 발밑에서 떠오르고, dot 은 바닥에 줄을 이음 */
const TEX = {}, DRAW = {
  heart(k, c) { k.beginPath(); k.moveTo(32, 56); k.bezierCurveTo(4, 36, 4, 10, 20, 10); k.bezierCurveTo(27, 10, 32, 17, 32, 21); k.bezierCurveTo(32, 17, 37, 10, 44, 10); k.bezierCurveTo(60, 10, 60, 36, 32, 56); k.closePath(); k.lineWidth = 7; k.strokeStyle = '#fff'; k.stroke(); k.fillStyle = c; k.fill(); },
  note(k, c) { const p = (w, s) => { k.lineWidth = w; k.strokeStyle = k.fillStyle = s; k.beginPath(); k.moveTo(26, 46); k.lineTo(26, 14); k.lineTo(48, 9); k.lineTo(48, 40); k.stroke(); for (const [x, y] of [[19, 47], [41, 41]]) { k.beginPath(); k.ellipse(x, y, 8, 6, -.35, 0, 7); k.fill(); if (w > 9) k.stroke(); } }; k.lineJoin = k.lineCap = 'round'; p(13, '#fff'); p(6, c); },
  snow(k, c) { const p = (w, s) => { k.lineWidth = w; k.strokeStyle = s; k.beginPath(); for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3, X = Math.cos(a), Y = Math.sin(a); k.moveTo(32, 32); k.lineTo(32 + X * 24, 32 + Y * 24); for (const d of [.9, -.9]) { k.moveTo(32 + X * 13, 32 + Y * 13); k.lineTo(32 + X * 13 + Math.cos(a + d) * 9, 32 + Y * 13 + Math.sin(a + d) * 9); } } k.stroke(); }; k.lineCap = 'round'; p(10, c); p(5, '#fff'); },
  petal(k, c) { k.beginPath(); k.moveTo(32, 6); k.bezierCurveTo(58, 16, 54, 46, 32, 58); k.bezierCurveTo(10, 46, 6, 16, 32, 6); k.closePath(); k.fillStyle = c; k.fill(); k.strokeStyle = 'rgba(255,255,255,.6)'; k.lineWidth = 3; k.beginPath(); k.moveTo(32, 18); k.quadraticCurveTo(36, 34, 32, 48); k.stroke(); },
  dot(k, c) { k.beginPath(); k.arc(32, 32, 25, 0, 7); k.fillStyle = c; k.fill(); },
}, POOL = [], texOf = (s, c) => TEX[s + c] ??= (() => { const v = document.createElement('canvas'); v.width = v.height = 64; DRAW[s](v.getContext('2d'), c); const t = new THREE.CanvasTexture(v); t.colorSpace = THREE.SRGBColorSpace; return t; })();
let t = 0, nth = 0;
/** 작은 그림 하나를 그 자리에서 띄움. shape heart·note·snow·dot, c 색, h 높이, o = {w 크기, life, up} */
export function float1(shape, c, x, y, h, { w = .13, life = 1.05, up = .26, op = 1, shrink = 0, sway = 0 } = {}) {
  let q = POOL.find((o) => !o.on); if (!q) { if (POOL.length > 70) return; q = { s: new THREE.Sprite(new THREE.SpriteMaterial({ transparent: true, depthWrite: false, fog: false })) }; q.s.renderOrder = 3; POOL.push(q); }
  Object.assign(q, { on: true, t: 0, life, w, up, op, shrink, sway, ph: Math.random() * 6.283, at: at(x, y, h), tilt: up ? (Math.random() - .5) * .7 : 0 }); const m = q.s.material; m.map = texOf(shape, c); m.needsUpdate = true; q.s.position.copy(q.at); q.s.scale.setScalar(1e-4); q.s.visible = true; if (q.s.parent !== G.scene) G.scene.add(q.s);
}
const drop = (c, it) => { const h = height(c.x, c.y) + (c.lift || 0), col = it.c[nth++ % it.c.length]; if (it.shape === 'dot') float1('dot', col, c.x, c.y + .02, h + .045, { w: .125, life: 1.7, up: 0, op: .85, shrink: .45 }); else float1(it.shape, col, c.x + (Math.random() - .5) * .16, c.y + .05, h + .07, { w: .115 + Math.random() * .035 }); };
const fly = (dt) => { for (const q of POOL) { if (!q.on) continue; q.t += dt / q.life; if (q.t >= 1) { q.on = false; q.s.visible = false; continue; } const u = q.t, k = Math.min(1, u * 7); q.s.position.copy(q.at); q.s.position.y += q.up * (q.sway ? u : 1 - (1 - u) ** 2); if (q.sway) q.s.position.x += Math.sin(u * 7 + q.ph) * q.sway; q.s.scale.setScalar(q.w * k * (1 - u * q.shrink)); q.s.material.rotation = q.sway ? q.ph + Math.sin(u * 5 + q.ph) * 1.1 : q.tilt * (1 - u); q.s.material.opacity = q.op * Math.min(1, (1 - u) * 2.6); } };
export const trail = (dt) => {
  fly(dt); t -= dt; if (t > 0 || G.dark || G.rush) return; t = .08; tick_ ^= 1;
  for (const c of G.team) { if (!c?.on?.step || !(c.sp > .3) || !c.g.visible) continue; const it = WEAR.find((q) => q.id === c.on.step); if (!it || (tick_ && it.shape !== 'dot')) continue; if (it.shape) { if (it.shape === 'dot' || Math.random() < .72) drop(c, it); } else stars(c.x, c.y, .06, 2, it.c[Math.floor(Math.random() * it.c.length)]); }
};
let tick_ = 0;
