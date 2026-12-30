// 같은 방을 연 기기(TV 하나, 패드 셋)를 이어 줌. 방장이 따로 없고, 모두가 똑같은 표 X 를 나눠 가짐
//  · 바로 가는 길(WebRTC)이 되면 그 길로, 안 되면 웹소켓 서버(MQTT)를 거쳐 보냄. 학교 패드에서 시험 화면(pads/)으로 확인한 방법 그대로
//  · 표 X: 이름 → 값. 적은 차례(s)와 적은 기기(a)로 겹침을 풀어서, 늦게 오거나 두 번 와도 모두 똑같아짐. 1초마다 요약을 견주어 다르면 통째로 맞춤
//  · 이야기 짜임이 바뀌면 저장 이름(nb-co2-)과 길 이름(story2)의 번호를 올려, 옛것과 섞이지 않게 함(방 이름과 네모 그림은 그대로)
//  · 이름이 '숫자/'로 시작하면 그 장면에서만 쓰는 것(장면이 두 번 바뀌면 버림), '~'로 시작하면 저장하지 않는 것, 나머지는 기기에 저장해 다음에 이어 함
//  · 길 셋(모두 서버의 다른 이름): 문 앞(방 이름에서 나온 열쇠. 두드리기만), 문의 모습(서버에 남겨 두는 글. 선생님 열쇠로 서명됨), 반(반 열쇠로 잠금. 나머지 모두)
//    서버는 누구나 엿들을 수 있는 공개 서버이지만, 반 열쇠가 없으면 읽을 수도 끼어들 수도 없음(프로그램을 고쳐도). 열쇠를 짓고 건네는 것은 gate.js 와 lock.js
// 주소: ?r=방 이름 · ?tv=1 · 시험용 ?b=ws://…(서버 바꾸기) ?nodirect=1(바로 가는 길 막기)
const Q = new URLSearchParams(location.search), now = () => performance.now();
const enc = (s) => new TextEncoder().encode(s), dec = (u) => new TextDecoder().decode(u), hex = (u) => Array.from(u, (b) => ('0' + b.toString(16)).slice(-2)).join(''), rid = (n = 6) => hex(crypto.getRandomValues(new Uint8Array(n)));
export const AS = (Q.get('as') || 'x') + ':'; const kept = { get(k) { try { return localStorage.getItem(AS + k); } catch { return null; } }, set(k, v) { try { localStorage.setItem(AS + k, v); } catch { /* 자리가 모자라면 다른 방에서 하던 것을 지우고 한 번 더 */ try { for (const q of Object.keys(localStorage)) if (q.startsWith(AS + 'nb-co2-') && q !== AS + k) localStorage.removeItem(q); localStorage.setItem(AS + k, v); } catch { /* 저장을 못 쓰는 곳 */ } } } }, tab = { get(k) { try { return sessionStorage.getItem(AS + k); } catch { return null; } }, set(k, v) { try { sessionStorage.setItem(AS + k, v); } catch { /* 저장을 못 쓰는 곳 */ } } };
export { kept, tab };

/** 혼자 하기: 아이의 이름표(없으면 빈 글자). 혼자 할 때는 교실과 이야기를 나누지 않고, 지워지지 않는 저장(vv, ve)만 주고받음 */
export const SOLO = (tab.get('nb-solo') && tab.get('nb-kid')) || '';
export const me = { id: '', role: 'pad', up: false, z: false, out: true, key: false, dv: '', pk: '', kn: null, lone: false };      // up = 놀이가 돌아가는 중, z = 화면이 꺼졌거나 가려짐, out = 문밖(아직 허락을 받지 않음), key = 선생님 기기, dv = 이 기기의 이름표(기기 열쇠의 지문. 창을 여러 개 열어도 같음), pk = 기기 열쇠의 공개 쪽, kn = 문을 두드리는 중이면 {n 별명, c 고양이, d 기기}, lone = 문이 열려 있어서 들어온 기기(허락을 따로 받지 않음)
export let ROOM = '';      // 빈 글자 = 이 기기는 아직 어느 반인지 모름
export const peers = new Map();      // 다른 기기: 이름표 → {role, up, z, seen, …}
const T0 = now(), H = {};      // 받은 것을 넘길 곳: 종류 → 함수들
export const on = (k, f) => { (H[k] ??= []).push(f); };

