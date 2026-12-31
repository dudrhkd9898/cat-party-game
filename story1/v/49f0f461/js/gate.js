// 들어오는 문: 링크나 QR 코드가 있어도, 선생님이 문을 열어 두었거나 이 기기를 허락해야 들어옴. 선생님 화면(teacher.html)도 쓰므로 3D 는 부르지 않음
//  ◦ 짜임(열쇠를 다루는 법은 lock.js, 길 셋은 net.js)
//    · 선생님 기기(TV, 선생님 화면)는 선생님 열쇠 T 를 나눠 가짐. 방 이름이 T 의 지문이라서, T 가 없으면 문의 모습을 지어낼 수 없음(서명이 맞지 않음)
//    · 문의 모습은 서버에 남겨 두는 글 하나: 문(m), 허락한 기기마다 그 기기만 열 수 있는 봉투(w), 선생님 기기만 읽는 속(s: 누구를 허락했는지, 비밀번호, 별명). 선생님 기기가 모두 꺼져 있어도 남아 있음
//    · 봉투에는 반 열쇠가 들어 있음. 그것이 없으면 프로그램을 고쳐도 반에 들어오지도 엿듣지도 못함. 허락을 거두거나, 게임을 끝내거나, 문을 닫으면 반 열쇠를 새로 지어서(turn) 남은 기기에만 나눠 줌
//  ◦ 문의 모습 D(선생님 기기끼리 나눔): 이름 → 값 v 와 적은 때 t(늦게 적은 것이 이김)
//      'm' 문: ask 허락 받기(처음 값) / open 열어 두기 / shut 닫아 두기     'b' 게임을 끝낸 때. 그 앞에 받은 '오늘만' 허락은 없어짐
//      'd:기기' 허락: 0 없음 / 1 늘 / 2 선생님 기기 / 큰 수 = 그때까지 / 음수 = 그때까지 돌려보냄     'p:기기' 기기 열쇠의 공개 쪽     'w:기기' {n 별명, d 기기}     'pin' 선생님 비밀번호     'lock' TV 에서는 허락하지 못하게
//  ◦ 못 막는 것: 허락한 기기가 받은 것을 남에게 보여 주는 것, 공개된 게임 파일을 베껴 따로 돌리는 것(우리 반과는 이어지지 않음)
import { me, on, X, linked, others, outside, kept, tab, ROOM, buses, goRoom, connect, setClass, tune, settle, beat, knock, toss } from './net.js';
import { setting, V, hashPin, own, kidList, watch, GATED } from './vault.js';
import * as K from './lock.js';
const Q = new URLSearchParams(location.search), now = () => performance.now(), wait = (t) => new Promise((r) => setTimeout(r, t));
/** 내 컴퓨터에서 시험할 때만 문 없이 지나감(사이트에서는 듣지 않음) */
const HOME = /^(127\.0\.0\.1|localhost)$/.test(location.hostname); export const FREE = HOME && (Q.has('quick') || Q.has('free'));
/** 새 반을 만들 수 있는 열쇠(선생님께만 드림)의 지문. 이것이 없으면 이 사이트에서 새 반을 만들 수 없음 */
const MAKE = '18c8b8ebe1ac861d94ca45f118b3d0f3ff8a6272917df881ece2bc32f0ae86c0';
/** 이 기기의 열쇠, 선생님 열쇠(선생님 기기만), 선생님 열쇠의 공개 쪽, 반 열쇠 {ep 몇 번째, id 지문, k} */
let ME = null, T = null, SP = '', ck = null;
const D = new Map(), subs = []; let lam = 0, top = 0, gave = new Set(), echo = 0, told = -1e9;      // gave = 지금 반 열쇠를 받은 기기들('*' = 열어 둔 적이 있음), top = 문의 모습의 차례 번호
let seen = { n: 0, m: '' }, mine = null, note = {}, heard = false, liveAt = -1e9, skew = 0;      // 아이 기기가 아는 것: 문, 내 허락 {v, t}, 내 번호
/** 선생님 기기의 시계에 맞춘 지금(패드의 시계가 틀려도 '오늘만'이 맞게) */
const clock = () => Date.now() + (T ? 0 : skew);
function put(k, v, t) { const o = D.get(k); if (o && (o.t > t || (o.t === t && JSON.stringify(o.v) >= JSON.stringify(v)))) return false; D.set(k, { v, t }); lam = Math.max(lam, t); return true; }
const get = (k) => D.get(k)?.v, changed = () => { for (const f of [...subs]) f(); };
/** 문이 바뀌면 부름 */
export const onDoor = (f) => { subs.push(f); return () => subs.splice(subs.indexOf(f), 1); };
/** 문에 관한 일은 하나씩 차례로 */
let line = Promise.resolve(); const inLine = (f) => { const p = line.then(f); line = p.catch((e) => { if (HOME) console.warn('문', e); }); return p.catch(() => {}); };

