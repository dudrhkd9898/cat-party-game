// 개인전 미니게임 "밀당 낚시터" 화면(2026-12-25 첫 판). 규칙 game/pull-rules.js, 뼈대 mini-kit.js.
// 섬·곶·자석·게는 코드로 빚은 단순한 모양(꾸미기는 재미를 본 뒤). 바다 = 바다 부품, 물고기·바구니 = props/fish.glb.
// 낚기: 그 자리에 있기만 하면 1초마다 물고기가 등에 진 바구니로 뛰어듦(서 있으면 앞발로 물을 휘저음). 물 = 가운데 조수 웅덩이 / 바위 틈 물길 / 바깥 바다
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { runMini, W } from './mini-kit.js';
import { only } from './mini-scenes.js';
import { createPull, pullBot, PULL as P } from './game/pull-rules.js';
import { loadProps } from './props.js';
import { tinted } from './fish-scene.js';
import { clamp01, lerp, smooth, turn, TAU, hyp } from './game/mini-util.js';

const SEA = -0.16, POLE = { 1: '#f2544b', [-1]: '#3d86ee' }, C = (h) => new THREE.Color(h), SIZE = 0.6;
/** 말굽자석: 반지름 1 크기. 끝은 흰색 */
function magnetGeo(hex) { const a = tinted(new THREE.TorusGeometry(0.62, 0.26, 10, 20, Math.PI).rotateZ(Math.PI), hex), L = [a]; for (const s of [-1, 1]) L.push(tinted(new THREE.CylinderGeometry(0.26, 0.26, 0.55, 12).translate(s * 0.62, 0.27, 0), hex), tinted(new THREE.CylinderGeometry(0.265, 0.265, 0.3, 12).translate(s * 0.62, 0.69, 0), '#fff6e6')); return mergeGeometries(L.map((g) => (g.index ? g.toNonIndexed() : g))); }

