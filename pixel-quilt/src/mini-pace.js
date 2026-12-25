// 느린 기기에서 화면을 조금씩 덜 촘촘하게. 말판(title.js)과 모든 미니게임이 매 장면 tick 을 부름. .k = 지금 촘촘함(1 → 0.5)
// 45장 평균이 24ms 를 넘으면 한 단계(많이 느리면 두 단계) 낮추고, 낮춘 것은 다음 화면도 이어받음: 게임마다 처음 몇 초씩 끊기지 않게. 새 화면은 한 단계만 올려서 다시 재 봄
let kept = 1;
const MIN = 0.5, STEP = 0.8;
/** 화면 높이 h(CSS 점)에 쓸 촘촘함: 아무리 촘촘한 화면이어도 세로 1080줄까지만(노트북 화면은 1600줄도 흔해서 그대로 그리면 두 배 넘게 무거움) */
export const dots = (h, max = 2) => Math.min(window.devicePixelRatio || 1, max, 1080 / Math.max(1, h));
export function createPace(fit) {
  let L = [], last = 0;
  const P = { k: Math.min(1, kept / STEP), tick(now) {
    const d = now - last; last = now; if (d <= 0 || d > 400) return; L.push(d); if (L.length < 45) return;
    const S = L.sort((a, b) => a - b).slice(0, 40), a = S.reduce((x, y) => x + y) / S.length; L = [];      // 불러오느라 잠깐 튄 다섯 장은 뺌
    if (a > 24 && P.k > MIN) { P.k = Math.max(MIN, P.k * (a > 38 ? STEP * STEP : STEP)); fit(); } kept = P.k;
  } };
  return P;
}
