// 휴대폰 컨트롤러: 조이스틱, 버튼, 동작 센서 값을 TV로 보낸다
(() => {
  const $ = (id) => document.getElementById(id);
  const params = new URLSearchParams(location.search);

  // 새로고침해도 같은 자리로 돌아가기 위한 내 고유 번호
  let clientId = localStorage.getItem('catparty-id');
  if (!clientId) {
    clientId = Math.random().toString(36).slice(2) + Date.now().toString(36);
    localStorage.setItem('catparty-id', clientId);
  }

  $('roomInput').value = (params.get('room') || '').toUpperCase();
  $('nameInput').value = localStorage.getItem('catparty-name') || '';

  let peer = null;
  let conn = null;
  let roomCode = '';
  let myName = '';
  let joined = false;
  let rtt = 0;
  let retryTimer = null;
  let lastErr = '';

  // 입력 상태
  const input = { x: 0, y: 0 };
  const motion = { has: false, shake: 0, tiltX: 0, tiltY: 0, lastJump: 0, jumpPower: 0 };

  // ---------- 참가 ----------
  $('joinBtn').addEventListener('click', async () => {
    roomCode = $('roomInput').value.trim().toUpperCase();
    myName = $('nameInput').value.trim().slice(0, 8);
    if (roomCode.length !== 4) { $('joinMsg').textContent = '방 코드 4글자를 입력해 주세요.'; return; }
    localStorage.setItem('catparty-name', myName);

    // 아이폰은 버튼을 누른 순간에만 센서 허용을 물어볼 수 있다
    await askMotionPermission();
    keepScreenOn();

    $('joinScreen').hidden = true;
    $('padScreen').hidden = false;
    $('myName').textContent = myName || '참가 중';
    connect();
  });

  async function askMotionPermission() {
    try {
      if (typeof DeviceMotionEvent !== 'undefined' && typeof DeviceMotionEvent.requestPermission === 'function') {
        const res = await DeviceMotionEvent.requestPermission();
        if (res !== 'granted') {
          $('sensorMsg').textContent = '동작 센서가 꺼져 있어요. 흔들기와 점프는 안 돼요.';
          return;
        }
      }
    } catch (e) {
      $('sensorMsg').textContent = '동작 센서를 켤 수 없어요: ' + e.message;
      return;
    }
    window.addEventListener('devicemotion', onMotion);
  }

  async function keepScreenOn() {
    try {
      if ('wakeLock' in navigator) {
        await navigator.wakeLock.request('screen');
        document.addEventListener('visibilitychange', () => {
          if (document.visibilityState === 'visible') navigator.wakeLock.request('screen').catch(() => {});
        });
      }
    } catch (e) { /* 지원 안 하면 그냥 넘어감 */ }
  }

  // ---------- 연결 ----------
  function connect() {
    clearTimeout(retryTimer);
    if (!peer || peer.destroyed) {
      setStatus('서버에 연결하는 중…');
      peer = new Peer(undefined, CatNet.peerOptions());
      peer.on('open', openConn);
      peer.on('error', (err) => {
        lastErr = err.type;
        if (err.type === 'peer-unavailable') setStatus('방을 찾을 수 없어요. TV 화면의 방 코드를 확인해 주세요.', 'bad');
        else setStatus('연결 문제: ' + err.type, 'bad');
        scheduleRetry();
      });
      peer.on('disconnected', () => { if (!peer.destroyed) peer.reconnect(); });
    } else if (peer.open) {
      openConn();
    } else if (peer.disconnected) {
      peer.reconnect(); // 다시 열리면 'open'에서 openConn이 불린다
    }
  }

  // ---------- 연결 진단 ----------
  // 어느 단계에서 막히는지 화면 아래에 작게 보여준다
  const diag = { attempt: 0, ice: '-', cand: { host: 0, srflx: 0, relay: 0 }, startedAt: 0 };
  let diagTimer = null;

  function renderDiag() {
    const c = diag.cand;
    const secs = diag.startedAt ? Math.round((performance.now() - diag.startedAt) / 1000) : 0;
    $('netDiag').textContent =
      `시도 ${diag.attempt}회 · ${secs}초 · 연결 단계 ${diag.ice} · 후보 host ${c.host} / srflx ${c.srflx} / relay ${c.relay}`;
  }

  function watchConn(c) {
    diag.ice = 'new';
    diag.cand = { host: 0, srflx: 0, relay: 0 };
    diag.startedAt = performance.now();
    clearInterval(diagTimer);
    diagTimer = setInterval(() => {
      const pc = c.peerConnection;
      if (pc) {
        diag.ice = pc.iceConnectionState;
        // 내 휴대폰이 찾은 연결 경로 종류 세기
        pc.getStats().then((stats) => {
          const cand = { host: 0, srflx: 0, relay: 0 };
          stats.forEach((r) => {
            if (r.type === 'local-candidate' && cand[r.candidateType] !== undefined) cand[r.candidateType]++;
          });
          diag.cand = cand;
        }).catch(() => {});
      }
      renderDiag();
      if (joined) { clearInterval(diagTimer); return; }

      const secs = (performance.now() - diag.startedAt) / 1000;
      if (secs > 12 && !joined && lastErr !== 'peer-unavailable') {
        setStatus('TV와 연결이 안 돼요. 같은 와이파이인지 확인해 주세요.', 'bad');
      }
      if (secs > 25 && !joined) {
        clearInterval(diagTimer);
        scheduleRetry(0);
      }
    }, 500);
  }

  function openConn() {
    if (conn) { try { conn.close(); } catch (e) {} }
    diag.attempt++;
    if (lastErr !== 'peer-unavailable') setStatus('서버 연결됨 · TV에 연결하는 중…');
    const c = peer.connect(CatNet.hostId(roomCode), { serialization: 'json', reliable: true });
    conn = c;
    watchConn(c);
    c.on('open', () => {
      if (conn !== c) return;
      lastErr = '';
      setStatus('TV와 연결됨 · 자리 받는 중…');
      c.send({ t: 'join', id: clientId, name: myName });
    });
    c.on('data', onData);
    c.on('error', (err) => {
      if (conn !== c) return;
      setStatus('TV와 직접 연결 실패: ' + (err.type || err.message), 'bad');
      scheduleRetry();
    });
    c.on('close', () => {
      if (conn !== c || !joined) return;
      joined = false;
      setStatus('연결이 끊겼어요. 다시 연결하는 중…', 'bad');
      scheduleRetry();
    });
  }

  function scheduleRetry(delay = 2500) {
    clearTimeout(retryTimer);
    retryTimer = setTimeout(connect, delay);
  }

  function onData(msg) {
    if (!msg || typeof msg !== 'object') return;
    switch (msg.t) {
      case 'welcome':
        joined = true;
        document.documentElement.style.setProperty('--me', msg.color);
        $('myName').textContent = `${msg.name} (${msg.cat})`;
        setStatus('연결됨', 'ok');
        buzz(60);
        break;
      case 'full':
        setStatus('방이 꽉 찼어요 (최대 4명)', 'bad');
        joined = false;
        break;
      case 'pong':
        rtt = performance.now() - msg.ts;
        if (joined) setStatus(`연결됨 · ${Math.round(rtt)}ms`, 'ok');
        break;
      case 'buzz':
        buzz(msg.ms || 100);
        break;
    }
  }

  function send(msg) {
    if (conn && conn.open && joined) conn.send(msg);
  }

  function setStatus(text, kind) {
    $('status').textContent = text;
    $('status').className = 'status ' + (kind || '');
  }

  function buzz(ms) {
    if (navigator.vibrate) navigator.vibrate(ms);
  }

  // 30번/초 입력 보내기, 2초마다 지연 시간 재기
  setInterval(() => {
    motion.shake *= 0.85; // 흔들기를 멈추면 서서히 줄어든다
    send({ t: 'in', x: round(input.x), y: round(input.y), s: round(motion.shake), tx: round(motion.tiltX), ty: round(motion.tiltY), r: Math.round(rtt), m: motion.has ? 1 : 0 });
    $('shakeBar').style.width = `${Math.round(motion.shake * 100)}%`;
  }, 33);

  setInterval(() => send({ t: 'ping', ts: performance.now() }), 2000);

  // ---------- 동작 센서 ----------
  // 중력 방향을 알아내서, 휴대폰을 "위로" 휘두른 세기만 골라낸다
  let gravity = null;
  let swinging = false;
  let swingPeak = 0;
  const SWING_START = 9;   // 이 이상 위로 가속하면 휘두르기 시작 (m/s²)
  const SWING_END = 3;
  const SWING_MAX = 30;    // 이 정도면 100%

  function onMotion(e) {
    const ag = e.accelerationIncludingGravity;
    if (!ag || ag.x == null) return;
    motion.has = true;

    let lin, g;
    const a = e.acceleration;
    if (a && a.x != null) {
      // 중력 = 전체 가속도 - 순수 가속도
      lin = { x: a.x, y: a.y, z: a.z };
      g = { x: ag.x - a.x, y: ag.y - a.y, z: ag.z - a.z };
    } else {
      // 순수 가속도를 주지 않는 기기는 저역 필터로 중력을 추정
      if (!gravity) gravity = { x: ag.x, y: ag.y, z: ag.z };
      const k = 0.92;
      gravity.x = gravity.x * k + ag.x * (1 - k);
      gravity.y = gravity.y * k + ag.y * (1 - k);
      gravity.z = gravity.z * k + ag.z * (1 - k);
      g = gravity;
      lin = { x: ag.x - g.x, y: ag.y - g.y, z: ag.z - g.z };
    }

    const gm = Math.hypot(g.x, g.y, g.z) || 9.8;

    // 기울기 (-1 ~ 1)
    motion.tiltX = clamp(g.x / gm, -1, 1);
    motion.tiltY = clamp(g.y / gm, -1, 1);

    // 흔들기 세기 (0 ~ 1)
    const mag = Math.hypot(lin.x, lin.y, lin.z);
    motion.shake = Math.max(motion.shake, clamp((mag - 2) / 18, 0, 1));

    // 위로 휘두르기 → 점프
    const up = (lin.x * g.x + lin.y * g.y + lin.z * g.z) / gm;
    if (up > SWING_START) {
      swinging = true;
      swingPeak = Math.max(swingPeak, up);
    } else if (swinging && up < SWING_END) {
      swinging = false;
      const now = performance.now();
      if (now - motion.lastJump > 500) {
        const power = clamp((swingPeak - SWING_START) / (SWING_MAX - SWING_START), 0, 1);
        motion.lastJump = now;
        motion.jumpPower = power;
        send({ t: 'jump', p: round(power) });
        $('jumpBar').style.width = `${Math.round(power * 100)}%`;
        buzz(30 + power * 60);
      }
      swingPeak = 0;
    }
  }

  // ---------- 조이스틱 ----------
  const zone = $('stickZone');
  const base = $('stickBase');
  const knob = $('stickKnob');
  const RADIUS = 60;
  let stickTouch = null;
  let origin = null;

  function stickStart(id, cx, cy) {
    stickTouch = id;
    const r = zone.getBoundingClientRect();
    origin = { x: cx, y: cy };
    base.style.left = `${cx - r.left}px`;
    base.style.top = `${cy - r.top}px`;
    stickMove(cx, cy);
  }

  function stickMove(cx, cy) {
    let dx = cx - origin.x, dy = cy - origin.y;
    const d = Math.hypot(dx, dy);
    if (d > RADIUS) { dx = dx / d * RADIUS; dy = dy / d * RADIUS; }
    knob.style.transform = `translate(${dx}px, ${dy}px)`;
    input.x = dx / RADIUS;
    input.y = dy / RADIUS;
  }

  function stickEnd() {
    stickTouch = null;
    input.x = input.y = 0;
    knob.style.transform = '';
    base.style.left = '50%';
    base.style.top = '50%';
  }

  zone.addEventListener('touchstart', (e) => {
    e.preventDefault();
    if (stickTouch !== null) return;
    const t = e.changedTouches[0];
    stickStart(t.identifier, t.clientX, t.clientY);
  }, { passive: false });

  zone.addEventListener('touchmove', (e) => {
    e.preventDefault();
    for (const t of e.changedTouches) if (t.identifier === stickTouch) stickMove(t.clientX, t.clientY);
  }, { passive: false });

  const endTouch = (e) => {
    for (const t of e.changedTouches) if (t.identifier === stickTouch) stickEnd();
  };
  zone.addEventListener('touchend', endTouch);
  zone.addEventListener('touchcancel', endTouch);

  // 컴퓨터에서 테스트할 때를 위한 마우스 조작
  zone.addEventListener('mousedown', (e) => {
    stickStart('mouse', e.clientX, e.clientY);
    const mm = (ev) => stickMove(ev.clientX, ev.clientY);
    const mu = () => { stickEnd(); window.removeEventListener('mousemove', mm); window.removeEventListener('mouseup', mu); };
    window.addEventListener('mousemove', mm);
    window.addEventListener('mouseup', mu);
  });

  // ---------- 냥! 버튼 ----------
  const act = $('actBtn');
  const press = (e) => {
    e.preventDefault();
    act.classList.add('down');
    send({ t: 'btn' });
    buzz(20);
  };
  const release = () => act.classList.remove('down');
  act.addEventListener('touchstart', press, { passive: false });
  act.addEventListener('touchend', release);
  act.addEventListener('mousedown', press);
  act.addEventListener('mouseup', release);

  // 컴퓨터 키보드: 방향키/WASD 이동, 스페이스 냥펀치, J 점프
  const keys = new Set();
  window.addEventListener('keydown', (e) => {
    if ($('padScreen').hidden) return;
    if (e.code === 'Space' && !e.repeat) { send({ t: 'btn' }); return; }
    if (e.code === 'KeyJ' && !e.repeat) { send({ t: 'jump', p: 0.6 }); return; }
    keys.add(e.code);
    keyInput();
  });
  window.addEventListener('keyup', (e) => { keys.delete(e.code); keyInput(); });
  function keyInput() {
    if (stickTouch !== null) return;
    const x = (keys.has('ArrowRight') || keys.has('KeyD') ? 1 : 0) - (keys.has('ArrowLeft') || keys.has('KeyA') ? 1 : 0);
    const y = (keys.has('ArrowDown') || keys.has('KeyS') ? 1 : 0) - (keys.has('ArrowUp') || keys.has('KeyW') ? 1 : 0);
    const d = Math.hypot(x, y) || 1;
    input.x = x / d;
    input.y = y / d;
  }

  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function round(v) { return Math.round(v * 100) / 100; }

  window.__pad = { input, motion, get joined() { return joined; } };
})();
