// 들어오는 문: 링크나 QR 코드가 있어도, 선생님이 문을 열어 두었거나 이 기기를 허락해야 들어옴. 선생님 화면(teacher.html)도 쓰므로 3D 는 부르지 않음
//  · 문의 모습 D: 이름 → 값 v 와 적은 때 t(늦게 적은 것이 이김). 방마다 따로임
//      'm' 문: ask 허락 받기(처음 값) / open 열어 두기 / shut 닫아 두기
//      'b' 게임을 끝낸 때. 그 앞에 받은 '오늘만' 허락은 없어짐
//      'd:기기' 허락: 0 없음 / 1 늘 / 2 선생님 기기(TV, 선생님 화면) / 큰 수 = 그때까지 / 음수 = 그때까지 돌려보냄
//  · 고치는 것은 선생님 기기뿐. 고치면 중계 서버 네 곳에 남겨 두는 글(net.js 의 B.post)로 올려서, 선생님 기기가 모두 꺼져 있어도 새로 온 기기가 문이 열렸는지 앎
//  · 문밖(me.out)의 기기가 할 수 있는 것은 두드리기(me.kn)와 선생님 비밀번호 확인('pw')뿐. 별명, 기록, 코인은 허락을 받은 뒤에야 건너감
//  · 서버가 없는 게임이라, 코드를 고칠 줄 아는 사람까지 막는 자물쇠는 아님
import { me, on, linked, outside, kept, tab, ROOM, all, buses, X, settle, beat } from './net.js';
import { add, setting, V, hashPin, own, kidList, GATED } from './vault.js';
const Q = new URLSearchParams(location.search), now = () => performance.now();
/** 내 컴퓨터에서 시험할 때만 문 없이 지나감(사이트에서는 듣지 않음) */
export const FREE = /^(127\.0\.0\.1|localhost)$/.test(location.hostname) && (Q.has('quick') || Q.has('free'));
const D = new Map(), subs = []; let top = 0, skew = 0, told = -1e9, heard = false;
/** 선생님 기기의 시계에 맞춘 지금(패드의 시계가 틀려도 '오늘만'이 맞게) */
const clock = () => Date.now() + skew;
function put(k, v, t) { const o = D.get(k); if (o && (o.t > t || (o.t === t && JSON.stringify(o.v) >= JSON.stringify(v)))) return false; D.set(k, { v, t }); top = Math.max(top, t); return true; }
const store = () => { const s = JSON.stringify([...D].map(([k, e]) => [k, e.v, e.t])); kept.set('nb-door-' + ROOM, s); tab.set('nb-door-' + ROOM, s); }, changed = () => { for (const f of [...subs]) f(); };
/** 문이 바뀌면 부름 */
export const onDoor = (f) => { subs.push(f); return () => subs.splice(subs.indexOf(f), 1); };
/** 이제 쓸데없는 것(지난 허락)은 올리지 않음 */
const live = () => [...D].filter(([k, e]) => !k.startsWith('d:') || (e.v === 1 || e.v === 2 ? true : e.v === 0 ? e.t > clock() - 30 * 864e5 : Math.abs(e.v) > clock() - 2 * 864e5));
const doc = () => ({ k: 'door', T: Date.now(), key: keeper() ? 1 : 0, e: live().map(([k, e]) => [k, e.v, e.t]) }), post = () => { const o = doc(); for (const B of buses) { B.post(o); B.lag = false; } told = now(); };
function set(k, v) { put(k, v, Math.max(Date.now(), top + 1)); store(); post(); changed(); }

// ───────── 물어보기 ─────────
/** 문: ask / open / shut */
export const mode = () => D.get('m')?.v || 'ask';
/** 문의 모습을 한 번이라도 들었는지 */
export const known = () => heard || D.size > 0;
/** 그 기기의 허락: key 선생님 기기 / always 늘 / today 오늘만 / no 돌려보냄 / 빈 글자 */
export const pass = (dv = me.dv) => { const o = D.get('d:' + dv); return !o || !o.v ? '' : o.v === 2 ? 'key' : o.v === 1 ? 'always' : o.v < 0 ? (clock() < -o.v ? 'no' : '') : clock() < o.v && o.t > (D.get('b')?.v || 0) ? 'today' : ''; };
export const keeper = () => pass() === 'key';
const okay = (dv) => /^(always|today)$/.test(pass(dv));
/** 아이 기기로 들어와도 되는지 */
export const may = () => FREE || keeper() || mode() === 'open' || (mode() === 'ask' && okay());
/** 지금 이 화면이 문 안에 있어도 되는지. 선생님 화면은 열 때마다 비밀번호를 물어보므로 teacher.js 가 정함 */
export const inside = () => FREE || (me.role === 'tv' ? keeper() : me.role === 'sir' ? !me.out : may());
/** 선생님 기기(TV, 선생님 화면)가 켜져 있는지: 2 켜짐, 1 예전 판으로 켜져 있음, 0 없음 */
export const awake = () => { const L = linked().filter((p) => p.role === 'tv' || p.role === 'sir'); return L.some((p) => p.w >= 2) ? 2 : L.length ? 1 : 0; };

