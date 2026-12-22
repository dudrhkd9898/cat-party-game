// 섬 말판 한 판의 진행 (2026-12-22, 1단계): 등수(미니게임을 잇기 전이라 제비뽑기) → 1등부터 주사위 → 몇 칸 갈지 고르기 → 갈림길 → 이동·추락·왕관 → 제단.
// 규칙은 game/island-rules.js, 보이는 것은 board-scene.js, 휴대폰 화면은 pad-view.js. 아직 안 이은 것: 상자·아이템, 냥펀치 대결, 라운드 사건, 레버·종.
import { makeIslandRoute, createIslandGame, BRIDGE_NAME, LAYOUTS, WIN_CROWNS } from './game/island-rules.js';
import { buildScene } from './board-scene.js';
import { mix } from './pad-view.js';

const PIPS = { 1: [5], 2: [1, 9], 3: [1, 5, 9], 4: [1, 3, 7, 9], 5: [1, 3, 5, 7, 9], 6: [1, 3, 4, 6, 7, 9] };
const FACE = { 1: [0, 0], 2: [0, -90], 3: [-90, 0], 4: [90, 0], 5: [0, 90], 6: [0, 180] };   // 그 눈이 앞에 오는 회전(x, y)
const josa = (w, a, b) => ((w.charCodeAt(w.length - 1) - 44032) % 28 ? a : b);

