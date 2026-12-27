// 말판에서 고른 길(2026-12-27 사용자: 1안 통통한 칸): 고른 칸마다 고양이 색 원판이 톡 솟고 1, 2 숫자가 섬. 칸 사이에는 둥근 점이 이어지고, 둘레는 어두워짐.
// 고양이가 밟으면 원판이 납작해졌다 사라짐. 지금 차례인 고양이 발밑의 고리도 여기. 만들고 부르는 곳은 board-scene.js
//   const R = createRoute({scene, cam, stand, high, dots(고른 길의 발판 짝들: 원래 점선을 거둠)})
//   R.show(고양이 c, [{id, n 몇 칸째}], end)   end = null | {at 구름 자리, n}(구름 속에서 끝나면). 앞부분이 전과 같으면 그대로 두고 달라진 곳부터 다시 솟음
//   R.show(null) 거두기 · R.ring(c | null) 발밑 고리 · R.update(t) 그리기 직전
import * as THREE from 'three';
import { en } from './en-glyph.js';
import { sfx } from './sfx.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), cl = (a, l = 0, h = 1) => Math.min(h, Math.max(l, a)), ss = (a, b, x) => { x = cl((x - a) / (b - a)); return x * x * (3 - 2 * x); }, out = (t) => 1 - (1 - cl(t)) ** 3, back = (t, s = 2.3) => { t = cl(t) - 1; return 1 + (s + 1) * t ** 3 + s * t * t; };
const PUCK = 0.40, HIGH = 0.15, HW = 0.11, SEG = 36, GAP = 0.24, STEP = 0.2;      // 원판 반지름·높이, 점 띠의 반 폭·마디 수, 원판과 원판이 솟는 사이(초)

/** 고양이 색 → 원판의 네 색(밝기는 선형 값). 회색·검정 고양이도 색이 보이게 진하기를 맞춤 */
function tones(color) {
  const q = {}; new THREE.Color(color).getHSL(q); const H = (s, l) => new THREE.Color().setHSL(q.h, cl(s), l), dim = q.s < 0.3, s = cl(q.s * (q.h > 0.16 && q.h < 0.47 ? 1.05 : 1.7), 0.36, 0.9);
  return { M: H(s, dim ? 0.085 : 0.54), Li: H(Math.min(1, s * 1.1), dim ? 0.2 : 0.74), D: H(s * 0.95, dim ? 0.04 : 0.36), K: H(s * 0.9, dim ? 0.018 : 0.24) };
}
/** 흰 테와 짙은 테를 두른 말랑한 모양: d = 가장자리까지 거리 */
const COAT = 'vec4 coat(float d, float rim, float lip, vec3 F, vec3 K){ float w = fwidth(d) * 0.75 + 1e-5, a = smoothstep(w, -w, d - rim - lip); vec3 c = mix(K, vec3(1.0), smoothstep(w, -w, d - rim)); return vec4(mix(c, F, smoothstep(w, -w, d)), a); }';
const BAND = [`attribute vec3 tg; attribute float sd, ll; uniform float z; varying vec2 q; void main(){ vec4 c = modelViewMatrix * vec4(position, 1.0); vec3 T = normalize((modelViewMatrix * vec4(tg, 0.0)).xyz), S = normalize(cross(T, normalize(c.xyz))); c.xyz += S * sd * z; c.xyz *= 0.985; q = vec2(sd, ll / z); gl_Position = projectionMatrix * c; }`,
  `${COAT} varying vec2 q; uniform vec3 M, Li, K; uniform float t, a, e, k, z; void main(){ const float g = 0.235; float id = floor(q.y / g), y = (fract(q.y / g) - 0.5) * g, c0 = (id + 0.5) * g, on = smoothstep(c0 - 0.02, c0 + 0.10, e / z) * step(a / z, c0); float d = length(vec2(q.x, y)) - 0.050 * on * (1.0 + 0.32 * pow(max(sin((t * 1.5 - id * 0.22) * 3.14159), 0.0), 6.0)); vec4 c = coat(d, 0.020 * on, 0.014 * on, mix(M, Li, smoothstep(0.05, -0.05, q.x)), K); gl_FragColor = vec4(c.rgb, c.a * k * step(0.05, on)); }`];
