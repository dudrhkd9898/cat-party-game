// 판 길이 고르기(TV 쪽): 섬 그림 위에 길을 짧게/길게 그린다. 카메라가 멈춘 자리(title.js GO_CAM)에서 본 화면 640×360 좌표.
// 길 모양은 길이 차이를 보여 주는 그림일 뿐, 실제 말판 칸 자리는 아님. 큰 점 = 5칸마다 있는 쉼터.
import { en } from './en-glyph.js';
export const LENGTHS = { 20: ['짧은 판', 30], 30: ['긴 판', 45], 5: ['미니게임만', 15] };   // 칸 수: [이름, 걸리는 시간(분, 기획서 5장 어림)]. 5 = 말판 없이 미니게임 다섯 판(ONLY)
export const ONLY = 5, CHOICES = [20, 30, ONLY];
const WAY = {
  20: [[232, 334], [206, 292], [256, 264], [222, 232], [214, 198], [264, 182], [226, 134], [246, 104], [276, 98], [305, 92]],
  30: [[446, 336], [470, 290], [396, 264], [440, 222], [352, 208], [322, 248], [262, 268], [186, 246], [166, 206], [226, 196], [272, 178], [224, 134], [246, 104], [276, 98], [305, 92]],
};
/** 꺾은 점들을 지나는 부드러운 길을 n 토막으로 고르게 나눈 자리 */
function steps(P, n) {
  const L = [], at = (i) => P[Math.min(P.length - 1, Math.max(0, i))];
  for (let i = 0; i < P.length - 1; i++) for (let k = 0; k < 24; k++) {
    const t = k / 24, [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    L.push([0, 1].map((j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3)));
  }
  L.push(P.at(-1)); const S = [0]; for (let i = 1; i < L.length; i++) S.push(S[i - 1] + Math.hypot(L[i][0] - L[i - 1][0], L[i][1] - L[i - 1][1]));
  return { line: L, dots: Array.from({ length: n + 1 }, (_, k) => { const s = S.at(-1) * k / n; let i = S.findIndex((q) => q >= s - 1e-6); if (i < 1) return L[0]; const u = (s - S[i - 1]) / (S[i] - S[i - 1]); return L[i].map((q, j) => L[i - 1][j] + (q - L[i - 1][j]) * u); }) };
}
export function routeSvg(n) {
  if (n === ONLY) return '';
  const { line, dots } = steps(WAY[n], n), d = 'M' + line.map((p) => p.map((q) => q.toFixed(1)).join(' ')).join('L');
  const dot = ([x, y], k) => { const big = k % 5 === 0, r = big ? 6.2 : 4.1; return `<g class="dot" style="animation-delay:${(0.1 + k * 0.7 / n).toFixed(2)}s"><circle cx="${x.toFixed(1)}" cy="${(y + 1.6).toFixed(1)}" r="${r}" fill="#5a3427"/><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r}" fill="${big ? '#ffb13d' : '#fff4da'}" stroke="#5a3427" stroke-width="1.5"/></g>`; };
  const [gx, gy] = dots[n];
  return `<path d="${d}" fill="none" stroke="#5a3427" stroke-width="3.4" stroke-linejoin="round" stroke-linecap="round" opacity=".55"/>${dots.slice(0, n).map(dot).join('')}
    <g class="dot" style="animation-delay:.85s"><path transform="translate(${gx} ${gy}) scale(.3)" d="M-40 6 L-47 -40 L-22 -21 L0 -53 L22 -21 L47 -40 L40 6 Q0 16 -40 6 Z" fill="#ffd23f" stroke="#5a3427" stroke-width="9" stroke-linejoin="round"/></g>`;
}
export const lengthText = (n) => `${en(String(n))}${n === ONLY ? '판' : '칸'} · 약 ${en(String(LENGTHS[n][1]))}분`;
