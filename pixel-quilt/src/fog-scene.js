// 안개 미로 장면(2026-12-24): 사용자 그림(art/reference/fog-maze-*-gemini-2026-12-24.png)의 밤 생울타리 미로. 그림과 파스텔 구름 섬 영상이 부딪히는 곳은 영상 쪽(사용자): 잎 무늬 대신 부푼 덩어리와 흘러내리는 밝은 덮개, 연보라 그늘, 분홍빛 구름.
// 규칙의 자리와 보이는 조건은 그대로. 소품 public/props/fog.glb ← tools/props/make_fog.py
// 같은 물건을 두 가지로 그림(setMon): 탈출 팀 화면 = 제 색 / 유령 팀 화면 = 물건마다 정한 한 가지 어두운 보랏빛(표지 덤불 색이 안 보이게)
import * as THREE from 'three';
import { clump } from './thrift.js';
import { makeUniforms } from './camp-scene.js';
import { clayMaterial } from './clay-look.js';
import { loadProps, propMaterial } from './props.js';
import { rand, blotch, plainAO } from './hide-scene.js';
import { loadClouds, createClouds } from './cloud.js';
const C = (h) => new THREE.Color(h), V = (x, y, z) => new THREE.Vector3(x, y, z), W = (x, y, h = 0) => V(x, h, -y), smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export const FOG_PAL = {
  cat: { fog: '#46397f', dense: 0.15, sky: '#a79cf5', low: '#57488f', amb: 1.45, moon: '#c9c0ff', moonK: 0.85 },
  mon: { fog: '#2a2162', dense: 0.012, sky: '#c9c2ff', low: '#5a4c9c', amb: 1.25, moon: '#e6deff', moonK: 1.05 },      // 2026-12-25: 달빛 받은 밤(전에는 길과 울타리가 거의 같은 남색)
  eye: { fog: '#241c58', dense: 0.24, sky: '#c9c2ff', low: '#5a4c9c', amb: 1.35, moon: '#e6deff', moonK: 1.0 },      // 유령 눈 담당의 1인칭 화면
  path: '#c79aa6', path2: '#b18aa6', moss: '#57a08f', moss2: '#4a8c92', mist: '#a992dc',
};
const MONC = { hedge: '#4c55ad', path: '#8f74c6', gate: '#6a74cc' };      // 유령 팀 화면: 길은 밝은 보라, 울타리와 덤불은 짙은 파랑
const NOISE = 'float fgH(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); } float fgN(vec2 p){ vec2 i = floor(p), f = p - i; f = f * f * (3.0 - 2.0 * f); return mix(mix(fgH(i), fgH(i + vec2(1, 0)), f.x), mix(fgH(i + vec2(0, 1)), fgH(i + vec2(1, 1)), f.x), f.y); }';

/** 부드러운 동그라미 그림(빛 번짐, 발밑 그늘) */
export function softDot(inner = 1) { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, `rgba(255,255,255,${inner})`); g.addColorStop(0.35, `rgba(255,255,255,${inner * 0.55})`); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); }
function starDot() { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.beginPath(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, r = i % 2 ? 7 : 30; x.lineTo(32 + Math.cos(a) * r, 32 + Math.sin(a) * r); } x.closePath(); x.lineJoin = 'round'; x.lineWidth = 4; x.strokeStyle = '#fff'; x.stroke(); x.fill(); return new THREE.CanvasTexture(c); }

