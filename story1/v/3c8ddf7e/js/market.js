// 절벽 시장(8챕터, 받은 그림 21): 생선 가게와 노점 넷, 텅 빈 진열대. 울타리와 나무, 물길은 땅 자료(tools/make_market.py)에 있음
import { prop, solid, G, sheet, mesh } from './tale.js';
export const SHOP = [-.6, 2.35];
const STALL = [['StallR', -4.62, 1.38, .66], ['StallM', -3.18, 2.42, .46], ['StallC', 2.95, 2.36, -.46], ['StallP', 4.62, 1.36, -.66]];
export function dressMarket(P) {
  const [x, y] = SHOP; P.shop = prop('ShopM', x, y, { s: 1.0 }); solid(x, y, .16, { seg: [x - 1.0, y - .38, x + 1.0, y - .38] }); solid(x, y, .16, { seg: [x - 1.0, y + .2, x + 1.0, y + .2] });
  P.board = sheet(1.12, .30, (c, w, h) => { c.fillStyle = '#5d3a26'; c.font = '118px Jua, sans-serif'; c.fillText('생선 가게', w / 2, h / 2 + 6); }, { two: false }); P.board.position.set(0, 1.858, .492); P.board.rotation.x = -.052; P.shop.add(P.board);
  P.fish = []; for (const [n, a, b, r] of STALL) { prop(n, a, b, { r }); solid(a, b, .60); }
  for (const [n, a, b, r = 0, h] of [['Crate1', -2.02, 2.62, .12], ['Crate1', -2.38, 2.30, .5], ['Crate1', -2.16, 2.52, -.25, .30], ['Bask', -1.78, 2.14, .3], ['Bask', .72, 2.24, 1.2], ['Crate1', -5.35, .62, .45], ['Bask', 5.42, .55, .5], ['Crate2', 3.42, -2.42, .25], ['Crate3', 3.92, -2.40, -.35], ['Crate3', 3.66, -2.34, .1, .245]]) { const o = prop(n, a, b, { r, ...(h ? { h } : {}) }); void o; if (!h) solid(a, b, n === 'Bask' ? .17 : .22); }
  void G; return P;
}
/** 가게의 기운 쟁반 셋에 생선을 n 마리(쟁반마다 넷씩 두 줄) */
export function stock(P, n) { while (P.fish.length < n) { const i = P.fish.length, o = mesh('Fish' + i % 3), t = Math.floor(i / 8) % 3, c = i % 4, l = Math.floor(i / 4) % 2, k = .628; o.position.set(-.565 + t * .565 + (c - 1.5) * .098, .592 + (.5 - l) * .150 * Math.sin(k) + .022, .232 - (.5 - l) * .150 * Math.cos(k)); o.rotation.set(k * .9, 1.25 + (i % 3) * .12, 0, 'YXZ'); P.shop.add(o); P.fish.push(o); } while (P.fish.length > n) P.fish.pop().removeFromParent(); }
