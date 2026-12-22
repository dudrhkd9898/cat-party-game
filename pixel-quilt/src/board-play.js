// 섬 말판 한 판의 진행 (2026-12-22): 등수(미니게임을 잇기 전이라 제비뽑기) → 꼴찌 상자 → 1등부터 아이템 → 주사위 → 몇 칸 갈지 고르기 → 갈림길 → 이동·추락 → 왕관·상자·대결 → 제단.
// 규칙은 game/island-rules.js, 보이는 것은 board-scene.js, 휴대폰 화면은 pad-view.js. 아직 안 이은 것: 라운드 사건, 레버·종. 상자·대결 화면은 글과 단순한 모양뿐(비주얼 단계에서 꾸밈).
import { makeIslandRoute, createIslandGame, BRIDGE_NAME, LAYOUTS, WIN_CROWNS, ITEMS } from './game/island-rules.js';
import { buildScene } from './board-scene.js';
import { mix } from './pad-view.js';

const PIPS = { 1: [5], 2: [1, 9], 3: [1, 5, 9], 4: [1, 3, 7, 9], 5: [1, 3, 5, 7, 9], 6: [1, 3, 4, 6, 7, 9] };
const FACE = { 1: [0, 0], 2: [0, -90], 3: [-90, 0], 4: [90, 0], 5: [0, 90], 6: [0, 180] };   // 그 눈이 앞에 오는 회전(x, y)
const BOX_SHAKES = 5, DUEL_T = 5;   // 상자를 여는 흔들기 횟수 · 힘겨루기 시간(초)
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
  const bag = (p) => { const L = [...p.items.map((i) => ITEMS[i].name), p.cushion && '쿠션 켜짐', p.furball && `털뭉치 -${p.furball}`, p.rest && '쉬는 중'].filter(Boolean); return L.length ? `<small>${mix(L.join(' · '))}</small>` : ''; };
  function hud() {
    const order = S.order.length ? S.order : keys;
    keys.forEach((k, i) => { const p = P(k), e = cards[i]; e.style.order = order.indexOf(k); e.classList.toggle('on', k === turnOf); e.innerHTML = `<b>${mix(pn(k))}</b><span>체력 ${mix(p.stam)}</span><span>왕관 ${mix(p.crowns)}</span>${bag(p)}`; });
    $('bround').innerHTML = `<b>${mix(S.round)}라운드</b><span>돌다리 ${BRIDGE_NAME[g.bridge()]}</span>`;
  }
  function say(text) { const e = $('bsay'); e.innerHTML = text ? mix(text) : ''; e.classList.remove('on'); if (text) { void e.offsetWidth; e.classList.add('on'); } }
  const die = $('bdie');
  const cube = `<div class="cube">${[1, 2, 3, 4, 5, 6].map((v) => `<div class="face f${v}">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map((i) => `<i${PIPS[v].includes(i) ? ' class="p"' : ''}></i>`).join('')}</div>`).join('')}</div>`;
  die.innerHTML = `<div class="dw">${cube}</div><div class="dw">${cube}</div>`;
  async function roll(vs) {
    die.classList.add('on'); die.classList.toggle('two', vs.length > 1);
    vs.forEach((v, j) => { const c = die.children[j].firstChild, [x, y] = FACE[v]; c.style.transition = 'none'; c.style.transform = 'rotateX(-20deg) rotateY(30deg)'; void c.offsetWidth;
    c.style.transition = `transform 1.1s cubic-bezier(.2, .7, .25, 1)`; c.style.transform = `rotateX(${x + 720}deg) rotateY(${y + 1080}deg)`; }); await X.wait(1.25);
  }

  // ───────── 휴대폰 ─────────
  const views = {}; let askId = 0, pending = null, fight = null;
  /** 모두에게 지금 상태를. ask 중인 휴대폰은 질문이 남아 있음 */
  function tell(head, sub = '') { for (const c of cats) if (!pending || pending.slot !== c.slot) push(c.slot, { head, sub }); }
  function push(slot, v) { const p = P('p' + slot), c = cat('p' + slot); views[slot] = { id: 0, slot, name: c.name, color: c.color, stam: p.stam, crowns: `${p.crowns}/${WIN_CROWNS}`, ...v }; net.send(slot, views[slot]); }
  /** 한 휴대폰에 묻고 기다림. 끊겨 있으면 5초 기다렸다가 auto() 로 대신함 */
  function ask(k, v, auto, onSel) {
    const slot = cat(k).slot;
    return new Promise((ok) => { const id = ++askId; pending = { slot, id, opts: v.opts || [], need: v.need, onSel, off: null, t0: clock(), auto, ok: (a) => { pending = null; ok(a); } }; push(slot, { ...v, id }); });
  }
  function act(slot, m) {
    if (m.t === 'shk') {
      const n = +m.n || 0; if (fight && m.id === fight.id && slot in fight.n) { fight.n[slot] = Math.min(n, (clock() - fight.t0) * 14); return; }   // 1초에 14번까지만 셈
      if (pending && pending.slot === slot && m.id === pending.id && pending.need) { pending.onSel?.(n); if (n >= pending.need) pending.ok(true); } return;
    }
    if (!pending || pending.slot !== slot || m.id !== pending.id || !pending.opts.some((o) => o.v === m.v && !o.off)) return;
    if (m.t === 'sel') { views[slot].sel = m.v; pending.onSel?.(m.v); } else if (m.t === 'act') pending.ok(m.v);
  }
  function watch() {
    if (!pending) return; const t = clock(), slot = pending.slot;
    if (bot(slot)) { if (t - pending.t0 > 1) pending.ok(pending.auto()); return; }
    if (net.linked(slot)) { if (pending.off != null) say(''); pending.off = null; } else if (pending.off == null) { pending.off = performance.now(); say(`${pn('p' + slot)} 휴대폰을 기다리는 중`); } else if (performance.now() - pending.off > 5000) pending.ok(pending.auto());
  }

  // ───────── 이동할 칸 살펴보기 ─────────
  /** 갈래 나무 → [{id, cost, depth, sum(여기까지 드는 체력 합 중 가장 적은 것)}] */
  function reach() {
    const m = new Map(); const walk = (list, depth, sum) => { for (const c of list) { const d = depth + c.steps, s = sum + c.cost, o = m.get(c.to); if (!o || s < o.sum) m.set(c.to, { id: c.to, cost: c.cost, depth: o ? Math.min(o.depth, d) : d, sum: s, crown: c.crown, box: c.special === 'box', trap: c.trap }); walk(c.next, d, s); } };
    walk(g.lookahead(), 0, 0); return [...m.values()];
  }
  const sideName = (n, i) => (n === 2 ? ['왼쪽', '오른쪽'] : n === 3 ? ['왼쪽', '가운데', '오른쪽'] : [])[i] || `${i + 1}번째`;

  // ───────── 상자와 아이템 ─────────
  const head = (k, h, sub = '') => push(cat(k).slot, { head: h, sub });
  const look = (...ks) => { X.follow(null); X.frame(ks.map((q) => X.C[ix(q)].pos), { min: 6.5 }); };
  /** 가운데 카드: 상자 → 연 아이템. null = 닫음 */
  function card(name, desc = '') { const e = $('bitem'); e.classList.toggle('on', name != null); if (name != null) e.innerHTML = `<b>${mix(name)}</b><span>${mix(desc)}</span>`; }
  async function openBox(k, why) {
    look(k); say(why); card('상자', '흔들어서 여는 중'); tell(`${pn(k)} 상자`, 'TV를 봐 주세요'); const e = $('bitem');
    await ask(k, { head: '상자를 받았어요', sub: '휴대폰을 흔들거나 단추를 여러 번 눌러요', shake: '흔들어서 열기', need: BOX_SHAKES }, () => true, (n) => { e.style.setProperty('--r', `${n % 2 ? 5 : -5}deg`); });
    e.style.setProperty('--r', '0deg'); const r = g.giveBox(k), it = ITEMS[r.item]; card(it.name, it.desc); say(`${pn(k)} ${it.name}`); hud();
    head(k, it.name, r.full ? '가방이 꽉 차서 버렸어요' : it.desc); await X.wait(2);
    if (r.full) { say('가방이 꽉 차서 버렸어요'); await X.wait(1.4); }
    if (r.needTarget) {
      const T = g.targets(k, 'cucumber'); if (T.length) { card(null); const v = await who(k, '오이를 누구 앞에 놓을까요?', '밟으면 놀라서 떨어져요', '여기 놓기', T); const at = g.placeCucumber(v); X.setTraps(S.traps); X.frame([X.C[ix(v)].pos, ...at.map((id) => X.stand(id))], { min: 7 }); say(at.length ? `${pn(v)} 앞에 오이` : '놓을 칸이 없어요'); await X.wait(2); }
      else { say('오이를 놓을 고양이가 없어요'); await X.wait(1.4); }
    }
    card(null); hud();
  }
  /** 고양이 고르기: 고르는 대로 TV 가 그 고양이를 비춤. back = 안 쓰기 단추 */
  async function who(k, h, sub, go, T, back = false) {
    const opts = T.map((q) => ({ v: q, b: pn(q), s: `체력 ${P(q).stam} 왕관 ${P(q).crowns}` })); if (back) opts.push({ v: 'back', b: '안 쓰기' });
    return ask(k, { head: h, sub, opts, pick: true, go }, () => T[Math.floor(Math.random() * T.length)], (v) => { if (v !== 'back') look(v); });
  }
  /** 주사위를 굴리기 전: 가방의 아이템을 쓰거나 굴리기. canRoll = 이번에 움직일 수 있는지 */
  async function items(k, canRoll) {
    const p = P(k), i = ix(k);
    while (S.phase === 'items') {
      if (!p.items.length && !canRoll) return;
      const main = canRoll ? { v: 'roll', b: '주사위 굴리기', main: true } : { v: 'roll', b: '차례 마치기', main: true };
      const opts = p.items.map((it, j) => { const none = ITEMS[it].target && !g.targets(k, it).length; return { v: j, b: ITEMS[it].name, s: none ? '지금은 쓸 고양이가 없어요' : ITEMS[it].desc, off: none }; });
      const v = await ask(k, { head: '내 차례', sub: p.items.length ? '아이템을 쓰거나 바로 굴려요' : '', opts: [...opts, main] }, () => { const can = bot(cat(k).slot) && Math.random() < 0.6 ? opts.filter((o) => !o.off) : []; return can.length ? can[0].v : 'roll'; });
      if (v === 'roll') return;
      const item = p.items[v], it = ITEMS[item]; let to;
      if (it.target) { to = await who(k, `${it.name}, 누구에게?`, it.desc, '쓰기', g.targets(k, item), true); if (to === 'back') { look(k); continue; } }
      else if (await ask(k, { head: it.name, sub: it.desc, opts: [{ v: 'use', b: '쓰기', main: true }, { v: 'back', b: '안 쓰기' }] }, () => 'use') === 'back') continue;
      const before = X.C[i].pos.clone(), r = g.useItem(v, to); hud(); head(k, it.name, 'TV를 봐 주세요'); card(it.name, it.desc); say(to ? `${pn(k)}, ${pn(to)}에게 ${it.name}` : `${pn(k)} ${it.name}`);
      if (item === 'lens') { const E = r.lens.map((e) => route.edges[e]); X.frame([before, ...E.map((e) => X.stand(e.to))], { min: 7 }); X.showMarks(E.map((e) => ({ id: e.to, text: S.real[e.i], on: true }))); await X.wait(3.2); X.showMarks([]); }
      else if (item === 'furball') { look(k, to); await X.wait(0.8); await X.throwYarn(i, ix(to)); await X.wait(0.8); }
      else if (item === 'swap') { if (r.swapped) { say(`${pn(k)}, ${pn(r.target)} 자리 바꾸기`); look(k, r.target); await X.wait(1); await Promise.all([X.hop(i, p.pos, { high: 1.6 }), X.hop(ix(r.target), P(r.target).pos, { high: 0.8 })]); } else say('바꿀 고양이가 없어요'); await X.wait(0.6); }
      else await X.wait(1.4);
      card(null); if (r.duel) await duel(r.duel); if (S.phase === 'items') { canRoll = canGo(p); look(k); say(''); }
    }
  }
  const canGo = (p) => N[p.pos].kind !== 'front' && N[p.pos].kind !== 'top' && g.OUT(p.pos).length > 0;

  // ───────── 힘겨루기: 두 휴대폰을 5초 동안 흔들기 ─────────
  async function duel({ a, b, why }) {
    const i = ix(a), j = ix(b), sa = cat(a).slot, sb = cat(b).slot, home = P(a).pos, at = P(b).pos, e = $('bduel');
    look(a, b); say(why === 'punch' ? `${pn(a)}, ${pn(b)}에게 냥펀치` : '같은 칸에서 만났어요'); tell(`${pn(a)} 대 ${pn(b)}`, 'TV를 봐 주세요');
    for (const k of [a, b]) head(k, '곧 힘겨루기', '휴대폰을 꽉 잡아요'); await X.wait(1.2);
    if (why === 'punch') await X.hop(i, at, { high: 1 });
    X.frame([X.stand(at)], { min: 5 }); const stop = X.brawl(i, j, at), id = ++askId; fight = { id, t0: clock(), n: { [sa]: 0, [sb]: 0 } };
    for (const k of [a, b]) push(cat(k).slot, { id, head: '힘겨루기', sub: `${pn(k === a ? b : a)}보다 많이`, shake: '마구 흔들기' });
    say(''); e.style.setProperty('--a', cat(a).color); e.style.setProperty('--b', cat(b).color); e.innerHTML = `<b>${mix(pn(a))}</b><i><u></u></i><b>${mix(pn(b))}</b><em></em>`; e.classList.add('on');
    const pace = { [sa]: 5 + Math.random() * 3, [sb]: 5 + Math.random() * 3 }, [bar, sec] = [e.querySelector('u'), e.querySelector('em')]; let left = -1;
    await X.run(DUEL_T, (u, s) => { for (const q of [sa, sb]) if (bot(q) || !net.linked(q)) fight.n[q] = s * pace[q]; const na = fight.n[sa], nb = fight.n[sb]; bar.style.width = `${((na + 3) / (na + nb + 6) * 100).toFixed(1)}%`; const l = Math.ceil(DUEL_T - s); if (l !== left) { left = l; sec.innerHTML = mix(Math.max(0, l)); } });
    const na = fight.n[sa], nb = fight.n[sb], win = na === nb ? (Math.random() < 0.5 ? a : b) : na > nb ? a : b, lose = win === a ? b : a; fight = null; stop();
    const r = g.duelResult(win, lose); e.classList.remove('on'); say(`${pn(win)} 이겼어요`); head(win, '이겼어요', r.stole ? '왕관 1개를 빼앗았어요' : ''); head(lose, '졌어요', r.stole ? '왕관 1개를 빼앗겼어요' : '');
    const w = ix(win), l = ix(lose), low = P(lose).pos, back = [];
    if (low !== at || lose === a) back.push(X.fall(l, at, low, { hang: null }));
    if (win === a && why === 'punch') back.push(X.wait(0.6).then(() => X.hop(w, home, { high: 1 }))); else X.place(w, P(win).pos === route.top ? route.front : P(win).pos);
    X.frame([X.stand(at), X.stand(low)], { min: 6.5 }); await Promise.all(back); hud();
    if (r.stole) { say(`${pn(win)}, 왕관 1개를 빼앗았어요`); await X.wait(1.6); } await X.wait(0.6);
  }

  // ───────── 진행 ─────────
  async function ranks() {
    turnOf = null; X.follow(null); X.overview(); say(`${S.round}라운드`); tell(`${S.round}라운드`, 'TV를 봐 주세요'); hud(); await X.wait(1.4);
    const order = [...keys]; for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }   // 임시: 미니게임을 이으면 그 등수로
    const r = g.setRanks(order); hud(); say(`제비뽑기 1등 ${pn(order[0])}`);
    for (const c of cats) push(c.slot, { head: `제비뽑기 ${P('p' + c.slot).rank}등`, sub: `이번 라운드 체력은 ${P('p' + c.slot).stam}이에요` });
    await X.wait(2.2);
    if (r.frontCrown) { say(`제단 앞에 고양이가 있어서 1등이 왕관을 받아요`); hud(); await X.wait(2); }
    if (S.phase !== 'over') await openBox(r.lastBox, `꼴찌 ${pn(r.lastBox)}에게 상자`);
    if (S.phase === 'event') S.phase = 'turnStart';   // 라운드 사건은 다음 단계에서
  }
  async function turn() {
    const p = g.cur(), k = p.kind, i = ix(k); turnOf = k; hud();
    const s = g.startTurn(); if (s.win) return;
    say(`${pn(k)} 차례`); X.follow(null); X.frame([X.C[i].pos], { min: 7.5 }); tell(`${pn(k)} 차례`, 'TV를 봐 주세요');
    if (s.skip) { say(`${pn(k)} 이번 차례는 쉬어요`); head(k, '쉬는 차례', '빈 상자 속에서 쉬는 중'); hud(); await X.wait(2); return; }
    if (s.furball) { say(`털뭉치를 맞아서 체력 -${s.furball}`); hud(); await X.wait(1.4); }
    await items(k, canGo(p)); if (S.phase === 'over') return;
    const st = g.endItems();
    if (st !== 'roll') { const w = st === 'waiting'; say(w ? `${pn(k)}${josa(cat(k).name, '은', '는')} 제단 앞에서 기다려요` : '돌다리가 막혀서 못 움직여요'); head(k, w ? '제단 앞에서 기다리는 중' : '돌다리가 막혔어요', w ? `왕관 ${WIN_CROWNS}개를 모으면 제단에 올라요` : '이번 차례는 쉬어요'); await X.wait(2); return; }
    const d = g.roll(); let n = d[0]; say(''); head(k, '데굴데굴'); await roll(d);
    if (S.phase === 'pickDice') { say(`${pn(k)} 주사위 고르는 중`); n = d[0] === d[1] ? d[0] : await ask(k, { head: '어느 주사위로 할까요?', opts: d.map((x) => ({ v: x, b: String(x) })), pick: true, go: '이걸로' }, () => Math.max(...d)); g.pickDice(n); await roll([n]); }
    // 몇 칸 갈지
    const R = reach(), kMax = Math.max(1, Math.min(n, Math.max(...R.map((r) => r.depth))));
    const show = (sel) => X.showMarks(R.map((r) => ({ id: r.id, text: r.cost, on: sel != null && r.depth <= sel, bad: r.sum > p.stam })));
    const opts = Array.from({ length: kMax }, (_, j) => { const at = R.filter((r) => r.depth === j + 1), lo = Math.min(...at.map((r) => r.sum)), hi = Math.max(...at.map((r) => r.sum)), bad = lo > p.stam; return { v: j + 1, b: `${j + 1}칸`, s: !at.length ? '' : bad ? `체력 ${lo} 모자라요` : `체력 ${lo}${hi > lo ? `~${hi}` : ''}${at.some((r) => r.crown) ? ' 왕관' : ''}${at.some((r) => r.box) ? ' 상자' : ''}${at.some((r) => r.trap) ? ' 오이' : ''}`, bad }; });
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
      if (r.type === 'boo') { await X.hop(i, r.at); X.setTraps(S.traps); say(r.why === 'cucumber' ? '오이다' : '깜짝이야'); head(k, r.why === 'cucumber' ? '오이다' : '깜짝이야', '놀라서 떨어졌어요'); await X.fall(i, r.at, r.to, { hang: 0 }); hud(); return; }
      if (r.revealed) say(`보기보다 높은 칸, 체력 ${r.cost}`);
      await X.hop(i, r.to, { high: r.vine ? 0.9 : 0.35 }); hud(); push(cat(k).slot, { head: `${go - S.moved}칸 남음` });
      if (r.front) { if (!r.win) { say(`제단 앞에 왔어요. 왕관 ${WIN_CROWNS}개가 있어야 올라가요`); await X.wait(2); } break; }
      await X.wait(0.08);
    }
    if (S.phase !== 'arrive') return;
    const a = g.arrive();
    if (a.crown) { X.takeCrown(p.pos); hud(); say(`${pn(k)} 왕관 ${p.crowns}개째`); X.cheer(i); push(cat(k).slot, { head: '왕관을 얻었어요', sub: p.crowns >= WIN_CROWNS ? '이제 제단으로 가면 이겨요' : `${WIN_CROWNS - p.crowns}개 더 모아요` }); await X.wait(2); X.cheer(i, false); }
    if (a.hive?.length) { say('벌집을 건드렸어요. 가까이 있던 고양이는 1칸 아래로'); X.follow(null); X.frame([X.C[i].pos, ...a.hive.map((h) => X.C[ix(h.kind)].pos)], { min: 7 }); await X.wait(1.2); await Promise.all(a.hive.map((h) => X.hop(ix(h.kind), h.to))); await X.wait(0.6); }
    if (a.box && S.phase !== 'over') await openBox(k, `${pn(k)} 상자 칸`);
    if (a.duel && S.phase !== 'over') await duel(a.duel);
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
    close() { dead = true; X.dispose(); for (const id of ['bcards', 'bpins', 'bmarks', 'bround', 'bdie', 'bduel', 'bitem']) $(id).innerHTML = ''; for (const id of ['bdie', 'bduel', 'bitem']) $(id).classList.remove('on'); say(''); },
  };
}