// ───────── 물어보기 ─────────
/** 문: ask / open / shut */
export const mode = () => (T ? get('m') : seen.m) || 'ask';
/** 문의 모습을 한 번이라도 들었는지 */
export const known = () => heard || seen.n > 0 || !!T;
const read = (o, b) => (!o || !o.v ? '' : o.v === 2 ? 'key' : o.v === 1 ? 'always' : o.v < 0 ? (clock() < -o.v ? 'no' : '') : clock() < o.v && o.t > b ? 'today' : '');
/** 그 기기의 허락: key 선생님 기기 / always 늘 / today 오늘만 / no 돌려보냄 / 빈 글자. 아이 기기는 자기 것만 앎 */
export const pass = (dv = me.dv) => (T ? read(D.get('d:' + dv), get('b') || 0) : dv === me.dv ? read(mine, 0) : '');
export const keeper = () => !!T;
const okay = (dv) => /^(always|today)$/.test(pass(dv));
/** 아이 기기로 들어와도 되는지 */
export const may = () => FREE || !!T || (!!ck && (mode() === 'open' || (mode() === 'ask' && okay())));
/** 지금 이 화면이 문 안에 있어도 되는지 */
export const inside = () => FREE || !!T || (me.role === 'pad' && may());
/** 선생님 기기가 켜져 있는지(문 앞에서) */
export const awake = () => now() - liveAt < 12000;
/** 문 앞에서 보이는 내 번호(선생님 화면에 뜨는 것과 같음. 같은 별명이 둘일 때 가려냄) */
export const number = () => note.no || 0;
/** 처음 연 창이면 서버에 남은 문의 모습을 잠깐 기다려 봄(길어야 2.5초). 이 기기가 알던 것과 그사이 달라졌을 수 있음 */
export const glance = async () => { if (FREE || tab.get('nb-in') === ROOM) return; for (let i = 0; i < 25 && !heard; i++) await wait(100); await line; };
/** 문 안으로: 이제부터 표와 저장을 나눔 */
export async function enter() { me.kn = null; if (!FREE) { if (T && tooMany()) await turn(); await setClass(K.un64(ck.k)); } me.out = false; tune(); tab.set('nb-in', ROOM); settle(); beat(); if (T) { send(); echo = 1; } }

