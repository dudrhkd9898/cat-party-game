// 맷돌: 손잡이 돌리기 → 물건이 튀어나옴. 낱말마다 무엇이 나오는지
import * as THREE from 'three';
import { G, shot, shake, tween, wait, E, screen, height } from './stage.js';
import { at } from './world.js';
import { PLACE, MS, TOPY, paper } from './set.js';
import { sfx } from './sound.js';
import { fxOf } from '../nb/juice.js';
const $ = (i) => document.getElementById(i), TAU = Math.PI * 2;
export const puff = (x, y, h, n = 6, k = 1, c) => fxOf(G.scene).puff(at(x, y, h), n, .5, { k, ...(c ? { c } : {}) }), stars = (x, y, h, n = 10, c = '#ffe08a') => fxOf(G.scene).pop(at(x, y, h), n, .5, { c, k: 1.1, d: .7, s: .03, up: 2.6 });
/** 맷돌 둘레를 돌며 손잡이를 밈. 손가락으로 동그랗게 끌거나 톡톡 눌러도 됨 */
export async function spin(P, crew, turns = 2.4) {
  const [mx, my] = PLACE.mill, box = $('spin'), bar = $('spinBar'); shot({ x: mx, y: my + .1, w: 3.5, pit: 38, h: .3 }); let a = 0, go = 0, id = null, last = null, moved = 0; const need = turns * TAU, set = () => { P.top.rotation.y = -a; crew.forEach((c, i) => { const q = a + i * TAU / crew.length + .42, r = .66; c.x = mx + Math.cos(q) * r; c.y = my - Math.sin(q) * r; c.base = TOPY; c.want = null; c.face = Math.atan2(-Math.sin(q), Math.cos(q)); }); };
  for (const c of crew) { c.tag0 = c.tag; c.tag = null; c.path = c.go = null; } await tween(.35, (u) => { crew.forEach((c, i) => { const q = i * TAU / crew.length + .42, x = mx + Math.cos(q) * .66, y = my - Math.sin(q) * .66; c.sx ??= c.x; c.sy ??= c.y; c.x = c.sx + (x - c.sx) * u; c.y = c.sy + (y - c.sy) * u; c.lift = Math.sin(u * Math.PI) * .25; }); }); for (const c of crew) { c.sx = c.sy = null; c.lift = 0; } set(); box.hidden = false; bar.style.setProperty('--p', 0);
  const ang = (e) => { const [sx, sy] = screen(mx, my, .3); return Math.atan2(e.clientY - sy, e.clientX - sx); }, down = (e) => { if (id != null) return; id = e.pointerId; last = ang(e); moved = 0; try { box.setPointerCapture(id); } catch { /* 괜찮음 */ } }, mv = (e) => { if (e.pointerId !== id) return; const q = ang(e); let d = q - last; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; last = q; moved += Math.abs(d); go += Math.min(.5, Math.abs(d)); }, up = (e) => { if (e.pointerId !== id) return; id = null; if (moved < .12) go += .9; }, key = (e) => { if (/Arrow|Space|Enter/.test(e.code)) { e.preventDefault(); go += .5; } };
  box.addEventListener('pointerdown', down); box.addEventListener('pointermove', mv); box.addEventListener('pointerup', up); box.addEventListener('pointercancel', up); addEventListener('keydown', key);
  let half = 0; await new Promise((ok) => { const f = (dt) => { const s = Math.min(go, dt * 7.5); go = Math.min(go - s, 1.6); a += s; set(); bar.style.setProperty('--p', Math.min(1, a / need)); if (Math.floor(a / Math.PI) > half) { half++; sfx('rock', { v: .55, r: .9 + half * .05 }); puff(mx, my, .42, 3, .6, '#efe3f2'); shake(.25); } if (a >= need) { G.every.splice(G.every.indexOf(f), 1); ok(); } }; G.every.push(f); });
  box.hidden = true; for (const [n, f] of [['pointerdown', down], ['pointermove', mv], ['pointerup', up], ['pointercancel', up]]) box.removeEventListener(n, f); removeEventListener('keydown', key);
  crew.forEach((c, i) => { const s = i ? -1 : 1; tween(.4, (u) => { c.x = c.x + (mx - .25 + s * .62 - c.x) * u * .5; c.y = c.y + (my - 1.18 - c.y) * u * .5; c.lift = Math.sin(u * Math.PI) * .22; c.base = u > .6 ? null : TOPY; }).then(() => { c.lift = 0; c.base = null; c.want = i ? .25 : -.1; c.tag = c.tag0; c.x = mx - .25 + s * .62; c.y = my - 1.18; }); });
  sfx('shake'); await tween(.55, (u) => { P.mill.position.x = mx + Math.sin(u * 60) * .02 * (1 - u); P.mill.scale.set(MS * (1 + .05 * Math.sin(u * 30)), MS * (1 - .07 * Math.sin(u * 30)), MS * (1 + .05 * Math.sin(u * 30))); }); P.mill.scale.setScalar(MS); P.mill.position.x = mx; for (const c of crew) { c.want = Math.PI; }
}
/** 맷돌 구멍에서 튀어나와 (x, y)로 날아감 */
export async function pop(o, x, y, { h = null, s = 1, s0 = .15, up = .9, sec = .75, spinY = 1, quiet = false } = {}) {
  const [mx, my] = PLACE.mill, z0 = .5, z1 = h ?? height(x, y), r0 = o.rotation.y; o.userData.s = s; if (!o.parent) G.scene.add(o); o.visible = true; if (!quiet) sfx('appear-up'); puff(mx, my, z0, 7, .9, '#fff3da'); stars(mx, my, z0 + .1, 9); shake(.5); await tween(sec, (u) => { o.position.copy(at(mx + (x - mx) * u, my + (y - my) * u, z0 + (z1 - z0) * u + Math.sin(u * Math.PI) * up)); const k = Math.min(1, u * 2.4); o.scale.setScalar(s * (s0 + (1 - s0) * E.back(k))); o.rotation.y = r0 + (1 - u) * spinY * 5; });
  o.position.copy(at(x, y, z1)); sfx('land'); puff(x, y, z1, 6, .7); await squash(o, s);
}
export const squash = (o, s = 1, k = .28) => tween(.4, (u) => { const q = Math.sin(u * Math.PI * 3) * (1 - u) * k; o.scale.set(s * (1 + q), s * (1 - q), s * (1 + q)); });
export const flyTo = (o, x, y, h, { up = .6, sec = .55, s = null, turn = 0 } = {}) => { const a = o.position.clone(), b = at(x, y, h), s0 = o.scale.x, r = o.rotation.y; return tween(sec, (u) => { o.position.lerpVectors(a, b, u); o.position.y += Math.sin(u * Math.PI) * up; o.rotation.y = r + turn * u; if (s != null) o.scale.setScalar(s0 + (s - s0) * u); }); };

