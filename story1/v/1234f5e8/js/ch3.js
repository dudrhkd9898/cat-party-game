// 3챕터 '배고픈 갈매기 떼'(우당탕 ①). 문제 일곱 — 혼자: ① 바구니 둘 곳 ③ 세 수 더하기 ⑤ 받아쓰기 ⑥ 틀린 팻말 / 함께: ② 10 만드는 두 묶음 ④ 딱 10 바구니 소동 ⑦ 세 통에 나누어 담기
import { D3, SENT } from './lines3.js';
import { tale, Chick, talk, past, mapHand, SHAPE, line, face, glad, go, hunt, meet, alone, pen, dictation, hearSentence, curtain, prop, blob, group, solid, grow, gone, boom, signpost, twinkle, churn, leave, join_, A, G, S, MX, MY, all, lerp, mesh, sfx, music, shot, shake, walk, wait, tween, E, stars, puff, light, cats, live, has, until, height, at, put1, drop } from './tale.js';
import { arena, fishPile } from './arena.js';
import { nums, pairs, ways } from './kit.js';
import { fishes, frame10, tubs } from './art.js';
import { GLADE } from './glade.js';
import { YARD, dressYard } from './yard.js';
const [HX, HY] = YARD.house, [DX, DY] = YARD.door, HOME = [-.9, -1.0], FLOCK = [[-3.5, .35], [-2.7, .8], [-1.9, .35], [-3.95, -.3], [3.5, -.5], [4.2, .2], [4.0, -1.2]];
const SPOT = { 앞: [1.15, -1.45], 밖: [.95, .75], 옆: [-2.55, 1.75], 숲: [-3.25, 2.55], 밑: [3.75, 1.7], 꽃: [-3.7, -1.85] };
let P; const gulls = [];
/** 앉아 있는 갈매기 떼. k = 배부른 만큼 */
function flock(k = 0) { FLOCK.forEach(([x, y], i) => { const g = gulls[i] || new Chick(G.W, G.scene, { x, y, s: .40 }); if (!gulls[i]) { gulls[i] = g; G.actors.push(g); g.face = (i % 3 - 1) * .5; } g.x = x; g.y = y; g.air = false; g.fly = 0; g.fat = k; g.low = k ? 0 : .28; }); }
const hop = (n = 3) => gulls.forEach((g, i) => { for (let q = 0; q < n; q++) wait(i * .07 + q * .42).then(() => tween(.38, (u) => { g.lift = Math.sin(u * Math.PI) * .22; })); });
const basket = (x, y, n = 0) => { const g = prop('Basket', x, y, { s: .95 }); if (n) { const f = fishPile(n); f.scale.setScalar(.72); f.position.y = .14; g.add(f); } return g; };
/** ② 바구니에 이미 든 생선과 고를 묶음 */
const TEN = [{ have: 3, cards: [4, 6, 3, 2, 5], need: 2, easy: [0, 2, 3, 4] }, { have: 5, cards: [1, 6, 3, 4, 2], need: 2, easy: [0, 2, 3, 4] }];
const sum = (a, b, c) => { const T = [a, b, c], [p, q] = [[0, 1], [1, 2], [0, 2]].find(([i, j]) => T[i] + T[j] === 10), r = T[3 - p - q]; return { eq: `${a} + ${b} + ${c} = □`, ans: [a + b + c], T, e: { eq: `${T[p]} + ${T[q]} = □\n10 + ${r} = □`, ans: [10, 10 + r] } }; };
const BIN = [[sum(6, 4, 5), sum(9, 4, 1), sum(8, 7, 2)], [sum(7, 3, 8), sum(5, 6, 5), sum(1, 4, 9)], [sum(2, 8, 7), sum(3, 9, 7), sum(6, 5, 4)]];
const place = (w, id, line_, x) => ({ w, id, line: line_, title: '잘 듣고, 바구니 둘 곳을 써요', x, wrong: (t) => { const s = { 앞: '앞에', 밖: '밖에', 옆: '옆에', 숲: '숲에', 밑: '밑에', 꽃: '꽃이' }[w], b = { 앞: '아페', 밖: '바께', 옆: '여페', 숲: '수페', 밑: '미테', 꽃: '꼬치' }[w]; return { t: `맷돌이 ‘${t}’로 읽었어요. ‘${s}’라고 천천히 말해 봐요. [${b}]로 들리지요? 받침을 다시 써 봐요.`, id }; } });
const WORDS = [[place('앞', 'Rw0', '맷돌 □에 두어요.', ['압', '앗']), place('밖', 'Rw1', '창고 □에 두어요.', ['박', '밧'])], [place('옆', 'Rw2', '창고 □에 두어요.', ['엽', '엎']), place('숲', 'Rw3', '깊은 □에 두어요.', ['숩', '숫'])], [place('밑', 'Rw4', '나무 □에 두어요.', ['믿', '밋']), place('꽃', 'Rw5', '□이 핀 곳에 두어요.', ['꼿', '꽂'])]];
const fix = (bad, w, a, id, x) => ({ w, id: null, hid: id, bad, title: '팻말의 틀린 글자를 바르게 고쳐요', line: `${a} □에`, x, wrong: (t) => ({ t: t === bad ? `팻말에 있는 글자와 똑같아요. ‘${a} ${w}에’를 소리 내어 말해 보고 받침을 바꿔요.` : `맷돌이 ‘${t}’로 읽었어요. ‘${a} ${w}에’를 소리 내어 말해 봐요.`, id }) });
const FIX = { 밑: fix('믿', '밑', '나무', 'Rw4', ['믿', '밋']), 앞: fix('압', '앞', '맷돌', 'Rw0', ['압', '앗']), 밖: fix('박', '밖', '창고', 'Rw1', ['박', '밧']) };
const panel_ = (t) => { const d = document.createElement('div'); d.className = 'kpost'; d.textContent = t; return d; };
const WAY = [[1, 2, 7], [2, 3, 5], [1, 4, 5], [2, 2, 6], [3, 3, 4], [1, 1, 8], [1, 3, 6], [2, 4, 4]], sorted = (v) => [...v].sort((a, b) => a - b).join();
const END = { title: '세 번째 이야기 끝!', words: ['앞', '밖', '옆', '숲', '밑', '꽃', ...SENT.slice(1)], next: '다음 이야기: 숨어 버린 숲 마을', pic: 'book4', alt: '나무 사이로 보이는 작은 집들', piece: '숲속 마을로 가요', go: 4 };

