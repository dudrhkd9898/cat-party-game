// 지워지지 않는 저장. 일어난 일(별명 만들기, 어디까지 했는지, 푼 문제, 코인, 옷…)을 차례로 적기만 하고 지우지 않음
//  · 기기마다 자기 이름표로 1, 2, 3… 번호를 붙여 적음. 이어진 기기끼리 '나는 누구 것을 몇 번까지 갖고 있다'를 알려 주고, 없는 것을 서로 채워 줌
//    → TV 와 패드 세 대가 모두 똑같은 저장을 갖게 되어, 한 대에서 지워져도 다른 기기에서 되살아남. 새 챕터가 생기거나 '처음부터'를 눌러도 그대로
//  · 이 기기에는 두 곳(IndexedDB 와 localStorage)에 적음. 불러올 때는 둘을 합침. 선생님은 파일로도 받아 둘 수 있음(dump / restore)
//  · 방 이름과 상관없이 이어짐: TV 컴퓨터가 바뀌어 방이 새로 생겨도, 패드가 들어오면 저장이 옮겨 감
import { cast, on, linked as others, kept, me } from './net.js';
const DB = 'np-vault', LS = 'np-vault', now = () => Date.now(), LOG = new Map(), subs = [];
const rid = () => Array.from(crypto.getRandomValues(new Uint8Array(6)), (b) => ('0' + b.toString(16)).slice(-2)).join('');
/** 이 기기의 이름표(저장에만 씀)와 마지막 번호. 내가 적은 것이 하나라도 비면 번호가 겹치지 않게 이름표를 새로 지음 */
let DEV = '', seq = 0, last = 0, db = null; const MINE = () => 'np-vault-dev-' + me.id, sign = () => kept.set(MINE(), JSON.stringify({ d: DEV, n: seq }));

