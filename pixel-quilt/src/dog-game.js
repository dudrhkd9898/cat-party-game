// 개인전 미니게임 "잠든 강아지의 간식" 화면(2026-12-25 첫 판). 규칙 game/dog-rules.js, 뼈대 mini-kit.js.
// 강아지 = 만들어 두고 안 쓰던 불독의 머리(props/bulldog.glb, 네 배) + 여기서 붙인 눈꺼풀과 앞발. 굴·소시지·깡통·뼈다귀는 코드로 빚은 단순한 모양(꾸미기는 재미를 본 뒤)
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { runMini, W } from './mini-kit.js';
import { createDog, dogBot, DOG as D } from './game/dog-rules.js';
import { loadProps, prop } from './props.js';
import { tinted } from './fish-scene.js';
import { clamp01, lerp, smooth, turn, hyp, TAU, rng } from './game/mini-util.js';

const SIZE = 0.52, SC = 4, HY = 2.30, V = (x, y, z) => new THREE.Vector3(x, y, z), C = (h) => new THREE.Color(h), FUR = '#ebd8bc', PATCH = '#aa8e88';
const one = (L) => mergeGeometries(L.map((g) => (g.index ? g.toNonIndexed() : g)));

async function build(K) {
  const { S, scene, cats } = K, [F, P, B, dog] = await Promise.all([loadProps('fish'), loadProps('plants'), loadProps('board'), loadProps('bulldog')]), rand = rng(17);
  K.light({ at: [-4.6, 7.2, 4.4], area: 5.4, sun: 2.6, sky: 1.3, warm: '#ffe6b8' }); scene.background = C('#bfd98a');
  // ───────── 땅: 마당은 흙, 둘레는 풀. 점마다 색 ─────────
  { const g = new THREE.PlaneGeometry(26, 20, 130, 100).rotateX(-Math.PI / 2), q = g.attributes.position, col = new Float32Array(q.count * 4), DIRT = C('#eed7b4'), WARM = C('#e6c79c'), GRASS = C('#c3dc84'), DEEP = C('#a9cb78'), k = new THREE.Color();
    for (let i = 0; i < q.count; i++) { const x = q.getX(i), y = -q.getZ(i), wob = 0.10 * Math.sin(x * 2.1 + 1) + 0.08 * Math.sin(y * 3 + x), dx = Math.max(0, Math.abs(x) - 2.7), dy = Math.max(0, y > 0 ? y - 1.9 : -1.45 - y), e = hyp(dx, dy) + wob; k.copy(DIRT).lerp(WARM, 0.5 + 0.5 * Math.sin(x * 1.3 + y * 1.9)).lerp(GRASS, smooth((e - 0.36) / 0.22)).lerp(DEEP, smooth((e - 1.0) / 2.2)); q.setY(i, 0.09 * smooth((e - 0.4) / 0.5) + 0.05 * Math.sin(x * 1.1) * smooth((e - 1) / 2)); col.set([k.r, k.g, k.b, 1], i * 4); }
    g.setAttribute('color', new THREE.BufferAttribute(col, 4)); g.computeVertexNormals(); const m = new THREE.Mesh(g, K.mat); m.receiveShadow = true; scene.add(m); }
  const blob = (r, sx, sy, sz, x, y, z, hex, n = 0.12, ao = 1) => { const g = new THREE.SphereGeometry(r, 56, 36), q = g.attributes.position, v = V(0, 0, 0), s = x * 3.1 + z * 1.7; for (let i = 0; i < q.count; i++) { v.fromBufferAttribute(q, i); const d = 1 + n * (Math.sin(v.x * 2.1 / r + s) * Math.sin(v.y * 2.7 / r + s * 2) + 0.5 * Math.sin(v.z * 4.3 / r + s)); q.setXYZ(i, v.x * d * sx, v.y * d * sy, v.z * d * sz); } g.computeVertexNormals(); return tinted(g.translate(x, y, z), hex, ao); };
  // 굴: 보랏빛 바위 언덕 + 위에 풀 덮개 + 어두운 구멍
  { const L = [blob(1, 4.4, 2.5, 1.9, 0, 0.6, -4.7, '#bfa0c8'), blob(1, 1.5, 1.5, 1.3, -2.75, 0.45, -3.3, '#c8abd0'), blob(1, 1.45, 1.35, 1.25, 2.85, 0.4, -3.25, '#b897c3'), blob(1, 3.6, 0.62, 1.6, 0.1, 2.72, -4.55, '#cfe07f'), blob(1, 1.35, 0.42, 1.15, -2.75, 1.68, -3.35, '#d8e58c'), blob(1, 1.3, 0.4, 1.1, 2.85, 1.52, -3.3, '#cfe07f')]; const m = new THREE.Mesh(one(L), K.mat); m.castShadow = m.receiveShadow = true; scene.add(m); const h = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 20).scale(1.95, 2.05, 0.7).translate(0, 0.25, -3.42), new THREE.MeshBasicMaterial({ color: '#3b2743' })); scene.add(h); }
  const LAND = [[P, 'PineA', -4.6, 2.6, 1.1], [P, 'TreeA', 4.7, 2.5, 1.05], [P, 'BushA', -3.75, 1.2, 1.1], [P, 'BushC', 3.8, 1.1, 1.15], [P, 'BushB', -3.9, -0.6, 1], [P, 'BushA', 3.95, -0.9, 1], [B, 'BushRose', -3.6, -1.9, 1], [B, 'BushLime', 3.5, -2.1, 1], [P, 'RockA', -3.7, 0.25, 0.9], [P, 'RockC', 3.65, 0.2, 1.2], [B, 'FlowerS1', -2.6, -2.15, 1.3], [B, 'FlowerS2', 1.4, -2.2, 1.3], [B, 'FlowerS3', -0.6, -2.25, 1.2], [P, 'PalmB', -5.4, -1.8, 1]]; for (const [G, n, x, y, s] of LAND) K.put(G, n, x, y, { r: x * 2.3, s, h: 0.03 });
  // ───────── 풀숲(조용)·자갈밭(시끄러움) ─────────
  const inst = (g, L, f) => { const m = new THREE.InstancedMesh(g, K.mat, L.length), o = new THREE.Object3D(), c = new THREE.Color(); L.forEach((q, i) => { f(o, q, c.setRGB(1, 1, 1)); o.updateMatrix(); m.setMatrixAt(i, o.matrix); m.setColorAt(i, c); }); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; scene.add(m); return m; }, inside = (z, n) => { const L = []; for (let k = 0; L.length < n && k < 4000; k++) { const x = rand.range(-1, 1), y = rand.range(-1, 1); if (x * x + y * y < 0.98 && !L.some((q) => hyp((q[0] - x) * z.a, (q[1] - y) * z.b) < 0.075)) L.push([x, y]); } return L.map(([x, y]) => [z.x + x * z.a, z.y + y * z.b]); };
  const tufts = S.grass.map((z) => { K.decal(z.a * 2.3, z.b * 2.5, (c, w, h) => { const g = c.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2); g.addColorStop(0, '#8fbf5e'); g.addColorStop(0.74, '#8fbf5eee'); g.addColorStop(1, '#8fbf5e00'); c.save(); c.translate(0, h / 2); c.scale(1, h / w); c.translate(0, -w / 2); c.fillStyle = g.constructor && c.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); c.fillStyle.addColorStop(0, '#8fbf5e'); c.fillStyle.addColorStop(0.76, '#8fbf5ee0'); c.fillStyle.addColorStop(1, '#8fbf5e00'); c.fillRect(0, 0, w, w); c.restore(); }, 100).position.copy(W(z.x, z.y, 0.006)); const L = inside(z, Math.round(z.a * z.b * 95)); return { L, m: inst(P.TuftB, L, (o, q) => { o.position.copy(W(q[0], q[1], 0)); o.rotation.y = rand() * 6; o.scale.setScalar(1.25 + rand() * 0.55); }) }; });
  for (const z of S.gravel) { const L = inside(z, Math.round(z.a * z.b * 260)); const g = tinted(new THREE.SphereGeometry(0.052, 10, 7).scale(1, 0.62, 0.85), '#ffffff'), cols = ['#b9b0cf', '#d6cfe2', '#a79bc0', '#c9bfd8']; inst(g, L, (o, q, c) => { o.position.copy(W(q[0], q[1], 0.008)); o.rotation.set(rand(), rand() * 6, rand()); o.scale.setScalar(0.7 + rand() * 0.75); c.set(cols[Math.floor(rand() * 4)]); }); }
  // ───────── 강아지 ─────────
  const head = new THREE.Group(), hm = prop(dog, 'Dog_Head_all', K.mat); hm.scale.setScalar(SC); hm.position.y = -0.555 * SC; head.add(hm); head.position.copy(W(0, HY)); scene.add(head);
  const lids = [-1, 1].map((s) => { const g = new THREE.Group(), r = 0.053 * SC; g.position.set(s * 0.114 * SC, (0.8035 - 0.555) * SC, 0.166 * SC); const lid = K.mesh(new THREE.SphereGeometry(r, 26, 12, 0, TAU, 0, Math.PI / 2), s < 0 ? FUR : PATCH); lid.material = K.mat.clone(); lid.material.side = THREE.DoubleSide; lid.material.onBeforeCompile = K.mat.onBeforeCompile; g.add(lid); const line = K.mesh(new THREE.TorusGeometry(r * 0.86, 0.018, 8, 24, Math.PI * 0.8).rotateZ(Math.PI * 1.1), '#6b4640'); line.position.set(0, 0.03, r * 0.62); g.add(line); head.add(g); return { g, lid, line, s }; });
  const bubble = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 18), new THREE.MeshPhongMaterial({ color: '#d9f3ff', transparent: true, opacity: 0.55, shininess: 120, specular: '#ffffff', emissive: '#7fb6d8', emissiveIntensity: 0.25, depthWrite: false })); scene.add(bubble); const NOSE = V(0.2, (0.765 - 0.555) * SC, 0.262 * SC);
  // 앞발: 큰 발 + 발가락 셋, 팔은 두 마디
  const pawG = one([[0, 0.24, 0, 0.45, 0.28, 0.44], [-0.23, 0.16, 0.27, 0.19, 0.17, 0.21], [0, 0.17, 0.34, 0.2, 0.18, 0.21], [0.23, 0.16, 0.27, 0.19, 0.17, 0.21]].map(([x, y, z, a, b, c]) => tinted(new THREE.SphereGeometry(1, 26, 18).scale(a, b, c).translate(x, y, z), FUR))), armG = tinted(new THREE.CapsuleGeometry(1, 1, 8, 18).rotateX(Math.PI / 2), FUR);
  const paws = [-1, 1].map((s, k) => { const g = new THREE.Mesh(pawG, K.mat), a = [0, 1].map(() => { const m = new THREE.Mesh(armG, K.mat); m.castShadow = m.receiveShadow = true; scene.add(m); return m; }), spot = K.decal(D.STOMP_R * 2.2, D.STOMP_R * 2.2, (c, w) => { c.fillStyle = '#5b2f52'; c.globalAlpha = 0.5; c.beginPath(); c.arc(w / 2, w / 2, w * 0.45, 0, 7); c.fill(); }, 120), ring = K.ring(D.STOMP_R - 0.05, D.STOMP_R, '#ff5a4a', 0.95); g.castShadow = g.receiveShadow = true; scene.add(g); return { s, k, g, a, spot, ring, x: D.PAWS[k][0], y: D.PAWS[k][1], h: 0, sq: 0 }; });
  const seg = (m, a, b, r) => { const d = a.distanceTo(b) || 0.01; m.position.lerpVectors(a, b, 0.5); m.lookAt(b); m.scale.set(r, r, Math.max(0.001, d / 3 * 1.0)); };
  // ───────── 소시지·깡통 ─────────
  const link = one([tinted(new THREE.CapsuleGeometry(0.05, 0.085, 8, 14).rotateZ(Math.PI / 2), '#e2644c'), tinted(new THREE.CapsuleGeometry(0.02, 0.09, 4, 10).rotateZ(Math.PI / 2).translate(0, 0.036, 0.012), '#f59a7c'), ...[-1, 1].map((s) => tinted(new THREE.SphereGeometry(0.016, 8, 6).translate(s * 0.097, 0, 0), '#b8432f'))]), MAX = 260, saus = new THREE.InstancedMesh(link, K.mat, MAX), so = new THREE.Object3D(); saus.castShadow = saus.receiveShadow = true; saus.frustumCulled = false; scene.add(saus);
  const canG = one([tinted(new THREE.CylinderGeometry(0.088, 0.088, 0.19, 20), '#e8eef2'), tinted(new THREE.CylinderGeometry(0.0905, 0.0905, 0.12, 20), '#ef6a56'), tinted(new THREE.CylinderGeometry(0.07, 0.07, 0.196, 20), '#c6d2da')]), cans = S.cans.map(() => { const g = new THREE.Group(), m = new THREE.Mesh(canG, K.mat); m.castShadow = true; g.add(m); scene.add(g); return { g, m }; });
  // 소리 물결(누가 얼마나 시끄러웠는지)·힘 모으는 고리·발밑 고리
  const waves = Array.from({ length: 18 }, () => ({ m: K.ring(0.86, 1, '#ffffff', 0), t: 9, k: 0 })); let wn = 0; const wave = (x, y, k, c = '#ffffff') => { const w = waves[wn = (wn + 1) % waves.length]; w.t = 0; w.k = k; w.m.position.copy(W(x, y, 0.02)); w.m.material.color.set(c); }; const step = {}, tug = {};
  const rings = Object.fromEntries(S.players.map((p) => [p.kind, K.ring(0.15, 0.19, K.LOOK[p.kind].color, 0.95)])); for (const p of S.players) { const m = new THREE.Mesh(new THREE.RingGeometry(0.2, 0.26, 36, 1, Math.PI / 2, -TAU), new THREE.MeshBasicMaterial({ color: '#ff8a5a', transparent: true, depthWrite: false, side: THREE.DoubleSide })); m.rotation.x = -Math.PI / 2; m.renderOrder = 7; scene.add(m); tug[p.kind] = m; }
  const bar = K.gauge('speaker');
  const G = S.dog, who = (k) => S.players.find((p) => p.kind === k), at = (p, h = SIZE * 1.1) => W(p.x, p.y, h); let eye = 0, bub = 0, nod = 0, yaw = 0, popT = -9, slam = -9;

  function draw(dt) {
    const t = S.t, T = K.t, wide = K.asp > 1.15; if (wide) K.frame({ w: 7.4, h: 4.5, cy: 0.98, z: 0.25, pitch: 44 }); else K.frame({ w: 6.4, h: 5.2, cy: 0.62, z: 0.3, pitch: 48 });
    // 소음 게이지
    const N = G.mode === 'sleep' ? S.noise : 1, hot = N > 0.75; bar.set(N, N < 0.5 ? '#7fce7a' : N < 0.75 ? '#ffc94a' : '#ff6a52', { hot, dim: S.snore });
    // 강아지: 숨쉬기, 콧방울, 눈
    const hunt = G.mode === 'hunt' || G.mode === 'aim', E = G.mode === 'wake' ? smooth((t - G.t0) / D.WAKE * 1.3) * 0.62 + 0.06 * Math.sin(T * 30) * (t - G.t0 < 0.3 ? 1 : 0) : hunt ? 1 : G.mode === 'back' ? 1 - smooth((t - G.t0) / D.BACK) : 0; eye += (E - eye) * Math.min(1, dt * 14); const br = Math.sin(T * 1.9);
    const tgt = S.paws[0] ? Math.atan2(S.paws[0].x, HY - S.paws[0].y) : 0; yaw += ((hunt || G.mode === 'back' ? tgt * 0.45 : 0.10) - yaw) * Math.min(1, dt * 5); nod += ((G.mode === 'wake' ? 0.13 : hunt ? 0.2 : 0) - nod) * Math.min(1, dt * 6); head.position.y = nod * 1.1 + (eye < 0.3 ? 0.022 * br : 0) + (t - slam < 0.35 ? 0.08 * Math.sin((t - slam) * 40) * (1 - (t - slam) / 0.35) : 0); head.rotation.set(-nod * 0.55 + 0.012 * br, yaw, eye < 0.3 ? 0.05 : 0); head.scale.set(1 + 0.008 * br, 1 + 0.018 * br * (1 - eye), 1);
    for (const l of lids) { l.lid.rotation.set(lerp(1.72, -0.28, eye), 0, 0); l.g.rotation.z = l.s * -0.32 * eye; l.line.visible = eye < 0.35; }
    bub += (((S.snore ? 0.13 + 0.30 * smooth(1 - S.snT / D.SNORE) : G.mode === 'sleep' ? 0.07 : 0)) - bub) * Math.min(1, dt * (S.snore ? 9 : 16)); bubble.visible = bub > 0.02; bubble.scale.set(bub, bub * (1 + 0.05 * Math.sin(T * 9)), bub); head.updateMatrixWorld(true); bubble.position.copy(NOSE).applyMatrix4(head.matrixWorld).add(V(0.10 + bub * 0.5, bub * 0.55, bub * 0.7));
    // 앞발
    for (const w of paws) {
      const q = S.paws.find((o) => o.k === w.k), rest = D.PAWS[w.k], u = t - G.t0; let x = rest[0], y = rest[1], h = 0, on = 0, aim = 0;
      if (q) { x = q.x; y = q.y; on = 1; if (G.mode === 'hunt') h = 1.35 * smooth(u / 0.35) + 0.07 * Math.sin(T * 8); if (G.mode === 'aim') { aim = 1; const z = u / D.AIM; h = z < 0.78 ? 1.35 + 0.45 * smooth(z / 0.5) : 1.8 * (1 - ((z - 0.78) / 0.22) ** 2); x += 0.02 * Math.sin(T * 60); } if (G.mode === 'back') { const z = clamp01((u - 0.34) / 0.5); x = lerp(q.x, rest[0], smooth(z)); y = lerp(q.y, rest[1], smooth(z)); h = 0.55 * Math.sin(z * Math.PI); on = 1 - z; } }
      w.sq += (((G.mode === 'back' && u < 0.16 && q ? 1 : 0)) - w.sq) * Math.min(1, dt * 24); w.g.position.copy(W(x, y, h)); w.g.rotation.set(h > 0.3 ? -0.25 : 0, w.s * -0.12, 0); w.g.scale.set(1 + 0.22 * w.sq, 1 - 0.38 * w.sq, 1 + 0.22 * w.sq);
      const sh = V(w.s * 1.0, 0.75 + head.position.y, -3.0), pw = V(x, h + 0.3, -y), mid = sh.clone().lerp(pw, 0.5); mid.y += 0.22 + 0.4 * clamp01(h); seg(w.a[0], sh, mid, 0.27); seg(w.a[1], mid, pw, 0.245);
      w.spot.visible = w.ring.visible = on > 0.02 && !!q && G.mode !== 'back'; if (w.spot.visible) { const s = G.mode === 'aim' ? 1 : 0.62 + 0.38 * smooth(u / 0.6); w.spot.position.copy(W(x, y, 0.014)); w.spot.scale.setScalar(s); w.ring.position.copy(W(x, y, 0.018)); w.ring.scale.setScalar(s); w.ring.material.opacity = aim ? (Math.sin(T * 40) > 0 ? 1 : 0.25) : 0.75; }
    }
    // 소시지: 땅에 놓인 것 + 꼬리 뒤에 끌려오는 줄
    let n = 0; const put = (x, y, h, a, tilt = 0, s = 1) => { if (n >= MAX) return; so.position.copy(W(x, y, h)); so.rotation.set(0, a, tilt, 'YXZ'); so.scale.setScalar(s); so.updateMatrix(); saus.setMatrixAt(n++, so.matrix); };
    for (const s of S.snacks) { const u = clamp01((t - s.t) / 0.4); if (t < s.t) continue; const x = lerp(s.ox, s.x, u), y = lerp(s.oy, s.y, u), h = 0.05 + (u < 1 ? 0.75 * Math.sin(u * Math.PI) : 0.018 * Math.max(0, Math.sin(T * 4 + s.id))), a = s.id * 2.4 + u * 6; for (let i = 0; i < s.v; i++) { const o = (i - (s.v - 1) / 2) * 0.115; put(x - Math.sin(a) * o, y + Math.cos(a) * o, h + (i % 2) * 0.012, a, 0, 1.12); } }
    for (const p of S.players) { let ax = p.x - Math.cos(p.face) * 0.13, ay = p.y - Math.sin(p.face) * 0.13; const big = 1 + Math.min(0.4, Math.max(0, p.links - D.NODES) * 0.014), up = 0; p.rope.forEach((r, i) => { const a = Math.atan2(r.y - ay, r.x - ax), k = Math.max(0, 1 - i / 5), hop = 0.055 + (0.14 + up) * k * k + 0.014 * Math.sin(T * 10 + i * 1.3) * Math.min(1, (p.v || 0) * 2); put((ax + r.x) / 2, (ay + r.y) / 2, hop, a, 0, big); ax = r.x; ay = r.y; }); }
    saus.count = n; saus.instanceMatrix.needsUpdate = true;
    // 고양이
    for (const p of S.players) {
      const c = cats[p.kind], u = t - p.t0, ch = p.ch != null ? t - p.ch : 0, pw = ch >= D.FULL ? 1 : clamp01(ch / D.FULL); let x = p.x, y = p.y, h = 0, mix = null, tilt = 0, sy = 1, sx = 1;
      if (p.st === 'punch') mix = [['Punch_Cross', Math.min(u, 0.34), 1]]; if (p.st === 'fly') { mix = [['Hit_Knockback', Math.min(u, 0.4), 1]]; h = 0.45 * Math.sin(clamp01(u / D.FLY) * Math.PI); } if (p.st === 'lie') mix = [['Hit_Knockback', 0.5, 1]]; if (p.st === 'rise') mix = [['LayToIdle', u, 1]];
      if (p.st === 'stag') mix = [['Wobble', u, 1]];
      if (ch > 0.12) { x += 0.012 * pw * Math.sin(T * 70); sy = 1 - 0.13 * pw; sx = 1 + 0.09 * pw; if ((p.v || 0) < 0.15) mix = [['Punch_Cross', 0.05, 1]]; }      // 몸을 움츠리며 힘을 모음
      if (p.st === 'flat') { const z = clamp01((u - D.FLAT + 0.28) / 0.28), sp = u < 0.1 ? 0 : z; sy = lerp(0.1, 1, sp) + (z > 0 && z < 1 ? 0.35 * Math.sin(z * Math.PI) : 0); sx = lerp(1.5, 1, sp); mix = [['Idle_Loop', 0, 1]]; h = z > 0 ? 0.28 * Math.sin(z * Math.PI) : 0; }
      const f = p.face;
      const F0 = c.yaw ?? f; K.pose(p.kind, x, y, h, F0 + turn(F0, f) * Math.min(1, dt * 15), dt, mix, 0.8); c.g.scale.set(sx, sy, sx); c.g.rotation.z = tilt; if (p.safe > t && !mix && Math.sin(T * 26) > 0.4) c.g.visible = false; else c.g.visible = true;
      K.dizzy(p.kind, p.st === 'lie' ? 0.9 : p.st === 'rise' ? 0.9 * (1 - u / D.RISE) : 0); const r = rings[p.kind]; r.position.copy(W(p.x, p.y, 0.012)); const g = tug[p.kind]; g.visible = ch > 0.12; if (g.visible) { g.position.copy(W(p.x, p.y, 0.02)); g.geometry.setDrawRange(0, Math.round(pw * 36) * 6); g.material.color.set(ch >= D.FULL ? '#ff5a3c' : ch >= D.CHARGE ? '#ff9d43' : '#ffe27a'); g.scale.setScalar(1 + (ch >= D.FULL ? 0.12 * Math.abs(Math.sin(T * 16)) : 0)); }
      // 시끄럽게 달리면 발소리 물결
      if (dt && p.st === 'run' && (p.v || 0) > D.SNEAK * 1.12) { step[p.kind] = (step[p.kind] || 0) + p.v * dt; if (step[p.kind] > 0.62) { step[p.kind] = 0; const q = K.G.terrain(p.x, p.y); if (q > 0.5) wave(p.x, p.y, q > 1 ? 0.55 : 0.24, q > 1 ? '#ff9a6a' : '#ffffff'); K.bits.add(W(p.x, p.y, 0.03), q > 1 ? 5 : 2, { c: q < 1 ? '#a9d07a' : q > 1 ? '#cfc6de' : '#e6cfa6', v: 0.45, up: q > 1 ? 1 : 0.5, s: 0.03, d: 0.4 }); } }
    }
    for (const w of waves) { w.t += dt; const u = w.t / 0.5; w.m.visible = u < 1; if (u < 1) { w.m.scale.setScalar(0.12 + w.k * (1 - (1 - u) ** 2)); w.m.material.opacity = 0.7 * (1 - u); } }
    S.cans.forEach((c, i) => { const q = cans[i], roll = c.go; q.g.position.copy(W(c.x, c.y, roll ? 0.09 : 0.095)); q.g.rotation.y = roll ? Math.atan2(c.vy, c.vx) + Math.PI / 2 : q.g.rotation.y; q.m.rotation.set(0, roll ? -c.r : 0.4, roll ? Math.PI / 2 : 0); });
    tufts.forEach((q, i) => { q.m.rotation.z = 0.012 * Math.sin(T * 1.9 + i); });
  }
  return {
    draw, hud: (p) => ({ num: p.score, alive: p.st !== 'flat' }), holder: () => null,
    on(e) {
      const p = e.who && typeof e.who === 'string' ? who(e.who) : null, col = p && K.LOOK[p.kind].color;
      if (e.type === 'pick') { K.pop(at(p, 0.7), `+${e.v}${K.icon('sausage')}`, e.v > 2 ? '#ffe27a' : '#fff'); wave(e.x, e.y, 0.16); K.buzz(e.who, 15); }
      if (e.type === 'charge') { K.buzz(e.who, 15 * e.k); K.bits.add(at(p, 0.25), 4, { c: e.k > 2 ? '#ff8a5a' : '#ffd25a', v: 0.6, up: 0.9, s: 0.03, d: 0.3, star: true }); }
      if (e.type === 'slap') { const k = e.pw; K.bits.add(W(e.x, e.y, 0.3), 5 + k * 5, { c: '#fff3b0', v: 0.9 + 0.35 * k, up: 0.8 + 0.2 * k, s: 0.035 + 0.008 * k, d: 0.42, star: true }); wave(e.x, e.y, 0.35 + 0.3 * k, '#ffd25a'); K.shake(0.25 + 0.4 * (k - 1)); if (e.n) K.pop(at(who(e.to), 0.72), `-${e.n}${K.icon('sausage')}`, '#ffb3a8'); K.feel(e.to, 'wow', 0.8, true); K.feel(e.who, 'smug', 1.2); K.buzz(e.to, 50 * k); }
      if (e.type === 'land') { wave(e.x, e.y, 0.35 + e.k * 6, e.k > 0.09 ? '#ff8a5a' : '#ffffff'); K.bits.add(W(e.x, e.y, 0.05), 8, { c: '#e6cfa6', v: 0.9, up: 0.9, s: 0.045 }); if (e.k > 0.09) K.shake(0.7); }
      if (e.type === 'kick') { K.bits.add(W(e.x, e.y, 0.1), 5, { c: '#ffffff', v: 0.9, up: 0.7, s: 0.03 }); } if (e.type === 'clang') { wave(e.x, e.y, 1.05, '#ffd25a'); K.bits.add(W(e.x, e.y, 0.2), 8, { c: '#fff3b0', v: 1.1, up: 1.2, s: 0.04, star: true }); if (e.who) K.feel(e.who, 'fluster', 1); }
      if (e.type === 'bump') { wave(e.x, e.y, 0.32); K.bits.add(W(e.x, e.y, 0.25), 3, { c: '#ffffff', v: 0.6, up: 0.6, s: 0.025, d: 0.3 }); }
      if (e.type === 'hush') { K.bits.add(bubble.position.clone(), 6, { c: '#d9f3ff', v: 0.6, up: 0.5, s: 0.03, d: 0.35 }); } if (e.type === 'wake') { K.pop(V(0, 2.0, -1.6), K.icon('eye'), '#ff9a86'); for (const o of S.players) K.feel(o.kind, 'fluster', 1.4); K.shake(0.5); }
      if (e.type === 'stomp') { slam = S.t; K.shake(2.4); K.bits.add(W(e.x, e.y, 0.08), 26, { c: '#e9d2a8', v: 2.3, up: 1.5, s: 0.07, d: 0.7 }); wave(e.x, e.y, 1.5); for (const o of S.players) K.buzz(o.kind, e.hit.includes(o.kind) ? 300 : 60); }
      if (e.type === 'flat' && e.lost) K.pop(at(p, 0.6), `-${e.lost}${K.icon('sausage')}`, '#ffb3a8'); if (e.type === 'pop') { K.bits.add(at(p, 0.1), 8, { c: '#ffffff', v: 0.7, up: 1.2, s: 0.035 }); K.feel(e.who, 'fluster', 1); }
    },
  };
}
export const runDogGame = (o) => runMini(o, { game: 'dog', size: SIZE, rules: createDog, bot: dogBot, pad: 'stick', build, buttons: (p, S) => [{ mode: 'hit', i: 'paw', left: Math.max(0, p.cd - S.t), of: D.CD, hot: p.ch != null && S.t - p.ch >= D.CHARGE }] });
