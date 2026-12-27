// 섬 말판의 땅 색과 계산(색 표, 지층 줄, 소용돌이). 말판 땅(board-land.js)과 군고구마 언덕(clay-look.js 의 hill)이 같이 씀
import * as THREE from 'three';

/** 높이마다 윗면 색 [높이 m, 안쪽, 물가 안쪽, 가장자리]와 바위 색 [높이 m, 밝은 쪽, 그늘 쪽] */
export const PAL = {
  top: [[0.25, '#f2cdae', '#f2cdae', '#fdeccf'], [0.95, '#f9d8ae', '#f6d2a6', '#fffbea'], [1.45, '#b5da7e', '#86d09c', '#fffbd0'], [9.0, '#a6d98b', '#7fcfa6', '#fbfcd6'], [15.5, '#a9d8a0', '#8ad0b0', '#fdfdea'], [17.5, '#f3aec2', '#f0b6d0', '#fffcff'], [25.0, '#f6b6c8', '#f3bcd2', '#ffffff']],
  rock: [[0.0, '#e2b8b4', '#b48ca8'], [3.5, '#d3a5bb', '#a07fae'], [8.0, '#b796c8', '#876db0'], [13.0, '#aa9bd0', '#7c6eb3'], [18.0, '#b493cd', '#8066b0'], [25.0, '#cc9cc8', '#9068ac']],      // 2026-12-25: 분홍 → 연보라 → 하늘빛 보라 → 다시 분홍
  line: '#6d5394', nose: '#efcbdc', under: '#8d79b8', shade: '#7a63a8',
  sky: { uSkyTL: '#f7ecad', uSkyTR: '#fbf0b4', uSkyHL: '#ffdccb', uSkyHR: '#ffe4cd', uSunGlow: '#241a08', uSeaNear: '#86d3cf', uSeaMid: '#a6e2d8', uSeaFar: '#d9ead6', uFoam: '#fffaf2' },
};
const V = (x, y, z) => new THREE.Vector3(x, y, z), hex = (h) => V(...[1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255));
const ramp = (name, stops, k) => `vec3 ${name}(float h){ vec3 c = ${v3(stops[0][k])}; ${stops.slice(1).map((s, i) => `c = mix(c, ${v3(s[k])}, smoothstep(${stops[i][0].toFixed(2)}, ${s[0].toFixed(2)}, h));`).join(' ')} return c; }`;
export const v3 = (h) => { const c = hex(h); return `vec3(${c.x.toFixed(4)}, ${c.y.toFixed(4)}, ${c.z.toFixed(4)})`; };
export const GL = `varying vec3 vLp, vLn; varying vec4 vLc;
float lH(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float lN(vec2 p){ vec2 i = floor(p), f = p - i; f = f * f * (3.0 - 2.0 * f); return mix(mix(lH(i), lH(i + vec2(1, 0)), f.x), mix(lH(i + vec2(0, 1)), lH(i + vec2(1, 1)), f.x), f.y); }
${ramp('lIn', PAL.top, 1)}
${ramp('lWet', PAL.top, 2)}
${ramp('lRim', PAL.top, 3)}
${ramp('lRk', PAL.rock, 1)}
${ramp('lRd', PAL.rock, 2)}
/** 소용돌이 자국: 칸마다 가운데를 흩어 놓고 감겨 들어가는 부드러운 줄 */
float lSwirl(vec2 p){ float o = 0.0; vec2 g = floor(p);
  for (int i = -1; i <= 1; i++) for (int j = -1; j <= 1; j++) { vec2 c = g + vec2(i, j), d = p - c - 0.5 - 0.42 * (vec2(lH(c), lH(c + 7.7)) - 0.5); float r = length(d), R = 0.42 + 0.22 * lH(c + 3.1);
    if (r < R) o = max(o, smoothstep(0.25, 0.95, sin(atan(d.y, d.x) * (lH(c + 1.3) > 0.5 ? 1.0 : -1.0) + r / R * 19.0)) * smoothstep(R, R * 0.6, r) * smoothstep(0.0, 0.12, r)); }
  return o; }
vec3 lTop(){ float n = lN(vLp.xz * 0.9) * 0.6 + lN(vLp.xz * 2.3) * 0.4, h = vLp.y + (n - 0.5) * 0.3, up = vLn.y;
  vec3 c = mix(lIn(h), lWet(h), smoothstep(0.25, 0.75, vLc.b + (n - 0.5) * 0.35)); c *= 1.0 + (lN(vLp.xz * 0.45 + 9.0) - 0.5) * 0.10;
  float s = lSwirl(vLp.xz * 0.62) * 0.075 * smoothstep(1.2, 1.6, vLp.y); c *= vec3(1.0 - s, 1.0 - s * 1.15, 1.0 - s * 0.5);
  float e = smoothstep(0.30, 0.80, vLc.g + (n - 0.5) * 0.34); c = mix(c, lRim(h), max(e, smoothstep(0.82, 0.45, up)));
  c = mix(c, c * vec3(0.86, 0.80, 0.93), smoothstep(0.35, 0.95, vLc.a) * 0.75);
  return mix(c, ${v3(PAL.under)}, smoothstep(0.12, -0.55, up) * 0.55); }
vec3 lRock(){ vec3 p = vLp; float up = vLn.y; vec3 c = mix(lRd(p.y), lRk(p.y), smoothstep(-0.55, 0.5, up + (lN(vec2(p.x + p.z, p.y) * 0.7) - 0.5) * 0.5)); c = mix(c, c * 1.12 + 0.03, smoothstep(0.45, 0.9, up));
  { float w = lN(vec2((p.y + 0.5 * sin(p.x * 0.35 + p.z * 0.3)) * 0.85, 5.0)); c *= mix(vec3(0.94, 0.995, 1.05), vec3(1.07, 0.985, 0.985), smoothstep(0.25, 0.75, w)); }      // 넓은 띠마다 분홍 쪽 / 하늘 쪽으로 조금씩
  // 지층 줄: 물결치는 높이를 0.24m 자리마다 나누고 몇 줄은 뺌. 줄은 가늘고 가운데만 진하며 군데군데 옅어짐, 줄 사이 띠는 밝기가 조금씩 다름
  float a = p.x * 0.55 + p.z * 0.42, z = (p.y + 0.30 * (lN(vec2(a, p.z * 0.35)) - 0.5) * 2.0 + 0.10 * sin(a * 2.7 + p.z) + 0.05 * (lN(vec2(p.x - p.z, p.y) * 3.1) - 0.5)) / 0.24;
  float k = floor(z), side = 1.0 - smoothstep(0.55, 0.85, abs(up)), fw = max(fwidth(z), 1e-4), ln = 0.0, band = 0.0;
  for (int j = 0; j <= 1; j++) { float q = k + float(j); if (lH(vec2(q, 3.0)) < 0.42) continue; float y = q + (lN(vec2(a * 0.8 + q * 5.1, q)) - 0.5) * 0.7, d = abs(z - y); ln = max(ln, (1.0 - smoothstep(0.07, 0.07 + max(0.10, fw), d)) * (0.45 + 0.55 * lH(vec2(q, 8.0))) * smoothstep(0.22, 0.45, lN(vec2(a * 1.3 + q * 3.3, q * 1.7)))); }
  band = lN(vec2(z * 0.34, 2.0)) - 0.5; c *= 1.0 + band * 0.13 * side; return mix(c, ${v3(PAL.line)}, ln * side * 0.42 * min(1.0, 0.25 / fw)); }
`;
