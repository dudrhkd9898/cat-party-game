// 셋이 함께 하는 데 쓰는 것들: 누가 있는지, 다 같이 넘어가기, 모이기, 같이 누르기, 저마다 하기
// 이야기는 모든 기기에서 똑같이 돌아가고, until() 에서만 서로 기다림. 언제 넘어갈지는 앞장(TV, 없으면 첫 패드)이 정해 표 X 에 적음
import { G, shot, tween, height, E } from './stage.js';
import { at } from './world.js';
import { X, me, lead, tvs, online, peers, slotOf, cast, on } from './net.js';
import { S } from './store.js';
import { sfx } from './sound.js';
import { goal, tip, tipAll } from './talk.js';
import { guide, glance, progress } from './guide.js';
import { fxOf } from '../nb/juice.js';
import { KIND } from './actors.js';
import { lone } from './ko.js';
const $ = (i) => document.getElementById(i);

// ───────── 누가 있는지 ─────────
export const TV = () => me.role === 'tv', tvOn = () => tvs().length > 0;
/** TV 를 보면서 하는 패드인지(이야기는 TV 가 보여 줌) */
export const asPad = () => !TV() && tvOn();
/** 세 아이의 표시: 색과 모양을 함께 씀 */
export const SHAPE = [{ n: '파랑 동그라미', c: '#3d8fe0', d: '#1c5694', p: '<circle cx="12" cy="12" r="9.500"/>' }, { n: '노랑 세모', c: '#ffc02e', d: '#9a6400', p: '<path d="M12 2.600 22.200 20.600H1.800Z"/>' }, { n: '초록 네모', c: '#4fb061', d: '#1f6a35', p: '<rect x="3" y="3" width="18" height="18" rx="2.500"/>' }];
export const mark = (s, cls = '') => `<svg class="mk ${cls}" viewBox="0 0 24 24" role="img" aria-label="${SHAPE[s].n}"><g fill="${SHAPE[s].c}" stroke="#fff" stroke-width="2.400" stroke-linejoin="round">${SHAPE[s].p}</g></svg>`;
export const my = () => (TV() ? -1 : slotOf(me.id));
export const claimed = (s) => !!X.get('slot' + s)?.cat;
/** 그 자리의 아이가 지금 함께 있는지(패드가 이어져 있고, 화면이 켜져 있고, 선생님이 '치즈가 대신'으로 하지 않았음) */
export const present = (s) => { const o = X.get('slot' + s); if (!o?.cat || X.get('~away' + s)) return false; if (o.id === me.id) return true; const p = peers.get(o.id); return !!p && online(o.id) && p.up && !p.z; };
export const kids = () => [0, 1, 2].filter(claimed), live = () => [0, 1, 2].filter(present); G.away = (s) => !present(s); lone.on = () => !TV() && !tvOn() && kids().length < 2;
export const cats = () => G.team.filter(Boolean);
/** 셋이 나누어 맡는 일. n = 몇 번째인지(맡은 일이 돌아감). → 일마다 맡은 자리. 없는 아이의 일은 있는 아이가 나누어 맡음(도중에 나가거나 들어와도 바로 바뀜) */
export const duty = (n = 0) => { const L = live(); return [0, 1, 2].map((k) => { const s = (k + 3 - n % 3) % 3; return !L.length ? -1 : L.includes(s) ? s : L[(k + n) % L.length]; }); };
/** 그 자리가 고른 고양이의 그림 이름 */
export const catPic = (s) => KIND[X.get('slot' + s)?.cat] || 'orange';

// ───────── 표에 적고 읽기(이 장면에서만 쓰는 이름) ─────────
export { X };
export const key = (k) => `${S.step}/${k}`, fact = (k) => X.get(key(k)), has = (k) => X.has(key(k)), put = (k, v) => X.set(key(k), v);
/** 내가 한 것을 알림 */
export const share = (k, v = 1) => { const s = my(); if (s >= 0) put(`${k}.${s}`, v); };
export const facts = (k) => [0, 1, 2].map((s) => fact(`${k}.${s}`));
/** 지금 있는 아이가 모두 했는지 */
export const done = (k, test = (v) => v != null) => { const L = live(); return L.length > 0 && L.every((s) => test(fact(`${k}.${s}`), s)); };
export const each = (f) => { G.every.push(f); return () => { const i = G.every.indexOf(f); if (i >= 0) G.every.splice(i, 1); }; };
/** 다 같이 기다림. cond 는 앞장만 봄: 참인 값을 돌려주면 그 값으로 모두 넘어감. 이미 한참 전에 넘어간 곳이면 바로 지나가고 빨리 따라잡음(G.join = 도중에 들어온 패드) */
export function until(k, cond = () => true) {
  const K = key(k), st = S.step; if (X.has(K)) { const a = X.age(K); if (G.join || a > 1200) G.rush = true; else if (a < 400) G.rush = false; return Promise.resolve(X.get(K)); }
  return new Promise((ok) => { G.rush = G.join = false; const off = each(() => { if (X.has(K)) { off(); ok(X.get(K)); return; } if ((X.get('at') ?? 0) > st) { off(); G.rush = true; ok(undefined); return; } if (lead()) { const v = cond(); if (v) X.set(K, v === true ? 1 : v); } }); });
}