// ───────── 표 X ─────────
const M = new Map(), h32 = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
let ep = 0, clock = 0, sum = 0, out = [], flushing = false, saving = 0; const subs = [];
const stepOf = (k) => { const i = k.indexOf('/'); return i > 0 && i < 4 ? +k.slice(0, i) : -1; }, lasting = (k) => k[0] !== '~' && stepOf(k) < 0;
const old = (k) => { const s = stepOf(k); return s >= 0 && s < (M.get('at')?.v ?? 0) - 1; };
function put(k, v, s, a) {
  const o = M.get(k); if (o && (o.s > s || (o.s === s && o.a <= a))) return false; clock = Math.max(clock, s); if (old(k)) return false; if (o) sum = (sum - o.h) >>> 0; const h = h32(k + '|' + s + '|' + a); M.set(k, { v, s, a, h, r: now() }); sum = (sum + h) >>> 0;
  if (k === 'at') for (const [q, e] of [...M]) if (old(q)) { M.delete(q); sum = (sum - e.h) >>> 0; } if (lasting(k)) save(); for (const f of subs) f(k, v, o?.v, a); return true;
}
const SPOT = () => (SOLO ? 'solo-' + SOLO : ROOM), store = () => { clearTimeout(saving); saving = 0; kept.set('nb-co2-' + SPOT(), JSON.stringify({ ep, e: [...M].filter(([k]) => lasting(k)).map(([k, e]) => [k, e.v, e.s, e.a]) })); }, save = () => { if (!saving) saving = setTimeout(store, 400); };
const flush = () => { flushing = false; const e = out; out = []; for (const c of cut(e)) cast({ k: 's', ep, e: c }); };
/** 너무 길지 않게 나눔 */
function cut(e) { const L = [[]]; let n = 0; for (const q of e) { const w = JSON.stringify(q).length; if (n + w > 9000 && L[L.length - 1].length) { L.push([]); n = 0; } L[L.length - 1].push(q); n += w; } return L; }
export const X = {
  /** 이 기기가 알게 된 지 몇 ms 지났는지 */
  age: (k) => now() - (M.get(k)?.r ?? now()), get: (k) => M.get(k)?.v, has: (k) => M.has(k), by: (k) => M.get(k)?.a, get ep() { return ep; }, get n() { return M.size; },
  set(k, v) { if (JSON.stringify(M.get(k)?.v) === JSON.stringify(v) && M.has(k)) return; const s = clock + 1; put(k, v, s, me.id); out.push([k, v, s, me.id]); if (!flushing) { flushing = true; setTimeout(flush, 0); } },
  keys: (p) => [...M.keys()].filter((k) => k.startsWith(p)), watch: (f) => { subs.push(f); return () => subs.splice(subs.indexOf(f), 1); },
  /** 모두 새로 시작함(처음부터, 장면 고르기). L = 이어 쓸 것 [[이름, 값]…] */
  fresh(L) { ep = Math.max(ep + 1, 1); M.clear(); sum = 0; const e = L.map(([k, v]) => { const s = clock + 1; put(k, v, s, me.id); return [k, v, s, me.id]; }); for (const c of cut(e)) cast({ k: 's', ep, e: c }); store(); beatAll(); for (const f of H.epoch || []) f(true); },
  dump: () => [...M].map(([k, e]) => [k, e.v]),
  /** 미뤄 둔 저장을 지금 함. 화면이 새로 열리기 전에 꼭: 저장보다 먼저 새로 열리면 옛 챕터로 돌아가서, 다시 새로 열리기를 끝없이 되풀이함(2026-12-30, 빠른 폰에서) */
  keep() { if (saving) store(); },
};
function heard(o) { if (o.ep < ep) return; if (o.ep > ep) { ep = o.ep; M.clear(); sum = 0; save(); for (const f of H.epoch || []) f(false); } for (const [k, v, s, a] of o.e) put(k, v, s, a); }
let fullAt = -1e9; const full = (wide) => { const t = now(); if (t - fullAt < 1500) return; fullAt = t; for (const c of cut([...M].map(([k, e]) => [k, e.v, e.s, e.a]))) (wide ? both : cast)({ k: 's', ep, e: c }); };

