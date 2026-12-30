// 꼭대기 제단(14·15챕터, 받은 그림 26): 세 단 제단과 빈 돌판, 왕좌, 종이 등, 왕관(돌판 위), 뒷줄에 서는 친구들. TOP = 왕관이 놓이는 높이
import { prop, solid, mesh, G, THREE, at, call_, A, glad, sheet } from './tale.js';
export const ALT = [0, 2.3], TOP = 1.70, CREW = [['곰', -4.0, .1], ['불', -2.75, .75], ['닭', -1.55, .45], ['주', -.7, .85], ['책', .15, .55]];
export function dressAltar(p) {
  p.ped = prop('AltarS', ...ALT, { r: .2 }); solid(...ALT, 1.02); const t = p.tab = prop('TabletS', ALT[0], ALT[1] + .06, { h: .595, r: -.14 }); t.rotation.order = 'YXZ'; t.rotation.x = -.07; prop('ThroneS', 1.62, 4.62, { r: -.30, s: 1.12 }); solid(1.62, 4.62, .62);
  p.posts = [[-1.62, 1.35], [1.66, 1.32]].map(([x, y], i) => { const o = prop('LampB', x, y, { s: 1.12, r: i }); solid(x, y, .2); const q = new THREE.PointLight('#ffcf80', 2.0, 4.6, 1.4); q.position.copy(at(x, y - .42, .75)); G.scene.add(q); return { o, q }; });
}
/** 돌판에 글자를 새김: 금빛으로 빛나는 글자 하나 */
export function carve(P, t) { if (!P.word) { const s = P.word = sheet(.74, 1, (g, w) => { g.font = `${w * .86}px Jua, sans-serif`; g.shadowColor = 'rgba(255,190,70,.95)'; g.shadowBlur = w * .07; g.fillStyle = '#ffe28a'; for (let i = 0; i < 3; i++) g.fillText(P.word_, w / 2, w * .53); }, { two: false }); s.position.set(0, .51, .188); P.tab.add(s); } P.word_ = t; P.word.userData.paint(); P.word.visible = !!t; }
export const crew = (now = true, L = CREW) => { for (const [w, x, y] of L) call_(w, now ? x : x < -2 ? -8 - x * .3 : 7 + x, now ? y : -1.4, 0); }, friends = () => [A.bear, A.dog, A.hen, A.shop, A.book].filter(Boolean), cheer = (m = 'joy') => { glad(m, 3); friends().forEach((c) => c.feel?.(m, 3, true)); };
export const crownUp = () => { const g = new THREE.Group(); for (const i of [0, 1, 2]) g.add(mesh('Crown' + i)); return g; };
/** 왕관을 제단 위에 */
export function onAltar(P) { if (P.crown) return P.crown; const c = P.crown = crownUp(); c.scale.setScalar(2.3); c.position.copy(at(ALT[0], ALT[1], TOP)); G.scene.add(c); G.every.push((dt) => { c.rotation.y += dt * .5; }); return c; }
