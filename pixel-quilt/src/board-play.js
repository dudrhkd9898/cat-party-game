// 섬 말판 한 판의 진행 (2026-12-22): 등수(미니게임: 지금은 군고구마만 이음, 자리가 비면 컴퓨터 고양이로 채우고 등수는 사람끼리) → 꼴찌 상자 → 라운드 사건(짝수 라운드) → 1등부터 아이템 → 주사위·칸 고르기(휴대폰 pad-step.js, 갈림길도 여기서 함께 고름) → 이동·추락 → 왕관·상자·벌집·레버·종·대결 → 제단.
// 규칙은 game/island-rules.js, 보이는 것은 board-scene.js, 휴대폰 화면은 pad-view.js. 아직 안 이은 것: 나머지 미니게임(GAMES 의 run 이 없는 것). 상자와 레버는 휴대폰에서 직접 만짐(pad-things.js). 대결·사건 화면은 글과 단순한 모양뿐(비주얼 단계에서 꾸밈).
import { sfx, loop, music, readySfx } from './sfx.js';
import { makeIslandRoute, createIslandGame, BRIDGE, BRIDGE_NAME, BRIDGE_SAY, LAYOUTS, WIN_CROWNS, ITEMS } from './game/island-rules.js';
import { buildScene } from './board-scene.js';
import { mix } from './pad-view.js';
import { createHp, spin, HP_CSS, svg, HEART, CROWN } from './hp-bar.js';
import { en } from './en-glyph.js';
import { createMinis, GAMES, FORM, shot } from './board-mini.js';
import { createMap } from './board-map.js';
import { createFx, TIPS } from './board-fx.js';
import { bigText } from './big-text.js';
import { icon, ITEM_ICON } from './mini-icons.js';
import { BRIDGE_PIC } from './pad-things.js';

const FACE = { 1: [0, 0], 2: [0, -90], 3: [-90, 0], 4: [90, 0], 5: [0, 90], 6: [0, 180] };   // 그 눈이 앞에 오는 회전(x, y)
const BOX_SHAKES = 10, DUEL_T = 5;   // 상자를 여는 흔들기 횟수(다 채우고 멈추면 열림) · 힘겨루기 시간(초)
const ROCK_T = 1, ROCK_SLACK = 0.3;   // 낙석을 피하는 시간(초) + 휴대폰 신호가 오는 동안 봐주는 시간
const EVENT = { tide: ['밀물', '맨 아래 고양이가 2칸 위로', 'wave'], wind: ['밤바람', '맨 위 고양이가 1칸 아래로', 'wind'], crow: ['까마귀', '왕관이 가장 많은 고양이의 왕관 1개를 다른 칸으로', 'crow'], rock: ['낙석', '1초 안에 휴대폰을 흔들어 피하기', 'rock'] };
const josa = (w, a, b) => ((w.charCodeAt(w.length - 1) - 44032) % 28 ? a : b);