// ───────── 모은 것 ─────────
/** kids 아이들, prog 어디까지 했는지, notes 푼 기록, sets 선생님이 정한 것 */
export const V = { kids: {}, prog: {}, notes: {}, coins: {}, own: {}, wear: {}, words: {}, sets: {}, tent: {}, lv: {}, fish: {}, rec: {}, alias: {}, gone: new Set(), n: 0 };
/** 잡은 물고기 둘 가운데 더 큰 것(같으면 먼저 잡은 것) */
const larger = (a, b) => (!a ? b : !b ? a : b.cm > a.cm || (b.cm === a.cm && b.t < a.t) ? b : a);
export const dayOf = (t = now()) => { const d = new Date(t); return d.getFullYear() * 1e4 + (d.getMonth() + 1) * 100 + d.getDate(); };
/** 두 별명을 합쳤으면 남긴 쪽의 이름표 */
export const canon = (id) => { let n = 0; while (V.alias[id] && n++ < 9) id = V.alias[id]; return id; };
const later = (o, k, t, v) => { if (!(k in o) || t >= o[k].t) o[k] = { t, v }; };
const DO = {
  kid: (e, t) => { const k = V.kids[e.id] ??= { id: e.id, f: {}, t0: t }; k.t0 = Math.min(k.t0, t); for (const n of ['nick', 'pin', 'cat']) if (e[n] != null) { later(k.f, n, t, e[n]); k[n] = k.f[n].v; } },
  in: (e, t) => { const k = V.kids[canon(e.id)]; if (k) k.seen = Math.max(k.seen || 0, t); },
  bye: (e) => { V.gone.add(e.id); },
  /** 같은 아이의 두 별명 합치기: id 의 모든 것을 to 로. 앞서 온 일은 여기서 옮기고, 뒤에 오는 일은 canon 이 옮김 */
  join: (e) => { const a = canon(e.id), b = canon(e.to); if (a === b) return; V.alias[a] = b; V.gone.add(a); const mv = (o, f) => { const p = o[a]; if (p) { o[b] ??= Array.isArray(p) ? [] : {}; f(o[b], p); delete o[a]; } }; mv(V.coins, (x, y) => { for (const u in y) if (!(u in x) || y[u][1] < x[u][1]) x[u] = y[u]; }); mv(V.own, (x, y) => { for (const w in y) x[w] = Math.min(x[w] || Infinity, y[w]); }); mv(V.notes, (x, y) => { x.push(...y); }); { const p = V.fish[a]; if (p) { const q = V.fish[b] ??= { best: {}, day: {}, n: 0 }; q.n += p.n; for (const m of ['best', 'day']) for (const i in p[m]) q[m][i] = larger(q[m][i], p[m][i]); delete V.fish[a]; } } { const p = V.rec[a]; if (p) { const q = V.rec[b] ??= {}, up = (x, y) => (!x ? y : !y ? x : y.v > x.v || (y.v === x.v && y.t < x.t) ? y : x); for (const g in p) { const r = q[g] ??= { best: null, day: {}, n: 0 }; r.n += p[g].n; r.best = up(r.best, p[g].best); for (const d in p[g].day) r.day[d] = up(r.day[d], p[g].day[d]); } delete V.rec[a]; } } for (const o of [V.wear, V.tent, V.lv]) mv(o, (x, y) => { for (const s in y) later(x, s, y[s].t, y[s].v); }); mv(V.words, (x, y) => { for (const w in y) { const q = x[w]; if (!q) x[w] = y[w]; else { q.n += y[w].n; q.ink ??= y[w].ink; q.t = Math.max(q.t, y[w].t); } } }); const p = V.prog['solo:' + a]; if (p) { const q = V.prog['solo:' + b] ??= {}; for (const c in p) if (!q[c] || p[c].far > q[c].far) q[c] = p[c]; delete V.prog['solo:' + a]; } if (V.kids[a] && V.kids[b]) V.kids[b].seen = Math.max(V.kids[b].seen || 0, V.kids[a].seen || 0); },
  /** 텐트 안의 가구 자리: v = {x, y, r} 또는 null(넣어 둠) */
  tent: (e, t) => { later(V.tent[e.k] ??= {}, e.w, t, e.v); },
  /** 난이도: 아이마다 과목(sj)마다 0 쉬움, 1 보통, 2 도전 */
  lv: (e, t) => { later(V.lv[e.k] ??= {}, e.sj, t, e.v); },
  at: (e, t) => { const put = (o) => { const c = o[e.ch] ??= { t: 0, far: -1, far_s: '', i: 0, s: '', done: 0 }; if (t >= c.t) { c.t = t; c.i = e.i; c.s = e.s; } if (e.i > c.far) { c.far = e.i; c.far_s = e.s; } c.all = e.all; if (e.done) c.done = Math.max(c.done, t); }; if (!e.solo) put(V.prog['반'] ??= {}); for (const k of e.who || []) put(V.prog[(e.solo ? 'solo:' : '') + k] ??= {}); },
  note: (e, t) => { (V.notes[e.k] ??= []).push({ ...e, t }); },
  coin: (e, t) => { const m = V.coins[e.k] ??= {}; if (!(e.u in m) || t < m[e.u][1]) m[e.u] = [e.v, t]; },
  own: (e, t) => { const o = V.own[e.k] ??= {}; o[e.w] = Math.min(o[e.w] || Infinity, t); },
  wear: (e, t) => { later(V.wear[e.k] ??= {}, e.s, t, e.w); },
  /** 놀이 기록: g 놀이, v 점수(클수록 좋음), m 덧붙이는 말. best = 가장 좋은 것, day = 날마다 가장 좋은 것, n = 몇 판 */
  rec: (e, t) => { const r = (V.rec[e.k] ??= {})[e.g] ??= { best: null, day: {}, n: 0 }, q = { v: e.v, t, ...(e.m ? { m: e.m } : {}) }, d = dayOf(t), up = (a) => (!a || q.v > a.v || (q.v === a.v && t < a.t) ? q : a); r.n++; r.best = up(r.best); r.day[d] = up(r.day[d]); },
  /** 잡은 물고기: id 와 크기 cm. best = 물고기마다 가장 큰 것, day = 날마다 가장 큰 것, n = 모두 몇 마리 */
  fish: (e, t) => { const f = V.fish[e.k] ??= { best: {}, day: {}, n: 0 }, q = { id: e.id, cm: e.cm, t }, d = dayOf(t); f.n++; f.best[e.id] = larger(f.best[e.id], q); f.day[d] = larger(f.day[d], q); },
  word: (e, t) => { const w = (V.words[e.k] ??= {})[e.w] ??= { n: 0, t, ink: null }; w.n++; if (e.ink && t >= w.t) w.ink = e.ink; w.t = Math.max(w.t, t); },
  set: (e, t) => { if (e.s === 'tpin') pinned(e, t); else later(V.sets, e.s, t, e.v); },
};
/** 선생님 비밀번호: 문(gate.js)이 생기기 전(2026-12-30 저녁 8시)에는 늦게 정한 것이 이겼음. 그 뒤로는 처음 정한 것이 남고, 지금 비밀번호를 아는 사람(was)만 바꿈. 다른 곳에서 새로 지은 비밀번호가 우리 반 것을 덮지 못하게 */
export const GATED = Date.UTC(2026, 11, 30, 11); const PINS = []; function pinned(e, t) { PINS.push([t, e.v, e.was]); PINS.sort((a, b) => a[0] - b[0] || (a[1] < b[1] ? -1 : 1)); let c = null; for (const [t_, v, was] of PINS) if (!c || t_ < GATED || was === c.v) c = { t: t_, v }; V.sets.tpin = c; }
const apply = (E) => { const e = E[3], m = e && (V.alias[e.k] || (E[2] === 'at' && e.who?.some((k) => V.alias[k]))); DO[E[2]]?.(m ? { ...e, ...(e.k ? { k: canon(e.k) } : {}), ...(e.who ? { who: e.who.map(canon) } : {}) } : e, E[1]); V.n++; last = Math.max(last, Math.min(E[1], now() + 864e5)); };
export const watch = (f) => { subs.push(f); return () => subs.splice(subs.indexOf(f), 1); };