export default tale({
  n: 3, place: { ...GLADE, packs: [...GLADE.packs, 'kit3'] }, yard: dressYard, who: '섬닭곰', text: D3, end: END, pics: ['cat-manul'],
  state(i, p) { P = p; P.house.set({ step: 1, hole: [1, 1, 1, 1, 1, 1], door: true, open: 1 }); P.line.show(0); const s = past; void i; flock(s('rush') ? 1 : s('three') ? .5 : 0); P.bk = []; if (s('place')) for (const w of Object.keys(SPOT)) P.bk.push(basket(...SPOT[w], s('rush') ? 0 : 3)); if (s('map')) { gulls.forEach((g) => { g.g.visible = false; }); join_('끼', .6, -.8); } },
  scenes: [
    ['come', '돌아온 갈매기 떼', [-.2, -.9], async () => {
      music('title'); gulls.forEach((g, i) => { g.fly = 1; g.air = true; g.h = 3 + i * .2; g.x = FLOCK[i][0] + 6; g.y = FLOCK[i][1] + 3; }); await line(...HOME, { now: true, w: 5.6 }); await until('ready2'); const fly = tween(3.2, (u) => { const e = E.io(u); gulls.forEach((g, i) => { const [x, y] = FLOCK[i]; g.x = lerp(x + 6, x, e); g.y = lerp(y + 3, y, e); g.h = lerp(3 + i * .2, height(x, y), e * e); g.face = -1.2 * (1 - e); }); }); await wait(.4); sfx('gull'); shot({ x: 0, y: .6, h: 1.0, w: 8.6, pit: 17 }, { speed: 1.4 }); face({ x: 1, y: 4 }); await fly; flock(0); shot({ x: 0, y: -.3, h: .4, w: 7.4, pit: 27 }); await talk('ea', 1, 4); sfx('shake', { r: .6 }); shake(.8); gulls.forEach((g) => { g.sq = .3; }); await talk('ea', 5, 5); await line(...HOME); await talk('ea', 6);
    }],
    ['basket', '바구니 줍기', HOME, async () => { music('fun'); await talk('eb'); await hunt({ id: 'bk', text: '풀밭에서 바구니를 주워요', say: 'Rk1', n: 2, at: [[-3.6, .8], [-3.0, -1.9], [-1.0, -2.6], [1.6, -2.4], [3.4, -2.2], [4.9, -.3], [4.4, 1.4], [-1.9, .9]], make: () => { const g = mesh('Basket'); g.userData.k = .95; return g; } }); }],
    ['place', '① 바구니 둘 곳', HOME, async () => {
      music('board'); await line(...HOME); await talk('ec'); await alone({ id: 'place', q: '① 바구니 둘 곳', L: WORDS, one: (it, easy, halt) => pen(it, easy, halt, '① 바구니 둘 곳'), at: [2.6, -1.6], hit: async (s, k, now) => { const w = WORDS[s % 3][k - 1].w, b = basket(...SPOT[w], 3); P.bk.push(b); if (now) return; churn(.5); boom(...SPOT[w], .4); grow(b); } }); shot({ x: .2, y: .2, h: .4, w: 8.4, pit: 30 }); await wait(1); await talk('ed', 1, 1); gulls.forEach((g, i) => { tween(1.6, (u) => { g.face = Math.sin(u * 16) * .4; }).then(() => { g.face = (i % 3 - 1) * .5; }); }); await talk('ed', 2);
    }],
    ['pair', '② 10 만드는 두 묶음', HOME, async () => {
      music('board'); await talk('ee'); let n = 0; for (const o of TEN) { await pairs({ id: 'ten' + n, q: '② 10 만드는 두 묶음', sk: 'ten', cols: 5, title: `바구니에 ${o.have}마리가 있어요. 두 묶음을 더 넣어 꼭 10마리로 만들어요`, vis: frame10(o.have), cards: o.cards.map((v, i) => ({ v, svg: fishes(v, i), t: `${v}마리` })), ok: (a, b) => a.v + b.v === 10 - o.have, need: o.need, easy: o.easy, easyNeed: 1, eq: (a, b) => `${o.have} + ${a.v} + ${b.v} = 10`, why: (a, b) => { const t = o.have + a.v + b.v; return `${o.have}, ${a.v}, ${b.v}를 모으면 ${t}마리예요. ${t > 10 ? '너무 많아요.' : '아직 모자라요.'}`; } }); n++; hop(2); glad('joy', 2); }
      gulls.forEach((g) => { g.low = 0; }); hop(3); sfx('gull', { v: .5 }); await talk('ef');
    }],
    ['ask', '갈매기 식구 만나기', HOME, async () => { music('fun'); const q = [gulls[0], gulls[2], gulls[5]]; await meet('gull', '갈매기에게 말을 걸어요', q.map((m, i) => ({ m, t: ['eg' + (i + 1)] })), 1, 'Rk2'); }],
    ['three', '③ 세 통을 모두 더하기', HOME, async () => {
      music('board'); await line(...HOME); await talk('eh'); await alone({ id: 'three', q: '③ 세 통을 모두 더하기', L: BIN, one: (it, easy, halt) => nums({ q: '③ 세 통을 모두 더하기', sk: 'ten', title: easy ? '10이 되는 두 수를 먼저 더해 놓았어요' : '생선은 모두 몇 마리일까요?', vis: tubs(it.T), eq: it.eq, ans: it.ans, hint: '모아서 10이 되는 두 수가 있나요? 그 두 수를 먼저 더해 봐요.', why: (U) => (U[U.length - 1] === it.T[0] + it.T[1] || U[0] === it.T[1] + it.T[2] ? '아직 더하지 않은 통이 하나 있어요.' : '모아서 10이 되는 두 수를 먼저 찾아봐요.') }, halt), hit: (s, k, now) => { if (!now) { const g = gulls[(s * 2 + k) % 7]; g.fat = .5; g.sq = .3; } } }); hop(2); await talk('ei');
    }],
    ['rush', '④ 우당탕! 딱 10마리 바구니', HOME, async () => {
      music('fun'); const START = [3, 4, 2], again = (b, s) => [6, 1, 5, 2, 7, 3][(b * 2 + s) % 6], N = 3; await arena({ id: 'ten', q: '④ 딱 10마리 바구니', sk: 'ten', title: '꼭 10마리가 되게 생선을 주워요', say: 'Rk3', box: [-3.4, .85, -2.7, .35], n: 8, make: (v) => fishPile(v), label: (v) => String(v), first: (s) => ({ n: START[s], b: 0 }),
        deal: (V, st) => { const need = live().map((s) => 10 - st(s).n).filter((v) => v < 8 && !V.includes(v)); return need.length ? need[0] : 1 + Math.floor(Math.random() * 6); },
        take: (s, v, st, api) => { const t = st.n + v; if (t > 10) { api.note(`${st.n} + ${10 - st.n} = 10`, `${st.n} + ${v} = ${t}`, false); api.say(`${st.n}마리에 ${v}마리를 넣으면 ${t}마리! 넘쳐서 튀어나왔어요`); sfx('repel'); puff(G.me.x, G.me.y, .6, 8, 1); return 'keep'; } if (t === 10) { api.note(`${st.n} + ${v} = 10`, `${st.n} + ${v} = 10`, true); api.set({ n: again(st.b, s), b: st.b + 1 }); api.say('딱 10마리! 새 바구니를 또 채워요'); sfx('fanfare', { v: .4 }); stars(G.me.x, G.me.y, .9, 16); } else { api.set({ ...st, n: t }); api.say(`${t}마리! 몇 마리가 더 있으면 10마리가 될까요?`); } },
        bump: (s, st, api) => { if (st.n > 2) { api.set({ ...st, n: st.n - 1 }); api.say('쿵! 부딪혀서 한 마리가 튀어나갔어요'); } api.stun(.7); }, over: (s, st, easy) => (easy ? `${st.n}마리 · ${10 - st.n} 더!` : `${st.n}마리`), want: (v, st) => st.n + v <= 10,
        done: (get) => { const L = live(); return L.every((s) => get(s).b >= 1) && L.reduce((a, s) => a + get(s).b, 0) >= L.length * N; }, hud: (st) => ({ title: '딱 10마리 바구니', v: live().reduce((a, s) => a + st(s).b, 0), n: Math.max(1, live().length) * N }) });
      gulls.forEach((g) => { g.fat = 1; }); await line(...HOME); hop(3); await talk('ej');
    }],
    ['dict', '⑤ 받아쓰기', HOME, async () => { music('board'); const sg = P.sg = signpost(' ', -1.9, 1.0, { s: 2.0 }); await line(-1.4, -.6, { look: { x: -1.9, y: 1 } }); await talk('ek'); if (!has('solo.dict')) await hearSentence(A.gd); await dictation({ q: '⑤ 받아쓰기', parts: SENT, focus: ['ㅅㅍ', 'ㅍ', 'ㅅㅇㄴ', 'ㄴㅎㄷ'], at: [1.4, -1.6], hit: (s, k, now) => { if (!now) { squashy(sg); stars(-1.9, 1, .8, 8); } } }); sg.userData.set('숲 앞에\n생선을 놓았다'); boom(-1.9, .9, .8); await talk('el'); }],
    ['sign', '⑥ 틀린 팻말 고치기', HOME, async () => {
      music('board'); const L = [['나무\n믿에', 3.4, 1.1, '밑'], ['맷돌\n압에', .75, -.35, '앞'], ['창고\n박에', -.35, .55, '밖']].map(([t, x, y, w]) => { const g = signpost(t, x, y, { s: 1.95 }); g.userData.w = w; return g; }); if (!has('solo.sign')) { shot({ x: 1.2, y: .3, h: .4, w: 6.2, pit: 26 }); await talk('em', 1, 1); }
      const gourds = has('solo.sign') ? [] : [0, 1, 2].map((i) => { const o = group(blob('#e8dd9a', .17, [1.1, .85, 1.1]), Object.assign(blob('#e8dd9a', .10), {})); o.children[1].position.y = .22; o.position.copy(at(-.6 + i * .3, .3, .2)); G.scene.add(o); const x1 = -2.4 + i * 1.3, y1 = -1.3 - (i % 2) * .5; sfx('land'); tween(1.4, (u) => { const e = E.out(u); o.position.copy(at(lerp(-.6 + i * .3, x1, e), lerp(.3, y1, e), .16 + Math.abs(Math.sin(u * 9)) * .3 * (1 - u))); o.rotation.x = u * 12; }); return o; }); if (gourds.length) { shake(1); await talk('em', 2); } const F = [['밑', '밖'], ['앞', '밑'], ['밖', '앞']].map((q) => q.map((w) => FIX[w])), fixed = new Set();
      await alone({ id: 'sign', q: '⑥ 틀린 팻말 고치기', L: F, one: (it, easy, halt) => pen(it, easy, halt, '⑥ 틀린 팻말 고치기', { head: panel_(it.line.replace('□', it.bad)) }), at: [2.0, -1.7], hit: (s, k) => { const w = F[s % 3][k - 1].w; if (fixed.has(w)) return; fixed.add(w); const g = L.find((q) => q.userData.w === w), o = FIX[w]; g.userData.set(o.line.replace('□', w).replace(' ', '\n')); squashy(g); if (w === '밖') gourds.forEach((q) => gone(q)); } }); gourds.forEach((q) => q.parent && gone(q)); for (const g of L) g.userData.set(FIX[g.userData.w].line.replace('□', g.userData.w).replace(' ', '\n')); await line(...HOME); await talk('en'); for (const g of L) { G.blocks.splice(G.blocks.indexOf(g.userData.wall), 1); gone(g); }
    }],
    ['ways', '⑦ 세 통에 나누어 담기', HOME, async () => {
      music('board'); await talk('eo'); await ways({ id: 'w3', q: '⑦ 세 통에 나누어 담기', sk: 'ten', title: '세 통을 모아 10마리! 서로 다른 방법 세 가지를 찾아요', n: 3, eq: '□ + □ + □ = 10', need: 3, easyNeed: 2, easy: { 0: 5 }, same: true, max: 8, ok: (v) => v[0] + v[1] + v[2] === 10, why: (v) => { const t = v[0] + v[1] + v[2]; return `모두 ${t}마리예요. ${t > 10 ? '몇 마리를 빼야 할까요?' : '몇 마리가 더 있어야 할까요?'}`; }, hint: '세 수를 모두 더해서 10이 되면 돼요. 앞에서 찾은 방법과 다르게 해 봐요.',
        sol: (F, fix) => { const U = F.map(sorted); if (fix[0] === 5) return [[5, 1, 4], [5, 2, 3]].find((v) => !U.includes(sorted(v))); return WAY.find((v) => !U.includes(sorted(v))); } }); hop(3); glad('joy');
    }],
    ['map', '끼룩이와 지도', HOME, async () => {
      music('win'); flock(1); await line(...HOME); sfx('gull'); await talk('ep', 1, 1); const L = gulls.filter((_, i) => i !== 2), f = tween(3, (u) => L.forEach((g, i) => { g.fly = 1; g.air = true; g.x = FLOCK[gulls.indexOf(g)][0] + u * u * (5 + i); g.y = FLOCK[gulls.indexOf(g)][1] + u * 5; g.h = height(FLOCK[0][0], FLOCK[0][1]) + u * 4.5; g.face = 1.2; })); shot({ x: 0, y: .5, h: 1, w: 8, pit: 18 }, { speed: 1.6 }); await talk('ep', 2, 2); await f; gulls.forEach((g) => { g.g.visible = false; }); join_('끼', FLOCK[2][0], FLOCK[2][1]); await line(-.4, -.9); await talk('ep', 3, 3); const m = mapHand(1); m.scale.setScalar(1.6); m.position.set(0, 1.0, .1); A.kk.g.add(m); sfx('get'); await talk('ep', 4); glad('joy', 3);
    }],
    ['end', '끝 장면', [-.4, -.9], async () => {
      music('board'); await talk('eq', 1, 3); sfx('fanfare', { v: .6 }); for (const m of [...cats(), A.ch]) m.clip = ['Dance_Loop']; stars(-.4, -.9, 1, 24); await wait(1.8); for (const m of [...cats(), A.ch]) m.clip = null; await talk('eq', 4); shot({ x: -2.4, y: 1.9, h: .5, w: 6, pit: 30 }, { speed: 1.2 }); const W = [...cats(), A.ch, A.kk]; W.forEach((m, i) => { wait(i * .4).then(() => walk(m, -2.9, .7, { v: 1.8, direct: true })).then(() => walk(m, -3.5, 2.6, { v: 1.8, direct: true })).then(() => walk(m, -3.0, 5.6, { v: 1.8, direct: true })); }); await wait(4.6); await curtain(END);
    }],
  ],
});
const squashy = (o) => { const s = o.userData.s || 1; tween(.4, (u) => { const q = Math.sin(u * Math.PI * 3) * (1 - u) * .16; o.scale.set(s * (1 + q), s * (1 - q), s * (1 + q)); }); };
