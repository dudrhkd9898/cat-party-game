// 말랑한 주사위 한 개를 그리는 작은 WebGL (three.js 없이: 휴대폰 화면이 가볍게 열리도록). pad-step.js 가 씀
// draw(s): s = {x, y(화면 점), size(한 변), q(돌림 [x,y,z,w]), m([a,b,c,d] 눌림·늘어남), mz, pull([x,y] 당긴 만큼, 한 변의 절반이 1), labels(면마다 글자 번호: +x -x +y -y +z -z), shadow, lift, glint(0~1 = 겉면을 훑는 빛)}
// 글자 번호 0 = '출발', 1~6 = 숫자
import { en } from './en-glyph.js';
const VS = `attribute vec3 p, n; attribute vec3 uvf; uniform vec4 q; uniform mat2 m; uniform float mz, size; uniform vec2 pull, c, res; varying vec3 vN; varying vec2 vU; varying float vF, vZ; varying vec2 vP;
vec3 rot(vec3 v){ return v + 2.0 * cross(q.xyz, cross(q.xyz, v) + q.w * v); }
vec3 shape(vec3 v){ v = rot(v); v.xy = m * v.xy; v.z *= mz; float l = length(pull);
  if (l > 0.001) { vec2 d = pull / l, s = vec2(-d.y, d.x); float a = dot(v.xy, d), b = dot(v.xy, s), w = smoothstep(-1.1, 1.15, a);
    float thin = 1.0 - min(l * 0.30, 0.6) * smoothstep(-1.0, 0.7, a); a += l * w * w; b *= thin; v.z *= thin; v.xy = d * a + s * b; }
  return v; }
void main(){ vec3 t = normalize(abs(n.y) < 0.9 ? cross(n, vec3(0,1,0)) : cross(n, vec3(1,0,0))), b = cross(n, t); vec3 o = shape(p);
  vN = normalize(cross(shape(p + t * 0.03) - o, shape(p + b * 0.03) - o)); vU = uvf.xy; vF = uvf.z; vZ = o.z; vP = o.xy;
  float k = 1.0 / (1.0 - o.z * 0.16); vec2 s = c + vec2(o.x, -o.y) * size * 0.5 * k; gl_Position = vec4(s.x / res.x * 2.0 - 1.0, 1.0 - s.y / res.y * 2.0, -o.z * 0.2, 1.0); }`;
const FS = `precision mediump float; varying vec3 vN; varying vec2 vU; varying float vF, vZ; varying vec2 vP; uniform float glint; uniform float lab[6]; uniform sampler2D tex;
void main(){ vec3 N = normalize(vN); float L = dot(N, normalize(vec3(-0.45, 0.75, 0.62))), w = L * 0.5 + 0.5;
  float l = vF < 0.5 ? lab[0] : vF < 1.5 ? lab[1] : vF < 2.5 ? lab[2] : vF < 3.5 ? lab[3] : vF < 4.5 ? lab[4] : lab[5];
  vec2 u = (vec2(mod(l + 0.5, 4.0) - 0.5, floor(l / 4.0 + 0.01)) + vec2(vU.x, 1.0 - vU.y) * 0.98 + 0.01) / vec2(4.0, 2.0);
  vec4 t = texture2D(tex, u); vec3 base = vec3(1.0, 0.93, 0.80); base = mix(base, t.rgb / max(t.a, 0.001), t.a);
  vec3 sh = mix(vec3(0.78, 0.60, 0.50), vec3(1.0), smoothstep(0.12, 0.92, w)); float h = pow(max(dot(N, normalize(vec3(-0.3, 0.55, 1.0))), 0.0), 34.0);
  vec3 c = base * sh * 1.04 + h * 0.10;
  if (glint >= 0.0) { float d = dot(vP, vec2(0.86, 0.51)) - mix(-2.0, 2.3, glint), e = sin(min(glint, 1.0) * 3.1416);   // 겉면을 훑는 빛줄기 둘(굵은 것 + 뒤따르는 가는 것). 크림색 위에서 보이게 그동안 바탕을 살짝 눌러 둠
    float a = 1.0 - smoothstep(0.20, 0.27, abs(d)), b = 1.0 - smoothstep(0.045, 0.085, abs(d + 0.46)); c = mix(c * mix(vec3(1.0), vec3(0.95, 0.86, 0.74), e), vec3(1.0), max(a * 0.92, b * 0.8)); }
  gl_FragColor = vec4(c, 1.0); }`;