// ───────── 누가 있는지 ─────────
const LATE = 5200;
/** 지금 이어져 있는지 */
const alive = (p) => !!p && !p.gone && now() - p.seen < (p.d.B ? LATE : LATE + 2500), apart = (p) => !!SOLO || p?.role === 'solo';
export const online = (id) => { if (id === me.id) return true; const p = peers.get(id); return alive(p) && !apart(p); };
export const others = () => [...peers.values()].filter((p) => online(p.id));
/** 혼자 하는 기기까지 모두(저장을 나눌 때, 선생님 화면) */
export const linked = () => [...peers.values()].filter(alive);
/** 문 앞에서 두드리는 기기들(선생님 기기만 들음): 이름표 → {dv, pk, kn, seen}. 반의 기기(peers)와 섞지 않음 */
const PORCH = new Map(); export const outside = () => [...PORCH.values()].filter((p) => !p.gone && now() - p.seen < 8000);
export const tvs = () => [...(me.role === 'tv' ? [me] : []), ...others().filter((p) => p.role === 'tv')].filter((p) => p.up && !p.z);
export const slotOf = (id) => [0, 1, 2].find((s) => X.get('slot' + s)?.id === id) ?? -1;
/** 앞장: 다 같이 넘어갈 때를 정하는 기기. TV 가 있으면 TV, 없으면 가장 앞 자리의 패드 */
export function leader() { const L = [me, ...others()].filter((p) => p.up && !p.z).map((p) => [p.role === 'tv' ? 0 : 1, (slotOf(p.id) + 4) % 4, p.id]).sort((a, b) => a[0] - b[0] || a[1] - b[1] || (a[2] < b[2] ? -1 : 1)); return L.length ? L[0][2] : me.id; }
let leadAt = -1e9, leadId = ''; export const lead = () => { const t = now(); if (t - leadAt > 120) { leadAt = t; leadId = leader(); } return leadId === me.id; };
export const relead = () => { leadAt = -1e9; };