/** 처음 연 창이면 서버에 남은 문 소식을 잠깐 기다려 봄(길어야 2.5초). 이 기기가 알던 것과 그사이 달라졌을 수 있음 */
export const glance = async () => { if (FREE || tab.get('nb-in') === ROOM) return; for (let i = 0; i < 25 && !heard; i++) await new Promise((r) => setTimeout(r, 100)); };
/** 문 안으로: 이제부터 표와 저장을 나눔 */
export const enter = () => { me.out = false; me.kn = null; tab.set('nb-in', ROOM); settle(); beat(); };

// ───────── 듣고 알리기 ─────────
/** 방이 정해지고 길을 열기 바로 앞에(net.js 의 join) */
export function ready() {
  if (!Q.has('forget')) for (const box of [kept, tab]) try { for (const [k, v, t] of JSON.parse(box.get('nb-door-' + ROOM)) || []) put(k, v, t); } catch { /* 처음 */ }      // ?forget = 시험용: 알던 것을 잊고 시작
  skew = +kept.get('nb-skew') || 0; me.out = me.role === 'sir' || !inside(); on('door', hearDoor); on('pw', answer); setInterval(round, 1000);
}
function hearDoor(o, B, fresh) {
  if (!Array.isArray(o?.e)) return; heard = true; let news = false; for (const [k, v, t] of o.e) if (put(k, v, t)) news = true; const got = new Map(o.e.map(([k, , t]) => [k, t])); B.doc = now(); B.lag = live().some(([k, e]) => !(got.get(k) >= e.t));
  if (fresh && o.key && !keeper()) { const s = o.T - Date.now(); const v = Math.abs(s) > 9e4 ? s : 0; if (Math.abs(v - skew) > 5e3) kept.set('nb-skew', skew = v); } if (news) { store(); changed(); }
}
/** 1초마다: 서버에 남은 글이 없거나 옛것이면 다시 올리고, 문밖에 누가 있으면 가끔 다시 알려 줌 */
function round() {
  if (me.out || !D.size) return; const t = now(), K = keeper(); if (K) for (const B of buses) if (B.ok && t - B.sub > 1600 && (!B.doc || B.lag) && t - B.put > 3000) { B.lag = false; B.doc ||= t; B.post(doc()); }
  if (t - told > 4000 && outside().length && (K || !awake())) post();
}

// ───────── 선생님이 하는 일 ─────────
/** '오늘'은 새벽 네 시까지 */
const tonight = () => { const d = new Date(clock()); d.setHours(d.getHours() < 4 ? 4 : 28, 0, 0, 0); return +d; };
/** 이 기기를 선생님 기기로(비밀번호를 맞힌 뒤) */
export const makeKeeper = () => { if (!keeper()) set('d:' + me.dv, 2); };
/** how: today / always / key */
export function allow(dv, how, name) { if (name) add('set', { s: 'who.' + dv, v: name }); set('d:' + dv, how === 'key' ? 2 : how === 'always' ? 1 : tonight()); }
/** 돌려보냄: 3분 뒤에야 다시 물어볼 수 있음. 같은 날 또 돌려보내면 30분, 그다음은 네 시간 */
export function refuse(dv) { const o = D.get('d:' + dv), again = o?.v < 0 && o.t > clock() - 432e5; set('d:' + dv, -(clock() + (again ? Math.min((-o.v - o.t) * 10, 144e5) : 18e4))); }
/** 허락을 거둠. 들어와 있으면 나가게 됨 */
export const remove = (dv) => set('d:' + dv, 0);
/** 문을 바꿈. 열어 두었다가 '허락 받기'로 바꿀 때는, 지금 들어와 있는 아이들을 오늘만 허락해서 놀던 것이 끊기지 않게 함 */
export function setMode(m) { if (m === mode()) return; if (mode() === 'open' && m === 'ask') for (const p of linked()) if (p.role !== 'tv' && p.role !== 'sir' && !okay(p.dv) && pass(p.dv) !== 'key') allow(p.dv, 'today', { n: nameOf(p), d: '' }); set('m', m); }
/** 게임 끝내기: 열어 둔 문은 다시 '허락 받기'로, '오늘만' 허락은 없어짐 */
export function gateBye() { if (mode() === 'open') set('m', 'ask'); set('b', Math.max(Date.now(), top + 1)); }
/** 그 기기를 쓰는 아이의 별명 */
export const nameOf = (p) => { const s = [0, 1, 2].find((q) => X.get('slot' + q)?.id === p.id), k = p.kd || (s != null ? X.get('slot' + s)?.kid : ''); return V.kids[k]?.nick || ''; };
/** 문밖에서 물어보고 기다리는 기기들 → [{dv, n 별명, d 기기, old 전에 허락한 적이 있는지, tv}] */
export function guests() { const seen = new Set(); return outside().filter((p) => p.kn && !seen.has(p.dv) && seen.add(p.dv) && (p.kn.d === 'tv' ? !/^(key|no)$/.test(pass(p.dv)) : mode() === 'ask' && !pass(p.dv))).map((p) => ({ dv: p.dv, n: String(p.kn.n || '').slice(0, 8), c: p.kn.c, d: p.kn.d, tv: p.kn.d === 'tv', old: !!setting('who.' + p.dv) })); }
/** 허락한 기기들(선생님 화면의 목록) → [{dv, p, n, d, on}] */
export function passes() { const L = linked(); return [...D].filter(([k]) => k.startsWith('d:')).map(([k, e]) => { const dv = k.slice(2), w = setting('who.' + dv) || {}, q = L.find((p) => p.dv === dv && p.role !== 'sir') || L.find((p) => p.dv === dv); return { dv, p: pass(dv), t: e.t, n: (q && nameOf(q)) || w.n || '', d: w.d || '', on: q ? q.role : dv === me.dv ? me.role : '' }; }).filter((q) => /^(always|today|key)$/.test(q.p)).sort((a, b) => (b.p === 'key') - (a.p === 'key') || !!b.on - !!a.on || b.t - a.t); }

