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
// 연결 상태(아래 작은 글로 보여 줌): 연결 방식(직접/중계), 왕복 시간, 끊긴 횟수와 마지막 이유
const net = { via: '', ms: null, drops: 0, why: '', lastPong: 0, since: 0 };
const stat = document.getElementById('stat');
function drawStat() {
  if (!stat) return;
  const on = conn && conn.open;
  stat.textContent = on ? `연결됨 · ${net.via || '…'}${net.ms != null ? ' · ' + net.ms + 'ms' : ''}${net.drops ? ` · 끊김 ${net.drops}번(${net.why})` : ''} · 센서 ${sensorText()}` : '다시 연결하는 중…';
  stat.className = on ? '' : 'bad';
}
const send = (m) => { if (conn && conn.open) conn.send(m); };

// ---------- 참가 (센서 허락은 버튼을 누를 때만 물어볼 수 있음) ----------
go.addEventListener('click', async () => {
  if (started) { connect(); return; }
  started = true;
  // 아이폰: 두 가지 허락을 같은 누름 안에서 한꺼번에 물어봄
  const asks = [window.DeviceMotionEvent, window.DeviceOrientationEvent].map((E) =>
    (E && typeof E.requestPermission === 'function' ? E.requestPermission().catch(() => null) : null));   // 둘 다 같은 누름 안에서 바로 물어야 허락 창이 뜸
  await Promise.all(asks);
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
  if (!net.since || performance.now() - net.since > 6000) say('TV에 연결하는 중…');   // 잠깐 끊겼다 다시 붙을 때는 화면을 덮지 않음
  if (!peer || peer.destroyed) {
    peer = new Peer(peerOptions());
    peer.on('error', (e) => {
      if (conn && conn.open) return;   // 방 찾기 서버 문제일 뿐 TV와는 이어져 있음 → 그대로 둠
      if (e.type === 'peer-unavailable') say('TV 방을 못 찾았어요. TV 화면이 켜져 있는지 확인해 주세요', '다시 연결');
      else lost('서버 ' + e.type);
    });
    peer.on('disconnected', () => { if (!peer.destroyed) peer.reconnect(); });
    peer.on('open', () => openConn());
  } else if (peer.open) openConn();
}
/** 끊겼을 때: 화면을 바로 덮지 않고 0.5초 뒤 조용히 다시 붙음. 6초 넘게 못 붙으면 그때 안내 화면 */
function lost(why) {
  if (!started) return;
  if (!net.since) { net.since = performance.now(); net.drops++; net.why = why; }
  releaseHeld(); drawStat();
  if (performance.now() - net.since > 6000) say('TV와 연결이 끊겼어요. 다시 연결하는 중…', '다시 연결');
  clearTimeout(retry); retry = setTimeout(connect, 500);
}
/** 연결 방식 알아보기: 직접 연결 / 인터넷 중계 서버를 거침 */
async function checkVia(c) {
  try {
    const pc = c.peerConnection; if (!pc) return;
    const st = await pc.getStats(); let pair = null;
    st.forEach((r) => { if (r.type === 'transport' && r.selectedCandidatePairId) pair = st.get(r.selectedCandidatePairId); });
    if (!pair) st.forEach((r) => { if (r.type === 'candidate-pair' && r.nominated && r.state === 'succeeded') pair = r; });
    const loc = pair && st.get(pair.localCandidateId), rem = pair && st.get(pair.remoteCandidateId);
    const t = [loc && loc.candidateType, rem && rem.candidateType];
    net.via = t.includes('relay') ? '중계 서버' : t[0] ? '직접 연결' : '';   // 중계 서버 = 인터넷의 다른 컴퓨터를 거침(느리고 잘 끊길 수 있음)
    drawStat();
  } catch { /* 몰라도 진행 */ }
}
// 1초마다 안부(핑): 4초 동안 답이 없으면 끊긴 것으로 보고 다시 붙음
setInterval(() => {
  if (!conn || !conn.open) return;
  if (performance.now() - net.lastPong > 4000) { try { conn.close(); } catch { /* 닫힘 */ } lost('응답 없음'); return; }
  conn.send({ t: 'ping', ts: performance.now(), via: net.via, ms: net.ms, drops: net.drops });
}, 1000);

function openConn() {
  if (conn) { try { conn.close(); } catch { /* 이미 닫힘 */ } }
  conn = peer.connect(hostId(room), { reliable: true });
  const c = conn;
  const timer = setTimeout(() => { if (!c.open && c === conn) say('연결이 안 돼요. TV와 같은 와이파이인지 확인해 주세요', '다시 연결'); }, 15000);
  c.on('open', () => { clearTimeout(timer); net.lastPong = performance.now(); net.since = 0; c.send({ t: 'join', id: clientId }); checkVia(c); drawStat(); });
  c.on('data', onMsg);
  c.on('close', () => { if (c === conn) lost('끊김'); });
  c.on('error', () => { if (c === conn && !c.open) lost('오류'); });
}

// ---------- TV에서 온 것 ----------
const tvStyle = document.createElement('style'); document.head.insertBefore(tvStyle, document.getElementById('phone-style'));
function onMsg(m) {
  if (!m || typeof m !== 'object') return;
  net.lastPong = performance.now();
  if (m.t === 'pong') { net.ms = Math.round(performance.now() - m.ts); drawStat(); return; }
  if (m.t === 'hello') { if (m.role === 'watch') say('다른 휴대폰이 조작 중이에요. 여러 대 참가는 다음 단계에서 열려요'); else { hide(); net.since = 0; drawStat(); } }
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
// 손잡이(.knob)는 움직이는 조각이라 기준으로 쓰면 좌표가 튐 → 늘 움직이지 않는 판(.stick) 기준
const anchorOf = (el) => (el && el.closest && el.closest('.stick')) || el;
/** 조이스틱 손잡이를 휴대폰에서 바로 그림(게임과 같은 식: 판 반지름의 60%까지) */
function drawKnob(stick, e) {
  const k = stick.querySelector('.knob'); if (!k) return;
  if (!e) { k.style.transform = ''; return; }
  const r = stick.getBoundingClientRect(), R = r.width / 2;
  let dx = (e.clientX - r.left - R) / R, dy = (e.clientY - r.top - r.height / 2) / R; const m = Math.hypot(dx, dy); if (m > 1) { dx /= m; dy /= m; }
  k.style.transform = `translate(${dx * R * 0.6}px, ${dy * R * 0.6}px)`;
}
const isStick = (el) => el && el.classList && el.classList.contains('stick');
// 움직임 보내기는 손가락마다 따로(조이스틱과 다른 손가락이 서로 덮어쓰지 않게)
const moves = new Map();   // 손가락 번호 → {last, timer, msg}
pad.addEventListener('pointerdown', (e) => {
  const el = anchorOf(elOf(e.target)), path = pathOf(pad, el); if (!path) return;
  held.set(e.pointerId, el);
  try { el.setPointerCapture(e.pointerId); } catch { /* 괜찮음 */ }
  if (isStick(el)) drawKnob(el, e);
  const [x, y] = rel(el, e);
  send({ t: 'ev', type: 'pointerdown', path, x, y, id: e.pointerId });
}, true);
for (const type of ['pointermove', 'pointerup', 'pointercancel']) {
  pad.addEventListener(type, (e) => {
    const el = held.get(e.pointerId); if (!el) return;
    const [x, y] = rel(el, e);
    if (type === 'pointermove') {
      if (isStick(el)) drawKnob(el, e);
      // 움직임은 손가락마다 많아야 초당 40번(마지막 위치는 꼭 보냄)
      let mv = moves.get(e.pointerId); if (!mv) { mv = { last: 0, timer: null, msg: null }; moves.set(e.pointerId, mv); }
      mv.msg = { t: 'ev', type, x, y, id: e.pointerId };
      const wait = 25 - (performance.now() - mv.last);
      if (wait <= 0) { mv.last = performance.now(); send(mv.msg); mv.msg = null; }
      else if (!mv.timer) mv.timer = setTimeout(() => { mv.timer = null; if (mv.msg) { mv.last = performance.now(); send(mv.msg); mv.msg = null; } }, wait);
      return;
    }
    const mv = moves.get(e.pointerId); if (mv) { clearTimeout(mv.timer); if (mv.msg) send(mv.msg); moves.delete(e.pointerId); }
    if (isStick(el)) drawKnob(el, null);
    send({ t: 'ev', type, x, y, id: e.pointerId });
    held.delete(e.pointerId);
  }, true);
}
/** 연결이 끊기면 누르고 있던 것을 놓은 것으로(다시 붙은 뒤 고양이가 한쪽으로 계속 걷지 않게) */
function releaseHeld() { for (const el of held.values()) if (isStick(el)) drawKnob(el, null); held.clear(); for (const mv of moves.values()) clearTimeout(mv.timer); moves.clear(); }
pad.addEventListener('click', (e) => {
  const path = pathOf(pad, anchorOf(elOf(e.target))); if (path) send({ t: 'ev', type: 'click', path });
}, true);
pad.addEventListener('contextmenu', (e) => e.preventDefault());
// 아이폰: 두 손가락 확대 몸짓 막기(버튼 동시 입력이 취소되지 않게)
for (const t of ['gesturestart', 'gesturechange']) document.addEventListener(t, (e) => e.preventDefault());

// ---------- 센서 상태 ----------
// 아이폰(사파리): 허락을 받아야 켜짐(버튼을 눌렀을 때만 물어볼 수 있음) / 안드로이드: https면 허락 없이 켜짐
// 카카오톡 등 앱 안 브라우저나 http 주소에서는 안 켜질 수 있음
let sensorOK = false;
const pageT0 = performance.now();
const needsAsk = typeof DeviceMotionEvent !== 'undefined' && typeof DeviceMotionEvent.requestPermission === 'function';
const sensorBtn = document.getElementById('sensor');
function sensorText() {
  if (sensorOK) return '켜짐';
  if (!window.isSecureContext) return '꺼짐(https 주소 필요)';
  if (typeof DeviceMotionEvent === 'undefined') return '없음(이 브라우저는 지원 안 함)';
  if (needsAsk) return '꺼짐(오른쪽 아래 버튼)';
  return performance.now() - pageT0 > 5000 ? '꺼짐(카톡 등 앱 안이면 크롬으로 열기)' : '확인 중…';
}
function drawSensor() {
  if (sensorBtn) sensorBtn.style.display = !sensorOK && needsAsk && started && cover.style.display === 'none' ? 'block' : 'none';
  drawStat();
}
sensorBtn?.addEventListener('click', async () => {
  for (const E of [window.DeviceMotionEvent, window.DeviceOrientationEvent]) {
    if (E && typeof E.requestPermission === 'function') { try { await E.requestPermission(); } catch { /* 거절 */ } }
  }
  setTimeout(drawSensor, 800);
});
setInterval(drawSensor, 1500);

// ---------- 센서 보내기 ----------
const r2 = (v) => Math.round((v || 0) * 100) / 100;
const vec = (a) => (a && a.x != null ? [r2(a.x), r2(a.y), r2(a.z)] : null);
let lastDm = 0, dmBest = null, dmMag = -1;
addEventListener('devicemotion', (ev) => {
  const gg = ev.accelerationIncludingGravity;
  if (!sensorOK && gg && gg.x != null) { sensorOK = true; drawSensor(); }
  const a = vec(ev.acceleration), m = a ? Math.hypot(a[0], a[1], a[2]) : 0;
  if (m >= dmMag) { dmMag = m; dmBest = { t: 'dm', a, g: vec(ev.accelerationIncludingGravity) }; }
  const n = performance.now(); if (n - lastDm < 16) return;
  lastDm = n; send(dmBest); dmBest = null; dmMag = -1;
});
let lastOri = 0;
addEventListener('deviceorientation', (ev) => {
  const n = performance.now(); if (n - lastOri < 30 || ev.beta == null) return; lastOri = n;
  send({ t: 'do', a: r2(ev.alpha), b: r2(ev.beta), g: r2(ev.gamma) });
});
window.__pad = { get open() { return !!(conn && conn.open); }, net, drop: () => conn && conn.close() };   // drop: 시험용(일부러 끊기)
