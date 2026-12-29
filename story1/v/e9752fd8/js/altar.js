// 꼭대기 제단(14·15챕터): 받침, 왕관, 등불 기둥, 뒷줄에 서는 친구들
import { prop, solid, mesh, G, THREE, at, height, call_, A, glad } from './tale.js';
export const ALT = [0, 2.65], CREW = [['곰', -4.0, .1], ['불', -2.75, .75], ['닭', -1.55, .45], ['주', -.7, .85], ['책', .15, .55]];
export function dressAltar(p) { p.ped = prop('Altar', ...ALT, { s: .95 }); solid(...ALT, .6); p.posts = [[-2.4, 1.75], [2.5, 1.8]].map(([x, y]) => { const o = prop('Post', x, y, { s: 1.25 }), l = mesh('Lantern'); l.position.y = .60; o.add(l); solid(x, y, .14); const q = new THREE.PointLight('#ffcf80', 2.2, 5, 1.4); q.position.copy(at(x, y - .3, .95)); G.scene.add(q); return { o, q }; }); }
export const crew = (now = true, L = CREW) => { for (const [w, x, y] of L) call_(w, now ? x : x < -2 ? -8 - x * .3 : 7 + x, now ? y : -1.4, 0); }, friends = () => [A.bear, A.dog, A.hen, A.shop, A.book].filter(Boolean), cheer = (m = 'joy') => { glad(m, 3); friends().forEach((c) => c.feel?.(m, 3, true)); };
export const crownUp = () => { const g = new THREE.Group(); for (const i of [0, 1, 2]) g.add(mesh('Crown' + i)); return g; };
/** 왕관을 제단 위에 */
export function onAltar(P) { if (P.crown) return P.crown; const c = P.crown = crownUp(); c.scale.setScalar(2.3); c.position.copy(at(ALT[0], ALT[1], height(...ALT) + .82)); G.scene.add(c); G.every.push((dt) => { c.rotation.y += dt * .5; }); return c; }