function makeSkyDome(uT) {
  const m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, depthTest: false, uniforms: { uT, uLow: { value: C(FOG_PAL.cat.fog) }, uMid: { value: C('#4d3f96') }, uTop: { value: C('#211c56') }, uPuff: { value: C('#8d74c9') } },
    vertexShader: 'varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec3 vD; uniform vec3 uLow, uMid, uTop, uPuff; uniform float uT; ${NOISE}
void main(){ vec3 d = normalize(vD); float h = d.y, a = atan(d.x, d.z); vec3 c = mix(uLow, uMid, smoothstep(0.02, 0.28, h)); c = mix(c, uTop, smoothstep(0.22, 0.85, h));
  vec2 q = d.xz / (0.35 + h); float n = fgN(q * vec2(1.6, 2.6) + uT * 0.02) * 0.6 + fgN(q * vec2(3.4, 5.2) - uT * 0.025) * 0.4; c = mix(c, uPuff, smoothstep(0.46, 0.74, n) * smoothstep(0.75, 0.12, h) * 0.55);
  vec2 g = vec2((a / 6.2831853 + 0.5) * 56.0, h * 15.0), i = floor(g), f = g - i - 0.5 - (vec2(fgH(i), fgH(i + 5.3)) - 0.5) * 0.6; float s = fgH(i + 2.7), r = length(f * vec2(max(0.25, sqrt(max(0.0, 1.0 - h * h))) * 1.7, 1.0)); c += vec3(1.0, 0.93, 0.82) * step(0.66, s) * smoothstep(0.075 * s, 0.02 * s, r) * (0.6 + 0.4 * sin(uT * 1.6 + s * 40.0)) * smoothstep(0.1, 0.3, h);
  gl_FragColor = vec4(c, 1.0);
  #include <colorspace_fragment>
}` });
  const o = new THREE.Mesh(new THREE.SphereGeometry(50, 32, 20), m); o.frustumCulled = false; o.renderOrder = -1000; return o;
}

/** 유령 팀 화면에서 둥근 시야 밖을 덮는, 천천히 도는 보라 안개(2026-12-25: 전에는 새까만 색). aim(가운데 x, y, 반지름 x, y) = 화면 좌표(-1~1) */
function makeVeil(uT) {
  const uE = { value: new THREE.Vector4(0, 0, 1, 1) }, uA = { value: 1 }, m = new THREE.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, uniforms: { uT, uE, uA }, vertexShader: 'varying vec2 vP; void main(){ vP = position.xy; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: `varying vec2 vP; uniform float uT, uA; uniform vec4 uE; ${NOISE}
float fb(vec2 p){ return fgN(p) * 0.55 + fgN(p * 2.1 + 5.0) * 0.29 + fgN(p * 4.3 + 11.0) * 0.16; }
void main(){ vec2 q = (vP - uE.xy) / uE.zw; float r = length(q), w = uT * 0.05 + 0.9 / (r + 0.35), c = cos(w), s = sin(w); vec2 p = mat2(c, -s, s, c) * q;
  float n = fb(p * 2.3 + vec2(uT * 0.05, 0.0)), k = fb(p * 1.5 - vec2(0.0, uT * 0.04) + n * 1.6), edge = r + (n - 0.5) * 0.16; vec3 col = mix(vec3(0.080, 0.055, 0.215), vec3(0.235, 0.170, 0.500), smoothstep(0.30, 0.68, k)); col = mix(col, vec3(0.47, 0.37, 0.80), smoothstep(0.56, 0.80, k) * 0.55);
  col += vec3(0.30, 0.22, 0.52) * exp(-pow((r - 1.02) / 0.15, 2.0)) * 0.34; col *= mix(1.0, 0.62, smoothstep(1.2, 2.4, r)); gl_FragColor = vec4(col, smoothstep(0.86, 1.02, edge) * uA); }` });
  const o = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m); o.frustumCulled = false; o.renderOrder = 900; o.visible = false; return { o, aim(...e) { uE.value.set(...e); } };
}

/** 열린 문을 채우는 별빛 액체(2026-12-24 사용자 영상의 느낌): 문 모양 덩어리와 둘레를 도는 방울 N 개가 말랑하게 붙었다 떨어짐. 방울 자리는 한 번만 셈해서 넘김(휴대폰에서도 가볍게) */
function makeExitLiquid() {
  const N = 20, h = (n) => { const v = Math.sin(n * 127.1) * 43758.5453; return v - Math.floor(v); }, drops = [...Array(N)].map((_, i) => ({ a: h(i + 3) * 6.283, w: (0.28 + 0.34 * h(i + 9)) * (h(i + 5) > 0.35 ? 1 : -1), R: 0.60 + 0.52 * h(i + 1), r: 0.024 + 0.141 * h(i + 7) ** 1.8 })), uD = { value: drops.map(() => V(0, 0, 0)) }, uK = { value: 0 }, uT = { value: 0 };
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { uT, uK, uD },
    vertexShader: 'varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec2 vP; uniform float uT, uK; uniform vec3 uD[${N}];
float h1(float n){ return fract(sin(n * 127.1) * 43758.5453); } float h2(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float sm(float a, float b, float k){ float h = max(k - abs(a - b), 0.0) / k; return min(a, b) - h * h * k * 0.25; }
float door(vec2 p){ p.y -= 0.86; vec2 q = abs(p) - vec2(0.56, 0.88) + 0.46; return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - 0.46; }
float field(vec2 p){ float d = door(p) + 0.030 * sin(p.y * 7.0 + uT * 2.1) + 0.024 * sin(p.x * 9.0 - uT * 1.7) + (1.0 - uK) * 1.1; for (int i = 0; i < ${N}; i++) d = sm(d, length(p - uD[i].xy) - uD[i].z, 0.20); return d; }
// 테두리 빛: 분홍 → 노랑 → 초록, 왼쪽은 파랑
vec3 rim(vec2 p){ float a = dot(p - vec2(0.0, 0.7), normalize(vec2(0.45, 0.9))) + 0.10 * sin(uT * 0.5); vec3 ye = vec3(1.0, 0.93, 0.42), c = mix(vec3(1.0, 0.62, 0.86), ye, smoothstep(0.05, 0.50, a)); c = mix(c, vec3(0.25, 1.0, 0.35), smoothstep(0.45, 0.85, a)); c = mix(c, vec3(0.16, 0.42, 1.0), smoothstep(0.35, 1.05, -p.x + 0.25 * sin(uT * 0.4))); return mix(c, ye, smoothstep(0.55, 1.0, -a) * 0.7); }
void main(){ vec2 p = vP; float d = field(p), aa = fwidth(d), inn = smoothstep(aa, -aa, d), line = smoothstep(0.022, 0.006, abs(d + 0.010)), glow = exp(-abs(d) * (d > 0.0 ? 17.0 : 13.0)) * 0.55;
  vec3 body = mix(vec3(0.07, 0.05, 0.52), vec3(0.018, 0.012, 0.20), smoothstep(0.0, -0.32, d)) + vec3(0.016, 0.144, 0.60) * smoothstep(0.35, 1.0, p.x);
  float st = 0.0, sp = 0.0;
  if (d < 0.05) {
    for (int k = 0; k < 2; k++) { vec2 q = p * (k == 0 ? 11.0 : 19.0) + vec2(uT * 0.10, uT * 0.05) * float(k + 1), g = floor(q), f = fract(q) - 0.5; float r = h2(g + float(k) * 7.0); vec2 o = (vec2(h2(g + 1.3), h2(g + 2.7)) - 0.5) * 0.6; st += step(0.62, r) * smoothstep(0.085, 0.0, length(f - o)) * (0.5 + 0.5 * sin(uT * 3.0 + r * 40.0)); }
    for (int k = 0; k < 4; k++) { float f = float(k), T = uT * 0.45 + f * 0.27, c = floor(T), w = sin(3.1416 * fract(T)), z = 0.12 * w + 0.001; vec2 q = abs(p - vec2(h1(c + f * 5.1) - 0.5, h1(c * 1.7 + f * 3.3)) * vec2(0.9, 1.5) - vec2(0.0, 0.15)); sp += w * (smoothstep(1.0, 0.0, q.x / z) * smoothstep(0.012, 0.0, q.y) + smoothstep(1.0, 0.0, q.y / z) * smoothstep(0.012, 0.0, q.x) + 0.7 * smoothstep(0.022, 0.0, length(q))); }
  }
  gl_FragColor = vec4((body + st * vec3(0.75, 0.86, 1.0)) * inn + rim(p) * (line * 0.95 + glow * 0.8) + sp * inn * 1.3, clamp(inn * 0.97 + (line + glow * 0.6) * 0.9, 0.0, 1.0)); }` });
  const o = new THREE.Mesh(new THREE.PlaneGeometry(3.0, 2.9).translate(0, 1.05, 0), m); o.position.z = 0.33; o.visible = false; let t = 0;
  return { o, step(dt, open) { uK.value = Math.min(1, Math.max(0, uK.value + (open ? dt : -dt) / 0.7)); if (uK.value <= 0) { t = 0; return; } uT.value = t += dt; drops.forEach((q, i) => { const a = q.a + t * q.w; uD.value[i].set(Math.cos(a) * q.R, 0.95 + Math.sin(a) * q.R + 0.05 * Math.sin(t * 1.3 + i), q.r * uK.value); }); }, show(on) { o.visible = on && uK.value > 0; } };
}