// ───────── 보내고 받기 ─────────
/** 문 앞 열쇠와 반 열쇠: {key 잠그는 것, to 서버에서 쓰는 이름} */
let GATE = null, CLASS = null, moved = -1e9; const DOOR = '/door', wire_ = async (s) => { const h = new Uint8Array(await crypto.subtle.digest('SHA-256', typeof s === 'string' ? enc(s) : s)), t = new Uint8Array(await crypto.subtle.digest('SHA-256', new Uint8Array([...h, 1]))); return { key: await crypto.subtle.importKey('raw', h, 'AES-GCM', false, ['encrypt', 'decrypt']), to: 'nyangbong/story3/' + hex(t.slice(0, 10)) }; };
/** 반 열쇠를 바꿈(raw = 32바이트, null = 없음). 바로 가는 길은 모두 끊고 새 열쇠로 다시 이음: 허락을 거둔 기기가 옛 길로 계속 듣지 못하게 */
export async function setClass(raw) { const c = raw ? await wire_(new Uint8Array([...enc('nyangbong class '), ...raw])) : null; if (c?.to === CLASS?.to) return; CLASS = c; moved = now(); for (const p of peers.values()) hangup(p); for (const B of BUS) B.tune(); if (c && !me.out) setTimeout(() => beatAll(), 260); }
let no = 0, fastAt = -1e9; const BUS = [], mark = (o) => ({ ...o, i: me.id, j: me.sid, n: ++no });      // j = 이번에 연 창(새로 열면 바뀜), n = 보낸 차례
const seal = async (key, o) => { const iv = crypto.getRandomValues(new Uint8Array(12)), c = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, enc(JSON.stringify(o)))), u = new Uint8Array(12 + c.length); u.set(iv); u.set(c, 12); return u; }, unseal = async (key, u) => JSON.parse(dec(new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: u.slice(0, 12) }, key, u.slice(12)))));
const sent = new Map();      // 서버를 여러 곳 거치므로 같은 것이 두 번 옴: 번호로 한 번만 받음
/** 모두에게. fast = 금방 낡는 것(고양이 자리): 늦은 길로는 가끔만 */
export function cast(o, fast = false) {
  if (me.out || !CLASS || (SOLO && o.k !== 'vv' && o.k !== 've')) return;
  const m = mark(o); let relay = false; for (const p of peers.values()) { if (p.gone) continue; if (p.d.B) { p.d.B.tell(m); if (shaky(p)) relay = true; } else if (now() - p.seen < 9000) relay = true; } if (!peers.size) relay = !fast; if (!relay) return; if (fast) { const t = now(); if (t - fastAt < 130) return; fastAt = t; const B = BUS.find((q) => q.ok && [...peers.values()].some((p) => (!p.d.B || shaky(p)) && t - (p.ch[q.name] || -1e9) < 6000)) || BUS.find((q) => q.ok); B?.tell(m); return; } for (const B of BUS) B.tell(m);
}
function mqtt(name, url, user) {
  const B = { name, ok: false, err: '', heard: 0, asked: 0 }; let ws = null, buf = new Uint8Array(0), beat = 0, tries = 0, up = false, ask = 0; const str = (s) => { const b = enc(s); return [b.length >> 8, b.length & 255, ...b]; };
  const pkt = (head, body) => { let n = body.length; const L = []; do { let d = n & 127; n >>= 7; if (n) d |= 128; L.push(d); } while (n); const u = new Uint8Array(1 + L.length + body.length); u[0] = head; u.set(L, 1); u.set(body, 1 + L.length); return u; };
  const push = (head, to, key, o) => { if (B.ok) seal(key, o).then((u) => { if (!B.ok || ws.readyState !== 1 || ws.bufferedAmount > 90000) return; const t = str(to), b = new Uint8Array(t.length + u.length); b.set(t); b.set(u, t.length); ws.send(pkt(head, b)); }).catch(() => {}); };
  /** 반에 */ B.tell = (o) => { if (CLASS && !me.out) push(0x30, CLASS.to, CLASS.key, o); }; /** 문 앞에 */ B.knock = (o) => push(0x30, GATE.to, GATE.key, o); /** 다른 방의 문에(새 TV 에게 열쇠를 건넬 때) */ B.toss = (w, o) => push(0x30, w.to + DOOR, w.key, o);
  /** 서버에 남겨 두는 글(다음에 들어오는 기기가 바로 받음). 문의 모습에만 씀. 올리자마자 길을 끊는 서버에는(두 번) 더 올리지 않음 */ B.put = -1e9; B.shy = 0; B.wipe = () => { if (B.ok) ws.send(pkt(0x31, str(GATE.to + DOOR))); }; B.post = (o) => { window.__size = JSON.stringify(o).length; if (B.shy > 1) return; B.put = now(); push(0x31, GATE.to + DOOR, GATE.key, o); };
  /** 들을 길: 문의 모습은 누구나, 문 앞은 선생님 기기만, 반은 문 안에 있는 기기만. 바뀌면 더 듣거나 그만 들음. again = 문의 모습을 다시 받아 봄 */
  let subs = new Set(); B.tune = (again_) => { if (!up || ws?.readyState !== 1 || !GATE) return; const W = new Set([GATE.to + DOOR, ...(me.key && !me.out ? [GATE.to] : []), ...(CLASS && !me.out ? [CLASS.to] : [])]), more = [...W].filter((t) => !subs.has(t) || (again_ && t.endsWith(DOOR))), less = [...subs].filter((t) => !W.has(t)), id = () => { ask = ask % 60000 + 1; return [ask >> 8, ask & 255]; }; subs = W; if (more.length) ws.send(pkt(0x82, [...id(), ...more.flatMap((t) => [...str(t), 0])])); if (less.length) ws.send(pkt(0xa2, [...id(), ...less.flatMap(str)])); };
  const read = () => { for (;;) { if (buf.length < 2) return; let n = 0, k = 1, f = 0; for (;;) { if (k >= buf.length) return; const d = buf[k++]; n |= (d & 127) << f; f += 7; if (!(d & 128)) break; } if (buf.length < k + n) return; const type = buf[0] >> 4, stay = buf[0] & 1, b = buf.slice(k, k + n); buf = buf.slice(k + n);
    if (type === 2) { if (b[1]) { B.err = '거절'; ws.close(); return; } up = true; subs = new Set(); B.tune(); } else if (type === 9) { if (!B.ok) B.sub = now(); B.ok = true; B.err = ''; tries = 0; B.ms = Math.round(now() - B.t0); clearTimeout(B.kill); clearInterval(beat); beat = setInterval(() => { if (ws.readyState === 1) ws.send(new Uint8Array([0xc0, 0])); }, 20000); if (me.out) knockNow(B); else B.tell(mark(hi())); } else if (type === 3) { const e = 2 + ((b[0] << 8) | b[1]), at = dec(b.slice(2, e)), u = b.slice(e); if (at === CLASS?.to) unseal(CLASS.key, u).then((o) => hear(o, name), () => {}); else if (at === GATE.to) unseal(GATE.key, u).then(porchHear, () => {}); else if (at === GATE.to + DOOR) unseal(GATE.key, u).then((o) => { for (const f of H.door || []) f(o, B, !stay); }, () => { for (const f of H.door || []) f(null, B); }); } } };
  /** 지금 길을 버리고 다시 엶. 죽은 길은 닫힘 알림이 몇 분 뒤에야 오기도 해서, 기다리지 않고 바로 새로 엶 */
  const again = (why, soon) => { const w = ws; ws = null; if (w) { w.onopen = w.onmessage = w.onclose = null; try { w.close(); } catch { /* 이미 닫힘 */ } } clearTimeout(B.kill); clearInterval(beat); clearTimeout(B.next); buf = new Uint8Array(0); B.ok = up = false; if (why) B.err = why; B.next = setTimeout(B.open, soon ? 40 : Math.min(15000, 1500 * ++tries)); };
  B.open = () => { clearTimeout(B.next); B.doc = 0; B.t0 = B.heard = now(); let w; try { w = ws = new WebSocket(url, 'mqtt'); } catch { B.err = '못 엶'; return; } w.binaryType = 'arraybuffer'; clearTimeout(B.kill); B.kill = setTimeout(() => again('늦음'), 12000); w.onopen = () => w.send(pkt(0x10, [...str('MQTT'), 4, user ? 0xc2 : 2, 0, 40, ...str('nb' + me.id + rid(2)), ...(user ? [...str(user), ...str(user)] : [])])); w.onmessage = (e) => { if (w !== ws) return; B.heard = now(); const a = new Uint8Array(e.data), m = new Uint8Array(buf.length + a.length); m.set(buf); m.set(a, buf.length); buf = m; read(); }; w.onclose = () => { if (w !== ws) return; if (now() - B.put < 1500) B.shy++; again(); }; };
  /** 길이 살아 있는지: 조용하면 물어보고(PINGREQ), 그래도 대답이 없으면 새로 엶. 와이파이가 잠깐 끊겼다 돌아오면 길이 '열림'인 채로 죽어 있어서, 아무도 서로를 못 보던 일이 있었음 */
  B.check = (t, woke) => { if (!B.ok) { if (woke && !ws) { tries = 0; clearTimeout(B.next); B.open(); } return; } if (woke) B.heard = Math.max(B.heard, t - MUTE + 2600); const q = t - B.heard; if (q > MUTE) { tries = 0; again('조용함', true); } else if ((q > 2400 || woke) && t - B.asked > 1500) { B.asked = t; try { ws.send(new Uint8Array([0xc0, 0])); } catch { /* 곧 다시 엶 */ } } };
  BUS.push(B);
}
const hi = () => ({ k: 'h', r: SOLO ? 'solo' : me.role, kd: SOLO || undefined, dv: me.dv, pk: me.lone ? me.pk : undefined, u: me.up, z: me.z, ep, c: M.size, m: sum, t: Math.round(now()), b: [...peers.values()].filter((p) => p.d.B && now() - p.d.heard > DOUBT).map((p) => p.id) });
/** 문을 두드림(문밖에서만) */
const knockNow = (B) => { if (me.kn && GATE) B.knock({ k: 'h', i: me.id, j: me.sid, pk: me.pk, kn: me.kn }); };
let beatAt = -1e9; const beatAll = () => { beatAt = now(); if (me.out) { for (const B of BUS) knockNow(B); return; } const o = mark(hi()); for (const B of BUS) B.tell(o); for (const p of peers.values()) p.d.B?.tell(o); };
export { beatAll as beat };
/** 문 앞에서 온 것(선생님 기기만). 누구나 보낼 수 있으므로 모양을 살피고, 너무 많으면 버림 */
const word = (s, n) => (typeof s === 'string' ? s.slice(0, n) : ''); function porchHear(o) {
  if (!me.key || me.out || !o || typeof o.i !== 'string' || o.i.length > 24) return; const q = PORCH.get(o.i); if (o.k === 'by') { if (q && q.j === o.j) q.gone = true; return; } if (o.k === 'join') { for (const f of H.join || []) f(o); return; } if (o.k !== 'h' || !o.kn || !/^[\w-]{43}\.[\w-]{43}$/.test(o.pk || '')) return;
  if (!q && PORCH.size >= 40) { for (const [i, p] of PORCH) if (p.gone || now() - p.seen > 8000) PORCH.delete(i); if (PORCH.size >= 40) return; } const p = { i: o.i, j: o.j, pk: o.pk, kn: { n: word(o.kn.n, 8), c: word(o.kn.c, 12), d: word(o.kn.d, 8) }, seen: now() }; PORCH.set(o.i, p); for (const f of H.porch || []) f(p);
}
function hear(o, via) {
  if (!o?.i || o.i === me.id || me.out) return; const t = now(); let p = peers.get(o.i); if (o.k === 'by') { if (p && p.j === o.j) { p.gone = true; hangup(p); relead(); for (const f of H.bye || []) f(p); } return; }
  let first = false; if (!p) { p = { id: o.i, j: o.j, role: 'pad', up: false, z: false, born: t, ch: {}, d: { n: 0, at: -1e9 }, diff: 0, ms: null }; peers.set(o.i, p); first = true; } else if (p.past?.has(o.j)) return; else if (o.j && p.j !== o.j) { if (via !== 'd' && o.k !== 'h') return; hangup(p); (p.past ??= new Set()).add(p.j); p.j = o.j; sent.delete(o.i); first = true; } if (first) setTimeout(beatAll, 40); const back = p.gone; p.gone = false; p.seen = t; if (via !== 'd') p.ch[via] = t; else p.d.heard = t;
  const Z = sent.get(o.i) || sent.set(o.i, { max: 0, seen: new Set() }).get(o.i); if (o.n != null) { if (o.n < Z.max - 400 || Z.seen.has(o.n)) return; Z.seen.add(o.n); Z.max = Math.max(Z.max, o.n); if (Z.seen.size > 900) for (const n of Z.seen) if (n < Z.max - 400) Z.seen.delete(n); }
  if (o.k === 'h') { const w = p.up + '|' + p.z + '|' + p.role; p.role = o.r; p.kd = o.kd; p.up = o.u; p.z = o.z; p.dv = o.dv || ''; p.pk = o.pk || ''; if (o.b?.includes(me.id)) p.d.deaf = t; if (w !== p.up + '|' + p.z + '|' + p.role) relead(); if (p.d.B && via === 'd') p.d.B.tell({ k: 'po', q: o.t, i: me.id, j: me.sid }); if (apart(p)) return; const same = o.ep === ep && o.c === M.size && o.m === sum; if (same) p.diff = 0; else { p.diff ||= t; if ((t - p.diff > 700 || back || first) && ep >= o.ep && M.size) full(t - p.diff > 2600); } return; }
  if (o.k === 'po') { p.ms = p.ms == null ? t - o.q : p.ms * .7 + (t - o.q) * .3; return; } if (apart(p) && o.k !== 'of' && o.k !== 'an' && o.k !== 'vv' && o.k !== 've') return; if (o.k === 's') { heard(o); return; } if (o.k === 'of') { if (o.to === me.id) offered(p, o).catch(() => {}); return; } if (o.k === 'an') { if (o.to === me.id) answered(p, o).catch(() => {}); return; } for (const f of H[o.k] || []) f(o, p);
}
// ── 바로 가는 길: 이름표가 앞선 쪽이 전화를 겁니다. 바깥 주소를 알려 주는 서버(STUN)만 쓰고 중계는 안 씀 ──
const ICE = Q.get('nodirect') ? { iceTransportPolicy: 'relay', iceServers: [] } : { iceServers: Q.get('b') ? [] : [{ urls: 'stun:stun.l.google.com:19302' }, { urls: 'stun:stun.cloudflare.com:3478' }] };
/** 들을 길을 다시 맞춤(문 안팎이 바뀌었을 때). again = 문의 모습도 다시 받아 봄 */
export const tune = (again) => { for (const B of BUS) B.tune(again); };
/** 문 앞에 보냄(문밖의 기기가 선생님 기기에게) */
export const knock = (o) => { for (const B of BUS) B.knock({ ...o, i: me.id, j: me.sid }); }, buses = BUS;
/** 다른 방의 문에 보냄: 새 TV 에게 열쇠를 건넬 때 */
export async function toss(room, o) { const w = await wire_('nyangbong porch ' + room); for (const B of BUS) B.toss(w, o); }
const all = (o) => { const m = mark(o); for (const B of BUS) B.tell(m); }, both = (o) => { const m = mark(o); for (const B of BUS) B.tell(m); for (const p of peers.values()) p.d.B?.tell(m); }, hangup = (p) => { p.d.pc?.close(); p.d = { n: 0, at: -1e9 }; };
const gathered = (pc) => new Promise((ok) => { if (pc.iceGatheringState === 'complete') { ok(); return; } pc.addEventListener('icegatheringstatechange', () => { if (pc.iceGatheringState === 'complete') ok(); }); setTimeout(ok, 3000); }), line = (p) => { p.d.pc?.close(); p.d.dc = p.d.B = null; return p.d.pc = new RTCPeerConnection(ICE); };
function wire(p, dc) { const d = p.d, B = { tell: (o) => { if (dc.readyState === 'open' && dc.bufferedAmount < 400000) try { dc.send(JSON.stringify(o)); } catch { /* 막 닫힘 */ } } }; d.dc = dc; dc.onopen = () => { d.heard = now(); d.B = B; B.tell(mark(hi())); }; dc.onmessage = (e) => { try { hear(JSON.parse(e.data), 'd'); } catch { /* 깨진 것 */ } }; dc.onclose = () => { if (d.dc === dc) { d.dc = d.B = null; d.at = now(); } }; }
async function dial(p) { const d = p.d, g = ++d.n; d.at = now(); d.offer = null; const pc = line(p); wire(p, pc.createDataChannel('g')); await pc.setLocalDescription(await pc.createOffer()); await gathered(pc); if (d.pc !== pc || p.d !== d) return; d.offer = { k: 'of', to: p.id, g: me.sid + g, sdp: pc.localDescription.sdp }; d.sent = now(); all(d.offer); }
async function offered(p, o) { const d = p.d; if (d.g === o.g) { if (d.ans) all(d.ans); return; } d.g = o.g; d.ans = null; const pc = line(p); pc.ondatachannel = (e) => wire(p, e.channel); await pc.setRemoteDescription({ type: 'offer', sdp: o.sdp }); await pc.setLocalDescription(await pc.createAnswer()); await gathered(pc); if (d.pc !== pc || p.d !== d) return; d.ans = { k: 'an', to: p.id, g: o.g, sdp: pc.localDescription.sdp }; all(d.ans); }
async function answered(p, o) { const d = p.d; if (o.g !== me.sid + d.n || d.pc?.signalingState !== 'have-local-offer') return; d.offer = null; await d.pc.setRemoteDescription({ type: 'answer', sdp: o.sdp }); }
/** 바로 가는 길이 조용하면: DOUBT 뒤에는 서버 길로도 함께 보내고, DEAD 뒤에는 그 길을 닫음(와이파이가 바뀌거나 패드가 잠들면 길이 '열림'인 채로 죽어 있어서, 보낸 것이 하나도 닿지 않던 일이 있었음) */
const DOUBT = 1500, DEAD = 5000, shaky = (p) => now() - p.d.heard > DOUBT || now() - (p.d.deaf ?? -1e9) < 2600; /* deaf = 상대가 내 말이 바로 가는 길로는 안 들린다고 알려 온 때(한쪽만 끊김) */ const MUTE = 6500; let ticked = -1e9, woke_ = false; function quiet_(t) {
  const woke = woke_ || t - ticked > 1600; woke_ = false; for (const B of BUS) B.check(t, woke);
  if (woke) for (const p of peers.values()) if (p.d.B) p.d.heard = Math.max(p.d.heard, t - DEAD + 1800); /* 내가 잠들었다 깨어난 것이면 잠깐 더 들어 봄 */ ticked = t;
  for (const p of peers.values()) { const d = p.d; if (!d.B || (t - d.heard < DEAD && d.pc?.connectionState !== 'failed')) continue; try { d.pc?.close(); } catch { /* 이미 닫힘 */ } d.dc = d.B = null; d.offer = null; d.at = t; }
}
function tick() {
  const t = now(); quiet_(t); const far = me.out || [...peers.values()].some((p) => !p.d.B && alive(p)); if (t - beatAt > (far || !peers.size ? 1000 : 2000)) beatAll(); else for (const p of peers.values()) if (p.d.B && t - (p.d.last || 0) > 800) { p.d.last = t; p.d.B.tell(mark(hi())); }
  for (const p of peers.values()) { if (t - p.seen > 60000) { p.d.pc?.close(); peers.delete(p.id); continue; } if (me.out || t - moved < 700 || !alive(p) || !window.RTCPeerConnection || p.d.B || !(me.id < p.id)) continue; const d = p.d; if (!d.n || t - d.at > (d.n < 6 ? 11000 : 40000)) dial(p).catch(() => {}); else if (d.offer && t - d.sent > 2200) { d.sent = t; all(d.offer); } }
}

