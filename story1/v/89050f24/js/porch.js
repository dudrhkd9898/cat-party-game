// 문 앞 화면: 아직 허락을 받지 않은 패드와 폰, 컴퓨터가 머무는 곳. 선생님이 허락하거나 문을 열면 저절로 들어감(gate.js). 놀이와 그림은 아직 부르지 않음
//  · 패드(porch): 누구인지 고르거나 씀 → 선생님께 물어봄 → 허락 / 돌려보냄 / 닫힘
//  · 예전 링크(oldLink), 어느 반인지 모르는 기기(lost), 비밀번호로 확인해야 하는 쓰던 TV(tvPin)
import { me, status, beat, kept } from './net.js';
import { V, kidList } from './vault.js';
import { mode, may, pass, known, awake, number, onDoor, claim, cooling, waitGift } from './gate.js';
import { kid, nick, hint, clean } from './who.js';
import { KIND } from './actors.js';
import { el } from './talk.js';
const $ = (i) => document.getElementById(i), Q = new URLSearchParams(location.search), now = () => performance.now();
const pic = (cat) => { const i = new Image(); i.src = `img/cat-${KIND[cat] || cat || 'orange'}.webp`; i.alt = ''; return i; }, btn = (t, f, c = '') => { const b = el('button', c, t); b.onclick = () => f(b); return b; };
/** 말풍선을 단 고양이 */
const visitor = (say, cat, cl = '') => { const d = el('div', 'visitor ' + cl); d.append(el('p', '', say), pic(cat)); return d; };
const coarse = () => matchMedia('(pointer: coarse)').matches; export const kind = () => (!coarse() ? 'pc' : Math.min(screen.width, screen.height) < 560 ? 'phone' : 'pad');
const show = (...k) => { const s = $('porch'); s.firstElementChild.replaceChildren(...k); s.hidden = false; s.scrollTop = 0; };

