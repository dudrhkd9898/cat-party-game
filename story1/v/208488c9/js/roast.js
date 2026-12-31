// 마시멜로 굽기(모닥불): 0부터 올라가는 수를 보다가, 주문에 맞을 때 뺌('40보다 크고 60보다 작을 때'). 맞으면 다음 것으로 넘어가고 점점 좁고 빨라짐. 이어서 구운 개수가 기록
import * as THREE from 'three';
import { G, shot, wait, tween, E, height } from './stage.js';
import { at } from './world.js';
import { V, add, topRec, dayOf } from './vault.js';
import { X } from './net.js';
import { my, kids, each, fact, put } from './co.js';
import { kid } from './who.js';
import { sfx } from './sound.js';
import { goal, ask, el, talkState } from './talk.js';
import { stars, puff } from './mill.js';
import { fineMesh } from './tent.js';
import { furnish, signOf } from './isles.js';
import { news, shout } from './news.js';
import { jo } from './ko.js';
const $ = (i) => document.getElementById(i), FIRE = [-.1, -.1], BOX = [1.42, -.02], C = (h) => new THREE.Color(h), WHITE = C('#fff8ee'), IVORY = C('#f8dfb0'), GOLD = C('#e6a04a'), BROWN = C('#8a5230'), BLACK = C('#2a1d1c');
// ───────── 꾸러미 ─────────
furnish('mallow', (q) => {
  const b = fineMesh('MalBox'), top = signOf('마시멜로 1등을\n기다려요', 1.0), [x, y] = BOX, put_ = (o, a, c, r = 0) => { o.position.copy(at(a, c, height(a, c))); o.rotation.y = r; G.scene.add(o); return o; }; put_(b, x, y, -.22); put_(top, x + .60, y + .34, -.12); G.blocks.push({ x, y, r: .25 }, { x: x + .60, y: y + .34, r: .07 });
  let t = 0; each((dt) => { t -= dt; if (t > 0) return; t = 1; const r = topRec('mallow'); top.userData.say(r ? `마시멜로 1등\n${V.kids[r.k]?.nick} ${r.v}개` : '마시멜로 1등을\n기다려요'); }); sticks();
  /* 풍선에 매달려 내려오는 장면 */ q.arrive = async (see) => { const y0 = b.position.y, H = 3.4, bl = fineMesh('Ball3') || new THREE.Group(); bl.position.set(0, .30, 0); b.add(bl); top.visible = false; b.position.y = y0 + H; if (see) { sfx('bell-pick', { r: .8 }); goal('하늘에서 무언가 내려와요!'); for (const c of G.team) c?.feel('wow', 2.4, true); shot({ x: x - .5, y: y + .1, h: .8, w: 4.6, pit: 22 }, { speed: 1.8 }); await wait(.9); } let k = 0; await tween(4.2, (u) => { b.position.y = y0 + H * (1 - u) * (1 - u * .25) + Math.abs(Math.sin(u * 9)) * .02; b.position.x = x + Math.sin(u * 7) * .22 * (1 - u); b.rotation.z = Math.sin(u * 7 + 1) * .09 * (1 - u); if (u * 8 > k) sfx('bell-score' + (8 - k++ % 8), { v: .34 }); }); b.position.set(x, y0, -y); b.rotation.z = 0; sfx('land', { v: .7 }); puff(x, y, .1, 14, 1.4); stars(x, y, .5, 22, '#fff3c0'); const p = bl.position; tween(2.2, (u) => { bl.position.set(p.x + u * .5, .30 + u * 3.4, 0); bl.scale.setScalar(1 - u * .4); }).then(() => b.remove(bl)); top.visible = true; tween(.4, (u) => top.scale.setScalar(Math.max(.001, E.back(u)))); sfx('fanfare', { v: .8 }); goal(null); news(['새 놀이가 열렸어요!', '마시멜로 굽기'], 6); for (const c of G.team) c?.feel('joy', 3, true); await wait(see ? 2.4 : .1); };
});
// ───────── 막대와 마시멜로(모든 기기) ─────────
const S = [null, null, null], v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), Z = new THREE.Vector3(0, 0, -1); let on = false;
/** g: 익은 정도 0 하양 → 1 알맞음 → 2 까맣게 */
const tint = (m, g) => { if (g < .8) m.color.copy(WHITE).lerp(IVORY, g / .8); else if (g <= 1.2) m.color.copy(IVORY).lerp(GOLD, Math.min(1, (g - .8) / .2)); else if (g < 1.5) m.color.copy(GOLD).lerp(BROWN, (g - 1.2) / .3); else m.color.copy(BROWN).lerp(BLACK, Math.min(1, (g - 1.5) / .4)); };
function sticks() {
  if (on) return; on = true; each((dt) => { for (const s of [0, 1, 2]) {
    const v = fact('mal.' + s), m = G.team[s]; if (m && !v !== !m.toast) m.toast = m.nomark = !!v; if (!v || !m || !kids().includes(s)) { if (S[s]) { G.scene.remove(S[s].g); S[s] = null; } continue; }
    const q = S[s] ??= (() => { const g = new THREE.Group(), st = fineMesh('MalStk'), geo = fineMesh('Mal').children[0].geometry, mt = new THREE.MeshLambertMaterial({ color: '#fff8ee', emissive: '#ff9a3c', emissiveIntensity: 0 }), ml = new THREE.Mesh(geo, mt); ml.castShadow = true; ml.scale.setScalar(1.3); ml.rotation.x = Math.PI / 2; ml.position.z = -1.0; g.add(st, ml); G.scene.add(g); return { g, st, ml, mt, c: 0, k: 0 }; })();
    q.k = Math.min(1, q.k + dt * 2.6); q.c = s === my() && q.mine != null ? q.mine : q.c + ((v.g || 0) - q.c) * Math.min(1, dt * 4); tint(q.mt, q.c); q.mt.emissiveIntensity = .10 + .08 * Math.sin(G.t * 7 + s); const a = m.face ?? 0, hx = m.x + Math.sin(a) * .17, hy = m.y - Math.cos(a) * .17; v1.copy(at(hx, hy, height(m.x, m.y) + (m.lift || 0) + .235)); v2.copy(at(FIRE[0] + (hx - FIRE[0]) * .16, FIRE[1] + (hy - FIRE[1]) * .16, .50 + Math.sin(G.t * 2.1 + s) * .012)); if (v.eat) v2.lerp(v1, .82); const d = v2.clone().sub(v1), l = d.length(); q.g.position.copy(v1); q.g.quaternion.setFromUnitVectors(Z, d.normalize()); q.g.scale.setScalar(E.out(q.k)); q.st.scale.z = l; q.ml.position.z = -l; q.ml.rotation.y += dt * 1.4; q.ml.visible = !v.none; if (v.g > 1.45 && Math.random() < dt * 5) puff(v2.x, -v2.z, v2.y + .1, 1, .2, '#5a4a4a');
  } });
}
// ───────── 한 판 ─────────
const R = (n) => Math.floor(Math.random() * n);
/** 몇 번째인지에 따라: 넓이, 0에서 100까지 걸리는 시간. 처음에는 몇십, 나중에는 아무 수 */
const order = (n) => { const w = n < 2 ? 20 : n < 4 ? 14 : n < 6 ? 10 : n < 9 ? 8 : 6, lo = n < 2 ? 10 * (2 + R(5)) : 24 + R(66 - w); return { lo, hi: lo + w, T: Math.max(5.4, 10 - n * .5), show: n < 2 }; };
/** 하나 굽기 → 뺀 수(그만하면 null) */
function one(o, n) {
  const P = $('roast'), s = my(), q = () => S[s]; P.replaceChildren(); const t = el('div', 'ord'), num = el('b', 'num', '0'), bar = el('div', 'gau'), fill = el('i'), b = el('button', 'pull', '빼기!'), x = el('button', 'quiet', '그만하기'); t.append(el('small', '', `${n + 1}번째 마시멜로`), el('p', '', `${o.lo}보다 크고 ${o.hi}보다 작을 때 빼요`)); bar.append(fill); for (let i = 0; i <= 10; i++) { const u = el('u', i % 5 ? '' : 'big', i % 5 ? '' : String(i * 10)); u.style.left = i * 10 + '%'; bar.append(u); } if (o.show) { const z = el('em'); z.style.left = o.lo + '%'; z.style.width = o.hi - o.lo + '%'; bar.append(z); } P.append(t, num, bar, b, x); P.hidden = false;
  return new Promise((ok) => {
    let v = 0, st = -1, ten = 0, k = Math.random() * 9, over = false; const off = each((dt) => { if (over) return; v += dt * 100 / o.T * (1 + .32 * Math.sin(G.t * 1.7 + k)); if (v >= 100) { v = 100; end(100); } const i = Math.floor(v); num.textContent = i; fill.style.width = v + '%'; if (Math.floor(i / 10) > ten) { ten = Math.floor(i / 10); sfx('count', { v: .22, r: .8 + ten * .04 }); } const g = v <= o.lo ? .92 * v / o.lo : v < o.hi ? 1 : 1.25 + (v - o.hi) / 30 * .7; if (q()) q().mine = g; const h = g < .5 ? 0 : g < .97 ? .7 : g < 1.1 ? 1 : g < 1.5 ? 1.35 : 1.9; if (h !== st) { st = h; put('mal.' + s, { g: h }); } }), end = (r) => { if (over) return; over = true; off(); P.hidden = true; ok(r); }; b.onpointerdown = (e) => { e.preventDefault(); end(Math.floor(v)); }; x.onclick = () => { sfx('tap'); end(null); }; const kd = (e) => { if (e.code === 'Space' && !e.repeat && !over) { e.preventDefault(); end(Math.floor(v)); } }; addEventListener('keydown', kd, { once: true }); if (talkState.quick) { const z = setInterval(() => { if (over) clearInterval(z); else if (v > (o.lo + o.hi) / 2) { clearInterval(z); end(n > 2 ? 99 : Math.floor(v)); } }, 30); }
  });
}
/** m 이 자리에 앉은 뒤에 부름 */
export async function roast(m) {
  const s = my(), k = kid(), view = () => { const dx = m.x - FIRE[0], port = innerHeight > innerWidth; shot({ x: m.x + (FIRE[0] - m.x) * .44, y: m.y + (FIRE[1] - m.y) * .44, h: port ? .30 : .46, w: port ? 1.86 : 3.0, pit: 20, yaw: m.y > FIRE[1] + .1 ? 0 : dx < 0 ? 32 : -32 }, { speed: 3 }); }; document.body.classList.add('bowl_');
  try {
    for (;;) {
      let n = 0, why = ''; for (;;) {
        const o = order(n); put('mal.' + s, { g: 0 }); if (S[s]) S[s].mine = 0; view(); if (n === 0) await wait(.6); const v = await one(o, n); if (v == null) { if (!n) return; why = '그만했어요'; break; }
        if (v > o.lo && v < o.hi) { n++; put('mal.' + s, { g: 1, eat: 1 }); sfx('get'); stars(m.x, m.y, .7, 14, '#ffd65a'); m.feel('joy', 2, true); await shout('알맞아요!', `${jo(v, '은', '는')} ${o.lo}보다 크고 ${o.hi}보다 작아요`, 1.5, 'gold'); sfx('chew1', { v: .6 }); put('mal.' + s, { g: 1, eat: 1, none: 1 }); await wait(.35); continue; }
        const late = v >= o.hi; if (S[s]) S[s].mine = late ? 1.9 : .5; put('mal.' + s, { g: late ? 1.9 : .5 }); sfx('cloud'); m.feel('sad', 2.4, true); why = v >= 100 ? '새까맣게 탔어요' : late ? `${jo(v, '은', '는')} ${o.hi}보다 작지 않아요` : `${jo(v, '은', '는')} ${o.lo}보다 크지 않아요`; await shout(v >= 100 ? '앗, 탔어요!' : late ? '너무 구웠어요!' : '덜 구웠어요!', why, 2.4); break;
      }
      const old = V.rec[k]?.mallow?.best?.v ?? 0, top = topRec('mallow'), day = topRec('mallow', dayOf()); if (n) add('rec', { k, g: 'mallow', v: n }); { const d = dayOf(), L = Object.keys(V.coins[k] || {}).filter((u) => u.startsWith(`mal.${d}.`)).length; if (n >= 3 && L < 3) add('coin', { k, u: `mal.${d}.${L}`, v: 1 }); } const isle = n > (top?.v ?? 0); if (isle) { put('mlt', { n: Math.floor(Math.random() * 1e9), s, v: n }); sfx('crown'); sfx('fanfare', { v: .8 }); } else sfx('win', { v: .5 }); if (n) m.feel('joy', 3, true);
      await shout(`${n}개!`, isle ? '마시멜로 1등이에요!' : n > old ? '내 기록을 깼어요!' : n && n > (day?.v ?? 0) ? '오늘 1등이에요!' : top ? `1등 ${V.kids[top.k]?.nick} ${top.v}개` : '이어서 구운 개수예요', 2.3, isle ? 'gold' : ''); put('mal.' + s, { g: 0, none: 1 }); if (await ask([['한 판 더!', 1], ['그만하기', 0]]) !== 1) return;
    }
  } finally { put('mal.' + s, 0); if (S[s]) S[s].mine = null; $('roast').hidden = true; document.body.classList.remove('bowl_'); }
}
/** 1등이 바뀐 소식 */
export function roastNews() { let seen = fact('mlt')?.n; each(() => { const v = fact('mlt'); if (!v || v.n === seen) return; seen = v.n; if (G.rush || v.s === my()) return; news([`${V.kids[X.get('slot' + v.s)?.kid]?.nick || '친구'}, 마시멜로 ${v.v}개! 새로운 1등이에요`]); }); }
