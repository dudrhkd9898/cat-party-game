// 또렷하게 빚은 물건: 부품이 따로이고, 색은 텍스처에서, 재질(천·금속·나무…)마다 빛이 다름. 바탕 빛은 look.js 의 clay 와 같음
import * as THREE from 'three'; import { clay, keepLite } from './look.js'; import { get } from './stage.js';
const B64 = (s, T) => { const b = atob(s), a = new Uint8Array(b.length); for (let i = 0; i < a.length; i++) a[i] = b.charCodeAt(i); return new T(a.buffer); }, tagged = (u) => (window.__v?.[u] ? `${u}?${window.__v[u]}` : u);
export function unpackUV(J) { const out = {}; for (const k in J) { if (!J[k].p) continue; const g = J[k], G = new THREE.BufferGeometry(), p = B64(g.p, Int16Array), n = B64(g.m, Int8Array), u = B64(g.u, Uint16Array), P = new Float32Array(g.n * 3), N = new Float32Array(g.n * 3); for (let i = 0; i < g.n; i++) for (let a = 0; a < 3; a++) { P[i * 3 + a] = p[i * 3 + a] / 32767 * g.h[a] + g.c[a]; N[i * 3 + a] = n[i * 3 + a] / 127; } G.setAttribute('position', new THREE.BufferAttribute(P, 3)); G.setAttribute('normal', new THREE.BufferAttribute(N, 3)); G.setAttribute('uv', new THREE.BufferAttribute(u, 2, true)); G.setIndex(new THREE.BufferAttribute(B64(g.i, Uint16Array), 1)); if (g.l) keepLite(G, B64(g.l, Uint16Array)); if (g.k) G.setAttribute('kind', new THREE.BufferAttribute(B64(g.k, Uint8Array), 1)); if (g.a) { const a = B64(g.a, Uint8Array), I = new Uint8Array(g.n * 4), W = new Float32Array(g.n * 4); for (let i = 0; i < g.n; i++) { const l = a[i * 2] / 255, r = a[i * 2 + 1] / 255, q = Math.max(1, l + r); I.set([0, 1, 2, 0], i * 4); W.set([1 - (l + r) / q, l / q, r / q, 0], i * 4); } G.setAttribute('skinIndex', new THREE.BufferAttribute(I, 4)); G.setAttribute('skinWeight', new THREE.BufferAttribute(W, 4)); } G.computeBoundingBox(); G.computeBoundingSphere(); out[k] = G; } return out; }
/** 재질: k1 p1 = 좁고 센 반짝임, k2 p2 = 넓고 옅은 반짝임, env = 위아래 비침, fuzz = 천 가장자리의 보송함 */
const KIND = { cloth: { k1: 0, p1: 20, k2: .05, p2: 5, env: 0, fuzz: .16 }, metal: { k1: .46, p1: 34, k2: .20, p2: 8, env: .30, fuzz: 0 }, wood: { k1: .05, p1: 24, k2: .07, p2: 7, env: .05, fuzz: 0 }, glass: { k1: .8, p1: 90, k2: .15, p2: 10, env: .3, fuzz: 0 }, lamp: { k1: .55, p1: 60, k2: .10, p2: 10, env: 0, fuzz: 0, lamp: 1 } };
export function fineMat(kind, map, o = {}) {
  const m = clay('prop', o), K = { ...KIND[kind], ...o.k }, was = m.onBeforeCompile; if (map) { m.vertexColors = false; m.map = map; } m.userData.k = { value: new THREE.Vector4(K.k1, K.p1, K.k2, K.p2) }; m.userData.e = { value: new THREE.Vector2(K.env, K.fuzz) };
  m.onBeforeCompile = (s, r) => { was(s, r); s.uniforms.uSpec = m.userData.k; s.uniforms.uEnv = m.userData.e;
    if (map) s.fragmentShader = s.fragmentShader.replace('cAO = vColor.a;', 'cAO = 1.0;'); s.fragmentShader = s.fragmentShader.replace('float cAO;', 'float cAO; uniform vec4 uSpec; uniform vec2 uEnv;')
      .replace('#include <aomap_fragment>', '#include <aomap_fragment>').replace('{ float fr = pow(', `{ vec3 n_ = normalize(vNormal), v_ = normalize(vViewPosition); vec3 r_ = (vec4(reflect(-v_, n_), 0.0) * viewMatrix).xyz; float gz = 1.0 - saturate(dot(n_, v_));
        outgoingLight *= mix(1.0, mix(.62, 1.22, smoothstep(-.55, .75, r_.y)), uEnv.x);
        #if NUM_DIR_LIGHTS > 0
        vec3 l_ = directionalLights[0].direction; float hn = saturate(dot(n_, normalize(l_ + v_))), lit = smoothstep(.10, .60, dot(reflectedLight.directDiffuse, vec3(.333)) / max(dot(diffuseColor.rgb, vec3(.333)), .02));
        outgoingLight += mix(vec3(1.0, .95, .86), diffuseColor.rgb, .30) * (uSpec.x * pow(hn, uSpec.y) + uSpec.z * pow(hn, uSpec.w)) * mix(.12, 1.0, lit);
        #endif
        outgoingLight += diffuseColor.rgb * uEnv.y * gz * gz * (.5 + .5 * n_.y);${K.lamp ? '\noutgoingLight = mix(outgoingLight, mix(vec3(1.0, .84, .44), vec3(.93, .50, .17), smoothstep(.02, .80, gz)), .90);' : ''} }\n{ float fr = pow(`); };
  m.customProgramCacheKey = () => (K.lamp ? 'fine-lamp' : map ? 'fine' : 'fine-v'); return m;
}
/** 여러 재질이 섞인 물건: 점마다 재질 번호(kind: 천 0 · 금속 1 · 나무 2 · 매끈한 것 3 · 등불 4 · 유리 5)가 있어 한 번에 그림 */
const G4 = (a) => a.map((v) => v.toFixed(3)).join(', '), LIST = ['cloth', 'metal', 'wood', 'clay', 'lamp', 'glass'], SPEC = { ...KIND, clay: { k1: .16, p1: 26, k2: .08, p2: 7, env: .05, fuzz: 0 } };
export function mixMat(map, glass = false) {
  const m = clay('prop', glass ? { opacity: .5 } : {}), was = m.onBeforeCompile; m.vertexColors = false; m.map = map; if (glass) m.side = THREE.FrontSide;
  m.onBeforeCompile = (s, r) => { was(s, r);
    s.vertexShader = s.vertexShader.replace('varying vec3 vWp, vWn;', `varying vec3 vWp, vWn; attribute float kind; varying vec4 vSp; varying vec3 vEn; const vec4 SP[6] = vec4[6](${LIST.map((k) => `vec4(${G4([SPEC[k].k1, SPEC[k].p1, SPEC[k].k2, SPEC[k].p2])})`).join(', ')}); const vec3 EN[6] = vec3[6](${LIST.map((k) => `vec3(${G4([SPEC[k].env, SPEC[k].fuzz, k === 'lamp' ? 1 : 0])})`).join(', ')});`).replace('#include <begin_vertex>', '#include <begin_vertex>\nvSp = SP[int(kind + .5)]; vEn = EN[int(kind + .5)];');
    s.fragmentShader = s.fragmentShader.replace('cAO = vColor.a;', 'cAO = 1.0;').replace('float cAO;', 'float cAO; varying vec4 vSp; varying vec3 vEn;').replace('{ float fr = pow(', `{ vec3 n_ = normalize(vNormal), v_ = normalize(vViewPosition); vec3 r_ = (vec4(reflect(-v_, n_), 0.0) * viewMatrix).xyz; float gz = 1.0 - saturate(dot(n_, v_));
        outgoingLight *= mix(1.0, mix(.62, 1.22, smoothstep(-.55, .75, r_.y)), vEn.x); float sp_ = 0.0;
        #if NUM_DIR_LIGHTS > 0
        vec3 l_ = directionalLights[0].direction; float hn = saturate(dot(n_, normalize(l_ + v_))), lit = smoothstep(.10, .60, dot(reflectedLight.directDiffuse, vec3(.333)) / max(dot(diffuseColor.rgb, vec3(.333)), .02)); sp_ = (vSp.x * pow(hn, vSp.y) + vSp.z * pow(hn, vSp.w)) * mix(.12, 1.0, lit); outgoingLight += mix(vec3(1.0, .95, .86), diffuseColor.rgb, .30) * sp_;
        #endif
        outgoingLight += diffuseColor.rgb * vEn.y * gz * gz * (.5 + .5 * n_.y); outgoingLight = mix(outgoingLight, diffuseColor.rgb * 1.08 + .02, vEn.z * .92);${glass ? ' diffuseColor.a = clamp(.16 + .62 * pow(gz, 2.2) + sp_ * .9, 0.0, .92);' : ''} }\n{ float fr = pow(`); };
  m.customProgramCacheKey = () => (glass ? 'fine-mixg' : 'fine-mix'); return m;
}
const HAD = {};
/** 묶음 하나(모양 + 텍스처)를 불러옴 → { G: 모양들, mat(재질 이름) } */
export function loadFine(name, big = '') { return HAD[name] ||= Promise.all([get(`data/${name}.json`), new THREE.TextureLoader().loadAsync(tagged(`img/${name}${big}.webp`))]).then(([J, t]) => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; const M = {}; return { G: unpackUV(J), fit: J.fit, info: J.info, map: t, mix: (g) => (g ? M._g ||= mixMat(t, true) : M._m ||= mixMat(t)), mat: (k, o) => (o ? fineMat(k, t, o) : M[k] ||= fineMat(k, t)) }; }).catch((e) => { delete HAD[name]; throw e; }); }
/** 팔을 따라 살짝 들리는 옷: 몸통 뼈 + 두 어깨. 어깨는 맞춘 자세에서 팔이 돈 만큼 따라 돌되 most(라디안)까지만 → 매 장면 부를 함수 */
export function drape(cat, geo, mat, fit, most = 1.05, hem = null) {
  const M4 = (a) => new THREE.Matrix4().fromArray(a), S0 = M4(fit.spine_03), S1 = S0.clone().invert(), body = cat.d.object, spine = cat.d.B.spine_03, bones = [new THREE.Bone(), new THREE.Bone(), new THREE.Bone(), ...(hem ? [new THREE.Bone()] : [])], mesh = new THREE.SkinnedMesh(geo, mat), Q = new THREE.Quaternion(), P = new THREE.Vector3(), V = new THREE.Vector3(), X = new THREE.Matrix4();
  const arms = ['upperarm_l', 'upperarm_r'].map((n, i) => { const f = S1.clone().multiply(M4(fit[n])), q = new THREE.Quaternion(), p = new THREE.Vector3(); f.decompose(p, q, new THREE.Vector3()); return { b: cat.d.B[n], h: bones[i + 1], q: q.invert(), p }; });
  if (hem && !geo.userData.hem) { geo.userData.hem = 1; const I = geo.attributes.skinIndex, W = geo.attributes.skinWeight, Y = geo.attributes.position; for (let i = 0; i < Y.count; i++) { const u = Math.min(1, Math.max(0, (hem.top - Y.getY(i)) / (hem.top - hem.low))), h = u * u * (3 - 2 * u) * W.getX(i); I.setW(i, 3); W.setX(i, W.getX(i) - h); W.setW(i, h); } }      // 아래 자락은 달리면 뒤로 날림
  spine.add(...bones); const hp = hem && new THREE.Vector3(...hem.at).applyMatrix4(S1); if (hem) bones[3].position.copy(hp); for (const a of arms) a.h.position.copy(a.p); const inv = [S1, ...arms.map((a) => new THREE.Matrix4().makeTranslation(-a.p.x, -a.p.y, -a.p.z).multiply(S1)), ...(hem ? [new THREE.Matrix4().makeTranslation(-hp.x, -hp.y, -hp.z).multiply(S1)] : [])]; mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false; body.add(mesh); mesh.bind(new THREE.Skeleton(bones, inv), new THREE.Matrix4());
  const run = (blow = 0) => { if (hem) bones[3].rotation.x = blow; X.copy(spine.matrixWorld).invert(); for (const a of arms) { new THREE.Matrix4().multiplyMatrices(X, a.b.matrixWorld).decompose(P, Q, V); Q.multiply(a.q); if (Q.w < 0) Q.set(-Q.x, -Q.y, -Q.z, -Q.w); const t = 2 * Math.acos(Math.min(1, Q.w)); if (t > most) Q.slerp(I4, 1 - most / t); a.h.quaternion.copy(Q); } }; run.mesh = mesh; return run;
}
const I4 = new THREE.Quaternion();