// ───────── 이 기기가 누구인지 ─────────
const HASH = new URLSearchParams(location.hash.slice(1)); if (location.hash) try { history.replaceState(history.state, '', location.pathname + location.search); } catch { /* 괜찮음 */ }
/** 선생님 화면의 네모 그림에 든 것: k 한 번 쓰는 코드, tv 새 TV 의 열쇠 */
export const token = { k: HASH.get('k') || '', tv: /^[\w-]{43}\.[\w-]{43}$/.test(HASH.get('tv') || '') ? HASH.get('tv') : '' };
const saveT = () => K.put('nb-class-' + ROOM, { ...T, D: [...D].map(([k, e]) => [k, e.v, e.t]), ck, gv: [...gave], n: top }), saveMine = () => { const s = JSON.stringify({ ...seen, mine, ck, sp: SP }); kept.set('nb-door-' + ROOM, s); tab.set('nb-door-' + ROOM, s); };
async function hold(room) { const o = L_(room) && await K.take('nb-class-' + room); if (!o?.d) return false; T = { d: o.d, x: o.x, y: o.y }; SP = K.pubOf(T); D.clear(); for (const [k, v, t] of o.D || []) put(k, v, t); ck = o.ck; gave = new Set(o.gv || []); top = o.n || 0; me.key = true; goRoom(room); return true; }
const L_ = (r) => !!r && K.isRoom(r);
/** 반을 새로 만듦. carry = 하던 방의 이야기를 이어 감 */
async function found(carry) { const was = ROOM; T = await K.newPair(); SP = K.pubOf(T); D.clear(); const t = Date.now(); put('d:' + ME.dv, 2, t); put('p:' + ME.dv, ME.pub, t); put('w:' + ME.dv, { n: '', d: me.role }, t); if (setting('tpin')) put('pin', setting('tpin'), t); ck = null; await turn(); goRoom(await K.roomOf(SP), carry); if (was && carry) kept.set('nb-moved-' + was, ROOM); me.key = heard = true; await saveT(); settle(); }
/** 열쇠가 생기기 전(2026-12-30)부터 교실 TV 였던 기기인지: 선생님만 하는 일을 적은 적이 있거나, 아이가 들어온 적 없이 이야기를 이끌었으면. 쓰던 TV 가 갑자기 잠기지 않게. 선생님 비밀번호도 없고 별명도 셋이 안 되면(집에서 주소만 열어 본 기기) 교실 TV 로 보지 않음 */
const wasTv = () => { if (!setting('tpin') && kidList().length < 3) return false; try { if (JSON.parse(kept.get('nb-door-' + ROOM)).some?.(([k, v]) => k === 'd:' + kept.get('nb-co-id') && v === 2)) return true; } catch { /* 없음 */ } const L = own().filter((E) => E[1] < GATED), did = (r) => L.some((E) => E[2] === 'set' && r.test(E[3]?.s)); return did(/^(noalone|perday|skip|lvfix)$/) || (!kept.get('nb-kid-last') && (did(/./) || L.some((E) => E[2] === 'at' && !E[3]?.solo))); };
/** 길을 열기 전에(net.js 의 arrive 와 vault.js 의 local 뒤에): 어느 반의 어떤 기기인지 정함
 *  → 'ok' / 'old' 예전 링크 / 'lost' 어느 반인지 모름 / 'pin' 쓰던 TV 같지만 비밀번호로 확인해야 함 / 'pad' TV 가 아니라 아이 기기 / 'join' 선생님 화면으로 처음 오는 기기 / 'local' 선생님 화면: 아직 교실과 이어지지 않음 */
export async function prepare() {
  ME = await K.device(); me.dv = ME.dv; me.pk = ME.pub; if (FREE) { me.out = false; await setClass(await K.digest('free ' + ROOM)); return 'ok'; }
  on('door', (o, B, fresh) => inLine(() => hearDoor(o, B, fresh))); on('porch', met); on('join', (o) => inLine(() => joined(o))); setInterval(round, 1000); skew = +kept.get('nb-skew') || 0;
  const asked = Q.get('r') ? ROOM : '', last = kept.get('nb-co-room') || '', old = asked || last; for (const r of L_(asked) ? [asked] : [kept.get('nb-moved-' + old), kept.get('nb-moved-' + last), last]) if (await hold(r)) break;
  if (me.role === 'tv' && HASH.get('make') && Array.from(await K.digest('nyangbong make ' + HASH.get('make')), (b) => ('0' + b.toString(16)).slice(-2)).join('') === MAKE && !T) await found(!!old && !L_(old)); if (HOME && Q.has('new') && !T) await found(false);
  if (T) { if (tooMany()) await turn(); watch((type, d) => { if (type === 'set' && d?.s === 'bye' && Date.now() - d.v < 6e4) setTimeout(() => { if (first() && (get('b') || 0) < d.v - 4e3) gateBye(); }, 2500); /* 패드의 선생님 메뉴에서 끝냈을 때 */ }); return 'ok'; }
  if (me.role === 'tv') { if (L_(old)) return 'pad'; if (!old) return 'lost'; if (wasTv()) { /* 창 둘이 한꺼번에 새 판이 되어도 반은 하나만 */ const go = async () => { if (!(await hold(kept.get('nb-moved-' + old)))) await found(true); }; await (navigator.locks ? navigator.locks.request('nb-found', go) : go()); return 'ok'; } return setting('tpin') ? 'pin' : 'lost'; }
  if (me.role === 'sir') return token.k && L_(asked) ? 'join' : setting('tpin') ? 'local' : 'lost';
  if (!L_(ROOM)) { if (!L_(last)) return ROOM ? 'old' : 'lost'; goRoom(last); }
  try { const o = JSON.parse(kept.get('nb-door-' + ROOM) || tab.get('nb-door-' + ROOM)); if (o?.n) { seen = { n: o.n, m: o.m }; mine = o.mine; ck = o.ck; SP = o.sp || ''; me.lone = !!ck && !okay(); } } catch { /* 처음 */ } return 'ok';
}
/** 쓰던 TV 를 비밀번호로 확인하고 이어 감 */
export async function claim(pin) { if (cooling()) return 'wait'; if (await hashPin('teacher', pin) !== setting('tpin')) return missed(); await found(true); return 'ok'; }
/** 쓰던 선생님 폰이 비밀번호를 맞힌 뒤에 반 열쇠를 지음 */
export const raise = () => found(false);
/** 길을 엶. 새로 고침이면 바로 문 안에서 시작 */
export async function start() { if (!FREE) { me.out = me.role === 'sir' /* 열 때마다 비밀번호부터 */ || tab.get('nb-in') !== ROOM || !inside(); if (!me.out) await setClass(K.un64(ck.k)); } await connect(); }

