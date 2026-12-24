// 엔딩 캣타워(2026-12-24 사용자): 1등이 왕좌에 앉으면 왕좌 밑 둥근 바닥이 꽃잎처럼 열리고, 왕좌가 기둥을 타고 솟으며, 기둥에서 자리 셋이 차례로 뻗어 나와 서로 이어진 네 자리가 됨.
// 모두 앉으면 햇빛 한 줄기가 1등 자리에 비침. 모양 tools/props/make_lounge.py → public/props/lounge.glb (자리 AT·높이 HI·UP 이 거기와 같아야 함). 움직임은 말판 시계(run·wait). ♪ = 소리 넣을 자리.
import * as THREE from 'three';
import { prop } from './props.js';
export const UP = 1.32, AT = { 2: [-1.16, 0.22], 3: [1.12, 0.26], 4: [-0.30, 1.02] }, HI = { 2: 1.02, 3: 0.74, 4: 0.30 };
const V = (x, y, z) => new THREE.Vector3(x, y, z), cl = (a) => Math.min(1, Math.max(0, a)), sm = (t) => { t = cl(t); return t * t * (3 - 2 * t); }, back = (t, s = 1.7) => 1 + (s + 1) * (t - 1) ** 3 + s * (t - 1) ** 2;
function radial(stops, size = 256) { const c = document.createElement('canvas'); c.width = c.height = size; const g = c.getContext('2d'), h = size / 2, k = g.createRadialGradient(h, h, 0, h, h, h); for (const [a, col] of stops) k.addColorStop(a, col); g.fillStyle = k; g.fillRect(0, 0, size, size); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
/** 빛기둥: 둘레와 끝이 서서히 옅어지는 원뿔 */
const beamMat = (color) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uC: { value: new THREE.Color(color) }, uK: { value: 0 }, uT: { value: 0 } },
  vertexShader: 'varying float vH; varying vec3 vN, vE; varying float vA; void main(){ vH = uv.y; vA = uv.x; vec4 e = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vE = normalize(-e.xyz); gl_Position = projectionMatrix * e; }',
  fragmentShader: 'uniform vec3 uC; uniform float uK, uT; varying float vH; varying vec3 vN, vE; varying float vA; void main(){ float f = pow(abs(dot(normalize(vN), normalize(vE))), 1.6); float s = 0.82 + 0.18 * sin(vA * 25.13 + uT * 0.35) * sin(vA * 43.98 - uT * 0.22); gl_FragColor = vec4(uC * (f * s * uK * smoothstep(0.0, 0.22, vH) * (1.0 - smoothstep(0.35, 1.0, vH))), 1.0); }' });

