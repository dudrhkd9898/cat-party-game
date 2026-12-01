// TV 화면: 방을 만들고 휴대폰 컨트롤러의 입력을 받아 고양이를 움직인다
(() => {
  const MAX_PLAYERS = 4;
  const CATS = CatNet.CATS;

  const canvas = document.getElementById('arena');
  const ctx = canvas.getContext('2d');
  const slotsEl = document.getElementById('slots');
  const netEl = document.getElementById('netStatus');

  const players = new Array(MAX_PLAYERS).fill(null);
  let peer = null;
  let roomCode = '';
  let W = 0, H = 0, DPR = 1;

  // ---------- 방 만들기 ----------
  function openRoom() {
    roomCode = CatNet.randomCode();
    peer = new Peer(CatNet.hostId(roomCode), CatNet.peerOptions());

    peer.on('open', () => {
      setNet('준비 완료! 참가를 기다리는 중', 'ok');
      showJoinInfo();
    });

    peer.on('connection', (conn) => {
      trackIncoming(conn);
      conn.on('data', (msg) => onMessage(conn, msg));
      conn.on('close', () => onClose(conn));
      conn.on('error', () => onClose(conn));
    });

    peer.on('disconnected', () => {
      setNet('서버 연결이 끊겨서 다시 연결하는 중…', 'bad');
      setTimeout(() => { if (peer && !peer.destroyed) peer.reconnect(); }, 1500);
    });

    peer.on('error', (err) => {
      if (err.type === 'unavailable-id') {
        peer.destroy();
        openRoom(); // 같은 코드가 이미 쓰이는 중이면 새 코드로
        return;
      }
      setNet('연결 문제: ' + err.type, 'bad');
    });
  }

  function showJoinInfo() {
    const base = location.href.replace(/[^/]*(\?.*)?$/, '');
    const url = `${base}play.html?room=${roomCode}${CatNet.passthroughQuery()}`;
    document.getElementById('roomCode').textContent = roomCode;
    document.getElementById('joinUrl').textContent = url;
    const qr = qrcode(0, 'M');
    qr.addData(url);
    qr.make();
    document.getElementById('qr').innerHTML = qr.createSvgTag({ cellSize: 4, margin: 2, scalable: true });
  }

  // 휴대폰이 접속을 시도하면 진행 상황을 TV에도 보여준다 (연결 문제 진단용)
  let incoming = 0;
  function trackIncoming(conn) {
    incoming++;
    const n = incoming;
    const started = performance.now();
    const timer = setInterval(() => {
      const pc = conn.peerConnection;
      const state = pc ? pc.iceConnectionState : 'new';
      const secs = Math.round((performance.now() - started) / 1000);
      if (conn.open || state === 'closed' || secs > 40) {
        clearInterval(timer);
        if (!conn.open) setNet(`휴대폰 연결 실패 (${state}). 같은 와이파이인지 확인해 주세요.`, 'bad');
        else setNet('준비 완료! 참가를 기다리는 중', 'ok');
        return;
      }
      setNet(`휴대폰 #${n} 연결 중… ${state} · ${secs}초`);
    }, 500);
  }

  function setNet(text, kind) {
    netEl.textContent = text;
    netEl.className = 'net ' + (kind || '');
  }

  // ---------- 메시지 처리 ----------
  function send(p, msg) {
    if (p && p.conn && p.conn.open) p.conn.send(msg);
  }

  function onMessage(conn, msg) {
    if (!msg || typeof msg !== 'object') return;
    if (msg.t === 'join') return onJoin(conn, msg);

    const p = players.find((pl) => pl && pl.conn === conn);
    if (!p) return;
    p.lastSeen = performance.now();

    switch (msg.t) {
      case 'in':
        p.jx = clamp(+msg.x || 0, -1, 1);
        p.jy = clamp(+msg.y || 0, -1, 1);
        p.shake = clamp(+msg.s || 0, 0, 1);
        p.tiltX = clamp(+msg.tx || 0, -1, 1);
        p.tiltY = clamp(+msg.ty || 0, -1, 1);
        p.rtt = +msg.r || p.rtt;
        p.sensor = !!msg.m;
        break;
      case 'btn':
        punch(p);
        break;
      case 'jump':
        jump(p, clamp(+msg.p || 0, 0, 1));
        break;
      case 'ping':
        send(p, { t: 'pong', ts: msg.ts });
        break;
    }
  }

  function onJoin(conn, msg) {
    const clientId = String(msg.id || '');
    const name = String(msg.name || '').slice(0, 8);

    // 새로고침 등으로 다시 들어온 사람은 원래 자리로
    let slot = players.findIndex((pl) => pl && pl.clientId === clientId);
    if (slot === -1) slot = players.findIndex((pl) => pl === null);
    if (slot === -1) {
      conn.send({ t: 'full' });
      setTimeout(() => conn.close(), 300);
      return;
    }

    const old = players[slot];
    if (old && old.conn !== conn) { try { old.conn.close(); } catch (e) {} }

    const cat = CATS[slot];
    const spawn = spawnPoint(slot);
    players[slot] = Object.assign(old || {
      x: spawn.x, y: spawn.y, vx: 0, vy: 0, z: 0, vz: 0,
      jx: 0, jy: 0, shake: 0, tiltX: 0, tiltY: 0, rtt: 0,
      punchT: 0, hitT: 0, jumpPower: 0, facing: 1,
    }, {
      slot, clientId, conn, connected: true,
      name: name || cat.name, lastSeen: performance.now(),
    });

    conn.send({ t: 'welcome', slot, cat: cat.name, color: cat.color, name: players[slot].name });
    renderSlots();
  }

  function onClose(conn) {
    const p = players.find((pl) => pl && pl.conn === conn);
    if (!p) return;
    p.connected = false;
    p.jx = p.jy = p.shake = 0;
    renderSlots();
    // 30초 안에 돌아오면 자리 유지
    setTimeout(() => {
      if (players[p.slot] === p && !p.connected) {
        players[p.slot] = null;
        renderSlots();
      }
    }, 30000);
  }

  // ---------- 행동 ----------
  function punch(p) {
    p.punchT = 0.25;
    for (const o of players) {
      if (!o || o === p) continue;
      const dx = o.x - p.x, dy = o.y - p.y;
      const d = Math.hypot(dx, dy);
      if (d < 95 && o.z < 30) {
        const ux = d > 1 ? dx / d : p.facing, uy = d > 1 ? dy / d : 0;
        o.vx += ux * 800;
        o.vy += uy * 800;
        o.hitT = 0.35;
        send(o, { t: 'buzz', ms: 120 });
      }
    }
  }

  function jump(p, power) {
    if (p.z > 2) return;
    p.vz = 420 + 900 * power;
    p.jumpPower = power;
    p.jumpLabelT = 1.6;
  }

  // ---------- 화면 크기 ----------
  function resize() {
    DPR = window.devicePixelRatio || 1;
    const r = canvas.getBoundingClientRect();
    W = r.width; H = r.height;
    canvas.width = Math.round(W * DPR);
    canvas.height = Math.round(H * DPR);
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  }

  function spawnPoint(slot) {
    const xs = [0.2, 0.4, 0.6, 0.8];
    return { x: (W || 800) * xs[slot], y: (H || 500) * 0.55 };
  }

  // ---------- 게임 루프 ----------
  const R = 34; // 고양이 반지름
  let last = performance.now();

  function update(dt) {
    for (const p of players) {
      if (!p) continue;
      const speed = 330;
      // 조이스틱 방향으로 가속, 마찰로 감속
      p.vx += (p.jx * speed - p.vx) * Math.min(1, dt * 10);
      p.vy += (p.jy * speed - p.vy) * Math.min(1, dt * 10);
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (Math.abs(p.jx) > 0.1) p.facing = Math.sign(p.jx);

      // 점프
      p.vz -= 2600 * dt;
      p.z = Math.max(0, p.z + p.vz * dt);
      if (p.z === 0 && p.vz < 0) p.vz = 0;

      p.punchT = Math.max(0, p.punchT - dt);
      p.hitT = Math.max(0, p.hitT - dt);
      if (p.jumpLabelT) p.jumpLabelT = Math.max(0, p.jumpLabelT - dt);

      p.x = clamp(p.x, R + 6, W - R - 6);
      p.y = clamp(p.y, R + 40, H - R - 10);
    }

    // 고양이끼리 겹치지 않게 밀어내기
    for (let i = 0; i < MAX_PLAYERS; i++) {
      for (let j = i + 1; j < MAX_PLAYERS; j++) {
        const a = players[i], b = players[j];
        if (!a || !b || Math.abs(a.z - b.z) > 40) continue;
        const dx = b.x - a.x, dy = b.y - a.y;
        const d = Math.hypot(dx, dy);
        if (d > 0 && d < R * 2) {
          const push = (R * 2 - d) / 2;
          a.x -= (dx / d) * push; a.y -= (dy / d) * push;
          b.x += (dx / d) * push; b.y += (dy / d) * push;
        }
      }
    }
  }

  function draw(t) {
    ctx.clearRect(0, 0, W, H);
    drawBackdrop();

    const order = players.filter(Boolean).sort((a, b) => a.y - b.y);
    for (const p of order) drawCat(p, t);

    if (!players.some(Boolean)) {
      ctx.fillStyle = '#8A7766';
      ctx.font = '30px Jua, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('아직 아무도 없어요. QR을 찍어 들어오세요!', W / 2, H / 2);
    }
  }

  function drawBackdrop() {
    // 멀리 보이는 냥봉산
    ctx.save();
    ctx.fillStyle = '#F3E6CF';
    ctx.beginPath();
    ctx.moveTo(0, H * 0.42);
    ctx.lineTo(W * 0.18, H * 0.2);
    ctx.lineTo(W * 0.32, H * 0.34);
    ctx.lineTo(W * 0.52, H * 0.06);
    ctx.lineTo(W * 0.7, H * 0.3);
    ctx.lineTo(W * 0.85, H * 0.18);
    ctx.lineTo(W, H * 0.36);
    ctx.lineTo(W, H * 0.42);
    ctx.closePath();
    ctx.fill();
    // 꼭대기 햇볕
    ctx.fillStyle = 'rgba(255, 200, 80, 0.35)';
    ctx.beginPath();
    ctx.arc(W * 0.52, H * 0.06, 40, 0, Math.PI * 2);
    ctx.fill();
    // 바닥 줄
    ctx.strokeStyle = '#EADBC4';
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 10]);
    ctx.beginPath();
    ctx.moveTo(20, H * 0.42 + 8);
    ctx.lineTo(W - 20, H * 0.42 + 8);
    ctx.stroke();
    ctx.restore();
  }

  function drawCat(p, t) {
    const cat = CATS[p.slot];
    const shakeWobble = p.shake > 0.05 ? Math.sin(t / 25) * p.shake * 6 : 0;
    const x = p.x + shakeWobble;
    const y = p.y - p.z;

    ctx.save();

    // 그림자
    const shadowScale = 1 - Math.min(p.z / 500, 0.6);
    ctx.fillStyle = 'rgba(58, 46, 37, 0.15)';
    ctx.beginPath();
    ctx.ellipse(p.x, p.y + R * 0.9, R * shadowScale, R * 0.3 * shadowScale, 0, 0, Math.PI * 2);
    ctx.fill();

    if (!p.connected) ctx.globalAlpha = 0.35;

    // 흔들기 오라
    if (p.shake > 0.05) {
      ctx.strokeStyle = cat.color;
      ctx.globalAlpha *= 0.25 + p.shake * 0.5;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(x, y, R + 10 + p.shake * 18, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = p.connected ? 1 : 0.35;
    }

    // 몸(머리)
    const bodyColor = p.hitT > 0 && Math.floor(t / 60) % 2 ? '#FFFFFF' : cat.color;
    ctx.fillStyle = bodyColor;
    ctx.strokeStyle = cat.dark;
    ctx.lineWidth = 3;

    // 귀
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(x + s * R * 0.85, y - R * 0.35);
      ctx.lineTo(x + s * R * 0.7, y - R * 1.25);
      ctx.lineTo(x + s * R * 0.15, y - R * 0.8);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.ellipse(x, y, R, R * 0.9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // 턱시도는 하얀 입가
    if (p.slot === 3) {
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.ellipse(x, y + R * 0.35, R * 0.45, R * 0.35, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // 눈 (기울기 방향을 바라봄)
    const lookX = p.tiltX * 4 + p.facing * 2;
    const lookY = -p.tiltY * 3;
    ctx.fillStyle = p.slot === 3 ? '#FFFFFF' : '#2B211A';
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.ellipse(x + s * R * 0.38 + lookX, y - R * 0.1 + lookY, 4.5, 6.5, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    // 코
    ctx.fillStyle = '#E88A9A';
    ctx.beginPath();
    ctx.moveTo(x - 4, y + R * 0.18);
    ctx.lineTo(x + 4, y + R * 0.18);
    ctx.lineTo(x, y + R * 0.3);
    ctx.closePath();
    ctx.fill();

    // 냥펀치
    if (p.punchT > 0) {
      const k = 1 - p.punchT / 0.25;
      ctx.strokeStyle = cat.dark;
      ctx.lineWidth = 5;
      ctx.lineCap = 'round';
      ctx.globalAlpha = 1 - k;
      ctx.beginPath();
      ctx.arc(x, y, R + 20 + k * 40, -0.9, 0.9);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(x, y, R + 20 + k * 40, Math.PI - 0.9, Math.PI + 0.9);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }

    // 이름표
    ctx.fillStyle = '#3A2E25';
    ctx.font = '22px Jua, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(p.name, x, y - R * 1.45);

    // 점프 세기 표시
    if (p.jumpLabelT > 0) {
      ctx.globalAlpha = Math.min(1, p.jumpLabelT);
      ctx.fillStyle = cat.dark;
      ctx.font = '20px Jua, sans-serif';
      ctx.fillText(`점프 ${Math.round(p.jumpPower * 100)}%`, x, y - R * 2.1);
      ctx.globalAlpha = 1;
    }

    ctx.restore();
  }

  // ---------- 오른쪽 참가자 목록 ----------
  function renderSlots() {
    slotsEl.innerHTML = '';
    for (let i = 0; i < MAX_PLAYERS; i++) {
      const p = players[i];
      const cat = CATS[i];
      const li = document.createElement('li');
      li.className = 'slot' + (p ? (p.connected ? '' : ' away') : ' empty');
      li.innerHTML = `
        <span class="dot" style="background:${cat.color}"></span>
        <span class="slot-name"></span>
        <span class="slot-ping" data-ping="${i}"></span>
        <span class="meter"><i data-meter="${i}" style="background:${cat.color}"></i></span>`;
      li.querySelector('.slot-name').textContent = p ? p.name : `${cat.name} 자리 비어 있음`;
      slotsEl.appendChild(li);
    }
    updateSlotStats();
  }

  function updateSlotStats() {
    for (let i = 0; i < MAX_PLAYERS; i++) {
      const p = players[i];
      const ping = slotsEl.querySelector(`[data-ping="${i}"]`);
      const meter = slotsEl.querySelector(`[data-meter="${i}"]`);
      if (!ping || !meter) continue;
      if (!p) { ping.textContent = ''; meter.style.width = '0%'; continue; }
      if (!p.connected) {
        ping.textContent = '재접속 대기';
        ping.className = 'slot-ping bad';
      } else if (p.rtt) {
        const ms = Math.round(p.rtt);
        ping.textContent = `${ms}ms${p.sensor ? '' : ' · 센서 없음'}`;
        ping.className = 'slot-ping ' + (ms < 80 ? 'ok' : ms < 150 ? 'mid' : 'bad');
      } else {
        ping.textContent = '연결됨';
        ping.className = 'slot-ping ok';
      }
      meter.style.width = `${Math.round(p.shake * 100)}%`;
    }
  }

  function loop(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    update(dt);
    draw(now);
    requestAnimationFrame(loop);
  }

  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

  window.addEventListener('resize', resize);
  resize();
  renderSlots();
  setInterval(updateSlotStats, 100);
  openRoom();
  requestAnimationFrame(loop);

  // 테스트용으로 상태를 볼 수 있게
  window.__tv = { players, get roomCode() { return roomCode; } };
})();
