// 낚시(캠핑장): 얕은 곳은 쉬운 문제와 평범한 물고기, 깊은 곳은 어려운 문제와 가끔 희귀한 물고기. 크기는 잡을 때마다 다르고 큰 것일수록 드묾
//  · 무엇이 얼마나 큰지는 찌를 던질 때 정해져서, 물속 그림자의 크기로 미리 보임(이름은 모름)
//  · 잡은 것은 지워지지 않는 저장(vault 의 fish)에 적힘. 가장 큰 물고기는 연못 뒤의 판과 TV 왼쪽 위에 나옴(1등만 보여 줌)
import * as THREE from 'three';
import { G, shot, wait, tween, E, height } from './stage.js';
import { at } from './world.js';
import { V, add, topFish, dayOf } from './vault.js';
import { X } from './net.js';
import { my, kids, each, fact, put, TV, SHAPE, mark } from './co.js';
import { kid } from './who.js';
import { sfx } from './sound.js';
import { goal, el, talkState } from './talk.js';
import { FISH, fishMesh, fishScale, isRare, byId } from './goods.js';
import { stars, puff } from './mill.js';
import { coin } from './room.js';
import { fineMesh } from './tent.js';
import { sheet } from './tale.js';
import { jo } from './ko.js';
const $ = (i) => document.getElementById(i), UP = new THREE.Vector3(0, 1, 0), WATER = -.115;
export const POND = [-4.95, .85], RIM = [1.32, 1.06], REC = [-4.86, 2.52];
/** 깊은 곳에서 내는 어려운 배움(얕은 곳은 수학의 모든 배움을 쉬운 판으로) */
export const HARD = ['ten', 'sub3', 'add10', 'sub10', 'seq', 'add2', 'sub2', 'story', 'mix', 'bundle', 'chart', 'clock', 'three', 'split', 'same', 'samed', 'big3', 'between', 'riddle', 'clock2', 'rule', 'table', 'count3', 'long', 'cells', 'chain', 'fit', 'make', 'hide', 'queue', 'halve', 'step1', 'tale2', 'tale3'];
const nickOf = (k) => V.kids[k]?.nick || '친구', pic = (id, c = '') => { const i = new Image(); i.src = `img/g-${id}.webp`; i.alt = ''; i.draggable = false; if (c) i.className = c; return i; };

// ───────── 무엇이 얼마나 큰지 ─────────
/** 깊은 곳에서 희귀한 물고기가 나올 확률: 처음 28%, 안 나올 때마다 7%씩 올라 많아야 60%(열 번에 서너 번쯤). 희귀한 것 넷에 하나는 별 셋 */
const dryK = () => 'nb-dry-' + kid(), dry = () => { try { return +localStorage.getItem(dryK()) || 0; } catch { return 0; } }, setDry = (n) => { try { localStorage.setItem(dryK(), n); } catch { /* 저장을 못 쓰는 곳 */ } };
/** 크기: 작은 것이 흔하고 큰 것은 드묾(s 가 클수록 큰 것이 자주) */
export function sizeOf(f, deep, rnd = Math.random) { const s = deep ? .25 : .20; let x = 2; while (x > 1) x = -s * Math.log(1 - rnd()); return Math.round(f.lo + (f.hi - f.lo) * x); }
export function bite(deep) {
  if (window.__force) { const [id, cm] = window.__force; return { f: FISH.find((q) => q.id === id), cm }; }      // 시험용
  let r = 1; if (deep) { const n = dry(); if (Math.random() < Math.min(.60, .28 + .07 * n)) { r = Math.random() < .25 ? 3 : 2; setDry(0); } else setDry(n + 1); }
  const own = V.own[kid()] || {}, C = FISH.filter((q) => q.r === r), N = C.filter((q) => !own[q.id]), L = N.length && Math.random() < .65 ? N : C, f = L[Math.floor(Math.random() * L.length)]; return { f, cm: sizeOf(f, deep) };
}
/** 크기를 떠올리게 하는 말 */
const LIKE = [[6, '지우개만 해요'], [11, '크레파스만 해요'], [19, '연필만 해요'], [27, '필통만 해요'], [36, '공책보다 길어요'], [52, '책가방만 해요'], [68, '고양이보다 길어요!'], [82, '우산만큼 길어요!'], [999, '야구 방망이만큼 길어요!']], like = (cm) => LIKE.find(([n]) => cm <= n)[1];