/** at = 왕좌 밑 땅, throne = 왕좌 그림(같이 솟음) */
export function createTower({ G, mat, scene, at, throne, run, wait, puff, shake }) {
  const group = new THREE.Group(), add = (n) => { const m = prop(G, n, mat); m.visible = false; group.add(m); return m; }; group.position.copy(at); scene.add(group); const y0 = throne.position.y;
  const rim = add('Rim'), petals = Array.from({ length: 8 }, (_, i) => { const g = new THREE.Group(), m = prop(G, 'Petal', mat); g.rotation.y = i * Math.PI / 4 + Math.PI / 8; g.add(m); g.visible = false; group.add(g); return { g, m }; }), trunk = add('Trunk'), seats = { 2: add('Seat2'), 3: add('Seat3'), 4: add('Seat4') };
  const holeT = radial([[0, '#fff6cf'], [0.35, '#ffd27a'], [0.62, '#f08a5e'], [0.86, '#6a3f86'], [1, '#3b2558']]), hole = new THREE.Mesh(new THREE.CircleGeometry(1.0, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: holeT })); hole.position.y = 0.02; hole.visible = false; group.add(hole);
  const glowM = beamMat('#ffcf86'), glow = new THREE.Mesh(new THREE.CylinderGeometry(1.35, 0.95, 1.7, 48, 1, true), glowM); glow.position.y = 0.85; glow.visible = false; group.add(glow);
  // 햇빛: 오른쪽 위 앞에서 비스듬히
  const dir = V(0.42, 1, 0.16).normalize(), rayM = beamMat('#ffdf9a'), ray = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.92, 6.4, 48, 1, true), rayM); ray.quaternion.setFromUnitVectors(V(0, 1, 0), dir); ray.visible = false; const air = new THREE.Scene(); air.add(ray);      // 햇빛은 화면 마무리(먼 곳 안개) 뒤에 따로 그림: 같이 그리면 먼 바다 위에서 빛이 지워짐
  const pool = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: radial([[0, 'rgba(255,240,190,1)'], [0.4, 'rgba(255,214,130,.45)'], [1, 'rgba(255,190,100,0)']]), transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending })); pool.visible = false; air.add(pool);
  const N = 46, mg = new THREE.BufferGeometry(), pos = new Float32Array(N * 3), seed = Array.from({ length: N }, () => [Math.random(), Math.random(), Math.random(), Math.random()]); mg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const motes = new THREE.Points(mg, new THREE.PointsMaterial({ map: radial([[0, 'rgba(255,255,240,1)'], [0.3, 'rgba(255,236,170,.8)'], [1, 'rgba(255,220,140,0)']], 64), size: 0.075, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending })); motes.frustumCulled = false; motes.visible = false; air.add(motes);
  let sunOn = 0; const top = V(), seat = (n) => group.position.clone().add(V(AT[n][0], HI[n] + 0.035, AT[n][1])), wob = {};
  const X = {
    group, seat, look: () => [at.clone().add(V(0, UP + 1.5, 0)), seat(2).add(V(-0.45, 0, 0)), seat(3).add(V(0.35, 0.4, 0)), seat(4).add(V(0, -0.2, 0.35))],
    /** 바닥이 부르르 → 금테와 문이 드러남 → 꽃잎처럼 열림. ride(올라간 높이) = 왕좌에 앉은 고양이를 같이 옮김 */
    async open(ride) {
      const lift = (y) => { throne.position.y = y0 + y; ride(y); };      // ♪ 우르릉
      rim.visible = true; for (const o of petals) o.g.visible = true; for (let i = 0; i < 10; i++) wait(i * 0.05).then(() => { const a = i * 2.4; puff(at.clone().add(V(Math.sin(a) * 1.05, 0, Math.cos(a) * 1.05)), 3, 0.2); });
      shake(0.9); await run(0.7, (u, s) => { const y = -0.16 * (1 - sm(u * 1.3)); rim.position.y = y; for (const o of petals) o.g.position.y = y; lift(0.012 * Math.sin(s * 70) * (1 - u)); });
      lift(0); await wait(0.12); hole.visible = glow.visible = true; shake(0.7);      // ♪ 철커덩, 스르륵
      await run(0.75, (u) => { petals.forEach((o, i) => { const e = back(cl(u * 1.25 - (i % 2) * 0.12), 1.2); o.m.position.z = 0.80 * e; o.m.position.y = 0.09 * Math.sin(Math.PI * cl(e)) + 0.03 * cl(e); o.m.rotation.x = -0.03 * e; }); glowM.uniforms.uK.value = 0.75 * sm(u); lift(-0.03 * Math.sin(Math.PI * u)); });
    },
    /** 왕좌가 기둥째 솟음 */
    async rise(ride) {
      trunk.visible = true; const put = (y) => { throne.position.y = y0 + y; trunk.position.y = y - UP; ride(y); }; await run(0.22, (u) => put(-0.06 * sm(u))); shake(1);      // ♪ 뿅 하고 솟음
      for (let i = 0; i < 8; i++) puff(at.clone().add(V(Math.sin(i * 0.785) * 0.7, 0.05, Math.cos(i * 0.785) * 0.7)), 3, 0.3);
      await run(1.0, (u) => { const e = back(u, 1.15); put(-0.06 * (1 - cl(u * 5)) + UP * e); }); put(UP); run(1.2, (u) => { glowM.uniforms.uK.value = 0.75 - 0.5 * sm(u); });
    },
    /** n 등 자리가 기둥에서 뻗어 나옴 */
    async sprout(n) { const m = seats[n], s = AT[n][0] < 0 ? 1 : -1; m.visible = true; m.position.y = HI[n]; puff(at.clone().add(V(0, HI[n], 0.25)), 6, 0.3); await run(0.6, (u) => { const e = back(u, 2.1); m.scale.setScalar(Math.max(0.01, e)); m.rotation.y = s * 1.1 * (1 - back(u, 1.3)); }); m.scale.setScalar(1); m.rotation.y = 0; },      // ♪ 뽁
    /** 고양이가 내려앉아 출렁. 반환 = 자리의 눌린 정도(고양이도 같이 내려감) */
    bounce(n) { wob[n] = 0; run(0.9, (u, s) => { wob[n] = -0.055 * Math.exp(-5 * s) * Math.cos(s * 19); seats[n].position.y = HI[n] + wob[n]; seats[n].rotation.z = (AT[n][0] < 0 ? -1 : 1) * wob[n] * 0.35; }).then(() => { wob[n] = 0; }); },
    dip: (n) => wob[n] || 0,
    /** 햇빛 한 줄기가 1등 자리로. 끝나면 켜진 채로 있음 */
    async sun(d = 2.4) { top.copy(at).add(V(0, UP + 0.75, 0)); ray.position.copy(top).addScaledVector(dir, 2.35); pool.position.copy(top).add(V(0, 0, 0.05)); ray.visible = pool.visible = motes.visible = true; await run(d, (u) => { sunOn = sm(u); }); sunOn = 1; },
    update(t, cam) {
      glowM.uniforms.uT.value = rayM.uniforms.uT.value = t; if (!ray.visible) return; const k = sunOn * (1 + 0.05 * Math.sin(t * 0.9)); rayM.uniforms.uK.value = 0.34 * k; pool.material.opacity = 0.14 * k; pool.quaternion.copy(cam.quaternion); pool.scale.setScalar(2.7); motes.material.opacity = 0.95 * sunOn;
      for (let i = 0; i < N; i++) { const [a, b, c, e] = seed[i], h = ((b - t * (0.018 + 0.02 * c)) % 1 + 1) % 1, r = (0.25 + 0.55 * (1 - h)) * Math.sqrt(e), w = a * 6.283 + t * 0.15 * (c - 0.5); pos[i * 3] = top.x + dir.x * (h * 3.2 - 0.6) + Math.cos(w) * r + 0.05 * Math.sin(t * 0.8 + a * 9); pos[i * 3 + 1] = top.y + dir.y * (h * 3.2 - 0.6) + 0.05 * Math.sin(t * 0.7 + c * 9); pos[i * 3 + 2] = top.z + dir.z * (h * 3.2 - 0.6) + Math.sin(w) * r; } mg.attributes.position.needsUpdate = true;
    },
    /** 화면 마무리 뒤에 햇빛을 덧그림 */
    over(renderer, cam) { if (!ray.visible) return; const a = renderer.autoClear; renderer.autoClear = false; renderer.setRenderTarget(null); renderer.render(air, cam); renderer.autoClear = a; },
    dispose() { throne.position.y = y0; scene.remove(group); holeT.dispose(); for (const m of [glow, ray, pool, hole]) { m.geometry.dispose(); m.material.dispose(); } mg.dispose(); motes.material.dispose(); },
  };
  return X;
}