export async function buildFogScene(scene, G, seed = 1) {
  const S = G.S, F = G.F, U = makeUniforms(), R = rand(seed * 613 + 11); plainAO(U); const uMon = { value: 0 }, off = { value: 0 }, uMist = { value: C(FOG_PAL.mist) };
  /** 찰흙 재질 + 유령 화면의 한 색 + 바닥에 깔리는 안개 + 스스로 내는 빛(self) */
  function fogMat(base, monC, { self = 0, mon = uMon, leaf = 0 } = {}) {
    const before = base.onBeforeCompile, X = { uMon: mon, uMonC: { value: C(monC) }, uSelf: { value: self }, uMist, uMonPass: uMon, uT: U.uT }; base.userData.fog = X; if (leaf) base.defines = { ...base.defines, FOG_LEAF: leaf.toFixed(2) };
    base.onBeforeCompile = (sh, r) => { before(sh, r); Object.assign(sh.uniforms, X);
      sh.fragmentShader = sh.fragmentShader.replace('void main() {', `uniform float uMon, uSelf, uMonPass, uT; uniform vec3 uMonC, uMist; ${NOISE}\nvoid main() {`).replace('diffuseColor.a = 1.0;', 'diffuseColor.a = opacity; diffuseColor.rgb = mix(diffuseColor.rgb, uMonC, uMon);')
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
#ifdef FOG_LEAF
  // 겹쳐 놓인 둥근 잎 뭉치: 칸마다 공 하나, 위에 놓인 공이 보이고 그 가장자리 밑은 그늘. 격자를 비스듬히 돌려 줄이 안 보이게
  { vec3 q = mat3(0.77, 0.37, -0.52, -0.21, 0.92, 0.33, 0.60, -0.15, 0.79) * vClayWp * FOG_LEAF; q += 0.22 * sin(q.yzx * 1.7 + 1.3); vec3 b = floor(q - 0.5), c = q; float top = -1.0;
    vec4 E[8]; float P[8]; for (int k = 0; k < 8; k++) { vec3 o = b + vec3(k & 1, (k >> 1) & 1, k >> 2), h = fract(sin(vec3(dot(o, vec3(127.1, 311.7, 74.7)), dot(o, vec3(269.5, 183.3, 246.1)), dot(o, vec3(113.5, 271.9, 124.6)))) * 43758.5453); E[k] = vec4(o + 0.25 + h * 0.5, 0.60 + 0.15 * h.x); P[k] = fract(h.z * 7.31 + h.y); E[k].w = distance(q, E[k].xyz) - E[k].w; if (E[k].w < 0.0 && P[k] > top) { top = P[k]; c = E[k].xyz; } }
    float gap = 9.0; for (int k = 0; k < 8; k++) if (P[k] > top) gap = min(gap, E[k].w);
    float near = mix(smoothstep(10.0, 3.0, length(vClayWp - cameraPosition)), 0.6, uMonPass), w = top < 0.0 ? 1.0 : 0.0, sh = smoothstep(0.0, 0.26, gap);
    normal = normalize(normal + (viewMatrix * vec4((q - c) * mat3(0.77, 0.37, -0.52, -0.21, 0.92, 0.33, 0.60, -0.15, 0.79), 0.0)).xyz * 1.25 * near * (1.0 - w));
    diffuseColor.rgb *= mix(vec3(1.0), mix(vec3(0.50, 0.55, 0.74), mix(vec3(0.94), vec3(1.10, 1.09, 0.98), fract(top * 5.7)), sh * (1.0 - w)), near); }
#endif`)
        .replace('#include <opaque_fragment>', `outgoingLight = max(outgoingLight, diffuseColor.rgb * uSelf * (0.55 + 0.45 * vColor.a));
  { float far = length(vClayWp - cameraPosition), n = fgN(vClayWp.xz * 0.75 + vec2(uT * 0.10, uT * 0.04)) * 0.6 + fgN(vClayWp.xz * 1.9 - vec2(uT * 0.07, 0.0)) * 0.4; outgoingLight = mix(outgoingLight, uMist * 0.5, smoothstep(0.75, 0.0, vClayWp.y) * smoothstep(0.30, 0.75, n) * mix(smoothstep(0.9, 4.5, far) * 0.62, 0.0, uMonPass));
    // 유령 팀 화면(위에서 봄): 울타리 어깨를 따라 달빛 테두리 + 길 위를 천천히 흐르는 옅은 안개
    if (uMonPass > 0.5) { float up = vClayWn.y; outgoingLight += vec3(0.30, 0.27, 0.62) * smoothstep(0.10, 0.45, up) * smoothstep(0.97, 0.62, up) * max(smoothstep(1.7, 2.6, vClayWp.y), 0.7 * smoothstep(0.15, 0.40, vClayWp.y) * smoothstep(1.1, 0.8, vClayWp.y)) * uMon; outgoingLight *= mix(1.0, 0.62 + 0.38 * smoothstep(0.0, 2.6, vClayWp.y), step(0.12, vClayWp.y)); outgoingLight = mix(outgoingLight, vec3(0.80, 0.70, 1.0), smoothstep(0.35, 0.0, vClayWp.y) * smoothstep(0.46, 0.80, n) * 0.24); } }\n#include <opaque_fragment>`); };
    const key = base.customProgramCacheKey() + leaf; base.customProgramCacheKey = () => 'fog-' + key; return base;
  }
  const P = await loadProps('fog'), [Gh, clouds] = await Promise.all([loadProps('ghost'), loadClouds().catch(() => null)]);
  const mats = { hedge: fogMat(propMaterial(U, { rim: 0.26, color: '#dcd2ff' }), MONC.hedge, { leaf: 5.2 }), puff: fogMat(propMaterial(U, { rim: 0.26, color: '#dcd2ff' }), MONC.hedge), gate: fogMat(propMaterial(U, { rim: 0.3, color: '#e6dcff' }), MONC.gate) }, mesh = (n, m, x, y, h = 0) => { const o = new THREE.Mesh(P[n], m); o.name = n; o.position.copy(W(x, y, h)); scene.add(o); return o; };

  // ── 생울타리 ──
  const walls = S.obs.filter((o) => o.kind === 'wall'); for (const o of walls) { const m = mesh(R() < 0.5 ? 'HedgeA' : 'HedgeB', mats.hedge, o.x, o.y, -0.03); m.rotation.y = Math.floor(R() * 4) * Math.PI / 2; m.scale.set(o.hw / 1.4, F.WALL_H / 3, o.hh / 1.4); }
  const en = [Math.round(Math.cos(S.exitA)), Math.round(Math.sin(S.exitA))], [ex, ey] = G.exitPt(F.R), exT = en[0] ? ey : ex, D = 0.8;
  for (const [nx, ny] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) {
    const end = F.R + (nx ? D : 0), runs = nx === en[0] && ny === en[1] ? [[-end, exT - F.ROAD / 2 - 0.02], [exT + F.ROAD / 2 + 0.02, end]] : [[-end, end]];
    for (const [a, b] of runs) { const n = Math.max(1, Math.round((b - a) / 2.1)), s = (b - a) / n; for (let i = 0; i < n; i++) { const t = a + s * (i + 0.5), m = mesh(R() < 0.5 ? 'EdgeA' : 'EdgeB', mats.hedge, nx ? nx * F.R : t, nx ? t : ny * F.R, -0.03); m.rotation.y = Math.atan2(-nx, ny); m.scale.x = s / 2.36; } }
  }
  // ── 출구: 고양이 귀 돌문 + 문짝 둘 ──
  const gate = new THREE.Group(); gate.position.copy(W(...G.exitPt(F.R + 0.10))); gate.rotation.y = Math.atan2(-en[0], en[1]); scene.add(gate); gate.add(new THREE.Mesh(P.Arch, mats.gate));
  const doors = [-1, 1].map((s) => { const d = new THREE.Mesh(P.Door, mats.gate); d.position.x = s * 0.585; d.rotation.y = s > 0 ? Math.PI : 0; gate.add(d); return { d, s }; }); const liquid = makeExitLiquid(); gate.add(liquid.o);
  const dotT = softDot(), starT = starDot(), sprite = (map, color, blend = THREE.AdditiveBlending) => new THREE.Sprite(new THREE.SpriteMaterial({ map, color, transparent: true, opacity: 0, depthWrite: false, fog: false, blending: blend }));
  const exitGlow = sprite(dotT, '#ffb347'); exitGlow.position.copy(W(...G.exitPt(F.R + 0.45), 1.0)); exitGlow.scale.set(2.6, 3.2, 1); scene.add(exitGlow); const exitLamp = new THREE.PointLight('#ffca80', 0, 4.5, 1.4); exitLamp.position.copy(W(...G.exitPt(F.R - 0.1), 0.9)); scene.add(exitLamp);

  // ── 바닥: 길은 장밋빛, 울타리 밑은 물결치는 이끼. 점 색의 알파 = 울타리 밑 그늘 ──
  const sd = (x, y) => { let d = F.R - Math.max(Math.abs(x), Math.abs(y)); const t = en[0] ? y : x, out = en[0] ? x * en[0] : y * en[1]; if (out > F.R - 0.6) d = Math.max(d, F.ROAD / 2 - Math.abs(t - exT)); for (const o of walls) { const qx = Math.abs(x - o.x) - o.hw, qy = Math.abs(y - o.y) - o.hh; d = Math.min(d, Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0)); } return d; };
  { const half = F.R + 1.8, n = Math.round(half * 2 / 0.1), st = half * 2 / n, pos = [], col = [], idx = [], keep = [], [p1, p2, m1, m2] = [FOG_PAL.path, FOG_PAL.path2, FOG_PAL.moss, FOG_PAL.moss2].map(C), k = new THREE.Color(), q = new THREE.Color();
    for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { const x = -half + i * st, y = -half + j * st, d = sd(x, y); keep.push(d > -0.28); const e = 0.13 + 0.17 * blotch(x * 2.3, y * 2.3, 3); k.copy(p1).lerp(p2, smooth(0.35, 0.8, blotch(x * 1.6, y * 1.6, 7))); q.copy(m1).lerp(m2, smooth(0.3, 0.75, blotch(x * 1.1, y * 1.1, 1))); k.lerp(q, smooth(e + 0.045, e - 0.045, d)); pos.push(x, 0.028 * smooth(e + 0.06, e - 0.05, d), -y); col.push(k.r, k.g, k.b, 0.30 + 0.70 * smooth(-0.05, 0.42, d)); }
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i, b = a + 1, c = a + n + 1, e = c + 1; if (keep[a] || keep[b] || keep[c] || keep[e]) idx.push(a, b, e, a, e, c); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 4)); g.setIndex(idx); g.computeVertexNormals(); mats.path = fogMat(clayMaterial('plain', U), MONC.path); scene.add(new THREE.Mesh(g, mats.path)); }
  // 작은 풀 덩이와 꽃: 울타리 밑에만. 노랑·파랑은 찾을 물건 색이라 안 씀. 유령 화면에는 안 그림
  const deco = new THREE.Group(); scene.add(deco);
  for (const [name, count] of [['Puff', 260], ['FlowerS1', 26], ['FlowerS2', 34]]) { const o = new THREE.InstancedMesh(P[name], mats.puff, count), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Y = V(0, 1, 0); let i = 0; for (let t = 0; i < count && t < 9000; t++) { const x = (R() - 0.5) * F.R * 2, y = (R() - 0.5) * F.R * 2, d = sd(x, y); if (d < 0.01 || d > (name === 'Puff' ? 0.09 : 0.2)) continue; const s = 0.55 + R() * 0.6; M.compose(W(x, y, 0.015), Q.setFromAxisAngle(Y, R() * 6.283), V(s, s, s)); o.setMatrixAt(i++, M); } o.count = i; deco.add(clump(o, 4)); }
  // ── 덤불(표지 덤불은 탈출 팀 화면에서만 제 색) ──
  const bushes = S.obs.filter((o) => o.kind === 'bush').map((o) => { const m = fogMat(propMaterial(U, { rim: 0.26, color: '#e6dcff' }), MONC.hedge); m.transparent = true; const b = mesh({ red: 'BushRed', violet: 'BushViolet', orange: 'BushOrange' }[o.mark] || 'BushG', m, o.x, o.y, -0.01); b.rotation.y = R() * 6.283; b.scale.setScalar(o.r / 0.58); return { o, m }; });
  // ── 찾을 물건 = 보물 상자. 비춰야만 보이는 것은 그대로(화면 쪽에서 a 를 줌) ──
  const shadowM = (k = 0.5) => new THREE.MeshBasicMaterial({ map: dotT, color: '#1a1238', transparent: true, opacity: k, depthWrite: false }), shade = (r, k) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(r * 2, r * 2).rotateX(-Math.PI / 2), shadowM(k)); m.position.y = 0.034; m.renderOrder = 1; return m; };
  const items = S.items.map((it, i) => { const g = new THREE.Group(), n = it.color === 'blue' ? 'ChestBlue' : 'ChestYellow', tint = it.color === 'blue' ? '#6db8ff' : '#ffd25a', m = fogMat(propMaterial(U, { rim: 0.4 }), '#ffffff', { self: 0.85, mon: off }); m.transparent = true; m.opacity = 0;
    const body = new THREE.Mesh(P[n], m), line = new THREE.Mesh(P[n], new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0, side: THREE.BackSide, depthWrite: false, fog: false })), glow = sprite(dotT, tint), sh = shade(0.26, 0), stars = [0, 1, 2, 3].map(() => { const s = sprite(starT, '#fff3c4'); g.add(s); return s; }); glow.scale.setScalar(0.95); glow.position.y = 0.12; g.add(sh, body, line, glow); g.position.copy(W(it.x, it.y)); scene.add(g);
    return { g, body, line, a: 0, flashT: -9, draw(t, a, fl) { m.opacity = a; body.position.y = 0.03 + Math.abs(Math.sin(t * 2.2 + i)) * 0.025; body.rotation.y = i * 1.3 + Math.sin(t * 1.4 + i) * 0.22; line.position.copy(body.position); line.rotation.copy(body.rotation); line.material.opacity = fl; line.visible = fl > 0; line.scale.setScalar(1.12 + (1 - fl) * 0.5); glow.material.opacity = a * (0.24 + 0.06 * Math.sin(t * 3 + i)); sh.material.opacity = a * 0.6; g.visible = a > 0.004 || fl > 0;
      stars.forEach((s, k) => { const q = (t * 0.55 + k * 0.25 + i * 0.13) % 1, w = k * 1.7 + i; s.position.set(Math.cos(w) * 0.2, 0.10 + q * 0.26, Math.sin(w) * 0.14); s.scale.setScalar(0.055 * Math.sin(q * Math.PI)); s.material.opacity = a; }); } }; });
  // ── 유령 ──
  const ghost = new THREE.Group(), ghostM = fogMat(propMaterial(U, { rim: 0.55, color: '#f4eeff' }), '#ffffff', { self: 0.42, mon: off }), ghostBody = new THREE.Mesh(Gh.Ghost.clone().rotateY(Math.PI), ghostM), ghostGlow = sprite(dotT, '#b9a4ff'), ghostSh = shade(0.5, 0.55); ghostGlow.position.y = 0.5; ghostGlow.scale.set(1.9, 2.0, 1); ghost.add(ghostBody, ghostGlow, ghostSh); scene.add(ghost);
  // ── 유령 눈 담당의 1인칭 화면에 보이는 두 손(유령 모델의 짧고 둥근 팔과 같은 굵기) ──
  function hands() {
    const pts = [[0.215, -0.30], [0.195, -0.12], [0.150, 0.03], [0.112, 0.13], [0.098, 0.21], [0.098, 0.27]]; for (let i = 0; i <= 8; i++) { const a = i / 8 * Math.PI / 2; pts.push([Math.max(0.0005, 0.099 * Math.cos(a)), 0.29 + 0.095 * Math.sin(a)]); }
    const c = new THREE.Color('#efe8f4'), prof = new THREE.SplineCurve(pts.map(([r, y]) => new THREE.Vector2(r, y))).getPoints(40), o = new THREE.Group();
    const arm = [-1, 1].map((sx) => { const g = new THREE.LatheGeometry(prof, 28), q = g.attributes.position, n = q.count, col = new Float32Array(n * 4); for (let i = 0; i < n; i++) { q.setX(i, q.getX(i) - sx * 0.25 * Math.max(0, q.getY(i)) ** 2); col.set([c.r, c.g, c.b, 1], i * 4); } g.setAttribute('color', new THREE.BufferAttribute(col, 4)); g.computeVertexNormals(); const m = new THREE.Mesh(g, ghostM); m.frustumCulled = false; o.add(m); return [m, sx]; });
    o.visible = false; scene.add(o); let up = 0;
    /** at 카메라, ready 잡을 수 있음, hit 잡기를 누른 뒤 몇 초(없으면 9), won 잡았나 */
    return { o, pose(cam, t, dt, ready, hit, won) {
      up += ((ready ? 1 : 0) - up) * (1 - Math.exp(-dt * 11)); const f = hit < 0.12 ? hit / 0.12 : Math.max(0, 1 - (hit - (won ? 0.5 : 0.18)) / 0.35), go = Math.min(1, f) * (2 - Math.min(1, f)), h = Math.max(up, go);
      o.position.copy(cam.position); o.quaternion.copy(cam.quaternion); o.scale.setScalar(0.42);      // 작게 만들어 바짝 붙임: 화면에는 똑같이 보이고 울타리를 뚫지 않음
      for (const [m, sx] of arm) { const w = Math.sin(t * 2.1 + sx) * 0.012 * (1 - go); m.position.set(sx * (0.42 - 0.02 * h - 0.14 * go), -0.56 + 0.13 * h + 0.06 * go + w, -0.52 - 0.06 * h - 0.18 * go); m.rotation.set(-0.75 + 0.20 * up * (1 - go) - 0.35 * go, 0, sx * (0.14 + 0.02 * h + 0.18 * go) + Math.sin(t * 5 + sx) * 0.03 * up * (1 - go)); }
    } };
  }
  // ── 하늘, 별, 울타리 너머 큰 구름(탈출 팀 화면에만) ──
  const veil = makeVeil(U.uT); scene.add(veil.o); const sky = makeSkyDome(U.uT); scene.add(sky); let puff = null;
  if (clouds) { const N = 13, list = [...Array(N)].map((_, i) => ({ kind: i % 4 })); puff = createClouds(clouds, list, { pal: 'night', halo: 0 }); list.forEach((_, i) => { const a = i / N * 6.283 + R() * 0.3, r = 17 + R() * 5; puff.set(i, Math.cos(a) * r, 3.8 + R() * 3.4, Math.sin(a) * r, 2.2 + R() * 1.5, R() * 6.283, 0.25); }); puff.flush(); scene.add(puff.group); }
  const hemi = new THREE.HemisphereLight('#ffffff', '#888888', 1), moon = new THREE.DirectionalLight('#ffffff', 1); moon.position.set(-4, 9, 5); scene.add(hemi, moon);
  const looks = ['cat', 'mon', 'eye'].map((k) => { const p = FOG_PAL[k]; return { fog: new THREE.FogExp2(p.fog, p.dense), bg: C(p.fog), sky: C(p.sky), low: C(p.low), moon: C(p.moon), amb: p.amb, moonK: p.moonK }; }); let openK = 0;
  return { U, P, items, bushes, ghost, hands, veil, dotT, shade, mats, torch: () => new THREE.Mesh(P.Torch, fogMat(propMaterial(U), '#6a6290', { self: 0.5, mon: off })),
    update(t, dt, open) { U.uT.value = t; openK += ((open ? 1 : 0) - openK) * Math.min(1, dt * 4); liquid.step(dt, open); for (const { d, s } of doors) d.rotation.y = (s > 0 ? Math.PI : 0) + s * -1.75 * openK; ghostBody.position.y = 0.05 + Math.sin(t * 2.4) * 0.035; },
    /** 이번에 그릴 화면: 0 = 탈출 팀, 1 = 유령 팀. plain = 시험용 전체 보기, eye = 유령의 눈으로 보는 1인칭(짙은 안개로 몇 걸음 앞만) */
    pass(ti, cam, plain, eye) { const L = looks[ti && eye && !plain ? 2 : ti]; uMon.value = ti && !plain ? 1 : 0; scene.fog = plain ? null : L.fog; scene.background = L.bg; hemi.color.copy(L.sky); hemi.groundColor.copy(L.low); hemi.intensity = plain ? 2.2 : L.amb; moon.color.copy(L.moon); moon.intensity = plain ? 1.4 : L.moonK; const cat = !ti; sky.visible = cat || (!!eye && !plain); if (puff) { puff.group.visible = cat; cam.updateMatrixWorld(); if (cat) puff.trim(cam, 0); } deco.visible = cat || !!plain; if (sky.visible) sky.position.copy(cam.position);
      for (const o of items) o.g.visible = cat && (o.a > 0.004 || o.line.material.opacity > 0); exitGlow.material.opacity = cat ? openK * (0.75 + Math.sin(U.uT.value * 3.3) * 0.12) : 0; exitGlow.visible = cat; liquid.show(cat); veil.o.visible = !cat && !plain && !eye; ghostM.userData.fog.uSelf.value = eye && !cat ? 0.62 : 0.42; exitLamp.intensity = cat ? openK * 5 : 0; ghostGlow.material.opacity = cat ? 0.16 : 0.34; } };
}

/** 초록 빛줄기: 손전등에서 멀어질수록, 가장자리로 갈수록 옅어짐. 꼭짓점이 원점, +Z 로 1 */
export function makeBeam(color) {
  const g = new THREE.ConeGeometry(1, 1, 40, 12, true); g.translate(0, -0.5, 0); g.rotateX(-Math.PI / 2);
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uC: { value: C(color) }, uK: { value: 0.3 } },
    vertexShader: 'varying float vZ; varying vec3 vN, vV; void main(){ vZ = position.z; vec4 p = modelViewMatrix * vec4(position, 1.0); vN = normalMatrix * normal; vV = -p.xyz; gl_Position = projectionMatrix * p; }',
    fragmentShader: 'varying float vZ; varying vec3 vN, vV; uniform vec3 uC; uniform float uK; void main(){ float e = abs(dot(normalize(vN), normalize(vV))); gl_FragColor = vec4(uC, uK * pow(1.0 - clamp(vZ, 0.0, 1.0), 1.15) * smoothstep(0.0, 0.22, e)); \n#include <colorspace_fragment>\n}' });
  return new THREE.Mesh(g, m);
}
