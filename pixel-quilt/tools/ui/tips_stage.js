// 설명 영상 한 편씩의 대본(tips.py 가 title.html?mock=1 위에서 돌림): 첫 줄 = 준비, return 한 함수 = 찍는 동안. 말판 장면(X)의 진짜 움직임을 그대로 부르고, 휴대폰은 진짜 조작 화면을 구석에 작게 띄움
(async () => {
  const B = __board, X = B.X, tv = document.getElementById('tv'), $ = (id) => document.getElementById(id), [{ createPadScreen }, { icon }, { mix }, { spin }, { CATS }, { shot, GAMES, FORM }, { ITEMS }] = await Promise.all(['pad-screen', 'mini-icons', 'pad-view', 'hp-bar', 'title-cats', 'board-mini', 'game/island-rules'].map((f) => import(`/src/${f}.js`)));
  const V = (x, y, z) => X.C[0].pos.clone().set(x, y, z), at = (id, y = 0) => X.stand(id).add(V(0, y, 0)), mark = (...L) => X.showMarks(L.map(([id, text]) => ({ id, text, on: true }))), wait = (s) => X.wait(s), fr = (pts, min = 4.4, pad = 1.15) => X.frame(pts, { min, pad, cut: true });
  const css = document.createElement('style'); css.textContent = `#bcards, #bmap, #bround, #bsay, #bstep, #bdie, #pads, #gear, #bpins { display: none !important; } .bmark i { width: 6cqw !important; height: 6cqw !important; font-size: 3.6cqw !important; } #bitem { zoom: 1.35; } #bitem.shot { zoom: 1.15; } #bduel { top: 5cqh !important; bottom: auto !important; }
    .ph { position: absolute; right: 14px; bottom: 14px; width: 844px; height: 390px; transform-origin: 100% 100%; scale: .44; z-index: 30; border: 20px solid #2b2145; border-radius: 64px; overflow: hidden; box-shadow: 0 0 0 6px #fff, 0 20px 40px #0005; background: #2b2145; } .ph .lands { position: absolute; border-radius: 44px; } .ph.big { scale: .56; } .ph.l { right: auto; left: 14px; transform-origin: 0 100%; }
    .tap { position: absolute; width: 90px; height: 90px; margin: -45px; border-radius: 50%; background: #fff9; border: 8px solid #fff; box-shadow: 0 0 0 5px #2b214566; z-index: 99; pointer-events: none; }`; document.head.append(css); X.center(); X.showMarks([]); $('bitem').classList.remove('on');
  const C = X.C.map((c, i) => ({ slot: i, name: CATS[i][1], color: CATS[i][2] }));
  /** 휴대폰 하나. swing(초) = 흔드는 동안 on(몇 번째) 을 1초에 5번 */
  function phone(cls = '', i = 0, hear = () => {}) {
    const e = document.createElement('div'); e.className = `ph ${cls}`; tv.append(e); const s = createPadScreen(e, hear); let base = 0;
    return { e, s, show: (v) => s.show({ id: ++base, ...C[i], stam: 6, crowns: '0/3', ...v }), off: () => X.run(0.25, (u) => { e.style.translate = `0 ${u * u * 420}px`; }),
      async tap(sel) { const b = e.querySelector(sel), r = b.getBoundingClientRect(), q = e.getBoundingClientRect(), k = q.width / 884, d = document.createElement('div'); d.className = 'tap'; d.style.left = `${(r.left + r.width / 2 - q.left) / k - 20}px`; d.style.top = `${(r.top + r.height * 0.6 - q.top) / k - 20}px`; e.append(d); await X.run(0.45, (u) => { d.style.scale = 1.5 - 0.5 * Math.min(1, u * 1.6); d.style.opacity = Math.min(1, u * 3); }); b.click(); await X.run(0.25, (u) => { d.style.scale = 1 + u * 0.6; d.style.opacity = 1 - u; }); d.remove(); },
      swing: (sec, on, k = 9) => { let n = 0; return X.run(sec, (u, t) => { e.style.rotate = `${k * Math.sin(t * 15) * Math.min(1, (1 - u) * 5)}deg`; if (t * 5 > n) { n++; on?.(n); } }); } };
  }
  const card = (name, desc = '', pic = '', { mid = false, img = '' } = {}) => { const e = $('bitem'); e.classList.toggle('on', name != null); if (name == null) return; e.classList.toggle('mid', mid); e.classList.toggle('shot', !!img); e.innerHTML = `${img ? `<img alt="" src="${img}">` : icon(pic)}<b>${mix(name)}</b><span>${mix(desc)}</span>`; };
  const press = (p) => { const b = p.e.querySelector('.thing'); b.setPointerCapture = () => {}; b.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerId: 1 })); b.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, pointerId: 1 })); };
  const S = {
  async dice() { /* 영상 */
    X.place(0, 0); const ids = [27, 28, 29], way = (n) => X.path(0, ids.slice(0, n).map((id, k) => ({ id, n: k + 1 }))), node = (k) => ({ id: ids[k], e: `e${k}`, x: +X.stand(ids[k]).x.toFixed(2), cost: null, lo: 1, hi: 4, steps: 1, crown: false, next: k < 2 ? [node(k + 1)] : [] }); X.ring(0); fr([at(0), at(29, 0.6), at(28, -2.6)], 5.4, 1);
    let go = false; const p = phone('big', 0, (m) => { if (m.path) way(m.path.length); if (m.t === 'act') go = true; }); p.e.style.scale = 0.6; p.show({ stam: 8, step: { dice: 3, path: [node(0)] } });
    /** 손가락으로 주사위를 당겼다 놓음 */
    const pull = async () => { const b = p.e.querySelector('.die'), r = b.getBoundingClientRect(), q = p.e.getBoundingClientRect(), k = q.width / 884, d = document.createElement('div'), x0 = r.left + r.width / 2, y0 = r.top + r.height / 2; d.className = 'tap'; p.e.append(d); b.setPointerCapture = () => {}; const ev = (t, x, y) => b.dispatchEvent(new PointerEvent(t, { bubbles: true, pointerId: 1, clientX: x, clientY: y })), to = (x, y) => { d.style.left = `${(x - q.left) / k - 20}px`; d.style.top = `${(y - q.top) / k - 20}px`; };
      to(x0, y0); await X.run(0.35, (u) => { d.style.scale = 1.5 - 0.5 * u; d.style.opacity = u; }); ev('pointerdown', x0, y0); await X.run(0.75, (u) => { const e = u * u * (3 - 2 * u), x = x0 - 92 * e, y = y0 + 34 * e; to(x, y); ev('pointermove', x, y); }); await wait(0.3); ev('pointerup', x0 - 92, y0 + 34); await X.run(0.2, (u) => { d.style.scale = 1 + u * 0.6; d.style.opacity = 1 - u; }); d.remove(); };
    return async () => { await wait(0.25); await pull(); await wait(3.55); await p.tap('.fh:nth-of-type(2)'); await wait(0.65); await p.tap('.die'); await wait(0.3); await p.tap('.die'); await wait(0.35); p.off(); X.follow(0, 5.2); await X.hop(0, 27); await X.hop(0, 28); X.path(0); X.feel(0, 'joy', 2); await wait(0.7); };
  },
  async box() { /* 영상 */
    X.place(0, 29); fr([at(29), at(29, 0.8).add(V(1.7, 0, 0))], 4.6); const p = phone('big'); p.show({ box: { need: 10 } });
    return async () => { await wait(0.3); await p.swing(2.1, (n) => { if (n <= 10) press(p); }); await wait(0.75); X.feel(0, 'joy', 3); X.cheer(0); p.show({ got: true, head: '츄르', sub: ITEMS.churu.desc }); await wait(1.7); };
  },
  async item() { /* 영상 */
    X.place(0, 27); X.place(1, 28); fr([at(27), at(28), at(28, 0.9)], 4.8); const p = phone('l big'), opts = [{ v: 0, i: 'yarn', b: '털뭉치', s: ITEMS.furball.desc }, { v: 1, i: 'churu', b: '츄르', s: ITEMS.churu.desc }, { v: 'roll', b: '주사위 굴리러 가기', main: true }]; p.show({ head: '내 차례', sub: '아이템을 쓰거나 바로 굴려요', opts });
    return async () => { await wait(0.8); await p.tap('.opts button'); await wait(0.15); await p.off(); await wait(0.1); await X.throwYarn(0, 1); X.feel(1, 'hurt', 2); X.feel(0, 'smug', 2); await wait(1.5); };
  },
  async event() { /* 영상 */
    X.place(0, 28); fr([at(28), at(28, 1.5).add(V(1.9, 0, 0))], 5, 1); const E = [['밀물', '맨 아래 고양이가 2칸 위로', 'wave'], ['밤바람', '맨 위 고양이가 1칸 아래로', 'wind'], ['까마귀', '왕관 1개를 다른 칸으로', 'crow'], ['낙석', '휴대폰을 흔들어 피하기', 'rock']];
    card(E[0][0], '무슨 일이 생길까요?', E[0][2], { mid: true });
    return async () => { for (let i = 1; i <= 11; i++) { await wait(0.06 + 0.016 * i); card(E[i % 4][0], '무슨 일이 생길까요?', E[i % 4][2], { mid: true }); } card(...E[3], { mid: true }); await wait(1); card(null); const p = phone(); p.show({ head: '피해요', sub: '지금 흔들어요', shake: '흔들기', need: 1 }); let ok = false; await wait(0.3); p.swing(0.9); wait(0.55).then(() => { ok = true; }); await X.rock(0, 1.1, () => ok); X.feel(0, 'joy', 2); await wait(0.9); };
  },
  async duel() { /* 영상 */
    X.place(0, 28); X.place(1, 28); fr([at(28, -0.9), at(28, 0.9)], 5); const a = phone('l', 0), b = phone('', 1); for (const [p, o] of [[a, 1], [b, 0]]) p.show({ head: '힘겨루기', sub: `${o + 1}P ${C[o].name}보다 많이`, shake: '마구 흔들기' });
    const e = $('bduel'), side = (i, c) => `<span class="side ${c}" style="--c:${C[i].color}"><svg aria-hidden="true">${[0, 1, 2].map((n) => `<rect class="g${n}" pathLength="100"/>`).join('')}</svg></span>`, tag = (i, c) => `<b class="${c}" style="--c:${C[i].color}">${mix(`${i + 1}P ${C[i].name}`)}</b>`; e.innerHTML = `${tag(0, 'a')}<div class="bar">${side(0, 'a')}${side(1, 'b')}<span class="hit"><span class="o"></span><span class="s"></span><span class="l"></span></span></div>${tag(1, 'b')}`; tv.classList.add('dueling');
    return async () => { await wait(0.5); e.classList.add('on'); const cloud = X.brawl(0, 1, 28), bar = e.querySelector('.bar'); a.swing(2.6, () => cloud.hit(0), 11); b.swing(2.6, (n) => { if (n % 2) cloud.hit(1); }, 5); await X.run(2.6, (u) => { const s = 0.5 + 0.28 * u + 0.05 * Math.sin(u * 14) * (1 - u); bar.style.setProperty('--p', `${s * 100}%`); cloud.lean(s); for (const q of e.querySelectorAll('.a')) q.classList.toggle('win', u > 0.2); for (const q of e.querySelectorAll('.b')) q.classList.toggle('lose', u > 0.2); });
      e.classList.remove('on'); a.off(); b.off(); await cloud.end(); X.proud(0, 28); const f = X.fall(1, 28, 0, { hang: 0, how: 'fling' }); await wait(0.3); X.follow(1, 6); await Promise.race([f, wait(2.4)]); };
  },
  async hive() { /* 영상 */
    X.place(0, 31); X.place(1, 35); X.place(2, 35); fr([at(31), at(32, 0.8)], 5);
    return async () => { await wait(0.3); await X.hop(0, 32); X.feel(0, 'fluster', 3); await wait(0.8); fr([at(34), at(35, 0.7)], 5, 1); X.feel(1, 'wow', 2); X.feel(2, 'wow', 2); await wait(0.5); await Promise.all([X.hop(1, 34), wait(0.12).then(() => X.hop(2, 34))]); await wait(1); };
  },
  async lever() { /* 영상 */
    X.place(0, 13); fr([at(13), at(13, 0.8).add(V(1.8, 0, 0))], 4.8, 1); const L = [['cross', '건너기'], ['short', '지름길'], ['closed', '막힘']], E = B.route.edges.filter((q) => q.bridge === 'cross'), p = phone('big'); p.show({ lever: { now: 'closed', opts: L.map(([v, b]) => ({ v, b })) }, opts: L.map(([v]) => ({ v })) });
    return async () => { await wait(0.6); await p.tap('.way:nth-child(1)'); await wait(1.7); await p.off(); fr([at(13, 0.5), at(53), ...E.map((q) => at(q.to, -0.6))], 6, 1.12); mark(...E.map((q) => [q.to, q.cost])); X.cheer(0); await wait(2.2); };
  },
  async bell() { /* 영상 */
    X.place(0, 41); fr([at(41), at(42, 0.8)], 5); const G = GAMES.filter((g) => !g.king).slice(0, 6);
    return async () => { await wait(0.3); await X.hop(0, 42); await wait(0.3); const p = phone('big'); p.show({ head: '이번 미니게임을 골라요', opts: G.map((m) => ({ v: m.v, b: m.b, s: FORM(m), img: `.${shot(m.v).replace(/^\./, '')}` })), pick: true, go: '이걸로' }); await X.run(0.25, (u) => { p.e.style.translate = `0 ${(1 - u) ** 2 * 420}px`; }); await wait(0.7); await p.tap('.opts button:nth-child(2)'); await wait(0.5); await p.off(); X.cheer(0); card(G[1].b, FORM(G[1]), '', { mid: true, img: shot(G[1].v) }); await wait(1.5); };
  },
  async fork() { /* 영상 */
    X.place(0, 8); mark([9, '?']); fr([at(8), at(9, 0.4)], 5); const fog = new Set(B.g.S.fog);
    return async () => { await wait(0.5); X.follow(0, 5.4); await X.hop(0, 9); X.showMarks([]); await wait(0.45); fog.delete(10); X.setFog(fog); await wait(0.35); await X.hop(0, 10); await wait(0.45); fog.delete(11); X.setFog(fog); await wait(1.3); };
  },
  async vine() { /* 영상 */
    X.place(0, 32); mark([35, 3]); fr([at(32), at(32, 1.6)], 5); X.follow(0, 5.6);
    return async () => { await wait(0.9); await X.hop(0, 35, { high: 0.9 }); X.showMarks([]); X.feel(0, 'joy', 2); X.cheer(0); await wait(1.5); };
  },
  async shelf() { /* 영상 */
    X.place(0, 8); fr([at(8), at(9, 0.5)], 5);
    return async () => { await wait(0.3); X.follow(0, 5.4); await Promise.race([X.fall(0, 9, 7), wait(8)]); await wait(0.9); };
  },
  async gift() { /* 영상 */
    X.place(0, 24); mark([25, '?']); fr([at(24), at(25, 0.4)], 4.8, 1);
    return async () => { await wait(0.6); X.mark(25).querySelector('i').innerHTML = mix(1); await wait(0.5); X.showMarks([]); await X.hop(0, 25, { how: 'gift' }); X.feel(0, 'joy', 2); await wait(0.9); };
  },
  async trap() { /* 영상 */
    X.place(0, 20); mark([21, '?']); fr([at(20), at(21, 0.3)], 4.8, 1);
    return async () => { await wait(0.6); X.mark(21).classList.add('spin'); await spin(X.mark(21).querySelector('i'), 1, 4, 4); await wait(0.5); X.showMarks([]); X.follow(0, 4.6); await X.hop(0, 21, { how: 'trap' }); await wait(0.9); };
  },
  async boo() { /* 영상 */
    X.place(0, 27); fr([at(28), at(27), at(28, 1.4)], 5.2);
    return async () => { await wait(0.4); await X.hop(0, 28); X.scare(28); wait(0.35).then(() => X.follow(0, 6.4)); await Promise.race([X.fall(0, 28, 0, { hang: 0 }), wait(4)]); await wait(0.6); };
  },
  async front() { /* 영상 */
    X.place(0, B.route.front); fr([X.cage.look().add(V(0, 0.35, 0)), X.C[0].pos], 5, 1.12); const p = X.C[0].pos.clone().add(V(0, 0.75, 0));
    return async () => { await wait(0.4); await X.cage.fill(3, p, { fast: true }); await X.cage.unlock({ fast: true }); await wait(0.2); await X.hop(0, B.route.top); X.cheer(0); X.puff(X.C[0].pos, 12, 0.6); await wait(1.6); };
  },
  };
  let go = null; window.__tips = { done: false, async begin(k) { for (let i = 1; i < 4; i++) X.place(i, k === 'front' ? B.route.start : B.route.front); if (k !== 'fork') X.setFog(new Set()); go = await S[k](); }, go() { go().then(() => { __tips.done = true; }, (e) => { console.error(e.stack); __tips.done = true; }); } };
})()