// ───────── 패드 화면: 내 차례 / TV 보기 ─────────
let cardAt = 0; const card = () => $('tvcard');
/** 패드로 무언가 하는 동안 켬. 꺼져 있고 TV 가 있으면 패드에는 'TV를 봐요'가 나옴 */
export function hands(v) { if (G.hands === v) return; G.hands = v; document.body.classList.toggle('hands', v); if (v && asPad() && !card().hidden) { sfx('bell-pick', { v: .7 }); navigator.vibrate?.(40); } look(); }
function look() { const w = asPad() && G.playing && !G.hands, c = card(); if (!w) { cardAt = 0; if (!c.hidden) c.hidden = true; G.dark = false; return; } cardAt ||= performance.now(); if (c.hidden && performance.now() - cardAt > 260) c.hidden = false; G.dark = !c.hidden; }
export const watchCard = look;
/** 돌아다니기 시작/끝 */
let seg = 0; export const resetSeg = () => { seg = 0; };
export function roam(v) { if (v) { G.roam = `${S.step}.${++seg}`; for (const c of cats()) { c.go = null; c.want = null; c.clip = null; } G.on = !!G.me; shot('follow'); } else { G.on = false; G.roam = null; if (G.me) G.me.path = null; for (const c of cats()) { c.lift = 0; c.fly = 0; } } hands(v); }
export const dist = (a, x, y) => Math.hypot(a.x - x, a.y - y);

/** 다 같이 그곳으로 모이기. 먼저 온 아이가 오래 기다리면 늦은 고양이는 풍선을 타고 옴 */
export async function gather({ id, text, say, p, r = 1.2, size = 1.5, h = .6, look: show = true }) {
  const K = 'go.' + id, s = my(); if (has(K)) return until(K); goal(text, say); let there = false, first = null; const place = [p[0], p[1], h]; if (show && !G.rush) { hands(true); guide({ id, at: () => place, say, r: size }); await glance(place, { w: TV() ? 6.4 : 4.6 }); } roam(true); guide({ id, at: () => (there ? null : place), say, r: size });
  const ride = async () => { there = true; G.on = false; guide(null); const m = G.me, x0 = m.x, y0 = m.y, a = s * 2.1 + .6, x1 = p[0] + Math.cos(a) * .62, y1 = p[1] - .5 + Math.sin(a) * .3; tip('h13'); m.path = null; m.fly = 1; sfx('appear-up'); await tween(2.8, (u) => { const e = E.io(u); m.x = x0 + (x1 - x0) * e; m.y = y0 + (y1 - y0) * e; m.lift = Math.min(1, Math.sin(u * Math.PI) * 1.8) * 1.0; m.face = Math.atan2(x1 - x0, -(y1 - y0)); }); m.fly = 0; m.lift = 0; sfx('land'); G.on = !!G.roam; share(K, 2); };
  const off = each(() => { const m = G.me; if (!m || there) return; if (has(`ride.${id}.${s}`)) { ride(); return; } if (G.on && dist(m, p[0], p[1]) < r) { there = true; share(K); progress(); guide(null); sfx('get', { v: .6 }); fxOf(G.scene).pop(at(m.x, m.y, height(m.x, m.y) + .5), 8, .5, { c: '#ffe08a', k: 1, d: .6, s: .03, up: 2.4 }); if (live().length > 1) goal('도착! 친구들을 기다려요'); } });
  await until(K, () => { const L = live(), n = L.filter((q) => has(`${K}.${q}`)).length; if (n && first == null) first = G.t; if (n && n < L.length && G.t - first > 17) for (const q of L) if (!has(`${K}.${q}`) && !has(`ride.${id}.${q}`)) put(`ride.${id}.${q}`, 1); return L.length > 0 && n === L.length; }); off(); goal(null); guide(null); roam(false);
}