/** net = {linked(slot), send(slot, view)} · cats = [{slot, name, color, doll}] · clock = 초. 반환 {draw, resize, act(slot, m), done: Promise(이긴 slot), view(slot)} */
export async function startBoard({ renderer, tv, length, layout, luck, cats, net, clock, seed, bot = () => false, rig, fabrics, speed = 1, mini = true, intro = null, only = 0, tryAll = false, saved = null, keep = null }) {
  const $ = (id) => tv.querySelector('#' + id); if (saved) ({ layout, luck, seed } = saved);
  layout ??= Math.floor(Math.random() * LAYOUTS); luck ??= Math.random() < 0.5 ? 'L' : 'R'; seed ??= (Math.random() * 1e9) | 0;
  const route = makeIslandRoute({ length, layout, luck }), keys = cats.map((c) => 'p' + c.slot), g = createIslandGame(route, keys, { seed }), S = g.S, N = route.nodes;
  const X = await buildScene(renderer, tv, route, cats, clock), ix = (k) => keys.indexOf(k), cat = (k) => cats[ix(k)], P = (k) => g.P(k), pn = (k) => `${cat(k).slot + 1}P ${cat(k).name}`;
  X.brew(S.fog); if (saved) { g.load(saved.g); for (const id of saved.gifts) X.set.gift(id, route.edges.find((e) => e.to === +id && S.how[e.i] === 'gift')?.from); }      // 이어 하기: 구름은 처음 모양으로 만든 뒤 걷고, 나와 있던 밧줄과 다리도 다시
  let tried = 0;      // 모두 해 보기에서 해 본 게임 수
  for (const id of S.crownsLeft) X.addCrown(id); X.setFog(S.fog); tv.classList.toggle('only', !!only);
  keys.forEach((k, i) => X.place(i, g.P(k).pos));
  const map = createMap($('bmap'), X, route, cats);

  // ───────── TV 글 ─────────
  const mugs = X.mugs(); cats.forEach((c, i) => { c.mug = mugs[i]; });      // 이름표·차례 띠·미니게임 결과에 쓰는 얼굴 사진
  if (!document.getElementById('hpcss')) document.head.append(Object.assign(document.createElement('style'), { id: 'hpcss', textContent: HP_CSS }));
  const cards = keys.map((k, i) => { const e = document.createElement('div'); e.className = 'bcard'; e.innerHTML = `<div class="ci"></div><span class="mug"><img alt="" src="${mugs[i]}">${icon('nophone')}</span>`; e.style.setProperty('--c', cats[i].color); e.style.setProperty('--n', i); $('bcards').append(e); return e; });
  const had = [], spring = { duration: 620, easing: 'cubic-bezier(.3, .7, .4, 1)' }; let roundWas = 0;      // 이름표에서 바뀐 것만 움직이게: 전의 체력·왕관·그림
  let turnOf = null, guide = !!saved?.guide; const fx = createFx($('board'), X, cards, clock), told = new Set(saved?.told), big = (text, o) => bigText($('board'), text, o);
  /** 안내를 켰으면, 처음 만난 것을 한 번만 알려 줌 */
  async function tip(key) {
    if (!guide || told.has(key)) return; told.add(key); const e = $('bsay'), was = e.classList.contains('on'), id = ++askId, sent = new Set(), t0 = clock(); e.classList.remove('on'); note = { id, ok: false }; let slot = null;
    while (!note.ok) {      // 1P(이어진 가장 앞 자리)가 휴대폰을 누를 때까지. 그 사람이 끊기면 다음 자리가 누름
      const c = cats.find((q) => net.linked(q.slot)); if (c && c.slot !== slot) { slot = c.slot; sent.add(slot); fx.tip(key, `${slot + 1}P`); net.send(slot, { guide: id, head: TIPS[key][1] }); }
      if (bot(slot) && clock() - t0 > 3) break; await X.wait(0.1);
    }
    note = null; for (const q of sent) net.send(q, { guide: 0 }); fx.tip(null); await X.wait(0.25); if (was) e.classList.add('on');
  }
  const bag = (p) => { const L = [...p.items.map((i) => icon(ITEM_ICON[i])), p.cushion && icon('cushion', 'st'), p.furball && icon('yarn', 'st'), p.rest && icon('box', 'st')].filter(Boolean); return L.length ? `<em>${L.join('')}</em>` : ''; };
  let bridgeOn = false;      // 돌다리 그림은 레버를 당길 때만(2026-12-27 사용자)
  function hud() {
    const order = S.order.length ? S.order : keys;
    const tops = cards.map((e) => e.offsetLeft);
    keys.forEach((k, i) => { const p = P(k), e = cards[i], w = had[i]; e.style.order = order.indexOf(k); if (k === turnOf && !e.classList.contains('on')) e.animate([{ scale: '1 1' }, { scale: '1.14 .82', offset: 0.35 }, { scale: '.95 1.1', offset: 0.65 }, { scale: '1 1' }], spring); e.classList.toggle('on', k === turnOf); const html = `<b><i class="pp">${mix(`${cat(k).slot + 1}P`)}</i>${mix(cat(k).name)}${bag(p)}</b><span class="st0">${only ? mix(`${p.stam}점`) : `${svg(HEART, 'h')}<small class="x">×</small>${mix(p.stam)}`}</span><span class="cr">${Array.from({ length: WIN_CROWNS }, (_, j) => svg(CROWN, j < p.crowns ? 'c on' : 'c')).join('')}</span>`; if (w?.html === html) return; e.firstChild.innerHTML = html; had[i] = { html, stam: p.stam, crowns: p.crowns }; if (!w) return;
      if (p.stam !== w.stam) e.querySelector('.st0').animate(p.stam > w.stam ? [{ scale: 1 }, { scale: 1.5, offset: 0.3 }, { scale: 0.92, offset: 0.65 }, { scale: 1 }] : [{ translate: '0' }, { translate: '-.5cqw', offset: 0.2 }, { translate: '.5cqw', offset: 0.45 }, { translate: '-.25cqw', offset: 0.7 }, { translate: '0' }], spring);
      e.querySelectorAll('svg.c').forEach((c, j) => { if ((j < p.crowns) !== (j < w.crowns)) c.animate(j < p.crowns ? [{ scale: 0, rotate: '-200deg' }, { scale: 2.1, rotate: '14deg', offset: 0.5 }, { scale: 0.9, rotate: '-6deg', offset: 0.75 }, { scale: 1, rotate: '0deg' }] : [{ scale: 1.6, rotate: '30deg' }, { scale: 1, rotate: '0deg' }], { ...spring, duration: 850 }); }); });
    cards.forEach((e, i) => { const d = tops[i] - e.offsetLeft; if (Math.abs(d) > e.offsetWidth / 2 && had[i]) e.animate([{ translate: `${d}px 0` }, { translate: '0 0' }], { duration: 520, easing: 'cubic-bezier(.3, 1.4, .5, 1)' }); });      // 순위가 바뀌면 자리로 미끄러져 감
    if (roundWas !== S.round) { if (roundWas) $('bround').animate([{ transform: 'perspective(40cqw) rotateX(0)' }, { transform: 'perspective(40cqw) rotateX(-360deg) scale(1.15)', offset: 0.7 }, { transform: 'perspective(40cqw) rotateX(-360deg)' }], { duration: 900, easing: 'ease-out' }); roundWas = S.round; }
    $('bround').innerHTML = only ? `<b>${mix(tryAll ? `${tried}/${GAMES.length}` : `${Math.min(S.round, only)}/${only}`)}</b>` : `<b>${mix(S.round)}라운드</b>${bridgeOn ? `<div role="img" aria-label="돌다리 ${BRIDGE_NAME[g.bridge()]}">${BRIDGE_PIC(g.bridge())}</div>` : ''}`; X.ring(turnOf == null ? null : ix(turnOf)); X.setFog(S.fog); X.setSigns(S.signs); map.set(S.fog, S.crownsLeft);
  }
  function say(text) { const e = $('bsay'); e.innerHTML = text ? mix(text) : ''; e.classList.remove('on'); if (text) { void e.offsetWidth; e.classList.add('on'); } }
  const die = $('bdie');
  const cube = `<div class="cube">${[1, 2, 3, 4, 5, 6].map((v) => `<div class="face f${v}">${en(String(v))}</div>`).join('')}</div>`;
  die.innerHTML = `<div class="dw">${cube}</div><div class="dw">${cube}</div>`;
  async function roll(vs) {
    vs.forEach((_, j) => { for (const [d, q] of [[0.1, 0.6], [0.45, 0.7], [0.95, 1]]) sfx('dice', { v: q, d: d + j * 0.07 }); });
    die.classList.add('on'); die.classList.toggle('two', vs.length > 1);
    vs.forEach((v, j) => { const c = die.children[j].firstChild, [x, y] = FACE[v]; c.style.transition = 'none'; c.style.transform = 'rotateX(-20deg) rotateY(30deg)'; void c.offsetWidth;
    c.style.transition = `transform 1.1s cubic-bezier(.2, .7, .25, 1)`; c.style.transform = `rotateX(${x + 720}deg) rotateY(${y + 1080}deg)`; }); await X.wait(1.25);
  }

  /** 휴대폰에서 던진 주사위가 TV 아래에서 튀어나와 제자리로 */
  async function dieIn(v) {
    const c = die.children[0].firstChild, [x, y] = FACE[v]; sfx('swish'); sfx('dice', { d: 0.58 }); die.classList.remove('two'); die.style.transition = 'none'; die.classList.add('on');
    c.style.transition = 'none'; c.style.transform = `rotateX(${x - 540}deg) rotateY(${y - 400}deg)`; void c.offsetWidth; c.style.transition = 'transform .85s cubic-bezier(.15, .75, .3, 1)'; c.style.transform = `rotateX(${x}deg) rotateY(${y}deg)`;
    die.animate([{ transform: 'translate(-40cqw, 95cqh) scale(1.5)', easing: 'cubic-bezier(.2, .7, .4, 1)' }, { transform: 'translate(-40cqw, 6cqh) scale(2.3)', offset: 0.45, easing: 'cubic-bezier(.6, 0, .4, 1)' }, { transform: 'translate(-40cqw, 14cqh) scale(2.2, 2.05)', offset: 0.62, easing: 'cubic-bezier(.5, 0, .2, 1)' }, { transform: 'none' }], { duration: 950 }); await X.wait(1.05); die.style.transition = '';
  }
  // 차례인 고양이의 이름표에 붙는 하트와 쓸 체력(휴대폰과 같은 그림). 고르기 시작할 때 붙이고 이동이 끝나면 뗌
  const hpEl = document.createElement('div'); hpEl.id = 'bhp'; let hpOn = null, hpT = clock();
  const hp = createHp(hpEl, { room: () => tv.clientWidth * 0.185 });
  function hpShow(k, st = k == null ? 0 : P(k).stam) {
    if (hpOn != null) cards[hpOn].classList.remove('step'); hpEl.remove(); hpOn = k == null ? null : ix(k); if (k == null) return;
    const w = tv.clientWidth * 0.142; cards[hpOn].classList.add('step'); cards[hpOn].append(hpEl); hp.set(st); hp.size(Math.min(tv.clientWidth * 0.022, (w - 16) / Math.max(1, st)), tv.clientWidth * 0.02);
  }

  // ───────── 휴대폰 ─────────
  const views = {}; let askId = Date.now() % 1e9 | 0, pending = null, fight = null, lesson = null, note = null;
  /** 모두에게 지금 상태를. ask 중인 휴대폰은 질문이 남아 있음 */
  function tell(head, sub = '') { for (const c of cats) if (!pending || pending.slot !== c.slot) push(c.slot, { head, sub }); }
  function push(slot, v) { const p = P('p' + slot), c = cat('p' + slot); views[slot] = { id: 0, slot, name: c.name, color: c.color, stam: p.stam, crowns: `${p.crowns}/${WIN_CROWNS}`, ...(only && { pts: p.stam }), ...v }; net.send(slot, views[slot]); }
  /** 한 휴대폰에 묻고 기다림. 끊긴 사람을 기다리는 것은 tv-menu.js 가 하고, 빼고 하기로 한 자리(net.out)만 auto() 로 대신함 */
  function ask(k, v, auto, onSel) {
    const slot = cat(k).slot;
    return new Promise((ok) => { const id = ++askId; pending = { slot, id, opts: v.opts || [], need: v.need, walk: v.walk, onSel, off: null, t0: clock(), auto, ok: (a) => { pending = null; ok(a); } }; const { walk, ...w } = v; push(slot, w.step ? { ...w, step: { ...w.step, id } } : { ...w, id }); });
  }
  function act(slot, m) {
    if (m.t === 're') { const i = ix('p' + slot); if (i >= 0 && Number.isInteger(m.v) && m.v >= 0 && m.v < 4 && !minis.now) fx.react(i, m.v, cats[i].color); return; }
    if (note && m.id === note.id) { note.ok = true; return; }
    if (lesson && m.id === lesson.id) { if (lesson.left.has(slot) && lesson.hear(slot, m)) lesson.left.delete(slot); return; }
    if (minis.now && m.id === minis.now.id) { minis.now.on(slot, m); return; }
    if (m.t === 'shk') {
      const n = +m.n || 0; if (fight && m.id === fight.id && slot in fight.n) { fight.n[slot] = Math.min(n, (clock() - fight.t0) * 14); return; }   // 1초에 14번까지만 셈
      if (pending && pending.slot === slot && m.id === pending.id) { pending.onSel?.(n); if (pending.need && n >= pending.need) pending.ok(true); } return;
    }
    if (pending?.walk && pending.slot === slot && m.id === pending.id) { const L = pending.walk(m.path); if (!L) return; views[slot].step.rolled = true; if (m.t === 'sel') pending.onSel?.(L); else if (m.t === 'act') pending.ok(L); return; }
    if (!pending || pending.slot !== slot || m.id !== pending.id || !pending.opts.some((o) => o.v === m.v && !o.off)) return;
    if (m.t === 'sel') { views[slot].sel = m.v; pending.onSel?.(m.v); } else if (m.t === 'act') pending.ok(m.v);
  }
  function watch() {
    if (!pending) return; const t = clock(), slot = pending.slot;
    if (bot(slot) || net.out?.(slot)) { if (t - pending.t0 > 1) pending.ok(pending.auto()); return; }
    if (!over || net.linked(slot)) pending.off = null; else if (t - (pending.off ??= t) > 5) pending.ok(pending.auto());      // 엔딩에서는 게임을 세우지 않고 5초만
  }

  // ───────── 이동할 칸 살펴보기 ─────────
  /** 체력을 보여 줘도 되는 칸인지: 밟혔거나 돋보기로 본 칸, 숨은 값이 없는 덩굴·돌다리·쉼터·왕좌 앞. 나머지는 '?' (2026-12-22 사용자 결정) */
  const sure = (c) => c.known || c.vine || !!c.bridge || c.shelf || c.front;
  /** 갈 수 있는 길 나무. 휴대폰으로 보내므로 모르는 칸의 체력(cost)은 null: 진짜 값도 겉보기 값도 넣지 않는다.
   *  구름 속 칸부터 그 뒤는 모두 같은 구름(fog): 왕관·체력·덩굴·다리·몇 칸 뒤에 쉼터가 있는지까지 가려서 어느 길인지 짐작할 수 없게 한다. cloud 는 TV 에만 쓰므로 보내기 전에 뺌 */
  function paths(list = g.lookahead(), veil = null, px = +X.stand(g.cur().pos).x.toFixed(2)) {
    return (veil ? list.filter((c) => !c.vine && !c.bridge) : list).map((c) => {
      const v = veil || (c.fog ? { at: c.to, x: px, key: '' } : null), w = v && { ...v, key: `${v.key}-${c.edge}` }, x = v ? v.x : +X.stand(c.to).x.toFixed(2);
      return { id: v ? 'f' + w.key : c.to, e: c.edge, i: c.i, x, steps: c.steps, cost: !v && sure(c) ? c.cost : null, lo: S.fx.claw ? 0 : 1, hi: S.fx.claw ? 3 : 4, crown: !v && !!c.crown, ...(v ? { fog: true, cloud: v.at } : {}), next: paths(c.next, w, x) };
    });
  }
  const forPad = (list) => list.map(({ cloud, next, ...c }) => ({ ...c, next: forPad(next) }));
  /** 휴대폰이 보낸 길(e 의 목록)을 나무에서 따라감. 없는 길이면 null */
  const walkOf = (tree) => (path) => { if (!Array.isArray(path) || !path.length) return null; const L = []; let at = tree; for (const e of path) { const c = at.find((q) => q.e === e); if (!c) return null; L.push(c); at = c.next; } return L; };
  const far = (L) => L.reduce((a, c) => a + c.steps, 0), all = (tree, up = []) => tree.flatMap((c) => { const L = [...up, c]; return [L, ...all(c.next, L)]; });
  /** 휴대폰이 끊겼을 때 대신 고를 길: 모르는 칸을 2로 어림해 체력이 되는 가장 먼 길 */
  function autoWalk(tree, stam) { const A = all(tree).map((L) => ({ L, n: far(L), s: L.reduce((a, c) => a + (c.cost ?? 2), 0) })), ok = A.filter((a) => a.s <= stam); return (ok.length ? ok.sort((a, b) => b.n - a.n || a.s - b.s) : A.sort((a, b) => a.s - b.s))[0].L; }
  /** 고른 길을 원판으로(route-mark.js): 보이는 칸까지, 구름 속이면 구름 덩어리까지 */
  function trail(i, L) { const vis = []; let n = 0, end = null; for (const c of L) { n += c.steps; if (c.fog) { end = { at: X.cloudAt(c.cloud), n: far(L) }; break; } vis.push({ id: c.id, n }); } X.path(i, vis, end); }
  /** 고른 길: 원판과 숫자 + 칸마다 드는 체력. 안 고른 칸의 표는 안 보임(2026-12-27: 고른 것이 눈에 띄게) */
  function showWalk(L, i = ix(turnOf)) {
    const m = new Map(), end = L.at(-1); trail(i, L); for (const c of L) if (!c.fog) m.set(c.id, { id: c.id, text: c.cost ?? '?', on: true, low: true });
    if (end?.fog) m.set('cloud', { id: 'cloud', text: '?', on: true, at: X.cloudAt(end.cloud) }); X.showMarks([...m.values()]);      // 구름 속이면 칸이 아니라 구름 덩어리 위에
  }

  // ───────── 상자와 아이템 ─────────
  const head = (k, h, sub = '', got) => push(cat(k).slot, { head: h, sub, got });   // got = 막 연 상자·막 돌린 레버의 결과: 그 물건 화면 위에 띄움
  const look = (...ks) => { X.follow(null); X.frame(ks.map((q) => X.C[ix(q)].pos), { min: 6.5 }); };
  /** 상자 → 연 아이템 카드. 평소에는 오른쪽(고양이를 안 가리게), mid = 가운데 크게(룰렛), img = 그림. null = 닫음 */
  function card(name, desc = '', pic = '', { mid = false, img = '' } = {}) { const e = $('bitem'); e.classList.toggle('on', name != null); if (name == null) return; e.classList.toggle('mid', mid); e.classList.toggle('shot', !!img); e.innerHTML = `${img ? `<img alt="" src="${img}">` : pic && icon(pic)}<b>${mix(name)}</b><span>${mix(desc)}</span>`; }
  async function openBox(k, why) {
    look(k); await tip('box'); say(why); card('상자', '흔들어서 여는 중', 'box'); tell(`${pn(k)} 상자`, 'TV를 봐 주세요'); const e = $('bitem');
    await ask(k, { box: { need: BOX_SHAKES }, opts: [{ v: 'open' }] }, () => true, (n) => { e.style.setProperty('--r', `${n % 2 ? 5 : -5}deg`); });
    sfx('box-open'); X.feel(ix(k), 'joy', 2.4); await X.wait(0.5); e.style.setProperty('--r', '0deg'); const r = g.giveBox(k), it = ITEMS[r.item]; card(it.name, it.desc, ITEM_ICON[r.item]); say(''); hud();
    head(k, it.name, r.full ? '가방이 꽉 차서 버렸어요' : it.desc, true); await X.wait(2);
    if (r.full) { say('가방이 꽉 차서 버렸어요'); await X.wait(1.4); }
    if (r.needTarget) {
      const T = g.targets(k, 'cucumber'); if (T.length) { card(null); const v = await who(k, '오이를 누구 앞에 숨길까요?', '나만 빼고 누구든 밟으면 놀라서 떨어져요', '여기 숨기기', T, false, true); const at = g.placeCucumber(v, k); say(at.length ? `${pn(k)}${josa(cat(k).name, '이', '가')} 어딘가에 오이를 숨겼어요` : '숨길 칸이 없어요'); await X.wait(2); }
      else { say('오이를 숨길 고양이가 없어요'); await X.wait(1.4); }
    }
    card(null); hud(); if (!it.now) await tip('item');
  }
  /** 고양이 고르기: 고르는 대로 TV 가 그 고양이를 비춤(secret 이면 안 비춤: 오이는 밟기 전에 TV 에 안 나타냄). back = 안 쓰기 단추 */
  async function who(k, h, sub, go, T, back = false, secret = false) {
    const opts = T.map((q) => ({ v: q, b: pn(q), s: `체력 ${P(q).stam} 왕관 ${P(q).crowns}` })); if (back) opts.push({ v: 'back', b: '안 쓰기' });
    return ask(k, { head: h, sub, opts, pick: true, go }, () => T[Math.floor(Math.random() * T.length)], (v) => { if (v !== 'back' && !secret) look(v); });
  }
  /** 주사위를 굴리기 전: 가방의 아이템을 쓰거나 굴리기. canRoll = 이번에 움직일 수 있는지 */
  async function items(k, canRoll) {
    const p = P(k), i = ix(k);
    while (S.phase === 'items') {
      if (!p.items.length) return;   // 쓸 아이템이 없으면 바로 주사위(휴대폰에서 직접 굴림)
      const main = canRoll ? { v: 'roll', b: '주사위 굴리러 가기', main: true } : { v: 'roll', b: '차례 마치기', main: true };
      const opts = p.items.map((it, j) => { const none = ITEMS[it].target && !g.targets(k, it).length; return { v: j, i: ITEM_ICON[it], b: ITEMS[it].name, s: none ? '지금은 쓸 고양이가 없어요' : ITEMS[it].desc, off: none }; });
      const v = await ask(k, { head: '내 차례', sub: p.items.length ? '아이템을 쓰거나 바로 굴려요' : '', opts: [...opts, main] }, () => { const can = bot(cat(k).slot) && Math.random() < 0.6 ? opts.filter((o) => !o.off) : []; return can.length ? can[0].v : 'roll'; });
      if (v === 'roll') return;
      const item = p.items[v], it = ITEMS[item]; let to;
      if (it.target) { to = await who(k, `${it.name}, 누구에게?`, it.desc, '쓰기', g.targets(k, item), true); if (to === 'back') { look(k); continue; } }
      else if (await ask(k, { head: it.name, sub: it.desc, opts: [{ v: 'use', b: '쓰기', main: true }, { v: 'back', b: '안 쓰기' }] }, () => 'use') === 'back') continue;
      const before = X.C[i].pos.clone(), r = g.useItem(v, to); sfx('get'); hud(); head(k, it.name, 'TV를 봐 주세요'); card(it.name, it.desc, ITEM_ICON[item]); say(to ? `${pn(k)}, ${pn(to)}에게 ${it.name}` : `${pn(k)} ${it.name}`);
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
    for (const k of [a, b]) head(k, '곧 힘겨루기', '휴대폰을 꽉 잡아요'); await X.wait(1.2); await tip('duel');
    if (why === 'punch') await X.hop(i, at, { high: 1 });
    X.frame([X.stand(at).add({ x: 0, y: 0.42, z: 0 })], { min: 6.2 }); const cloud = X.brawl(i, j, at), id = ++askId; fight = { id, t0: clock(), n: { [sa]: 0, [sb]: 0 } };
    for (const k of [a, b]) push(cat(k).slot, { id, head: '힘겨루기', sub: `${pn(k === a ? b : a)}보다 많이`, shake: '마구 흔들기' });
    music('potato'); sfx('go'); say(''); { const side = (q, c) => `<span class="side ${c}" style="--c:${cat(q).color}"><svg aria-hidden="true">${[0, 1, 2].map((n) => `<rect class="g${n}" pathLength="100"/>`).join('')}</svg></span>`, tag = (q, c) => `<b class="${c}" style="--c:${cat(q).color}">${mix(pn(q))}</b>`; e.innerHTML = `${tag(a, 'a')}<div class="bar">${side(a, 'a')}${side(b, 'b')}<span class="hit"><span class="o"></span><span class="s"></span><span class="l"></span>${[0, 1, 2, 3, 4, 5].map((n) => `<i style="--n:${n}"></i>`).join('')}</span></div>${tag(b, 'b')}<em></em>`; } tv.classList.add('dueling'); e.classList.add('on');
    const pace = { [sa]: 5 + Math.random() * 3, [sb]: 5 + Math.random() * 3 }, [bar, sec] = [e.querySelector('.bar'), e.querySelector('em')], seen = [0, 0]; let left = -1, top = null;
    await X.run(DUEL_T, (u, s) => { [sa, sb].forEach((q, side) => { if (bot(q) || !net.linked(q)) fight.n[q] = s * pace[q]; const c = Math.floor(fight.n[q]); if (c > seen[side]) { seen[side] = c; cloud.hit(side); } });      // 흔들 때마다 그 고양이의 팔다리가 구름 밖으로
      const na = fight.n[sa], nb = fight.n[sb], share = (na + 3) / (na + nb + 6); bar.style.setProperty('--p', `${(share * 100).toFixed(1)}%`); cloud.lean(share); const lead = share > 0.507 ? 'a' : share < 0.493 ? 'b' : top; if (lead !== top) { top = lead; for (const c of ['a', 'b']) for (const q of e.querySelectorAll(`.${c}`)) { q.classList.toggle('win', c === lead); q.classList.toggle('lose', c !== lead); } } const l = Math.ceil(DUEL_T - s); if (l !== left) { left = l; if (l > 0) sfx(l % 2 ? 'tick1' : 'tick2'); sec.innerHTML = mix(Math.max(0, l)); } });
    const na = fight.n[sa], nb = fight.n[sb], win = na === nb ? (Math.random() < 0.5 ? a : b) : na > nb ? a : b, lose = win === a ? b : a; fight = null; e.classList.remove('on'); tv.classList.remove('dueling'); music('board'); await cloud.end();
    const r = g.duelResult(win, lose); say(`${pn(win)} 이겼어요`); head(win, '이겼어요', r.stole ? '왕관 1개를 빼앗았어요' : ''); head(lose, '졌어요', r.stole ? '왕관 1개를 빼앗겼어요' : '');
    const w = ix(win), l = ix(lose), low = P(lose).pos, back = [];
    back.push(X.fall(l, at, low, { hang: 0, how: 'fling' })); const away = win === a && why === 'punch', won = X.proud(w, away ? at : P(win).pos === route.top ? route.front : P(win).pos); back.push(away ? won.then(() => X.hop(w, home, { high: 1 })) : won);
    await X.wait(0.5); X.frame([X.stand(at).add({ x: 0, y: 0.5, z: 0 }), X.stand(low)], { min: 6.5 }); await Promise.all(back); hud();      // 터지는 모습을 잠깐 보여 준 뒤 떨어지는 쪽으로
    if (r.stole) { X.feel(w, 'smug', 3); say(`${pn(win)}, 왕관 1개를 빼앗았어요`); await X.wait(1.6); } await X.wait(0.6);
  }

  // ───────── 미니게임(board-mini.js) ─────────
  const minis = createMinis({ g, cats, keys, net, bot, clock, speed, seed, rig, fabrics, tv, host: $('mini'), load: $('bload'), push, tell, say, card, wait: (t) => X.wait(t), pn, newId: () => ++askId, memo: saved?.minis });
  /** TV 를 새로고침해도 이어 가게 지금 자리를 적어 둠(2026-12-26 사용자): 라운드·사건·차례가 시작될 때, 미니게임을 고른 뒤, 미니게임이 끝난 뒤. more = {what 고른 미니게임 · after 아직 안 연 상자 · only 미니게임만의 순서 · fresh 아직 시작 전} */
  const save = (more) => { if (keep && !dead) keep({ layout, luck, seed, g: g.dump(), gifts: Object.keys(X.set.gifts), guide, told: [...told], minis: minis.memo, ...more }); };
  // ───────── 진행 ─────────
  /** 미니게임 하나. 제비뽑기로 넘어가지 않음(2026-12-26 사용자): 못 불러오면 다섯 번까지 다시, 그래도 안 되면 1P(이어진 가장 앞 자리)에게 물음. 하다가 멎었으면 바로 물음. 반환 undefined = 다른 게임 하기 */
  async function runMini(what) {
    for (let n = 1; !dead; n++) try { return await minis.play(what); } catch (e) {
      if (e.quit) { minis.drop(); return; }      // 모두 해 보기: 휴대폰의 멈춤 화면에서 '다른 게임 고르기'
      console.error('미니게임이 멎음', what.game.v, e); if (dead) return; const late = minis.begun; minis.drop(); if (!late && n < 5) { say('게임을 다시 불러오는 중'); await X.wait(1 + n); say(''); continue; }
      const k = keys.find((q) => net.linked(cat(q).slot)) || keys[0], head = late ? '게임이 멈췄어요' : '게임을 못 불러왔어요'; tell(head, `${pn(k)}${josa(cat(k).name, '이', '가')} 고르는 중`); say(`${head}. ${pn(k)}${josa(cat(k).name, '이', '가')} 고르는 중`);
      const v = await ask(k, { head, opts: [{ v: 'again', b: late ? '이 게임 다시 하기' : '다시 불러오기', main: true }, { v: 'other', b: '다른 게임 하기' }] }, () => 'other'); say(''); if (v === 'other') return; n = 0;
    }
  }
  /** old = 이어 하기: 새로고침하기 전에 하던 미니게임 */
  async function ranks(old) {
    turnOf = null; X.follow(null); if (S.round > 1) look(g.boardRank()[0]); else X.overview(); hud(); tell(`${S.round}라운드`, 'TV를 봐 주세요'); sfx('swish'); say(''); big(`${S.round}라운드`, { ms: 1300, low: true }); await X.wait(1.7);
    const { chooser, noTeam } = g.minigameInfo(); S.game = null;
    if (chooser && !old) {
      say(`종을 친 ${pn(chooser)}${josa(cat(chooser).name, '이', '가')} 미니게임을 골라요`);
      const T = GAMES.filter((m) => !m.king && !(m.team && noTeam)); S.game = await ask(chooser, { head: '이번 미니게임을 골라요', sub: noTeam ? '왕좌 앞에 고양이가 있어서 2대2는 없어요' : '', opts: T.map((m) => ({ v: m.v, b: m.b, s: FORM(m), img: shot(m.v) })), pick: true, go: '이걸로' }, () => T[Math.floor(Math.random() * T.length)].v); say('');
    }
    let R; if (mini) { const what = old ? { game: GAMES.find((m) => m.v === old.v), king: old.king } : S.game ? { game: GAMES.find((m) => m.v === S.game) } : null, not = new Set(); let w = what; while (!R) { w ??= await minis.choose(mini === true || not.size ? null : mini, not); if (w.king) g.kingUsed(); save({ what: { v: w.game.v, king: w.king } }); R = await runMini(w); if (dead) return; not.add(w.game.v); w = null; } }
    const lot = !R; if (lot) { const order = [...keys]; for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; } R = { order }; }   // mini=0(시험용)일 때만: 제비뽑기
    const what = lot ? '제비뽑기 ' : '', r = g.setRanks(R.order, { stam: R.stam }), after = { frontCrown: r.frontCrown, lastBox: r.lastBox, bonus: R.bonus }; save({ after }); hud(); say(R.won ? R.title : `${what}1등 ${pn(R.order[0])}`);
    for (const c of cats) { const k = 'p' + c.slot; push(c.slot, { head: R.won ? (R.won.includes(k) ? '이겼어요' : '졌어요') : `${what}${P(k).rank}등`, sub: `이번 라운드 체력은 ${P(k).stam}이에요` }); }
    await X.wait(2.2); await gifts(after);
  }
  /** 미니게임이 끝난 뒤 받는 것: 왕좌 앞 왕관, 상자들 */
  async function gifts(r) {
    if (r.frontCrown) { say(`왕좌 앞에 고양이가 있어서 ${pn(r.frontCrown)}${josa(cat(r.frontCrown).name, '이', '가')} 왕관을 받아요`); hud(); const w = P(r.frontCrown); await X.wait(1.4); if (S.phase !== 'over' && N[w.pos].kind === 'front') await lockShow(ix(w.kind), w.crowns, { slot: cat(w.kind).slot }); }
    if (S.phase !== 'over' && r.bonus) await openBox(r.bonus, `가장 많이 찾은 ${pn(r.bonus)}에게 상자`);
    if (S.phase !== 'over') sfx('last'); if (S.phase !== 'over') await openBox(r.lastBox, `꼴찌 ${pn(r.lastBox)}에게 상자`);
  }
  // ───────── 라운드 사건: 룰렛 → 사건 하나 ─────────
  async function event() {
    const ev = g.rollEvent(), [name, desc, pic] = EVENT[ev.type], k = ev.target, all = Object.values(EVENT), stop = Object.keys(EVENT).indexOf(ev.type) + 12;
    turnOf = null; hud(); X.follow(null); await tip('event'); say('라운드 사건'); tell('라운드 사건', 'TV를 봐 주세요');
    for (let i = 0; i <= stop; i++) { sfx(i === stop ? 'wheel-stop' : 'wheel-tick'); card(all[i % 4][0], '무슨 일이 생길까요?', all[i % 4][2], { mid: true }); await X.wait(0.07 + 0.02 * i * (i / stop)); }
    card(name, desc, pic, { mid: true }); say(''); await X.wait(1.8); card(null);
    if (!k) { g.applyEvent(); say({ crow: '왕관을 가진 고양이가 없어서 그냥 지나갔어요', rock: '발판에 선 고양이가 없어서 그냥 지나갔어요' }[ev.type] || '아무 일도 없었어요'); await X.wait(1.8); return; }
    const i = ix(k), slot = cat(k).slot, from = P(k).pos;
    if (ev.type === 'rock') {
      X.frame([X.C[i].pos], { min: 7 }); say('돌이 떨어져요'); tell('돌이 떨어져요', '휴대폰을 꽉 잡아요'); await X.wait(1 + Math.random() * 1.5);
      say(`${pn(k)} 피해요`); const sub = bot(slot) || !net.linked(slot); let ok = false, id = 0;
      if (sub) ok = Math.random() < 0.5; else { ask(k, { head: '피해요', sub: '지금 흔들어요', shake: '흔들기', need: 1 }, () => false).then((v) => { ok = v; }); id = askId; }
      ok = await X.rock(i, ROCK_T + ROCK_SLACK, () => ok); if (pending?.id === id) pending.ok(false);
      const r = g.applyEvent({ dodged: ok }); hud();
      if (ok) { say(`${pn(k)} 피했어요`); head(k, '피했어요'); await X.wait(1.4); return; }
      say(`${pn(k)}${josa(cat(k).name, '은', '는')} 돌에 맞았어요`); head(k, '돌에 맞았어요', r.cushion ? '쿠션 덕분에 1칸만 떨어졌어요' : '쉼터로 떨어졌어요');
      X.frame([X.stand(from), X.stand(r.to)], { min: 7 }); await X.fall(i, from, r.to, { hang: null }); await X.wait(0.4); return;
    }
    const r = g.applyEvent(); look(k); await X.wait(0.9);
    if (ev.type === 'crow') {
      hud(); sfx('swish'); say(`까마귀가 ${pn(k)} 왕관을 물어 갔어요`); head(k, '왕관 1개를 빼앗겼어요', '까마귀가 떨어뜨린 칸에 먼저 멈추면 가져요'); X.puff(X.C[i].pos); X.feel(i, 'sad', 3); await X.wait(1.4);
      X.frame([X.stand(r.dropAt)], { min: 8 }); await X.wait(0.7); X.addCrown(r.dropAt); sfx('appear-up'); X.puff(X.stand(r.dropAt)); say('왕관이 여기 떨어졌어요'); await X.wait(2); return;
    }
    if (r.to === from) { say(`${pn(k)}${josa(cat(k).name, '은', '는')} 그대로예요`); await X.wait(1.6); return; }
    const up = ev.type === 'tide'; sfx(up ? 'splash' : 'swish'); say(up ? `물이 차서 ${pn(k)}${josa(cat(k).name, '이', '가')} 위로 떠올라요` : `바람에 ${pn(k)}${josa(cat(k).name, '이', '가')} 밀려나요`); head(k, up ? '위로 떠올랐어요' : '1칸 밀려났어요');
    X.frame([X.stand(from), X.stand(r.to)], { min: 7 }); await X.wait(0.6); await X.hop(i, r.to, { high: up ? 1 : 0.15 }); await X.wait(1);
  }
  /** 레버 칸: 돌다리를 어떻게 돌릴지 고름. 고르는 대로 TV 가 다리에서 갈 수 있는 칸을 보여 줌 */
  async function lever(k, now) {
    const Bs = N.filter((n) => n.kind === 'bridge'), ends = (s) => route.edges.filter((e) => e.bridge === s), show = (s) => X.showMarks(ends(s).map((e) => ({ id: e.to, text: e.cost, on: true })));
    await tip('lever'); bridgeOn = true; hud(); X.follow(null); X.frame([...Bs.map((n) => X.stand(n.id)), ...[...ends('cross'), ...ends('short')].map((e) => X.stand(e.to))], { min: 8 }); say(`${pn(k)}${josa(cat(k).name, '이', '가')} 돌다리를 돌려요`);
    const v = await ask(k, { lever: { now, opts: BRIDGE.map((s) => ({ v: s, b: BRIDGE_NAME[s] })) }, opts: BRIDGE.map((s) => ({ v: s })) }, () => BRIDGE[Math.floor(Math.random() * BRIDGE.length)], show);
    g.setLever(v); show(v); hud(); say(`돌다리 ${BRIDGE_NAME[v]}`); head(k, `돌다리 ${BRIDGE_NAME[v]}`, BRIDGE_SAY[v], true); await X.wait(1.8); bridgeOn = false; hud(); X.showMarks([]);
  }
  async function turn() {
    const p = g.cur(), k = p.kind, i = ix(k); turnOf = k; hud();
    const s = g.startTurn(); if (s.win) return;
    sfx('turn'); say(''); fx.turn(`${cat(k).name} 차례`, cat(k).color, cat(k).mug); X.follow(null); X.frame([X.C[i].pos], { min: 7.5 }); tell(`${pn(k)} 차례`, 'TV를 봐 주세요');
    if (s.skip) { say(`${pn(k)} 이번 차례는 쉬어요`); head(k, '쉬는 차례', '빈 상자 속에서 쉬는 중'); hud(); await X.wait(2); return; }
    if (s.furball) { say(`털뭉치를 맞아서 체력 -${s.furball}`); hud(); await X.wait(1.4); }
    await items(k, canGo(p)); if (S.phase === 'over') return;
    const st = g.endItems();
    if (st !== 'roll') { const w = st === 'waiting'; say(w ? `${pn(k)}${josa(cat(k).name, '은', '는')} 왕좌 앞에서 기다려요` : '돌다리가 막혀서 못 움직여요'); head(k, w ? '왕좌 앞에서 기다리는 중' : '돌다리가 막혔어요', w ? `왕관 ${WIN_CROWNS}개를 모으면 왕좌에 올라요` : '이번 차례는 쉬어요'); await X.wait(2); return; }
    const d = g.roll(); let n = d[0], rolled = false; say('');
    if (S.phase === 'pickDice') { rolled = true; head(k, '데굴데굴', '주사위 두 개'); await roll(d); say(`${pn(k)} 주사위 고르는 중`); n = d[0] === d[1] ? d[0] : await ask(k, { head: '어느 주사위로 할까요?', opts: d.map((x) => ({ v: x, b: String(x) })), pick: true, go: '이걸로' }, () => Math.max(...d)); g.pickDice(n); die.classList.remove('on'); }
    // 주사위를 굴리고 몇 칸, 어느 길로 갈지: 휴대폰에서 한 번에 고름(갈림길도 여기서 정함)
    const tree = paths(); let L = [], shown = false, auto = false;
    if (tree.length) {
      if (guide && !told.has('dice')) await tip('dice'); else if (tree.some((c) => c.fog) || all(tree).some((L) => L.at(-1).fog)) await tip('fork'); if (g.lookahead().some((c) => c.vine)) await tip('vine');
      const see = (q) => (q.at(-1).fog ? X.cloudAt(q.at(-1).cloud) : X.stand(q.at(-1).id)), deep = Math.max(...all(tree).map(far)); for (let m = deep; m >= 1; m--) if (X.frame([X.C[i].pos, ...all(tree).filter((q) => far(q) <= m).map(see)], { min: 7 }).d < 12) break;   // 가까운 칸까지만 담고, 더 멀리 고르면 그 길이 다 보이게 물러남
      hpShow(k); say('');
      const sel = (q) => { shown = true; showWalk(q); hp.use(q); X.frame([X.C[i].pos, ...q.map((_, j) => see(q.slice(0, j + 1))), see(q).clone().add({ x: 0, y: 0.7, z: 0 })], { min: 7 }); };
      L = await ask(k, { head: '내 차례', step: { dice: n, path: forPad(tree), rolled }, walk: walkOf(tree) }, () => { auto = true; return autoWalk(tree, p.stam); }, sel); if (!shown) { sel(L); await X.wait(0.9); }
      if (auto) push(cat(k).slot, { head: `${far(L)}칸 가기` });   // 대신 골랐으면 휴대폰의 주사위 화면을 닫음
      say(''); await dieIn(far(L));
    } else { head(k, `주사위 ${n}`); await roll([n]); }
    const go = far(L) || 1, stepId = askId; let j = 0; g.choose(go); hp.use(L, true); X.showMarks(L.filter((c) => !c.fog).map((c) => ({ id: c.id, text: c.cost ?? '?', on: true, low: true }))); if (!L.length) X.path(i); let left = go, W = L; X.count(i, left); say('');
    // 이동
    X.follow(i); await X.wait(0.45);
    for (;;) {
      const r = g.next(); let c = null;
      if (r.type === 'stop') { if (r.vineShort) { say('덩굴은 3칸이 남아야 탈 수 있어요'); await X.wait(1.2); } break; }
      if (r.type === 'fork') { g.pickFork((L[j] || r.options[0]).i); continue; }
      c = L[j++]; if (c) {   // 뛰기 직전: 폰과 TV 에서 같이 ? 가 룰렛처럼 돌다 진짜 체력에 멈춤
        push(cat(k).slot, { jump: { s: stepId, e: c.e, cost: r.cost }, head: `${go}칸 가기` }); if (X.setFog(S.fog)) { sfx('cloud'); X.setSigns(S.signs); await X.wait(0.45); } X.setSigns(S.signs); if (c.fog) { W = W.map((q, n) => (n === j - 1 ? { ...q, id: r.edge.to, fog: false } : q)); trail(i, W); X.showMarks([{ id: r.edge.to, text: '?', on: true, low: true }]); } const m = X.mark(r.edge.to);
        if (c.cost == null) { if (m) { m.classList.add('spin'); await spin(m.querySelector('i'), c.lo, c.hi, r.cost, (v) => hp.reel(c, v)); if (r.cost >= 4) tv.animate([{ translate: '0 0' }, { translate: '.5cqw -.4cqw' }, { translate: '-.4cqw .3cqw' }, { translate: '.2cqw -.1cqw' }, { translate: '0 0' }], { duration: 260 }); } hp.fix(c, r.cost); await X.wait(0.25); }
      }
      die.classList.remove('on');
      if (r.type === 'fall') { X.path(i); X.count(i, 0); hp.bump(1); hp.spend(null, 99); await X.fall(i, r.edge.to, r.to, { how: r.how }); hpShow(null); X.showMarks([]); head(k, '떨어졌어요', `체력 ${r.cost}이 필요했어요`); hud(); return; }
      if (c) hp.spend(c, r.cost);
      if (r.type === 'boo') { await X.hop(i, r.at, { how: r.how }); X.scare(r.at); X.path(i); X.count(i, 0); hpShow(null); X.showMarks([]); say(r.why === 'cucumber' ? '오이다' : '깜짝이야'); head(k, r.why === 'cucumber' ? '오이다' : '깜짝이야', '놀라서 떨어졌어요'); X.follow(i, 8); await X.fall(i, r.at, r.to, { hang: 0 }); hud(); await tip('boo'); return; }
      await X.hop(i, r.to, { high: r.vine ? 0.9 : 0.35, how: r.how }); if (c) { X.mark(r.to)?.remove(); X.count(i, left -= c.steps); } hud(); if (r.how) await tip(r.how); if (N[r.to].kind === 'shelf') await tip('shelf');
      if (r.front) { if (!r.win) { await tip('front'); hpShow(null); X.showMarks([]); await lockShow(i, p.crowns, { slot: cat(k).slot }); } break; }
      await X.wait(0.12);
    }
    X.path(i); X.count(i, 0); hpShow(null); X.showMarks([]);
    if (S.phase !== 'arrive') return;
    const a = g.arrive();
    if (a.crown) { X.takeCrown(p.pos); sfx('get'); hud(); say(`${pn(k)} 왕관 ${p.crowns}개째`); X.cheer(i); push(cat(k).slot, { head: '왕관을 얻었어요', sub: p.crowns >= WIN_CROWNS ? '이제 왕좌로 가면 이겨요' : `${WIN_CROWNS - p.crowns}개 더 모아요` }); await X.wait(2); X.cheer(i, false); X.feel(i, 'smug', 3); }      // 왕관을 얻고 능청
    if (a.hive) await tip('hive');
    if (a.hive && !a.hive.length) { say('벌집을 건드렸는데 가까이에 아무도 없어요'); await X.wait(1.6); }
    if (a.hive?.length) { sfx('bee'); say('벌집을 건드렸어요. 가까이 있던 고양이는 1칸 아래로'); X.follow(null); X.frame([X.C[i].pos, ...a.hive.map((h) => X.C[ix(h.kind)].pos)], { min: 7 }); await X.wait(1.2); await Promise.all(a.hive.map((h) => X.hop(ix(h.kind), h.to))); await X.wait(0.6); }
    if (a.lever) await lever(k, a.lever.now);
    if (a.bell && S.phase !== 'over') { await tip('bell'); sfx('turn'); say(`${pn(k)}${josa(cat(k).name, '이', '가')} 종을 쳤어요`); head(k, '종을 쳤어요', '다음 라운드 미니게임을 골라요'); await X.wait(2); }
    if (a.box && S.phase !== 'over') await openBox(k, `${pn(k)} 상자 칸`);
    if (a.duel && S.phase !== 'over') await duel(a.duel);
  }
  // ───────── 처음 하는 사람: 말판 연습(2026-12-23 사용자: 같이 해 보기) ─────────
  /** 이어진 휴대폰 모두에게 한꺼번에 보이고 저마다 끝낼 때까지 기다림(sec 초가 지나면 넘어감). make(고양이) = 화면, hear(slot, 온 것) 이 참이면 그 휴대폰은 끝 */
  async function together(make, hear, sec) {
    const id = ++askId, t0 = clock(); lesson = { id, hear, left: new Set(cats.map((c) => c.slot).filter((q) => net.linked(q) && !bot(q))) }; for (const c of cats) { const v = make(c); push(c.slot, v.step ? { ...v, step: { ...v.step, id } } : { ...v, id }); }
    while ([...lesson.left].some((q) => net.linked(q)) && clock() - t0 < sec) await X.wait(0.1); if (bot(cats[0].slot)) await X.wait(1.5); lesson = null; return id;
  }
  /** 진짜 규칙 상태(g)는 건드리지 않고 장면만 움직임: 주사위 → 칸 고르기 → 뛰기 → 추락 → 왕관 → 왕좌 → 세 줄 */
  /** 왕좌 앞 자물쇠를 가까이 보며 k 의 왕관을 채움. 3개면 케이지까지 열림, 모자라면 다시 꺼짐. 휴대폰은 왕관이 박힐 때마다 짧게 울림 */
  async function lockShow(i, n, { fast = false, slot = null } = {}) {
    const open = n >= WIN_CROWNS, T = [1, 480], at = X.C[i].pos.clone().add({ x: 0, y: 0.75, z: 0 }); for (let j = 0; j < n; j++) T.push(j === WIN_CROWNS - 1 ? 60 : 25, 635); if (open) T.push(260);
    X.follow(null); X.frame([X.cage.look().add({ x: 0, y: 0.35, z: 0 }), X.C[i].pos], { min: 5, pad: 1.12 }); await X.wait(0.75); if (slot != null) push(slot, { head: open ? '왕좌가 열려요' : 'TV를 봐 주세요', bz: T }); await X.cage.fill(n, at, { fast });
    if (!open) { await X.wait(0.9); await X.cage.clear(); return; } await X.cage.unlock({ fast }); await X.wait(0.2);
  }
  async function practice() {
    const k = keys[0], [A, Bc] = route.forks[0].ways[0].cells, st = 4, a = { id: A, e: 'a', i: 0, steps: 1, cost: 1, lo: 1, hi: 4, crown: false, x: +X.stand(A).x.toFixed(2) }, b = { ...a, id: Bc, e: 'b', cost: null, x: +X.stand(Bc).x.toFixed(2), next: [] }; a.next = [b]; const tree = [a], got = {}; turnOf = k; hud();
    X.follow(null); X.frame([X.C[0].pos, X.stand(A), X.stand(Bc)], { min: 6 }); hpShow(k, st); showWalk([a, b]); hp.use([a, b]); fx.step(1, 5, '주사위 굴리기'); say('주사위를 당겼다 놓아요');
    const id = await together(() => ({ stam: st, crowns: `0/${WIN_CROWNS}`, step: { dice: 2, path: forPad(tree) } }), (slot, m) => { const L = walkOf(tree)(m.path); if (!L) return false; if (!Object.keys(got).length) { fx.step(2, 5, '발판 고르기'); say('갈 곳을 누르고 출발해요'); } got[slot] = L; if (slot === cats[0].slot) { showWalk(L); hp.use(L); } if (m.t === 'act') views[slot].step.rolled = true; return m.t === 'act'; }, 26);
    for (const c of cats) if (!got[c.slot]) push(c.slot, { stam: st, head: '이렇게 움직여요', sub: 'TV를 봐 주세요' }); const deep = (n) => cats.filter((c) => got[c.slot]?.length >= n), jump = (e, cost, n) => { for (const c of deep(n)) push(c.slot, { stam: st, jump: { s: id, e, cost }, head: 'TV를 봐 주세요' }); };
    say(''); await dieIn(2); hp.use([a, b], true); showWalk([a, b]); fx.step(3, 5, '하트와 물음표'); say('적힌 만큼 하트를 써요'); await X.wait(1.4); jump('a', 1, 1); await X.wait(0.5); hp.spend(a, 1); await X.hop(0, A); die.classList.remove('on'); X.mark(A)?.remove(); await X.wait(0.7);
    for (const c of cats) if (got[c.slot]?.length === 1) push(c.slot, { stam: st - 1, head: '안전하게 멈췄어요', sub: '하트가 모자랄 것 같으면 적게 가요' });
    say('물음표는 밟아 봐야 알아요'); await X.wait(0.9); jump('b', 4, 2); const m = X.mark(Bc); if (m) { m.classList.add('spin'); await spin(m.querySelector('i'), 1, 4, 4, (v) => hp.reel(b, v)); } hp.fix(b, 4); await X.wait(0.5);
    fx.step(4, 5, '추락'); say('하트가 모자라면 떨어져요'); hp.bump(1); hp.spend(null, 99); X.path(0); await X.fall(0, Bc, route.start, {}); hpShow(null); X.showMarks([]); for (const c of deep(2)) push(c.slot, { stam: 0, head: '떨어졌어요', sub: '하트 4개가 필요했어요' }); await X.wait(0.8);
    const C = [A, Bc].find((q) => N[q].special !== 'crown'); X.addCrown(C); X.puff(X.stand(C)); fx.step(5, 5, '왕관과 왕좌'); say('왕관 칸에 멈추면 왕관을 얻어요'); await X.wait(1.3); await X.hop(0, C); X.takeCrown(C); X.cheer(0); await X.wait(1.5); X.cheer(0, false);
    X.puff(X.C[0].pos, 10, 0.5); X.place(0, route.front); turnOf = null; hud(); X.frame([X.stand(route.front), X.stand(route.top)], { min: 7, cut: true }); say(`왕관 ${WIN_CROWNS}개를 모아 왕좌에 먼저 오르면 이겨요`); await X.wait(1); await lockShow(0, WIN_CROWNS, { fast: true }); await X.hop(0, route.top); X.puff(X.C[0].pos, 12, 0.6); X.cheer(0); await X.wait(1.4);
    fx.step(0); const e = $('brule'), cr = svg(CROWN, 'c'), he = svg(HEART, 'h'); e.innerHTML = `<div><i>${cr.repeat(3)}</i><span>왕관을 ${mix(WIN_CROWNS)}개 모아 왕좌에 오르면 이겨요</span></div><div><i>${he.repeat(3)}</i><span>미니게임을 잘할수록 하트를 많이 받아요</span></div><div><i><b>?</b>${he}</i><span>하트보다 비싼 칸을 밟으면 떨어져요</span></div>`; e.classList.add('on'); say(''); let ok = 0;
    await together(() => ({ stam: 0, head: '이제 진짜로 시작해요', sub: 'TV의 세 줄만 기억하면 돼요', opts: [{ v: 'ok', b: '준비' }] }), (slot, q) => { if (q.t !== 'act') return false; readySfx(++ok); push(slot, { stam: 0, head: '준비 끝', sub: '다른 고양이를 기다리는 중' }); return true; }, 14);
    e.classList.remove('on'); X.cheer(0, false); X.place(0, route.start); X.cage.reset();
  }
  // ───────── 미니게임만(2026-12-25 사용자): 말판 없이 only 판. 1P가 휴대폰에서 게임을 고르고, 점수(말판의 체력 자리에 적어 둠)가 가장 높은 고양이가 왕좌에 앉음 ─────────
  const POINTS = [4, 3, 2, 1], TEAM_POINTS = [3, 1];
  // tryAll(2026-12-26 사용자: 설명과 연습을 혼자서 모두 해 보기, title.html?try=1) = 끝없이 고름, 점수 없음, 설명은 늘 처음부터, 왕 사냥과 안개 미로는 어느 쪽을 할지도 고름
  async function onlyMinis() {
    const was = from?.only, played = new Set(was?.played); if (!was) S.players.forEach((p) => { p.stam = 0; }); let order = was?.order ?? [...keys], old = from?.what; g.boardRank = () => [...order]; X.overview(true); const mark = (more) => save({ only: { played: [...played], order }, ...more });
    for (S.round = was ? S.round : 1; tryAll || S.round <= only; S.round++) {
      if (!old) mark(); S.order = [...order]; tried = played.size; hud(); if (!tryAll) { big(`${S.round}번째 게임`, { ms: 1300, low: true }); await X.wait(1.5); }
      const k = keys.find((q) => net.linked(cat(q).slot)) || keys[0], find = (v) => GAMES.find((m) => m.v === v), see = (v) => { const m = find(v); card(m.b, FORM(m), '', { mid: true, img: shot(v) }); }, left = GAMES.filter((m) => !played.has(m.v));
      say(`${pn(k)}${josa(cat(k).name, '이', '가')} 미니게임을 골라요`); tell(`${pn(k)}${josa(cat(k).name, '이', '가')} 고르는 중`, 'TV를 봐 주세요');
      const v = old ? old.v : typeof mini === 'string' ? mini : await ask(k, { head: '어떤 게임을 할까요?', opts: GAMES.map((m) => ({ v: m.v, b: m.b, s: FORM(m), img: shot(m.v), done: tryAll && played.has(m.v) })), pick: true, go: '이걸로' }, () => left[Math.floor(Math.random() * left.length)].v, see);
      const game = find(v), side = old || {}; let { king = game.king && order[0], flip } = side;
      if (tryAll && !old && (game.king || v === 'fog')) { const a = await ask(k, { head: '어느 쪽을 해 볼까요?', opts: (game.king ? ['왕', '사냥꾼'] : ['탈출 팀', '유령 팀']).map((b, i) => ({ v: i, b })) }, () => 0); if (game.king && a) king = 'c0'; flip = !!a; }
      old = null; mark({ what: { v, king, flip } }); played.add(v); see(v); say(''); sfx('wheel-stop'); await X.wait(1.2); card(null); if (dead) return;
      const R = await runMini({ game, king, flip, show: tryAll }); if (dead) return; if (tryAll) { say(''); continue; } if (!R) { say(''); S.round--; continue; }      // 다른 게임 하기: 점수 없이 다시 고름
      const got = (q, i) => (R.won ? TEAM_POINTS[R.won.includes(q) ? 0 : 1] : POINTS[i]); R.order.forEach((q, i) => { P(q).stam += got(q, i); });
      order = [...R.order].sort((a, b) => P(b).stam - P(a).stam); S.order = [...order]; S.round++; mark(); S.round--; hud(); say(R.won ? R.title : `1등 ${pn(R.order[0])}`);      // 결과를 보는 동안 새로고침하면 다음 게임부터. 점수가 같으면 방금 게임에서 앞선 쪽이 위
      R.order.forEach((q, i) => head(q, `+${got(q, i)}점`, R.won ? (R.won.includes(q) ? '이겼어요' : '졌어요') : `${i + 1}등`)); await X.wait(2.8); say('');
    }
    S.round = only; const w = order[0], i = ix(w); X.place(i, route.front); X.frame([X.stand(route.front), X.stand(route.top).add({ x: 0, y: 0.5, z: 0 })], { min: 6, cut: true }); say(`${P(w).stam}점으로 ${pn(w)} 우승`); await X.cage.fill(WIN_CROWNS, X.C[i].pos.clone().add({ x: 0, y: 0.75, z: 0 }), { fast: true }); await X.cage.unlock({ fast: true }); return crownWinner(w, i);
  }
  const from = saved && !saved.fresh ? saved : null;      // 이어 할 자리
  async function play() {
    if (guide) fx.load();
    if (saved) {      // 새로고침한 뒤
      X.overview(true); hud(); say('하던 판을 이어서 해요'); tell('하던 판을 이어서 해요', 'TV를 봐 주세요'); await X.wait(1.6); say('');
    } else save({ fresh: true });
    if (only) return onlyMinis(); if (from) return rounds();
    if (intro !== false && (intro || cats.some((c) => net.linked(c.slot) && !bot(c.slot)))) {
      X.overview(true); hud(); const k = keys[0]; say(`${pn(k)}${josa(cat(k).name, '이', '가')} 고르는 중`); tell('냥봉섬에 도착', 'TV를 봐 주세요');
      if (intro || await ask(k, { head: '처음 하는 사람이 있나요?', sub: '같이 연습하고, 새로운 것이 나올 때마다 알려 줘요', opts: [{ v: 'yes', b: '안내 켜기', main: true }, { v: 'no', b: '바로 시작하기' }] }, () => 'no') === 'yes') { guide = true; fx.load(); await practice(); } say('');
    }
    X.overview(true); hud(); tell('냥봉섬에 도착', 'TV를 봐 주세요'); say(`왕관 ${WIN_CROWNS}개를 모아 왕좌에 먼저 오르면 이겨요`); await X.wait(2.6); say('');
    X.frame(X.C.map((c) => c.pos), { min: 7 }); await X.wait(1.1); sfx('go'); big('시작', { ms: 1000 }); await X.wait(1.4); return rounds();
  }
  async function rounds() {
    let old = from; if (old?.after) { await gifts(old.after); old = null; }
    while (S.phase !== 'over' && !dead) { if (!old?.what) save(); if (S.phase === 'rank') await ranks(old?.what); else if (S.phase === 'event') await event(); else { await turn(); if (S.phase === 'over') break; await X.wait(0.5); g.nextTurn(); } old = null; }
    if (dead) return;
    const w = S.winner, i = ix(w); turnOf = w; hud(); say(''); await lockShow(i, WIN_CROWNS, { slot: cat(w).slot }); X.frame([X.stand(route.front), X.stand(route.top).add({ x: 0, y: 0.5, z: 0 })], { min: 6 }); return crownWinner(w, i);
  }
  /** 1등이 왕좌로 뛰어오름 → 엔딩 */
  async function crownWinner(w, i) { over = true; keep?.(null); await X.wait(0.3); await X.hop(i, route.top); music(null); sfx('win'); X.wait(3.5).then(() => { if (!dead) music('win'); }); X.cheer(i); X.puff(X.C[i].pos, 12, 0.6); return ending(w, i); }
  /** 엔딩(2026-12-24 사용자): 1등이 왕좌에 앉으면 바닥이 열리며 네 자리 캣타워로 솟고, 2등부터 차례로 앉아 쉬고, 햇빛이 1등을 비춤 → 휴대폰에서 '한 판 더'나 '고양이 다시 고르기' */
  async function ending(w, i) {
    const WIDE = () => { const p = X.stand(route.top), a = (x, y, z) => p.clone().add({ x, y: y - 0.5, z }); return [a(0, 2.62, 0), a(-1.5, 1.1, 0.2), a(1.5, 0.9, 0.2), a(0, 0.0, 1.5)]; };      // 캣타워 네 자리가 다 들어오는 점들
    const order = [w, ...g.boardRank().filter((k) => k !== w)], tag = (j, n) => { X.C[j].pin.innerHTML = mix(`${n}등`); X.C[j].pin.classList.add('rank'); }; tv.classList.add('ending'); X.ring(null); X.center(); fx.confetti(true); tag(i, 1);
    for (const c of cats) push(c.slot, { head: `${order.indexOf('p' + c.slot) + 1}등`, sub: 'TV를 봐 주세요' }); big(`${cat(w).slot + 1}P 승리`, { ms: 2600 }); await X.wait(2.6); await X.sit(i); X.frame([X.stand(route.top).add({ x: 0, y: -0.5, z: 0.6 }), X.stand(route.top).add({ x: 0, y: 1.1, z: 0 })], { min: 4.6, pad: 1.1 }); await X.wait(1.1);
    const up = X.towerUp(i); await X.wait(1.35); X.frame(WIDE(), { min: 4.6, pad: 0.98 }); await up; await X.wait(0.2);
    for (const [q, w2] of order.slice(1).entries()) { const j = ix(w2); tag(j, q + 2); await X.towerSeat(j, q + 2); }
    fx.confetti(false); await X.wait(0.5); tv.classList.add('sunend'); const lit = X.tower.sun(2.6); X.push(0.9, 0.45); await lit; await X.wait(1.6);      // 모두 앉으면 햇빛이 1등 자리로
    const k = keys.find((q) => net.linked(cat(q).slot)); if (!k) { await X.wait(6); return { slot: cat(w).slot, again: false }; }
    for (const c of cats) if ('p' + c.slot !== k) push(c.slot, { head: `${order.indexOf('p' + c.slot) + 1}등`, sub: `${pn(k)}${josa(cat(k).name, '이', '가')} 고르는 중` });
    const wish = ask(k, { head: `${order.indexOf(k) + 1}등`, opts: [{ v: 'again', b: '한 판 더', main: true }, { v: 'pick', b: '고양이 다시 고르기' }] }, () => 'pick'), id = askId; X.wait(120).then(() => { if (pending?.id === id) pending.ok('pick'); });
    const again = await wish === 'again'; music(again ? 'board' : 'title'); return { slot: cat(w).slot, again };
  }
  let dead = false, over = false; const done = play();
  return {
    g, X, route, seed, done, act, view: (slot) => views[slot], get pending() { return pending; }, get over() { return over; },
    /** 모두 해 보기에서 하던 게임을 그만두고 다시 고르기. 없으면 null */
    get skip() { return tryAll && minis.now ? minis.now.quit : null; },
    get mini() { return minis.now; },
    draw(look = true) { if (dead || $('mini').firstChild) return; watch(); cats.forEach((c, i) => cards[i].classList.toggle('off', !bot(c.slot) && !net.linked(c.slot))); const t = clock(); if (hpOn != null) hp.tick(Math.min(0.1, t - hpT)); hpT = t; X.draw(look); if (look) map.draw(turnOf == null ? -1 : ix(turnOf)); }, resize: X.resize,
    close() { dead = true; loop('island', 1); fx.close(); tv.classList.remove('ending', 'sunend', 'dueling', 'only'); $('mini').innerHTML = ''; $('mini').className = ''; for (const e of $('board').querySelectorAll('.bigt')) e.remove(); if (minis.now) minis.now.team.stop = true; X.dispose(); for (const id of ['bmap', 'bcards', 'bpins', 'bmarks', 'bround', 'bdie', 'bduel', 'bitem']) $(id).innerHTML = ''; for (const id of ['bdie', 'bduel', 'bitem', 'brule']) $(id).classList.remove('on', 'mid', 'shot'); say(''); },
  };
}
