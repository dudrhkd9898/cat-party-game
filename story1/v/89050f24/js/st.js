// 이야기를 식으로 나타내는 문제 하나의 값(sums.js 와 문제 은행이 함께 씀)
/** 이야기 하나: a op b, 글 */
export const ST = (a, op, b, text) => { const c = op === '+' ? a + b : a - b; return { a, b, op, text, c, eq: '□ ◇ □ = □', ans: [a, op, b, c], e: { eq: `${a} ◇ ${b} = □`, ans: [op, c], vis: 1 } }; };