// ───────── 고르기 ─────────
/** 얕은 곳(1), 깊은 곳(2), 그만하기(0) */
export const spot = () => new Promise((ok) => {
  const m = $('spot'), two = el('div', 'two'), end = (v) => { m.hidden = true; m.replaceChildren(); ok(v); }, card = (v, c, t, q, s, L) => { const b = el('button', 'sp ' + c), w = el('div', 'deepw'); for (const [id, k] of L) w.append(pic(id, k)); if (v === 2) w.append(el('i', 'twk a', '★'), el('i', 'twk b', '★')); b.append(w, el('b', '', t), el('em', '', q), el('small', '', s)); b.onclick = () => { sfx('tap'); end(v); }; return b; }, stop = el('button', '', '그만하기'); stop.onclick = () => { sfx('tap'); end(0); };
  two.append(card(1, 'lo', '얕은 곳', '쉬운 문제', '평범한 물고기가 살아요', [['f2', 'p1'], ['f9', 'p2'], ['f6', 'p3']]), card(2, 'hi', '깊은 곳', '어려운 문제', '가끔 희귀한 물고기가 나와요', [['f19', 'p4']])); m.replaceChildren(el('h2', '', '어디에 찌를 던질까요?'), two, stop); m.hidden = false;
});

// ───────── 낚시 한 판 ─────────
/** quiz(배움, 문제 이름, 단계) → 풀었으면 참('easy' = 도중에 쉬운 문제로 바꿈), skill(배움들) → 낼 배움 */
export async function fish(quiz, skill, MATHS) {
  const n = await spot(); if (!n) return; const deep = n === 2, m = G.me, a = Math.atan2(POND[0] - m.x, -(POND[1] - m.y)), d = Math.hypot(m.x - POND[0], m.y - POND[1]), L = deep ? Math.max(.8, Math.min(1.45, d + .05)) : Math.max(.5, Math.min(.72, d - .3)), to = [m.x + Math.sin(a) * L, m.y - Math.cos(a) * L]; let c = bite(deep);
  m.want = a; put('rod.' + my(), { x: to[0], y: to[1], n, cm: c.cm }); sfx('swish'); shot({ x: (m.x + to[0]) / 2, y: (m.y + to[1]) / 2 + .05, h: .34, w: 3.3, pit: 30 }); await wait(1.7); sfx('splash', { v: .5 }); const big = c.cm >= 45; if (big) sfx('bell-pick', { v: .6, r: .7 }); goal(big ? '커다란 그림자예요! 문제를 풀어서 끌어 올려요' : '입질이 왔어요! 문제를 풀어서 끌어 올려요'); await wait(big ? 1.9 : 1.3); goal(null);
  const ok = await quiz(skill(deep ? HARD : MATHS), deep ? '깊은 곳 문제' : '얕은 곳 문제', deep ? 2 : 0); if (!ok) { put('rod.' + my(), 0); return; }
  /* 깊은 곳에서 쉬운 문제로 바꾸었으면 얕은 곳의 물고기가 잡힘 */ const moved = deep && ok === 'easy' && isRare(c.f); if (moved) c = bite(false); const R = land(c); put('rod.' + my(), 0); await wait(1.2); await card(c, { ...R, moved });
}
/** 저장에 적고, 처음 만난 것인지와 기록을 깬 것인지를 알려 줌 */
function land({ f, cm }) {
  const k = kid(), fresh = !V.own[k]?.[f.id], B = V.fish[k]?.best || {}, mine = Math.max(0, ...Object.values(B).map((q) => q.cm)), same = B[f.id]?.cm || 0, top = topFish(), day = topFish(dayOf()); add('fish', { k, id: f.id, cm }); if (fresh) { add('own', { k, w: f.id }); add('coin', { k, u: 'new.' + f.id, v: 2 }); }
  const isle = cm > (top?.cm || 0), today = cm > (day?.cm || 0); put('got.' + my(), { id: f.id, n: Math.floor(Math.random() * 1e9), cm, ...(isle ? { top: 1 } : {}) }); return { fresh, mine, same, top, isle, today };
}
/** 잡은 것을 크게 보여 줌: 크기가 0부터 올라가고, 자에 내 최고와 1등이 표시되어 있음 */
const card = ({ f, cm }, o) => new Promise((ok) => {
  const m = $('prize'), c = el('div', 'card fishy' + (isRare(f) ? ' rare' : '')), b = el('button', 'go', '좋아요!'), num = el('b', '', '0'), size = el('div', 'size'), rule = el('div', 'rule'), fill = el('i', 'fill'), msg = el('p', 'msg', ' '), P = el('div', 'pic'), flag = (cls, v, t) => { if (!v) return; const q = el('span', 'flag ' + cls, t); q.style.left = Math.min(97, v) + '%'; if (v > 72) q.classList.add('r'); else if (v < 20) q.classList.add('l'); rule.append(q); };
  size.append(num, el('small', '', 'cm')); rule.append(fill); for (let i = 0; i <= 10; i++) { const t = el('u', i % 5 ? '' : 'big', i % 5 ? '' : String(i * 10)); t.style.left = i * 10 + '%'; rule.append(t); } if (o.mine && (!o.top || o.top.k !== kid() || o.top.cm !== o.mine)) { flag('me', o.mine, '내 최고'); c.classList.add('two_'); } if (o.top) flag('top', o.top.cm, `1등 ${nickOf(o.top.k)}`);
  P.append(pic(f.id)); if (o.fresh) { const n = el('span', 'new', '처음 만났어요!'); n.append(coin('+2')); P.append(n); } c.append(el('p', 'tag', o.moved ? '얕은 곳의 물고기가 잡혔어요' : isRare(f) ? '희귀한 물고기!' : '평범한 물고기'), P, el('h2', '', f.n), size, rule, msg, b); m.replaceChildren(c); m.hidden = false; sfx(isRare(f) ? 'crown' : 'get');
  const quick = talkState.quick, T = quick ? .05 : .7 + cm / 100 * 2.1, t0 = performance.now(); let ten = 0, over = false;
  const last = () => { if (over) return; over = true; num.textContent = cm; fill.style.width = cm + '%'; c.classList.add('done'); if (o.isle) { const w = rule.querySelector('.flag.top'); if (w) w.textContent = '지난 ' + w.textContent; c.classList.add('king'); sfx('crown'); sfx('fanfare', { v: .8 }); } else if (o.mine && cm > o.mine) sfx('fanfare', { v: .6 }); else sfx('get', { v: .7 }); msg.textContent = o.isle ? '섬에서 가장 큰 물고기예요!' : o.today ? '오늘 잡은 것 가운데 가장 커요!' : o.mine && cm > o.mine ? '내가 잡은 것 가운데 가장 커요!' : o.same && cm > o.same ? `내 ${f.n} 가운데 가장 커요! (전에는 ${o.same}cm)` : like(cm); };
  const step = () => { if (over || m.hidden) return; const u = Math.min(1, (performance.now() - t0) / 1000 / T), v = cm * (1 - Math.pow(1 - u, 2.2)), n = Math.floor(v / 10); num.textContent = Math.round(v); fill.style.width = v + '%'; P.style.setProperty('--k', .55 + .45 * v / cm); if (n > ten) { ten = n; sfx('bell-pick', { v: .45, r: .75 + n * .09 }); } if (u >= 1) last(); else requestAnimationFrame(step); }; step();
  b.onclick = () => { if (!over) { last(); return; } sfx('tap'); m.hidden = true; ok(); }; if (quick) setTimeout(() => { last(); m.hidden = true; ok(); }, 300);
});

