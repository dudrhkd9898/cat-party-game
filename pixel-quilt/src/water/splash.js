// 물보라 (Three.js 판). 물에 떨어지거나 부딪힌 자리에 왕관·거품 고리·물방울·물기둥.
// 원본: BuldiDev "Water for Godot 4.7" water_splash.gd, water_splash_sheet.gdshader,
//       water_splash_drops.gdshader — CC BY 4.0 (github.com/BuldiDev/buldidev-godot-kit)
// 옮기며 고친 것: 물방울은 고도의 GPU 입자 대신 InstancedMesh + 자바스크립트 계산,
//   배 앞머리의 물살(bow wave)·계속 튀는 물방울(moving spray)은 아직 안 옮김, 남는 거품 자국(add_foam)은 없음.
//
// 쓰는 법: const sp = createSplasher(ocean, scene); sp.splash(x, z, 세기 0~1); 매 그림마다 sp.update(dt)
//   떨어지는 물체 자동 감지: const w = sp.watch(obj); (물속으로 빠르게 들어가면 저절로 물보라)
import * as THREE from 'three';

const NOISE = /* glsl */`
float hash12(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float valueNoise(vec2 p) { vec2 i = floor(p); vec2 f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash12(i), hash12(i + vec2(1.0, 0.0)), f.x), mix(hash12(i + vec2(0.0, 1.0)), hash12(i + vec2(1.0, 1.0)), f.x), f.y); }
float noise2(vec2 p) { return valueNoise(p) * 0.65 + valueNoise(p * 2.13 + 17.0) * 0.35; }
float ringNoise(float u, float scale, float s) { float a = u * 6.2832; return noise2(vec2(cos(a), sin(a)) * scale + s); }
`;
const SHEET_VERT = /* glsl */`
${NOISE}
uniform int uShape; uniform float uAge, uSize, uStrength, uSeed;
varying float vTear; varying vec2 vUv;
void main() {
  float t = clamp(uAge, 0.0, 1.0), u = uv.x, v = uv.y;
  vec3 P;
  if (uShape == 0) {   // 왕관: 빠르게 솟았다가 잠깐 머물고 떨어짐
    float a = u * 6.2832;
    float up = smoothstep(0.0, 0.22, t) * (1.0 - smoothstep(0.4, 1.0, t));
    float spikes = 0.35 + 1.1 * ringNoise(u, 2.2, uSeed);
    float h = uSize * (0.6 + 0.9 * uStrength) * up * spikes;
    float r = uSize * (0.3 + 0.7 * sqrt(t)) + v * h * 0.6 * (0.6 + 0.4 * t);
    r += v * v * h * 0.25;
    P = vec3(cos(a) * r, v * h, sin(a) * r);
    vTear = smoothstep(0.25, 1.0, t) * 1.05 + v * 0.35 * t;
  } else {             // 물 위에 퍼지는 거품 고리
    float a = u * 6.2832;
    float outer = uSize * (0.5 + 1.5 * sqrt(t));
    float width = uSize * (0.45 - 0.25 * t) * (0.7 + 0.6 * ringNoise(u, 1.7, uSeed + 5.0));
    float r = outer - width * (1.0 - v);
    P = vec3(cos(a) * r, 0.04 * uSize, sin(a) * r);
    vTear = t * 0.95 + abs(v - 0.5) * 0.5;
  }
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(P, 1.0);
}`;
const SHEET_FRAG = /* glsl */`
${NOISE}
uniform int uShape; uniform float uSeed; uniform vec3 uColor, uFoot;
varying float vTear; varying vec2 vUv;
void main() {
  float a = vUv.x * 6.2832;
  float n = noise2(vec2(cos(a), sin(a)) * 3.0 + vec2(vUv.y * 2.5, uSeed));
  if (n < vTear) discard;
  float foot = uShape == 1 ? 1.0 : smoothstep(0.0, 0.45, vUv.y);
  vec3 c = mix(uFoot, uColor, foot);
  if (!gl_FrontFacing) c = mix(c, uFoot, 0.45);
  c += vec3(0.06) * (1.0 - smoothstep(0.0, 0.06, n - vTear));
  gl_FragColor = vec4(c, 1.0);
  #include <colorspace_fragment>
}`;

