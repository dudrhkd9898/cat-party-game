// 싸움구름(기획서 7장 2026-12-04, 2026-12-24 사용자: 만들어줘 + 이정표의 휘리릭 효과를 활용): 같은 칸에서 만난 두 고양이가 휘리릭 돌며 먼지 구름이 되고,
// 힘겨루기 동안 구름이 우당탕 튀면서 팔·다리·머리·꼬리가 튀어나온다. 끝나면 움츠렸다 펑 터지고, 진 고양이는 날아가고 이긴 고양이는 빙글 돌아 선다(날아가고 서는 것은 board-scene.js).
// 튀어나오는 팔다리는 그 고양이의 진짜 몸에서 떼어 낸 조각(cutParts)이라 고양이 모델이 바뀌어도 그대로 맞는다. 글자는 없음.
import * as THREE from 'three';
import { sfx } from './sfx.js';
import { smearMat } from './sign-post.js';
import { DOLL_KINDS } from './felt-doll.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), ss = (a, b, x) => { x = cl((x - a) / (b - a)); return x * x * (3 - 2 * x); }, lerp = (a, b, k) => a + (b - a) * k;
const rnd = (a, b) => a + Math.random() * (b - a), pick = (L) => L[Math.floor(Math.random() * L.length)], TAU = Math.PI * 2, outBack = (u, k = 2.2) => 1 + (k + 1) * (u - 1) ** 3 + k * (u - 1) ** 2;

/** 먼지 색: 해 받는 곳, 가장자리, 그늘, 아래쪽 그늘, 돌돌 말린 선, 빛나는 테, 덩어리 사이의 골. 갈림길의 분홍 구름과 헷갈리지 않게 하늘빛의 노랑·복숭아 쪽 */
const DUST = ['#fff3d6', '#fffbf0', '#f3bfae', '#cf9cc4', '#efb98f', '#fffef8', '#fbd3a0'];
const CORE = 6, BOIL = 18, BITS = 30, STARS = 14, R0 = 0.46;      // 속 덩어리 · 끓는 덩어리 · 튀는 조각 · 별 · 구름 반지름(m)
export const BRAWL_IN = 0.34, BRAWL_OUT = 0.26;                    // 돌면서 구름이 되는 시간 · 터지기 전 움츠리는 시간(초)
const SLAMS = [1.15, 2.3, 3.3, 4.15];                             // 구름째 튀어 올랐다가 쾅 떨어지는 때(구름이 된 뒤 초)