// ───────── 낱말 → 물건 ─────────
const M = (n, s = 1, mat) => () => { const o = G.W.mesh(n, mat || 'prop'); o.userData.k = s; return o; };
/** 받침 없는 낱말 가운데 물건이 나오는 것. [만드는 함수] 또는 {fx} */
export const THING = {
  나무: [M('TreeA', .5)], 노: [M('Oar', 1.5)], 모자: [M('Hat', .95)], 바지: [M('Pants', .8)], 치마: [M('Skirt', .8)], 배: [M('Dinghy', .8), M('Pear', 1.5)], 오리: [M('Duck', .95)], 비버: [M('Beaver', .85)], 바구니: [M('Basket', .9)], 조개: [M('ShellC', 1.8), M('ShellB', 1.7)], 소라: [M('ShellA', 1.7)], 게: [M('Crab', 1.2)], 바나나: [M('Banana', 1.5)], 포도: [M('Grapes', 1.5)], 토마토: [M('Tomato', 1.5)], 오이: [M('Cucumber', 1.5)], 두부: [M('Tofu', 1.5)], 우유: [M('Milk', 1.5)], 고구마: [M('SweetPotato', 1.7)], 피자: [M('Pizza', 1.6)], 무: [M('Radish', 1.5)], 구두: [M('Shoes', 1.4)], 버스: [M('Bus', 1.5)], 기차: [M('Train', 1.5)], 토끼: [M('Rabbit', 1.3)], 개구리: [M('Frog', 1.5)], 거미: [M('Spider', 1.4)], 소: [M('Cow', 1.5)], 고기: [M('Fish0', 1.5), M('Fish2', 1.5)], 파리: null, 지도: [() => { const o = new THREE.Group(), p = paper(false, .42); p.rotation.x = -1.1; p.position.y = .16; o.add(p); return o; }], 모래: { fx: 'sand' }, 고래: { fx: 'whale' }, 나비: { fx: 'bfly' }, 비: { fx: 'rain' }, 해: { fx: 'sun' }, 파도: { fx: 'wave' }, 바다: { fx: 'sea' }, 치즈: { fx: 'cheese' }, 새: { fx: 'bird' },
}; delete THING.파리;
export const KNOWN = new Set('가구 가게 가로 가지 거리 고리 고모 고사리 고추 과자 구이 그네 기사 기러기 기타 까치 꼬리 나 나라 나사 너 네모 노루 누나 다리 다리미 대나무 대추 더 도로 도토리 도자기 두더지 두루미 드라마 라디오 로보트 마차 마루 매미 머리 메뚜기 모기 모이 무지개 미나리 미끄러 미소 바퀴 배추 버터 벼 보리 부리 비누 비누 뼈 사자 사이다 세모 세수 소나기 소나무 소리 소파 수도 수레 스키 시소 시내 아기 아래 아버지 아빠 아이 야구 어머니 어깨 여우 여자 엄지 오빠 오소리 오토바이 요리 요리사 우리 우비 우주 유리 의자 이 이마 이사 자 자두 자라 자리 자매 저 저고리 제비 제주도 조끼 주머니 주사 주사위 지게 지구 지네 지우개 차 차표 참새 채소 초 추수 카드 캐나다 커피 코 코끼리 쿠키 타자기 타조 태극기 터키 트리 파 파도타기 파리 파자마 페파 포크 표 피리 피아노 하 하마 하모니카 해바라기 호두 호루라기 호수 호미 휴지 허리 혀 후추 휘파람 기차표 고래고기 도마 도미 다시마 고라니 나이 너구리 두더쥐 사다리 모자이크 유모차 자두나무 주스 치타 코코아 키 토스트 파이 하루 그루터기 다이아 이구아나 오라 소고기 무 가위 돼지 의사 세계 시계 사과'.split(' '));
