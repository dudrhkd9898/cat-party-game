// 4챕터 '숨어 버린 숲 마을'. 문제 일곱 — 혼자: ① 붙어 있는 쪽지 ③ 짝이 맞는 모둠 ⑤ 건너간 고양이 ⑥ 받아쓰기 / 함께: ② 팻말의 진짜 뜻 ④ 함께 건널 두 집 ⑦ 두 상에 차리기
import { D4, SENT } from './lines4.js';
import { tale, talk, past, line, face, glad, hunt, meet, alone, dictation, hearSentence, curtain, prop, blob, grow, gone, boom, churn, join_, A, G, MX, MY, mesh, sfx, music, shot, shake, walk, wait, tween, E, stars, puff, cats, has, THREE, at, height, wear, taps_, lerp, put1, everyone, sheet, spots } from './tale.js';
import { space, picks, pairs, nums, vote, ways } from './kit.js';
import { pairsOf, dots } from './art.js';
import { LAND } from './lands.js';
import { dressVillage, DOOR, knock, BR } from './village.js';
import { spray } from './yard.js';
const HOME = [-.9, -.95]; let P;
// ① 붙어 있는 쪽지: 어디에서 띄어 읽어도 뜻이 통하면 됨
const NOTE = {
  치즈: { text: '치즈가방에들어간다', see: '치즈가 놀러 와서 방으로 가요.', ok: [[2], [2, 4]], odd: { 1: '치즈 ∨ 가방에 들어간다? 치즈가 가방 속으로 쏙 들어가 버렸어요!', '1,4': '치즈 ∨ 가방에 ∨ 들어간다? 치즈가 가방 속으로 쏙 들어가 버렸어요!' }, max: 2, hint: '누가 들어가나요? 어디에 들어가나요?', e: { fix: [4], ok: [[2, 4]], hint: '뒤쪽은 띄어 놓았어요. 앞쪽에서 한 곳을 찾아봐요.' } },
  나물: { text: '나물좀주세요', see: '목이 너무 말라요.', ok: [[0], [0, 2]], odd: { 1: '나물 ∨ 좀 주세요? 하늘에서 나물이 우수수 떨어졌어요!', '1,2': '나물 ∨ 좀 ∨ 주세요? 하늘에서 나물이 우수수 떨어졌어요!' }, max: 2, hint: '목이 마를 때 무엇이 필요하지요?', e: { fix: [2], ok: [[0, 2]], hint: '뒤쪽은 띄어 놓았어요. 필요한 것은 물이에요.' } },
  아기: { text: '아기가죽을먹는다', see: '아기가 배가 고파서 숟가락을 들었어요.', ok: [[2], [2, 4]], odd: { 1: '아기 ∨ 가죽을 먹는다? 가죽은 먹는 것이 아니에요!', '1,4': '아기 ∨ 가죽을 ∨ 먹는다? 가죽은 먹는 것이 아니에요!' }, max: 2, hint: '누가 먹나요? 무엇을 먹나요?', e: { fix: [4], ok: [[2, 4]], hint: '뒤쪽은 띄어 놓았어요. 앞쪽에서 한 곳을 찾아봐요.' } },
};
const NL = [[NOTE.치즈, NOTE.나물], [NOTE.나물, NOTE.아기], [NOTE.아기, NOTE.치즈]];
// ③ 짝이 맞는 모둠(짝수) / 하나가 남는 모둠(홀수)
const EVEN = { want: 0, t: '둘씩 짝을 지으면 남는 친구가 없는 모둠을 모두 골라요' }, ODD = { want: 1, t: '둘씩 짝을 지으면 하나가 남는 모둠을 모두 골라요' }, TEAM = [[[EVEN, [12, 7, 18, 15, 4, 11]], [ODD, [9, 14, 17, 20, 13, 6]]], [[EVEN, [16, 9, 5, 20, 13, 8]], [ODD, [11, 18, 3, 10, 19, 12]]], [[EVEN, [10, 17, 14, 3, 19, 6]], [ODD, [15, 8, 7, 16, 20, 5]]]].map((q) => q.map(([k, L]) => ({ k, L, e: { L: L.slice(0, 4), dot: 1 } })));
// ⑤ a − □ − c = d 또는 a − b − □ = d
const S3 = (a, x, c, d, mid = true) => ({ a, x, c, d, eq: mid ? `${a} - □ - ${c} = ${d}` : `${a} - ${c} - □ = ${d}`, ans: [x], text: mid ? `고양이 ${a}마리 가운데 몇 마리가 건너고, ${c}마리가 또 건넜어요. ${d}마리가 남았어요.` : `고양이 ${a}마리 가운데 ${c}마리가 건너고, 몇 마리가 또 건넜어요. ${d}마리가 남았어요.`, title: mid ? '처음에 몇 마리가 건넜을까요?' : '나중에 몇 마리가 건넜을까요?', e: { eq: `${a} - ${d} = □\n${a - d} - ${c} = □`, ans: [a - d, x], title: '모두 몇 마리가 건넜는지부터 알아봐요', ez: 1 } }), CROSS = [[S3(9, 2, 3, 4), S3(8, 4, 3, 1, false)], [S3(8, 3, 2, 3), S3(9, 2, 5, 2, false)], [S3(9, 2, 4, 3, false), S3(7, 4, 1, 2)]];
const WAY = [[1, 6], [2, 5], [3, 4]], sorted = (v) => [...v].sort((a, b) => a - b).join();
const END = { title: '네 번째 이야기 끝!', words: SENT, next: '다음 이야기: 드르렁, 누구지?', pic: 'book5', alt: '냇물 건너편에서 잠든 커다란 그림자', piece: '숲속 어딘가에 있어요' };
const hats = () => ['v0', 'v1', 'v2'].forEach((k, i) => { const c = A[k]; if (!c || c.hat) return; c.hat = 1; wear(c, blob(['#6fa58c', '#d98a5a', '#e58bb0'][i], .085, [1.3, .66, 1.3]), [0, .452, -.005]); });
const out = () => { join_('솔', DOOR[1][0], DOOR[1][1]); join_('도', DOOR[2][0], DOOR[2][1]); join_('방', DOOR[0][0], DOOR[0][1]); hats(); };
const bowl = () => { const g = mesh('Bowl'); g.userData.k = .42; return g; };