// ───────── 큰 단추 ─────────
export const marks = (get) => kids().map((s) => mark(s, get(s) ? 'on' : '')).join('');
/** 가운데 큰 단추를 보임. press 를 누르면 부름. 돌려주는 함수로 치움 */
export function big(label, press, { get = null, cls = '' } = {}) {
  const b = $('big'), t = b.firstElementChild, m = b.lastElementChild; t.textContent = label; b.className = cls; b.hidden = false; let last = null; const key_ = (e) => { if (/Space|Enter/.test(e.code) && !e.repeat) { e.preventDefault(); hit(); } }, hit = () => { if (b.hidden || b.disabled) return; b.classList.remove('hit'); void b.offsetWidth; b.classList.add('hit'); press(); }; b.onclick = hit; addEventListener('keydown', key_);
  const off = each(() => { const v = get ? marks(get) : ''; if (v !== last) m.innerHTML = last = v; }); return () => { off(); removeEventListener('keydown', key_); b.hidden = true; b.onclick = null; b.disabled = false; };
}
/**
 * 다 같이 누르기: 첫 번째가 누른 뒤 sec 초 안에 모두 누르면 됨. 모자라면 다시. onPress(자리) 는 누를 때마다, late() 는 모자랐을 때
 * 딱 맞추지 않아도 되게 넉넉히 두고, 모자랄 때마다 더 넉넉해짐
 */
export async function together({ id, label, sec = 3, onPress, late, say }) {
  for (let t = 0; ; t++) {
    const K = `${id}.t${t}`, seen = {}; let t0 = null, shut = null; const s = my(); if (has(K)) { if (await until(K) !== 'late') return; continue; } hands(true); if (say) guide({ id, say, el: $('big') });
    if (s >= 0) shut = big(label, () => { if (!has(`${K}.${s}`)) { share(K); sfx('hit-soft'); navigator.vibrate?.(30); progress(); $('big').classList.add('dn'); } }, { get: (q) => has(`${K}.${q}`) }); else ring(true);
    const off = each(() => { for (const q of kids()) if (!seen[q] && has(`${K}.${q}`)) { seen[q] = 1; if (t0 == null) t0 = G.t; onPress?.(q); } if (s < 0) ring(true, t0 == null ? 1 : Math.max(0, 1 - (G.t - t0) / (sec + t * 1.2)), (q) => seen[q]); });
    const r = await until(K, () => { const L = live(), n = L.filter((q) => has(`${K}.${q}`)).length; if (L.length && n === L.length) return 'ok'; return t0 != null && G.t - t0 > sec + t * 1.2 ? 'late' : null; }); off(); shut?.(); ring(false); guide(null); $('big').classList.remove('dn'); if (r !== 'late') return; await late?.(t);
  }
}
/** TV: 누가 눌렀는지와 남은 시간 */
function ring(v, u = 1, get = () => 0) { const d = $('ring'); if (d.hidden === v) d.hidden = !v; if (!v) return; const m = marks(get); if (d.dataset.m !== m) { d.dataset.m = m; d.lastElementChild.innerHTML = m; } d.style.setProperty('--u', u.toFixed(3)); }
/** 저마다 n 번씩 누르기. hit(자리, 몇 번째) 는 모든 기기에서. near = 가까이 가야 단추가 나오는 자리 */
export async function taps({ id, label, n, hit, say, at: pos = null, r = 1.1, mode = 'big' }) {
  const s = my(), K = `tap.${id}`, seen = {}; let shut = null; if (has(K)) return until(K); hands(true); const count = (q) => fact(`${K}.${q}`) || 0;
  const press = () => { const c = count(s); if (c < n) { put(`${K}.${s}`, c + 1); progress(); navigator.vibrate?.(25); if (c + 1 >= n) { sfx('get', { v: .6 }); shut?.(); shut = null; guide(null); if (live().length > 1) goal('잘했어요! 친구들을 기다려요'); } } };
  if (s >= 0 && count(s) < n) { if (mode === 'big') { shut = big(label, press, { get: (q) => count(q) >= n }); if (say) guide({ id, say, el: $('big') }); } else shut = near(label, pos, r, press, () => count(s) < n); }
  const off = each(() => { for (const q of [0, 1, 2]) { const c = count(q); while ((seen[q] || 0) < c) { seen[q] = (seen[q] || 0) + 1; hit?.(q, seen[q]); } } });
  const v = await until(K, () => done(K, (c) => c >= n)); off(); shut?.(); guide(null); goal(null); return v;
}
/** 가까이 가면 뜨는 오른쪽 아래 단추 */
export function near(label, pos, r, press, ok = () => true) {
  const b = $('act'); let busy = 0; const show = () => { const p = typeof pos === 'function' ? pos() : pos; return G.on && p && ok() && dist(G.me, p[0], p[1]) < r; }, hit = () => { if (b.hidden || G.t < busy) return; busy = G.t + .3; G.me.path = null; press(); }, key_ = (e) => { if (e.code === 'Space' && !e.repeat) { e.preventDefault(); hit(); } }; b.textContent = label; b.onclick = hit; addEventListener('keydown', key_);
  const off = each(() => { const v = !show(); if (b.hidden !== v) b.hidden = v; }); return () => { off(); b.hidden = true; b.onclick = null; removeEventListener('keydown', key_); };
}
/**
 * 저마다 혼자 힘으로 하기. run(신호) 이 끝나면 그 값을 알리고, 모두 끝날 때까지 fill(신호) 로 놂. → 세 자리의 값
 * 신호 = 모두 끝났을 때 멈추라고 알려 주는 AbortSignal
 */
