// 시안 두 장: C(산 전체 지도), A(정면 클로즈업)
const SCENES = (() => {
  const { W, H, PAL, bayer, rng, makeNoise, canvas, sprite, blit } = PIX;
  const CATS = [
    { key: 'cheese', name: '영광', cat: '치즈' },
    { key: 'mack', name: '민지', cat: '고등어' },
    { key: 'berry', name: '도윤', cat: '딸기' },
    { key: 'tux', name: '서연', cat: '턱시도' },
  ];

  // ---------- 스프라이트 ----------
  // 지도용 얼굴 아이콘 (11x10)
  function faceIcon(key) {
    const ramp = PAL[key];
    return sprite(11, 10, (s) => {
      s.tri(1, 1, 1.2, 6, 5, 4, 'b');
      s.tri(10, 1, 9.8, 6, 6, 4, 'b');
      s.ellipse(5.5, 6, 4.6, 3.6, 'b');
      if (key === 'tux') { s.rect(4, 7, 3, 2, 'w'); }
      s.px(3, 5, PAL.eye); s.px(7, 5, PAL.eye);
      if (key === 'tux') { s.px(3, 5, PAL.white); s.px(7, 5, PAL.white); }
      s.px(5, 7, PAL.pink);
    }, ramp);
  }

  // 벽에 매달린 고양이, 정면 (28x34): 두 앞발로 위 발판을 잡고 매달림
  function climber(key, reach = 0) {
    const ramp = PAL[key];
    const tux = key === 'tux';
    return sprite(28, 36, (s) => {
      // 팔과 앞발
      s.rect(4, 3 - reach, 4, 12 + reach, 'b');
      s.rect(20, 3, 4, 12, 'b');
      s.ellipse(6, 3 - reach, 3, 2.6, tux ? 'w' : 'b');
      s.ellipse(22, 3, 3, 2.6, tux ? 'w' : 'b');
      // 귀와 머리
      s.tri(7, 7, 8, 15, 13, 11, 'b');
      s.tri(21, 7, 20, 15, 15, 11, 'b');
      s.ellipse(14, 15.5, 7.6, 6.4, 'b');
      // 몸과 뒷다리
      s.ellipse(14, 25, 6.4, 6.6, 'b');
      s.rect(9, 28, 4, 6, 'b');
      s.rect(15, 28, 4, 6, 'b');
      if (tux) { s.ellipse(14, 25, 3.4, 4.6, 'w'); s.rect(9, 32, 4, 2, 'w'); s.rect(15, 32, 4, 2, 'w'); s.ellipse(14, 18.5, 3.4, 2.2, 'w'); }
      // 꼬리 (오른쪽으로 말려 올라감)
      s.rect(19, 28, 2, 2, 'b'); s.rect(21, 29, 2, 2, 'b'); s.rect(23, 28, 2, 2, 'b'); s.rect(24, 25, 2, 3, 'b'); s.rect(23, 23, 2, 2, 'b');
      // 얼굴
      const eye = tux ? '#FFE27A' : PAL.eye;
      s.rect(10, 14, 2, 3, eye); s.rect(17, 14, 2, 3, eye);
      s.px(10, 14, '#FFFFFF'); s.px(17, 14, '#FFFFFF');
      s.px(14, 17, PAL.pink);
      s.px(13, 18, ramp[0]); s.px(15, 18, ramp[0]);
      // 귀 안쪽
      s.px(9, 10, PAL.pink); s.px(19, 10, PAL.pink);
      // 무늬
      if (key === 'mack' || key === 'cheese') {
        const st = ramp[1];
        s.px(12, 10, st); s.px(14, 9, st); s.px(16, 10, st); s.px(14, 10, st);
        s.px(9, 23, st); s.px(10, 23, st); s.px(18, 23, st); s.px(19, 23, st); s.px(9, 26, st); s.px(19, 26, st);
      }
      if (key === 'berry') { s.ellipse(14, 25.5, 3, 3.6, ramp[3]); }
    }, ramp);
  }

  function cardboard() {
    return sprite(14, 11, (s) => {
      s.rect(1, 3, 12, 7, PAL.box1);
      s.rect(1, 3, 12, 1, PAL.box2);
      s.tri(1, 3, 4, 0, 6, 3, PAL.box2);
      s.tri(13, 3, 10, 0, 8, 3, PAL.box2);
      s.rect(6, 4, 2, 6, PAL.box0);
      s.px(2, 9, PAL.box0); s.px(12, 9, PAL.box0);
    }, [PAL.box0, PAL.box0, PAL.box1, PAL.box2]);
  }

  function crown() {
    return sprite(11, 9, (s) => {
      s.rect(1, 4, 9, 4, PAL.gold1);
      s.tri(1, 5, 1.5, 0.5, 4, 5, PAL.gold1);
      s.tri(3.5, 5, 5.5, 0, 7.5, 5, PAL.gold2);
      s.tri(7, 5, 9.5, 0.5, 10, 5, PAL.gold1);
      s.rect(1, 6, 9, 1, PAL.gold0);
      s.px(5, 5, '#E5779A');
    }, [PAL.gold0, PAL.gold0, PAL.gold1, PAL.gold2]);
  }

  // ---------- 공통 배경 ----------
  function sky(cv, topWarm = 0) {
    const bands = [PAL.sky0, PAL.sky1, PAL.sky2, PAL.sky3, PAL.sky4, PAL.sky5];
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const t = Math.min(0.999, Math.max(0, (y / H) * 1.15 - topWarm));
      const f = t * (bands.length - 1);
      const i = Math.floor(f);
      const c = bayer(x, y) < f - i ? bands[Math.min(i + 1, bands.length - 1)] : bands[i];
      cv.put(x, y, c);
    }
  }

  function sunGlow(cv, sx, sy, r) {
    for (let y = Math.max(0, sy - r * 2); y < Math.min(H, sy + r * 2); y++) for (let x = Math.max(0, sx - r * 2); x < Math.min(W, sx + r * 2); x++) {
      const d = Math.hypot(x - sx, y - sy) / r;
      if (d < 0.32) cv.put(x, y, PAL.sun0);
      else if (d < 0.6) cv.light(x, y, PAL.sun0, 1.4 - (d - 0.32) * 3);
      if (d >= 0.32 && d < 1.2) cv.light(x, y, PAL.sun1, (1.2 - d) * 0.9);
      if (d >= 1.0 && d < 2) cv.light(x, y, PAL.sun2, (2 - d) * 0.25);
    }
  }

  function ridge(cv, noise, baseY, amp, col, freq, seedShift) {
    for (let x = 0; x < W; x++) {
      const top = baseY - noise(x * freq + seedShift, 3.3, 4) * amp;
      for (let y = Math.max(0, Math.floor(top)); y < H; y++) cv.put(x, y, col);
    }
  }

  // 바위 명암 (b: 0~1 밝기) → r1~r6 디더
  const ROCK = ['r1', 'r2', 'r3', 'r4', 'r5', 'r6'];
  function rockCol(x, y, b) {
    const f = Math.max(0, Math.min(0.999, b)) * (ROCK.length - 1);
    const i = Math.floor(f);
    return PAL[ROCK[bayer(x, y) < f - i ? Math.min(i + 1, ROCK.length - 1) : i]];
  }

  // 덩어리 바위 한 점의 색
  function blockRock(f, x, y, light) {
    const c = f(x, y);
    if (c.edge < 0.8) return PAL.r0;
    const dot = c.nx * 0.6 - c.ny * 0.8;
    let b = 0.34 + c.cell.base * 0.16 + dot * 0.42 + light;
    if (c.edge < 2.2 && dot > 0.1) b += 0.22;
    if (c.edge < 2.2 && dot < -0.1) b -= 0.18;
    if (c.cell.moss < 0.2 && c.ny < -0.35 && c.edge < 4.5) return dot > 0 ? PAL.moss2 : PAL.moss1;
    return rockCol(x, y, b);
  }

  // 구름 같은 안개 띠: 위아래 가장자리가 뭉게뭉게, 가장자리만 디더
  function fogBand(cv, noise, y0, y1) {
    for (let x = 0; x < W; x++) {
      const puff = Math.abs(Math.sin(x * 0.075 + noise(x * 0.02, 9, 2) * 4)) * 9;
      const topE = y0 + (noise(x * 0.04, 401, 3) - 0.5) * 18 - puff;
      const botE = y1 + (noise(x * 0.05, 702, 3) - 0.5) * 20 + Math.abs(Math.sin(x * 0.06 + 2)) * 7;
      for (let y = Math.max(0, Math.floor(topE) - 4); y < Math.min(H, botE + 6); y++) {
        let d = 1;
        if (y < topE) d = 1 - (topE - y) / 4;
        else if (y > botE) d = 1 - (y - botE) / 6;
        if (d <= 0 || bayer(x, y) >= d) continue;
        const rel = (y - topE) / Math.max(1, botE - topE);
        const shade = noise(x * 0.05, y * 0.07 + 30, 2) + rel * 0.5;
        let c = PAL.fog0;
        if (rel < 0.08 || (y - topE) < 2) c = PAL.sun0;
        else if (shade > 0.95) c = PAL.fog2;
        else if (shade > 0.72) c = PAL.fog1;
        cv.put(x, y, c);
      }
    }
  }

  // ---------- C: 산 전체 지도 ----------
  function drawMap() {
    const cv = canvas();
    const noise = makeNoise(7);
    const field = PIX.rockField(3, 9);
    sky(cv, 0.05);
    sunGlow(cv, 330, 34, 26);
    ridge(cv, noise, 168, 46, PAL.far0, 0.012, 10);
    ridge(cv, noise, 198, 40, PAL.far1, 0.02, 40);

    const PX = 240, PY = 34;
    const top = (x) => PY + Math.abs(x - PX) * 0.98 + (noise(x * 0.08, 1.7, 3) - 0.5) * 12;
    const inMountain = (x, y) => y >= top(x);

    // 산: 오른쪽 면은 햇빛, 왼쪽 면은 그늘. 금은 듬성듬성
    for (let x = 0; x < W; x++) {
      const t = top(x);
      for (let y = Math.max(0, Math.ceil(t)); y < H; y++) {
        const ridgeX = PX + (y - PY) * 0.1 + (noise(5, y * 0.05, 2) - 0.5) * 12;
        const n = noise(x * 0.06, y * 0.06, 3);
        let b = (x > ridgeX ? 0.62 : 0.34) + (n - 0.5) * 0.3 - (y - PY) / H * 0.14;
        const f = field(x, y);
        if (f.cell.moss > 0.45) {
          const dot = f.nx * 0.6 - f.ny * 0.8;
          if (f.edge < 0.8) b -= 0.32;
          else if (f.edge < 2 && dot > 0.1) b += 0.14;
        }
        let c = rockCol(x, y, b);
        if (y - t < 2 && x > PX - 4) c = PAL.r6;
        if (y > 190 && noise(x * 0.07 + 50, y * 0.07, 3) > 0.64) c = bayer(x, y) < 0.5 ? PAL.moss1 : PAL.moss0;
        cv.put(x, y, c);
      }
    }
    // 산기슭 숲
    for (let x = 0; x < W; x++) {
      const t = 246 + (noise(x * 0.15, 9, 3) - 0.5) * 10;
      for (let y = Math.floor(t); y < H; y++) cv.put(x, y, y - t < 1.5 ? PAL.moss2 : (bayer(x, y) < 0.3 ? PAL.moss1 : PAL.moss0));
    }

    // 길
    const N = 44;
    const route = [];
    for (let i = 0; i <= N; i++) {
      const t = i / N;
      const y = 252 - t * 200;
      const widthAt = (y - PY) * 0.72;
      route.push({ x: PX + Math.sin(t * Math.PI * 7.2) * widthAt * 0.55, y });
    }
    const forks = [[9, 15], [25, 30], [35, 40]];
    const branchAt = (i, side) => {
      for (const [a, b] of forks) if (i > a && i < b) {
        const k = Math.sin(((i - a) / (b - a)) * Math.PI);
        const p = route[i];
        return { x: p.x + side * 15 * k, y: p.y - side * 3 * k };
      }
      return null;
    };
    const fogTop = 78, fogBot = 114;
    const visible = (p) => p.y > fogBot + 4;
    const line = (a, b) => {
      const n = Math.ceil(Math.hypot(b.x - a.x, b.y - a.y));
      for (let k = 0; k <= n; k++) {
        const x = Math.round(a.x + (b.x - a.x) * k / n), y = Math.round(a.y + (b.y - a.y) * k / n);
        cv.put(x, y + 1, PAL.r1);
        cv.put(x, y, (k >> 1) % 2 ? PAL.r6 : PAL.ledge);
      }
    };
    for (let i = 0; i < N; i++) {
      const a = route[i], b = route[i + 1];
      if (!visible(b)) continue;
      line(branchAt(i, -1) || a, branchAt(i + 1, -1) || b);
      if (branchAt(i, 1) || branchAt(i + 1, 1)) line(branchAt(i, 1) || a, branchAt(i + 1, 1) || b);
    }
    const ledge = (p, wide) => {
      const w = wide ? 11 : 5, x = Math.round(p.x - w / 2), y = Math.round(p.y);
      cv.rect(x - 1, y - 1, w + 2, 4, PAL.r0);
      cv.rect(x, y, w, 2, PAL.r4);
      cv.rect(x, y - 1 + 1, w, 1, PAL.r6);
    };
    const safe = [0, 8, 18, 28, 38];
    for (let i = 0; i <= N; i++) {
      const p = route[i];
      if (!visible(p)) continue;
      const l = branchAt(i, -1), r = branchAt(i, 1);
      if (l) { ledge(l); ledge(r); } else ledge(p, safe.includes(i));
    }
    for (const i of safe) {
      const p = route[i]; if (!visible(p)) continue;
      const x = Math.round(p.x) + 4, y = Math.round(p.y);
      cv.rect(x, y - 8, 1, 8, PAL.ink);
      cv.rect(x + 1, y - 8, 4, 3, '#E5779A'); cv.rect(x + 1, y - 8, 4, 1, '#F9BCD0');
    }
    const box = cardboard(), cr = crown();
    for (const [i, side] of [[4, 0], [12, -1], [23, 0]]) {
      const p = side ? branchAt(i, side) : route[i];
      blit(cv, box, Math.round(p.x) - 7, Math.round(p.y) - 11);
    }
    for (const [i, side] of [[13, 1], [19, 0]]) {
      const p = side ? branchAt(i, side) : route[i];
      blit(cv, cr, Math.round(p.x) - 5, Math.round(p.y) - 9);
    }

    // 안개 띠 (산 앞을 가로지른다)
    fogBand(cv, noise, fogTop, fogBot);

    // 꼭대기: 안개 위 햇볕 바위
    cv.rect(231, 33, 19, 2, PAL.r6);
    cv.rect(231, 35, 19, 1, PAL.r3);
    for (let y = 8; y < 40; y++) for (let x = 214; x < 268; x++) {
      const d = Math.hypot(x - 240, (y - 30) * 1.6) / 26;
      if (d < 1) cv.light(x, y, PAL.sun0, (1 - d) * 0.55);
    }

    // 고양이들
    const spots = [{ c: 0, i: 21 }, { c: 1, i: 16 }, { c: 2, i: 11, side: -1 }, { c: 3, i: 8 }];
    for (const sp of spots) {
      const p = sp.side ? branchAt(sp.i, sp.side) : route[sp.i];
      blit(cv, faceIcon(CATS[sp.c].key), Math.round(p.x) - 5, Math.round(p.y) - 11);
    }

    // UI
    panel(cv, 352, 54, 120, 118);
    panel(cv, 8, 8, 96, 22);
    panel(cv, 150, 238, 180, 24);
    const stamina = [10, 8, 7, 6], crowns = [2, 1, 0, 1];
    CATS.forEach((c, i) => {
      const y = 91 + i * 19;
      blit(cv, faceIcon(c.key), 370, y);
      for (let k = 0; k < 10; k++) cv.rect(384 + k * 5, y + 13, 4, 3, k < stamina[i] ? PAL[c.key][2] : '#E8DCC8');
      for (let k = 0; k < crowns[i]; k++) blit(cv, crown(), 446 + k * 12 - (crowns[i] - 1) * 6, y + 1);
    });
    cv.flush();

    const labels = [
      { x: 14, y: 12, cls: 'b', t: '라운드 3 / 10' },
      { x: 360, y: 60, cls: 'b', t: '미니게임 결과' },
      { x: 360, y: 76, cls: 's', t: '털뭉치 하키 · 2대2' },
      ...CATS.map((c, i) => ({ x: 360, y: 92 + i * 19, cls: 'r', t: `${i + 1}` })),
      ...CATS.map((c, i) => ({ x: 384, y: 90 + i * 19, cls: 'r', t: c.name })),
      { x: 240, y: 244, cls: 'b c', t: '1등 영광부터 출발!' },
      { x: 240, y: 14, cls: 's c sun', t: '햇볕 바위' },
    ];
    return { cv, labels };
  }

  function panel(cv, x, y, w, h) {
    cv.rect(x + 1, y + 1, w, h, PAL.r1);
    cv.rect(x, y, w, h, PAL.ink);
    cv.rect(x + 1, y + 1, w - 2, h - 2, PAL.cream);
    cv.rect(x + 1, y + 1, w - 2, 1, '#FFFFFF');
  }

  // ---------- A: 정면 클로즈업 ----------
  function drawClose() {
    const cv = canvas();
    const noise = makeNoise(21);
    const field = PIX.rockField(11, 30);
    sky(cv, 0.2);
    sunGlow(cv, 440, 20, 30);
    // 아래 멀리 구름 바다
    for (let x = 0; x < W; x++) {
      const t = 226 + (noise(x * 0.05, 3, 3) - 0.5) * 16;
      for (let y = Math.floor(t); y < H; y++) cv.put(x, y, y - t < 2 ? PAL.sun0 : (bayer(x, y) < 0.3 ? PAL.fog1 : PAL.fog0));
    }
    ridge(cv, noise, 236, 18, PAL.far1, 0.03, 90);

    const left = (y) => 92 + (noise(3, y * 0.04, 3) - 0.5) * 36;
    const right = (y) => 392 + (noise(9, y * 0.04, 3) - 0.5) * 36;
    for (let y = 0; y < H; y++) {
      const Lx = left(y), Rx = right(y);
      for (let x = Math.floor(Lx); x < Rx; x++) {
        const light = (x - 240) / 480 * 0.36 + (1 - y / H) * 0.06;
        let c = blockRock(field, x, y, light);
        if (x - Lx < 2) c = PAL.r1;
        if (Rx - x < 2) c = PAL.r6;
        cv.put(x, y, c);
      }
    }

    // 햇살 줄기
    for (let y = 0; y < 210; y++) for (let x = 0; x < W; x++) {
      const s = (x * 0.55 + y) / 52;
      const band = s - Math.floor(s);
      if (band < 0.2) cv.light(x, y, PAL.sun1, 0.3 * (1 - y / 210) * (0.4 + x / W));
    }

    // 발판: 앞으로 튀어나온 돌판
    const ledge = (cx, y, w, safe) => {
      const x = Math.round(cx - w / 2);
      cv.rect(x + 2, y + 6, w - 2, 2, PAL.r0);
      cv.rect(x - 1, y - 1, w + 2, 7, PAL.r0);
      cv.rect(x, y, w, 2, PAL.r6);
      cv.rect(x, y + 2, w, 3, PAL.r4);
      cv.rect(x + w - 3, y + 2, 3, 3, PAL.r5);
      if (safe) {
        cv.rect(x + 4, y - 4, w - 8, 4, PAL.ink);
        cv.rect(x + 5, y - 3, w - 10, 3, '#E5779A');
        cv.rect(x + 5, y - 3, w - 10, 1, '#F9BCD0');
      }
    };
    const L = {
      passed: { x: 206, y: 212, w: 30 },
      now: { x: 252, y: 162, w: 30 },
      next: { x: 236, y: 124, w: 28 },
      forkL: { x: 168, y: 100, w: 28 },
      forkR: { x: 318, y: 78, w: 28 },
    };
    const dash = (a, b) => {
      const n = Math.hypot(b.x - a.x, b.y - a.y);
      for (let s = 4; s < n - 4; s += 4) { const x = a.x + (b.x - a.x) * s / n, y = a.y + (b.y - a.y) * s / n; cv.rect(Math.round(x), Math.round(y), 2, 2, PAL.cream); }
    };
    dash(L.now, L.next); dash(L.next, L.forkL); dash(L.next, L.forkR);
    for (const k in L) ledge(L[k].x, L[k].y, L[k].w, L[k].safe);

    blit(cv, cardboard(), L.forkL.x - 7, L.forkL.y - 11);
    blit(cv, crown(), L.forkR.x - 5, L.forkR.y - 9);
    for (const [dx, dy] of [[6, -12], [7, -13], [8, -12], [7, -11], [7, -14], [7, -10], [5, -12], [9, -12]]) cv.put(L.forkR.x + dx, L.forkR.y + dy, PAL.sun0);

    // 위쪽 안개 (반투명이라 뒤에 벽이 어렴풋이 보인다)
    fogBand(cv, noise, -40, 50);

    // 고양이: 위 발판을 잡고 매달림
    const now = climber('cheese', 2), past = climber('mack', 0);
    blit(cv, now, L.now.x - 14, L.now.y + 1);
    blit(cv, past, L.passed.x - 14, L.passed.y + 1);
    for (let y = L.now.y - 10; y < L.now.y + 44; y++) for (let x = L.now.x - 30; x < L.now.x + 30; x++) {
      const d = Math.hypot(x - L.now.x, (y - L.now.y - 16) * 1.1) / 30;
      if (d < 1 && d > 0.55) cv.light(x, y, PAL.sun1, (1 - d) * 0.25);
    }

    // UI 판
    panel(cv, 8, 8, 112, 22);
    blit(cv, faceIcon('cheese'), 14, 14);
    panel(cv, 8, 206, 60, 56);
    const dx = 16, dy = 224;
    cv.rect(dx, dy, 24, 24, PAL.ink); cv.rect(dx + 1, dy + 1, 22, 22, '#FFFFFF'); cv.rect(dx + 1, dy + 20, 22, 3, '#D9D0C3');
    for (const [px, py] of [[5, 5], [15, 5], [5, 14], [15, 14]]) cv.rect(dx + px, dy + py, 4, 4, PAL.ink);
    panel(cv, 76, 236, 124, 26);
    for (let i = 0; i < 10; i++) {
      const x = 122 + i * 7, y = 245;
      cv.rect(x, y, 6, 9, PAL.ink);
      cv.rect(x + 1, y + 1, 4, 7, i < 7 ? PAL.cheese[2] : '#E8DCC8');
      if (i < 7) cv.rect(x + 1, y + 1, 4, 2, PAL.cheese[3]);
    }
    // 미니맵
    panel(cv, 444, 34, 28, 176);
    for (let y = 40; y < 204; y++) {
      const w = Math.max(1, (y - 40) * 0.075);
      for (let x = Math.round(458 - w); x < 458 + w; x++) cv.put(x, y, x >= 458 ? PAL.r4 : PAL.r2);
    }
    for (let y = 56; y < 78; y++) for (let x = 446; x < 470; x++) cv.light(x, y, PAL.fog0, 0.7);
    const mm = [[0, 100], [1, 118], [2, 140], [3, 158]];
    for (const [c, y] of mm) { cv.rect(454, y, 8, 6, PAL.ink); cv.rect(455, y + 1, 6, 4, PAL[CATS[c].key][2]); }
    panel(cv, 330, 236, 112, 26);
    cv.flush();

    const labels = [
      { x: 30, y: 13, cls: 'b', t: '영광의 차례' },
      { x: 14, y: 210, cls: 's', t: '주사위' },
      { x: 48, y: 230, cls: 'big', t: '4' },
      { x: 84, y: 244, cls: 's', t: '체력' },
      { x: 336, y: 243, cls: 's', t: '떨어진다 2 · 버틴다 1' },
      { x: 268, y: 136, cls: 'cost', t: '-2' },
      { x: 186, y: 110, cls: 'cost', t: '-1' },
      { x: 288, y: 98, cls: 'cost', t: '-3' },
      { x: 252, y: 200, cls: 'name c', t: '영광' },
      { x: 174, y: 226, cls: 'name c', t: '민지' },
      { x: 148, y: 74, cls: 'tag c', t: '낮은 길' },
      { x: 360, y: 54, cls: 'tag c', t: '높은 길' },
      { x: 458, y: 22, cls: 's c', t: '지도' },
    ];
    return { cv, labels };
  }
  return { drawMap, drawClose, CATS, climber, faceIcon };
})();
