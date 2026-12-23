// 둥근 덩어리 여러 개로 만든 물건을 그리는 작은 WebGL(three.js 없이). 빛은 주사위(dice-gl.js)와 같음. pad-things.js 의 레버·상자가 씀
// 덩어리 = {h: [가로·높이·깊이의 절반], r: 모서리 둥글기, p: 자리, m: 돌림(3×3, 기둥 순서, 없으면 그대로), c: '#색', e: 스스로 빛남 0~1, a: 투명도}. 막대·공도 h 와 r 로 만듦
// draw({x, y(원점의 화면 점), s(1 이 몇 점), pitch(내려다보는 각), k: [눌림·늘어남 셋], lean(위로 갈수록 옆으로), parts})
const VS = `attribute vec3 n, s; uniform vec3 h, p, k; uniform mat3 m; uniform float r, scale, lean, cp, sp; uniform vec2 c, res; varying vec3 vN;
void main(){ vec3 w = p + m * (s * max(h - r, 0.0) + n * r); w.x += lean * w.y; w *= k; vec3 q = normalize(m * n / k); vN = vec3(q.x, q.y * cp - q.z * sp, q.y * sp + q.z * cp);
  vec3 v = vec3(w.x, w.y * cp - w.z * sp, w.y * sp + w.z * cp); float f = 1.0 / (1.0 - v.z * 0.07); vec2 o = c + vec2(v.x, -v.y) * scale * f; gl_Position = vec4(o.x / res.x * 2.0 - 1.0, 1.0 - o.y / res.y * 2.0, -v.z * 0.1, 1.0); }`;
const FS = `precision mediump float; varying vec3 vN; uniform vec4 col; uniform float e;
void main(){ vec3 N = normalize(vN); float w = dot(N, normalize(vec3(-0.45, 0.75, 0.62))) * 0.5 + 0.5; vec3 sh = mix(vec3(0.66, 0.50, 0.50), vec3(1.0), smoothstep(0.12, 0.92, w));
  vec3 c = mix(col.rgb * sh * 1.05 + pow(max(dot(N, normalize(vec3(-0.3, 0.55, 1.0))), 0.0), 34.0) * 0.14, col.rgb, e); gl_FragColor = vec4(c * col.a, col.a); }`;
/** 여덟 귀퉁이로 갈라 놓은 공: 귀퉁이를 h 만큼 벌리면 둥근 상자가 됨 */
function mesh(N = 4) {
  const V = [], I = [], half = Array.from({ length: N + 1 }, (_, i) => Math.tan(i / N * 0.7854)), L = [...half.slice().reverse().map((a) => [-a, -1]), ...half.map((a) => [a, 1])];
  for (const [ax, u, v] of [[0, 1, 2], [1, 2, 0], [2, 0, 1]]) for (const f of [1, -1]) { const o = V.length / 6, C = L.length;
    for (const [b, sb] of L) for (const [a, sa] of L) { const n = [0, 0, 0], s = [0, 0, 0]; n[ax] = f; n[u] = a; n[v] = b; s[ax] = f; s[u] = sa; s[v] = sb; const l = Math.hypot(...n); V.push(...n.map((q) => q / l), ...s); }
    for (let j = 0; j < C - 1; j++) for (let i = 0; i < C - 1; i++) { const a = o + j * C + i, b = a + 1, c = a + C, d = c + 1; I.push(a, b, d, a, d, c); } }
  return [new Float32Array(V), new Uint16Array(I)];
}
const ID = [1, 0, 0, 0, 1, 0, 0, 0, 1], rgb = new Map(), color = (c) => { if (!rgb.has(c)) rgb.set(c, [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16) / 255)); return rgb.get(c); };
export const rotX = (a) => { const c = Math.cos(a), s = Math.sin(a); return [1, 0, 0, 0, c, s, 0, -s, c]; }, rotZ = (a) => { const c = Math.cos(a), s = Math.sin(a); return [c, s, 0, -s, c, 0, 0, 0, 1]; };
export function createClay(canvas) {
  const gl = canvas.getContext('webgl', { alpha: true, antialias: true, premultipliedAlpha: true }), pr = gl.createProgram();
  for (const [t, src] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]]) { const o = gl.createShader(t); gl.shaderSource(o, src); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); gl.attachShader(pr, o); }
  gl.linkProgram(pr); gl.useProgram(pr); const U = {}; for (const n of ['h', 'p', 'k', 'm', 'r', 'scale', 'lean', 'cp', 'sp', 'c', 'res', 'col', 'e']) U[n] = gl.getUniformLocation(pr, n);
  const [V, I] = mesh(); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, V, gl.STATIC_DRAW); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, I, gl.STATIC_DRAW);
  for (const [n, o] of [['n', 0], ['s', 12]]) { const a = gl.getAttribLocation(pr, n); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 3, gl.FLOAT, false, 24, o); }
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.enable(gl.DEPTH_TEST); let W = 1, H = 1;
  return {
    resize(w, h, dpr) { W = w; H = h; canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr); gl.viewport(0, 0, canvas.width, canvas.height); },
    draw(o) {
      gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); if (!o) return;
      gl.uniform2f(U.res, W, H); gl.uniform2f(U.c, o.x, o.y); gl.uniform1f(U.scale, o.s); gl.uniform1f(U.cp, Math.cos(o.pitch)); gl.uniform1f(U.sp, Math.sin(o.pitch));
      for (const q of o.parts) { const see = q.a == null || q.a >= 1; gl.depthMask(see); gl.uniform3fv(U.k, o.k); gl.uniform1f(U.lean, o.lean || 0); gl.uniform3fv(U.h, q.h); gl.uniform1f(U.r, q.r); gl.uniform3fv(U.p, q.p); gl.uniformMatrix3fv(U.m, false, q.m || ID); gl.uniform4f(U.col, ...color(q.c), q.a ?? 1); gl.uniform1f(U.e, q.e || 0); gl.drawElements(gl.TRIANGLES, I.length, gl.UNSIGNED_SHORT, 0); }
      gl.depthMask(true);
    },
    /** 물건 안의 자리 → 화면 점 */
    at(o, x, y, z = 0) { const k = o.k, w = [(x + (o.lean || 0) * y) * k[0], y * k[1], z * k[2]], c = Math.cos(o.pitch), s = Math.sin(o.pitch), vz = w[1] * s + w[2] * c, f = 1 / (1 - vz * 0.07); return [o.x + w[0] * o.s * f, o.y - (w[1] * c - w[2] * s) * o.s * f]; },
  };
}