// ───────── 문의 모습을 듣고 알림 ─────────
let KK = null; const sealed = () => (KK?.x === T.x ? KK.key : (KK = { x: T.x, key: K.digest('nyangbong keeper ' + T.d).then(K.aes) }).key);
const secret = async (dv) => { const h = await K.digest('nyangbong number ' + T.d + dv); return 10 + ((h[0] << 8) | h[1]) % 90; };
/** 이제 쓸데없는 것(지난 허락)은 올리지 않음 */
const gone = (dv) => { const e = D.get('d:' + dv); return !e || (e.v === 0 ? e.t < Date.now() - 30 * 864e5 : e.v !== 1 && e.v !== 2 && Math.abs(e.v) < Date.now() - 2 * 864e5); }, live = () => [...D].filter(([k]) => !/^[dpw]:/.test(k) || !gone(k.slice(2)));
const rows = () => live().map(([k, e]) => [k, e.v, e.t]);
/** 반 열쇠를 가지고 있으면 안 되는 기기가 있는지 */
const tooMany = () => [...gave].some((g) => (g === '*' ? mode() !== 'open' : pass(g) !== 'key' && (mode() === 'shut' || !okay(g))));
/** 반 열쇠를 새로 지음 */
async function turn() { const k = K.random(32); ck = { ep: (ck?.ep || 0) + 1, id: K.b64((await K.digest(k)).slice(0, 6)), k: K.b64(k) }; gave = new Set(); if (!me.out) await setClass(k); }
async function build() {
  const m = mode(), w = {}; for (const [q, e] of D) { if (!q.startsWith('d:')) continue; const dv = q.slice(2), p = pass(dv), pk = get('p:' + dv); if (!p || !pk) continue; const give = p === 'key' || (m !== 'shut' && p !== 'no'); if (give) gave.add(dv); w[dv] = await K.pack(K.between(T, pk), { v: e.v, t: e.t, ...(give ? { k: ck.k } : {}), ...(p === 'key' ? { d: T.d } : {}) }); }
  for (const p of outside()) if (p.dv && !w[p.dv]) w[p.dv] = await K.pack(K.between(T, p.pk), { no: p.no }); for (const [dv, o] of bad) if (!(dv in w) || !pass(dv)) w[dv] = await K.pack(K.between(T, o.pk), { bad: { q: o.q, n: o.n } });
  if (m === 'open') gave.add('*'); top = Math.max(Date.now(), top + 1); const b = JSON.stringify({ n: top, T: Date.now(), m, ep: ck.ep, id: ck.id, sp: SP, pn: get('pin') ? 1 : 0, w, ...(m === 'open' ? { o: ck.k } : {}), s: await K.pack(sealed(), { D: rows(), k: ck.k, gv: [...gave] }) }); return { k: 'door', b, g: await K.sign(T, b) };
}
/** 문의 모습을 올림. only = 그 서버에만 */
const send = async (only) => { /* 막 이어졌으면, 서버에 남은 것을 먼저 들어서 합친 다음에 올림 */ for (let i = 0; i < 12 && !buses.some((B) => B.ok && (B.doc || now() - B.sub > 1500)); i++) await wait(150); return inLine(async () => { if (!T || !ck) return; const o = await build(); for (const B of only ? [only] : buses) B.lag = !B.post(o); if (!only) told = now(); await saveT(); }); };
/** 문을 고침: [[이름, 값]…]. 반 열쇠를 가지면 안 되는 기기가 생겼으면 열쇠도 바꿈 */
const edit = (list) => inLine(async () => { if (!T) return; for (const [k, v] of list) put(k, v, Math.max(Date.now(), lam + 1)); if (tooMany()) await turn(); await saveT(); }).then(() => { changed(); echo = 2; return send(); });
/** 방 이름과 맞는 선생님 열쇠로 서명한 것만 믿음 → 그 속, 아니면 null */
async function honest(o) { try { if (o?.k !== 'door' || typeof o.b !== 'string' || o.b.length > 12e4) return null; const q = JSON.parse(o.b); if (typeof q.sp !== 'string' || (q.sp !== SP && await K.roomOf(q.sp) !== ROOM)) return null; return await K.verify(q.sp, o.b, o.g) ? q : null; } catch { return null; } }
async function hearDoor(o, B, fresh) {
  if (T && o?.k !== 'gift' && !(await honest(o))) { B.lag = true; return; } /* 누가 엉뚱한 것을 남겨 두었음: 바른 것으로 다시 올림 */ if (o?.k === 'gift') { await gifted?.(o); return; } const q = T ? JSON.parse(o.b) : await honest(o); if (!q) return; SP = q.sp;
  heard = true; B.doc = now(); if (fresh) { liveAt = now(); if (!T) { const s = q.T - Date.now(), v = Math.abs(s) > 9e4 ? s : 0; if (Math.abs(v - skew) > 5e3) kept.set('nb-skew', skew = v); } } await (T ? merge(q, B) : take(q));
}
/** 아이 기기: 내 봉투를 열어 봄 */
async function take(q) {
  if (q.n < seen.n) return; let b = null; if (q.w?.[ME.dv]) try { b = await K.unpack(K.between(ME, SP), q.w[ME.dv]); } catch { /* 내 것이 아님 */ } const was = JSON.stringify([seen.m, mine, ck?.id, note]);
  if (b?.d) { /* 선생님 기기가 됨 */ T = { d: b.d, ...K.fromPub(SP) }; me.key = true; await merge(q, null); tune(); await saveT(); changed(); return; }
  seen = { n: q.n, m: q.m, pn: q.pn }; mine = b?.v ? { v: b.v, t: b.t || 0 } : null; note = { no: b?.no || note.no || 0, bad: b?.bad || null }; const k = b?.k || q.o || '', id = ck?.id; ck = k ? { ep: q.ep, id: q.id, k } : null; me.lone = !!ck && !okay(); if (ck && ck.id !== id && !me.out) await setClass(K.un64(ck.k)); saveMine(); if (JSON.stringify([seen.m, mine, ck?.id, note]) !== was) changed();
}
/** 선생님 기기: 다른 선생님 기기가 아는 것과 합침 */
async function merge(q, B) {
  let s; try { s = await K.unpack(sealed(), q.s); } catch { return; } let news = false; top = Math.max(top, q.n); for (const [k, v, t] of s.D) if (put(k, v, t)) news = true;
  if (!ck || q.ep > ck.ep || (q.ep === ck.ep && q.id > ck.id)) { ck = { ep: q.ep, id: q.id, k: s.k }; gave = new Set(s.gv); news = true; if (!me.out) await setClass(K.un64(ck.k)); } else if (q.id === ck.id) for (const g of s.gv) gave.add(g);
  if (pass() !== 'key' && D.has('d:' + me.dv)) { /* 다른 선생님 기기가 이 기기를 뺌 */ T = null; me.key = false; ck = null; kept.set('nb-class-' + ROOM, ''); await K.put('nb-class-' + ROOM, null); changed(); return; }
  const got = new Map(s.D.map(([k, , t]) => [k, t])), behind = q.id !== ck.id || live().some(([k, e]) => !(got.get(k) >= e.t)); if (B) B.lag = behind; if (behind && !me.out && first() && now() - told > 400) send(); /* 막 깨어난 선생님 폰이 옛것을 올렸을 때, 아이들이 쫓겨나기 전에 바로잡음 */ if (news) { await saveT(); changed(); }
}
/** 문밖의 기기를 챙기는 선생님 기기는 하나면 됨: TV 가 먼저 */
const first = () => { const rank = (r, i) => (r === 'tv' ? '0' : '1') + i, mineAt = rank(me.role, me.id); return !others().some((p) => (p.role === 'tv' || p.role === 'sir') && rank(p.role, p.id) < mineAt); };
/** 1초마다: 서버에 남은 글이 없거나 옛것이면 다시 올리고, 지난 허락을 거두고, 문밖에 누가 있으면 가끔 다시 알려 줌 */
let alone = 0; function round() {
  const t = now(); if (!T) { /* 문 안에 있는데 아무도 안 보이면, 열쇠가 바뀐 소식을 놓친 것일 수 있으므로 문의 모습을 다시 받아 봄 */ if (!me.out && !linked().length && known()) { if (++alone === 6 || alone === 20 || alone % 120 === 60) tune(true); } else alone = 0; return; }
  if (me.out) return; if (tooMany() && first()) { edit([]); return; } if (echo > 0) { echo--; send(); return; } for (const B of buses) if (B.ok && t - B.sub > 1600 && (!B.doc || B.lag) && t - B.put > 3000 && t > B.rest) { B.doc ||= t; send(B); } if (outside().length && t - told > 5000 && first()) send();
}
/** 문 앞에 누가 왔음: 기기의 이름표와 번호를 셈하고 바로 알려 줌 */
const DV = new Map(); function met(p) { const q = DV.get(p.pk); if (q) { p.dv = q.dv; p.no = q.no; return; } K.deviceOf(p.pk).then(async (dv) => { if (!T) return; const o = { dv, no: await secret(dv) }; if (DV.size > 200) DV.clear(); DV.set(p.pk, o); for (const x of outside()) if (x.pk === p.pk) Object.assign(x, o); changed(); if (first()) send(); }); }

