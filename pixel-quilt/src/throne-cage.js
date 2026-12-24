// 왕좌를 둘러싼 케이지와 왕관 자물쇠(2026-12-24 사용자): 왕좌 앞에 오면 가진 왕관이 하나씩 날아와 판의 왕관 자리를 채움.
// 3개가 다 차면 크게 번쩍 → 철컥(고리가 튀어 오름) → 자물쇠와 테가 내려가고 창살이 앞에서 뒤로 차례로 땅속에 들어감. 모자라면 잠깐 보여 주고 다시 꺼짐.
// 모양 tools/props/make_cage.py → public/props/cage.glb (반지름 R 이 거기와 같아야 함). 움직임은 말판 시계(run·wait)를 씀. 소리는 sfx(…).
import { sfx } from './sfx.js';
import * as THREE from 'three';
import { prop } from './props.js';
const R = 0.8, BARS = 16, LOCK = { y: 0.98, z: R + 0.075 }, SOCK = [[-0.215, -0.045], [0, -0.012], [0.215, -0.045]], S = 0.56;
const cl = (a) => Math.min(1, Math.max(0, a)), sm = (t) => { t = cl(t); return t * t * (3 - 2 * t); }, back = (t) => 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2, V = (x, y, z) => new THREE.Vector3(x, y, z);
const star4 = () => { const s = new THREE.Shape(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, r = i % 2 ? 0.3 : 1; s[i ? 'lineTo' : 'moveTo'](Math.sin(a) * r, Math.cos(a) * r); } s.closePath(); return new THREE.ShapeGeometry(s); };
/** 가운데서 퍼지는 빛줄기 그림(코드로 그림) */
function rays() {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); g.translate(128, 128);
  for (let i = 0; i < 14; i++) { g.save(); g.rotate(i / 14 * Math.PI * 2); const w = i % 2 ? 0.075 : 0.13, l = i % 2 ? 96 : 126, k = g.createRadialGradient(0, 0, 8, 0, 0, l); k.addColorStop(0, 'rgba(255,236,160,.95)'); k.addColorStop(1, 'rgba(255,214,110,0)'); g.fillStyle = k; g.beginPath(); g.moveTo(0, 0); g.lineTo(-w * l * 1.6, -l); g.lineTo(w * l * 1.6, -l); g.fill(); g.restore(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
/** at = 왕좌 밑 땅의 자리, high(x, z) = 땅 높이 */
export function createCage({ G, mat, scene, cam, at, high, crownGeo, run, wait, puff, shake }) {
  const group = new THREE.Group(), lock = new THREE.Group(), add = (n, to = group) => { const m = prop(G, n, mat); to.add(m); return m; }; group.position.copy(at); scene.add(group);
  const bars = Array.from({ length: BARS }, (_, i) => { const a = (i + 0.5) / BARS * Math.PI * 2 - Math.PI, b = add('Bar'), f = add('Foot'), x = Math.sin(a) * R, z = Math.cos(a) * R, h = high(at.x + x, at.z + z) - at.y, y = Math.abs(h) < 0.3 ? h : 0; b.position.set(x, y, z); b.rotation.y = a; f.position.set(x, y, z); return { b, f, y, a }; }).sort((p, q) => Math.abs(p.a) - Math.abs(q.a));
  const hoops = [0.30, 0.76].map((y) => { const m = add('Hoop'); m.position.y = y; return { m, y }; });
  group.add(lock); lock.position.set(0, LOCK.y, LOCK.z); const plate = add('Plate', lock), shackle = add('Shackle', lock); shackle.position.set(0, 0.27, -0.03);
  const dark = new THREE.MeshLambertMaterial({ color: '#4d3580' }), gold = new THREE.MeshStandardMaterial({ color: '#ffcf33', emissive: '#b06c00', emissiveIntensity: 0.6, roughness: 0.4 });
  const holes = SOCK.map(([x, y]) => { const m = new THREE.Mesh(crownGeo, dark); m.scale.set(S, S, S * 0.35); m.position.set(x, y - 0.03, 0.055); lock.add(m); return m; });
  const lit = SOCK.map(([x, y]) => { const m = new THREE.Mesh(crownGeo, gold.clone()); m.position.set(x, y - 0.03, 0.082); m.visible = false; lock.add(m); return m; });
  const sg = star4(), rg = new THREE.RingGeometry(0.86, 1, 56), tex = rays(), glow = (o) => new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, ...o }), sun = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), glow({ map: tex, opacity: 0 })); sun.visible = false; scene.add(sun);
  let gen = 0, n = 0; const here = (m) => m.getWorldPosition(V());
  function ring(p, size, d, color = '#ffe08a') { const m = new THREE.Mesh(rg, glow({ color, depthTest: false })); m.renderOrder = 9; m.position.copy(p); scene.add(m); return run(d, (u) => { m.quaternion.copy(cam.quaternion); m.scale.setScalar(0.05 + size * (1 - (1 - u) ** 3)); m.material.opacity = 0.9 * (1 - u) ** 1.5; }).then(() => { scene.remove(m); m.material.dispose(); }); }
  function burst(p, k, r, d = 0.7) {
    const C = ['#ffd44c', '#fff2b8', '#ffb3c8', '#cdb3ff'];
    for (let i = 0; i < k; i++) { const m = new THREE.Mesh(sg, new THREE.MeshBasicMaterial({ color: C[i % C.length], side: THREE.DoubleSide })), a = (i + Math.random() * 0.7) / k * 6.283, q = r * (0.55 + Math.random() * 0.6), s = 0.03 + Math.random() * 0.035 * Math.min(2, r), w = (Math.random() - 0.5) * 9; scene.add(m);
      run(d * (0.75 + Math.random() * 0.5), (u) => { const e = 1 - (1 - u) ** 3, x = v1.set(1, 0, 0).applyQuaternion(cam.quaternion), y = v2.set(0, 1, 0).applyQuaternion(cam.quaternion); m.position.copy(p).addScaledVector(x, Math.cos(a) * q * e).addScaledVector(y, Math.sin(a) * q * e - 0.35 * r * u * u); m.position.addScaledVector(v3.copy(cam.position).sub(p).normalize(), 0.12); m.quaternion.copy(cam.quaternion); m.rotateZ(w * u); m.scale.setScalar(Math.max(0.001, s * (1 - u * u))); }).then(() => { scene.remove(m); m.material.dispose(); }); }
  }
  const v1 = V(), v2 = V(), v3 = V();
  /** 판이 톡 밀렸다 돌아옴 */
  const jolt = (k, d = 0.45) => run(d, (u, s) => { const e = Math.exp(-7 * s) * (1 - u); lock.rotation.x = -k * e * Math.cos(s * 26); lock.scale.setScalar(1 + k * 0.5 * e * Math.cos(s * 22)); lock.position.z = LOCK.z - k * 0.12 * e; });
  /** 왕관 하나가 고양이에게서 날아와 j 번째 자리에 박힘 */
  async function one(j, from, fast) {
    const m = new THREE.Mesh(crownGeo, lit[j].material), a = from.clone(), b = here(lit[j]), side = (j - 1) * 0.35; scene.add(m);
    await run(fast ? 0.32 : 0.5, (u) => { const e = u * u * (3 - 2 * u); m.position.lerpVectors(a, b, e); m.position.y += 0.42 * Math.sin(Math.PI * u) * (1 - u * 0.4); m.position.x += side * Math.sin(Math.PI * u); m.position.z += 0.5 * Math.sin(Math.PI * u); m.rotation.y = u * Math.PI * 4; m.scale.setScalar(u < 0.2 ? back(u / 0.2) * 0.95 : 0.95 + (S - 0.95) * sm((u - 0.2) / 0.8)); });
    scene.remove(m); lit[j].visible = true; n = j + 1; ring(b, 0.42, 0.45); burst(b, 9, 0.42, 0.55); jolt(0.12 + j * 0.05); sfx(`crown${j + 1}`);
    run(0.55, (u, s) => { lit[j].material.emissiveIntensity = 0.6 + 2.6 * Math.exp(-6 * s); lit[j].scale.setScalar(S * (1 + 0.45 * Math.exp(-7 * s) * Math.cos(s * 20))); }).then(() => { lit[j].scale.setScalar(S); lit[j].material.emissiveIntensity = 0.6; });
  }
  const C = {
    group, get open() { return !lock.visible; }, look: () => at.clone().add(V(0, LOCK.y, LOCK.z)), front: Array.from({ length: 10 }, (_, i) => at.clone().add(V(Math.sin(i * 0.6283) * R, 0.2, Math.cos(i * 0.6283) * R))),
    /** k 개를 채움. from = 고양이 머리 위. 0 개면 덜컹거리기만 */
    async fill(k, from, { fast = false } = {}) {
      const id = ++gen; if (!k) { sfx('shake'); await jolt(0.2); await wait(0.1); sfx('shake'); return jolt(0.14); }
      for (let j = 0; j < k && id === gen; j++) { await one(j, from, fast); await wait(fast ? 0.04 : 0.16); }
    },
    /** 모자랄 때: 채운 왕관이 뒤에서부터 꺼짐 */
    async clear() { gen++; if (n) sfx('fail', { v: 0.7 }); for (let j = n - 1; j >= 0; j--) { const m = lit[j]; await run(0.2, (u) => { m.scale.setScalar(S * Math.max(0.001, 1 - sm(u))); m.material.emissiveIntensity = 0.6 * (1 - u); }); m.visible = false; m.scale.setScalar(S); m.material.emissiveIntensity = 0.6; } n = 0; },
    /** 3개가 다 찼을 때: 크게 번쩍 → 철컥 → 차례로 땅속으로 */
    async unlock({ fast = false } = {}) {
      const p = here(lit[1]); await wait(fast ? 0.1 : 0.28);
      // 모으기: 셋이 같이 움츠렸다가
      await run(0.26, (u) => { lock.scale.setScalar(1 - 0.10 * sm(u)); for (const m of lit) m.material.emissiveIntensity = 0.6 + 1.2 * u; });
      // 터짐: 빛줄기, 고리 셋, 별, 화면 흔들림.
      sfx('fanfare');
      shake(1.6); burst(p, fast ? 18 : 34, 1.5, 1.05); ring(p, 1.5, 0.75); run(0.09, () => {}).then(() => ring(p, 1.0, 0.7, '#ffc0d4')); run(0.18, () => {}).then(() => ring(p, 2.0, 0.85, '#d9c2ff')); if (!fast) run(0.42, () => {}).then(() => burst(p, 20, 1.0, 0.9));
      sun.visible = true; run(1.5, (u, s) => { sun.position.copy(p).addScaledVector(v1.copy(cam.position).sub(p).normalize(), -0.16); sun.quaternion.copy(cam.quaternion); sun.rotateZ(s * 0.7); sun.scale.setScalar(1.35 * back(cl(u * 4))); sun.material.opacity = 0.85 * sm(u * 8) * sm((1 - u) * 2.2); }).then(() => { sun.visible = false; });
      await run(fast ? 0.5 : 0.95, (u, s) => { lock.scale.setScalar(1 + 0.26 * Math.exp(-5 * s) * Math.cos(s * 17)); lit.forEach((m, j) => { const w = cl((s - j * 0.1) / 0.5); m.rotation.y = Math.PI * 2 * sm(w); m.position.y = SOCK[j][1] - 0.03 + 0.05 * Math.sin(Math.PI * w); m.position.z = 0.082 + 0.07 * Math.sin(Math.PI * w); m.material.emissiveIntensity = 0.9 + 2.2 * Math.exp(-3 * s); }); });
      lock.scale.setScalar(1); for (const m of lit) m.rotation.y = 0;
      // 철컥: 고리가 튀어 오르며 한쪽이 빠짐.
      sfx('lever', { d: 0.08 });
      await run(0.09, (u) => { shackle.position.y = 0.27 - 0.03 * u; }); shake(0.8); jolt(0.22, 0.5); burst(at.clone().add(V(0, LOCK.y + 0.3, LOCK.z)), 8, 0.35, 0.4); await run(0.42, (u, s) => { shackle.position.y = 0.24 + 0.15 * back(cl(u * 2.2)); shackle.rotation.y = 0.75 * back(cl((u - 0.15) * 2)); }); await wait(0.16);
      // 자물쇠와 테가 먼저, 그다음 창살이 앞에서 뒤로.
      sfx('bridge', { d: 0.1 });
      const drop = (o, y0, dy, d, up) => run(d, (u) => { o.position.y = y0 + (u < 0.22 ? up * Math.sin(u / 0.22 * Math.PI / 2) : up - (dy + up) * ((u - 0.22) / 0.78) ** 1.8); }).then(() => { o.visible = false; });
      drop(lock, LOCK.y, LOCK.y + 0.55, 0.62, 0.07).then(() => puff(at.clone().add(V(0, 0, LOCK.z)), 8, 0.4)); hoops.forEach((h, i) => run(0.08 * (1 - i), () => {}).then(() => drop(h.m, h.y, h.y + 0.12, 0.55, 0.04))); await wait(0.36);
      const all = []; for (let i = 0; i < bars.length; i += 2) { for (const o of [bars[i], bars[i + 1]]) all.push(drop(o.b, o.y, 1.5, fast ? 0.42 : 0.62, 0.06).then(() => { const q = at.clone().add(o.f.position); puff(q, 4, 0.16); return run(0.18, (u) => { o.f.scale.setScalar(1 - sm(u) * 0.999); }); }).then(() => { o.f.visible = false; })); await wait(fast ? 0.05 : 0.1); } await Promise.all(all);
    },
    /** 연습이 끝나면 다시 잠긴 처음 모습으로 */
    reset() { gen++; n = 0; for (const o of bars) { o.b.visible = o.f.visible = true; o.b.position.y = o.y; o.f.scale.setScalar(1); } for (const h of hoops) { h.m.visible = true; h.m.position.y = h.y; } lock.visible = true; lock.position.set(0, LOCK.y, LOCK.z); lock.rotation.x = 0; shackle.position.y = 0.27; shackle.rotation.y = 0; for (const m of lit) { m.visible = false; m.scale.setScalar(S); } },
    dispose() { tex.dispose(); sg.dispose(); rg.dispose(); },
  };
  for (const m of lit) m.scale.setScalar(S); return C;
}
