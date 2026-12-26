// 바다 부품 (Three.js). 맵과 상관없이 불러 쓰는 물.
// 원본: BuldiDev "Water for Godot 4.7" (water.gd, water.gdshader, calm_zone.gd) — CC BY 4.0
//       github.com/BuldiDev/buldidev-godot-kit · 출처·고친 내용은 SOURCE.md
//
// 쓰는 법:
//   const ocean = createOcean({ size: 120, step: 0.5, scale: 1, sea: 'lively' });
//   scene.add(ocean.mesh);
//   매 그림마다: ocean.update(dt, camera, eyeXZ); ocean.render(renderer, scene, camera);
//   뜨는 물체: ocean.getHeight(x, z) / floatOn(ocean, obj).update(dt)
//   잔잔한 구역: ocean.addCalm({ x, z, rx, rz, rot, calm, softness })
//   물결 자국: ocean.addTrail(new WaterTrail(obj, {...}))
//
// scale = 길이 배율: 1 = 원본(m 단위 바다, 배 길이 몇 m). 게임처럼 고양이 0.4m 세계면 1/8쯤.
import * as THREE from 'three';
import { trimSheet } from '../thrift.js';
import { OCEAN_VERT, OCEAN_FRAG, MAX_WAVES, MAX_CALM, MAX_TRAIL_POINTS, MAX_TRAILS } from './ocean-shader.js';

const G = 9.8;
// 파도 묶음(원본 SEA_STATES): [방향(도), 파장(m), 높이(m), 가파름 0~1]
export const SEA_STATES = {
  calm: [[30, 24, 0.14, 0.16], [75, 14, 0.09, 0.14], [-15, 8, 0.05, 0.12], [125, 5, 0.025, 0.1]],
  lively: [[30, 32, 0.45, 0.28], [75, 19, 0.28, 0.24], [-15, 11, 0.16, 0.2], [125, 7, 0.08, 0.14], [50, 4.5, 0.04, 0.1]],
  rough: [[30, 48, 1.1, 0.3], [65, 28, 0.65, 0.26], [-10, 16, 0.35, 0.2], [115, 9, 0.16, 0.12], [45, 5.5, 0.07, 0.08]],
};

// 원본 water.tscn 의 기본값(색은 sRGB 로 적은 값 → 선형으로 바꿔 넣음)
export const OCEAN_DEFAULTS = {
  albedo: [0.0, 0.78, 0.8], deep: [0.02, 0.3, 0.66], shore: [0.45, 0.97, 0.88], shallowTint: [0.55, 0.95, 0.9],
  sss: [0.2, 0.75, 0.7], sky: [0.78, 0.93, 0.98], foamColor: [1, 1, 1],
  depthColorDist: 5, depthFadeDist: 8, shoreColorDepth: 1.2, shallowGlow: 0.35, colorPatches: 0.3, colorPatchSize: 22,
  colorSteps: 2, darkStrength: 0.5, shallowOpacity: 0.1,
  waveShading: 0.6, sssStrength: 0.6, skyReflection: 0.3, glintSize: 0.05, glint: 0.7, sparkle: 0.9,
  wind: [1, 0.3], detailScale: 0.08, detailSpeed: 0.03, detailStrength: 0.55,
  foamScale: 0.35, foamSpeed: 0.04, foamGlow: 0.15, crestStart: 0.2, crestEnd: 0.6,
  contactSize: 0.35, contactFlat: 1 /* 물에 살짝 잠긴 평평한 면(갑판 따위)에서는 접촉 거품을 이만큼으로 줄임 */, shoreWash: 0.12, shoreFoam: 1.2, scattered: 0.12,
  // 원본에서 고정값이던 길이(m)
  detailFade: [30, 120], sparkleDist: 90, sssHeight: 0.6, dark: [70, 300], scatterArea: 14, scatterFade: [80, 180],
  floorRefraction: 0.012, edgeScale: 0.3, edgeWobble: 1.0,
  waveFade: [6, 12],
  // 빛(고도의 환경 대신): 해 방향(해가 있는 쪽), 해 색, 둘레 빛(하늘/땅)
  sunDir: [0.4, 0.6, 0.7], sunColor: [1, 1, 1], ambSky: [0.78, 0.86, 0.93], ambGround: [0.42, 0.46, 0.48],
};

const srgbLin = (a) => new THREE.Color().setRGB(a[0], a[1], a[2], THREE.LinearSRGBColorSpace);
const srgb = (a) => new THREE.Color().setRGB(a[0], a[1], a[2], THREE.SRGBColorSpace);

