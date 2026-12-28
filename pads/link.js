// 패드 연결 시험(2026-12-28). 같은 주소를 연 패드끼리 서로 찾아서 두 가지 길을 저절로 시험한다.
//  바로 가는 길 = WebRTC 직접 연결(중계 서버 없음)
//  돌아가는 길 = 웹소켓으로 인터넷 서버를 거침. 시험에는 가입 없이 쓰는 공개 시험 서버(MQTT)를 빌림
// 보내는 것은 고양이 자리와 연결에 필요한 정보뿐이고, 내용은 잠가서(AES-GCM) 보냄.
// 시험용 주소: ?r=방 이름 · ?b=ws://…(서버 바꾸기) · ?nodirect=1(바로 가는 길 막기)
(function () {
  'use strict';
  const $ = (i) => document.getElementById(i), Q = new URLSearchParams(location.search), now = () => performance.now(), clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const enc = (s) => new TextEncoder().encode(s), dec = (u) => new TextDecoder().decode(u), hex = (u) => Array.from(u, (b) => ('0' + b.toString(16)).slice(-2)).join(''), rid = () => hex(crypto.getRandomValues(new Uint8Array(6)));
  const ME = rid(), T0 = Date.now(), ROOM = (Q.get('r') || 'main').slice(0, 24), start = now();
  let KEY = null, HASH = '', me = { x: .5, y: .62, s: 0 };
  const P = {};      // 다른 패드들: 이름표 → {자리, 길마다 걸린 시간, 직접 연결}
  const BUS = [];    // 돌아가는 길들

  // ── 잠그고 풀기 ──
  const seal = async (o) => { const iv = crypto.getRandomValues(new Uint8Array(12)), c = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, KEY, enc(JSON.stringify(o)))), u = new Uint8Array(12 + c.length); u.set(iv); u.set(c, 12); return u; };
  const unseal = async (u) => JSON.parse(dec(new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: u.slice(0, 12) }, KEY, u.slice(12)))));
  const full = (o) => Object.assign({ i: ME, t: T0 }, o);
  const take = (B, u) => { unseal(u).then((o) => hear(B, o), () => {}); };

  // ── 돌아가는 길: MQTT 3.1.1(웹소켓) ──
  function mqtt(name, url, user) {
    const B = { name, ok: false, err: '', every: 1000 }; let ws = null, buf = new Uint8Array(0), beat = 0;
    const str = (s) => { const b = enc(s); return [b.length >> 8, b.length & 255].concat(Array.from(b)); };
    const pkt = (head, body) => { let n = body.length; const L = []; do { let d = n & 127; n >>= 7; if (n) d |= 128; L.push(d); } while (n); const u = new Uint8Array(1 + L.length + body.length); u[0] = head; u.set(L, 1); u.set(body, 1 + L.length); return u; };
    const topic = () => 'nyangbong/pads/' + HASH;
    B.tell = (o) => { if (B.ok) seal(full(o)).then((u) => { if (!B.ok || ws.readyState !== 1 || ws.bufferedAmount > 60000) return; const t = str(topic()), b = new Uint8Array(t.length + u.length); b.set(t); b.set(u, t.length); ws.send(pkt(0x30, b)); }); };
    const read = () => {
      for (;;) {
        if (buf.length < 2) return; let n = 0, k = 1, f = 0; for (;;) { if (k >= buf.length) return; const d = buf[k++]; n |= (d & 127) << f; f += 7; if (!(d & 128)) break; } if (buf.length < k + n) return;
        const type = buf[0] >> 4, b = buf.slice(k, k + n); buf = buf.slice(k + n);
        if (type === 2) { if (b[1]) { B.err = '거절'; ws.close(); return; } ws.send(pkt(0x82, [0, 1].concat(str(topic()), 0))); }
        else if (type === 9) { B.ok = true; B.err = ''; B.ms = Math.round(now() - B.t0); clearTimeout(B.kill); clearInterval(beat); beat = setInterval(() => { if (ws.readyState === 1) ws.send(new Uint8Array([0xc0, 0])); }, 20000); hello(B); }
        else if (type === 3) take(B, b.slice(2 + ((b[0] << 8) | b[1])));
      }
    };
    B.open = () => {
      B.t0 = now(); try { ws = new WebSocket(url, 'mqtt'); } catch (e) { B.err = '못 엶'; return; } ws.binaryType = 'arraybuffer'; B.kill = setTimeout(() => { B.err = '늦음'; ws.close(); }, 12000);
      ws.onopen = () => ws.send(pkt(0x10, str('MQTT').concat([4, user ? 0xc2 : 2, 0, 40], str('nb' + ME), user ? str(user).concat(str(user)) : [])));
      ws.onmessage = (e) => { const a = new Uint8Array(e.data), m = new Uint8Array(buf.length + a.length); m.set(buf); m.set(a, buf.length); buf = m; read(); };
      ws.onclose = () => { clearTimeout(B.kill); clearInterval(beat); buf = new Uint8Array(0); if (!B.err) B.err = B.ok ? '끊김' : '막힘'; B.ok = false; setTimeout(B.open, 4000); };
    };
    BUS.push(B);
  }
  // ── 주고받기 ──
  const hello = (B) => { B.last = now(); B.tell({ k: 'hi', x: me.x, y: me.y, s: me.s, q: now() }); };
  const all = (o) => { for (const B of BUS) B.tell(o); };
  function hear(B, o) {
    if (!o || !o.i || o.i === ME) return; const t = now(); let p = P[o.i]; if (o.k === 'by') { if (p) drop(p); return; }
    if (!p) { p = P[o.i] = { i: o.i, t: o.t, born: t, x: o.x || .5, y: o.y || .6, X: .5, Y: .6, s: -1, ch: {}, dir: { n: 0, at: 0 } }; }
    p.seen = t; const c = p.ch[B.name] || (p.ch[B.name] = { r: [], at: -1e9 });
    if (o.k === 'hi') { if (o.s >= p.s) { p.s = o.s; p.X = o.x; p.Y = o.y; } if (o.q != null) B.tell({ k: 'po', to: o.i, q: o.q }); }
    else if (o.to !== ME) return;
    else if (o.k === 'po') { if (o.q < p.born) return; c.r.push(t - o.q); if (c.r.length > 9) c.r.shift(); c.at = t; }
    else if (o.k === 'of') offered(p, o).catch(() => {}); else if (o.k === 'an') answered(p, o).catch(() => {});
  }
  const drop = (p) => { if (p.dir.pc) p.dir.pc.close(); if (p.el) p.el.remove(); delete P[p.i]; };

  // ── 바로 가는 길: 이름표가 앞선 쪽이 전화를 겁니다. 바깥 주소를 알려 주는 서버(STUN)만 쓰고, 중계는 안 씀 ──
  const ICE = Q.get('nodirect') ? { iceTransportPolicy: 'relay', iceServers: [] } : { iceServers: [{ urls: 'stun:stun.l.google.com:19302' }, { urls: 'stun:stun.cloudflare.com:3478' }] };
  const gathered = (pc) => new Promise((ok) => { if (pc.iceGatheringState === 'complete') { ok(); return; } pc.addEventListener('icegatheringstatechange', () => { if (pc.iceGatheringState === 'complete') ok(); }); setTimeout(ok, 3000); });
  const fresh = (p) => { if (p.dir.pc) p.dir.pc.close(); p.dir.dc = null; return p.dir.pc = new RTCPeerConnection(ICE); };
  function wire(p, dc) { const d = p.dir, B = { name: 'd', tell: (o) => { if (dc.readyState === 'open' && dc.bufferedAmount < 60000) dc.send(JSON.stringify(full(o))); } }; d.dc = dc; dc.onopen = () => { d.B = B; hello(B); setTimeout(() => kind(p), 600); }; dc.onmessage = (e) => { try { hear(B, JSON.parse(e.data)); } catch (x) { /* 깨진 것 */ } }; dc.onclose = () => { if (d.dc === dc) { d.dc = d.B = null; d.at = now(); } }; }
  async function dial(p) { const d = p.dir, g = ++d.n; d.at = now(); d.offer = null; const pc = fresh(p); wire(p, pc.createDataChannel('g')); await pc.setLocalDescription(await pc.createOffer()); await gathered(pc); if (d.pc !== pc) return; d.offer = { k: 'of', to: p.i, g, sdp: pc.localDescription.sdp }; d.sent = now(); all(d.offer); }
  async function offered(p, o) { const d = p.dir; if (d.g === o.g) { if (d.ans) all(d.ans); return; } d.g = o.g; d.ans = null; const pc = fresh(p); pc.ondatachannel = (e) => wire(p, e.channel); await pc.setRemoteDescription({ type: 'offer', sdp: o.sdp }); await pc.setLocalDescription(await pc.createAnswer()); await gathered(pc); if (d.pc !== pc) return; d.ans = { k: 'an', to: p.i, g: o.g, sdp: pc.localDescription.sdp }; all(d.ans); }
  async function answered(p, o) { const d = p.dir; if (o.g !== d.n || !d.pc || d.pc.signalingState !== 'have-local-offer') return; d.offer = null; await d.pc.setRemoteDescription({ type: 'answer', sdp: o.sdp }); }
  async function kind(p) { try { const s = await p.dir.pc.getStats(); s.forEach((r) => { if (r.type === 'candidate-pair' && r.nominated && r.state === 'succeeded') p.dir.kind = s.get(r.localCandidateId).candidateType + '-' + s.get(r.remoteCandidateId).candidateType; }); } catch (e) { /* 알 수 없음 */ } }

  // ── 구글 서버(나중에 쓸 후보)에 닿는지만 봄 ──
  const google = { s: '..' };
  function reach() { const t = now(); let w; const no = () => { if (google.s === '..') google.s = 'X'; }; try { w = new WebSocket('wss://docs-examples.firebaseio.com/.ws?v=5&ns=docs-examples'); } catch (e) { no(); return; } w.onmessage = () => { if (google.s === '..') google.s = 'O' + Math.round(now() - t); w.close(); }; w.onerror = no; w.onclose = no; setTimeout(() => { no(); try { w.close(); } catch (e) { /* 이미 닫힘 */ } }, 12000); }

  // ── 판정 ──
  const mid = (a) => { const b = a.slice().sort((x, y) => x - y); return b.length ? b[b.length >> 1] : null; };
  function direct(p) { const c = p.ch.d; if (c && now() - c.at < 5000) return { st: 'ok', ms: mid(c.r) / 2 }; return { st: now() - p.born > 26000 ? 'no' : 'wait' }; }
  function around(p) { let best = null; for (const B of BUS) { const c = p.ch[B.name]; if (c && now() - c.at < B.every * 3 + 4000) { const ms = mid(c.r) / 2; if (!best || ms < best.ms) best = { st: 'ok', ms, by: B.name }; } } return best || { st: now() - p.born > 14000 ? 'no' : 'wait' }; }
  const others = () => Object.keys(P).map((k) => P[k]);
  const order = () => others().map((p) => [p.t, p.i, p]).concat([[T0, ME, null]]).sort((a, b) => a[0] - b[0] || (a[1] < b[1] ? -1 : 1));

  // ── 그리기 ──
  const yard = $('yard'), COUNT = ['', '한', '두', '세', '네', '다섯', '여섯'];
  const make = (mine) => { const e = document.createElement('div'); e.className = 'cat' + (mine ? ' me' : ''); e.append(document.createElement('img'), document.createElement('b')); e.firstChild.alt = ''; yard.append(e); return e; };
  const mine = make(true), set = (e, s) => { if (e.textContent !== s) e.textContent = s; }; let placed = 0, held1 = false, done = false;   // placed = 몇 번 자리에 세웠는지, held1 = 손으로 끌었는지
  function dress(el, n, my) { const src = ((n - 1) % 4 + 1) + '.webp'; if (el.dataset.n !== String(n)) { el.dataset.n = n; el.firstChild.src = src; } set(el.lastChild, n + '번' + (my ? ' (나)' : '')); }
  function way(el, L, nums, f, none) {
    const R = L.map((p) => f(p)), ok = R.filter((r) => r.st === 'ok').length, wait = R.filter((r) => r.st === 'wait').length, st = !L.length ? none.st : wait ? (ok ? 'wait' : 'wait') : ok === L.length ? 'ok' : ok ? 'half' : 'no';
    if (el.dataset.st !== st) { el.dataset.st = st; el.classList.remove('ok', 'no', 'half'); if (st !== 'wait') el.classList.add(st); }
    const ul = el.querySelector('ul'), T = L.length ? L.map((p, k) => { const r = R[k]; return [r.st === 'ok' ? 'y' : r.st === 'no' ? 'n' : '', nums[k] + '번 패드: ' + (r.st === 'ok' ? '이어짐, ' + sec(r.ms) : r.st === 'no' ? '안 이어짐' : '시험하는 중')]; }) : [['', none.t]];
    while (ul.children.length > T.length) ul.lastChild.remove(); while (ul.children.length < T.length) ul.append(document.createElement('li')); T.forEach((t, k) => { const li = ul.children[k]; li.className = t[0]; set(li, t[1]); }); return st;
  }
  const sec = (ms) => (ms < 10 ? '0.01초' : (ms / 1000).toFixed(2) + '초');
  function draw() {
    const O = order(), n = O.length, my = O.findIndex((a) => !a[2]) + 1, L = O.filter((a) => a[2]).map((a) => a[2]), nums = O.map((a, k) => [a, k + 1]).filter((a) => a[0][2]).map((a) => a[1]), up = BUS.some((B) => B.ok), late = now() - start;
    set($('no'), '이 패드는 ' + my + '번'); dress(mine, my, true); L.forEach((p, k) => { if (!p.el) p.el = make(false); dress(p.el, nums[k], false); }); if (!held1 && placed !== my && late > 1200) { placed = my; me.x = [.22, .5, .78, .36][(my - 1) % 4]; me.s++; move(true); }   // 손대기 전에는 번호가 바뀌면 자리도 옮김(서로 겹치지 않게)
    const G = google.s[0], cut = !up && late > 14000, none = !cut ? { st: 'wait', t: '다른 패드를 기다리는 중' } : G === 'O' ? { st: 'half', t: '시험 서버에는 닿지 못함' } : { st: 'no', t: '서버에 닿지 못함' }, a = way($('w1'), L, nums, direct, cut ? { st: 'wait', t: '시험하지 못함' } : none), b = way($('w2'), L, nums, around, none); set($('goo'), G === 'O' ? '구글 서버에 닿음' : G === 'X' ? '구글 서버에 닿지 못함' : '인터넷 서버를 거쳐서');
    const sum = $('sum'); let s, cls = ''; done = L.length > 0 && a !== 'wait' && b !== 'wait';
    if (!L.length) { if (late < 7000) s = '다른 패드를 찾고 있어요'; else if (up || late < 14000) s = '지금은 이 패드만 보여요. 다른 패드에서도 같은 주소를 열어 주세요'; else { s = (G === 'O' ? '시험 서버는 막혔지만 구글 서버에는 닿아요.' : '이 패드가 인터넷 서버에 닿지 못했어요.') + ' 이 화면을 사진으로 찍어 주세요'; cls = G === 'O' ? '' : 'bad'; } }
    else if (!done) s = `패드 ${COUNT[n] || n} 대가 보여요. 30초쯤 기다려 주세요`;
    else { const g = a === 'ok' && b === 'ok' ? '두 길 모두 돼요!' : a === 'ok' ? '바로 가는 길이 돼요!' : b === 'ok' ? '돌아가는 길이 돼요!' : a === 'half' || b === 'half' ? '일부 패드만 이어졌어요.' : '이어지지 않았어요.'; cls = a === 'ok' || b === 'ok' ? 'good' : 'bad'; s = g + (n < 3 ? ' 패드를 한 대 더 열어 주세요' : ' 이 화면을 사진으로 찍어 주세요'); }
    set(sum, s); if (sum.className !== cls) sum.className = cls;
  }
  function fine() { const D = others().map((p) => (p.dir.kind || (p.dir.pc ? p.dir.pc.iceConnectionState : '-')) + (p.ch.d ? ' ' + Math.round(mid(p.ch.d.r) || 0) : '')), S = BUS.map((B) => B.name + (B.ok ? ' O' + B.ms : ' X' + B.err) + others().map((p) => (p.ch[B.name] && p.ch[B.name].r.length ? '/' + Math.round(mid(p.ch[B.name].r)) : '/-')).join('')); set($('fine'), '기록 v3 · 서버 ' + S.join(', ') + ' · 구글 ' + google.s + ' · 바로 ' + (D.join(', ') || '-') + ' · ' + SPEC.join(' · ')); }
  const SPEC = [];
  (async () => {
    const u = navigator.userAgent, m = /SamsungBrowser\/([\d.]+)/.exec(u) || /Whale\/([\d.]+)/.exec(u) || /Edg\/(\d+)/.exec(u) || /Chrome\/(\d+)/.exec(u) || /Version\/([\d.]+)/.exec(u); let os = (/Android [\d.]+|CPU (?:iPhone )?OS [\d_]+|Windows NT [\d.]+|CrOS|Mac OS X [\d_]+/.exec(u) || ['?'])[0], model = '';
    try { const h = await navigator.userAgentData.getHighEntropyValues(['model', 'platform', 'platformVersion']); model = h.model || ''; os = h.platform + ' ' + h.platformVersion; } catch (e) { /* 모름 */ }
    let gpu = '3D 안 됨'; try { const c = document.createElement('canvas'), g = c.getContext('webgl2'), x = g.getExtension('WEBGL_debug_renderer_info'); gpu = '3D O ' + g.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : g.RENDERER); } catch (e) { /* 안 됨 */ }
    SPEC.push((m ? m[0] : '?') + ' ' + os + (model ? ' ' + model : ''), innerWidth + 'x' + innerHeight + '@' + (devicePixelRatio || 1).toFixed(2), gpu.slice(0, 70), '지도 ' + (HTMLScriptElement.supports && HTMLScriptElement.supports('importmap') ? 'O' : 'X'), (navigator.hardwareConcurrency || '?') + '코어 ' + (navigator.deviceMemory || '?') + 'GB');
  })();

  // ── 고양이 끌기 ──
  let sentB = 0, sentD = 0; function move(force) { const t = now(), o = { k: 'hi', x: +me.x.toFixed(3), y: +me.y.toFixed(3), s: me.s }; if (force || t - sentB > 110) { sentB = t; for (const B of BUS) if (B.every <= 1000) B.tell(o); } if (force || t - sentD > 45) { sentD = t; for (const p of others()) if (p.dir.B) p.dir.B.tell(o); } }
  const pull = (e) => { const r = yard.getBoundingClientRect(); me.x = clamp((e.clientX - r.left) / r.width, .07, .93); me.y = clamp((e.clientY - r.top) / r.height, .3, .9); me.s++; move(); }; let held = null;
  yard.addEventListener('pointerdown', (e) => { held = e.pointerId; try { yard.setPointerCapture(held); } catch (x) { /* 괜찮음 */ } held1 = true; pull(e); }); yard.addEventListener('pointermove', (e) => { if (e.pointerId === held) pull(e); }); const up = (e) => { if (e.pointerId === held) { held = null; move(true); } }; yard.addEventListener('pointerup', up); yard.addEventListener('pointercancel', up);
  let mx = .5, my = .62; const put = (el, x, y) => { el.style.transform = `translate(${x * yard.clientWidth}px,${y * yard.clientHeight}px)`; el.style.zIndex = Math.round(y * 100); };
  const loop = () => { requestAnimationFrame(loop); mx += (me.x - mx) * .35; my += (me.y - my) * .35; put(mine, mx, my); for (const p of others()) if (p.el) { p.x += (p.X - p.x) * .3; p.y += (p.Y - p.y) * .3; put(p.el, p.x, p.y); } };

  // ── 되풀이 ──
  function tick() {
    const t = now(); for (const B of BUS) if (B.ok && t - B.last >= B.every) hello(B);
    for (const p of others()) { if (t - p.seen > 10000) { drop(p); continue; } const d = p.dir; if (d.B && t - (d.last || 0) > 500) { d.last = t; d.B.tell({ k: 'hi', x: me.x, y: me.y, s: me.s, q: t }); }
      if (ME < p.i && !d.B && window.RTCPeerConnection) { if (!d.n || (t - d.at > 11000 && d.n < 6)) dial(p).catch(() => {}); else if (d.offer && t - d.sent > 2200) { d.sent = t; all(d.offer); } } }
    draw();
  }
  addEventListener('pagehide', () => { for (const p of others()) if (p.dir.B) p.dir.B.tell({ k: 'by' }); all({ k: 'by' }); });
  (async () => {
    const h = new Uint8Array(await crypto.subtle.digest('SHA-256', enc('nyangbong pads ' + ROOM))); HASH = hex(h.slice(0, 8)); KEY = await crypto.subtle.importKey('raw', h, 'AES-GCM', false, ['encrypt', 'decrypt']);
    // s 만 443번 문(웹사이트와 같은 문)을 씀. 나머지는 막힌 곳이 많아 견주려고 둠
    const own = Q.get('b'); if (own) own.split(',').forEach((u, k) => mqtt('b' + (k + 1), u)); else { mqtt('s443', 'wss://public.cloud.shiftr.io/', 'public'); mqtt('q8084', 'wss://broker.emqx.io:8084/mqtt'); mqtt('h8884', 'wss://broker.hivemq.com:8884/mqtt'); mqtt('m8081', 'wss://test.mosquitto.org:8081/mqtt'); }
    for (const B of BUS) B.open(); reach(); loop(); draw(); setInterval(tick, 250); setInterval(fine, 1000); fine();
  })().catch((e) => { $('sum').textContent = '이 브라우저에서는 시험할 수 없어요. 크롬으로 열어 주세요'; $('sum').className = 'bad'; $('fine').textContent = String(e) + ' ' + navigator.userAgent; });
  window.__pads = { P, BUS, me, direct, around, order, get done() { return done; } };
})();