export default tale({
  n: 4, place: LAND.village, who: '끼', all: '솔도방', text: D4, end: END, pics: ['cat-orange'], set: (p) => dressVillage(p, { sign: '오늘 밤에\n고양이가죽을\n먹으러 온다' }),
  state(i, p) { P = p; if (past('sign')) { out(); P.sign.userData.set('오늘 밤에\n고양이가 죽을\n먹으러 온다'); } },
  scenes: [
    ['come', '조용한 마을', [-5.0, -1.9], async () => { music('title'); await line(-5.2, -1.9, { now: true, w: 5 }); shot({ x: -1, y: .6, h: 1.0, w: 9.5, pit: 17 }, { now: true }); await wait(1.0); line(-3.2, -1.3, { cam: false, v: 1.6 }); await wait(2.6); shot({ x: -2.8, y: -.6, h: .5, w: 5.4, pit: 24 }); await talk('ea', 1, 2); shot({ x: -1.5, y: .1, h: .5, w: 4.6, pit: 26 }); await talk('ea', 3, 3); shot({ x: -1, y: 1.6, h: .7, w: 8.6, pit: 19 }); await talk('ea', 4); }],
    ['knock', '똑똑 두드리기', [-2.6, -1.1], async () => { music('fun'); const V = [['솔', 1], ['도', 2], ['방', 0]]; await meet('door', '집마다 가서 똑똑 두드려요', V.map(([w, h], i) => ({ m: { x: DOOR[h][0], y: DOOR[h][1] + .1, h: 0, feel() { knock(P, h); }, faceTo: () => 0 }, t: ['eb' + (i + 1)], verb: '똑똑' })), 1, 'Rk1'); }],
    ['note', '① 붙어 있는 쪽지', HOME, async () => {
      music('board'); await line(...HOME); await talk('ec'); await alone({ id: 'note', q: '① 붙어 있는 쪽지', L: NL, one: (it, easy, halt) => space({ q: '① 붙어 있는 쪽지', sk: 'space', title: '뜻이 통하게 띄어 읽을 곳을 눌러요', ...it }, halt), hit: (s, k, now) => { if (now) return; const it = NL[s % 3][k - 1], c = G.team[s]; churn(.5); if (it === NOTE.나물) { spray(DOOR[1][0], DOOR[1][1] - .1, .5, 14); sfx('splash', { v: .5 }); } else if (it === NOTE.아기) boom(DOOR[2][0], DOOR[2][1], .6); else { boom(DOOR[0][0], DOOR[0][1], .6); knock(P, 0); } void c; } });
      out(); await line(-.7, -.9); glad('joy', 2); await talk('ed');
    }],
    ['sign', '② 팻말의 진짜 뜻', HOME, async () => {
      music('board'); await line(-1.6, -1.35, { look: P.sign ? { x: -3, y: -.7 } : null, dy: .5, w: 6 }); await talk('ee');
      await vote({ id: 'sign', q: '② 팻말의 진짜 뜻', sk: 'space', cols: 1, title: '팻말을 어떻게 띄어 읽어야 할까요?', text: '오늘밤에고양이가죽을먹으러온다', cards: [{ t: '고양이 ∨ 가죽을 ∨ 먹으러 온다', why: '가죽을 먹는다고요? 이웃들이 들려준 이야기와 맞지 않아요.' }, { t: '고양이가 ∨ 죽을 ∨ 먹으러 온다', ok: 1 }, { t: '고양 ∨ 이가죽을 ∨ 먹으러 온다', why: '‘이가죽’이 무엇일까요? 뜻이 통하지 않아요.' }], easy: [0, 1], clues: [{ t: '맛있는 호박죽을 한 솥 가득 끓였어.' }, { t: '이웃 마을 고양이가 놀러 온댔어.' }, { t: '그릇과 숟가락을 많이 준비하자고 했어.' }], done: '고양이가 죽을 먹으러 온다! 무서운 말이 아니었어요.' });
      P.sign.userData.set('오늘 밤에\n고양이가 죽을\n먹으러 온다'); boom(-3.05, -.8, .9); glad('wow', 2); await talk('ef');
    }],
    ['bowl', '그릇 모으기', HOME, async () => { music('fun'); await hunt({ id: 'bowl', text: '풀밭에서 그릇을 찾아요', say: 'Rk2', n: 2, at: [[-4.6, -.6], [-3.6, -2.6], [-1.7, -2.7], [.3, -2.6], [2.2, -2.3], [3.3, .05], [-2.4, .95], [-.75, 1.75]], make: bowl }); }],
    ['team', '③ 짝이 맞는 모둠', HOME, async () => {
      music('board'); await line(-.7, -.95); await talk('eg'); await alone({ id: 'team', q: '③ 짝이 맞는 모둠', L: TEAM, one: (it, easy, halt) => picks({ q: '③ 짝이 맞는 모둠', sk: 'even', multi: true, cls: easy ? '' : 'big', cols: easy ? 2 : 3, title: it.k.t, cards: it.L.map((n) => ({ t: `${n}마리`, svg: it.dot ? pairsOf(n) : null, ok: n % 2 === it.k.want, tag: '짝수와 홀수를 바꾸어 고름', why: n % 2 ? `${n}마리는 둘씩 짝을 지으면 한 마리가 남아요.` : `${n}마리는 둘씩 짝을 지으면 남는 친구가 없어요.` })), less: '더 있어요! 빠진 모둠을 찾아봐요.', hint: '낱개의 수만 봐도 알 수 있어요. 둘씩 묶어 봐요.' }, halt) });
      const L = everyone(); sfx('fanfare', { v: .5 }); for (const m of L) { m.clip = m.d ? ['Dance_Loop'] : null; } const f = each_((dt) => { for (const m of L) m.want = (m.want || 0) + dt * 2.2; }); await wait(3); f(); for (const m of L) { m.clip = null; m.want = 0; } await talk('eh');
    }],
    ['two', '④ 함께 건널 두 집', HOME, async () => {
      music('board'); await line(1.6, -1.5, { look: { x: 5, y: -1.2 }, w: 6.4 }); await talk('ei'); await pairs({ id: 'two', q: '④ 함께 건널 두 집', sk: 'even', cols: 4, title: '두 집을 합하면 둘씩 짝이 딱 맞아요. 어느 두 집일까요?', cards: [3, 5, 6, 7].map((v, i) => ({ v, pic: 'house' + 'abcd'[i], t: `${v}마리` })), ok: (a, b) => (a.v + b.v) % 2 === 0, need: 3, easy: [0, 1, 2], easyNeed: 1, eq: (a, b) => `${a.v} + ${b.v} = ${a.v + b.v}`, yes: (a, b) => `${a.v}마리와 ${b.v}마리를 모으면 ${a.v + b.v}마리! 짝이 딱 맞아요.`, why: (a, b) => `${a.v}마리와 ${b.v}마리를 모으면 ${a.v + b.v}마리예요. 둘씩 짝을 지으면 한 마리가 남아요.` });
      shot({ x: 4.6, y: -1.0, h: .4, w: 5.6, pit: 28 }); await walkers(6); await talk('ej');
    }],
    ['cross', '⑤ 건너간 고양이', [1.6, -1.5], async () => {
      music('board'); await alone({ id: 'cross', q: '⑤ 건너간 고양이', L: CROSS, one: (it, easy, halt) => nums({ q: '⑤ 건너간 고양이', sk: 'sub3', title: it.title, text: it.text, read: false, vis: it.ez ? dots(it.a, it.a - it.d) : '', eq: it.eq, ans: it.ans, max: 1, hint: '남은 고양이부터 거꾸로 생각해 봐요. 모두 몇 마리가 건넜나요?', why: (U) => (U[0] === it.a - it.d && !it.ez ? `${it.a - it.d}마리는 두 번에 건넌 고양이를 모두 합한 수예요.` : '빈칸에 그 수를 넣고 앞에서부터 차례로 빼 봐요.') }, halt), at: [1.5, -2.2] }); await talk('ek');
    }],
    ['dict', '⑥ 받아쓰기', HOME, async () => { music('board'); await line(-.7, -.95); await talk('el'); if (!has('solo.dict')) await hearSentence(A.v2); await dictation({ q: '⑥ 받아쓰기', parts: SENT, focus: ['ㅇㄹ', 'ㄱㅌ', 'ㄴㄹㅈ'], wrong: [null, (t) => (t[0] === '가' || t === '가치' ? { t: `맷돌이 ‘${t}’로 읽었어요. 소리는 [가치]이지만 글자는 달라요. ‘같다’, ‘같아요’를 떠올려 봐요.`, id: 'Rs2' } : null), null] }); const L = Array.from({ length: 7 }, (_, i) => { const c = sheet(.34, .62, (g, w, h) => { g.fillStyle = '#fffaf0'; g.fillRect(0, 0, w, h); g.strokeStyle = '#e58bb0'; g.lineWidth = 26; g.strokeRect(13, 13, w - 26, h - 26); g.fillStyle = '#5a3624'; g.font = '92px Jua, sans-serif'; g.fillText('우리 같이', w / 2, h * .36); g.fillText('놀자!', w / 2, h * .70); }); G.scene.add(c); return c; }); sfx('swish'); shot({ x: 1.2, y: .2, h: .9, w: 7, pit: 18 }); await tween(2.6, (u) => L.forEach((c, i) => { const v = Math.max(0, Math.min(1, u * 1.5 - i * .07)); c.position.copy(at(-1 + v * 9 + i * .1, -.6 + v * 2 + Math.sin(i * 2) * .8, .6 + v * 2.4 + Math.sin(u * 9 + i) * .15)); c.rotation.set(-.2, u * 5 + i, Math.sin(u * 7 + i) * .4); c.scale.setScalar(v > .98 ? .001 : 1); })); L.forEach((c) => G.scene.remove(c)); await talk('em'); }],
    ['table', '⑦ 두 상에 차리기', HOME, async () => {
      music('board'); await line(-.7, -.95); await talk('en'); await ways({ id: 'tb', q: '⑦ 두 상에 차리기', sk: 'sub3', title: '아홉 그릇을 두 상에 놓고 두 그릇을 남겨요. 방법 세 가지를 찾아요', vis: '', n: 2, eq: '9 - □ - □ = 2', need: 3, easyNeed: 2, easy: { 0: 3 }, same: true, max: 8, ok: (v) => 9 - v[0] - v[1] === 2, why: (v) => { const t = 9 - v[0] - v[1]; return t < 0 ? `그릇이 모자라요. 두 상에 놓은 그릇이 ${v[0] + v[1]}개예요.` : `${t}그릇이 남아요. 두 그릇만 남아야 해요.`; }, hint: '두 상에 놓을 그릇은 모두 몇 개인가요?', sol: (F, fix) => { const U = F.map(sorted); if (fix[0] === 3) return [3, 4]; return WAY.find((v) => !U.includes(sorted(v))); }, easyNeed: 1 });
      const T = [[-2.6, -1.9], [.7, -1.9]].map(([x, y]) => { const t = prop('Plat', x, y, { s: .42 }); t.scale.y = .9; return t; }), B = Array.from({ length: 9 }, (_, i) => prop('Bowl', i < 3 ? -2.85 + i * .25 : i < 7 ? .35 + (i - 3) * .24 : -1.75 + (i - 7) * .5, i < 7 ? -1.9 - (i % 2) * .14 : -.35, { s: .26, h: i < 7 ? .10 : 0 })); P.food = [...T, ...B]; await talk('eo'); await taps_({ id: 'eat', label: '냠냠!', n: 6, say: 'Rk3', hit: (s, n) => { const c = G.team[s]; sfx('get', { v: .4, r: .9 + n * .05 }); c?.d.hit?.({ k: .15, lines: false }); c?.feel('joy', 1.2, true); if (c) stars(c.x, c.y, .5, 4, '#f2c46a'); } }); glad('joy', 3);
    }],
    ['end', '끝 장면', HOME, async () => {
      music('board'); await line(-.7, -.95); await talk('ep', 1, 3); music(null); shake(1.4); sfx('drum', { r: .6 }); puff(5.4, -.6, .3, 10, 1.6); await talk('ep', 4, 4); glad('fluster', 2); await talk('ep', 5, 5); shot({ x: 6.2, y: -.4, h: .5, w: 6, pit: 24 }, { speed: 1.4 }); const M = [...cats(), A.ch, A.kk]; await talk('ep', 6); M.forEach((m, i) => { wait(i * .35).then(() => walk(m, 3.7, -1.25, { v: 2, direct: true })).then(() => walk(m, 6.4, -1.0 + (i % 3) * .3, { v: 1.8, direct: true })); }); await wait(4.4); await curtain(END);
    }],
  ],
});
const each_ = (f) => { G.every.push(f); return () => { const i = G.every.indexOf(f); if (i >= 0) G.every.splice(i, 1); }; };
/** 작은 고양이들이 둘씩 다리를 건넘 */
async function walkers(n) { const L = Array.from({ length: n }, (_, i) => { const g = blob(['#f0a860', '#8d8794', '#f3e2c8', '#6b5a52'][i % 4], .13, [1, 1.25, 1]), e = [-1, 1].map((k) => { const q = blob(['#f0a860', '#8d8794', '#f3e2c8', '#6b5a52'][i % 4], .045, [1, 1.3, .8]); q.position.set(k * .07, .27, 0); return q; }); g.add(...e); G.scene.add(g); return g; }); await tween(4.2, (u) => L.forEach((g, i) => { const v = Math.max(0, Math.min(1, u * 1.35 - Math.floor(i / 2) * .13)), x = lerp(BR[0] - 1.6, BR[1] + 1.6, v), y = BR[2] + (i % 2 ? .16 : -.16); g.position.copy(at(x, y, height(x, y) + Math.abs(Math.sin(v * 30)) * .07)); g.visible = v > 0 && v < 1; })); L.forEach((g) => G.scene.remove(g)); }
void MX; void MY; void face; void THREE; void put1; void gone; void grow; void spots; void puff; void E;