// ---------- 무늬 그림(원본은 고도 FastNoiseLite 로 만든 NoiseTexture2D) ----------
function mulberry(seed) { return () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
// 이어 붙여도 이음매 없는 그래디언트 잡음(주기 per 칸)
function periodicNoise(size, per, rnd) {
  const g = new Float32Array(per * per * 2);
  for (let i = 0; i < per * per; i++) { const a = rnd() * Math.PI * 2; g[i * 2] = Math.cos(a); g[i * 2 + 1] = Math.sin(a); }
  const out = new Float32Array(size * size);
  const fade = (t) => t * t * t * (t * (t * 6 - 15) + 10);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const fx = (x / size) * per, fy = (y / size) * per, ix = Math.floor(fx), iy = Math.floor(fy), tx = fx - ix, ty = fy - iy;
    const dot = (cx, cy, dx, dy) => { const k = ((cy % per) * per + (cx % per)) * 2; return g[k] * dx + g[k + 1] * dy; };
    const a = dot(ix, iy, tx, ty), b = dot(ix + 1, iy, tx - 1, ty), c = dot(ix, iy + 1, tx, ty - 1), d = dot(ix + 1, iy + 1, tx - 1, ty - 1);
    const u = fade(tx), v = fade(ty);
    out[y * size + x] = (a + (b - a) * u) + ((c + (d - c) * u) - (a + (b - a) * u)) * v;
  }
  return out;
}
// 잔물결 노멀 그림: 원본 = 심플렉스 3겹(빈도 0.02, 512칸) → 노멀(세기 6)
function makeDetailNormal(size = 256) {
  const rnd = mulberry(7), h = new Float32Array(size * size);
  [[5, 1], [10, 0.5], [20, 0.25]].forEach(([per, amp]) => { const n = periodicNoise(size, per, rnd); for (let i = 0; i < h.length; i++) h[i] += n[i] * amp; });
  const data = new Uint8Array(size * size * 4), k = 6 * size / 512 * 2.2;
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const at = (xx, yy) => h[((yy + size) % size) * size + ((xx + size) % size)];
    const dx = (at(x + 1, y) - at(x - 1, y)) * k, dy = (at(x, y + 1) - at(x, y - 1)) * k;
    const l = Math.hypot(dx, dy, 1), i = (y * size + x) * 4;
    data[i] = Math.round((-dx / l * 0.5 + 0.5) * 255); data[i + 1] = Math.round((-dy / l * 0.5 + 0.5) * 255); data[i + 2] = Math.round((1 / l * 0.5 + 0.5) * 255); data[i + 3] = 255;
  }
  const t = new THREE.DataTexture(data, size, size); return finishTex(t);
}
// 거품 무늬: 원본 = 셀룰러 잡음(빈도 0.03, 256칸) → 점에서 멀수록 밝음 = 칸 그물
function makeFoamTex(size = 256, per = 8) {
  const rnd = mulberry(11), pts = [];
  for (let j = 0; j < per; j++) for (let i = 0; i < per; i++) pts.push([(i + rnd()) / per, (j + rnd()) / per]);
  const v = new Float32Array(size * size); let lo = 1e9, hi = -1e9;
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const px = (x + 0.5) / size, py = (y + 0.5) / size, ci = Math.floor(px * per), cj = Math.floor(py * per); let best = 9;
    for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
      const ii = (ci + di + per) % per, jj = (cj + dj + per) % per, p = pts[jj * per + ii];
      let qx = p[0] + Math.floor((ci + di) / per) * 1, qy = p[1] + Math.floor((cj + dj) / per) * 1;
      const d = Math.hypot(qx - px, qy - py); if (d < best) best = d;
    }
    v[y * size + x] = best; lo = Math.min(lo, best); hi = Math.max(hi, best);
  }
  const data = new Uint8Array(size * size * 4);
  for (let i = 0; i < v.length; i++) { const c = Math.round(((v[i] - lo) / (hi - lo)) * 255); data[i * 4] = data[i * 4 + 1] = data[i * 4 + 2] = c; data[i * 4 + 3] = 255; }
  return finishTex(new THREE.DataTexture(data, size, size));
}
function finishTex(t) {
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true; t.colorSpace = THREE.NoColorSpace; t.needsUpdate = true; return t;
}
let sharedTex = null;
const textures = () => (sharedTex ||= { detail: makeDetailNormal(), foam: makeFoamTex() });

/**
 * 바다 만들기
 * @param {object} o size 넓이(m, 정사각), step 그물 칸(m), center [x, z], y 바다 높이,
 *   scale 길이 배율, speed 파도 빠르기 배수(기본 1 = 크기를 줄여도 원본과 같은 느낌), sea 'calm'|'lively'|'rough' 또는 [[방향, 파장, 높이, 가파름], …](원본 m 단위),
 *   그 밖의 키는 OCEAN_DEFAULTS 를 덮어씀
 */