const SV = `attribute vec2 p; uniform vec2 c, res, r; varying vec2 v; void main(){ v = p; vec2 s = c + p * r; gl_Position = vec4(s.x / res.x * 2.0 - 1.0, 1.0 - s.y / res.y * 2.0, 0.9, 1.0); }`;
const SF = `precision mediump float; varying vec2 v; uniform float soft, a; void main(){ vec2 d = abs(v) - (1.0 - soft) * 0.62; float e = length(max(d, 0.0)) / max(soft + 0.12, 0.05); gl_FragColor = vec4(0.10, 0.05, 0.05, 1.0) * a * (1.0 - smoothstep(0.15, 1.0, e)); }`;
function prog(gl, v, f) {
  const p = gl.createProgram(); for (const [k, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const o = gl.createShader(k); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); gl.attachShader(p, o); }
  gl.linkProgram(p); const U = {}; for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i < n; i++) { const u = gl.getActiveUniform(p, i).name; U[u.replace('[0]', '')] = gl.getUniformLocation(p, u); } return { p, U };
}
/** 둥근 정육면체: 한 변의 절반 1, 모서리 둥글기 R */
function cube(N = 14, R = 0.42) {
  const V = [], I = [], F = [[[0, 0, -1], [0, 1, 0], [1, 0, 0]], [[0, 0, 1], [0, 1, 0], [-1, 0, 0]], [[1, 0, 0], [0, 0, -1], [0, 1, 0]], [[1, 0, 0], [0, 0, 1], [0, -1, 0]], [[1, 0, 0], [0, 1, 0], [0, 0, 1]], [[-1, 0, 0], [0, 1, 0], [0, 0, -1]]];
  F.forEach(([ax, ay, az], f) => { const o = V.length / 9;
    for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) { const a = Math.tan((i / N * 2 - 1) * 0.7854), b = Math.tan((j / N * 2 - 1) * 0.7854), q = [0, 1, 2].map((k) => ax[k] * a + ay[k] * b + az[k]), c = q.map((x) => Math.max(-1 + R, Math.min(1 - R, x))), d = q.map((x, k) => x - c[k]), l = Math.hypot(...d) || 1, n = d.map((x) => x / l); V.push(...c.map((x, k) => x + n[k] * R), ...n, i / N, j / N, f); }
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const a = o + j * (N + 1) + i, b = a + 1, c = a + N + 1, d = c + 1; I.push(a, b, d, a, d, c); } });
  return [new Float32Array(V), new Uint16Array(I)];
}
function atlas(ink) {
  const S = 256, c = document.createElement('canvas'); c.width = S * 4; c.height = S * 2; const x = c.getContext('2d');
  for (let l = 0; l < 7; l++) { x.save(); x.translate((l % 4 + 0.5) * S, (Math.floor(l / 4) + 0.5) * S);
    if (!l) { x.fillStyle = '#ef8f35'; x.beginPath(); x.roundRect(-104, -104, 208, 208, 58); x.fill(); x.fillStyle = '#fff'; x.font = `98px 'Kedu', 'Jua', sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('출발', 0, 6); }
    else { const s = en(String(l)), d = s.match(/ d="([^"]+)"/)[1], w = +s.match(/viewBox="0 0 ([\d.]+)/)[1], k = 1.9; x.fillStyle = ink; x.scale(k, k); x.translate(-w / 2, -43); x.fill(new Path2D(d)); }
    x.restore(); }
  return c;
}
export function createDice(canvas, { ink = '#5a3427' } = {}) {
  const gl = canvas.getContext('webgl', { alpha: true, antialias: true, premultipliedAlpha: true }), A = prog(gl, VS, FS), B = prog(gl, SV, SF), [V, I] = cube();
  const vb = gl.createBuffer(), ib = gl.createBuffer(), sb = gl.createBuffer(), tx = gl.createTexture(); let W = 1, H = 1;
  gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, V, gl.STATIC_DRAW); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, I, gl.STATIC_DRAW);
  gl.bindBuffer(gl.ARRAY_BUFFER, sb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const paint = () => { gl.bindTexture(gl.TEXTURE_2D, tx); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, atlas(ink)); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); };
  paint(); document.fonts?.load(`98px 'Kedu'`, '출발').then(paint).catch(() => {});
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  return {
    resize(w, h, dpr) { W = w; H = h; canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr); gl.viewport(0, 0, canvas.width, canvas.height); },
    draw(s) {
      gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); if (!s || s.size < 1) return;
      if (s.shadow > 0) { const L = s.lift || 0, r = s.size * (0.62 + L * 0.12); gl.disable(gl.DEPTH_TEST); gl.useProgram(B.p); gl.bindBuffer(gl.ARRAY_BUFFER, sb); const a = gl.getAttribLocation(B.p, 'p'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
        gl.uniform2f(B.U.c, s.x + s.size * 0.05 + L * s.size * 0.1, s.y + s.size * 0.08 + L * s.size * 0.28); gl.uniform2f(B.U.res, W, H); gl.uniform2f(B.U.r, r * (Math.abs(s.m[0]) * 0.5 + 0.5), r * (Math.abs(s.m[3]) * 0.5 + 0.5)); gl.uniform1f(B.U.soft, Math.min(0.9, 0.22 + L * 0.6)); gl.uniform1f(B.U.a, s.shadow * (0.30 - L * 0.14)); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
      gl.enable(gl.DEPTH_TEST); gl.useProgram(A.p); gl.bindBuffer(gl.ARRAY_BUFFER, vb); for (const [n, k, o] of [['p', 3, 0], ['n', 3, 12], ['uvf', 3, 24]]) { const a = gl.getAttribLocation(A.p, n); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, k, gl.FLOAT, false, 36, o); }
      gl.uniform4fv(A.U.q, s.q); gl.uniformMatrix2fv(A.U.m, false, [s.m[0], s.m[1], s.m[2], s.m[3]]); gl.uniform1f(A.U.mz, s.mz ?? 1); gl.uniform1f(A.U.size, s.size); gl.uniform2fv(A.U.pull, s.pull); gl.uniform2f(A.U.c, s.x, s.y); gl.uniform2f(A.U.res, W, H); gl.uniform1fv(A.U.lab, s.labels); gl.uniform1f(A.U.glint, s.glint ?? -1);
      gl.bindTexture(gl.TEXTURE_2D, tx); gl.drawElements(gl.TRIANGLES, I.length, gl.UNSIGNED_SHORT, 0);
    },
  };
}
export const qAxis = (x, y, z, a) => { const l = Math.hypot(x, y, z) || 1, s = Math.sin(a / 2) / l; return [x * s, y * s, z * s, Math.cos(a / 2)]; };
export const qMul = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
