// 절벽 시장(8챕터): 생선 가게와 둘레의 노점, 텅 빈 진열대
import { prop, solid, signpost, mesh, G, THREE, group, sheet, slab } from './tale.js';
export const SHOP = [-.6, 2.35];
export function dressMarket(P) {
  const [x, y] = SHOP, g = new THREE.Group(); for (const n of ['Frame', 'Awning', 'Case']) g.add(mesh(n)); P.shop = prop(g, x, y, { s: 1.12 }); solid(x, y, .16, { seg: [x - 1.3, y - .25, x + 1.3, y - .25] }); solid(x, y + .4, 1.1);
  P.board = sheet(1.5, .24, (c, w, h) => { c.fillStyle = '#c9855a'; c.beginPath(); c.roundRect(6, 6, w - 12, h - 12, 30); c.fill(); c.fillStyle = '#fff6e0'; c.font = '84px Jua, sans-serif'; c.fillText('생선 가게', w / 2, h / 2 + 6); }, { two: false }); P.board.position.set(0, 1.36, .62); g.add(P.board);
  P.fish = []; for (const [sx, sy, r] of [[-4.1, 2.35, .25], [3.0, 2.55, -.15], [5.2, 1.9, -.35]]) { prop('Stall', sx, sy, { r, s: 1.05 }); solid(sx, sy, .62); }
  for (const [n, a, b, s, r] of [['Crate', -2.55, 2.2, 1.2, .2], ['Crate', -2.65, 1.75, 1, .7], ['Barrel', 1.45, 2.3, 1.2, 1.4], ['Basket', 1.35, 1.75, .85, 0], ['Barrel', -5.6, 1.3, 1.1, .4], ['ShopTub', 4.2, 1.35, 1.1, 0]]) { prop(n, a, b, { s, r }); solid(a, b, .22 * s); }
  for (const [a, b] of [[-3.2, -1.0], [3.7, -.4]]) { const p = prop('Post', a, b, { s: 1.5 }), l = mesh('Lantern'); l.position.y = .56; l.scale.setScalar(.8); p.add(l); solid(a, b, .12); } void signpost; void group; void slab; void G; return P;
}
/** 가게 진열대에 생선을 n 마리 */
export function stock(P, n) { while (P.fish.length < n) { const i = P.fish.length, o = mesh('Fish' + i % 3), g = P.shop; o.scale.setScalar(1.0); o.position.set(-.38 + (i % 8) * .11, .66 - Math.floor(i / 8) * .12, .10 + Math.floor(i / 8) * .16); o.rotation.y = .4 + (i % 3) * .2; g.add(o); P.fish.push(o); } while (P.fish.length > n) P.fish.pop().removeFromParent(); }
