// 시험장: 문제 틀을 하나씩 열어 봄(올리지 않음). 주소 ?lab=1&ch=1&step=이름
import * as K from './kit.js'; import { solo, my, TV } from './co.js'; import { eased } from './ease.js';
const one = (q, f) => solo({ id: q, run: (h) => eased(q, h, (e, x) => f(x, e)) });
export const LAB = {
  picks: () => one('고르기', (h) => K.picks({ q: '고르기', title: '둘씩 짝 지을 수 있는 수를 모두 골라요.', multi: true, cols: 3, cards: [8, 13, 16, 5, 20, 11].map((n) => ({ t: n, ok: n % 2 === 0, why: `${n}은 하나가 남아요.`, cls: 'big' })) }, h)),
  read: () => one('읽기', (h) => K.picks({ q: '읽기', title: '글쓴이가 정말 하고 싶은 말은 무엇일까요?', text: '생선 가게 아저씨께.\n바다가 추워져서 물고기가 깊은 곳으로 갔어요.\n아기 갈매기들이 배가 고파서 울어요.\n남은 생선이 있으면 나누어 주세요.', cols: 1, cards: [{ t: '바다가 추워졌어요.', why: '그건 있었던 일이에요.' }, { t: '생선을 나누어 주세요.', ok: true }, { t: '아저씨가 보고 싶어요.' }] }, h)),
  spell: () => one('바르게', (h) => K.spellPick({ title: '창고의 앞쪽', word: '앞', wrong: ['압', '앗'], halt: h })),
  order: () => one('차례', (h) => K.order({ q: '차례', title: '낱말을 놓아 문장을 만들어요.', items: ['나는', '꼬리를 밟혀서', '아팠어.'], extra: ['너는'], answers: [[0, 1, 2]] }, h)),
  nums: () => one('수', (h) => K.nums({ q: '수', title: '10을 먼저 만들고 남은 수를 더해요.', eq: '8 + 5 = 10 + □ = □', ans: [3, 13], hint: '5를 2와 3으로 갈라 봐요.' }, h)),
  story: () => one('식', (h) => K.nums({ q: '식', title: '이야기에 알맞은 식을 만들어요.', text: '물고기가 25마리 있었어요. 4마리가 더 왔어요.', eq: '□ ◇ □ = □', ans: [25, '+', 4, 29] }, h)),
  space: () => one('띄어', (h) => K.space({ q: '띄어', title: '치즈가 방으로 들어가게 띄어 읽어요.', text: '치즈가방에들어간다.', ok: [[2], [2, 4]], odd: { 1: '치즈가 가방에 들어갔어요!' }, pic: 'cat-orange' }, h)),
  clock: () => one('시계', (h) => K.clock({ q: '시계', title: '4시 30분이 되게 바늘을 돌려요.', h: 4, m: 30 }, h)),
  read2: () => one('시계 읽기', (h) => K.clock({ q: '시계 읽기', title: '시계가 몇 시 몇 분인지 적어요.', h: 2, m: 30, mode: 'read' }, h)),
  pattern: () => one('무늬', (h) => K.pattern({ q: '무늬', title: '빈 곳에 들어갈 등불을 놓아요.', seq: ['가', '나', '나', '가', '나', '나', '가', '나', '나'], blanks: [5, 7], unit: 3, pal: PAL }, h)),
  make: () => one('만들기', (h) => K.makePattern({ q: '만들기', title: '나만의 규칙으로 등불을 걸어요.', pal: PAL }, h)),
  free: () => one('글', (h, e) => K.free({ q: '글', title: '마음을 담아 써 봐요.', ask: '불독에게 하고 싶은 말을 까닭과 함께 써요.', starters: ['나는', '왜냐하면', '좋겠어요'], easy: e, draw: true }, h)),
  vote: () => K.vote({ id: 'v', q: '의논', title: '어떤 말일까요?', cols: 3, cards: ['반짝반짝', '살랑살랑', '초롱초롱', '데굴데굴', '펄럭펄럭', '콩콩'].map((t, i) => ({ t, ok: !i })), clues: [{ t: '별이 □□□□ 빛나.' }, { t: '눈이 □□□□ 빛나.' }, { t: '닦은 그릇이 □□□□ 빛나.' }], easy: [0, 1, 3] }),
  ways: () => K.ways({ id: 'w', q: '나누기', title: '간식 13개를 둘로 나누어요.', n: 2, eq: '□ + □ = 13', need: 3, same: true, ok: ([a, b]) => a + b === 13, why: ([a, b]) => `${a} 더하기 ${b}는 ${a + b}예요.`, max: 9, easy: { 0: 9 }, easyNeed: 1, sol: (F, fix) => (fix[0] ? [9, 4] : [[4, 9], [5, 8], [6, 7]][F.length]) }),
  pairs: () => K.pairs({ id: 'p', q: '짝', title: '둘이 가면 짝이 딱 맞는 두 집을 찾아요.', cols: 4, cards: [3, 5, 6, 7].map((v) => ({ v, t: v + '마리' })), ok: (a, b) => (a.v + b.v) % 2 === 0, need: 3, eq: (a, b) => `${a.v} + ${b.v} = ${a.v + b.v}`, why: (a, b) => `${a.v + b.v}마리는 한 마리가 남아요.`, easy: [0, 1, 2], easyNeed: 1 }),
  line: () => K.lineUp({ id: 'l', q: '일기', title: '일이 일어난 차례대로 놓아요.', wide: true, items: ['아침에 치즈가 해변에 갔어요.', '점심때 뗏목을 고쳤어요.', '저녁에 생선을 구웠어요.', '밤에 별을 보았어요.', '이튿날 숲으로 떠났어요.'].map((t) => ({ t })) }),
  cells: () => K.cells({ id: 'c', q: '칠하기', title: '규칙에 맞는 수를 모두 칠해요.', from: 1, to: 50, ok: [3, 13, 23, 33, 43], clues: [{ t: '3부터 시작해.' }, { t: '10씩 커져.' }, { t: '43까지야.' }] }),
};
const PAL = { 가: { svg: '<svg viewBox="0 0 60 60"><circle cx="30" cy="30" r="24" fill="#ee6f5c"/></svg>', n: '빨강' }, 나: { svg: '<svg viewBox="0 0 60 60"><circle cx="30" cy="30" r="24" fill="#4db3b2"/></svg>', n: '파랑' }, 다: { svg: '<svg viewBox="0 0 60 60"><circle cx="30" cy="30" r="24" fill="#ffc440"/></svg>', n: '노랑' } };
void my; void TV;
