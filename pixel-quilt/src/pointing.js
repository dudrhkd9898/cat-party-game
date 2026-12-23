// 휴대폰으로 TV 를 겨누기(2026-12-23 사용자: 화면이 위로 가게 쥐고 겨눔 + 다섯 곳을 겨눠 보정).
// 휴대폰 화면의 위쪽 변이 향하는 쪽(지금 보이는 화면 기준: 가로로 돌려 쥐었으면 긴 변)을 방위·고개로 재고, 보정 때 겨눈 다섯 곳과 맞춰 TV 화면 자리 [u 오른쪽 +, v 위쪽 +](-1~1, 화면 끝 = ±1)로 바꾼다.
export const SPOTS = [[-0.84, 0.76], [0.84, 0.76], [-0.84, -0.76], [0.84, -0.76], [0, 0]];      // 왼쪽 위 → 오른쪽 위 → 왼쪽 아래 → 오른쪽 아래 → 가운데
const wrapA = (a) => Math.atan2(Math.sin(a), Math.cos(a));
/** 센서 각(도) + 화면이 돌아간 각(도) → [방위(시계 방향 +), 고개(위 +)] 라디안 */
export function pointDir(a, b, g, turn) {
  const r = Math.PI / 180, cA = Math.cos(a * r), sA = Math.sin(a * r), cB = Math.cos(b * r), sB = Math.sin(b * r), cG = Math.cos(g * r), sG = Math.sin(g * r), ux = Math.sin(turn * r), uy = Math.cos(turn * r);
  const E = ux * (cA * cG - sA * sB * sG) - uy * sA * cB, N = ux * (sA * cG + cA * sB * sG) + uy * cA * cB, U = -ux * cB * sG + uy * sB;
  return [Math.atan2(E, N), Math.asin(Math.max(-1, Math.min(1, U)))];
}
/** 세 미지수 최소제곱: y = k0 + k1 x1 + k2 x2 */
function solve(X, y) {
  const M = [0, 1, 2].map((i) => [0, 1, 2].map((j) => X.reduce((s, r) => s + r[i] * r[j], 0)).concat(X.reduce((s, r, k) => s + r[i] * y[k], 0)));
  for (let i = 0; i < 3; i++) { let p = i; for (let r = i + 1; r < 3; r++) if (Math.abs(M[r][i]) > Math.abs(M[p][i])) p = r; [M[i], M[p]] = [M[p], M[i]]; if (Math.abs(M[i][i]) < 1e-9) return null; for (let r = 0; r < 3; r++) if (r !== i) { const f = M[r][i] / M[i][i]; for (let c = i; c < 4; c++) M[r][c] -= f * M[i][c]; } }
  return M.map((r, i) => r[3] / r[i]);
}
const deg = Math.PI / 180;
/** 겨눈 다섯 곳 → 맞춤 값. 거의 안 움직였거나 자리가 뒤죽박죽이면 null(다시) */
export function fitPoints(S) {
  const h0 = S[4][0], X = S.map(([h, e]) => [1, wrapA(h - h0), e]), U = solve(X, SPOTS.map((p) => p[0])), V = solve(X, SPOTS.map((p) => p[1])); if (!U || !V) return null;
  const err = Math.sqrt(X.reduce((s, r, i) => s + (U[0] + U[1] * r[1] + U[2] * r[2] - SPOTS[i][0]) ** 2 + (V[0] + V[1] * r[1] + V[2] * r[2] - SPOTS[i][1]) ** 2, 0) / 5);
  return err < 0.42 && U[1] > 1 / (70 * deg) && U[1] < 1 / (2.5 * deg) && Math.abs(V[2]) > 1 / (50 * deg) && Math.abs(V[2]) < 1 / (1.5 * deg) ? { h0, U, V } : null;
}
/** 보정을 못 했을 때: 가운데만 맞추고 좌우 18도·위아래 11도를 화면 끝으로 봄 */
export const guess = ([h, e]) => ({ h0: h, U: [0, 1 / (18 * deg), 0], V: [-e / (11 * deg), 0, 1 / (11 * deg)] });
export const toScreen = (f, [h, e]) => { const x = wrapA(h - f.h0); return [f.U[0] + f.U[1] * x + f.U[2] * e, f.V[0] + f.V[1] * x + f.V[2] * e]; };
/** 지금 겨누는 곳이 화면 가운데가 되게 */
export function recenter(f, p) { const [u, v] = toScreen(f, p); return { ...f, U: [f.U[0] - u, f.U[1], f.U[2]], V: [f.V[0] - v, f.V[1], f.V[2]] }; }
