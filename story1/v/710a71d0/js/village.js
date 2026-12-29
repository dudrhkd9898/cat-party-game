// 숲 마을(4~6챕터): 집 넷, 냇물 위의 다리, 죽 솥, 건너편의 불독 자리
import { prop, solid, signpost, mesh, G, THREE, at, height, tween, E, sfx, puff, shake, wait, slab, group, blob } from './tale.js';
import { decks } from './stage.js';
export const HOUSE = [['HouseA', -2.35, 3.05, .14], ['HouseB', .55, 3.15, -.06], ['HouseC', -4.35, 1.15, .42], ['HouseD', 2.45, 1.45, -.34]], DOOR = HOUSE.map(([, x, y, r]) => [x + Math.sin(r) * 1.02, y - Math.cos(r) * 1.02]), BR = [4.0, 5.75, -1.25], VBR = BR;
/** 다리: 판자 일곱. set(k) = 놓인 만큼(1 = 다 놓임) */
export function bridge(on = true, BR = VBR, N = 7) { const g = new THREE.Group(), L = []; for (let i = 0; i < N; i++) { const o = mesh('PlankB'), x = BR[0] + .12 + (BR[1] - BR[0] - .24) * i / (N - 1); o.scale.setScalar(1.02); o.position.copy(at(x, BR[2], .10 + Math.sin(i / (N - 1) * Math.PI) * .05)); o.rotation.y = (i % 2 ? .03 : -.04); g.add(o); L.push(o); } G.scene.add(g); const d = { a: [BR[0] - .1, BR[2]], b: [BR[1] + .1, BR[2]], w: .44, h: .14 }, set = (v) => { g.visible = v; const i = decks.indexOf(d); if (v && i < 0) decks.push(d); else if (!v && i >= 0) decks.splice(i, 1); }; set(on); return { g, L, set, async crash() { sfx('shake'); shake(1.6); await Promise.all(L.map((o, i) => { const a = o.position.clone(); return wait(i * .06).then(() => tween(.9, (u) => { o.position.set(a.x + (i - 3) * .12 * u, a.y + Math.sin(u * 3) * .6 - u * u * 1.0, a.z + (i % 2 ? .5 : -.4) * u); o.rotation.x = u * 5; })); })); sfx('splash'); puff((BR[0] + BR[1]) / 2, BR[2], 0, 12, 1.6, '#cfeaf2'); set(false); } }; }
/** 마을을 꾸밈. o = {bridge 다리가 있는지, sign 팻말 글, pot 솥이 있는지} */
export function dressVillage(P, o = {}) {
  P.house4 = HOUSE.map(([n, x, y, r]) => { const h = prop(n, x, y, { r, s: 1.06 }); solid(x, y, .74); return h; }); prop('SignW', 1.42, 2.42, { r: -.15, solid: .12 }); prop('SignW', -3.42, .72, { r: .2, solid: .12 }); P.bridge = bridge(o.bridge !== false); if (o.sign) P.sign = signpost(o.sign, -3.05, -.75, { s: 1.9, r: .12 });
  if (o.pot !== false) { const g = new THREE.Group(), t = mesh('ShopTub'), s = blob('#f2c46a', .165, [1, .22, 1]); t.scale.setScalar(1.55); s.position.y = .26; s.scale.setScalar(1.35); g.add(t, s); P.pot = prop(g, -1.5, .15, { s: 1.15, solid: .36 }); const f = mesh('Flame'); f.position.set(0, .02, .30); f.scale.setScalar(.7); g.add(f); G.every.push(() => { f.scale.y = .7 * (1 + Math.sin(G.t * 11) * .12); }); }
  return P;
}
/** 똑똑: 집이 흔들림 */
export const knock = (P, i) => { const h = P.house4[i], r = h.rotation.y; sfx('hammer-hit', { v: .5, r: 1.2 }); tween(.5, (u) => { h.rotation.y = r + Math.sin(u * 40) * .03 * (1 - u); h.scale.y = 1.06 * (1 + Math.sin(u * 30) * .02 * (1 - u)); }); };
void slab; void group; void height; void E;