async function build(K) {
  const { S, scene, cats } = K, F = await loadProps('fish'), B = await loadProps('board'); K.light({ area: 5.2 }); const ocean = K.sea({ y: SEA, size: [26, 24] });
  // ───────── 바위섬: 둥근 판. 점마다 섬 끝까지의 거리로 높이와 색을 정함(밀물 때 다시 계산) ─────────
  const seg = 144, rs = [0, 0.12, 0.24]; for (let r = 0.3; r < 3.1; r += 0.036) rs.push(r);
  const wob = (a) => 0.035 * Math.sin(a * 5 + 1) + 0.022 * Math.sin(a * 9 + 2.3) + 0.012 * Math.sin(a * 17), pos = new Float32Array(rs.length * seg * 3), col = new Float32Array(rs.length * seg * 4), idx = [];
  for (let i = 0; i < rs.length - 1; i++) for (let j = 0; j < seg; j++) { const a = i * seg + j, b = i * seg + (j + 1) % seg, c = a + seg, d = b + seg; if (i) idx.push(a, d, b); idx.push(a, c, d); }
  const ig = new THREE.BufferGeometry(); ig.setAttribute('position', new THREE.BufferAttribute(pos, 3)); ig.setAttribute('color', new THREE.BufferAttribute(col, 4)); ig.setIndex(idx); const island = new THREE.Mesh(ig, K.mat); island.castShadow = island.receiveShadow = true; island.frustumCulled = false; scene.add(island);
  const POOL = C('#86cfcb'), MID = C('#f3dccb'), OUT = C('#e6c3b6'), RIM = C('#fff1e2'), WALL = C('#c3a2c9'), DEEP = C('#8a76b4'), k = new THREE.Color();
  /** 바위 틈 물길: 가운데 고리를 따라 다섯 토막. 반환 = 물길 한가운데 1 ~ 밖 0 */
  const rcOf = (a) => (S.IN + S.MID) / 2 + 0.05 * Math.sin(a * 3 + 0.6) + 0.02 * Math.sin(a * 11), creek = (r, a) => smooth(1.35 - Math.abs(r - rcOf(a)) / 0.062) * smooth((Math.sin(a * 5 + 0.4) + 0.72) / 0.3);
  const shape = () => {
    for (let i = 0; i < rs.length; i++) for (let j = 0; j < seg; j++) {
      const r = rs[i], a = j / seg * TAU, n = i * seg + j, e = S.R + 0.05 + wob(a), d = r - e, zone = 0.02 * Math.sin(a * 7) + 0.012 * Math.sin(a * 13 + 1), ch = creek(r, a); let y = -0.06 * smooth((S.IN - r) / 0.16) - 0.045 * ch;
      if (d > -0.14) y -= 0.035 * clamp01((d + 0.14) / 0.14) ** 2; if (d > 0) y -= 0.75 * smooth(d / 0.2);
      pos[n * 3] = Math.cos(a) * r; pos[n * 3 + 1] = y; pos[n * 3 + 2] = -Math.sin(a) * r;
      k.copy(POOL).lerp(MID, smooth((r - S.IN + 0.06) / 0.07)).lerp(OUT, smooth((r + zone - S.MID + 0.04) / 0.08)).lerp(POOL, ch).lerp(RIM, smooth((d + 0.13) / 0.08) * (d < 0.02 ? 1 : 0)); if (d > 0) k.lerp(WALL, smooth(d / 0.05)).lerp(DEEP, smooth((d - 0.08) / 0.16)); col.set([k.r, k.g, k.b, 1], n * 4);
    }
    ig.attributes.position.needsUpdate = ig.attributes.color.needsUpdate = true; ig.computeVertexNormals();
  }; shape();
  const water = new THREE.Mesh(new THREE.CircleGeometry(1, 48).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: '#b6ece6', transparent: true, opacity: 0.5, depthWrite: false })); water.position.y = -0.02; scene.add(water);
  // 곶: 바다로 뻗은 좁은 바위. 끝에 물고기 여섯 표시
  const capeTop = '#e6c3b6'; for (const a of S.capes) {
    const s = new THREE.Shape(), w = P.CAPE_W + 0.03, u0 = 1.3, u1 = P.CAPE - P.CAPE_W; s.moveTo(u0, -w); s.lineTo(u1, -w); s.absarc(u1, 0, w, -Math.PI / 2, Math.PI / 2); s.lineTo(u0, w); const g = new THREE.ExtrudeGeometry(s, { depth: 0.8, bevelEnabled: true, bevelSize: 0.035, bevelThickness: 0.035, bevelSegments: 3, curveSegments: 18 }); g.translate(0, 0, -0.8 - 0.035 + 0.006); g.rotateX(-Math.PI / 2); { const q = g.attributes.position; for (let i = 0; i < q.count; i++) q.setY(i, q.getY(i) - 0.05 * (1 - smooth((q.getX(i) - 1.36) / 0.36))); } const m = K.mesh(g, capeTop), N = g.attributes.normal, Q = g.attributes.color, top = C(capeTop), rim = RIM; for (let i = 0; i < N.count; i++) { const y = N.getY(i); k.copy(y > 0.95 ? top : y > 0.3 ? rim : WALL).lerp(DEEP, y > 0.3 ? 0 : smooth((-g.attributes.position.getY(i) - 0.1) / 0.5)); Q.setXYZ(i, k.r, k.g, k.b); } m.rotation.y = a; scene.add(m);
  }
  const FISH = '#5b8fb0', tagOf = (n, s = 1) => { const m = K.decal(0.62 * s, 0.36 * s, (c, w, h) => { c.fillStyle = '#fff6df'; c.beginPath(); c.roundRect(4, 4, w - 8, h - 8, h / 2); c.fill(); K.drawNum(c, n, w * 0.31, h * 0.52, h * 0.62, '#5a3427'); K.drawIcon(c, 'fish', w * 0.66, h * 0.5, h * 0.66, FISH); }, 220); m.material.opacity = 0.95; return m; };
  const capeTags = S.capes.map((a) => { const m = tagOf(6, 0.9), r = P.CAPE - 0.34; m.position.copy(W(Math.cos(a) * r, Math.sin(a) * r, 0.018)); return m; });
  // 가운데와 바깥의 값: 웅덩이 1, 고리 2(세 곳)
  const one = tagOf(1, 0.72), twos = [0, 1, 2].map(() => tagOf(2, 0.72));
  // 물고기 떼: 섬 밖에서 헤엄치고 뛰어오름. 떼 앞의 땅은 노랗게
  const shoals = S.shoals.map((s, i) => { const patch = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ color: '#ffd95c', transparent: true, opacity: 0.6, depthWrite: false })); patch.rotation.x = -Math.PI / 2; patch.position.y = 0.012; patch.renderOrder = 4; scene.add(patch); return { patch, tag: tagOf(4, 0.95), key: '', fish: Array.from({ length: 6 }, (_, j) => { const m = K.prop(F, ['Fish1', 'Fish0', 'Fish2'][(i + j) % 3]); m.scale.setScalar(1.25); scene.add(m); return { m, a: j / 6, up: false }; }) }; });
  const LAND = [['IsleA', -2.82, 2.25, 0.3, 0.42], ['IsleB', 2.86, 2.2, -0.3, 0.42]]; for (const [n, x, y, r, s] of LAND) K.put(F, n, x, y, { h: SEA, r, s }); for (const [n, x, y, s] of [['RockCream', -2.95, -2.05, 0.42], ['RockSmall', -2.5, -2.5, 0.6], ['RockCream', 3.0, -2.0, 0.4], ['RockSmall', 2.55, -2.5, 0.55]]) K.put(B, n, x, y, { h: SEA - 0.02, r: x * 3, s });
  // ───────── 고양이마다: 자석 모자, 발밑 고리, 등에 진 바구니, 차오르는 고리 ─────────
  const magG = { 1: magnetGeo(POLE[1]), [-1]: magnetGeo(POLE[-1]) }, ringT = Object.fromEntries([1, -1].map((q) => [q, K.decal(0.78, 0.78, (c, w) => { c.lineWidth = w * 0.085; c.strokeStyle = POLE[q]; c.beginPath(); c.arc(w / 2, w / 2, w * 0.40, 0, 7); c.stroke(); for (const u of [0.25, 0.75]) { const x = w / 2 + Math.cos(u * TAU) * w * 0.40, y = w / 2 + Math.sin(u * TAU) * w * 0.40; c.fillStyle = '#fff'; c.beginPath(); c.arc(x, y, w * 0.093, 0, 7); c.fill(); K.drawNum(c, q > 0 ? 'N' : 'S', x, y, w * 0.12, POLE[q]); } }, 256)])); for (const q of [1, -1]) scene.remove(ringT[q]);
  const own = Object.fromEntries(S.players.map((p) => {
    const hat = new THREE.Group(), m = new THREE.Mesh(magG[p.pole], K.mat); m.castShadow = true; hat.add(m); hat.scale.setScalar(0.1); scene.add(hat); const ring = ringT[p.pole].clone(); ring.material = ring.material.clone(); scene.add(ring); const gauge = new THREE.Mesh(new THREE.RingGeometry(0.21, 0.26, 40, 1, Math.PI / 2, -TAU), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.95, depthWrite: false, side: THREE.DoubleSide })); gauge.rotation.x = -Math.PI / 2; gauge.renderOrder = 7; scene.add(gauge);
    const back = new THREE.Group(), bk = K.prop(F, 'Basket'); bk.scale.set(0.46, 0.62, 0.46); back.add(bk); const heap = [[0, 0, 0.3], [0.04, 0.04, 1.6], [-0.035, 0.035, 2.8], [0.03, -0.045, 4.1], [-0.04, -0.03, 5.2], [0, 0.01, 0.9]].map(([x, z, r], i) => { const m = K.prop(F, ['Fish1', 'Fish0', 'Fish2'][(i + p.i) % 3]); m.position.set(x, 0.12 + i * 0.012 + (i === 5 ? 0.06 : 0), z); m.rotation.set(0, r, 1.25); m.scale.setScalar(0.72); m.visible = false; back.add(m); return m; }); back.position.set(-0.2, 0.13, 0); back.rotation.z = 0.12; cats[p.kind].c.root.add(back);
    return [p.kind, { hat, m, ring, gauge, back, heap, k: 0, pole: p.pole, spin: -9, face: p.face, dive: null, src: new THREE.Vector3(), full: -9 }];
  }));
  // ───────── 밀고 당기는 힘: 두 고양이 사이의 화살표가 밀면 바깥으로, 당기면 안으로 흐름 ─────────
  const chev = [['#ffffff', '#c4473f'], ['#fff3b0', '#3a6fc4']].map(([fill, line]) => { const m = K.decal(0.24, 0.3, (c, w, h) => { const go = () => { c.beginPath(); c.moveTo(w * 0.3, h * 0.16); c.lineTo(w * 0.68, h * 0.5); c.lineTo(w * 0.3, h * 0.84); }; c.lineCap = c.lineJoin = 'round'; go(); c.strokeStyle = line; c.lineWidth = w * 0.40; c.stroke(); go(); c.strokeStyle = fill; c.lineWidth = w * 0.23; c.stroke(); }, 300); scene.remove(m); return m; }), arrowG = chev[0].geometry.clone().rotateX(-Math.PI / 2), arrows = Array.from({ length: 60 }, () => { const m = new THREE.Mesh(arrowG, chev[0].material.clone()); m.renderOrder = 8; m.visible = false; scene.add(m); return m; });
  // ───────── 자석 게 ─────────
  const crab = new THREE.Group(), legs = []; { const add = (g, x, y, z, hex) => { const m = K.mesh(g, hex); m.position.set(x, y, z); crab.add(m); return m; }; add(new THREE.SphereGeometry(0.17, 20, 14).scale(1.12, 0.62, 0.86), 0, 0.13, 0, '#ff9e6b'); add(new THREE.SphereGeometry(0.12, 16, 10).scale(1.1, 0.5, 0.8), 0, 0.09, 0.05, '#ffd2a8'); for (const s of [-1, 1]) { add(new THREE.CapsuleGeometry(0.012, 0.06, 4, 8), s * 0.06, 0.25, 0.08, '#ff9e6b'); add(new THREE.SphereGeometry(0.036, 12, 10), s * 0.06, 0.30, 0.085, '#fffaf0'); add(new THREE.SphereGeometry(0.018, 10, 8), s * 0.06, 0.30, 0.113, '#3d2520'); const q = add(new THREE.SphereGeometry(0.075, 14, 10).scale(1.1, 0.8, 0.8), s * 0.25, 0.17, 0.10, '#ff8752'); q.userData.s = s; legs.push(q); for (let i = 0; i < 3; i++) { const l = add(new THREE.CapsuleGeometry(0.017, 0.12, 4, 8), s * (0.19 + i * 0.01), 0.06, 0.03 - i * 0.075, '#ff8752'); l.rotation.z = s * 0.9; l.userData.i = i; l.userData.s = s; legs.push(l); } } crab.visible = false; scene.add(crab); }
  const crabHat = new THREE.Mesh(magG[1], K.mat); crabHat.scale.setScalar(0.1); crabHat.position.set(0, 0.27, -0.03); crabHat.castShadow = true; crab.add(crabHat); const crabRing = ringT[1].clone(); crabRing.material = crabRing.material.clone(); crabRing.scale.setScalar(0.85); crabRing.visible = false; scene.add(crabRing);
  // ───────── 대왕 물고기 ─────────
  const big = K.prop(F, 'Fish2'); big.scale.setScalar(5.2); big.visible = false; scene.add(big); const kRing = K.ring(P.KING_R - 0.06, P.KING_R, '#ffd23f'), kFill = new THREE.Mesh(new THREE.RingGeometry(0, P.KING_R - 0.06, 48, 1, Math.PI / 2, -TAU), new THREE.MeshBasicMaterial({ color: '#ffd23f', transparent: true, opacity: 0.55, depthWrite: false, side: THREE.DoubleSide })), kTag = tagOf(10, 1.25); kFill.rotation.x = -Math.PI / 2; kFill.renderOrder = 4; scene.add(kFill); for (const m of [kRing, kFill, kTag]) m.visible = false; let bigAt = -9, bigTo = null;
  // 밀물 알림: 바깥 둘레를 적시는 물
  const lap = new THREE.Mesh(new THREE.RingGeometry(P.R2, P.R + 0.08, 96), new THREE.MeshBasicMaterial({ color: '#d7fbf4', transparent: true, opacity: 0, depthWrite: false })); lap.rotation.x = -Math.PI / 2; lap.position.y = 0.01; lap.renderOrder = 3; scene.add(lap);
  const pool = [], fishAt = (i) => { while (pool.length <= i) { const m = K.prop(F, ['Fish1', 'Fish0', 'Fish2'][pool.length % 3]); scene.add(m); pool.push(m); } return pool[i]; }, fly = []; let tideWas = -1;
  /** 물고기가 a 에서 b 로 포물선을 그리며 날아감 */
  const toss = (a, b, d = 0.38, s = 1, end = null) => { const m = K.prop(F, ['Fish1', 'Fish0', 'Fish2'][fly.length % 3]); m.scale.setScalar(s); scene.add(m); fly.push({ m, a, b, d, t: 0, end }); };
  const headAt = (p) => W(p.x, p.y, 0.7);
  const dry = [one, ...twos, ...arrows, water, lap, kRing, kFill, kTag, crab, crabRing, ...shoals.flatMap((s) => [s.patch, s.tag]), ...Object.values(own).flatMap((o) => [o.hat, o.ring, o.gauge])];

  function draw(dt) {
    const t = S.t, T = K.t; if (K.asp > 1.15) { const w = lerp(7.15, 6.7, S.tide); K.frame({ w, h: w / 1.778, cy: 0.24 }); } else K.frame({ w: 5.75, h: 6.2, cx: -0.1, pitch: 46, yaw: 90 });      // 세로 휴대폰에서는 곶이 위아래로 가게 돌려 크게
    if (S.tide !== tideWas) { tideWas = S.tide; shape(); water.scale.setScalar(S.IN - 0.01); const r2 = (S.IN + S.MID) / 2 + 0.02; twos.forEach((m, i) => { const a = Math.PI * (0.5 + (i - 1) * 0.68) + Math.PI; m.position.copy(W(Math.cos(a) * r2, Math.sin(a) * r2, 0.014)); }); one.position.set(0, 0.004, 0); shoals.forEach((s) => { s.key = ''; }); }
    const warn = S.tideWarn && S.tide < 1; lap.visible = warn; if (warn) lap.material.opacity = (0.28 + 0.22 * Math.sin(t * 5)) * (1 - S.tide);
    // 물고기 떼
    S.shoals.forEach((s, i) => {
      const o = shoals[i], key = `${s.go > 0}|${s.a.toFixed(2)}|${S.R.toFixed(2)}`; o.patch.visible = o.tag.visible = s.go <= 0; if (key !== o.key && s.go <= 0) { o.key = key; o.patch.geometry.dispose(); o.patch.geometry = new THREE.RingGeometry(S.MID, S.R - 0.01, 24, 1, s.a - P.SHOAL_ARC, P.SHOAL_ARC * 2); const r = S.MID + 0.17; o.tag.position.copy(W(Math.cos(s.a) * r, Math.sin(s.a) * r, 0.02)); }
      o.patch.material.opacity = 0.5 + 0.14 * Math.sin(T * 4 + i);
      o.fish.forEach((f, j) => { const u = (T * 0.42 + f.a + i * 0.13) % 1, b = s.a + (j - 2.5) * 0.105 + 0.05 * Math.sin(T * 0.9 + j), r = S.R + 0.34 + (j % 2) * 0.17 + 0.05 * Math.sin(T * 1.3 + j * 2), jump = u < 0.3 ? Math.sin(u / 0.3 * Math.PI) : 0, v = u < 0.3 ? Math.cos(u / 0.3 * Math.PI) : 0, dir = s.a + (j % 2 ? 1 : -1) * Math.PI / 2; f.m.position.copy(W(Math.cos(b) * r, Math.sin(b) * r, SEA - 0.05 + jump * 0.4)); f.m.rotation.set(0, dir, v * 0.95); const up = u < 0.3; if (up !== f.up) { f.up = up; if (dt) K.bits.add(W(Math.cos(b) * r, Math.sin(b) * r, SEA + 0.03), 5, { c: '#ffffff', v: 0.35, up: 0.7, s: 0.022, d: 0.4 }); } });
    });
    // 고양이
    for (const p of S.players) {
      const o = own[p.kind], c = cats[p.kind]; let h = p.off > 0 ? 0 : -0.06 * smooth((S.IN - hyp(p.x, p.y)) / 0.16), x = p.x, y = p.y, mix = null, face = p.face, show = true;
      if (p.off > 0) {      // 바다로 떨어짐: 밀려나던 쪽으로 날아 풍덩, 뒤에 하늘에서 내려옴
        const D = o.dive, u = D ? T - D.t : 9; if (D && u < 0.62) { x = D.x + D.vx * u; y = D.y + D.vy * u; h = 0.55 * u - 2.9 * u * u; mix = [['Hit_Knockback', 0.3, 1]]; if (h < SEA - 0.1 && !D.wet) { D.wet = true; K.splash(x, y, 0.75); K.bits.add(W(x, y, SEA), 14, { v: 1.1, up: 2.1, s: 0.04, d: 0.7 }); } } else { show = p.off < 0.4; x = y = 0; if (show) { h = 2.4 * (p.off / 0.4) ** 2 + 0.05; mix = [['Jump_Loop', 0.4, 1]]; } }
      } else o.dive = null;
      // 낚기: 가까운 물을 보고 앞발로 휘저음
      const near = p.off <= 0 && p.zone > 0, fishing = near && p.still > 0 && (p.still > 0.14 || o.k > 0.4); o.k += ((fishing ? 1 : 0) - o.k) * Math.min(1, dt * (fishing ? 9 : 14)); const r = hyp(x, y), at = Math.atan2(y, x), on = S.capes.find((a) => { const u = x * Math.cos(a) + y * Math.sin(a), v = -x * Math.sin(a) + y * Math.cos(a); return u > S.R - 0.2 && Math.abs(v) < P.CAPE_W + 0.05; }), rc = rcOf(at), out = on ?? at, sr = p.zone === 1 ? Math.max(0.12, r - 0.3) : on == null && r < S.MID ? rc : on != null ? P.CAPE + 0.22 : S.R + 0.24;
      if (near) { const far = p.zone === 1 && r < 0.2; if (fishing) face = p.zone === 1 ? (r < 0.2 ? p.face : at + Math.PI) : on == null && r < S.MID ? (r < rc ? at : at + Math.PI) : out; o.src.copy(far ? W(x + Math.cos(face) * 0.3, y + Math.sin(face) * 0.3, -0.03) : W(Math.cos(out) * sr, Math.sin(out) * sr, p.zone === 1 || (on == null && r < S.MID) ? -0.03 : SEA)); }
      if (fishing) { if (dt && Math.random() < dt * 9 * o.k) K.bits.add(W(x + Math.cos(face) * 0.27, y + Math.sin(face) * 0.27, 0.04), 1, { c: '#e9fffb', v: 0.4, up: 0.9, s: 0.02, d: 0.35 }); }
      o.face += turn(o.face, face) * Math.min(1, dt * 12);
      if (!mix) mix = p.shove > 0.75 ? [['Swim_Idle_Loop', T * 3, 1]] : o.k > 0.3 ? [['Scoop', p.fish, o.k], ['Idle_Loop', T + p.i, 1 - o.k]] : null; c.g.visible = show; K.pose(p.kind, x, y, h, o.face, dt, mix); c.g.userData.wet = p.off > 0;
      const safe = p.safe > 0 && p.off <= 0; if (safe && Math.sin(T * 26) > 0.35) c.g.visible = false;
      // 자석 모자: 뒤집으면 휘리릭 돌며 색이 바뀜
      if (o.pole !== p.pole) { o.pole = p.pole; o.spin = T; o.m.geometry = magG[p.pole]; o.ring.material.map = ringT[p.pole].material.map; }
      const sp = clamp01((T - o.spin) / 0.32); o.hat.visible = o.ring.visible = show && p.off <= 0; o.hat.position.copy(W(x, y, h + SIZE * 1.0 + 0.03 + (c.doll.lift?.() || 0) * 0.6)); o.hat.rotation.set(0, (1 - (1 - (1 - sp) ** 3)) * TAU, 0); o.hat.scale.setScalar(0.095 * (1 + 0.9 * Math.sin(sp * Math.PI)) * (p.safe > 0 ? 0.55 : 1)); o.ring.position.copy(W(x, y, h + 0.011)); o.ring.scale.setScalar(1 + 0.35 * Math.sin(sp * Math.PI)); o.ring.material.opacity = p.safe > 0 ? 0.3 : 0.95;
      // 바구니: 점수만큼 쌓이고, 담길 때마다 출렁
      o.back.visible = p.off <= 0 || p.off < 0.4; const jig = clamp01(1 - (T - o.full) / 0.35); o.back.scale.set(1 + 0.18 * jig * Math.sin(jig * 9), 1 - 0.2 * jig * Math.sin(jig * 9), 1 + 0.18 * jig * Math.sin(jig * 9)); const have = p.score <= 0 ? 0 : Math.min(6, 1 + Math.floor(p.score / 28)); o.heap.forEach((m, i) => { m.visible = i < have; });
      const g = o.gauge; g.visible = near; if (g.visible) { g.position.copy(W(x, y, h + 0.02)); g.geometry.setDrawRange(0, Math.round(clamp01(p.fish / P.FISH_T) * 40) * 6); }
    }
    // 밀고 당기는 화살표
    let n = 0; const L = S.players.filter((p) => p.off <= 0 && p.safe <= 0).map((p) => ({ x: p.x, y: p.y, pole: p.pole, R: P.RANGE })); if (S.crab) L.push({ x: S.crab.x, y: S.crab.y, pole: S.crab.pole, R: P.CRAB_RANGE }); for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) { const a = L[i], b = L[j], d = hyp(b.x - a.x, b.y - a.y), R = Math.min(a.R, b.R); if (d > R || d < 0.2) continue; const u = 1 - d / R, same = a.pole === b.pole, mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2; for (const q of [a, b]) for (let e = 0; e < 2 && n < arrows.length; e++) { const f = (T * (1.3 + 2 * u) + e / 2) % 1, w = same ? f : 1 - f, m = arrows[n++], to = Math.atan2(q.y - my, q.x - mx), s = 0.6 + u * 0.75; m.visible = true; m.position.copy(W(lerp(mx, q.x, 0.12 + w * 0.6), lerp(my, q.y, 0.12 + w * 0.6), 0.03)); m.rotation.y = same ? to : to + Math.PI; m.scale.set(s, 1, s); m.material.opacity = Math.min(1, Math.sin(f * Math.PI) * (0.55 + 0.9 * u)); m.material.map = chev[same ? 0 : 1].material.map; } } for (; n < arrows.length; n++) arrows[n].visible = false;
    // 게
    crab.visible = crabRing.visible = !!S.crab; if (S.crab) { const c = S.crab, u = clamp01((t - c.born) / 0.5), a = Math.atan2(c.y, c.x), idle = c.next - t < 0.5; crab.position.copy(W(c.x, c.y, 0.5 * Math.sin(u * Math.PI) - 0.06 * smooth((S.IN - c.r) / 0.16) + 0.012 * Math.abs(Math.sin(T * 14)) * (idle ? 0 : 1))); crab.rotation.y = -Math.PI / 2 + a + Math.PI; crab.scale.setScalar(0.4 + 0.6 * u + (idle ? 0.06 * Math.sin(T * 40) : 0)); crabHat.geometry = magG[c.pole]; crabRing.material.map = ringT[c.pole].material.map; crabRing.position.copy(W(c.x, c.y, 0.012)); for (const l of legs) if (l.userData.i != null) l.rotation.z = l.userData.s * (0.9 + (idle ? 0 : 0.35 * Math.sin(T * 22 + l.userData.i * 2.1 + l.userData.s))); else l.rotation.z = l.userData.s * 0.25 * Math.sin(T * 6); }
    // 쏟아진 물고기: 팔딱거림
    S.spills.forEach((s, i) => { const m = fishAt(i), u = clamp01((t - s.t) / 0.45), left = P.SPILL_LIFE - (t - s.t); m.visible = left > 2 || Math.sin(T * 22) > -0.2; const x = lerp(s.ox, s.x, u), y = lerp(s.oy, s.y, u), hop = u < 1 ? 0 : Math.max(0, Math.sin(T * 9 + i * 1.7)) * 0.07; m.position.copy(W(x, y, 0.03 + 0.7 * Math.sin(u * Math.PI) + hop)); m.rotation.set(Math.PI / 2 * u, i * 2.1, 0.35 * Math.sin(T * 13 + i)); m.scale.setScalar(1.05 + Math.min(0.9, s.v * 0.045)); }); for (let i = S.spills.length; i < pool.length; i++) pool[i].visible = false;
    for (let i = fly.length - 1; i >= 0; i--) { const f = fly[i]; f.t += dt; const u = clamp01(f.t / f.d); f.m.position.copy(f.a).lerp(f.b, u); f.m.position.y += Math.sin(u * Math.PI) * 0.55; f.m.rotation.set(0, Math.atan2(-(f.b.z - f.a.z), f.b.x - f.a.x), 1.1 - 2.2 * u); if (u >= 1) { scene.remove(f.m); fly.splice(i, 1); f.end?.(); } }
    // 대왕 물고기
    const Q = S.king, on = !!Q && !Q.done; kRing.visible = kFill.visible = kTag.visible = on; if (Q) { if (on) { for (const [m, h] of [[kRing, 0.016], [kFill, 0.014], [kTag, 0.022]]) m.position.copy(W(Q.x, Q.y, h)); kFill.geometry.setDrawRange(0, Math.round(clamp01(Q.hold / P.KING_HOLD) * 48) * 6); kFill.material.color.set(Q.n > 1 ? '#b9b3a6' : Q.who ? K.LOOK[Q.who].color : '#ffd23f'); kRing.material.color.set(Q.n > 1 ? '#f2544b' : '#ffd23f'); kRing.scale.setScalar(1 + 0.04 * Math.sin(T * 8)); }
      const a = Q.a, u = ((T - bigAt) / 2.4) % 1, ju = clamp01(u / 0.42), r = S.R + 0.95; if (bigTo) { bigTo.t += dt; const w = clamp01(bigTo.t / 0.55); big.position.copy(bigTo.a).lerp(bigTo.b, w); big.position.y += 1.1 * Math.sin(w * Math.PI); big.scale.setScalar(5.2 * (1 - 0.85 * w)); big.rotation.set(0, a, 0.8 - 1.6 * w); big.visible = w < 1; } else { big.visible = true; const v = u < 0.42 ? Math.sin(ju * Math.PI) : 0; big.position.copy(W(Math.cos(a) * r + Math.cos(a + 1.57) * (ju - 0.5) * 0.9, Math.sin(a) * r + Math.sin(a + 1.57) * (ju - 0.5) * 0.9, SEA - 0.72 + v * 1.25)); big.rotation.set(0, a + Math.PI / 2, u < 0.42 ? Math.cos(ju * Math.PI) * 0.8 : 0); if (dt && u < 0.03 && !big.userData.s) { big.userData.s = 1; K.splash(Math.cos(a) * r, Math.sin(a) * r, 0.9); } if (u > 0.5) big.userData.s = 0; } }
    K.upright([one, ...twos, ...capeTags, kTag, crabRing, ...shoals.map((s) => s.tag), ...Object.values(own).map((o) => o.ring)]); K.dry(dry);
  }
  // 말판의 시연 장면(mini-scenes.js): 첫 고양이가 주인공
  const me = S.players[0], foe = S.players[1], polar = (p, a, r, pole, face = a) => Object.assign(p, { x: Math.cos(a) * r, y: Math.sin(a) * r, wx: 0, wy: 0, ex: 0, ey: 0, face, pole, flipT: -9, fish: 0, still: 0, off: 0, safe: 0, edge: 0 }), SPOT = -0.95; let t0 = 0;
  const stage = (A = SPOT) => { Object.assign(S, { t: 1, tide: 0, R: P.R, IN: P.IN, MID: P.MID, tideWarn: false, crab: null, king: null }); S.spills.length = 0; S.shoals.forEach((s, i) => { Object.assign(s, { a: A + i * Math.PI, from: A, to: A, go: 0, next: 99 }); }); polar(me, A, 2.1, 1); polar(foe, A + 2.2, 1.5, -1); polar(S.players[2], A + 3.6, 1.5, 1); polar(S.players[3], A - 1.5, 1.5, -1); me.score = 3; foe.score = 12; t0 = S.t; return A; };
  const scenes = (on) => [
    { s: '물고기 떼 앞에 서 있으면 많이 낚여요', set: () => stage(), see: (e) => e.type === 'catch' && e.who === me.kind && on(() => headAt(me)), input: only(me.kind) },
    { s: '버튼을 누르면 극이 바뀌어요. 같은 극은 밀어내요', set: () => { const A = stage(); polar(me, A, 1.35, -1); polar(foe, A, 1.95, 1); }, see: (e) => e.type === 'burst' && on(() => headAt(foe)), input: only(me.kind, () => ({ act: S.t - t0 > 0.7 })) },
    { s: '바다에 빠지면 물고기 절반을 쏟아요', set: () => { const A = stage(); polar(me, A, 1.75, -1); polar(foe, A, 2.3, 1); foe.score = 14; }, see: (e) => e.type === 'fall' && on(W(Math.cos(SPOT) * 2.1, Math.sin(SPOT) * 2.1, 0.1)), input: only(me.kind, () => ({ act: S.t - t0 > 0.6 })) },
    { s: '좁은 바위 끝은 점수가 가장 높아요', set: () => { stage(); polar(me, S.capes[0], P.CAPE - 0.3, 1); }, see: (e) => e.type === 'catch' && e.v === 6 && on(() => headAt(me)), input: only(me.kind) },
    { s: '밀물이 들어오면 섬이 작아져요', set: () => { stage(); polar(me, 0.9, 1.0, 1); polar(foe, 2.6, 1.0, -1); S.t = P.TIDE_T - 0.6; S.tideWarn = true; }, now: () => S.tide >= 1 && (() => [0.5, 0.5]), input: only(me.kind) },
  ];
  return {
    scenes, draw, hud: (p) => ({ num: p.score, alive: p.off <= 0, hidden: p.off > 0.35 }), over: () => 0.2,
    on(e) {
      const p = e.who && S.players.find((q) => q.kind === e.who);
      if (e.type === 'crab') K.tip('crab', 'magnet', '자석 게도 고양이를 밀고 당겨요', '#e8604a'); if (e.type === 'tideWarn') K.tip('tide', 'wave', '곧 바깥쪽이 물에 잠겨요', '#3f8fc4'); if (e.type === 'king') K.tip('king', 'fish', '대왕 물고기 앞에 혼자 3초 서면 10점', '#f0a81e');
      if (e.type === 'catch') { const o = own[e.who], to = W(p.x - Math.cos(o.face) * 0.2, p.y - Math.sin(o.face) * 0.2, 0.3); K.bits.add(o.src, 5, { c: '#ffffff', v: 0.5, up: 1.1, s: 0.026, d: 0.4 }); toss(o.src.clone(), to, 0.4, 0.6 + e.v * 0.12, () => { o.full = K.t; K.pop(headAt(p), `+${e.v}${K.icon('fish')}`, e.v >= 4 ? '#ffe27a' : '#fff'); }); if (e.v >= 4) K.feel(e.who, 'joy', 0.9); }
      if (e.type === 'flip') { K.fx.line(headAt(p), new THREE.Vector3(0, 1, 0), 0.35, 0.6, { c: POLE[e.pole], w: 0.03 }); K.bits.add(headAt(p), 6, { c: POLE[e.pole], v: 0.6, up: 0.9, s: 0.026, d: 0.4 }); K.buzz(e.who, 15); }
      if (e.type === 'burst') { const f = (n) => S.players.find((v) => v.kind === n), q = f(e.b), o = f(e.a), a0 = Math.atan2(q.y - o.y, q.x - o.x), k = 0.5 + 0.7 * e.k; K.fx.impact(W(e.x, e.y, 0.35), 0.6, k); K.dash(e.b, { dir: a0, k, wind: 0.03 }); K.dash(e.a, { dir: a0 + Math.PI, k: k * 0.7, wind: 0.03 }); K.bits.add(W(e.x, e.y, 0.2), 8, { c: '#fff3b0', v: 1.5, up: 0.8, s: 0.04, d: 0.42, star: true }); if (e.k > 0.4) { K.impact('weak', { to: e.b, by: e.a, dir: a0 }); K.feel(e.b, 'wow', 0.8); K.feel(e.a, 'glare', 0.6); } }
      if (e.type === 'fall') { const c = K.cats[e.who], a = Math.atan2(e.y, e.x); own[e.who].dive = { t: K.t, x: e.x, y: e.y, vx: Math.cos(a) * 1.5, vy: Math.sin(a) * 1.5 }; K.feel(e.who, 'wow', 1, true); K.buzz(e.who, 180); if (e.by) K.feel(e.by, 'smug', 1.6); if (e.lost) K.pop(W(e.x, e.y, 0.9), `-${e.lost}${K.icon('fish')}`, '#ffb3a8'); c.sp = 0; }
      if (e.type === 'pick') { K.pop(headAt(p), `+${e.v}${K.icon('fish')}`, '#ffe27a'); K.bits.add(headAt(p), 5, { c: '#bfe9ff', v: 0.5, up: 0.8, s: 0.025, d: 0.4 }); K.buzz(e.who, 25); }
      if (e.type === 'crab') K.bits.add(W(e.x, e.y, 0.1), 12, { c: '#f8e6bd', v: 0.9, up: 1.2, s: 0.045 });
      if (e.type === 'king') bigAt = K.t; if (e.type === 'kingGot') { bigTo = { t: 0, a: big.position.clone(), b: headAt(p) }; K.pop(W(e.x, e.y, 1.1), `+${e.v}${K.icon('fish')}`, '#ffd23f'); K.shake(1.2); K.feel(e.who, 'joy', 2.4); K.bits.add(W(e.x, e.y, 0.3), 18, { c: '#ffd23f', v: 1.4, up: 2, s: 0.05, d: 0.8, star: true }); K.buzz(e.who, 120); }
      if (e.type === 'back') { K.dash(e.who, { k: 0.8, wind: 0 }); K.bits.add(W(e.x, e.y, 0.05), 10, { c: '#ffffff', v: 0.8, up: 0.9, s: 0.04, d: 0.5 }); }
    },
  };
}
export const runPullGame = (o) => runMini(o, { game: 'pull', size: SIZE, crowd: 1.9, rules: createPull, bot: pullBot, build, buttons: (p, S) => [{ mode: 'flip', i: 'magnet', pole: p.pole, left: Math.max(0, p.flipT + P.FLIP_CD - S.t), of: P.FLIP_CD }] });