// ───────── 모든 기기에서 보이는 것 ─────────
const stretch = (o, a, b) => { const d = b.clone().sub(a), l = d.length(); o.position.copy(a).addScaledVector(d, .5); o.scale.set(1, l, 1); o.quaternion.setFromUnitVectors(UP, d.normalize()); };
/** 물속 그림자: 가장자리가 흐린 물고기 모양 */
let shT = null; const shade = () => { if (!shT) { const c = document.createElement('canvas'); c.width = 256; c.height = 128; const g = c.getContext('2d'); g.filter = 'blur(5px)'; g.fillStyle = '#0d3a46'; g.beginPath(); g.ellipse(108, 64, 76, 34, 0, 0, 7); g.fill(); g.beginPath(); g.moveTo(168, 64); g.lineTo(232, 30); g.lineTo(218, 64); g.lineTo(232, 98); g.closePath(); g.fill(); g.beginPath(); g.ellipse(120, 28, 22, 12, -.5, 0, 7); g.ellipse(120, 100, 22, 12, .5, 0, 7); g.fill(); shT = new THREE.CanvasTexture(c); shT.colorSpace = THREE.SRGBColorSpace; } const o = new THREE.Mesh(new THREE.PlaneGeometry(1, .5).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: shT, transparent: true, depthWrite: false, opacity: 0, fog: false })); o.renderOrder = 2; return o; };
/** 저마다의 낚싯대와 찌, 물속 그림자 */
export function rods(mesh) {
  const R = [null, null, null]; each((dt) => {
    for (const s of kids()) {
      const v = fact('rod.' + s), m = G.team[s]; if (!v || !m) { if (R[s]) { G.scene.remove(R[s].g); R[s] = null; } continue; }
      if (!R[s]) { const g = new THREE.Group(), pole = new THREE.Mesh(new THREE.CylinderGeometry(.008, .015, 1, 8), new THREE.MeshLambertMaterial({ color: '#8a5a34' })), ln = new THREE.Mesh(new THREE.CylinderGeometry(.003, .003, 1, 5), new THREE.MeshBasicMaterial({ color: '#ffffff' })), bob = mesh('BuoyRed'), sh = shade(); bob.scale.setScalar(.30); g.add(pole, ln, bob, sh); G.scene.add(g); R[s] = { g, pole, ln, bob, sh, t: 0, age: 0, a: Math.random() * 6 }; }
      const r = R[s], T = G.t * 3; r.t = Math.min(1, r.t + G.dt / .7 || r.t + .03); const on = r.t >= 1; if (on) r.age += dt; const tug = on && r.age > 1.6 ? Math.max(0, Math.sin(G.t * 2.3) * Math.sin(G.t * 7.1)) : 0, h0 = at(m.x, m.y, height(m.x, m.y) + .26), b = at(v.x, v.y, WATER + .015 + Math.sin(T) * .015 - tug * .06), tip = h0.clone().lerp(b, .55); tip.y = h0.y + .52 - tug * .10; const bp = h0.clone().lerp(b, E.out(r.t)); bp.y += Math.sin(r.t * Math.PI) * .5; stretch(r.pole, h0, tip); stretch(r.ln, tip, bp); r.bob.position.copy(bp);
      /* 그림자: 멀리서 다가와 찌 둘레를 맴돎. 길이는 물고기 크기대로 */ const z = .20 + (v.cm || 20) * .0082, near = Math.min(1, r.age / 1.7), w = .10 + z * .30 + (1 - E.out(near)) * .75, sp = .9 - z * .35; r.a += dt * sp * (1 + (1 - near)); const x = v.x + Math.cos(r.a) * w, y = v.y + Math.sin(r.a) * w * .7, k = Math.min(1, Math.hypot((x - POND[0]) / (RIM[0] * .95), (y - POND[1]) / (RIM[1] * .95))), q = k >= 1 ? .985 : 1; r.sh.position.set(POND[0] + (x - POND[0]) * q, WATER + .012, -(POND[1] + (y - POND[1]) * q)); r.sh.rotation.y = r.a + Math.PI / 2 + Math.sin(G.t * 5) * .10; r.sh.scale.set(z, 1, z * (1 + Math.sin(G.t * 5) * .05)); r.sh.material.opacity = Math.min(.62, r.age * .6);
      if (on && Math.random() < (tug > .3 ? .08 : .02)) G.W.water.userData.ring?.(v.x, v.y, .5);
    }
  });
}
/** 잡은 물고기가 고양이 머리 위로 올라오고(크기대로) 크기가 적힘. 섬 1등이 바뀌면 모두에게 알림 */
export function gots(other) {
  const seen = [0, 1, 2].map((s) => fact('got.' + s)?.n); each(() => {
    for (const s of kids()) {
      const v = fact('got.' + s), m = G.team[s]; if (!v || v.n === seen[s]) continue; seen[s] = v.n; const q = byId(v.id); if (!m || !q || G.rush) continue; if (!v.cm) { other(q, m); continue; }
      const o = new THREE.Group(), f = fishMesh(G.W, q), len = .22 + v.cm * .0078, z = fishScale(q, len), w_ = sheet(.44, .36, (g, W, H) => { g.font = '150px Jua, sans-serif'; g.lineWidth = 26; g.lineJoin = 'round'; g.strokeStyle = '#5a3624'; g.strokeText(v.cm + 'cm', W / 2, H / 2 + 6); g.fillStyle = v.top ? '#ffd65a' : '#fffdf7'; g.fillText(v.cm + 'cm', W / 2, H / 2 + 6); }, { glow: true }), t = new THREE.Sprite(new THREE.SpriteMaterial({ map: w_.material.map, transparent: true, depthTest: false, fog: false })); f.scale.setScalar(z); f.position.set(0, -q.mid[1] * z, 0); o.add(f); G.scene.add(o, t); t.renderOrder = 6; stars(m.x, m.y, 1, v.top ? 30 : 14, isRare(q) ? '#ffd65a' : '#fff3c0'); sfx('splash', { v: .4 }); m.feel('wow', v.top ? 3.4 : 2, true); if (v.top) news(s, q, v.cm);
      const T = v.top ? 4.2 : 2.8; tween(T, (u) => { const k = Math.min(1, u * T * 1.6), a = u > .9 ? (1 - u) / .1 : 1; o.position.copy(at(m.x, m.y, (m.h || 0) + .56 + len * (q.tall ? .5 : .38) + .12 * E.back(k))); o.rotation.y = Math.sin(u * T * 1.7) * .55; o.scale.setScalar(Math.max(.001, Math.min(1, k * 1.4) * a)); t.position.copy(o.position); t.position.y += len * (q.tall ? .5 : .38) + .14; const b = Math.max(.001, E.back(k) * a) * (v.top ? 1.25 : 1); t.scale.set(.44 * b, .16 * b, 1); }).then(() => { G.scene.remove(o, t); t.material.map.dispose(); t.material.dispose(); });
    }
  });
}
/** 섬 1등이 바뀐 소식(누가 무엇을 얼마나) */
let nt = 0; function news(s, q, cm) { const n = $('news'); clearTimeout(nt); n.replaceChildren(); n.insertAdjacentHTML('beforeend', mark(s)); n.append(pic(q.id), el('b', '', `${nickOf(X.get('slot' + s)?.kid)}, ${cm}cm ${q.n}! 새로운 1등이에요`)); n.hidden = false; n.classList.remove('pop'); void n.offsetWidth; n.classList.add('pop'); if (TV()) { sfx('crown'); sfx('fanfare', { v: .7 }); } nt = setTimeout(() => { n.hidden = true; }, 5200); }