// ───────── 고양이 몸에서 팔·다리·머리·꼬리 떼어 내기 ─────────
const GROUP = { arm_l: /^(upperarm|lowerarm|hand|thumb|index|middle|ring|pinky).*_l$/, arm_r: /^(upperarm|lowerarm|hand|thumb|index|middle|ring|pinky).*_r$/, leg_l: /^(thigh|calf|foot|ball).*_l$/, leg_r: /^(thigh|calf|foot|ball).*_r$/, head: /^(Head|ear|eye|jaw)/, tail: /^tail/ };
const AXIS = { arm_l: ['upperarm_l', 'hand_l'], arm_r: ['upperarm_r', 'hand_r'], leg_l: ['thigh_l', 'foot_l'], leg_r: ['thigh_r', 'foot_r'], head: ['Head'], tail: ['tail_01', 'tail_03'] };
const under = (b) => { for (; b?.isBone; b = b.parent) if (b.name === 'Head') return true; return false; };      // 머리 뼈 아래에 있는 뼈인지
/** 몸의 겉면을 뼈 무게로 갈라 조각으로. 조각마다 관절이 원점, 뻗는 쪽이 +y, 고양이의 앞이 +z(머리는 선 그대로). 반환 {이름: {obj, len}, tall} */
export function cutParts(doll) {
  const skins = [], bind = {}, tall = new THREE.Box3(), out = {}, v = V(); doll.object.traverse((o) => { if (o.isSkinnedMesh) skins.push(o); });
  for (const m of skins) m.skeleton.bones.forEach((b, i) => { bind[b.name] ??= m.skeleton.boneInverses[i].clone().invert(); });
  const at = (n) => bind[n] && V().setFromMatrixPosition(bind[n]);
  for (const m of skins) { const P = m.geometry.attributes.position; for (let i = 0; i < P.count; i += 3) tall.expandByPoint(v.fromBufferAttribute(P, i).applyMatrix4(m.bindMatrix)); }
  for (const [name, re] of Object.entries(GROUP)) {
    const obj = new THREE.Group(), a = at(AXIS[name][0]), b = AXIS[name][1] && at(AXIS[name][1]), L = new THREE.Matrix4(), box = new THREE.Box3(); if (!a) { if (name !== 'tail') continue; }
    if (a) { const y = b ? b.clone().sub(a).normalize() : V(0, 1, 0), z = Math.abs(y.z) > 0.8 ? V(0, 1, 0) : V(0, 0, 1), x = V().crossVectors(y, z).normalize(); z.crossVectors(x, y); L.makeBasis(x, y, z).setPosition(a).invert(); }
    const mug = name === 'head' && doll.frozen?.();      // 얼굴 뼈가 있는 고양이는 이를 악문 얼굴로
    for (const m of skins) {
      const g = m.geometry, SI = g.attributes.skinIndex, SW = g.attributes.skinWeight, n = g.attributes.position.count, on = m.skeleton.bones.map((q) => re.test(q.name) || !!(mug && under(q))), w = new Float32Array(n), idx = g.index, T = idx ? idx.count : n, map = new Int32Array(n).fill(-1), tri = [], from = [];
      for (let i = 0; i < n; i++) for (let k = 0; k < 4; k++) if (on[SI.getComponent(i, k)]) w[i] += SW.getComponent(i, k);
      for (let i = 0; i < T; i += 3) { const q = [0, 1, 2].map((k) => (idx ? idx.getX(i + k) : i + k)); if (w[q[0]] + w[q[1]] + w[q[2]] > 1.5) for (const j of q) { if (map[j] < 0) { map[j] = from.length; from.push(j); } tri.push(map[j]); } }
      if (!tri.length) continue;
      const h = new THREE.BufferGeometry(), M = L.clone().multiply(m.bindMatrix), N3 = new THREE.Matrix3().getNormalMatrix(M);
      for (const k of ['position', 'normal', 'color', 'uv']) { const A = g.attributes[k]; if (!A) continue; const s = A.itemSize, d = new Float32Array(from.length * s); from.forEach((j, i) => { for (let c = 0; c < s; c++) d[i * s + c] = A.getComponent(j, c); }); if (mug && k === 'position') from.forEach((j, i) => { for (let c = 0; c < 3; c++) d[i * 3 + c] = mug[skins.indexOf(m)][j * 3 + c]; }); h.setAttribute(k, new THREE.BufferAttribute(d, s)); }
      h.setIndex(tri); h.attributes.position.applyMatrix4(M); h.attributes.normal?.applyNormalMatrix(N3); const o = new THREE.Mesh(h, (mug && doll.mugMat?.(m.material)) || m.material); o.castShadow = o.receiveShadow = true; if (m.renderOrder) { o.renderOrder = m.renderOrder; o.castShadow = false; } obj.add(o); box.expandByObject(o);
    }
    if (name === 'head') for (const c of doll.B.Head.children) {      // 뼈에 매단 부품(귀·눈·코)
      let has = false; c.traverse((o) => { has ||= o.isMesh && !o.isSkinnedMesh; }); if (!has || c.isBone) continue;
      c.updateMatrix(); const q = c.clone(true); q.applyMatrix4(new THREE.Matrix4().multiplyMatrices(L, bind.Head)); obj.add(q); q.updateMatrixWorld(true); box.expandByObject(q);
    }
    if (name === 'tail' && !obj.children.length && doll.tail?.[0]) { const q = doll.tail[0].clone(true); q.position.set(0, 0, 0); q.rotation.set(0, 0, 0); obj.add(q); q.updateMatrixWorld(true); box.expandByObject(q); }      // 마디를 이어 붙인 꼬리
    if (obj.children.length) out[name] = { obj, len: Math.max(0.01, box.max.y), box };
  }
  return { parts: out, tall: Math.max(0.1, tall.max.y - tall.min.y) };
}

// ───────── 구름 ─────────
const VERT = `varying vec3 vN, vV, vI, vW; void main(){ vec4 w = modelMatrix * instanceMatrix * vec4(position, 1.0); vN = mat3(modelMatrix) * mat3(instanceMatrix) * normal; vV = cameraPosition - w.xyz; vW = w.xyz; vI = instanceColor; gl_Position = projectionMatrix * viewMatrix * w; }`;
const FRAG = `varying vec3 vN, vV, vI, vW; uniform vec3 uC[7], uSun, uR, uU, uCen; uniform float uT;
void main(){
  vec3 n = normalize(vN), v = normalize(vV), o = normalize(vW - uCen); float f = 1.0 - clamp(dot(n, v), 0.0, 1.0), l = dot(n, uSun), lit = smoothstep(-0.14, 0.0, l), out1 = vI.x < -0.5 ? 1.0 : smoothstep(-0.10, 0.80, dot(n, o));      // out1 = 구름 가운데에서 바깥을 보는 정도: 낮으면 덩어리 사이의 골
  vec3 c = mix(mix(uC[2], uC[3], smoothstep(0.0, -0.85, n.y)), mix(uC[6], mix(uC[0], uC[1], smoothstep(0.2, 0.95, f)), out1), lit); c = mix(c, c * vec3(0.93, 0.86, 0.90), (1.0 - out1) * (1.0 - lit));
  vec2 q = vec2(dot(n, uR), dot(n, uU)); float r = length(q), s = r / 0.31 - (atan(q.y, q.x) * vI.y + vI.z + uT * 5.0) / 6.2831853, d = abs(fract(s) - 0.5) * 0.31, w = 0.052 * (1.0 - smoothstep(0.30, 0.74, r)), e = fwidth(r) * 1.2 + 0.004;      // 돌돌 말린 선(돌아감): 바깥으로 갈수록 가늘어짐
  c = mix(c, uC[4], (1.0 - smoothstep(w - e, w + e, d)) * step(0.004, w) * max(0.0, vI.x) * 0.85); c = mix(c, uC[5], smoothstep(0.60, 0.96, f) * 0.9 * (1.0 - smoothstep(-0.1, 0.45, dot(o, v))));
  gl_FragColor = vec4(c, 1.0);
  #include <colorspace_fragment>
}`;
const star = (n, a, b) => { const s = new THREE.Shape(); for (let i = 0; i < n * 2; i++) { const r = i % 2 ? b : a, q = i / n * Math.PI; s[i ? 'lineTo' : 'moveTo'](Math.sin(q) * r, Math.cos(q) * r); } return s; };
// 휘리릭 도는 고양이가 훑는 모양(발 → 배 → 목 → 볼 → 귀 끝, 키 1)
const TOP = [[0.02, 0], [0.17, 0.02], [0.22, 0.12], [0.25, 0.28], [0.20, 0.42], [0.18, 0.47], [0.27, 0.54], [0.31, 0.68], [0.26, 0.82], [0.22, 0.90], [0.20, 1.0], [0.10, 0.92], [0.02, 0.90]].map((p) => new THREE.Vector2(...p));