export function createOcean(o = {}) {
  const P = { ...OCEAN_DEFAULTS, ...o };
  const scale = o.scale ?? 1, size = o.size ?? 120, step = o.step ?? Math.max(0.05, 0.5 * scale);
  const seg = Math.min(1024, Math.round(size / step));
  const geo = o.geometry ?? new THREE.PlaneGeometry(size, size, seg, seg); if (!o.geometry) geo.rotateX(-Math.PI / 2);
  const tex = textures();
  const v3 = (a) => new THREE.Vector3(a[0], a[1], a[2]);
  const U = {
    uWaveShape: { value: Array.from({ length: MAX_WAVES }, () => new THREE.Vector4()) },
    uWaveSize: { value: Array.from({ length: MAX_WAVES }, () => new THREE.Vector2()) },
    uWaveClock: { value: new Array(MAX_WAVES).fill(0) },
    uWaveCount: { value: 0 },
    uCalmX: { value: Array.from({ length: MAX_CALM }, () => new THREE.Vector4()) },
    uCalmZ: { value: Array.from({ length: MAX_CALM }, () => new THREE.Vector4()) },
    uCalmCount: { value: 0 },
    uEye: { value: new THREE.Vector2() }, uWaveFade: { value: new THREE.Vector2(...P.waveFade) },
    uAlbedo: { value: srgb(P.albedo) }, uDeep: { value: srgb(P.deep) }, uShore: { value: srgb(P.shore) }, uShallowTint: { value: srgb(P.shallowTint) },
    uSss: { value: srgb(P.sss) }, uSky: { value: srgb(P.sky) }, uFoamColor: { value: srgb(P.foamColor) },
    uDepthColorDist: { value: P.depthColorDist * scale }, uDepthFadeDist: { value: P.depthFadeDist * scale }, uShoreColorDepth: { value: P.shoreColorDepth * scale },
    uShallowGlow: { value: P.shallowGlow }, uColorPatches: { value: P.colorPatches }, uColorPatchSize: { value: P.colorPatchSize * scale },
    uDarkStrength: { value: P.darkStrength }, uShallowOpacity: { value: P.shallowOpacity }, uColorSteps: { value: P.colorSteps },
    uWaveShading: { value: P.waveShading }, uSssStrength: { value: P.sssStrength }, uSkyReflection: { value: P.skyReflection },
    uGlintSize: { value: P.glintSize }, uGlint: { value: P.glint }, uSparkle: { value: P.sparkle },
    uWind: { value: new THREE.Vector2(...P.wind) },
    uDetail: { value: tex.detail }, uDetailScale: { value: P.detailScale / scale }, uDetailSpeed: { value: P.detailSpeed }, uDetailStrength: { value: P.detailStrength },
    uFoamTex: { value: tex.foam }, uFoamScale: { value: P.foamScale / scale }, uFoamSpeed: { value: P.foamSpeed }, uFoamGlow: { value: P.foamGlow },
    uCrestStart: { value: P.crestStart }, uCrestEnd: { value: P.crestEnd }, uContactSize: { value: P.contactSize * scale }, uContactFlat: { value: P.contactFlat },
    uShoreWash: { value: P.shoreWash * scale }, uShoreFoam: { value: P.shoreFoam * scale }, uScattered: { value: P.scattered },
    uTrail: { value: Array.from({ length: MAX_TRAIL_POINTS }, () => new THREE.Vector4()) },
    uTrailEnd: { value: new Array(MAX_TRAILS).fill(0) }, uTrailBox: { value: Array.from({ length: MAX_TRAILS }, () => new THREE.Vector4()) }, uTrailCount: { value: 0 },
    uLen1: { value: new THREE.Vector4(P.detailFade[0] * scale, P.detailFade[1] * scale, P.sparkleDist * scale, P.sssHeight * scale) },
    uLen2: { value: new THREE.Vector4(P.dark[0] * scale, P.dark[1] * scale, P.scatterArea * scale, P.scatterFade[0] * scale) },
    uLen3: { value: new THREE.Vector4(P.scatterFade[1] * scale, P.floorRefraction / scale, P.edgeScale / scale, P.edgeWobble * scale) },
    uSunDir: { value: v3(P.sunDir).normalize() }, uSunColor: { value: srgb(P.sunColor) }, uAmbSky: { value: srgb(P.ambSky) }, uAmbGround: { value: srgb(P.ambGround) },
    uTime: { value: 0 }, uScreen: { value: null }, uDepth: { value: null }, uRes: { value: new THREE.Vector2(1, 1) },
    uProjInv: { value: new THREE.Matrix4() }, uViewInv: { value: new THREE.Matrix4() }, uRect: { value: new THREE.Vector4(0, 0, 1, 1) },
  };
  // 흐르는 물 무늬(개울): flow = { t0, len, center(t), halfWidth(t), speed(t), strength(t) }, t = -z (물은 t 가 커지는 쪽으로 흐름)
  const defines = {};
  if (o.flow) {
    const F = o.flow, N = 512, fn = (v, d) => (typeof v === 'function' ? v : () => (v ?? d));
    const cx = fn(F.center, 0), hw = fn(F.halfWidth, 1), sp = fn(F.speed, 0.3), st = fn(F.strength, 1);
    const data = new Float32Array(N * 4), ref = F.speedRef ?? sp(F.t0 ?? 0); let tau = 0;
    for (let i = 0; i < N; i++) {
      const t = (F.t0 ?? 0) + (i / (N - 1)) * F.len;
      if (i) tau += (F.len / (N - 1)) / Math.max(0.02, sp(t - F.len / (N - 1) / 2));
      data[i * 4] = cx(t); data[i * 4 + 1] = hw(t); data[i * 4 + 2] = st(t); data[i * 4 + 3] = tau;
    }
    const ft = new THREE.DataTexture(data, N, 1, THREE.RGBAFormat, THREE.FloatType); ft.magFilter = ft.minFilter = THREE.NearestFilter; ft.needsUpdate = true;
    U.uFlowTex = { value: ft }; U.uFlow = { value: new THREE.Vector4(F.t0 ?? 0, F.len, N, ref) };
    U.uFlowLook = { value: new THREE.Vector4(F.amount ?? 1, F.lines ?? 0.6, F.comb ?? 0.75, F.unit ?? 1) };
    defines.OCEAN_FLOW = 1;
    if (F.style === 'fall') {   // 폭포 무늬(지브리풍 폭포 파일의 계산, 수치를 조금 바꿈. 2026-12-21 사용자 결정)
      defines.OCEAN_FLOW_PAINT = 1; defines.OCEAN_FLOW_FALL = 1;
      U.uFlowPaint = { value: new THREE.Vector4(F.fallSpeed ?? 0.3, 0, F.cover ?? 0.97, 0) };
      U.uFlowPaint2 = { value: new THREE.Vector4(0, 0, 0, 0) };
      U.uFlowRamp = { value: [srgbLin(F.top ?? [0.456, 0.604, 0.25]), srgbLin(F.bottom ?? [0.16, 0.209, 0.09]), new THREE.Color(), new THREE.Color(), new THREE.Color()] };
    } else if (F.style === 'paint') {   // 칠한 듯한 무늬: strength(t) = 급류의 흰 정도(0~1)
      defines.OCEAN_FLOW_PAINT = 1;
      const R = F.ramp ?? ['#4a55c8', '#6f8fe0', '#8fd0ea', '#c9eef5', '#f6fcfd'];
      U.uFlowPaint = { value: new THREE.Vector4(F.across ?? 15, F.along ?? 1.1, F.cover ?? 0.96, F.debug ?? 0) };
      U.uFlowPaint2 = { value: new THREE.Vector4(F.warp ?? 1.1, F.hard ?? 0.7, F.border ?? 0.75, F.soft ?? 0.08) };
      U.uFlowRamp = { value: R.map((c) => new THREE.Color(c)) };
    }
  }
  // 물 위 표시(퍼지는 고리·그늘)와 밀려오는 물마루: 쓰는 곳에서만 켬. finish = { head, body, uniforms } 는 다 칠한 색(lit)을 마지막에 손보는 계산(수평선 따위)
  const mark = o.marks ?? 0, ridge = o.ridges ?? 0;
  if (o.softFoam) defines.OCEAN_SOFT_FOAM = o.softFoam.toFixed(2);      // 1m 에 방울이 몇 개인지
  if (mark) { defines.OCEAN_MARKS = mark; U.uMark = { value: Array.from({ length: mark }, () => new THREE.Vector4()) }; }
  if (ridge) { defines.OCEAN_RIDGE = ridge; U.uRidge = { value: Array.from({ length: ridge }, () => new THREE.Vector4()) }; U.uRidgeB = { value: Array.from({ length: ridge }, () => new THREE.Vector4(0, 1, 1, 0)) }; }
  if (o.finish) Object.assign(U, o.finish.uniforms);
  const material = new THREE.ShaderMaterial({ vertexShader: OCEAN_VERT, fragmentShader: OCEAN_FRAG.replace('//@HEAD', o.finish?.head ?? '').replace('//@FINISH', o.finish?.body ?? ''), uniforms: U, defines, side: THREE.DoubleSide });
  const mesh = new THREE.Mesh(geo, material);
  mesh.position.set(o.center?.[0] ?? 0, o.y ?? 0, o.center?.[1] ?? 0);
  mesh.frustumCulled = false; mesh.name = 'Ocean'; mesh.userData.noLine = true;

  // ---------- 파도 ----------
  // 빠르기: 작은 파도는 진짜로는 더 빨리 움직임(√(g·k)). 크기만 줄인 바다는 그 때문에 물살이 빨라 보이므로
  // 기본으로 √scale 을 곱해 '원본 바다를 멀리서 본 것'과 같은 빠르기로 맞춤. speed 를 주면 그 값을 더 곱함
  let shape = [], wsize = [], time = 0, speed = Math.sqrt(scale) * (o.speed ?? 1);
  function setWaves(sea) {
    const list = typeof sea === 'string' ? SEA_STATES[sea] : sea;
    shape = []; wsize = [];
    for (const [deg, len, h, steep] of list.slice(0, MAX_WAVES)) {
      const a = deg * Math.PI / 180, k = Math.PI * 2 / (len * scale);
      shape.push([Math.cos(a), Math.sin(a), k, Math.sqrt(G * k) * speed]); wsize.push([h * scale, steep]);
    }
    U.uWaveCount.value = shape.length;
    for (let i = 0; i < MAX_WAVES; i++) { const s = shape[i] || [0, 0, 1, 0], z = wsize[i] || [0, 0]; U.uWaveShape.value[i].set(...s); U.uWaveSize.value[i].set(...z); }
  }
  setWaves(o.sea ?? 'lively');
  let strength = 1;
  const phase = (i, x, z) => { const w = shape[i]; return w[2] * (w[0] * x + w[1] * z) - w[3] * time; };

  // ---------- 잔잔한 구역 ----------
  const calms = [];
  function pushCalm() {
    U.uCalmCount.value = Math.min(calms.length, MAX_CALM);
    for (let i = 0; i < MAX_CALM; i++) {
      const c = calms[i];
      if (!c) { U.uCalmX.value[i].set(0, 0, 0, 0); U.uCalmZ.value[i].set(0, 0, 0, 0); continue; }
      // 세상 (x, z) → 구역 공간(반지름 1 원): 돌림(rot)·늘임(rx, rz)·옮김의 역
      const cs = Math.cos(c.rot || 0), sn = Math.sin(c.rot || 0);
      const ax = cs / c.rx, ay = sn / c.rx, bx = -sn / c.rz, by = cs / c.rz;
      U.uCalmX.value[i].set(ax, ay, -(ax * c.x + ay * c.z), c.calm ?? 0.8);
      U.uCalmZ.value[i].set(bx, by, -(bx * c.x + by * c.z), c.softness ?? 0.5);
    }
  }
  function calmAt(x, z) {
    let k = 1;
    for (let i = 0; i < U.uCalmCount.value; i++) {
      const X = U.uCalmX.value[i], Z = U.uCalmZ.value[i];
      const lx = X.x * x + X.y * z + X.z, lz = Z.x * x + Z.y * z + Z.z, l = Math.hypot(lx, lz);
      const t = Math.min(1, Math.max(0, (l - (1 - Z.w)) / Math.max(Z.w, 1e-4))), inside = 1 - t * t * (3 - 2 * t);
      k = Math.min(k, 1 - X.w * inside);
    }
    return k;
  }

  // ---------- 높이 묻기(원본 get_height: 옆으로 밀린 만큼 되짚어 평평한 점을 찾음) ----------
  function shift(x, z) {
    let ox = 0, oz = 0;
    for (let i = 0; i < shape.length; i++) { const w = shape[i], c = wsize[i][1] / w[2] * Math.cos(phase(i, x, z)); ox += w[0] * c; oz += w[1] * c; }
    return [ox, oz];
  }
  function getHeight(x, z, steps = 6) {
    const calm = calmAt(x, z); let px = x, pz = z;
    for (let s = 0; s < steps; s++) { const [ox, oz] = shift(px, pz); px = x - ox * calm; pz = z - oz * calm; }
    let rise = 0; for (let i = 0; i < shape.length; i++) rise += wsize[i][0] * Math.sin(phase(i, px, pz));
    return mesh.position.y + rise * calm * strength;
  }

  /** 밀려오는 물마루가 그 자리의 물을 얼마나 올리는지(m) */
  function ridgeHeight(x, z) {
    let best = 0;
    for (let i = 0; i < ridge; i++) {
      const a = U.uRidge.value[i], b = U.uRidgeB.value[i]; if (a.w <= 0) continue;
      const side = Math.abs(-a.y * x + a.x * z - b.x); if (side > b.y) continue;
      const X = (a.x * x + a.y * z - a.z) / b.z + b.w; let q = X, h = 0;
      for (let n = 0; n < 5; n++) { h = 0.5 + 0.5 * Math.cos(Math.PI * Math.min(1, Math.max(-1, q < 0 ? q / 2.5 : q))); q = X - b.w * h * h; }
      best = Math.max(best, a.w * h * Math.min(1, (b.y - side) / (b.y * 0.38)));
    }
    return best && best * calmAt(x, z);
  }

  // ---------- 물결 자국 ----------
  const trails = [];
  function pushTrails() {
    let count = 0, n = 0;
    for (const tr of trails) {
      if (n >= MAX_TRAILS) break;
      const first = count, moving = tr.isMoving(), room = MAX_TRAIL_POINTS - count - (moving ? 1 : 0);
      const pts = tr.points;
      for (let i = Math.max(pts.length - room, 0); i < pts.length; i++) { const q = pts[i], age = tr.ageOf(q[3]); U.uTrail.value[count++].set(q[0], q[2], age, tr.widthAt(q[1], age)); }
      if (moving && count < MAX_TRAIL_POINTS && count > first) { const p = tr.obj.getWorldPosition(new THREE.Vector3()); U.uTrail.value[count++].set(p.x, p.z, 0, tr.widthAt(tr.speedFactor(), 0)); }
      if (count - first < 2) { count = first; continue; }
      let lx = 1e9, lz = 1e9, hx = -1e9, hz = -1e9;
      for (let i = first; i < count; i++) { const q = U.uTrail.value[i], r = q.w * 1.2; lx = Math.min(lx, q.x - r); lz = Math.min(lz, q.y - r); hx = Math.max(hx, q.x + r); hz = Math.max(hz, q.y + r); }
      U.uTrailEnd.value[n] = count; U.uTrailBox.value[n].set(lx, lz, hx, hz); n++;
    }
    U.uTrailCount.value = n;
  }

  // ---------- 물을 뺀 장면을 먼저 그려 둘 그림(색 + 깊이) ----------
  let rt = null;
  const size2 = new THREE.Vector2();
  function ensureRT(renderer) {
    renderer.getDrawingBufferSize(size2);
    const w = Math.max(1, size2.x | 0), h = Math.max(1, size2.y | 0);
    if (rt && rt.width === w && rt.height === h) return rt;
    rt?.dispose();
    rt = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, depthTexture: new THREE.DepthTexture(w, h) });
    rt.depthTexture.type = THREE.UnsignedIntType;
    U.uScreen.value = rt.texture; U.uDepth.value = rt.depthTexture; U.uRes.value.set(w, h);
    return rt;
  }

  const aim = trimSheet(mesh), box = new THREE.Box3();
  /** 물에 닿지 않는 것(갑판 위 물건, 섬 위 나무)을 이번 그림에서만 뺌: 물속을 비추는 그림에는 보일 일이 없음. 반환 = 뺀 것들(그린 뒤 layers 를 되돌림) */
  function above(scene) {
    const out = [], top = mesh.getWorldPosition(new THREE.Vector3()).y + 2.4 * scale;
    scene.traverseVisible((m) => {
      if (!m.isMesh || m === mesh || !m.geometry.attributes.position) return; let low; if (m.isSkinnedMesh) low = m.skeleton.bones[0].matrixWorld.elements[13] - 0.45;
      else { if (m.isInstancedMesh || m.frustumCulled === false) return; if (!m.geometry.boundingBox) m.geometry.computeBoundingBox(); low = box.copy(m.geometry.boundingBox).applyMatrix4(m.matrixWorld).min.y; }
      if (low > top) { m.userData.dryMask = m.layers.mask; m.layers.mask = 0; out.push(m); }
    });
    return out;
  }
  const api = {
    mesh, material, uniforms: U, scale,
    get time() { return time; }, set time(v) { time = v; },
    setWaves,
    setSun(dir, color) { U.uSunDir.value.copy(dir).normalize(); if (color) U.uSunColor.value.copy(color); },
    /** 잔잔한 구역: x, z 가운데, rx, rz 반지름(m), rot 돌림(rad), calm 0~1(1 = 잔잔), softness 0~1 */
    addCalm(c) { calms.push(c); pushCalm(); return c; },
    removeCalm(c) { const i = calms.indexOf(c); if (i >= 0) calms.splice(i, 1); pushCalm(); },
    addTrail(t) { trails.push(t); return t; },
    removeTrail(t) { const i = trails.indexOf(t); if (i >= 0) trails.splice(i, 1); },
    /** 파도 높이를 통째로 키우고 줄임(1 = 그대로) */
    setStrength(k) { if (k === strength) return; strength = k; for (let i = 0; i < shape.length; i++) U.uWaveSize.value[i].x = wsize[i][0] * k; },
    /** 물 위 표시: i 번째에 [x, z, 반지름, 세기](+ 퍼지는 물거품 고리, - 그늘). 넘치는 것은 버리고 남는 자리는 비움 */
    setMarks(list) { for (let i = 0; i < mark; i++) { const m = list[i]; if (m) U.uMark.value[i].set(...m); else U.uMark.value[i].w = 0; } },
    /** 밀려오는 물마루: { dx, dz 나아가는 방향, s 마루가 보이는 자리, h 높이, mid·half 옆 가운데와 반길이, width 앞쪽 너비, curl 말리는 정도 } */
    setRidges(list) { for (let i = 0; i < ridge; i++) { const r = list[i]; if (r) { U.uRidge.value[i].set(r.dx, r.dz, r.s, r.h); U.uRidgeB.value[i].set(r.mid ?? 0, r.half ?? 1, r.width ?? 0.2, r.curl ?? 0.9); } else U.uRidge.value[i].w = 0; } },
    getHeight, calmAt, ridgeHeight,
    /** 물 표면 기울기(노멀): 둘레 네 곳의 높이로 */
    getNormal(x, z, r = 0.4 * scale, steps = 2) {
      const hx = getHeight(x + r, z, steps) - getHeight(x - r, z, steps), hz = getHeight(x, z + r, steps) - getHeight(x, z - r, steps);
      return new THREE.Vector3(-hx, 2 * r, -hz).normalize();
    },
    /** 매 그림마다: dt 초, 카메라, 파도가 사라지는 거리의 기준점(없으면 카메라 x, z) */
    update(dt, camera, eye) {
      time += dt; U.uTime.value += dt;
      for (let i = 0; i < shape.length; i++) { const v = (shape[i][3] * time) % (Math.PI * 2); U.uWaveClock.value[i] = v < 0 ? v + Math.PI * 2 : v; }
      if (eye) U.uEye.value.set(eye.x, eye.y ?? eye.z); else U.uEye.value.set(camera.position.x, camera.position.z);
      for (const t of trails) t.update(dt);
      pushTrails();
    },
    /** 물을 뺀 장면 → 그림, 그다음 물까지 화면에 */
    /** rect = 화면을 나눠 그릴 때 이 그림의 자리 { x, y, w, h } (CSS 점, y 는 아래에서부터). 주면 그 자리에만 그림 */
    render(renderer, scene, camera, rect = null) {
      const r = ensureRT(renderer);
      camera.updateMatrixWorld();
      U.uProjInv.value.copy(camera.projectionMatrixInverse); U.uViewInv.value.copy(camera.matrixWorld);
      if (rect) {
        const pr = renderer.getPixelRatio(), x = Math.floor(rect.x * pr), y = Math.floor(rect.y * pr), w = Math.floor(rect.w * pr), h = Math.floor(rect.h * pr);
        r.viewport.set(x, y, w, h); r.scissor.set(x, y, w, h); r.scissorTest = true;
        U.uRect.value.set(x / r.width, y / r.height, w / r.width, h / r.height);
        renderer.setViewport(rect.x, rect.y, rect.w, rect.h); renderer.setScissor(rect.x, rect.y, rect.w, rect.h); renderer.setScissorTest(true);
      } else { r.viewport.set(0, 0, r.width, r.height); r.scissorTest = false; U.uRect.value.set(0, 0, 1, 1); }
      // under = { color, hide }: 물을 뺀 그림에서 바닥 없는 곳의 색과, 그때만 숨길 것(하늘 그림). 물속 물체 가장자리에 하늘색이 비쳐 들지 않게
      // 이 그림에는 물에 닿는 것만 필요함. 그림자는 진짜 그림에서 한 번만
      aim(camera); const vis = mesh.visible, bg = scene.background, SM = renderer.shadowMap, sh = [SM.autoUpdate, SM.needsUpdate], dry = above(scene); mesh.visible = false; SM.autoUpdate = SM.needsUpdate = false; if (o.under) { scene.background = o.under.color; for (const h of o.under.hide ?? []) h.visible = false; }
      renderer.setRenderTarget(r); renderer.render(scene, camera);
      mesh.visible = vis; [SM.autoUpdate, SM.needsUpdate] = sh; for (const m of dry) m.layers.mask = m.userData.dryMask; if (o.under) { scene.background = bg; for (const h of o.under.hide ?? []) h.visible = true; } renderer.setRenderTarget(null); renderer.render(scene, camera);
    },
    dispose() { geo.dispose(); material.dispose(); rt?.dispose(); },
  };
  return api;
}