// ───────── 가장 큰 물고기 판 ─────────
const LX = -.475, CM = .0095, sig = (q) => (q ? [q.k, q.id, q.cm, nickOf(q.k)].join() : '');
/** 연못 뒤의 나무판: 물고기는 자에 맞추어 실제 크기 비율로 달림 */
export function record(prop) {
  const g = new THREE.Group(), body = fineMesh('RecB'); if (!body) return null; body.traverse((o) => { o.receiveShadow = false; }); g.add(body); const text = (w, k, y, z, f, size = 512) => { const t = sheet(w, k, f, { size, two: false }); t.position.set(0, y, z); g.add(t); return t; }, fit = (c, s, w, z0) => { let z = z0; c.font = `${z}px Jua, sans-serif`; while (c.measureText(s).width > w && z > 20) c.font = `${z -= 3}px Jua, sans-serif`; };
  text(.90, .17, 1.292, .062, (c, W, H) => { c.fillStyle = '#5a3018'; fit(c, '가장 큰 물고기', W * .94, 78); c.fillText('가장 큰 물고기', W / 2, H / 2 + 4); }); text(1.06, .065, .388, .052, (c, W, H) => { c.fillStyle = '#6b4630'; c.font = '40px Jua, sans-serif'; for (let i = 0; i <= 10; i++) { const x = W / 2 + (LX + i * 10 * CM) / 1.06 * W; c.fillText(String(i * 10), Math.max(14, Math.min(W - 34, x)), H / 2 + 6); } }, 1024);
  let now_ = null, was = 'x', held = null; const plate = text(1.06, .145, .262, .056, (c, W, H) => { c.fillStyle = '#4a2a18'; const q = now_, s = q ? `${nickOf(q.k)}  ${q.cm}cm` : '첫 번째 1등은 누구일까요?'; fit(c, s, W * .92, q ? 104 : 74); c.fillText(s, W / 2, H / 2 + 6); }, 1024);
  const show = () => { const q = topFish(), k = sig(q); if (k === was) return; const first = was === 'x'; was = k; now_ = q; plate.userData.paint(); if (held) { g.remove(held); held = null; } if (!q) return; const f = byId(q.id); if (!f) return; held = new THREE.Group(); const o = fishMesh(G.W, f), len = q.cm * CM, z = fishScale(f, len); o.scale.setScalar(z); if (f.tall) { o.rotation.z = Math.PI / 2; o.position.set(f.mid[1] * z, -f.mid[0] * z, 0); } else o.position.set(-f.mid[0] * z, -f.mid[1] * z, 0); held.add(o); held.position.set(LX + len / 2, .835, .06 + len * .10); g.add(held); if (!first && !G.rush) { const [x, y] = REC; stars(x, y - .1, 1.1, 26, '#ffd65a'); puff(x, y - .2, .8, 8, 1.1); tween(.6, (u) => held?.scale.setScalar(Math.max(.01, E.back(u)))); } };
  prop(g, ...REC, { r: .07 }); G.blocks.push({ x: REC[0], y: REC[1], r: .13, seg: [REC[0] - .62, REC[1] - .04, REC[0] + .62, REC[1] + .04] }); let t = 0; each((dt) => { t -= dt; if (t < 0) { t = .5; show(); if (held && now_) held.rotation.z = 0; } if (held) held.rotation.y = Math.sin(G.t * 1.1) * .10; }); show(); return g;
}
/** 판을 가까이에서 봄 */
export async function look() { const m = G.me, B = document.body.classList; m.want = 0; m.hide(true); B.add('look_'); shot({ x: REC[0], y: REC[1] - .1, h: .78, w: innerHeight > innerWidth ? 1.95 : 2.9, pit: 6 }); await wait(.5); await new Promise((ok) => { const b = $('asks'), q = el('button', '', '다 봤어요'); q.onclick = () => { sfx('tap'); b.hidden = true; ok(); }; b.replaceChildren(q); b.hidden = false; if (talkState.quick) setTimeout(() => q.click(), 300); }); m.hide(false); B.remove('look_'); }
/** TV 왼쪽 위: 가장 큰 물고기를 잡은 아이, 모습, 크기. 아래에 오늘의 1등 */
export function kingPanel() {
  if (!TV()) return () => {}; const p = $('king'); let was = null; const show = () => { const a = topFish(), d = topFish(dayOf()), k = sig(a) + '|' + sig(d); if (k === was) return; const first = was === null; was = k; p.hidden = !a; if (!a) return; const f = byId(a.id), t = el('div', 'kt'), w = el('div', 'kp'), s = kids().find((q) => X.get('slot' + q)?.kid === a.k); w.append(pic(f.id)); if (s != null) t.insertAdjacentHTML('beforeend', mark(s)); t.append(el('b', '', nickOf(a.k))); const same = d && d.k === a.k && d.cm === a.cm && d.id === a.id; p.replaceChildren(el('h3', '', '가장 큰 물고기'), w, t, el('div', 'kn', `${f.n} ${a.cm}cm`)); if (d && !same) p.append(el('p', '', `오늘 1등: ${nickOf(d.k)} ${d.cm}cm`)); if (!first) { p.classList.remove('pop'); void p.offsetWidth; p.classList.add('pop'); } };
  show(); let t = 0; return each((dt) => { t -= dt; if (t < 0) { t = .5; show(); } });
}
void SHAPE; void height; void jo;