/** net = {linked(slot), send(slot, view)} · cats = [{slot, name, color, doll}] · clock = 초. 반환 {draw, resize, act(slot, m), done: Promise(이긴 slot), view(slot)} */
export async function startBoard({ renderer, tv, length, layout, cats, net, clock, seed, bot = () => false }) {
  const $ = (id) => tv.querySelector('#' + id);
  layout ??= Math.floor(Math.random() * LAYOUTS); seed ??= (Math.random() * 1e9) | 0;
  const route = makeIslandRoute({ length, layout }), keys = cats.map((c) => 'p' + c.slot), g = createIslandGame(route, keys, { seed }), S = g.S, N = route.nodes;
  const X = await buildScene(renderer, tv, route, cats, clock), ix = (k) => keys.indexOf(k), cat = (k) => cats[ix(k)], P = (k) => g.P(k), pn = (k) => `${cat(k).slot + 1}P ${cat(k).name}`;
  for (const id of S.crownsLeft) X.addCrown(id);
  keys.forEach((_, i) => X.place(i, route.start));

  // ───────── TV 글 ─────────
  const cards = keys.map((k, i) => { const e = document.createElement('div'); e.className = 'bcard'; e.style.setProperty('--c', cats[i].color); $('bcards').append(e); return e; });
  let turnOf = null;
  function hud() {
    const order = S.order.length ? S.order : keys;
    keys.forEach((k, i) => { const p = P(k), e = cards[i]; e.style.order = order.indexOf(k); e.classList.toggle('on', k === turnOf); e.innerHTML = `<b>${mix(pn(k))}</b><span>체력 ${mix(p.stam)}</span><span>왕관 ${mix(p.crowns)}</span>`; });
    $('bround').innerHTML = `<b>${mix(S.round)}라운드</b><span>돌다리 ${BRIDGE_NAME[g.bridge()]}</span>`;
  }
  function say(text) { const e = $('bsay'); e.innerHTML = text ? mix(text) : ''; e.classList.remove('on'); if (text) { void e.offsetWidth; e.classList.add('on'); } }
  const die = $('bdie');
  die.innerHTML = `<div class="cube">${[1, 2, 3, 4, 5, 6].map((v) => `<div class="face f${v}">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map((i) => `<i${PIPS[v].includes(i) ? ' class="p"' : ''}></i>`).join('')}</div>`).join('')}</div>`;
  let spin = 0;
  async function roll(v) {
    const c = die.firstChild, [x, y] = FACE[v]; spin++; die.classList.add('on'); c.style.transition = 'none'; c.style.transform = 'rotateX(-20deg) rotateY(30deg)'; void c.offsetWidth;
    c.style.transition = `transform 1.1s cubic-bezier(.2, .7, .25, 1)`; c.style.transform = `rotateX(${x + 720}deg) rotateY(${y + 1080}deg)`; await X.wait(1.25);
  }

  // ───────── 휴대폰 ─────────
  const views = {}; let askId = 0, pending = null;
  /** 모두에게 지금 상태를. ask 중인 휴대폰은 질문이 남아 있음 */
  function tell(head, sub = '') { for (const c of cats) if (!pending || pending.slot !== c.slot) push(c.slot, { head, sub }); }
  function push(slot, v) { const p = P('p' + slot), c = cat('p' + slot); views[slot] = { id: 0, slot, name: c.name, color: c.color, stam: p.stam, crowns: `${p.crowns}/${WIN_CROWNS}`, ...v }; net.send(slot, views[slot]); }
  /** 한 휴대폰에 묻고 기다림. 끊겨 있으면 5초 기다렸다가 auto() 로 대신함 */
  function ask(k, v, auto, onSel) {
    const slot = cat(k).slot;
    return new Promise((ok) => { const id = ++askId; pending = { slot, id, opts: v.opts, onSel, off: null, t0: clock(), auto, ok: (a) => { pending = null; ok(a); } }; push(slot, { ...v, id }); });
  }
  function act(slot, m) {
    if (!pending || pending.slot !== slot || m.id !== pending.id || !pending.opts.some((o) => o.v === m.v)) return;
    if (m.t === 'sel') { views[slot].sel = m.v; pending.onSel?.(m.v); } else if (m.t === 'act') pending.ok(m.v);
  }
  function watch() {
    if (!pending) return; const t = clock(), slot = pending.slot;
    if (bot(slot)) { if (t - pending.t0 > 1) pending.ok(pending.auto()); return; }
    if (net.linked(slot)) { if (pending.off != null) say(''); pending.off = null; } else if (pending.off == null) { pending.off = t; say(`${pn('p' + slot)} 휴대폰을 기다리는 중`); } else if (t - pending.off > 5) pending.ok(pending.auto());
  }

  // ───────── 이동할 칸 살펴보기 ─────────
  /** 갈래 나무 → [{id, cost, depth, sum(여기까지 드는 체력 합 중 가장 적은 것)}] */
  function reach() {
    const m = new Map(); const walk = (list, depth, sum) => { for (const c of list) { const d = depth + c.steps, s = sum + c.cost, o = m.get(c.to); if (!o || s < o.sum) m.set(c.to, { id: c.to, cost: c.cost, depth: o ? Math.min(o.depth, d) : d, sum: s, crown: c.crown }); walk(c.next, d, s); } };
    walk(g.lookahead(), 0, 0); return [...m.values()];
  }
  const sideName = (n, i) => (n === 2 ? ['왼쪽', '오른쪽'] : n === 3 ? ['왼쪽', '가운데', '오른쪽'] : [])[i] || `${i + 1}번째`;

  // ───────── 진행 ─────────
  async function ranks() {
    turnOf = null; X.follow(null); X.overview(); say(`${S.round}라운드`); tell(`${S.round}라운드`, 'TV를 봐 주세요'); hud(); await X.wait(1.4);
    const order = [...keys]; for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }   // 임시: 미니게임을 이으면 그 등수로
    const r = g.setRanks(order); hud(); say(`제비뽑기 1등 ${pn(order[0])}`);
    for (const c of cats) push(c.slot, { head: `제비뽑기 ${P('p' + c.slot).rank}등`, sub: `이번 라운드 체력은 ${P('p' + c.slot).stam}이에요` });
    await X.wait(2.2);
    if (r.frontCrown) { say(`제단 앞에 고양이가 있어서 1등이 왕관을 받아요`); hud(); await X.wait(2); }
    if (S.phase === 'event') S.phase = 'turnStart';   // 라운드 사건은 다음 단계에서
  }
  async function turn() {
    const p = g.cur(), k = p.kind, i = ix(k); turnOf = k; hud();
    const s = g.startTurn(); if (s.win) return;
    say(`${pn(k)} 차례`); X.follow(null); X.frame([X.C[i].pos], { min: 7.5 }); tell(`${pn(k)} 차례`, 'TV를 봐 주세요');
    if (s.waiting || g.endItems() !== 'roll') {
      if (S.phase === 'items') g.endItems();
      say(s.waiting ? `${pn(k)}${josa(cat(k).name, '은', '는')} 제단 앞에서 기다려요` : `돌다리가 막혀서 못 움직여요`); push(cat(k).slot, { head: s.waiting ? '제단 앞에서 기다리는 중' : '돌다리가 막혔어요', sub: s.waiting ? `왕관 ${WIN_CROWNS}개를 모으면 제단에 올라요` : '이번 차례는 쉬어요' }); await X.wait(2); return;
    }
    await ask(k, { head: '내 차례', opts: [{ v: 'roll', b: '주사위 굴리기' }] }, () => 'roll');
    const [n] = g.roll(); say(''); push(cat(k).slot, { head: '데굴데굴' }); await roll(n);
    // 몇 칸 갈지
    const R = reach(), kMax = Math.max(1, Math.min(n, Math.max(...R.map((r) => r.depth))));
    const show = (sel) => X.showMarks(R.map((r) => ({ id: r.id, text: r.cost, on: sel != null && r.depth <= sel, bad: r.sum > p.stam })));
    const opts = Array.from({ length: kMax }, (_, j) => { const at = R.filter((r) => r.depth === j + 1), lo = Math.min(...at.map((r) => r.sum)), hi = Math.max(...at.map((r) => r.sum)), bad = lo > p.stam; return { v: j + 1, b: `${j + 1}칸`, s: !at.length ? '' : bad ? `체력 ${lo} 모자라요` : `체력 ${lo}${hi > lo ? `~${hi}` : ''}${at.some((r) => r.crown) ? ' 왕관' : ''}`, bad }; });
    for (let m = kMax; m >= 1; m--) if (X.frame([X.C[i].pos, ...R.filter((r) => r.depth <= m).map((r) => X.stand(r.id))], { min: 7 }).d < 17) break;   // 길이 크게 갈라지면 가까운 칸까지만 담음
    show(kMax === 1 ? 1 : null); await X.wait(kMax === 1 ? 1.2 : 0.5); if (kMax > 1) say(`${pn(k)}${josa(cat(k).name, '이', '가')} 몇 칸 갈지 고르는 중`);
    const go = kMax === 1 ? 1 : await ask(k, { head: `주사위 ${n}`, sub: `몇 칸 갈까요?`, opts, pick: true, go: '가기' }, () => Math.max(1, ...opts.filter((o) => !o.bad).map((o) => o.v)), show);
    die.classList.remove('on'); X.showMarks([]); g.choose(go); say(`${go}칸 가기`); push(cat(k).slot, { head: `${go}칸 가기` });
    // 이동
    X.follow(i); await X.wait(0.45);
    for (;;) {
      const r = g.next();
      if (r.type === 'stop') { if (r.vineShort) { say('덩굴은 3칸이 남아야 탈 수 있어요'); await X.wait(1.2); } break; }
      if (r.type === 'fork') { await fork(k, i, r, p); continue; }
      if (r.type === 'fall') { say(r.cost !== r.shown ? `보기보다 높은 칸, 체력 ${r.cost}` : '체력이 모자라요'); push(cat(k).slot, { head: '떨어진다' }); await X.fall(i, r.edge.to, r.to); hud(); return; }
      if (r.type === 'boo') { await X.hop(i, r.at); say('깜짝이야'); push(cat(k).slot, { head: '깜짝이야', sub: '놀라서 떨어졌어요' }); await X.fall(i, r.at, r.to, { hang: 0 }); hud(); return; }
      if (r.revealed) say(`보기보다 높은 칸, 체력 ${r.cost}`);
      await X.hop(i, r.to, { high: r.vine ? 0.9 : 0.35 }); hud(); push(cat(k).slot, { head: `${go - S.moved}칸 남음` });
      if (r.front) { if (!r.win) { say(`제단 앞에 왔어요. 왕관 ${WIN_CROWNS}개가 있어야 올라가요`); await X.wait(2); } break; }
      await X.wait(0.08);
    }
    if (S.phase !== 'arrive') return;
    const a = g.arrive();
    if (a.crown) { X.takeCrown(p.pos); hud(); say(`${pn(k)} 왕관 ${p.crowns}개째`); X.cheer(i); push(cat(k).slot, { head: '왕관을 얻었어요', sub: p.crowns >= WIN_CROWNS ? '이제 제단으로 가면 이겨요' : `${WIN_CROWNS - p.crowns}개 더 모아요` }); await X.wait(2); X.cheer(i, false); }
    if (a.hive?.length) { say('벌집을 건드렸어요. 가까이 있던 고양이는 1칸 아래로'); X.follow(null); X.frame([X.C[i].pos, ...a.hive.map((h) => X.C[ix(h.kind)].pos)], { min: 7 }); await X.wait(1.2); await Promise.all(a.hive.map((h) => X.hop(ix(h.kind), h.to))); await X.wait(0.6); }
  }
  async function fork(k, i, r, p) {
    const O = r.options.map((o) => ({ ...o, x: X.stand(o.to).x })).sort((a, b) => a.x - b.x), L = 'ABCDE';
    const show = (sel) => X.showMarks(O.map((o, j) => ({ id: o.to, text: L[j], big: true, on: o.i === sel })));
    X.follow(null); X.frame([X.C[i].pos, ...O.map((o) => X.stand(o.to))], { min: 6.5 }); show(null); say('갈림길');
    const opts = O.map((o, j) => ({ v: o.i, b: `${L[j]} ${o.vine ? '덩굴' : o.bridge === 'in' ? '돌다리' : sideName(O.length, j)}`, s: `체력 ${o.peek[0]}${o.vine ? ' 3칸 위로' : ''}`, bad: o.peek[0] > p.stam }));
    const v = await ask(k, { head: '어느 길로 갈까요?', sub: `체력 ${p.stam} 남음`, opts, pick: true, go: '이 길로' }, () => (O.find((o) => o.peek[0] <= p.stam) || O[0]).i, show);
    X.showMarks([]); say(''); g.pickFork(v); X.follow(i); await X.wait(0.3);
  }
  async function play() {
    X.overview(true); hud(); tell('냥봉섬에 도착', 'TV를 봐 주세요'); say(`왕관 ${WIN_CROWNS}개를 모아 제단에 먼저 오르면 이겨요`); await X.wait(2.6);
    X.frame(X.C.map((c) => c.pos), { min: 7 }); await X.wait(2);
    while (S.phase !== 'over') { if (S.phase === 'rank') await ranks(); else { await turn(); if (S.phase === 'over') break; await X.wait(0.5); g.nextTurn(); } }
    const w = S.winner, i = ix(w); turnOf = w; hud(); X.follow(null); X.frame([X.stand(route.front), X.stand(route.top)], { min: 7 }); await X.wait(1); await X.hop(i, route.top); X.cheer(i); X.puff(X.C[i].pos, 12, 0.6);
    say(`${pn(w)} 승리`); for (const c of cats) push(c.slot, { head: 'p' + c.slot === w ? '이겼어요' : `${pn(w)} 승리` }); await X.wait(6); return cat(w).slot;
  }
  let dead = false; const done = play();
  return {
    g, X, route, seed, done, act, view: (slot) => views[slot], get pending() { return pending; },
    draw() { if (dead) return; watch(); X.draw(); }, resize: X.resize,
    close() { dead = true; X.dispose(); for (const id of ['bcards', 'bpins', 'bmarks', 'bround', 'bdie']) $(id).innerHTML = ''; say(''); },
  };
}