/** 물길을 따라가는 띠 그물(개울용): center(t)·halfWidth(t), t = -z. createOcean({ geometry }) 에 넘김 */
export function riverGeometry({ t0 = 0, len, center, halfWidth, step = 0.08, over = 0.15 }) {
  const n = Math.ceil(len / step) + 1, pos = [], idx = [];
  let cols = 0; for (let i = 0; i < n; i++) cols = Math.max(cols, Math.ceil((halfWidth(t0 + (i / (n - 1)) * len) + over) * 2 / step));
  for (let i = 0; i < n; i++) {
    const t = t0 + (i / (n - 1)) * len, c = center(t), w = halfWidth(t) + over;
    for (let j = 0; j <= cols; j++) pos.push(c + (j / cols * 2 - 1) * w, 0, -t);
    if (i) for (let j = 0; j < cols; j++) { const a = (i - 1) * (cols + 1) + j, b = a + 1, d = a + cols + 1, e = d + 1; idx.push(a, b, d, b, e, d); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); return g;
}

/** 물결 자국(원본 water_trail.gd): 움직이는 물체 뒤에 남는 거품 길 */
export class WaterTrail {
  constructor(obj, o = {}) {
    const s = o.scale ?? 1;
    this.obj = obj; this.lifetime = o.lifetime ?? 6; this.width = (o.width ?? 0.8) * s; this.spread = o.spread ?? 2.5;
    this.spacing = (o.spacing ?? 0.8) * s; this.minSpeed = (o.minSpeed ?? 0.3) * s; this.fullSpeed = (o.fullSpeed ?? 8) * s; this.slowWidth = o.slowWidth ?? 0.4;
    this.points = []; this.clock = 0; this.last = null; this.prev = null; this.speed = 0;
  }
  update(dt) {
    this.clock += dt;
    const p = this.obj.getWorldPosition(new THREE.Vector3());
    if (!this.last) { this.last = p.clone(); this.prev = p.clone(); }
    if (dt > 0) { const st = Math.hypot(p.x - this.prev.x, p.z - this.prev.z); this.speed += (st / dt - this.speed) * (1 - Math.exp(-8 * dt)); }
    this.prev.copy(p);
    const moved = Math.hypot(p.x - this.last.x, p.z - this.last.z);
    if (moved >= this.spacing) { this.last.copy(p); if (this.speed >= this.minSpeed) this.points.push([p.x, this.speedFactor(), p.z, this.clock]); }
    else if (this.speed < this.minSpeed) this.last.copy(p);
    while (this.points.length && this.clock - this.points[0][3] > this.lifetime) this.points.shift();
  }
  ageOf(t) { return Math.min(1, Math.max(0, (this.clock - t) / this.lifetime)); }
  speedFactor() { return Math.min(1, Math.max(0, (this.speed - this.minSpeed) / Math.max(this.fullSpeed - this.minSpeed, 0.01))); }
  widthAt(fast, age) { return this.width * (this.slowWidth + (1 - this.slowWidth) * fast) * (1 + this.spread * age); }
  isMoving() { return this.speed >= this.minSpeed; }
}

/** 뜨는 물체(원본 demo/floater.gd): 물 높이를 따라 오르내리고 기울기를 따라 기움. 물체의 y·기울기만 바꿈 */
export function floatOn(ocean, obj, o = {}) {
  const radius = o.radius ?? 0.8 * ocean.scale, follow = o.follow ?? 6, sink = o.sink ?? 0, tilt = o.tilt ?? true;
  let wy = obj.position.y; const nrm = new THREE.Vector3(0, 1, 0), up = new THREE.Vector3(0, 1, 0), q = new THREE.Quaternion(), yaw = new THREE.Quaternion();
  return {
    obj,
    update(dt) {
      wy = ocean.getHeight(obj.position.x, obj.position.z, 2) - sink;
      if (tilt) nrm.copy(ocean.getNormal(obj.position.x, obj.position.z, radius));
      const t = 1 - Math.exp(-follow * dt);
      obj.position.y += (wy - obj.position.y) * t;
      if (tilt) {
        yaw.setFromAxisAngle(up, obj.userData.yaw ?? 0);
        q.setFromUnitVectors(up, nrm).multiply(yaw);
        obj.quaternion.slerp(q, t);
      }
    },
  };
}