// ───────── 적기 ─────────
/** 그 기기의 일을 받아 둠. 이미 있으면 거짓 */
function keep(d, E) { const L = LOG.get(d) || LOG.set(d, { max: 0, ev: new Map() }).get(d); if (L.ev.has(E[0])) return false; L.ev.set(E[0], E); while (L.ev.has(L.max + 1)) L.max++; apply(E); return true; }
const disk = (L) => { if (db) try { const s = db.transaction('ev', 'readwrite').objectStore('ev'); for (const [d, E] of L) s.put(E, d + ':' + E[0]); } catch { /* 다음에 */ } mirror(); };
/** 일 하나를 적음 */
export function add(type, data) { const E = [++seq, last = Math.max(now(), last + 1), type, data]; keep(DEV, E); sign(); disk([[DEV, E]]); cast({ k: 've', dv: DEV, ev: [E] }); for (const f of subs) f(type, data); return E; }
let mt = 0, cost = 0; const mirror = () => { if (!mt) mt = setTimeout(mirrorNow, Math.max(900, Math.min(20000, cost * 80))); };      // 저장이 커져서 오래 걸리면 덜 자주 적음(IndexedDB 에는 늘 바로 적음)
/** 두 번째 저장: 가벼운 것 모두와 요즘 기록. 너무 크면 글씨와 오래된 기록부터 뺌 */
export function mirrorNow() {
  clearTimeout(mt); mt = 0; const t0 = performance.now(), all = [...LOG].map(([d, L]) => [d, [...L.ev.values()]]); for (const cut of [0, 1, 2]) { const o = JSON.stringify(all.map(([d, L]) => [d, cut ? L.filter((e) => e[2] !== 'note' || (cut < 2 && e[1] > now() - 20 * 864e5)).map((e) => ((e[2] === 'note' && (e[3].s || e[3].pg)) || e[3].ink ? [e[0], e[1], e[2], { ...e[3], s: undefined, pg: undefined, ink: undefined }] : e)) : L])); if (o.length > 2.2e6 && cut < 2) continue; try { localStorage.setItem(LS, o); cost = performance.now() - t0; return; } catch { /* 자리가 모자람: 더 줄임 */ } }
}
addEventListener('pagehide', () => { if (mt) mirrorNow(); }); document.addEventListener('visibilitychange', () => { if (document.hidden && mt) mirrorNow(); });

