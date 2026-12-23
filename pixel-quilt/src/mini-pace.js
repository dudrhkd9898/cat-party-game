// 느린 기기에서 미니게임 화면을 조금씩 덜 촘촘하게(2026-12-23): 45장 평균이 24ms 를 넘으면 한 단계씩 낮춤. 게임이 매 장면 부름. .k = 지금 촘촘함(1 → 0.5)
export function createPace(fit) {
  let n = 0, sum = 0, last = 0; const P = { k: 1, tick(now) { const d = now - last; last = now; if (d <= 0 || d > 400) return; sum += d; if (++n < 45) return; const a = sum / n; n = sum = 0; if (a > 24 && P.k > 0.5) { P.k = Math.max(0.5, P.k * 0.8); fit(); } } }; return P;
}
