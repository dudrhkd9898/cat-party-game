// 냥봉산 말판 · TV (2026-12-07): TV 화면 = 말판(board-game.js) 그림, 조작 화면은 휴대폰으로
// 1단계: 휴대폰 1대가 모든 고양이 차례를 맡는다(지금 '혼자 시험'과 같음). 여러 대 나눠 맡기는 다음 단계.
// 주소 ?v=A|B|C&n=2|3|4 는 말판과 같음. 테스트용 ?peerhost=127.0.0.1&peerport=9000
import { peerOptions, passQuery, hostId, randomCode, pathOf, byPath, stripKnobs } from './net/remote-pad.js';

window.TV_MODE = true;
const pad = document.getElementById('pad');
const $ = (id) => document.getElementById(id);
const joinEl = $('join'), netEl = $('net');

// 숨긴 #pad에 일으킨 가짜 손가락은 진짜 포인터가 아니라 붙잡기(capture)가 실패함 → 실패해도 넘어감
const cap = Element.prototype.setPointerCapture;
Element.prototype.setPointerCapture = function (id) { try { cap.call(this, id); } catch { /* 가짜 손가락 */ } };

let peer = null, room = sessionStorage.getItem('catparty-tv-room') || '', ctrl = null, idTries = 0;   // ctrl = 조작하는 휴대폰 {id, conn}
const conns = new Set();
const setNet = (t, bad = false) => { netEl.textContent = t; netEl.className = bad ? 'bad' : ''; };

// ---------- 방 만들기 ----------
// 루트·마리 수를 바꾸거나 새 게임이면 페이지를 다시 불러오므로, 같은 방 코드를 다시 씀(휴대폰이 알아서 다시 붙음)
function openRoom() {
  if (!room) room = randomCode();
  sessionStorage.setItem('catparty-tv-room', room);
  peer = new Peer(hostId(room), peerOptions());
  peer.on('open', () => { showJoin(); setNet('휴대폰 참가를 기다리는 중'); });
  peer.on('connection', (conn) => {
    conns.add(conn);
    conn.on('data', (m) => onMsg(conn, m));
    conn.on('close', () => onClose(conn));
    conn.on('error', () => { if (!conn.open) onClose(conn); });   // 작은 오류로 열린 연결을 끊긴 것으로 보지 않음
  });
  // 방 찾기 서버와의 연결만 끊긴 것: 휴대폰과의 직접 연결은 그대로라 화면에는 알리지 않고 조용히 다시 붙음
  peer.on('disconnected', () => { if (!ctrl || !ctrl.conn.open) setNet('서버 연결이 끊겨 다시 연결하는 중…', true); setTimeout(() => { if (!peer.destroyed) peer.reconnect(); }, 1500); });
  peer.on('error', (err) => {
    if (err.type === 'unavailable-id') {   // 방금 닫은 방이 서버에 잠깐 남아 있을 수 있음 → 잠시 뒤 다시, 계속 안 되면 새 코드
      peer.destroy();
      if (++idTries > 8) room = '';
      setTimeout(openRoom, 1500); return;
    }
    if (!ctrl || !ctrl.conn.open) setNet('연결 문제: ' + err.type, true);
  });
}
function joinUrl() {
  const base = location.href.replace(/[^/]*(\?.*)?$/, '');
  return `${base}pad.html?room=${room}${passQuery()}`;
}
function showJoin() {
  const url = joinUrl();
  $('code').textContent = room;
  $('url').textContent = url;
  const qr = qrcode(0, 'M'); qr.addData(url); qr.make();
  $('qr').innerHTML = qr.createSvgTag({ cellSize: 4, margin: 2, scalable: true });
  $('mini').innerHTML = qr.createSvgTag({ cellSize: 2, margin: 1, scalable: true }) + `<b>${room}</b>`;
}
function showJoinBig(on, msg) {
  joinEl.style.display = on ? 'grid' : 'none';
  if (msg) $('jmsg').textContent = msg;
}

