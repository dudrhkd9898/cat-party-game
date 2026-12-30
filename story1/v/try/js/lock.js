// 열쇠 다루기: 만들기, 지문, 봉투, 서명(브라우저에 들어 있는 WebCrypto 만 씀). 어느 열쇠를 누구에게 주는지는 gate.js 가 정함
//  · 기기 열쇠: 기기마다 하나(P-256). 앞쪽(공개)은 문을 두드릴 때 보내고, 뒤쪽(비밀)은 그 기기 밖으로 나가지 않음. 기기의 이름표 dv 는 앞쪽의 지문이라서 남의 이름표를 흉내 낼 수 없음
//  · 선생님 열쇠 T: 반마다 하나. 선생님 기기만 가짐. 방 이름이 곧 T 의 지문이라서, 링크를 아는 사람이 가짜 선생님을 지어내도 방 이름과 맞지 않음
//  · 반 열쇠: 반에서 오가는 모든 것을 잠그는 32바이트. 선생님이 허락한 기기마다 그 기기만 열 수 있는 봉투에 담아 건네줌. 누군가의 허락을 거두면 새로 지음
import { kept, tab, AS } from './net.js';
const S = crypto.subtle, te = new TextEncoder(), td = new TextDecoder(), ABC = 'abcdefghjkmnpqrstuvwxyz23456789', EC = (name) => ({ name, namedCurve: 'P-256' });
export const b64 = (u) => { let s = ''; for (const b of new Uint8Array(u)) s += String.fromCharCode(b); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }, un64 = (s) => Uint8Array.from(atob(String(s).replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
export const digest = async (s) => new Uint8Array(await S.digest('SHA-256', typeof s === 'string' ? te.encode(s) : s)), random = (n = 32) => crypto.getRandomValues(new Uint8Array(n));
/** 열쇠 한 쌍 {d 비밀, x, y 공개} */
export async function newPair() { const k = await S.generateKey(EC('ECDH'), true, ['deriveBits']), j = await S.exportKey('jwk', k.privateKey); return { d: j.d, x: j.x, y: j.y }; }
export const pubOf = (j) => j.x + '.' + j.y; const jwk = (j) => ({ kty: 'EC', crv: 'P-256', x: j.x, y: j.y, ...(j.d ? { d: j.d } : {}), ext: true }), fromPub = (p) => { const [x, y] = String(p).split('.'); return { x, y }; };
export { fromPub };
/** 공개 열쇠의 지문: 방 이름(z 로 시작하는 14글자)과 기기 이름표(12글자) */
export const roomOf = async (pub) => 'z' + Array.from((await digest('nyangbong class ' + pub)).slice(0, 13), (b) => ABC[b % 31]).join(''), deviceOf = async (pub) => b64((await digest('nyangbong device ' + pub)).slice(0, 9));
/** 열쇠가 있는 새 방의 이름인지(문이 생기기 전의 방은 여덟 글자) */
export const isRoom = (r) => /^z[a-hjkmnp-z2-9]{13}$/.test(r);
export const aes = (raw) => S.importKey('raw', raw, 'AES-GCM', false, ['encrypt', 'decrypt']);
/** 둘만의 잠금: 내 비밀 열쇠와 상대의 공개 열쇠로. 상대 쪽에서 거꾸로 만들어도 같은 것이 나옴 */
const MIX = new Map(); export function between(mine, pub) { const k = mine.x + pub; if (!MIX.has(k)) MIX.set(k, (async () => { const a = await S.importKey('jwk', jwk(mine), EC('ECDH'), false, ['deriveBits']), b = await S.importKey('jwk', jwk(fromPub(pub)), EC('ECDH'), false, []), bits = new Uint8Array(await S.deriveBits({ name: 'ECDH', public: b }, a, 256)), t = te.encode('nyangbong between'), u = new Uint8Array(32 + t.length); u.set(bits); u.set(t, 32); return aes(await digest(u)); })()); return MIX.get(k); }
/** 봉투: 글로 바꿔 잠금 / 엶(열쇠가 다르면 실패) */
export const pack = async (key, o) => { const iv = random(12), c = new Uint8Array(await S.encrypt({ name: 'AES-GCM', iv }, await key, te.encode(JSON.stringify(o)))), u = new Uint8Array(12 + c.length); u.set(iv); u.set(c, 12); return b64(u); }, unpack = async (key, s) => { const u = un64(s); return JSON.parse(td.decode(new Uint8Array(await S.decrypt({ name: 'AES-GCM', iv: u.slice(0, 12) }, await key, u.slice(12))))); };
const HOW = { name: 'ECDSA', hash: 'SHA-256' }, SK = new Map(), sigKey = (j, use) => { const k = j.x + use; if (!SK.has(k)) SK.set(k, S.importKey('jwk', jwk(j), EC('ECDSA'), false, [use])); return SK.get(k); };
export const sign = async (mine, text) => b64(await S.sign(HOW, await sigKey(mine, 'sign'), te.encode(text)));
export const verify = async (pub, text, sig) => { try { return await S.verify(HOW, await sigKey(fromPub(pub), 'verify'), un64(sig), te.encode(text)); } catch { return false; } };

// ───────── 잃으면 안 되는 것 ─────────
/** 열쇠는 두 곳(localStorage 와 IndexedDB)에 적음. 자리가 모자라면 두 번째 저장(vault 의 거울)을 지우고라도 적음. 거울은 곧 다시 생김 */
const DB = new Promise((ok) => { try { const q = indexedDB.open(AS + 'nb-lock', 1); q.onupgradeneeded = () => q.result.createObjectStore('kv'); q.onsuccess = () => ok(q.result); q.onerror = q.onblocked = () => ok(null); setTimeout(() => ok(null), 3000); } catch { ok(null); } });
export async function put(k, o) {
  const s = JSON.stringify(o); kept.set(k, s); if (kept.get(k) !== s) { try { localStorage.removeItem(AS + 'nb-vault'); } catch { /* 저장을 못 쓰는 곳 */ } kept.set(k, s); } tab.set(k, s);
  const db = await DB; if (db) await new Promise((ok) => { try { const t = db.transaction('kv', 'readwrite'); t.objectStore('kv').put(s, k); t.oncomplete = t.onerror = t.onabort = () => ok(); } catch { ok(); } });
}
export async function take(k) {
  for (const box of [kept, tab]) try { const o = JSON.parse(box.get(k)); if (o) return o; } catch { /* 없음 */ }
  const db = await DB; if (!db) return null; const s = await new Promise((ok) => { try { const q = db.transaction('kv').objectStore('kv').get(k); q.onsuccess = () => ok(q.result); q.onerror = () => ok(null); } catch { ok(null); } }); try { const o = JSON.parse(s); if (o) kept.set(k, s); return o; } catch { return null; }
}
/** 이 기기의 열쇠(없으면 지음) → {d, x, y, pub, dv} */
export async function device() {
  const get = async () => { let j = await take('nb-key'); if (!j?.d) { j = await newPair(); await put('nb-key', j); } return j; };
  const j = navigator.locks ? await navigator.locks.request('nb-key', get) /* 창 둘이 한꺼번에 처음 열려도 하나만 지음 */ : await get(), pub = pubOf(j); return { ...j, pub, dv: await deviceOf(pub) };
}
