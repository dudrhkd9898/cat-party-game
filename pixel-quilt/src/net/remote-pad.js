// TV ↔ 휴대폰 "원격 조작 화면" (2026-12-07)
// TV 쪽 게임은 지금처럼 #pad 칸에 조작 화면을 그린다(화면 밖에 숨겨 둠).
// 그 내용을 휴대폰에 그대로 보내 보여 주고, 휴대폰에서 누른 것·끈 것·센서 값을 TV로 돌려보내
// 숨겨 둔 #pad의 같은 자리에 "누른 것처럼" 일으킨다. 그래서 게임 코드는 거의 안 고쳐도 된다.

/** PeerJS 설정 (js/common.js와 같은 서버들). ?peerhost=127.0.0.1&peerport=9000 이면 로컬 서버(테스트용) */
export function peerOptions() {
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
  for (const k of ['peerhost', 'peerport', 'peerpath', 'peersecure']) if (p.get(k)) keep.set(k, p.get(k));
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