// ---------- 조작 화면 보내기 ----------
let sentHtml = '', sendQueued = false;
function sendPad(force = false) {
  if (!ctrl || !ctrl.conn.open) return;
  const html = stripKnobs(pad.innerHTML);
  if (!force && html === sentHtml) return;
  sentHtml = html;
  ctrl.conn.send({ t: 'pad', html });
}
new MutationObserver(() => {
  if (sendQueued) return;
  sendQueued = true;
  setTimeout(() => { sendQueued = false; sendPad(); }, 33);   // 많아야 초당 30번
}).observe(pad, { subtree: true, childList: true, attributes: true, characterData: true });
/** 휴대폰에 보낼 모양(CSS): 이 페이지의 <style> 전부 */
const cssText = () => [...document.querySelectorAll('style:not(#tv-only)')].map((s) => s.textContent).join('\n');

// 진동은 휴대폰에서
navigator.vibrate = (p) => { if (ctrl && ctrl.conn.open) ctrl.conn.send({ t: 'buzz', p }); return true; };

// ---------- 휴대폰에서 온 것 ----------
const downs = new Map();   // 손가락 번호 → 누른 요소
function fire(type, el, x, y, id) {
  const r = el.getBoundingClientRect();
  el.dispatchEvent(new PointerEvent(type, {
    bubbles: true, cancelable: true, composed: true, pointerId: 1000 + id, pointerType: 'touch', isPrimary: true,
    clientX: r.left + x * r.width, clientY: r.top + y * r.height, button: 0, buttons: type === 'pointerup' || type === 'pointercancel' ? 0 : 1,
  }));
}
function onEv(m) {
  if (m.type === 'click') { const el = byPath(pad, m.path); if (el) el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true })); return; }
  if (m.type === 'pointerdown') {
    const el = byPath(pad, m.path); if (!el) return;
    downs.set(m.id, el); fire('pointerdown', el, m.x, m.y, m.id);
    return;
  }
  const el = downs.get(m.id); if (!el) return;
  fire(m.type, el, m.x, m.y, m.id);
  if (m.type !== 'pointermove') downs.delete(m.id);
}
function releaseAll() { for (const [id, el] of downs) fire('pointercancel', el, 0.5, 0.5, id); downs.clear(); }
const rx = {};   // 받은 메시지 수(시험용)
function onMsg(conn, m) {
  if (!m || typeof m !== 'object') return;
  rx[m.t] = (rx[m.t] || 0) + 1;
  if (m.t === 'join') {
    conn.clientId = m.id;
    if (!ctrl || ctrl.id === m.id || !ctrl.conn.open) {
      ctrl = { id: m.id, conn };
      conn.send({ t: 'hello', room, role: 'ctrl' });
      conn.send({ t: 'css', css: cssText() });
      sentHtml = ''; sendPad(true);
      showJoinBig(false); setNet('휴대폰 연결됨');
    } else conn.send({ t: 'hello', room, role: 'watch' });
    return;
  }
  if (m.t === 'ping') { conn.send({ t: 'pong', ts: m.ts }); if (m.via && ctrl && conn === ctrl.conn) setNet('휴대폰 연결됨 · ' + m.via + (m.ms != null ? ' · ' + m.ms + 'ms' : '') + (m.drops ? ' · 끊김 ' + m.drops + '번' : '')); return; }
  if (!ctrl || conn !== ctrl.conn) return;   // 조작은 맡은 휴대폰만
  if (m.t === 'ev') onEv(m);
  else if (m.t === 'dm') {
    const v = (a) => (a ? { x: a[0], y: a[1], z: a[2] } : null);
    dispatchEvent(new DeviceMotionEvent('devicemotion', { acceleration: v(m.a), accelerationIncludingGravity: v(m.g), interval: 16 }));
  } else if (m.t === 'do') dispatchEvent(new DeviceOrientationEvent('deviceorientation', { alpha: m.a, beta: m.b, gamma: m.g }));
}
function onClose(conn) {
  conns.delete(conn);
  if (ctrl && conn === ctrl.conn) {
    releaseAll();
    setNet('휴대폰 연결이 끊겼어요', true);
    showJoinBig(true, '휴대폰 연결이 끊겼어요. 같은 휴대폰으로 다시 QR을 찍으면 이어서 해요');
  }
}

showJoinBig(true);
openRoom();
await import('./board-game.js');
window.__tv = { rx, get room() { return room; }, get ctrl() { return ctrl && ctrl.id; } };