export async function solo({ id, run, fill, wait: text = '다 했어요! 친구들을 기다려요' }) {
  const s = my(), K = 'solo.' + id, stop = new AbortController(); if (has(K)) { await until(K); return facts(K); } hands(true);
  const mine = s < 0 ? null : (async () => { if (!has(`${K}.${s}`)) { const v = await run(stop.signal); if (stop.signal.aborted) return; share(K, v ?? 1); } if (!has(K) && live().length > 1) { goal(text); await fill?.(stop.signal); } })().catch((e) => console.error(e));
  await until(K, () => done(K)); stop.abort(); await mine; goal(null); return facts(K);
}
/** 역할 나누기. n = 몇 번째 낱말인지(역할이 돌아감). → 세 역할을 맡은 자리(없으면 -1 = 치즈가 대신) */
export const roles = (id, n) => until('role.' + id, () => { const L = live(); return L.length ? { r: [0, 1, 2].map((k) => { const s = (k + 3 - n % 3) % 3; return L.includes(s) ? s : -1; }) } : null; });
/** 없는 아이 몫을 치즈가 대신 함(앞장이 봄): 맡은 아이가 없거나 sec 초 넘게 자리를 비웠을 때 f() */
let helpT = -99; export function stand(s, f, sec = 4) { let t = 0; const off = each((dt) => { if (!lead() || (s >= 0 && present(s))) { t = 0; return; } t += dt; if (t > sec) { off(); f(); if (G.t - helpT > 25) { helpT = G.t; tipAll('h19', 300); } } }); return off; }

// ───────── '여기 봐!' ─────────
let callT = 0; export function call() { const t = performance.now(); if (t - callT < 2500 || my() < 0) return; callT = t; cast({ k: 'c', s: my(), w: 'here' }); here(my()); }
export const pings = [];
function here(s) { const c = G.team[s]; if (!c) return; pings.push({ s, t: G.t }); sfx('bell-pick'); fxOf(G.scene).pop(at(c.x, c.y, height(c.x, c.y) + .8), 14, .5, { c: SHAPE[s].c, k: 1.4, d: .9, s: .05, up: 3 }); if (c !== G.me) c.want = null; tween(.5, (u) => { c.lift = Math.sin(u * Math.PI) * .28; }).then(() => { c.lift = 0; }); }
on('c', (o) => { if (!G.playing) return; if (o.w === 'here') here(o.s); else if (o.w === 'bump') { const a = G.team[o.s], b = G.team[o.o]; if (b === G.me || TV()) { sfx('hit-soft', { v: .7 }); a?.d.hit?.({ k: .35, lines: false }); b?.d.hit?.({ k: .35, lines: false }); } if (o.s === my() || o.o === my()) G.onBump?.(o.s === my() ? o.o : o.s); } else if (o.w === 'cheer') cheer(o.s); else if (o.w === 'story') G.onStory?.(o.s); });
/** 응원: 그 고양이 머리 위로 별 */
export function cheer(s) { const c = G.team[s]; if (!c) return; fxOf(G.scene).pop(at(c.x, c.y, height(c.x, c.y) + .6), 7, .5, { c: ['#ff8fa3', '#ffe08a', SHAPE[s].c], k: 1.1, d: .8, s: .04, up: 3 }); c.feel('joy', 1.4, true); sfx('bell-score3', { v: .35 }); }
