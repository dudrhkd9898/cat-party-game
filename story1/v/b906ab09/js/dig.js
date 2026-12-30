// 보물찾기(세 번째 놀이, 앞쪽의 보물섬): 지도 앞에서 쪽지를 받아 읽고, 적힌 자리를 앞발로 팜. 한 판에 보물 셋. 보물 열두 가지를 모음(도감의 '보물')
//  · 쪽지 = 앞·뒤·왼쪽·오른쪽, 사이, 몇째, 가장 긴·짧은, 수를 견주는 문장, 수수께끼. 아이의 국어 난이도에 맞춰 나옴
//  · 앞·뒤·왼쪽·오른쪽은 화면에서 본 쪽. 틀리면 '여기는 나무통 뒤예요'처럼 판 곳을 말로 알려 주고, 두 번 틀리면 중요한 말에 색, 세 번이면 그 물건에 별
import * as THREE from 'three';
import { G, shot, wait, tween, E, height } from './stage.js';
import { at } from './world.js';
import { V, add, topRec } from './vault.js';
import { X } from './net.js';
import { my, each, fact, put, TV } from './co.js';
import { kid } from './who.js';
import { sfx } from './sound.js';
import { goal, ask, el, talkState } from './talk.js';
import { stars, puff } from './mill.js';
import { fineMesh } from './tent.js';
import { furnish, isOpen, signOf, LANDC } from './isles.js';
import { news, shout, pic } from './news.js';
import { note } from './store.js';
import { levelOf } from './level.js';
import { TREASURE } from './goods.js';
import { jo } from './ko.js';
const $ = (i) => document.getElementById(i), [CX, CY] = LANDC.B, R = (n) => Math.floor(Math.random() * n), one = (L) => L[R(L.length)];
// ───────── 섬에 놓인 것 ─────────
/** 이름표, 이름, 모양, 자리(섬 가운데에서 x, y), 반너비·반깊이, 도는 각, 막는 원 [x, y, r…], 수수께끼 */
const MARKS = [
  { id: 'boat', n: '뒤집힌 배', m: 'BoatU', x: .30, y: .96, rx: .70, ry: .32, r: .05, b: [[-.36, 0, .27], [0, 0, .30], [.36, 0, .24]], say: '바다에 떠다니던 것이에요. 지금은 뒤집혀 있어요.' },
  { id: 'palm', n: '야자나무', m: 'Palm', x: 1.66, y: .70, rx: .14, ry: .14, r: .6, s: .86, b: [[0, 0, .15]], say: '키가 아주 크고, 잎이 넓고 길어요.' },
  { id: 'rock', n: '커다란 바위', m: 'RockT', x: -1.42, y: -.64, rx: .42, ry: .34, r: 0, b: [[0, 0, .39]], say: '아주 크고 단단해요. 위에 앉아서 쉴 수 있어요.' },
  { id: 'red', n: '빨간 깃발', m: 'FlagR', x: -.62, y: .24, rx: .10, ry: .10, r: 0, b: [[0, 0, .09]], say: '바람이 불면 펄럭여요. 딸기와 색깔이 같아요.' },
  { id: 'anchor', n: '닻', m: 'Anchor', x: .16, y: -.10, rx: .26, ry: .16, r: .1, b: [[0, 0, .22]], say: '배를 멈출 때 바다에 던져요. 쇠로 만들어서 무거워요.' },
  { id: 'blue', n: '파란 깃발', m: 'FlagB', x: .94, y: .16, rx: .10, ry: .10, r: 0, b: [[0, 0, .09]], say: '바람이 불면 펄럭여요. 맑은 하늘과 색깔이 같아요.' },
  { id: 'barrel', n: '나무통', m: 'BarrelT', x: 1.62, y: -.36, rx: .19, ry: .19, r: .4, b: [[0, 0, .20]], say: '나무로 만든 둥근 것이에요. 안에 물건을 담아요.' },
  { id: 'shell', n: '조개껍데기', m: 'ShellT', x: .74, y: -.58, rx: .20, ry: .13, r: -.1, b: [[0, 0, .18]], say: '바닷가에서 볼 수 있어요. 부채처럼 생겼어요.' },
], MAPS = [-1.62, .64], PEGY = -1.10, PEGX = [-1.04, -.52, 0, .52, 1.04], PEGH = [.34, .52, .24, .66, .43], ORD = ['첫째', '둘째', '셋째', '넷째', '다섯째'], DIR = { 앞: [0, -1], 뒤: [0, 1], 왼쪽: [-1, 0], 오른쪽: [1, 0] };
const SETS = [[47, 74, 50, 38, 83], [62, 26, 59, 95, 70], [35, 53, 41, 90, 18], [81, 19, 60, 44, 78], [56, 65, 23, 99, 40], [72, 27, 88, 31, 64]], nums = () => SETS[(X.ep || 0) % SETS.length];
const inside = (x, y, m = 0) => (Math.abs(x) / (2.2 - m)) ** 2.7 + (Math.abs(y) / (1.55 - m)) ** 2.7 < 1, W = (x, y) => [CX + x, CY + y];
furnish('dig', (q) => {
  for (const L of MARKS) { q.set(fineMesh(L.m), L.x, L.y, { r: L.r, s: L.s || 1 }); for (const [x, y, r] of L.b) q.block(L.x + x, L.y + y, r); }
  q.set(fineMesh('MapS'), ...MAPS, { r: .16 }); q.block(...MAPS, .10, { seg: [MAPS[0] - .32, MAPS[1] + .05, MAPS[0] + .32, MAPS[1] - .05] });
  const plate = [], N = nums(); PEGX.forEach((x, i) => { const g = new THREE.Group(), c = document.createElement('canvas'), m = new THREE.Mesh(new THREE.PlaneGeometry(.196, .147), null); c.width = 256; c.height = 192; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; m.material = new THREE.MeshLambertMaterial({ map: t, transparent: true }); m.position.set(0, PEGH[i] - .097, .0685); g.add(fineMesh('Peg' + i), m); q.set(g, x, PEGY); q.block(x, PEGY, .07); const f = () => { const k = c.getContext('2d'); k.clearRect(0, 0, 256, 192); k.fillStyle = '#4a2a18'; k.font = '150px Jua, sans-serif'; k.textAlign = 'center'; k.textBaseline = 'middle'; k.fillText(N[i], 128, 106); t.needsUpdate = true; }; plate.push(f); f(); document.fonts?.load('40px Jua', '0').then(f).catch(() => {}); });
  for (const [n, x, y, s, r] of [['Fern2', 1.86, 1.02, .55, 0], ['Fern2', 1.72, -.98, .5, 1], ['Rock3', 1.30, .98, .5, 2], ['Rock4', -.98, .92, 1, 0], ['Rock4', 1.94, -.02, 1.1, 1]]) q.set(fineMesh(n), x, y, { s, r });
  const top = signOf('보물찾기 1등을\n기다려요', 1.0); q.set(top, -2.04, -.08, { r: .12 }); q.block(-2.04, -.08, .07); let t = 0; each((dt) => { t -= dt; if (t > 0) return; t = 1; const r = topRec('dig'); top.userData.say(r ? `보물찾기 1등\n${V.kids[r.k]?.nick} ${r.v}개` : '보물찾기 1등을\n기다려요'); }); watchAll();
});
/** 서서 시작하는 자리(지도 앞). 안 열렸으면 먼 곳 */
export const spot = () => (isOpen('dig') ? W(MAPS[0] + .04, MAPS[1] - .36) : [99, 99]);
// ───────── 자리를 말로 ─────────
const is = (L, d, x, y) => { const [a, b] = DIR[d], dx = x - L.x, dy = y - L.y, go = dx * a + dy * b, side = Math.abs(dx * b + dy * a), half = a ? L.rx : L.ry, lat = a ? L.ry : L.rx; return go > half - .16 && go < half + .74 && side < Math.max(lat + .14, .34); }, mid = (L, d) => [L.x + DIR[d][0] * (L.rx + .34), L.y + DIR[d][1] * (L.ry + .34)];
/** 고양이가 설 수 있는 곳인지 */
const free = (x, y) => inside(x, y, .24) && !MARKS.some((L) => L.b.some(([a, b, r]) => Math.hypot(x - L.x - a, y - L.y - b) < r + .16)) && !PEGX.some((p) => Math.hypot(x - p, y - PEGY) < .22) && Math.hypot(x - MAPS[0], y - MAPS[1]) > .44;
const DIRS = Object.fromEntries(MARKS.map((L) => [L.id, Object.keys(DIR).filter((d) => free(...mid(L, d)))])), PAIR = []; for (const a of MARKS) for (const b of MARKS) if (a.id < b.id) { const x = (a.x + b.x) / 2, y = (a.y + b.y) / 2, d = Math.hypot(a.x - b.x, a.y - b.y); if (d > .85 && d < 1.75 && free(x, y) && !MARKS.some((c) => c !== a && c !== b && Math.hypot(Math.max(0, Math.abs(c.x - x) - c.rx), Math.max(0, Math.abs(c.y - y) - c.ry)) < .30)) PAIR.push([a, b, x, y]); }
/** 판 곳을 말로: '나무통 뒤' */
function where(x, y) {
  const p = PEGX.map((q, i) => [Math.hypot(x - q, Math.max(0, Math.abs(y - PEGY) - .1)), i]).sort((a, b) => a[0] - b[0])[0]; let best = null, m = 9; for (const L of MARKS) { const e = Math.hypot(Math.max(0, Math.abs(x - L.x) - L.rx), Math.max(0, Math.abs(y - L.y) - L.ry)); if (e < m) { m = e; best = L; } }
  if (y < PEGY + .25 && p[0] < m) return `왼쪽에서 ${ORD[p[1]]} 말뚝 ${y < PEGY ? '앞' : '뒤'}`; const dx = (x - best.x) / (best.rx + .3), dy = (y - best.y) / (best.ry + .3); return `${best.n} ${Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? '왼쪽' : '오른쪽') : dy < 0 ? '앞' : '뒤'}`;
}
// ───────── 쪽지 ─────────
/** {t 글(*중요한 말*), ok(x, y), at 자리, by 별이 반짝일 물건의 자리, sk 배움} */
const peg = (i, t, sk = 'place') => ({ t, sk, at: [PEGX[i], PEGY - .30], by: [PEGX[i], PEGY], ok: (x, y) => Math.abs(x - PEGX[i]) < .25 && y < PEGY + .02 && y > PEGY - .66 }), side = (L, d, t) => ({ t, sk: 'place', at: mid(L, d), by: [L.x, L.y], ok: (x, y) => is(L, d, x, y) });
const MAKE = {
  near() { const L = one(MARKS.filter((q) => DIRS[q.id].length)), d = one(DIRS[L.id]); return side(L, d, `*${L.n}* *${d}*${d === '뒤' ? '를' : '을'} 파 보세요.`); },
  order() { const i = R(5), left = R(3) > 0, k = left ? i : 4 - i; return peg(i, `*${left ? '왼쪽' : '오른쪽'}에서 ${ORD[k]}* 말뚝 앞을 파 보세요.`); },
  long() { const s = R(2); return peg(s ? 3 : 2, `*가장 ${s ? '긴' : '짧은'}* 말뚝 앞을 파 보세요.`); },
  between() { const [a, b, x, y] = one(PAIR), f = R(2) ? [a, b] : [b, a]; return { t: `*${jo(f[0].n, '과', '와')} ${f[1].n} 사이*를 파 보세요.`, sk: 'place', at: [x, y], by: [x, y], ok: (u, v) => { const dx = b.x - a.x, dy = b.y - a.y, l = Math.hypot(dx, dy), s = ((u - a.x) * dx + (v - a.y) * dy) / l / l; return s > .2 && s < .8 && Math.abs((u - a.x) * dy - (v - a.y) * dx) / l < .36; } }; },
  not() { if (R(2)) { const [a, b] = R(2) ? ['red', 'blue'] : ['blue', 'red'], L = MARKS.find((q) => q.id === a), O = MARKS.find((q) => q.id === b), d = one(DIRS[L.id]); return side(L, d, `${O.n}이 아니에요. *${L.n}* *${d}*${d === '뒤' ? '를' : '을'} 파 보세요.`); } const L = one(MARKS.filter((q) => DIRS[q.id].length > 1)), D = [...DIRS[L.id]].sort(() => Math.random() - .5), [d, o] = D; return side(L, d, `*${L.n}* ${o}${o === '뒤' ? '가' : '이'} 아니에요. *${d}*${d === '뒤' ? '를' : '을'} 파 보세요.`); },
  riddle() { const L = one(MARKS.filter((q) => DIRS[q.id].length)), d = one(DIRS[L.id]); return side(L, d, `${L.say} 이것의 *${d}*${d === '뒤' ? '를' : '을'} 파 보세요.`); },
  number(lv) { const N = nums(), i = R(5), v = N[i], S = [...N].sort((a, b) => a - b), t = '수가 적힌 말뚝 앞을 파 보세요.', a = R(lv > 1 ? 4 : 3); if (a === 0) return peg(N.indexOf(S[4]), `*가장 큰* ${t}`, 'compare'); if (a === 1) return peg(N.indexOf(S[0]), `*가장 작은* ${t}`, 'compare'); if (a === 2) return peg(i, v % 10 ? `*10개씩 묶음 ${Math.floor(v / 10)}개와 낱개 ${v % 10}개*인 ${t}` : `*10개씩 묶음 ${v / 10}개*인 ${t}`, 'bundle'); return R(2) ? peg(i, `*${v - 1}보다 1만큼 더 큰* ${t}`, 'near100') : peg(i, `*${v - 1 - R(2)}보다 크고 ${v + 1 + R(2)}보다 작은* ${t}`, 'compare'); },
}, PLAN_ = [[['near'], ['order', 'long'], ['between']], [['near', 'long', 'order'], ['between', 'not'], ['riddle', 'number']], [['not', 'between'], ['number'], ['riddle']]];
const clue = (lv, i, last) => { for (let k = 0; ; k++) { const c = MAKE[one(PLAN_[lv][i])](lv); if (k > 9 || !last || Math.hypot(c.at[0] - last.at[0], c.at[1] - last.at[1]) > .7) return c; } };
/** 묻힌 보물: 뒤로 갈수록 귀한 것. 아직 없는 것이 더 잘 나옴 */
function treasure(i) { const own = V.own[kid()] || {}, u = Math.random(), r = u < [.10, .22, .34][i] ? 3 : u < [.38, .60, .76][i] ? 2 : 1, L = TREASURE.filter((q) => q.r === r), N = L.filter((q) => !own[q.id]); return N.length && Math.random() < .72 ? one(N) : one(L); }
// ───────── 파는 모습(모든 기기) ─────────
const seen = [0, 0, 0], holes = []; let on = false;
/** 앞발로 번갈아 파기 */
function paw(c, sec) { let t = 0; return new Promise((ok) => { const off = each((dt) => { t += dt; const u = t / .15, k = Math.floor(u) % 2; c.clip = [k ? 'Punch_Jab' : 'Punch_Cross', .10 + (u % 1) * .20]; c.tilt = .42 * Math.min(1, t * 7, Math.max(0, sec - t) * 7); if (t >= sec) { off(); c.clip = null; c.tilt = 0; ok(); } }); }); }
function hole(x, y) { const g = fineMesh('HoleD'); g.position.copy(at(x, y, height(x, y) + .002)); g.rotation.y = Math.random() * 6; g.scale.setScalar(.01); G.scene.add(g); const q = { g, x, y }; holes.push(q); if (holes.length > 9) gone(holes[0]); return q; }
const gone = (q) => { const i = holes.indexOf(q); if (i < 0) return; holes.splice(i, 1); tween(.8, (u) => q.g.scale.setScalar(Math.max(.001, (1 - u) * .86))).then(() => G.scene.remove(q.g)); };
async function show(s, v) {
  const c = G.team[s], x = v.x, y = v.y, mine = s === my(); if (!c) return; if (c !== G.me) c.want = null; const q = hole(x, y); const p = paw(c, 1.35); for (let i = 0; i < 7; i++) { sfx(i % 2 ? 'flop' : 'land', { v: mine || TV() ? .34 : .16, r: 1.25 + Math.random() * .3 }); puff(x + (Math.random() - .5) * .16, y, height(x, y) + .06, 3, .5, '#f0d3a0'); tween(.16, (u) => q.g.scale.setScalar((i + u) / 7 * .86 + .01)); await wait(.18); } await p; if (mine && v.id) aside(c, x, y);
  if (v.id) await chest(x, y, v.id, mine); else if (v.crab) await crab(x, y); setTimeout(() => gone(q), 9000);
}
/** 보물 상자에 끼이지 않게 옆으로 비켜서서 바라봄 */
function aside(c, x, y) { const S_ = [-1, 1].map((d) => [x + d * .50, y + .03]).filter(([a, b]) => free(a - CX, b - CY)), [a, b] = S_.sort((p, q) => Math.hypot(p[0] - c.x, p[1] - c.y) - Math.hypot(q[0] - c.x, q[1] - c.y))[0] || [x, y + .46], x0 = c.x, y0 = c.y; sfx('jump', { v: .4 }); tween(.34, (u) => { c.x = x0 + (a - x0) * u; c.y = y0 + (b - y0) * u; c.lift = Math.sin(u * Math.PI) * .16; }).then(() => { c.lift = 0; c.want = a < x ? .7 : a > x ? -.7 : 0; }); }
/** 보물 상자가 올라와 열리고, 보물이 떠오름 */
async function chest(x, y, id, mine) {
  const T = TREASURE.find((q) => q.id === id), g = new THREE.Group(), lid = new THREE.Group(), L = fineMesh('ChestL'), J = fineMesh(T.m), h = height(x, y); L.position.set(0, 0, 0); lid.add(L); lid.position.set(0, .150, -.100); g.add(fineMesh('ChestB'), lid); g.position.copy(at(x, y, h - .30)); g.scale.setScalar(1.05); G.scene.add(g); sfx('appear-up', { v: .6, r: .9 }); puff(x, y, h + .1, 9, 1, '#f0d3a0');
  await tween(.62, (u) => { g.position.y = h - .30 + .30 * E.back(u); g.rotation.y = Math.sin(u * 14) * .10 * (1 - u); }); sfx('box-open', { v: .9 }); J.scale.setScalar(.01); J.position.copy(at(x, y, h + .2)); G.scene.add(J); stars(x, y, h + .35, 16, '#ffd65a'); tween(.45, (u) => { lid.rotation.x = -1.95 * E.back(u); });
  await tween(.75, (u) => { J.scale.setScalar(Math.max(.01, 1.5 * E.back(Math.min(1, u * 1.2)))); J.position.y = h + .16 + .36 * E.out(u); J.rotation.y = -1.4 * (1 - u); }); if (T.r > 1) { stars(x, y, h + .75, 22, T.r > 2 ? '#fff3c0' : '#ffd65a'); if (T.r > 2) sfx('crown', { v: .8 }); }
  const t0 = G.t; await tween(mine ? 2.5 : 2.1, () => { J.position.y = h + .52 + Math.sin((G.t - t0) * 3) * .022; J.rotation.y = Math.sin((G.t - t0) * 1.5) * .5; }); tween(.4, (u) => { J.scale.setScalar(Math.max(.001, 1.5 * (1 - u))); g.scale.setScalar(Math.max(.001, 1.05 * (1 - u))); }).then(() => G.scene.remove(g, J));
}
/** 꽃게가 튀어나와 바다로 달아남 */
async function crab(x, y) { const g = fineMesh('CrabT'), h = height(x, y), d = x > CX ? 1 : -1; g.scale.setScalar(.9); g.position.copy(at(x, y, h - .1)); G.scene.add(g); sfx('jump', { v: .6, r: 1.3 }); await tween(.42, (u) => { g.position.y = h + .02 + Math.sin(u * Math.PI) * .42; g.rotation.y = u * 6.28; }); await wait(.25); const x1 = CX + d * 2.75; tween(2.1, (u) => { g.position.x = x + (x1 - x) * u; g.position.z = -(y - .10 * Math.sin(u * 9)); g.position.y = (u < .8 ? h : h - (u - .8) * 3.4) + Math.abs(Math.sin(u * 40)) * .02; g.rotation.y = 0; }).then(() => { G.scene.remove(g); G.W.water.userData.ring?.(x1, y, .5); }); await wait(.5); }
function watchAll() { if (on) return; on = true; for (const s of [0, 1, 2]) seen[s] = fact('dg.' + s)?.n || 0; each(() => { for (const s of [0, 1, 2]) { const v = fact('dg.' + s); if (!v || v.n === seen[s]) continue; seen[s] = v.n; if (!G.rush && s !== my()) show(s, v); } }); }
/** 새 보물 소식 */
export function digNews() { let old = fact('dgn')?.n; each(() => { const v = fact('dgn'); if (!v || v.n === old) return; old = v.n; if (G.rush) return; const T = TREASURE.find((q) => q.id === v.id), nick = V.kids[X.get('slot' + v.s)?.kid]?.nick; if (T && nick) news([`${nick}, 보물을 찾았어요!`, pic(T.id), T.n]); }); }
// ───────── 한 판 ─────────
const html = (t) => t.replace(/\*([^*]+)\*/g, '<b>$1</b>'), plain = (t) => t.replace(/\*/g, '');
export async function dig() {
  const m = G.me, s = my(), k = kid(), D = $('dig'), B = document.body.classList, lv = levelOf(k, '국'); let n = R(1e6) * 10, out = false; const paper = el('div', 'paper'), text = el('p'), top = el('small'), bag = el('div', 'bag'), scoop = el('button', 'scoop', '파기!'), quit = el('button', 'quiet', '그만하기'), go = el('button', 'go', '찾으러 가요!'); paper.append(top, text, go); D.replaceChildren(paper, bag, scoop, quit);
  B.add('dig_'); const got = [], bagUp = () => bag.replaceChildren(...[0, 1, 2].map((i) => { const d = el('i', got[i] ? 'on' : ''); if (got[i]) d.append(pic(got[i].id)); return d; })), xy = () => [m.x - CX, m.y - CY], front = () => { let [x, y] = xy(); x += Math.sin(m.face) * .24; y -= Math.cos(m.face) * .24; if (!inside(x, y, .12)) [x, y] = xy(); return [x, y]; };
  let last = null, tip_ = 0; const glow = each((dt) => { tip_ -= dt; if (!last || last.miss < 3 || tip_ > 0 || !G.on) return; tip_ = .7; const [x, y] = last.miss > 3 ? last.at : last.by; stars(CX + x, CY + y, last.miss > 3 ? .12 : .55, 6, '#ffd65a'); });
  try {
    for (let i = 0; i < 3 && !out; i++) {
      const c = last = Object.assign(clue(lv, i, last), { miss: 0 }); let tries = 0; if (window.__dig) window.__dig.c = c; top.textContent = `${ORD[i]} 쪽지`; text.innerHTML = html(c.t); paper.classList.remove('hint'); D.classList.add('big'); bagUp(); G.on = false; D.hidden = false; sfx('turn');
      await new Promise((ok) => { go.onclick = () => { sfx('go'); ok(); }; if (talkState.quick) setTimeout(ok, 200); }); D.classList.remove('big'); shot('follow'); G.on = true; m.want = null;
      for (let found = false; !found && !out;) {
        const act = await new Promise((ok) => { const kd = (e) => { if (e.code === 'Space' && !e.repeat) { e.preventDefault(); end(1); } }, off = each(() => { const [x, y] = xy(); if (y > 1.75 || !inside(x, y, -.35)) end(0); }), end = (v) => { off(); removeEventListener('keydown', kd); scoop.onclick = quit.onclick = null; ok(v); }; scoop.onclick = () => end(1); quit.onclick = () => { sfx('tap'); end(0); }; addEventListener('keydown', kd); if (talkState.quick) setTimeout(() => { [m.x, m.y] = W(...c.at); m.px = m.x; m.py = m.y; end(1); }, 260); });
        if (!act) { out = true; break; } const [x, y] = front(), [mx, my_] = xy(), good = c.ok(x, y) || c.ok(mx, my_), T = good ? treasure(i) : null; tries++; G.on = false; m.path = null; m.want = null; D.classList.add('busy'); shot({ x: CX + x, y: CY + y + .02, h: .34, w: innerHeight > innerWidth ? 2.3 : 3.4, pit: 30 }, { speed: 3.4 }); const v = { n: ++n, x: +(CX + x).toFixed(2), y: +(CY + y).toFixed(2), ...(T ? { id: T.id } : { crab: tries === 1 || R(3) === 0 }) }; put('dg.' + s, v); const p = show(s, v);
        note({ kind: '보물찾기', q: '보물찾기', target: plain(c.t), read: where(x, y), ok: good, tries, sk: c.sk });
        if (good) { found = true; await wait(2.2); const fresh = !V.own[k]?.[T.id]; add('own', { k, w: T.id }); if (fresh) add('coin', { k, u: 'new.' + T.id, v: 2 }); put('dgn', { n: R(1e9), s, id: T.id }); add('rec', { k, g: 'dig', v: (V.rec[k]?.dig?.best?.v || 0) + 1 }); m.feel('joy', 3, true); sfx(T.r > 2 ? 'fanfare' : 'win', { v: .7 }); shout(`${T.n}!`, fresh ? '새로운 보물이에요!' : T.t, 2.4, 'low' + (T.r > 1 ? ' gold' : '')); await p; got.push(T); bagUp(); sfx('get'); }
        else { c.miss++; await p; m.feel('sad', 1.6, true); const w = where(x, y); if (c.miss >= 2) paper.classList.add('hint'); await shout('여기가 아니에요', `여기는 ${w}${/뒤$/.test(w) ? '예요' : '이에요'}`, 2.3); if (c.miss === 3) { goal('별이 반짝이는 곳을 봐요'); setTimeout(() => goal(null), 3600); } }
        D.classList.remove('busy'); if (!found) { shot('follow'); G.on = true; }
      }
    }
    last = null; D.hidden = true; G.on = false; if (got.length === 3) { sfx('fanfare', { v: .7 }); await shout('보물 셋을 모두 찾았어요!', got.map((q) => q.n).join(', '), 2.6, 'gold'); if (!talkState.quick) return await ask([['한 번 더!', 1], ['그만하기', 0]]) === 1; }
  } finally { glow(); D.hidden = true; D.classList.remove('big', 'busy'); B.remove('dig_'); goal(null); }
  return false;
}
window.__dig = { MARKS, where, clue, PAIR, DIRS, MAKE, nums };
