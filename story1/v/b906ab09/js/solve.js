// 문제 은행(bank.js)의 문제 하나를 화면에 냄: solve(문제, 쉬운지, 신호, 문제 이름) → 푼 값(그만두면 null)
import { nums, picks, order, space, clock, pattern } from './kit.js';
import { pen } from './tale.js';
import { pairsOf } from './art.js';
import { storyEq } from './sums.js';
/** 문제를 냄 */
export async function solve(it, easy, halt, q) {
  const o = { q, ...it, ...(easy && it.e ? it.e : {}) }; delete o.e; if (it.t === 'story') return storyEq(q, it.sk, easy ? { ...it.it, ...it.it.e } : it.it, easy, halt); if (it.t === 'nums') return nums(o, halt); if (it.t === 'order') return order(o, halt); if (it.t === 'space') return space(o, halt); if (it.t === 'clock') return clock(o, halt); if (it.t === 'pattern') return pattern(o, halt);
  if (it.t === 'picks') { o.cards = o.cards.map((c) => (c.dot && o.dot ? { ...c, svg: pairsOf(c.dot) } : { ...c, svg: c.svg || undefined })); return picks(o, halt); }
  /* 빈칸 쓰기는 문장을 읽어 주고(보통, 느리게), 틀리면 다시 읽어 줌 */ return pen({ ...it, pick: it.id ? undefined : it.title, hint: it.tip || it.hintT, hear: it.id ? [['보통', it.id], ['느리게', it.id + 's']] : undefined, wrong: (t, n) => ({ t: `맷돌이 ‘${t}’로 읽었어요. ${n < 2 && it.tip || it.hintT}`, id: it.id }) }, easy, halt, q, { sk: it.sk });
}