// ───────── 이름표와 방 ─────────
/** 같은 기기는 다시 열어도 같은 이름표(자리와 고양이가 그대로). 한 기기에서 두 번 열면 두 번째는 새 이름표 */
async function identity() {
  let id = tab.get('nb-co-id') || kept.get('nb-co-id'); for (let k = 0; ; k++) { id ||= rid(); if (!navigator.locks) break; const ok = await new Promise((r) => { navigator.locks.request('nb-co-' + id, { ifAvailable: true }, (l) => { r(!!l); return l ? new Promise(() => {}) : undefined; }).catch(() => r(true)); }); if (ok) break; if (k < 4) await new Promise((r) => setTimeout(r, 200)); else id = null; } tab.set('nb-co-id', id); if (!kept.get('nb-co-id')) kept.set('nb-co-id', id); return id;
}
/** 이 기기의 이름표와, 주소나 저장에 적힌 방 이름. 길은 아직 열지 않음(connect) */
export async function arrive(role) { me.role = role; me.id = await identity(); me.sid = rid(3); me.z = document.hidden; ROOM = (Q.get('r') || '').replace(/[^\w-]/g, '').slice(0, 24) || kept.get('nb-co-room') || ''; }
/** 다른 방으로(길을 열기 전에만). carry = 하던 이야기도 가져감 */
export function goRoom(room, carry) { if (carry && ROOM && !kept.get('nb-co2-' + room)) { const o = kept.get('nb-co2-' + ROOM); if (o) kept.set('nb-co2-' + room, o); } ROOM = room; }
/** 문 안에 들어온 뒤에: 다음에 그냥 열어도 이 방으로 */
export const settle = () => kept.set('nb-co-room', ROOM);
/** 길을 엶 */
export async function connect() {
  try { const o = JSON.parse(kept.get('nb-co2-' + SPOT())); if (o?.e) { ep = o.ep; for (const [k, v, s, a] of o.e) put(k, v, s, a); } } catch { /* 처음 */ }
  GATE = await wire_('nyangbong porch ' + ROOM);
  const own = Q.get('b'); if (own) own.split(',').forEach((u, k) => mqtt('b' + (k + 1), u)); else { mqtt('s443', 'wss://public.cloud.shiftr.io/', 'public'); mqtt('q8084', 'wss://broker.emqx.io:8084/mqtt'); mqtt('h8884', 'wss://broker.hivemq.com:8884/mqtt'); mqtt('m8081', 'wss://test.mosquitto.org:8081/mqtt'); } for (const B of BUS) B.open(); setInterval(tick, 250);
  document.addEventListener('visibilitychange', () => { me.z = document.hidden; if (!me.z) woke_ = true; relead(); beatAll(); }); addEventListener('online', () => { woke_ = true; }); navigator.connection?.addEventListener?.('change', () => { woke_ = true; }); addEventListener('pagehide', () => { X.keep(); const o = { k: 'by', i: me.id, j: me.sid }; for (const p of peers.values()) p.d.B?.tell(o); for (const B of BUS) if (me.out) { if (me.kn) B.knock(o); } else B.tell(o); });
}
/** 상태 한 줄(시험과 선생님 메뉴) */
export const status = () => ({ room: ROOM, id: me.id, ep, n: M.size, bus: BUS.map((B) => B.name + (B.ok ? ' O' : ' X' + B.err)), peers: [...peers.values()].map((p) => ({ id: p.id, role: p.role, on: alive(p), direct: !!p.d.B, ms: p.ms && Math.round(p.ms) })), up: BUS.some((B) => B.ok), age: now() - T0 });

window.__net = () => ({ dv: me.dv, room: ROOM, out: me.out, key: me.key, cls: CLASS?.to?.slice(-6), bus: BUS.map((B) => [B.name, B.ok, B.ms, Math.round(B.doc || 0), B.shy, B.err]), peers: [...peers.values()].map((p) => [p.role, !!p.d.B, Object.keys(p.ch).join('+'), Math.round(now() - p.seen)]), porch: PORCH.size, size: window.__size }); window.__wipe = () => { for (const B of BUS) B.wipe(); };