/** 패드: 들어가도 되는지 물어보고 기다림. 0.3초마다, 그리고 문이 바뀔 때마다 살핌 */
export function porch() {
  const t0 = now(); let sent = false, last = null, page = 0, at = 0; const knock = (n, cat, id = '') => { hint.id = id; hint.name = id ? '' : n; last = me.kn = { n, c: KIND[cat] || '', d: kind() }; at = now(); beat(); look(); }, face = () => V.kids[hint.id || kid()]?.cat;
  const state = () => { if (may()) return 'in'; if (!known() && now() - t0 < 3600) return 'look'; if (mode() === 'shut') return 'shut'; if (pass() === 'no') { sent = true; me.kn = null; return 'no'; } if (sent) return 'again'; return me.kn ? `wait${status().up || now() - t0 < 7000 ? (awake() || now() - at < 3500 ? 2 : 0) : 9}|${number()}` : 'who' + page; };
  const list = () => { const w = kept.get('nb-kid-last'), A = kidList().sort((a, b) => (b.id === w) - (a.id === w)), L = el('div', 'names'); if (!A.length) return write(); for (const k of A) { const b = btn('', () => knock(k.nick, k.cat, k.id)); b.append(k.cat ? pic(k.cat) : el('div', 'blank', [...k.nick][0]), el('span', '', k.nick)); b.dataset.id = k.id; L.append(b); } show(el('h2', '', '누구예요?'), el('p', 'sub', '내 별명을 누르면 선생님께 물어봐요.'), L, btn('처음 왔어요', () => write(true), 'new')); };
  const write = (back) => { const i = el('input'), msg = el('p', 'err'), f = () => { const t = clean(i.value); if (!t) { msg.textContent = '별명을 써 주세요.'; return; } const k = kidList().find((q) => q.nick === t); knock(t, k?.cat, k?.id); }; i.maxLength = 6; i.placeholder = '별명'; i.autocomplete = 'off'; i.setAttribute('aria-label', '별명'); i.onkeydown = (e) => { if (e.key === 'Enter') f(); }; show(el('h2', '', '별명을 써요'), el('p', 'sub', '누가 왔는지 선생님께 알려 드려요. 진짜 이름 말고 별명으로, 여섯 글자까지 써요.'), i, msg, btn('선생님께 물어보기', f, 'go'), ...(back ? [btn('뒤로', list, 'quiet')] : [])); setTimeout(() => i.focus(), 60); };
  const draw = (s) => {
    if (s === 'look') show(visitor('똑똑!', face()), el('h2', '', '잠깐만 기다려요')); else if (s === 'shut') show(visitor('문이 닫혔네!', face(), 'down'), el('h2', '', '지금은 문이 닫혀 있어요'), el('p', 'sub', '선생님이 문을 열면 저절로 들어가요.')); else if (s === 'no') show(visitor('다음에 올게요!', face(), 'down'), el('h2', '', '지금은 들어올 수 없어요'), el('p', 'sub', '선생님께 먼저 여쭤봐요.'));
    else if (s === 'again') show(visitor('들어가도 돼요?', face()), el('h2', '', '다시 물어볼까요?'), el('p', 'sub', '선생님께 여쭤보고 누르면 더 좋아요.'), btn('다시 물어보기', () => { sent = false; me.kn = last; at = now(); beat(); look(); }, 'go')); else if (s.startsWith('who')) list();
    else { const a = +s[4], no = number(), tag = el('p', 'tagme', me.kn.n); if (no) tag.append(el('i', '', `${no}번`)); show(visitor('들어가도 돼요?', face()), el('h2', '', a === 9 ? '인터넷을 확인해 주세요' : a ? '선생님께 물어보고 있어요' : '선생님을 기다리고 있어요'), el('p', 'sub', a === 9 ? '인터넷이 이어지면 저절로 물어봐요.' : a ? '선생님이 허락하면 저절로 들어가요.' : '지금은 선생님 화면이 꺼져 있어요. 켜지면 저절로 물어봐요.'), tag, ...(nick() ? [] : [btn('별명 바꾸기', () => { me.kn = null; page++; look(); }, 'quiet')])); }
  };
  let was = null, look = () => {}; if (nick()) knock(nick(), V.kids[kid()].cat, kid());
  return new Promise((ok) => { let off = () => {}, t = 0; look = () => { const s = state(); if (s === was) return; was = s; if (s === 'in') { clearInterval(t); off(); $('porch').hidden = true; look = () => {}; ok(); return; } draw(s); }; t = setInterval(() => look(), 300); off = onDoor(() => look()); look(); });
}
/** 열쇠가 생기기 전의 링크: 이제 쓰지 않음 */
export const oldLink = () => show(visitor('어, 문이 바뀌었네!', 'orange'), el('h2', '', '이 링크는 이제 안 써요'), el('p', 'sub', '교실 TV에 나온 새 QR 코드를 찍어 주세요. TV에도 예전 그림이 나오면 TV 화면을 새로 고쳐 주세요.'));
/** 어느 반인지 모르는 기기. 컴퓨터에는 선생님 폰으로 찍는 그림도 보여 줌: 찍으면 이 컴퓨터가 우리 반의 TV 가 됨 */
export async function lost() {
  const L = [visitor('들어가도 돼요?', 'orange'), el('h2', '', '선생님 허락이 있어야 들어올 수 있어요'), el('p', 'sub', '교실 TV에 나온 QR 코드를 찍어 주세요.')]; if (!matchMedia('(any-pointer: fine)').matches || !matchMedia('(any-hover: hover)').matches) { show(...L); return; }
  const d = el('div', 'qr'), box = el('div', 'booth'); box.append(d, el('p', '', '선생님이면 선생님 폰의 카메라로 이 그림을 찍어 주세요. 이 컴퓨터가 우리 반의 TV가 돼요.')); show(...L, box); const pub = await waitGift(), u = `${location.origin}${location.pathname.replace(/[^/]*$/, '')}teacher.html${Q.has('b') ? '?b=' + encodeURIComponent(Q.get('b')) : ''}#tv=${pub}`; const q = (await import('../lib/qrcode.mjs')).default(0, 'M'); q.addData(u); q.make(); d.innerHTML = q.createSvgTag({ cellSize: 5, margin: 2, scalable: true }); d.dataset.u = u;
}
/** 쓰던 TV 같지만 확실하지 않을 때: 선생님 비밀번호를 물어봄 */
export const tvPin = () => new Promise((ok) => {
  const err = el('p', 'err'), i = el('input'), f = async () => { const v = i.value.trim(); if (!/^\d{4,8}$/.test(v)) { err.textContent = '숫자 네 개에서 여덟 개로 눌러 주세요.'; return; } b.disabled = true; const r = await claim(v); b.disabled = false; if (r === 'ok') { $('porch').hidden = true; ok(); return; } i.value = ''; err.textContent = r === 'wait' ? `여러 번 틀렸어요. ${cooling()}초 뒤에 다시 눌러 주세요.` : '비밀번호가 달라요.'; }, b = btn('TV로 열기', f, 'go'); Object.assign(i, { type: 'password', inputMode: 'numeric', maxLength: 8, placeholder: '비밀번호', autocomplete: 'off' }); i.setAttribute('aria-label', '선생님 비밀번호'); i.onkeydown = (e) => { if (e.key === 'Enter') f(); };
  show(el('h2', '', 'TV 화면은 선생님이 열어요'), el('p', 'sub', '선생님 비밀번호를 누르면 이 화면이 교실 TV가 돼요. 처음 한 번만 물어봐요.'), i, err, b, btn('선생님이 아니에요', () => lost(), 'quiet')); setTimeout(() => i.focus(), 60);
});
