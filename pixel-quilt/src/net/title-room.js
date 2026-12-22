// 타이틀 화면의 방(TV 쪽): 휴대폰이 QR로 들어오면 빈자리 1P~4P를 하나씩 준다. (2026-12-22)
// 휴대폰 → TV: join {id}, ping {ts} / TV → 휴대폰: welcome {slot}, full, pong {ts}
// 같은 휴대폰(id)은 다시 들어와도 원래 자리. 끊긴 자리는 30초 동안 비워 두고 기다린다.
import { peerOptions, randomCode } from './remote-pad.js';
export const titleHostId = (code) => 'catparty-tv2-' + code.toUpperCase();
const HOLD = 30000, SILENT = 5000, SEATS = 'catparty-title-seats', ROOM = 'catparty-title-room';

/** on.room(코드) · on.join(자리) · on.link(자리, 이어짐) · on.leave(자리) */
export function openTitleRoom(on) {
  let code = sessionStorage.getItem(ROOM) || randomCode(), peer = null, tries = 0;
  const seats = [null, null, null, null];   // {id, conn, seen, lost}
  // TV를 새로고침해도 자리가 그대로이게, 방금 있던 휴대폰의 자리를 기억해 둔다
  const old = (() => { try { return JSON.parse(sessionStorage.getItem(SEATS)) || []; } catch { return []; } })();
  const save = () => sessionStorage.setItem(SEATS, JSON.stringify(seats.map((s) => s && s.id)));
  const seatFor = (id) => {
    let i = seats.findIndex((s) => s && s.id === id); if (i >= 0) return i;
    i = old.indexOf(id); if (i >= 0 && !seats[i]) return i;
    i = seats.findIndex((s, k) => !s && !old[k]); return i >= 0 ? i : seats.indexOf(null);
  };
  const unlink = (i) => { const s = seats[i]; if (!s || !s.conn) return; const c = s.conn; s.conn = null; s.lost = Date.now(); try { c.close(); } catch { /* 이미 닫힘 */ } on.link(i, false); };
  setTimeout(() => { old.length = 0; }, HOLD);

  function open() {
    sessionStorage.setItem(ROOM, code);
    const p = peer = new Peer(titleHostId(code), peerOptions());
    p.on('open', () => { tries = 0; on.room(code); });
    p.on('disconnected', () => { if (!p.destroyed) setTimeout(() => { if (!p.destroyed && p.disconnected) p.reconnect(); }, 1000); });
    p.on('error', (e) => {
      if (e.type === 'unavailable-id') { p.destroy(); if (++tries > 4) { code = randomCode(); tries = 0; } setTimeout(open, 1500); }   // 방금 닫은 방이 서버에 잠깐 남음
      else if (p.destroyed) setTimeout(open, 3000);
    });
    p.on('connection', (conn) => {
      let i = -1;
      conn.on('data', (m) => {
        if (!m || typeof m !== 'object') return;
        if (m.t === 'join' && typeof m.id === 'string') {
          i = seatFor(m.id); if (i < 0) { conn.send({ t: 'full' }); return; }
          const s = seats[i], isNew = !s, before = s && s.conn;
          seats[i] = { id: m.id, conn, seen: Date.now(), lost: 0 }; save();
          if (before && before !== conn) try { before.close(); } catch { /* 이미 닫힘 */ }
          conn.send({ t: 'welcome', slot: i });
          if (isNew) on.join(i); else on.link(i, true);
        } else if (m.t === 'ping') { if (seats[i] && seats[i].conn === conn) seats[i].seen = Date.now(); conn.send({ t: 'pong', ts: m.ts }); }
      });
      conn.on('close', () => { if (seats[i] && seats[i].conn === conn) unlink(i); });
    });
  }
  setInterval(() => seats.forEach((s, i) => {
    if (!s) return;
    if (s.conn && Date.now() - s.seen > SILENT) unlink(i);
    else if (!s.conn && Date.now() - s.lost > HOLD) { seats[i] = null; save(); on.leave(i); }
  }), 1000);
  open();
  return { get code() { return code; }, seats };
}