/** 만화처럼 고치기(m 단위로 구움): len = 튀어나오는 길이, fat = 굵기 배율, paw = 끝의 발을 더 키우는 배율, hand = 끝에서 발로 치는 몫. 소매만 길게 늘리고 발은 찌그러지지 않게 키움 */
const TOON = { arm: { len: 0.41, fat: 1.35, paw: 2.0, hand: 0.34 }, leg: { len: 0.37, fat: 1.35, paw: 1.55, hand: 0.42 }, tail: { len: 0.46, fat: 1.7 }, head: { fat: 1.55 } };
// 앞발의 분홍 젤리(큰 것 하나 + 작은 것 셋): 발 크기 1 기준, 앞(+z)에 붙음
const JELLY = [[0, -0.18, 0.40, 0.30], [-0.42, 0.26, 0.17, 0.17], [0, 0.42, 0.18, 0.19], [0.42, 0.26, 0.17, 0.17]], jellyMat = new THREE.MeshStandardMaterial({ color: '#ff9db0', roughness: 0.6, emissive: '#5a1420', emissiveIntensity: 0.25 }), jellyGeo = new THREE.SphereGeometry(1, 14, 10);
function mitten(p, type, k, kind) {
  const { len, fat, paw = 1, hand = 0 } = TOON[type]; if (type === 'head') { p.obj.scale.setScalar(k * fat); return; } if (!hand) { p.obj.scale.set(k * fat, len / p.len, k * fat); return; }
  const tip = Math.min(len * 0.7, hand * p.len * k * fat * paw), v = V(), fur = DOLL_KINDS[kind] && new THREE.Color(DOLL_KINDS[kind].patch), c = new THREE.Color(); let R = 0, Z = 0;
  for (const m of p.obj.children) {
    const P = m.geometry.attributes.position, Q = m.geometry.attributes.color;
    for (let i = 0; i < P.count; i++) {
      v.fromBufferAttribute(P, i); const u = v.y / p.len, w = k * fat * (1 + (paw - 1) * ss(1 - hand - 0.12, 1 - hand + 0.10, u)), y = u < 1 - hand ? u / (1 - hand) * (len - tip) : len - tip + (u - 1 + hand) / hand * tip; P.setXYZ(i, v.x * w, y, v.z * w); if (y > len - tip * 0.75 && y < len - tip * 0.15) { R = Math.max(R, Math.abs(v.x * w)); Z = Math.max(Z, v.z * w); }
      if (Q && fur && m.material.vertexColors) { c.fromBufferAttribute(Q, i).lerp(fur, 1 - ss(len - tip * 1.25, len - tip * 1.05, y)); Q.setXYZ(i, c.r, c.g, c.b); }      // 무늬 없는 하얀 팔(임시 인형)은 누구 것인지 안 보여서 소매만 털색으로
    } m.geometry.computeVertexNormals();
  }
  if (type === 'arm') for (const [x, y, w, h] of JELLY) { const m = new THREE.Mesh(jellyGeo, jellyMat); m.position.set(x * R, len - tip * 0.48 + y * R, Z * Math.sqrt(Math.max(0.1, 1 - (x * x + y * y) * 0.9)) * 0.96); m.scale.set(w * R, h * R, 0.16 * R); m.rotation.y = x * 0.9; m.rotation.x = -y * 0.7; p.obj.add(m); }
}