// ───────── 불러오기 ─────────
const open = () => new Promise((ok) => { try { const q = indexedDB.open(DB, 1); q.onupgradeneeded = () => q.result.createObjectStore('ev'); q.onsuccess = () => ok(q.result); q.onerror = q.onblocked = () => ok(null); setTimeout(() => ok(null), 4000); } catch { ok(null); } });
const readAll = () => new Promise((ok) => { if (!db) return ok([]); try { const L = [], c = db.transaction('ev').objectStore('ev').openCursor(); c.onsuccess = () => { const q = c.result; if (!q) return ok(L); L.push([String(q.key).split(':')[0], q.value]); q.continue(); }; c.onerror = () => ok(L); } catch { ok([]); } });
/** 이 기기에 적힌 것만 읽음(문밖에서도 함) */
let ready = null; export const local = () => (ready ??= (async () => {
  navigator.storage?.persist?.().catch(() => {}); db = await open(); for (const [d, E] of await readAll()) keep(d, E); const lost = []; try { for (const [d, L] of JSON.parse(localStorage.getItem(LS)) || []) for (const E of L) if (keep(d, E)) lost.push([d, E]); } catch { /* 처음 */ } if (lost.length) disk(lost); { let o = null; try { o = JSON.parse(kept.get(MINE())); } catch { /* 처음 */ } const L = o && LOG.get(o.d); if (L && L.max === o.n && L.ev.size === o.n) { DEV = o.d; seq = o.n; } else DEV = rid(); }
})());
/** 이 기기에 적힌 것을 읽고, 이어진 기기들과 나누기 시작함(문 안에 들어온 뒤에만) */
let shared = false; export async function load() {
  await local(); if (shared) return; shared = true;
  on('vv', (o, p) => { vvs.set(p.id, o.vv); tellMissing(o.vv, p); }); on('vl', (o) => { lit[o.dv] = Math.max(lit[o.dv] || 0, o.n); heardAt.set('l' + o.dv, performance.now()); for (const f of subs) f('light', {}); }); on('ve', (o) => { const got = []; for (const E of o.ev) if (keep(o.dv, E)) got.push([o.dv, E]); heardAt.set(o.dv, performance.now()); if (got.length) { disk(got); for (const f of subs) for (const [, E] of got) f(E[2], E[3]); } });
  setInterval(() => { if (others().length) { const s = sum(); if (s !== told || ++quiet > 14) { told = s; quiet = 0; cast({ k: 'vv', vv: mine() }); } } }, 1100);
}
/** 이 기기가 스스로 적은 일들 */
export const own = () => [...(LOG.get(DEV)?.ev.values() || [])];
// ───────── 서로 채워 주기 ─────────
const LIGHT = new Set(['kid', 'in', 'bye', 'join', 'at', 'coin', 'own', 'wear', 'tent', 'set', 'fish', 'rec']), gave = new Map(), vvs = new Map(), lit = {};
/** 이어진 기기들이 가진 것 가운데 가벼운 것(별명, 코인…)을 모두 받았는지. 아직 아무 말도 못 들었으면 null */
export function caught() { const L = others(); if (!L.length) return null; let heard = 0; for (const p of L) { const v = vvs.get(p.id); if (!v) continue; heard++; for (const d in v) if (v[d] > (LOG.get(d)?.max || 0) && v[d] > (lit[d] || 0)) return false; } return heard ? true : null; }
let told = '', quiet = 0; const heardAt = new Map(), mine = () => Object.fromEntries([...LOG].map(([d, L]) => [d, L.max])), sum = () => JSON.stringify(mine()) + others().map((p) => p.id).sort().join();
/** 상대에게 없는 것을 보냄. 여럿이 한꺼번에 보내지 않게 조금씩 엇갈려, 그사이 다른 기기가 보냈으면 그만둠 */
function tellMissing(v, p) {
  if (!v) return; for (const [d, L] of LOG) { const have = v[d] || 0; if (have >= L.max) continue; const t0 = performance.now();
    /* 처음 온 기기에는 가벼운 것(별명, 코인, 옷, 진도)을 먼저 몰아서 보내, 바로 자기 것이 보이게 함 */
    const key = p?.id + d; if (L.max - have > 30 && !(performance.now() - (gave.get(key) ?? -1e9) < 25000)) { gave.set(key, performance.now()); setTimeout(() => { if ((heardAt.get('l' + d) || -1) > t0) return; let E = [], size = 0; for (const e of L.ev.values()) { if (e[0] <= have || !LIGHT.has(e[2])) continue; const z = JSON.stringify(e).length; if (size + z > 8500 && E.length) { cast({ k: 've', dv: d, ev: E }); E = []; size = 0; } E.push(e); size += z; } if (E.length) cast({ k: 've', dv: d, ev: E }); cast({ k: 'vl', dv: d, n: L.max }); }, d === DEV ? 10 : 40 + Math.random() * 260); } setTimeout(() => { if ((heardAt.get(d) || -1) > t0) return; const E = []; let size = 0, sent = 0; for (let s = have + 1; s <= L.max && sent < 6; s++) { const e = L.ev.get(s), z = JSON.stringify(e).length; if (size + z > 8500 && E.length) { cast({ k: 've', dv: d, ev: E.splice(0) }); size = 0; if (++sent >= 6) return; } E.push(e); size += z; } if (E.length) cast({ k: 've', dv: d, ev: E }); }, d === DEV ? 20 : 150 + Math.random() * 700); }
  for (const d in v) if (v[d] > (LOG.get(d)?.max || 0)) { told = ''; break; }      // 나에게 없는 것이 있으면 다음 번에 바로 물어봄
}