const DISC = ['varying vec3 q, N; void main(){ q = position; N = normal; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  `varying vec3 q, N; uniform vec3 M, Li, D; void main(){ const float R = ${PUCK.toFixed(2)}, h = ${HIGH.toFixed(2)}; float l = length(q.xz) / R, w = fwidth(l), top = smoothstep(0.6, 0.9, N.y); vec3 c = mix(D, M, smoothstep(0.0, h * 0.9, q.y)), t = mix(M, Li, smoothstep(0.8, -0.9, q.z / R)); t = mix(t, vec3(1.0), smoothstep(0.70 - w, 0.70 + w, l) * (1.0 - smoothstep(0.86 - w, 0.86 + w, l))); c = mix(c, t, top) + pow(max(dot(normalize(N), normalize(vec3(-0.3, 0.75, 0.58))), 0.0), 18.0) * 0.22 * (1.0 - top); gl_FragColor = vec4(c, 1.0); }`];
const RING = ['varying vec2 p; void main(){ p = (uv * 2.0 - 1.0) * 1.7; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  `${COAT} varying vec2 p; uniform vec3 M, Li, K; uniform float k, w; void main(){ float l = length(p), d = abs(l - 0.86) - 0.085; vec4 c = coat(d, 0.065, 0.045, mix(M, Li, smoothstep(-0.9, 0.9, p.y)), K); c = mix(vec4(mix(Li, vec3(1.0), 0.35), 0.30 * step(l, 0.86)), c, c.a); float z = (1.0 - smoothstep(0.0, 0.05, abs(l - 1.02 - w * 0.62))) * (1.0 - w) * 0.9; c = mix(c, vec4(1.0), z * (1.0 - c.a)); c.a = max(c.a, z); gl_FragColor = vec4(c.rgb, c.a * k); }`];
const VEIL = ['varying vec2 q; void main(){ q = position.xy; gl_Position = vec4(position.xy, 0.0, 1.0); }',
  'varying vec2 q; uniform vec2 P[8]; uniform float A, k; void main(){ float d = 9.0; for (int i = 0; i < 7; i++) { vec2 p = (q - P[i]) * vec2(A, 1.0), e = (P[i + 1] - P[i]) * vec2(A, 1.0); d = min(d, length(p - e * clamp(dot(p, e) / max(dot(e, e), 1e-5), 0.0, 1.0))); } gl_FragColor = vec4(0.16, 0.08, 0.36, smoothstep(0.16, 1.25, d) * 0.34 * k); }'];
/** 숫자는 OK Mallang 글자 그림(en-glyph.js), '칸' 은 케듀체: 흰 글자 + 짙은 테 */
function label(text, deep) {
  const c = document.createElement('canvas'), W = c.width = 400, H = c.height = 260, x = c.getContext('2d'), num = String(text).match(/^\d+/)[0], tail = String(text).slice(num.length), svg = en(num), gw = +svg.match(/viewBox="0 0 ([\d.]+)/)[1], S = 1.75, all = [...svg.matchAll(/translate\(([\d.]+) 0\)" d="([^"]+)"/g)].map((m) => [+m[1], new Path2D(m[2])]); x.font = "112px Kedu, sans-serif"; const tw = tail ? x.measureText(tail).width - 2 : 0, x0 = (W - gw * S - tw) / 2, y0 = (H - 86 * S) / 2;
  x.lineJoin = 'round'; for (const pass of [0, 1, 2]) { const dy = pass ? 0 : 12; for (const [gx, p] of all) { x.save(); x.translate(x0 + gx * S, y0 + dy); x.scale(S, S); if (pass < 2) { x.lineWidth = 40 / S; x.strokeStyle = deep; x.stroke(p); } else { x.fillStyle = '#fff'; x.fill(p); } x.restore(); } if (tail) { const tx = x0 + gw * S + 2, ty = y0 + 86 * S - 14 + dy; if (pass < 2) { x.lineWidth = 40; x.strokeStyle = deep; x.strokeText(tail, tx, ty); } else { x.fillStyle = '#fff'; x.fillText(tail, tx, ty); } } }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
const profile = (R, h, b) => { const a = [[0, 0], [R - b, 0]]; for (let j = 1; j <= 6; j++) { const q = -Math.PI / 2 + j / 6 * Math.PI / 2; a.push([R - b + Math.cos(q) * b, b + Math.sin(q) * b]); } for (let j = 0; j <= 6; j++) { const q = j / 6 * Math.PI / 2; a.push([R - b + Math.cos(q) * b, h - b + Math.sin(q) * b]); } a.push([0, h]); return a.map((q) => new THREE.Vector2(...q)); };

/** 멀리서도 보이게: 카메라에서 9m 넘게 떨어지면 원판·숫자·점을 그만큼 키움(2.2배까지) */
export const farK = (d) => cl(d / 9, 1, 2.2);
export function createRoute({ scene, cam, stand, high, dots, sunk = () => false }) {
  const G = new THREE.Group(); scene.add(G); const time = { value: 0 }, texs = new Map(), v1 = V(), v2 = V(), geo = { disc: new THREE.LatheGeometry(profile(PUCK, HIGH, 0.055), 48), rim: new THREE.LatheGeometry(profile(PUCK + 0.035, 0.05, 0.02), 48), quad: new THREE.PlaneGeometry(1, 1), flat: new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2) };
  const add = (g, m, order, par = G) => { const o = new THREE.Mesh(g, m); o.renderOrder = order; o.frustumCulled = false; par.add(o); return o; }, tint = () => ({ M: { value: new THREE.Color() }, Li: { value: new THREE.Color() }, D: { value: new THREE.Color() }, K: { value: new THREE.Color() } }), glass = (src, u) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: u, vertexShader: src[0], fragmentShader: src[1] });
  const dye = (u, T) => { for (const k in T) u[k].value.copy(T[k]); }, tex = (text, T) => { const key = `${text}${T.K.getHexString()}`; if (!texs.has(key)) texs.set(key, label(text, `#${T.K.getHexString()}`)); return texs.get(key); };
  const veil = add(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, uniforms: { P: { value: Array.from({ length: 8 }, () => new THREE.Vector2(9, 9)) }, A: { value: 16 / 9 }, k: { value: 0 } }, vertexShader: VEIL[0], fragmentShader: VEIL[1] }), 50); let dark = 0;
  const mkRing = (order) => { const u = { ...tint(), k: { value: 0 }, w: { value: 0 } }, o = add(geo.flat, glass(RING, u), order); return { o, u }; };

  // ───────── 칸 하나 = 오는 길의 점 띠 + 원판 + 숫자. 한 번 만들면 다시 씀 ─────────
  const pool = [];
  function slot(k) {
    if (pool[k]) return pool[k]; const g = new THREE.BufferGeometry(), n = (SEG + 1) * 2, ix = []; for (const [a, s] of [['position', 3], ['tg', 3], ['sd', 1], ['ll', 1]]) g.setAttribute(a, new THREE.BufferAttribute(new Float32Array(n * s), s)); for (let j = 0; j < SEG; j++) { const o = j * 2; ix.push(o, o + 1, o + 2, o + 2, o + 1, o + 3); } g.setIndex(ix);
    const bu = { ...tint(), t: time, a: { value: 0 }, e: { value: 0 }, k: { value: 1 }, z: { value: 1 } }, du = tint(), box = new THREE.Group(), rim = new THREE.MeshBasicMaterial(); G.add(box);
    const disc = add(geo.disc, new THREE.ShaderMaterial({ uniforms: du, vertexShader: DISC[0], fragmentShader: DISC[1] }), 0, box), lip = add(geo.rim, rim, 0, box); lip.position.y = -0.012;
    const num = add(geo.quad, new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, depthTest: false }), 77 + k), band = add(g, glass(BAND, bu), 60);
    return (pool[k] = { band, bu, box, disc, du, rim, num, big: 0, len: 1 });
  }
  /** a → b: 점선과 같은 길. 땅이나 벽에 묻히면 앞으로 빼고, 이웃과 고르게 폄 */
  function lay(o, a, b, s0, s1) {
    const N = 24, P = Array.from({ length: N + 1 }, (_, i) => { const u = i / N, p = V().lerpVectors(a, b, u); p.y += 0.07; p.z += 0.14 + 0.25 * Math.sin(Math.PI * u); for (let q = 0; q < 8 && high(p.x, p.z) > p.y - 0.03; q++) p.z += 0.07; return p; }); for (let q = 0; q < 3; q++) for (let i = 1; i < N; i++) P[i].lerp(v1.addVectors(P[i - 1], P[i + 1]).multiplyScalar(0.5), 0.5);
    const C = new THREE.CatmullRomCurve3(P, false, 'centripetal'), L = C.getLength(), g = o.band.geometry, [pos, tg, sd, ll] = ['position', 'tg', 'sd', 'll'].map((k) => g.attributes[k]), e = Math.max(s0 + 0.24, L - s1); o.len = e - s0;
    for (let j = 0; j <= SEG; j++) { const l = s0 + (e - s0) * j / SEG, u = cl(l / L), c = C.getPointAt(u), T = C.getTangentAt(u); for (const q of [0, 1]) { const i = j * 2 + q; pos.setXYZ(i, c.x, c.y, c.z); tg.setXYZ(i, T.x, T.y, T.z); sd.setX(i, q ? HW : -HW); ll.setX(i, l - s0); } } for (const k of [pos, tg, sd, ll]) k.needsUpdate = true;
  }

  let now = null, t = 0;      // now = {c, L:[{id, n, key, t0, p}], from, end, tone, off(거두기 시작한 때)}
  function show(c, L = [], end = null) {
    if (!c || (!L.length && !end)) { if (now && now.off == null) { now.off = t; dots([]); } return; }
    const was = now && now.c === c && now.off == null ? now : null, T = tones(c.color), from = was ? was.from : c.pos.clone(), start = was ? was.start : c.node, list = [...L.map((s) => ({ ...s, p: stand(s.id) })), ...(end ? [{ id: 'end', n: end.n, p: end.at.clone(), air: true }] : [])]; let same = true, base = null;
    now = { c, from, start, tone: T, off: null, L: list.map((s, k) => {
      const o = slot(k), last = k === list.length - 1, old = was?.L[k]; same &&= !!old && old.id === s.id; if (!same) base ??= k; const t0 = same ? old.t0 : t + 0.06 + (k - base) * GAP, text = last ? `${s.n}칸` : `${s.n}`, a = k ? list[k - 1].p : from;
      if (!same) { lay(o, a, s.p, k ? 0.42 : 0.40, s.air ? 0.15 : 0.40); o.big = last ? 1 : 0; sfx('tap', { v: 0.45, r: 1 + 0.08 * k, d: 0.06 + (k - base) * GAP + STEP }); } for (const u of [o.bu, o.du]) dye(u, T); o.rim.color.copy(T.K); o.num.material.map = tex(text, T); o.num.material.needsUpdate = !o.mapped; o.mapped = true;
      return { ...s, o, t0, last, a, tn: same && old.text === text ? old.tn : same ? t : t0 + STEP, text };
    }) };
    dots(now.L.filter((s) => !s.air).map((s, k) => [k ? now.L[k - 1].id : start, s.id]));
  }

  // ───────── 발밑 고리 ─────────
  const foot = mkRing(57), goal = mkRing(56); let who = null, who0 = 0;
  function ring(c) { if (c === who) return; who = c; who0 = t; if (c) dye(foot.u, tones(c.color)); }

  /** 지금까지 지나온 칸(소수). 뛰는 동안에는 두 발판 사이의 어디쯤인지 */
  function gone() { const { c, L, from } = now, k = L.findIndex((s) => s.id === c.node); if (k < 0) return 0; if (!c.busy) return k + 1; const a = k ? L[k - 1].p : from, b = L[k].p; v1.subVectors(b, a); return k + cl(v2.subVectors(c.pos, a).dot(v1) / Math.max(v1.lengthSq(), 1e-6)); }
  function update(n) {
    const dt = Math.min(0.1, Math.max(0, n - t)); t = time.value = n; const fade = now ? (now.off == null ? 1 : 1 - (t - now.off) / 0.28) : 0; if (now && fade <= 0) now = null;
    { const c = who, k = c && !c.busy && !c.rest && !c.hide ? out((t - who0) / 0.3) : 0; foot.u.k.value += (k - foot.u.k.value) * (1 - Math.exp(-dt * 14)); foot.u.w.value = (t * 0.6) % 1; foot.o.visible = foot.u.k.value > 0.02; if (c && foot.o.visible) { const s = 1.36 * (0.7 + 0.3 * foot.u.k.value); foot.o.position.copy(c.root.position).add(v1.set(0, 0.03, 0.03)); foot.o.scale.set(s, 1, s * 0.74); } }
    dark += ((now && now.off == null ? 1 : 0) - dark) * (1 - Math.exp(-dt * 6)); veil.visible = dark > 0.02;
    const g = now ? gone() : 0; let aim = null;
    pool.forEach((o, k) => {
      const s = now?.L[k], q = s ? t - s.t0 : -1; o.band.visible = o.box.visible = o.num.visible = false; if (!s || q < 0) return; const end = s.last, z = farK(cam.position.distanceTo(s.p)), past = g - k, lost = !s.air && sunk(s.id, s.t0) ? 1 : 0;
      o.band.visible = past < 0.95; o.bu.e.value = o.len * out(q / 0.36) + 0.1; o.bu.a.value = cl(past) * o.len; o.bu.k.value = fade * (s.air ? 0.9 : 1); o.bu.z.value = 1 + (z - 1) * 0.7;
      const up = q - STEP, pop = up > 0 ? back(up / 0.36) : 0, sq = up > 0 ? 1 + 0.34 * Math.exp(-up * 7) * Math.cos(up * 20) : 1, flat = 1 - 0.80 * ss(0.84, 0.97, past), leave = Math.max(ss(1.06, 1.3, past), lost); o.big += ((end ? 1 : 0) - o.big) * (1 - Math.exp(-dt * 12)); const R = (0.9 + 0.14 * o.big) * pop * (1 - leave) * fade * z;
      if (!s.air && R > 0.01) { o.box.visible = true; o.box.position.copy(s.p).add(v1.set(0, 0.02, 0.03)); o.box.scale.set(R / Math.sqrt(sq), Math.max(0.01, R * sq * flat), R * 0.8 / Math.sqrt(sq)); if (end) aim = [s, R]; }
      const u = t - s.tn, m = (u > 0 ? back(u / 0.34) : 0) * (1 - ss(0.55, 0.85, past)) * (1 - lost) * fade; if (m > 0.01) { const S = (end ? 1.02 : 0.70) * m * z, dz = u < 0.5 ? 1 + 0.16 * Math.exp(-u * 7) * Math.cos(u * 20) : 1; o.num.visible = true; o.num.quaternion.copy(cam.quaternion); o.num.position.copy(s.p).add(v1.set(0, (s.air ? 0.72 : HIGH + (end ? 0.36 + Math.abs(Math.sin(t * 2.6)) * 0.05 : 0.19)) * z, 0.06 * z)); o.num.scale.set(S / dz, S * 0.65 * dz, 1); }
    });
    goal.o.visible = !!aim; if (aim) { const [s, R] = aim, S = 1.70 * R; dye(goal.u, now.tone); goal.u.k.value = fade * 0.95; goal.u.w.value = (t * 0.6) % 1; goal.o.position.copy(s.p).add(v1.set(0, 0.03, 0.03)); goal.o.scale.set(S, 1, S * 0.74); }
    if (veil.visible) { const u = veil.material.uniforms, P = u.P.value, L = now?.L; u.k.value = dark; u.A.value = cam.aspect; if (L) { const Q = [v1.copy(now.c.pos).add(v2.set(0, 0.3, 0)).project(cam).clone(), ...L.map((s) => v1.copy(s.p).add(v2.set(0, s.last ? 0.5 : 0.1, 0)).project(cam).clone())]; for (let i = 0; i < 8; i++) { const q = Q[Math.min(i, Q.length - 1)]; P[i].set(q.x, q.y); } } }
  }
  /** 첫 장(가려져 있을 때)에 한 번 그려서 셰이더를 미리 준비 */
  function warm(p) { const o = slot(0), T = tones('#ef8f35'); lay(o, p, p.clone().add(V(0.6, 0, 0)), 0.1, 0.1); o.bu.e.value = 1; for (const u of [o.bu, o.du, foot.u]) dye(u, T); o.num.material.map = tex('1칸', T); o.box.position.copy(p); o.num.position.copy(p); foot.o.position.copy(p); for (const q of [o.box, o.num, foot.o]) q.scale.setScalar(0.001); o.mapped = true; const all = [o.band, o.box, o.num, foot.o, veil]; return { on() { for (const q of all) q.visible = true; }, off() { for (const q of all) q.visible = false; } }; }
  return { show, ring, update, warm, get text() { return now && now.off == null ? now.L.at(-1).text : ''; }, dispose() { scene.remove(G); G.traverse((o) => { if (o.isMesh) { o.geometry.dispose(); o.material.dispose(); } }); for (const x of texs.values()) x.dispose(); } };
}