const gridGeo = (cols, rows) => new THREE.PlaneGeometry(1, 1, cols, rows);   // 모양은 셰이더가 uv 로 만듦

export function createSplasher(ocean, scene, o = {}) {
  const s = ocean.scale;
  const C = {
    crownSize: (o.crownSize ?? 1.2) * s, crownTime: o.crownTime ?? 0.9, drops: o.drops ?? [24, 140], height: (o.height ?? 3) * s,
    width: o.width ?? 0.6, spawnRadius: (o.spawnRadius ?? 0.5) * s, dropSize: (o.dropSize ?? 0.12) * s, gravity: 9.8 * (o.gravityScale ?? s),
    drag: 0.6, shrinkStart: 0.5, sink: 0.3 * s, minSpeed: (o.minSpeed ?? 1) * s, fullSpeed: (o.fullSpeed ?? 6) * s, reach: 0.6 * s, cooldown: 0.35,
  };
  const col = new THREE.Color().setRGB(0.96, 1, 1, THREE.SRGBColorSpace), foot = new THREE.Color().setRGB(0.55, 0.92, 0.95, THREE.SRGBColorSpace);
  const group = new THREE.Group(); group.name = 'Splashes'; scene.add(group);
  // 왕관·고리: 3개씩 돌려 씀
  const sheet = (shape, cols, rows) => {
    const m = new THREE.Mesh(gridGeo(cols, rows), new THREE.ShaderMaterial({
      vertexShader: SHEET_VERT, fragmentShader: SHEET_FRAG, side: THREE.DoubleSide,
      uniforms: { uShape: { value: shape }, uAge: { value: 1 }, uSize: { value: 1 }, uStrength: { value: 1 }, uSeed: { value: 0 }, uColor: { value: col }, uFoot: { value: foot } },
    }));
    m.frustumCulled = false; m.visible = false; m.userData.age = 1; m.userData.noLine = true; group.add(m); return m;
  };
  const crowns = [0, 1, 2].map(() => sheet(0, 32, 6)), rings = [0, 1, 2].map(() => sheet(1, 40, 2));
  // 물방울: 구 InstancedMesh
  const MAX = o.maxDrops ?? 400;
  const drops = new THREE.InstancedMesh(new THREE.SphereGeometry(0.5, 8, 4), new THREE.MeshBasicMaterial({ color: 0xffffff }), MAX);
  drops.instanceMatrix.setUsage(THREE.DynamicDrawUsage); drops.count = 0; drops.frustumCulled = false; drops.userData.noLine = true; group.add(drops);
  const D = []; // {p, v, size, age, life, surf}
  const jets = [];
  const rnd = Math.random;

  function emit(p, v, size, life) { if (D.length >= MAX) D.shift(); D.push({ p: p.clone(), v: v.clone(), size, age: 0, life: Math.max(life, 0.05), surf: p.y, shade: 1 - rnd() * 0.08 }); }
  function throwDrops(x, z, surf, count, k, carry) {
    const top = C.height * (0.25 + 0.75 * k);
    for (let i = 0; i < count; i++) {
      const a = rnd() * Math.PI * 2, out = new THREE.Vector3(Math.cos(a), 0, Math.sin(a)), r = rnd();
      const up = Math.sqrt(2 * C.gravity * top) * (0.35 + 0.65 * Math.sqrt(r));
      const v = out.clone().multiplyScalar(up * C.width * (0.5 + rnd() * 0.8)).add(new THREE.Vector3(0, up, 0));
      if (carry) v.add(carry);
      const start = new THREE.Vector3(x, surf, z).addScaledVector(out, C.spawnRadius * (0.6 + rnd() * 0.4));
      emit(start, v, C.dropSize * (1.8 + (0.45 - 1.8) * r) * (0.7 + 0.5 * k), 0.45 + rnd() * 0.55);
    }
  }
  function startSheet(pool, x, y, z, size, k) {
    let m = pool[0]; for (const q of pool) if (q.userData.age > m.userData.age) m = q;
    m.userData.age = 0; m.position.set(x, y, z); m.rotation.y = rnd() * Math.PI * 2;
    const u = m.material.uniforms; u.uSize.value = size; u.uStrength.value = k; u.uSeed.value = rnd() * 50; u.uAge.value = 0; m.visible = true;
  }
  const watched = [];
  const api = {
    group,
    /** x, z 자리에 세기 k(0~1)의 물보라 */
    splash(x, z, k = 1, carry = null) {
      k = Math.min(1, Math.max(0, k));
      const surf = ocean.getHeight(x, z, 2);
      throwDrops(x, z, surf, Math.round(C.drops[0] + (C.drops[1] - C.drops[0]) * k), k, carry);
      const size = C.crownSize * (0.45 + 0.55 * k);
      startSheet(crowns, x, surf, z, size, k); startSheet(rings, x, surf, z, size, k);
      jets.push({ x, y: surf, z, t: 0.14, k });
    },
    /** 물체를 지켜보다가 물속으로 빠르게 들어가면 저절로 물보라(원본 WaterSplash 의 감지) */
    watch(obj) { const w = { obj, depth: null, wait: 0, prev: null }; watched.push(w); return w; },
    unwatch(w) { const i = watched.indexOf(w); if (i >= 0) watched.splice(i, 1); },
    update(dt) {
      if (dt <= 0) return;
      for (const w of watched) {
        const p = w.obj.getWorldPosition(new THREE.Vector3()); w.wait -= dt;
        const depth = ocean.getHeight(p.x, p.z, 2) - p.y;
        if (w.depth != null && Math.abs(depth) < C.reach && w.wait <= 0) {
          const sp = (depth - w.depth) / dt;
          if (sp >= C.minSpeed) { w.wait = C.cooldown; api.splash(p.x, p.z, (sp - C.minSpeed) / Math.max(C.fullSpeed - C.minSpeed, 0.01)); }
        }
        w.depth = depth;
      }
      const life = Math.max(C.crownTime, 0.05);
      for (const m of crowns) if (m.userData.age < 1) { m.userData.age = Math.min(1, m.userData.age + dt / life); m.material.uniforms.uAge.value = m.userData.age; m.visible = m.userData.age < 1; }
      for (const m of rings) if (m.userData.age < 1) {
        m.userData.age = Math.min(1, m.userData.age + dt / (life * 2)); m.material.uniforms.uAge.value = m.userData.age; m.visible = m.userData.age < 1;
        m.position.y = ocean.getHeight(m.position.x, m.position.z, 1);
      }
      for (let i = jets.length - 1; i >= 0; i--) {
        const j = jets[i]; j.t -= dt; if (j.t > 0) continue; jets.splice(i, 1);
        const top = C.height * (0.4 + 0.9 * j.k);
        for (let n = 0; n < Math.round(2 + 4 * j.k); n++) {
          const up = Math.sqrt(2 * C.gravity * top) * (0.6 + rnd() * 0.4);
          emit(new THREE.Vector3(j.x, j.y, j.z), new THREE.Vector3((rnd() * 2 - 1) * 0.4 * ocean.scale, up, (rnd() * 2 - 1) * 0.4 * ocean.scale), C.dropSize * (1.6 + rnd()), 0.7 + rnd() * 0.3);
        }
      }
      // 물방울: 중력·공기 저항·끝에서 줄어듦, 떠난 물 높이보다 내려가면 사라짐
      const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
      let n = 0;
      for (let i = D.length - 1; i >= 0; i--) {
        const d = D[i];
        d.age += dt / (2 * d.life); d.v.y -= C.gravity * dt; d.v.multiplyScalar(1 - Math.min(C.drag * dt, 1)); d.p.addScaledVector(d.v, dt);
        if (d.age >= 1 || (d.v.y < 0 && d.p.y < d.surf - C.sink)) { D.splice(i, 1); continue; }
      }
      for (const d of D) {
        const size = d.size * (1 - smooth(C.shrinkStart, 1, d.age)), sp = d.v.length(), stretch = 1 + Math.min(sp * 0.06 / Math.sqrt(ocean.scale), 0.6);
        q.setFromUnitVectors(up, sp > 0.01 ? d.v.clone().normalize() : up);
        m4.compose(d.p, q, sc.set(size, size * stretch, size)); drops.setMatrixAt(n, m4); drops.setColorAt(n, col.clone().multiplyScalar(d.shade)); n++;
      }
      drops.count = n; drops.instanceMatrix.needsUpdate = true; if (drops.instanceColor) drops.instanceColor.needsUpdate = true;
    },
  };
  return api;
}
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