// ───────── 선생님이 하는 일 ─────────
/** '오늘'은 새벽 네 시까지 */
const tonight = () => { const d = new Date(); d.setHours(d.getHours() < 4 ? 4 : 28, 0, 0, 0); return +d; };
/** how: today / always. q = guests() 의 한 줄(이미 허락한 기기면 이름표만) */
export const allow = (dv, how, q) => edit([['d:' + dv, how === 'always' ? 1 : tonight()], ...(q?.pk ? [['p:' + dv, q.pk]] : []), ...(q?.n ? [['w:' + dv, { n: q.n, d: q.d }]] : [])]);
/** 돌려보냄: 3분 뒤에야 다시 물어볼 수 있음. 같은 날 또 돌려보내면 30분, 그다음은 네 시간 */
export function refuse(dv, q) { const o = D.get('d:' + dv), again = o?.v < 0 && o.t > Date.now() - 432e5; return edit([['d:' + dv, -(Date.now() + (again ? Math.min((-o.v - o.t) * 10, 144e5) : 18e4))], ...(q?.pk ? [['p:' + dv, q.pk]] : [])]); }
/** 허락을 거둠. 들어와 있으면 나가게 되고, 반 열쇠가 바뀜 */
export const remove = (dv) => edit([['d:' + dv, 0]]);
/** 문을 바꿈. 열어 두었다가 '허락 받기'로 바꿀 때는, 지금 들어와 있는 아이들을 오늘만 허락해서 놀던 것이 끊기지 않게 함 */
export async function setMode(m) { if (!T || m === mode()) return; const more = []; if (mode() === 'open' && m === 'ask') for (const p of linked()) { if (p.role === 'tv' || p.role === 'sir' || !p.pk) continue; const dv = await K.deviceOf(p.pk); if (!okay(dv) && pass(dv) !== 'key') more.push(['d:' + dv, tonight()], ['p:' + dv, p.pk], ['w:' + dv, { n: nameOf(p), d: '' }]); } await edit([...more, ['m', m]]); }
/** 게임 끝내기: 열어 둔 문은 다시 '허락 받기'로, '오늘만' 허락은 없어지고 반 열쇠가 바뀜 */
export const gateBye = () => edit([...(mode() === 'open' ? [['m', 'ask']] : []), ['b', Math.max(Date.now(), lam + 1)]]);
/** 그 기기를 쓰는 아이의 별명 */
export const nameOf = (p) => { const s = [0, 1, 2].find((q) => X.get('slot' + q)?.id === p.id), k = p.kd || (s != null ? X.get('slot' + s)?.kid : ''); return V.kids[k]?.nick || ''; };
/** 문밖에서 물어보고 기다리는 기기들 → [{dv, pk, n 별명, c 고양이, d 기기, no 번호, old 전에 허락한 적이 있는지}] */
export function guests() { const S = new Set(); if (!T || mode() !== 'ask') return []; return outside().filter((p) => p.dv && !S.has(p.dv) && S.add(p.dv) && !pass(p.dv)).slice(0, 6).map((p) => ({ dv: p.dv, pk: p.pk, n: p.kn.n, c: p.kn.c, d: p.kn.d, no: p.no, old: D.has('w:' + p.dv) })); }
/** 허락한 기기들(선생님 화면의 목록) → [{dv, p, n, d, t, on}] */
export function passes() { const L = linked(); return [...D.keys()].filter((k) => k.startsWith('d:')).map((k) => { const dv = k.slice(2), w = get('w:' + dv) || {}, q = L.find((p) => p.dv === dv && p.role !== 'sir') || L.find((p) => p.dv === dv); return { dv, p: pass(dv), t: D.get(k).t, n: (q && nameOf(q)) || w.n || '', d: w.d || '', on: q ? q.role : dv === me.dv ? me.role : '' }; }).filter((q) => /^(always|today|key)$/.test(q.p)).sort((a, b) => (b.p === 'key') - (a.p === 'key') || !!b.on - !!a.on || b.t - a.t); }
/** 선생님이 'TV에서는 허락하지 못하게' 해 두었는지 */
export const tvLock = () => !!get('lock'), setLock = (v) => edit([['lock', v ? 1 : 0]]);

