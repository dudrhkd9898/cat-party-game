// 냥봉산 휴대폰 컨트롤러 (2026-12-07): TV(tv-game.html)가 보내 주는 조작 화면을 그대로 보여 주고,
// 누른 것·끈 것·흔들기·기울기를 TV로 보낸다. 주소: pad.html?room=방코드
import { peerOptions, hostId, pathOf, morph } from './net/remote-pad.js';

const Q = new URLSearchParams(location.search);
const room = (Q.get('room') || '').toUpperCase();
const pad = document.getElementById('pad');
const cover = document.getElementById('cover'), msg = document.getElementById('msg'), go = document.getElementById('go');
let clientId = localStorage.getItem('catparty-id');
if (!clientId) { clientId = Math.random().toString(36).slice(2) + Date.now().toString(36); localStorage.setItem('catparty-id', clientId); }

document.getElementById('room').textContent = room || '····';
const say = (t, btn = null) => { cover.style.display = 'grid'; msg.textContent = t; go.style.display = btn ? 'block' : 'none'; if (btn) go.textContent = btn; };
const hide = () => { cover.style.display = 'none'; };
if (!room) say('방 코드가 없어요. TV 화면의 QR을 다시 찍어 주세요');

let peer = null, conn = null, started = false, retry = null;
const send = (m) => { if (conn && conn.open) conn.send(m); };

// ---------- 참가 (센서 허락은 버튼을 누를 때만 물어볼 수 있음) ----------
go.addEventListener('click', async () => {
  if (started) { connect(); return; }
  started = true;
  // 아이폰: 두 가지 허락을 같은 누름 안에서 한꺼번에 물어봄
  await Promise.all([window.DeviceMotionEvent, window.DeviceOrientationEvent].map((E) =>
    (E && typeof E.requestPermission === 'function' ? E.requestPermission().catch(() => null) : null)));
  keepAwake();
  connect();
});
async function keepAwake() {
  try {
    if (!('wakeLock' in navigator)) return;
    await navigator.wakeLock.request('screen');
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') navigator.wakeLock.request('screen').catch(() => {}); });
  } catch { /* 화면 꺼짐 막기 실패해도 진행 */ }
}

function connect() {
  clearTimeout(retry);
  say('TV에 연결하는 중…');
  if (!peer || peer.destroyed) {
    peer = new Peer(peerOptions());
    peer.on('error', (e) => { say(e.type === 'peer-unavailable' ? 'TV 방을 못 찾았어요. TV 화면이 켜져 있는지 확인해 주세요' : '연결 문제: ' + e.type, '다시 연결'); });
    peer.on('disconnected', () => { if (!peer.destroyed) peer.reconnect(); });
    peer.on('open', () => openConn());
  } else if (peer.open) openConn();
}
function openConn() {
  if (conn) { try { conn.close(); } catch { /* 이미 닫힘 */ } }
  conn = peer.connect(hostId(room), { reliable: true });
  const c = conn;
  const timer = setTimeout(() => { if (!c.open) say('연결이 안 돼요. TV와 같은 와이파이인지 확인해 주세요', '다시 연결'); }, 15000);
  c.on('open', () => { clearTimeout(timer); c.send({ t: 'join', id: clientId }); });
  c.on('data', onMsg);
  c.on('close', () => { if (c !== conn) return; say('TV와 연결이 끊겼어요. 다시 연결하는 중…', '다시 연결'); retry = setTimeout(connect, 2500); });
}

// ---------- TV에서 온 것 ----------
const tvStyle = document.createElement('style'); document.head.insertBefore(tvStyle, document.getElementById('phone-style'));
function onMsg(m) {
  if (!m || typeof m !== 'object') return;
  if (m.t === 'hello') { if (m.role === 'watch') say('다른 휴대폰이 조작 중이에요. 여러 대 참가는 다음 단계에서 열려요'); else hide(); }
  else if (m.t === 'css') tvStyle.textContent = m.css;
  else if (m.t === 'pad') {
    const tpl = document.createElement('template'); tpl.innerHTML = m.html;
    morph(pad, tpl.content);
  } else if (m.t === 'buzz') { try { navigator.vibrate?.(m.p); } catch { /* 진동 없음 */ } }
}

// ---------- 누른 것 보내기 ----------
const held = new Map();   // 손가락 번호 → 누른 요소
const rel = (el, e) => { const r = el.getBoundingClientRect(); return [r.width ? (e.clientX - r.left) / r.width : 0.5, r.height ? (e.clientY - r.top) / r.height : 0.5]; };
const elOf = (t) => (t && t.nodeType === 1 ? t : t && t.parentElement);
pad.addEventListener('pointerdown', (e) => {
  const el = elOf(e.target), path = pathOf(pad, el); if (!path) return;
  held.set(e.pointerId, el);
  try { el.setPointerCapture(e.pointerId); } catch { /* 괜찮음 */ }
  const [x, y] = rel(el, e);
  send({ t: 'ev', type: 'pointerdown', path, x, y, id: e.pointerId });
}, true);
for (const type of ['pointermove', 'pointerup', 'pointercancel']) {
  pad.addEventListener(type, (e) => {
    const el = held.get(e.pointerId); if (!el) return;
    const [x, y] = rel(el, e);
    send({ t: 'ev', type, x, y, id: e.pointerId });
    if (type !== 'pointermove') held.delete(e.pointerId);
  }, true);
}
pad.addEventListener('click', (e) => {
  const path = pathOf(pad, elOf(e.target)); if (path) send({ t: 'ev', type: 'click', path });
}, true);
pad.addEventListener('contextmenu', (e) => e.preventDefault());

// ---------- 센서 보내기 ----------
const r2 = (v) => Math.round((v || 0) * 100) / 100;
const vec = (a) => (a && a.x != null ? [r2(a.x), r2(a.y), r2(a.z)] : null);
addEventListener('devicemotion', (ev) => { send({ t: 'dm', a: vec(ev.acceleration), g: vec(ev.accelerationIncludingGravity) }); });
let lastOri = 0;
addEventListener('deviceorientation', (ev) => {
  const n = performance.now(); if (n - lastOri < 30 || ev.beta == null) return; lastOri = n;
  send({ t: 'do', a: r2(ev.alpha), b: r2(ev.beta), g: r2(ev.gamma) });
});
window.__pad = { get open() { return !!(conn && conn.open); } };