/** scene, H = 고양이 키(m), now() = 지금 시각, camera, shake(세기). 판마다 하나 만들어 두고 대결마다 start */
export function createBrawl({ scene, cam, H, now, shake, sun = V(-0.3, 0.86, 0.42) }) {
  const root = new THREE.Group(), box = new THREE.Group(), free = new THREE.Group(); root.add(box, free); root.visible = false; scene.add(root);      // box = 구름과 함께 튀는 것, free = 튀어 나간 것
  const U = { uC: { value: DUST.map((c) => new THREE.Color(c)) }, uSun: { value: sun.clone().normalize() }, uR: { value: V(1, 0, 0) }, uU: { value: V(0, 1, 0) }, uCen: { value: V() }, uT: { value: 0 } }, mat = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms: U }), ball = new THREE.SphereGeometry(1, 26, 18);
  const inst = (g, m, n, to) => { const o = new THREE.InstancedMesh(g, m, n); o.frustumCulled = false; o.castShadow = true; to.add(o); return o; }, M = new THREE.Matrix4(), q0 = new THREE.Quaternion(), q1 = new THREE.Quaternion(), p0 = V(), p1 = V(), s0 = V(), e0 = new THREE.Euler();
  const lump = inst(ball, mat, CORE + BOIL, box), bit = inst(ball, mat, BITS, free), col = new THREE.Color(); for (let i = 0; i < CORE + BOIL; i++) lump.setColorAt(i, col.setRGB(i < CORE ? 0 : i % 2 ? 1 : 0, i % 4 > 1 ? 1 : -1, i * 1.7)); for (let i = 0; i < BITS; i++) bit.setColorAt(i, col.setRGB(-1, 1, 0));
  const gold = new THREE.MeshStandardMaterial({ color: '#ffcf33', emissive: '#8a5200', emissiveIntensity: 0.5, roughness: 0.45 }), stars = inst(new THREE.ExtrudeGeometry(star(5, 1, 0.52), { depth: 0.22, bevelEnabled: true, bevelSize: 0.13, bevelThickness: 0.12, bevelSegments: 2 }).translate(0, 0, -0.11), gold, STARS, free);
  // 퍽: 앞발 끝에서 번쩍하는 별꼴 두 겹
  const pows = Array.from({ length: 5 }, () => { const g = new THREE.Group(), a = new THREE.Mesh(new THREE.ShapeGeometry(star(9, 1, 0.55)), new THREE.MeshBasicMaterial({ color: '#ffb52e' })), b = new THREE.Mesh(new THREE.ShapeGeometry(star(9, 0.68, 0.36)), new THREE.MeshBasicMaterial({ color: '#fffbe8' })); b.position.z = 0.02; g.add(a, b); g.visible = false; g.renderOrder = 2; root.add(g); return { g, t0: -9, p: V(), r: 0.1, k: 0 }; });
  // 휘리릭: 구름을 비스듬히 감는 줄(이정표의 도는 잔상과 같은 재질) 셋 = 두 고양이의 색과 흰색
  const rings = [0, 1, 2].map((i) => { const h = [0.40, 0.36, 0.30][i], m = new THREE.Mesh(new THREE.CylinderGeometry(R0 * 1.30, R0 * 1.22, h, 72, 1, true), smearMat({ dir: i % 2 ? 1 : -1, rows: 3, h: h / 2, thin: 0.70, nose: true })); m.frustumCulled = false; m.visible = false; box.add(m); return { m, dir: i % 2 ? 1 : -1, t0: -9, a: 0, D: 0.8 }; });
  // 터질 때 퍼지는 고리
  const wave = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: { uIn: { value: 0 } }, vertexShader: 'varying vec2 q; void main(){ q = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'varying vec2 q; uniform float uIn; void main(){ float r = length(q); if (r > 1.0 || r < uIn) discard; gl_FragColor = vec4(1.0, 0.99, 0.93, 1.0); }', side: THREE.DoubleSide })); wave.visible = false; root.add(wave);

  const kits = new Map();      // 고양이마다 한 번만 떼어 둠
  function kit(c) {
    if (kits.has(c)) return kits.get(c); const K = cutParts(c.doll), k = H / K.tall, pool = [];
    for (const [name, p] of Object.entries(K.parts)) { const type = name.split('_')[0], o = new THREE.Group(); mitten(p, type, k, c.doll.kind); o.add(p.obj); o.visible = false; box.add(o); pool.push({ o, type, name, t0: -9, D: 0, ang: 0 }); }
    const top = new THREE.Mesh(new THREE.LatheGeometry(TOP, 48).scale(H, H, H), smearMat({ c: c.color, w: '#fffdf4', dir: 1, rows: 9, fill: true, thin: 0.55, tall: true, h: H })); top.castShadow = true; top.frustumCulled = false; top.visible = false; scene.add(top);
    const r = { pool, top, tint: new THREE.Color(c.color) }; kits.set(c, r); return r;
  }

  let F = null, last = now(); const puffs = [], bits = [], shots = [];
  const spawn = (o) => { const a = rnd(0, TAU), z = rnd(-0.35, 0.8), h = Math.sqrt(Math.max(0, 1 - z * z)); o.d = V(Math.cos(a) * h, Math.sin(a) * h, z); o.r = rnd(0.17, 0.25); o.P = rnd(0.50, 0.85); };
  for (let i = 0; i < BOIL; i++) { const o = { u: i / BOIL }; spawn(o); puffs.push(o); }
  const fling = (p, v, r, D = 0.6, g = 3) => { bits.push({ p: p.clone(), v, r, D, g, t0: now() }); if (bits.length > BITS) bits.shift(); }, shoot = (p, v, r, D = 0.7) => { shots.push({ p: p.clone(), v, r, D, t0: now(), a: rnd(0, 6), w: rnd(-9, 9) }); if (shots.length > STARS) shots.shift(); };
  const world = (x, y, z, out = V()) => box.localToWorld(out.set(x, y, z));
  function pow(p, r) { const o = pows.reduce((a, b) => (a.t0 < b.t0 ? a : b)); o.p.copy(p); o.t0 = now(); o.r = r; o.k = rnd(0, 6); }
  function whirl(i, D = 0.8) { const o = rings[i]; o.t0 = now(); o.D = D; o.a = rnd(0, TAU); o.m.rotation.set(rnd(-0.55, 0.2), 0, rnd(0.15, 0.7) * (Math.random() < 0.5 ? -1 : 1)); }

  /** 고양이 k 의 팔다리 하나가 튀어나옴. 왼쪽 고양이는 주로 왼쪽으로, 오른쪽 고양이는 오른쪽으로 */
  function pop(k, want = null) {
    const t = now(), pool = F.kits[k].pool, idle = pool.filter((o) => t - o.t0 > o.D), side = (k ? 1 : -1) * (Math.random() < 0.22 ? -1 : 1), type = want || (t - F.head[k] > 1.25 && !busy('head') ? 'head' : pick(['arm', 'arm', 'arm', 'leg', 'leg', 'tail'])), L = idle.filter((o) => o.type === type); if (!L.length) return null;
    const o = pick(L), live = F.kits.flatMap((q) => q.pool).filter((q) => t - q.t0 < q.D); let ang = 0; for (let i = 0; i < 8; i++) { ang = type === 'head' ? (k ? 1 : -1) * rnd(0.35, 0.75) : side * (type === 'leg' ? rnd(0.5, 2.3) : type === 'tail' ? rnd(1.2, 2.2) : rnd(0.25, 1.9)); if (!live.some((q) => Math.abs(q.ang - ang) < (type === 'head' || q.type === 'head' ? 0.75 : 0.5))) break; }
    if (type === 'head') F.head[k] = t; Object.assign(o, { t0: t, D: { head: 0.85, tail: 0.6, leg: 0.46, arm: 0.42 }[type], ang, hitAt: type === 'head' || type === 'tail' ? 9 : 0.11, w: rnd(15, 24), s: Math.random() < 0.5 ? -1 : 1 }); return o;
  }
  const busy = (type) => F.kits.some((K) => K.pool.some((o) => o.type === type && now() - o.t0 < o.D));
  function pose(o, t) {
    const s = t - o.t0, u = s / o.D; o.o.visible = u >= 0 && u < 1; if (!o.o.visible) return;
    const e = u < 0.24 ? outBack(u / 0.24, 2.6) : u < 0.74 ? 1 : 1 - ((u - 0.74) / 0.26) ** 2, wob = Math.sin(s * o.w) * (o.type === 'head' ? 0.10 : 0.16), a = o.ang + wob * (u > 0.2 ? 1 : 0), head = o.type === 'head', out = lerp(-0.12, head ? 0.40 : 0.37, e);
    o.o.position.set(Math.sin(a) * out, Math.cos(a) * out - (head ? 0.05 : 0), head ? 0.24 : 0.16); o.o.rotation.set(head ? 0.08 : 0.28, head ? -a * 0.3 : 0, head ? -a * 0.62 : -a, 'ZXY');
    const st = 1 + 0.35 * Math.max(0, 1 - Math.abs(u - 0.14) / 0.14), w = 1 / Math.sqrt(st); o.o.scale.set(w, head ? 1 + (st - 1) * 0.5 : st, w); if (o.type === 'tail') o.o.rotation.z += Math.sin(s * 19) * 0.35;
    if (s > o.hitAt) { o.hitAt = 9; o.o.updateWorldMatrix(true, false); o.o.localToWorld(p0.set(0, TOON[o.type].len * 1.04, 0)); if (Math.random() < 0.75) pow(p0, rnd(0.11, 0.17)); p1.copy(p0).sub(F.at).setLength(rnd(1.0, 1.7)); fling(p0, p1.clone().add(V(0, 0.5, 0)), rnd(0.04, 0.07), 0.5); }
  }

  /** a = 왼쪽 고양이, b = 오른쪽 고양이(말판의 고양이 c), p = 칸에 서는 자리, press() = 발판 누르기. 두 고양이가 휘리릭 돌며 가운데로 모여 구름이 됨 */
  function start(a, b, p, press = () => {}) {
    const t = now(); F = { c: [a, b], kits: [kit(a), kit(b)], at: p.clone(), t0: t, end: null, win: 0, energy: 0.5, head: [t - 0.6, t], hop: 0, landT: t, landA: 0, slam: 0, sT: -9, sOn: false, lean: 0, leanT: 0, auto: t + BRAWL_IN + 0.12, turn: 0, ringT: t + BRAWL_IN, press, from: [a.pos.clone(), b.pos.clone()], hitT: [-9, -9], sndT: -9, done: null, spin: [0, 0], y0: [a.yaw, b.yaw] };
    rings[0].m.material.uniforms.uW.value.copy(F.kits[0].tint); rings[1].m.material.uniforms.uW.value.copy(F.kits[1].tint); for (const c of F.c) { c.busy = true; c.pinAt = V(); } root.visible = true; box.visible = false; sfx('swish'); sfx('swish', { d: 0.12 });
  }
  /** 고양이 k(0 왼쪽 · 1 오른쪽)의 주인이 한 번 흔듦 */
  function hit(k) { if (!F || F.end != null) return; const t = now(); F.energy = Math.min(1.25, F.energy + 0.12); if (t - F.hitT[k] < 0.17 || t < F.t0 + BRAWL_IN) return; F.hitT[k] = t; if (pop(k) && t - F.sndT > 0.12) { F.sndT = t; sfx('hit-soft', { v: 0.5 }); } }
  /** 왼쪽이 앞선 정도 0~1: 구름이 밀리는 쪽으로 기욺 */
  const lean = (x) => { if (F) F.leanT = x - 0.5; };
  /** 끝: 움츠렸다가 펑. 터지는 순간 풀리는 약속을 돌려줌(그때부터 고양이들을 다시 보여 줌) */
  const end = () => new Promise((ok) => { F.end = now(); F.done = ok; sfx('stretch', { v: 0.6 }); });

  /** 발판에서 양옆으로 퍼지는 먼지 */
  function dust(n, right, front) { for (let i = 0; i < n; i++) { const a = (i % 2 ? 1 : -1) * rnd(0.25, 1); fling(p0.copy(F.at).addScaledVector(right, a * 0.38).addScaledVector(front, rnd(0.05, 0.4)).add(p1.set(0, rnd(0, 0.12), 0)), right.clone().multiplyScalar(a * rnd(1.2, 2.4)).addScaledVector(front, rnd(0, 0.5)).add(p1.set(0, rnd(0.2, 1.3), 0)), rnd(0.035, 0.11), rnd(0.35, 0.65), 2.2); } }
  function burst(t) {
    const c = world(0, 0, 0.1); F.burst = t; for (let i = 0; i < 20; i++) { const a = i / 20 * TAU + rnd(-0.15, 0.15); fling(p0.copy(c).add(p1.set(Math.cos(a) * 0.3, Math.sin(a) * 0.3, 0.1)), V(Math.cos(a) * rnd(1.4, 2.6), Math.sin(a) * rnd(1.2, 2.2) + 0.4, rnd(0.2, 0.9)), rnd(0.07, 0.15), rnd(0.5, 0.8), 1.5); }
    for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + 0.3; shoot(c, V(Math.cos(a) * rnd(1.3, 2.1), Math.sin(a) * rnd(1.2, 1.9) + 0.9, 0.6), rnd(0.045, 0.07)); } for (let i = 0; i < 3; i++) whirl(i, 0.45);
    F.wave = c.clone(); sfx('hit-hard'); sfx('cloud', { v: 0.9 }); shake(1.5); for (const K of F.kits) for (const o of K.pool) { o.o.visible = false; o.t0 = -9; } for (const q of F.c) { q.root.visible = true; q.pinAt = null; } F.done(); F.done = null;
  }
  function over() { root.visible = false; for (const K of F.kits) for (const o of K.pool) o.o.visible = false; F = null; }

  /** 도는 고양이의 잔상: v = 도는 빠르기(rad/초). 빠르면 몸 대신 색 띠로 보임 */
  function smear(c, v, show = true) {
    const K = kits.get(c); if (!K) return; const m = show ? ss(9, 26, Math.abs(v)) : 0, u = K.top.material.uniforms; K.top.visible = m > 0.05; if (K.top.visible) { u.uM.value = m; u.uA.value = c.yaw; u.uDir.value = Math.sign(v) || 1; K.top.scale.set(1 + 0.1 * m, 1 - 0.05 * m, 1 + 0.1 * m); }
    c.root.visible = show && m < 0.8;
  }
  /** 잔상을 고양이 자리에 붙임(고양이 자리를 정한 다음 부름) */
  function stick(c) { const K = kits.get(c); if (K?.top.visible) { K.top.position.copy(c.root.position); K.top.rotation.set(0, 0, c.tilt); } }

  function update(yaw) {
    const t = now(), dt = cl(t - last, 0, 0.1); last = t; if (!F) return;
    const s = t - F.t0, T = s - BRAWL_IN, es = F.end == null ? -1 : t - F.end, up = V(0, 1, 0), right = V(Math.cos(yaw), 0, -Math.sin(yaw)), front = V(Math.sin(yaw), 0, Math.cos(yaw));
    U.uR.value.setFromMatrixColumn(cam.matrixWorld, 0); U.uU.value.setFromMatrixColumn(cam.matrixWorld, 1); U.uT.value = T;
    // 1) 휘리릭 돌며 모임
    if (T < 0.06 && F.end == null) F.c.forEach((c, k) => {
      const u = cl(s / BRAWL_IN), w = 34 * ss(0, 0.6, u), a = (k ? 0 : Math.PI) + s * 9 * u, r = 0.20 * (1 - 0.6 * u); F.spin[k] += w * dt; c.yaw = F.y0[k] + F.spin[k] * (k ? 1 : -1); p0.copy(F.at).addScaledVector(right, Math.cos(a) * r).addScaledVector(front, Math.sin(a) * r * 0.7 + 0.06); c.pos.lerpVectors(F.from[k], p0, ss(0, 0.7, u)); c.pos.y += 0.10 * Math.sin(Math.PI * cl(u * 1.4)); c.mix = [['Jump_Loop', 0.25, 1]]; c.q = -0.12 * u; smear(c, w * (k ? 1 : -1));
    }); else if (!F.hid) { F.hid = true; for (const c of F.c) { smear(c, 0, false); c.pos.copy(F.at); c.q = 0; c.mix = null; } }
    if (T >= -0.08 && !box.visible && F.end == null) { box.visible = true; F.landT = t; F.landA = 0.22; sfx('cloud'); sfx('hit-hard', { v: 0.6 }); dust(9, right, front); whirl(0); whirl(1); shake(0.7); }
    // 2) 우당탕
    F.energy = lerp(F.energy, 0.38, 1 - Math.exp(-dt * 1.6)); F.lean = lerp(F.lean, F.leanT, 1 - Math.exp(-dt * 5)); const E = F.energy;
    if (T > 0 && F.end == null) {
      if (t > F.auto) { F.auto = t + rnd(0.26, 0.42); F.turn ^= 1; if (t - F.hitT[F.turn] > 0.3) hit(F.turn); }
      if (t > F.ringT) { F.ringT = t + rnd(0.42, 0.7); whirl(pick([0, 1, 2].filter((i) => t - rings[i].t0 > rings[i].D)) ?? 0, rnd(0.65, 0.95)); sfx('swish', { v: 0.35 }); }
      if (F.slam < SLAMS.length && T > SLAMS[F.slam]) { F.slam++; F.sT = t; F.sOn = true; }
      const h0 = Math.floor(F.hop); F.hop += dt * (2.0 + 1.5 * E); if (Math.floor(F.hop) !== h0 && !F.sOn) { F.landT = t; F.landA = 0.07 + 0.07 * E; }
      if (F.sOn && t - F.sT > 0.44) { F.sOn = false; F.hop = Math.ceil(F.hop); F.landT = t; F.landA = 0.30; F.press(); shake(0.9); sfx('hit-hard', { v: 0.85 }); pop(0, 'arm'); pop(1, 'arm'); pop(F.slam % 2, 'leg'); for (let i = 0; i < 3; i++) if (t - rings[i].t0 > 0.3) whirl(i, 0.6); dust(8, right, front); for (let i = 0; i < 2; i++) shoot(world(0, 0.2, 0.2), right.clone().multiplyScalar(rnd(-1.2, 1.2)).add(p1.set(0, rnd(1.6, 2.4), 0.2)), rnd(0.045, 0.06)); }
    }
    if (es >= BRAWL_OUT && F.burst == null) burst(t);
    // 구름째 튀고 눌리고 기우는 모양
    const ls = t - F.landT, sq = F.landA * Math.exp(-8 * ls) * Math.cos(25 * ls), su = F.sOn ? cl((t - F.sT) / 0.44) : 0, hopY = F.sOn ? 0.40 * Math.sin(Math.PI * su) : (0.05 + 0.05 * E) * Math.abs(Math.sin(Math.PI * F.hop)), born = cl((T + 0.08) / 0.26), big = born < 1 ? Math.max(0.05, outBack(born, 2.4)) : 1;
    const hold = es < 0 ? 0 : cl(es / BRAWL_OUT), bu = F.burst == null ? 0 : (t - F.burst) / 0.6, k = big * (1 - 0.34 * ss(0, 1, hold) * (F.burst == null ? 1 : 0)) * (1 + 0.05 * Math.sin(T * 9)), jit = F.burst == null ? 0.02 * E + 0.03 * hold : 0;
    box.position.copy(F.at).addScaledVector(front, 0.17).addScaledVector(right, F.lean * 0.34 + jit * Math.sin(T * 41)).add(p0.set(0, 0.42 + hopY + jit * Math.sin(T * 53), 0)); box.rotation.set(0, yaw, 0.09 * Math.sin(T * 5.1) + 0.05 * Math.sin(T * 12.3) - F.lean * 0.3 + (F.sOn ? 0.22 * Math.sin(Math.PI * su) * (F.slam % 2 ? 1 : -1) : 0)); box.scale.set(k * (1 + sq * 0.6 + hold * 0.05), k * (1 - sq + (F.sOn ? 0.12 * Math.sin(TAU * su) : 0)), k * (1 + sq * 0.4)); box.updateMatrixWorld(); U.uCen.value.copy(box.position);
    const gone = bu > 0 ? ss(0, 1, bu) : 0; let i = 0;
    for (; i < CORE; i++) { const a = i / CORE * TAU, w = T * 6 + i * 2.1, r = 0.31 * (1 + 0.10 * Math.sin(w)) * (1 - gone), d = 0.16 * (1 + 1.5 * gone); lump.setMatrixAt(i, M.makeScale(r, r, r).setPosition(Math.cos(a + 0.4 * Math.sin(w * 0.5)) * d * 1.15, Math.sin(a) * d, 0.04 * Math.sin(w * 0.7))); }
    for (const o of puffs) { o.u += dt / o.P * (0.75 + 0.6 * E) * (F.burst == null ? 1 : 0); if (o.u >= 1) { o.u %= 1; spawn(o); } const d = lerp(0.14, R0 * 0.92, 1 - (1 - o.u) ** 2) * (1 + 1.1 * gone), r = Math.max(0.0001, o.r * ss(0, 0.28, o.u) * (1 - ss(0.72, 1, o.u) * 0.9) * (1 - gone)); lump.setMatrixAt(i++, M.makeScale(r, r, r).setPosition(o.d.x * d * 1.08, o.d.y * d, o.d.z * d * 0.8)); } lump.instanceMatrix.needsUpdate = true;
    for (const o of rings) { const rs = t - o.t0, u = rs / o.D, m = u > 0 && u < 1 ? Math.sin(Math.PI * u) ** 0.7 : 0; o.m.visible = m > 0.05; if (!o.m.visible) continue; const q = o.m.material.uniforms; q.uM.value = m; q.uA.value = o.a + o.dir * rs * 17; o.m.scale.setScalar(0.92 + 0.22 * u + 0.8 * gone); }
    if (F.burst == null) for (const K of F.kits) for (const o of K.pool) if (o.o.visible || o.t0 > 0) pose(o, t);
    // 튀어 나간 조각과 별, 번쩍
    for (let j = 0; j < BITS; j++) { const o = bits[j], u = o ? (t - o.t0) / o.D : 1; if (u < 1) { const q = o.r * (1 - u * u); p0.copy(o.p).addScaledVector(o.v, (t - o.t0) * (1 - 0.35 * u)); p0.y -= o.g * (t - o.t0) ** 2 * 0.5; M.makeScale(q, q, q).setPosition(p0); } else M.makeScale(0, 0, 0); bit.setMatrixAt(j, M); } bit.instanceMatrix.needsUpdate = true;
    for (let j = 0; j < STARS; j++) { const o = shots[j], u = o ? (t - o.t0) / o.D : 1; if (u < 1) { const w = t - o.t0; p0.copy(o.p).addScaledVector(o.v, w); p0.y -= 3.2 * w * w; q0.copy(cam.quaternion).multiply(q1.setFromEuler(e0.set(0, w * 7, o.a + o.w * w))); M.compose(p0, q0, s0.setScalar(o.r * Math.min(1, u * 8) * (1 - u ** 4))); } else M.makeScale(0, 0, 0); stars.setMatrixAt(j, M); } stars.instanceMatrix.needsUpdate = true;
    for (const o of pows) { const u = (t - o.t0) / 0.16; o.g.visible = u >= 0 && u < 1; if (o.g.visible) { o.g.position.copy(o.p).addScaledVector(front, 0.12); o.g.quaternion.copy(cam.quaternion).multiply(q1.setFromAxisAngle(p0.set(0, 0, 1), o.k)); o.g.scale.setScalar(o.r * (u < 0.4 ? outBack(u / 0.4) : 1 - ((u - 0.4) / 0.6) ** 2 * 0.85)); } }
    { const u = F.burst == null ? 2 : (t - F.burst) / 0.32; wave.visible = u < 1; if (wave.visible) { const e = 1 - (1 - u) ** 3; wave.position.copy(F.wave).addScaledVector(front, 0.1); wave.quaternion.copy(cam.quaternion); wave.scale.setScalar(0.35 + 0.72 * e); wave.material.uniforms.uIn.value = 0.80 + 0.20 * e; } }
    F.c.forEach((c, j) => { if (c.pinAt) c.pinAt.copy(F.at).addScaledVector(right, (j ? 1 : -1) * 0.42).add(p0.set(0, 1.02, 0)); }); if (bu > 1.4) over(); else if (bu > 1) box.visible = false;
  }
  /** 처음 나올 때 멈칫하지 않게: 고양이마다 조각을 떼어 두고, 모든 재질을 화면 안(p)에서 아주 작게 한 번 그려 둠. 반환한 함수를 부르면 치움 */
  function warm(cats, p) {
    cats.forEach(kit); const was = []; root.traverse((o) => { was.push([o, o.visible]); o.visible = true; }); box.position.copy(p); box.scale.setScalar(0.001); for (const o of [...pows.map((q) => q.g), wave]) { o.position.copy(p); o.scale.setScalar(0.001); }
    for (const K of kits.values()) { K.top.visible = true; K.top.position.copy(p); K.top.scale.setScalar(0.001); K.top.material.uniforms.uM.value = 1; }
    return () => { for (const [o, v] of was) o.visible = v; for (const K of kits.values()) K.top.visible = false; };
  }
  return { start, hit, lean, end, smear, stick, update, warm, get on() { return !!F; }, get F() { return F; }, kits, dispose() { for (const K of kits.values()) { K.top.geometry.dispose(); K.top.material.dispose(); for (const o of K.pool) o.o.traverse((m) => { if (m.isMesh && m.geometry.userData.cut) m.geometry.dispose(); }); } root.traverse((o) => { if (o.isInstancedMesh) o.dispose(); }); } };
}
