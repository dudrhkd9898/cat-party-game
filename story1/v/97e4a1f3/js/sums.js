// 이야기를 식으로 나타내는 문제(14챕터, 수학 놀이): 두 자리 수와 십몇의 덧셈·뺄셈을 섞음
import { nums } from './kit.js';
import { dots, tens } from './art.js';
const eul = (n) => ([0, 1, 3, 6, 7, 8].includes(n % 10) ? '을' : '를');
/** 이야기 하나: a op b, 글 */
export const ST = (a, op, b, text) => { const c = op === '+' ? a + b : a - b; return { a, b, op, text, c, eq: '□ ◇ □ = □', ans: [a, op, b, c], e: { eq: `${a} ◇ ${b} = □`, ans: [op, c], vis: 1 } }; };
/** 그 이야기를 식으로 */
export const storyEq = (q, sk, it, easy, halt) => nums({ q, sk, title: '이야기를 식으로 나타내요', text: it.text, read: false, vis: it.vis ? (it.a < 20 && it.b < 20 ? (it.op === '+' ? dots(it.a) + dots(it.b) : dots(it.a, it.b)) : tens(it.op === '+' ? [it.a, it.b] : [it.a], it.op === '+' ? 0 : it.b)) : '', eq: it.eq, ans: it.ans, accept: easy ? null : (U) => U[1] === it.op && ((U[0] === it.a && U[2] === it.b) || (it.op === '+' && U[0] === it.b && U[2] === it.a)) && U[3] === it.c, soft: '수가 늘어나는 이야기인가요, 줄어드는 이야기인가요?', hint: it.op === '+' ? '수가 늘어나거나 모두 모으는 이야기예요.' : '수가 줄어들거나 견주는 이야기예요.',
  tag: (U) => ((easy ? U[0] : U[1]) !== it.op ? (it.op === '+' ? '더해야 하는데 뺌' : '빼야 하는데 더함') : undefined),
  why: (U) => { const op = easy ? U[0] : U[1]; return op !== it.op ? (it.op === '+' ? '늘어나거나 모두 모으는 이야기예요. 어떤 셈을 해야 할까요?' : '줄어들거나 견주는 이야기예요. 어떤 셈을 해야 할까요?') : U.at(-1) !== it.c ? `${it.a}에 ${it.b}${eul(it.b)} ${it.op === '+' ? '더하면' : '빼면'} 얼마인지 다시 셈해 봐요.`.replace(/^(\d+)에 (\d+)(을|를) 빼면/, '$1에서 $2$3 빼면') : '이야기에 나온 수를 다시 살펴봐요.'; } }, halt);