// ───────── 선생님 비밀번호와, 선생님 기기 더하기 ─────────
const TRY = () => 'nb-miss-' + ROOM, tries = () => { try { return JSON.parse(kept.get(TRY())) || { n: 0, t: 0 }; } catch { return { n: 0, t: 0 }; } }, missed = () => { const q = tries(); kept.set(TRY(), JSON.stringify({ n: q.n + 1, t: Date.now() })); return 'no'; };
/** 잠깐 못 누르는 시간(초). 다섯 번 틀리면 30초, 그다음부터 두 배씩 */
export const cooling = () => { const q = tries(); return q.n < 5 ? 0 : Math.max(0, Math.ceil(Math.min(600, 30 * 2 ** (q.n - 5)) - (Date.now() - q.t) / 1000)); };
/** 이 반의 비밀번호가 정해져 있는지(선생님 기기). 아직 교실과 이어지지 않은 기기는 전에 쓰던 것 */
export const pinSet = () => (T ? !!get('pin') : token.k ? seen.pn !== 0 : !!setting('tpin'));
/** 비밀번호 맞히기 → ok / no / wait(여러 번 틀려서 쉬는 중) */
export async function prove(pin) { if (cooling()) return 'wait'; if (await hashPin('teacher', pin) !== (T ? get('pin') : setting('tpin'))) return missed(); kept.set(TRY(), ''); return 'ok'; }
export const setPin = async (pin) => edit([['pin', await hashPin('teacher', pin)]]);
/** 한 번 쓰는 코드(10분): 선생님 화면의 네모 그림에 들어감. 이 코드와 비밀번호를 함께 아는 기기에게만 선생님 열쇠를 건네줌 */
let INV = null; const bad = new Map(); export const invite = () => { if (!INV || now() > INV.until - 6e4) INV = { c: K.b64(K.random(9)), until: now() + 6e5, miss: 0, q: new Set() }; return INV.c; };
async function joined(o) {
  if (!T || !INV || now() > INV.until || typeof o.x !== 'string' || !/^[\w-]{43}\.[\w-]{43}$/.test(o.pk || '')) return; let m; try { m = await K.unpack(K.between(T, o.pk), o.x); } catch { return; } if (m.c !== INV.c || INV.q.has(m.q)) return; INV.q.add(m.q); const dv = await K.deviceOf(o.pk), pin = get('pin');
  if (pin && m.p !== pin) { INV.miss++; bad.set(dv, { q: m.q, n: INV.miss, pk: o.pk }); setTimeout(() => bad.delete(dv), 2e4); if (INV.miss >= 5) INV = null; send(); return; }
  edit([['d:' + dv, 2], ['p:' + dv, o.pk], ['w:' + dv, { n: '', d: String(m.d || '').slice(0, 8) }], ...(pin ? [] : [['pin', m.p]])]);
}
/** 네모 그림으로 처음 온 선생님 기기: 코드와 비밀번호를 선생님 기기만 읽을 수 있게 보냄 → ok / no / late(코드가 지났거나 TV 가 꺼져 있음) */
export async function enroll(pin, d) { const p = await hashPin('teacher', pin), q = K.b64(K.random(6)); for (let i = 0; i < 40 && !SP; i++) await wait(200); if (!SP) return 'late'; const x = await K.pack(K.between(ME, SP), { c: token.k, p, q, d }); for (let i = 0; i < 26; i++) { if (i % 3 === 0) knock({ k: 'join', pk: ME.pub, x }); await wait(400); if (T) return 'ok'; if (note.bad?.q === q) return note.bad.n >= 5 ? 'late' : 'no'; } return 'late'; }
/** 새 TV: 네모 그림(내 열쇠)을 보여 주고, 선생님 폰이 열쇠를 건네줄 때까지 기다림 */
const booth = async (pub) => 'tv' + K.b64((await K.digest('nyangbong tv ' + pub)).slice(0, 12)).replace(/[-_]/g, 'x'); let gifted = null;
export async function waitGift() { me.out = true; goRoom(await booth(ME.pub)); gifted = async (o) => { let b; try { b = await K.unpack(K.between(ME, o.sp), o.x); } catch { return; } const t = { d: b.d, ...K.fromPub(o.sp) }, s = await K.sign(t, 'nyang'); if (!(await K.verify(o.sp, 'nyang', s))) return; gifted = null; T = t; SP = o.sp; D.clear(); for (const [k, v, u] of b.D) put(k, v, u); ck = b.ck; gave = new Set(b.gv); top = b.n || 0; goRoom(await K.roomOf(SP)); await saveT(); settle(); window.__go = 1; location.replace(location.pathname + (Q.has('b') ? '?b=' + encodeURIComponent(Q.get('b')) : '')); }; await connect(); return ME.pub; }
/** 선생님 폰: 찍은 화면을 우리 반의 TV 로 */
export async function giveTv(pub) { const dv = await K.deviceOf(pub); await edit([['d:' + dv, 2], ['p:' + dv, pub], ['w:' + dv, { n: '', d: 'tv' }]]); const room = await booth(pub), x = await K.pack(K.between(T, pub), { d: T.d, D: rows(), ck, gv: [...gave], n: top }); for (let i = 0; i < 6; i++) { toss(room, { k: 'gift', sp: SP, x }); await wait(900); } }
if (HOME) window.__g0 = { D, mode, pass, may, inside, guests, passes, setMode, allow, refuse, remove, gateBye, get T() { return T; }, get ck() { return ck; }, get gave() { return [...gave]; }, get skew() { return skew; }, get seen() { return seen; } };