// ───────── 파일로 ─────────
export const dump = () => JSON.stringify({ nyangbong: 1, t: now(), log: [...LOG].map(([d, L]) => [d, [...L.ev.values()]]) });
/** 파일에서 되살림 → 새로 들어온 일의 수(이 파일이 아니면 -1) */
export function restore(text) { let o; try { o = JSON.parse(text); } catch { return -1; } if (!o?.nyangbong || !Array.isArray(o.log)) return -1; const got = []; for (const [d, L] of o.log) for (const E of L) if (Array.isArray(E) && DO[E[2]] && keep(String(d), E)) got.push([String(d), E]); disk(got); told = ''; for (const f of subs) f('file', {}); return got.length; }

// ───────── 자주 묻는 것 ─────────
export const kidList = () => Object.values(V.kids).filter((k) => k.nick && !V.gone.has(k.id)).sort((a, b) => (b.seen || b.t0) - (a.seen || a.t0));
/** 가장 큰 물고기와 잡은 아이 {k, id, cm, t}. day 를 주면 그날 것만. 없으면 null */
export const topFish = (day = 0) => { let b = null; for (const k in V.fish) { if (V.gone.has(k) || !V.kids[k]?.nick) continue; const f = V.fish[k]; for (const q of day ? [f.day[day]] : Object.values(f.best)) if (q && larger(b, q) === q) b = { k, ...q }; } return b; };
/** 놀이의 1등 {k, v, t} (day 를 주면 그날 것만). 없으면 null */
export const topRec = (g, day = 0) => { let b = null; for (const k in V.rec) { if (V.gone.has(k) || !V.kids[k]?.nick) continue; const r = V.rec[k][g], q = day ? r?.day[day] : r?.best; if (q && (!b || q.v > b.v || (q.v === b.v && q.t < b.t))) b = { k, ...q }; } return b; };
export const coinsOf = (k) => Object.values(V.coins[k] || {}).reduce((a, [v]) => a + v, 0);
export const hashPin = async (id, pin) => { const h = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode('nyang ' + id + ' ' + pin))); return Array.from(h.slice(0, 6), (b) => ('0' + b.toString(16)).slice(-2)).join(''); };
export const newId = rid, setting = (s, d = null) => V.sets[s]?.v ?? (s === 'shop' ? 1 : d);
/** 그 챕터를 어디까지 했는지(반 전체 또는 혼자 하기의 아이) → {i, s, far, far_s, done, t, all} 또는 없음 */
export const progress = (ch, solo = null) => V.prog[solo ? 'solo:' + solo : '반']?.[ch] || null;
window.__v0 = { V, LOG, add, dump, restore };