// ───────── 선생님 비밀번호 ─────────
/** 문밖에서 물어본 비밀번호가 맞는지 안에 있는 기기가 대답함. 맞고 틀린 것만 알려 줌. 한 기기가 자꾸 틀리면 잠깐 대답하지 않음 */
const miss = new Map(); function answer(o, p) { if (me.out) return; const t = setting('tpin'), q = miss.get(p.dv) || { n: 0, t: 0 }; if (q.n >= 8 && now() - q.t < 3e5) return; if (!t && me.role !== 'tv' && me.role !== 'sir') return; const v = !t ? 2 : o.h == null ? 3 : o.h === t ? 1 : 0; if (v === 0 && q.q !== o.q) miss.set(p.dv, { n: q.n >= 8 ? 1 : q.n + 1, t: now(), q: o.q }); all({ k: 'pw!', q: o.q, v }); }
let asking = null; on('pw!', (o) => { if (asking && o.q === asking.q) asking.f(o.v); });
const ask = (h, ms = 4200) => new Promise((ok) => { const q = Math.random().toString(36).slice(2, 10), say = () => all(h == null ? { k: 'pw', q } : { k: 'pw', q, h }), t = setInterval(say, 900), end = (v) => { clearInterval(t); clearTimeout(z); asking = null; ok(v); }, z = setTimeout(() => end(null), ms); asking = { q, f: end }; say(); });
/** 선생님 비밀번호가 정해져 있는지: has / none / away(물어볼 기기가 없음) */
export async function pinState() { if (setting('tpin')) return 'has'; if (keeper()) return 'none'; const v = await ask(null); return v == null ? 'away' : v === 2 ? 'none' : 'has'; }
const TRY = () => 'nb-miss-' + ROOM, tries = () => { try { return JSON.parse(kept.get(TRY())) || { n: 0, t: 0 }; } catch { return { n: 0, t: 0 }; } };
/** 잠깐 못 누르는 시간(초). 다섯 번 틀리면 30초, 그다음부터 두 배씩 */
export const cooling = () => { const q = tries(); return q.n < 5 ? 0 : Math.max(0, Math.ceil(Math.min(600, 30 * 2 ** (q.n - 5)) - (Date.now() - q.t) / 1000)); };
/** 비밀번호 맞히기 → ok / no / away(확인해 줄 기기가 없음) / none(아직 정하지 않음) / wait(여러 번 틀려서 쉬는 중) */
export async function prove(pin) { if (cooling()) return 'wait'; const h = await hashPin('teacher', pin), t = setting('tpin'), v = t ? (t === h ? 1 : 0) : await ask(h); if (v == null) return 'away'; if (v === 2) return 'none'; if (v) { kept.set(TRY(), ''); return 'ok'; } const q = tries(); kept.set(TRY(), JSON.stringify({ n: q.n + 1, t: Date.now() })); return 'no'; }
/** 문이 생기기 전부터 교실 TV 였던 기기인지: 선생님만 하는 일을 적은 적이 있거나, 아이가 들어온 적 없이 이야기를 이끌었으면. 쓰던 TV 가 갑자기 잠기지 않게. 선생님 비밀번호도 없고 별명도 셋이 안 되면(집에서 주소만 열어 본 기기) 교실 TV 로 보지 않음 */
export const wasTv = () => { if (!setting('tpin') && kidList().length < 3) return false; const L = own().filter((E) => E[1] < GATED), did = (r) => L.some((E) => E[2] === 'set' && r.test(E[3]?.s)); return did(/^(noalone|perday|skip|lvfix)$/) || (!kept.get('nb-kid-last') && (did(/./) || L.some((E) => E[2] === 'at' && !E[3]?.solo))); };
window.__g0 = { D, mode, pass, may, inside, guests, passes, setMode, allow, refuse, remove, gateBye, get skew() { return skew; } };
