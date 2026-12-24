// TV ↔ 휴대폰 "원격 조작 화면" (2026-12-07)
// TV 쪽 게임은 지금처럼 #pad 칸에 조작 화면을 그린다(화면 밖에 숨겨 둠).
// 그 내용을 휴대폰에 그대로 보내 보여 주고, 휴대폰에서 누른 것·끈 것·센서 값을 TV로 돌려보내
// 숨겨 둔 #pad의 같은 자리에 "누른 것처럼" 일으킨다. 그래서 게임 코드는 거의 안 고쳐도 된다.

// ---------- 예비 서버 (2026-12-24, 주소 뒤에 ?net=2 일 때만) ----------
// 휴대폰의 신호가 늘 Metered 중계 서버(TURN)를 거친다: 숙소·학교처럼 기기끼리 막아 둔 와이파이용. 평소 주소는 그대로.
// 키 = 저장소의 server/metered-key.txt 한 줄(TURN 자격마다 나오는 API Key, 웹페이지에 넣어도 되는 키. 계정의 Secret Key 는 절대 넣지 않음)
const KEEPER = 'https://nyangbong.metered.live/api/v1/turn/credentials?apiKey=';
const NQ = new URLSearchParams(location.search);
export const BACKUP = NQ.get('net') === '2';
let relayIce = null;
/** 중계 서버 목록 받기(이미 있으면 그대로). 못 받으면 오류 */
export async function loadBackup() {
  if (relayIce) return;
  let at = NQ.get('peerhost') === '127.0.0.1' && NQ.get('keeper');   // keeper= 는 로컬 시험에서만
  if (!at) {
    const k = await fetch('../server/metered-key.txt', { cache: 'no-store', signal: AbortSignal.timeout(8000) }), key = k.ok ? (await k.text()).trim() : '';
    if (!/^[\w-]{10,}$/.test(key)) throw new Error('no key'); at = KEEPER + key;
  }
  const r = await fetch(at, { cache: 'no-store', signal: AbortSignal.timeout(8000) }); if (!r.ok) throw new Error('keeper ' + r.status);
  // 53번 포트는 브라우저가 막아 두어 기다리기만 하므로 뺌
  const list = (await r.json()).map((s) => ({ ...s, urls: [].concat(s.urls).filter((u) => !/:53(\?|$)/.test(u)) })).filter((s) => s.urls.length);
  if (!list.some((s) => s.urls.some((u) => /^turns?:/.test(u)))) throw new Error('no turn');
  relayIce = list;
}

/** PeerJS 설정 (js/common.js와 같은 서버들). ?peerhost=127.0.0.1&peerport=9000 이면 로컬 서버(테스트용) */
export function peerOptions({ relay = false } = {}) {
  const p = new URLSearchParams(location.search);
  const opts = {
    debug: 1,
    config: {
      iceServers: [
        { urls: ['stun:stun.l.google.com:19302', 'stun:stun1.l.google.com:19302'] },
        { urls: 'stun:stun.cloudflare.com:3478' },
        { urls: ['turn:eu-0.turn.peerjs.com:3478', 'turn:us-0.turn.peerjs.com:3478'], username: 'peerjs', credential: 'peerjsp' },
      ],
      sdpSemantics: 'unified-plan',
    },
  };
  if (relayIce) { opts.config.iceServers = relayIce; if (relay) opts.config.iceTransportPolicy = 'relay'; }
  if (p.get('peerhost')) {
    opts.host = p.get('peerhost');
    opts.port = Number(p.get('peerport') || 9000);
    opts.path = p.get('peerpath') || '/';
    opts.secure = p.get('peersecure') === '1';
  }
  return opts;
}
/** 테스트용 서버 설정을 휴대폰 주소에도 넘김 */
export function passQuery() {
  const p = new URLSearchParams(location.search), keep = new URLSearchParams();
  for (const k of ['peerhost', 'peerport', 'peerpath', 'peersecure', 'net', 'keeper', 'cat', 'first']) if (p.get(k)) keep.set(k, p.get(k));
  const s = keep.toString();
  return s ? '&' + s : '';
}
export const hostId = (code) => 'catparty-tv1-' + code.toUpperCase();
export function randomCode() {
  const C = 'ABCDEFGHJKLMNPQRSTUVWXYZ'; let s = '';
  for (let i = 0; i < 4; i++) s += C[Math.floor(Math.random() * C.length)];
  return s;
}

/** 조작 화면 안에서 요소의 자리(자식 번호 목록) */
export function pathOf(root, el) {
  const path = [];
  while (el && el !== root) {
    const par = el.parentElement; if (!par) return null;
    path.unshift(Array.prototype.indexOf.call(par.children, el));
    el = par;
  }
  return el === root ? path : null;
}
export function byPath(root, path) {
  let el = root;
  for (const i of path) { el = el && el.children[i]; }
  return el || null;
}

/** TV 쪽: 보낼 조작 화면에서 조이스틱 손잡이 위치를 뺌(움직일 때마다 화면 전체를 다시 보내지 않게) */
export const stripKnobs = (html) => html.replace(/(class="knob")\s+style="[^"]*"/g, '$1');

/** 휴대폰 쪽: 새 HTML과 지금 화면을 비교해 바뀐 부분만 고친다(누르고 있는 버튼·조이스틱이 사라지지 않게) */
export function morph(cur, next) {
  const a = cur.childNodes, b = next.childNodes;
  const n = Math.max(a.length, b.length);
  for (let i = 0; i < n; i++) {
    const o = a[i], m = b[i];
    if (!m) { while (cur.childNodes.length > b.length) cur.lastChild.remove(); break; }
    if (!o) { cur.appendChild(m.cloneNode(true)); continue; }
    if (o.nodeType !== m.nodeType || (o.nodeType === 1 && o.tagName !== m.tagName)) { cur.replaceChild(m.cloneNode(true), o); continue; }
    if (o.nodeType !== 1) { if (o.nodeValue !== m.nodeValue) o.nodeValue = m.nodeValue; continue; }
    const own = o.classList.contains('knob');   // 조이스틱 손잡이 위치는 휴대폰이 직접 그림(TV 값은 늦게 오고 크기도 달라 튐)
    for (const at of [...o.attributes]) if (!m.hasAttribute(at.name) && !(own && at.name === 'style')) o.removeAttribute(at.name);
    for (const at of m.attributes) if (o.getAttribute(at.name) !== at.value && !(own && at.name === 'style')) o.setAttribute(at.name, at.value);
    morph(o, m);
  }
}
