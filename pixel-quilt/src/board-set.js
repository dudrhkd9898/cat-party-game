// 섬 말판의 움직이는 물건(2026-12-23): 둥근 발판(밟으면 눌림, 낮은데 비싸면 벽 속으로 들어가거나 땅에서 솟음), 매듭 밧줄(높은데 쌈), 접이식 다리(먼데 쌈), 이정표, 갈림길 구름, 숨은 오이.
// 규칙은 game/island-rules.js(how = 'trap' | 'gift'), 고양이 동작은 board-scene.js. 여기 있는 모습은 모두 "시각 → 모습"이라 언제 멈춰도 같은 그림.
import * as THREE from 'three';
import { createFoothold, pressAt, pullAt, pushAt, lowerAt } from './foothold.js';
import { createSign } from './sign-post.js';
import { createClouds } from './cloud.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), cl = (x) => Math.min(1, Math.max(0, x)), ss = (u) => { u = cl(u); return u * u * (3 - 2 * u); };
const back = (u) => 1 + 2.2 * (u - 1) ** 3 + 1.2 * (u - 1) ** 2;      // 지나쳤다가 돌아오는 곡선
const rnd = (seed) => { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const SIZE = { 1: 'Wide', 2: 'Small', 3: 'Peg' };      // 발판 모양은 높이·거리(낮고 가까움 ~ 높고 멂)를 따름. 물건이 놓인 칸은 넓은 판
const SEG = 0.2, FOLD = 0.34;                           // 밧줄 한 마디 · 다리 한 마디(m)
export const DROP_T = 0.6, UNFOLD_T = 0.75, HEAR = 0.45;  // 밧줄이 풀리는 시간 · 다리가 펴지는 시간 · 발판이 들어가거나 솟는 시간

/** look = createIslandLook, terrain = 지형 물체들, geo = loadFootholds(), signGeo = loadSign(), data = 배치 JSON */
export function createSet({ scene, look, terrain, rock = terrain, water = [], high, geo, signGeo, cloudGeo, pal, data, route }) {
  const mats = {}, mat = (c) => (mats[c] ||= look.plainMaterial(c, { vertexColors: true })), ray = new THREE.Raycaster(), F = {}, stands = {}, R = rnd(77 + data.layout * 13 + (data.luck === 'R' ? 7 : 0)), M = new THREE.Matrix4(), v1 = V(), v2 = V();
  const mesh = (g, m = mat('#ffffff')) => { const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; return o; };
  let t = 0;

  // ───────── 발판 ─────────
  /** buildBoard 가 발판 칸마다 부름. w = 벽 {p, n} 또는 null(땅), gy = 땅 높이(n.lift = 얕은 개울 위라 조금 높인 칸). 반환 = 고양이가 서는 자리 */
  function step(n, w, gy) {
    const kind = n.special || 'plain', f = createFoothold(geo, mat, { size: n.special ? 'Wide' : SIZE[n.cost] || 'Small', kind, ground: !w }), g = f.group;
    if (w) {   // 벽이 울퉁불퉁해도 등판이 묻히지 않게 양옆 벽 가운데 가장 튀어나온 곳에 맞춤
      const side = V(w.n.z, 0, -w.n.x); let out = 0, seen = [0, 0];
      [-0.22, 0.22].forEach((s, i) => { ray.set(w.p.clone().addScaledVector(side, s).addScaledVector(w.n, 0.8).add(V(0, -0.08, 0)), w.n.clone().negate()); ray.far = 1.6; const h = ray.intersectObjects(rock, true)[0]; seen[i] = h ? 0.8 - h.distance : 0; });
      out = Math.min(0.25, Math.max(0, ...seen)); g.position.copy(w.p).addScaledVector(w.n, out - 0.02); g.rotation.y = Math.atan2(w.n.x, w.n.z) - Math.atan2(cl((seen[1] - seen[0]) / 2 + 0.5) - 0.5, 0.44) * 0.5;
    } else {      // 얕은 물 위(n.lift)면 윗면이 물에서 12cm 올라오게
      let up = 0; if (n.lift) { ray.set(V(n.pos[0], gy + 3, -n.pos[1]), V(0, -1, 0)); ray.far = 4; const h = ray.intersectObjects(water, true)[0]; up = h ? Math.max(0, h.point.y + 0.12 - gy - f.ground) : 0; }
      g.position.set(n.pos[0], gy + f.ground - 0.01 + up, -n.pos[1]); g.rotation.y = R() * 0.5 - 0.25; }
    g.updateMatrixWorld(true); scene.add(g); F[n.id] = { f, wall: !!w, cost: n.cost, pull0: -99, push0: -98, press0: -99, off0: -99, load: 0, busy: 0, take0: -99, taken: false, kind };
    return (stands[n.id] = g.localToWorld(V(f.x, 0, f.stand)));
  }
  /** 쉼터 선반: 둥근 나무 마루(1.2 × 0.75m) + 발바닥 방석. 서는 높이 0.13 */
  const decks = [];
  function shelf(pos, yaw) {
    decks.push([pos, yaw]);
    const g = new THREE.Group(), base = mesh(geo.PadBase), paw = mesh(geo.GPaw); base.scale.set(2.2, 1.5, 1.62); base.position.y = 0.04; paw.scale.set(0.8, 0.55, 0.8); paw.position.set(0.36, 0.13 + 0.133 * 0.55, 0.02); g.add(base, paw);
    for (const x of [-0.42, 0.42]) { const leg = mesh(geo.GPawStump); leg.scale.set(0.5, 0.8, 0.5); leg.position.set(x, -0.13, 0); g.add(leg); } g.position.copy(pos); g.rotation.y = yaw; scene.add(g);
  }
  const live = (o, s) => { o.busy = Math.max(o.busy, t + s); };
  function poseFoot(o) {
    const s = t - o.press0, pull = o.push0 < o.pull0 ? pullAt(t - o.pull0) : o.wall ? pushAt(t - o.push0) : lowerAt(t - o.push0), on = o.load ? 0.16 * cl(s / 0.1) + pressAt(s) * 0.85 : pressAt(t - o.off0) * -0.5;
    o.f.pose({ pull: o.push0 < -90 && o.pull0 < -90 ? 0 : pull, press: on, take: o.taken ? Math.min(2, t - o.take0) : -1 }); if (o.taken && o.f.item && t - o.take0 > 0.95) o.f.item.visible = false;
  }
  /** 고양이가 섬(on) / 떠남 */
  function load(id, on) { const o = F[id]; if (!o) return; if (on) { o.load++; o.press0 = t; } else if (o.load) { o.load--; if (!o.load) o.off0 = t; } live(o, 1.4); }
  const sink = (id) => { const o = F[id]; o.pull0 = t; live(o, 1e6); }, out = (id) => { const o = F[id]; o.push0 = t; o.busy = t + 2; };
  /** 지금 서는 자리가 원래보다 얼마나 위인지(눌림·솟음) */
  const lift = (id) => { const o = F[id]; return o ? o.f.top(o.f.stand) : 0; };
  /** 매달리는 자리(고양이 손): 들어갔으면 남은 끝, 아니면 판 앞 끝 */
  const edge = (id, pulled) => { const { f, wall } = F[id]; return f.group.localToWorld(V(f.x, f.grab + (wall ? 0 : f.top(0)), pulled || !wall ? f.edge : f.reach)); };
  /** 옆 끝(2026-12-25, 매달리기): d = -1 왼쪽 · 1 오른쪽. {p 두 손의 가운데, u 두 손이 벌어지는 쪽(벽 → 앞), n 발판 앞쪽}. 몸이 흔들릴 자리에 땅이 있으면 null. low = 다리만 늘어뜨릴 때(배로 걸침) */
  const SIDE = { Wide: [0.296, 0.30], Small: [0.205, 0.235], Peg: [0.085, 0.33] };
  function side(id, d, low = false) {
    const { f } = F[id], [w, z] = SIDE[f.size], q = f.ground ? 0.03 : z, y = f.top(0), at = (a, h, b) => f.group.localToWorld(V(d * a, y - h, b));
    for (const s of low ? [0] : [-0.3, 0, 0.45]) for (const [h, b] of low ? [[0.16, 0.1]] : [[0.58, 0.03], [0.35, 0.09]]) { const p = at(w + 0.02 - Math.sin(s) * h, Math.cos(s) * h, q - b); if (high(p.x, p.z) > p.y) return null; }
    return { p: at(w, 0, q), n: V(0, 0, 1).transformDirection(f.group.matrixWorld) };
  }
  /** 쉼터 선반의 앞 끝: q = 고양이가 서는 자리. {p, n 앞쪽} */
  /** 땅 발판·쉼터에서 (dx, dz) 쪽으로 뛰어올 때 먼저 닿는 끝: {p 끝의 윗면, n 바깥쪽}. 땅 발판이 아니면 null(왕좌 앞) */
  function rim(id, q, dx, dz) {
    const o = F[id], g = o ? null : route.nodes[id].kind === 'shelf' && decks.reduce((a, b) => (b[0].distanceTo(q) < a[0].distanceTo(q) ? b : a)); if (!o && !g) return null;
    const yaw = o ? o.f.group.rotation.y : g[1], c = Math.cos(yaw), s = Math.sin(yaw), lx = dx * c - dz * s, lz = dx * s + dz * c, [w, z] = o ? { Wide: [0.296, 0.17], Small: [0.2, 0.15], Peg: [0.15, 0.15] }[o.f.size] : [0.58, 0.36], sideways = Math.abs(lx) > Math.abs(lz) || (g && lz > 0);
    const at = sideways ? V(-Math.sign(lx || 1) * w, 0, o?.f.item && lx < 0 ? 0.09 : 0) : V(o ? o.f.x : 0, 0, -Math.sign(lz) * z), n = sideways ? V(-Math.sign(lx || 1), 0, 0) : V(0, 0, -Math.sign(lz)); at.y = o ? o.f.top(0) : 0.14; const M4 = new THREE.Matrix4().makeRotationY(yaw);
    return { p: at.applyMatrix4(M4).add(o ? o.f.group.position : g[0]), n: n.applyMatrix4(M4) };
  }
  function deckEdge(q) { const [pos, yaw] = decks.reduce((a, b) => (b[0].distanceTo(q) < a[0].distanceTo(q) ? b : a)), n = V(Math.sin(yaw), 0, Math.cos(yaw)); return { p: pos.clone().addScaledVector(n, 0.36).add(V(0, 0.14, 0)), n }; }
  const top = (id) => { const { f } = F[id]; return f.group.localToWorld(V(f.x, f.top(f.stand), f.stand)); };

  // ───────── 높은데 쌈 = 매듭 밧줄, 먼데 쌈 = 접이식 다리 (한 번 나오면 판이 끝날 때까지 남음) ─────────
  const gifts = {};
  function gift(id, from) {
    if (gifts[id]) return gifts[id]; const o = F[id], a = stands[from], b = stands[id]; if (!o || !a) return null;
    return (gifts[id] = o.wall && b.y - a.y > 0.8 ? rope(o, b.y - a.y) : span(a, b));
  }
  function rope(o, dy) {
    const { f } = o, tip = f.group.localToWorld(V(f.x + 0.12, 0.02, f.reach + 0.015)); ray.set(tip.clone().add(V(0, -0.1, 0)), V(0, -1, 0)); ray.far = dy + 0.4; const h = ray.intersectObjects(terrain, true)[0];
    const len = Math.max(0.6, Math.min(dy + 0.05, h ? h.distance + 0.05 : 9)), n = Math.max(3, Math.round(len / SEG)), k = len / (n * SEG), g = new THREE.Group(), segs = Array.from({ length: n }, () => { const m = mesh(geo.RopeSeg); m.scale.y = k; g.add(m); return m; }), nrm = V(0, 0, 1).transformDirection(f.group.matrixWorld); scene.add(g);
    const G = { type: 'rope', t0: t, busy: t + 2.6, tip, len, hold: null, at: (s) => { const u = cl((t - G.t0) / DROP_T), sw = Math.exp(-2.4 * Math.max(0, t - G.t0 - DROP_T * 0.8)) * Math.sin((t - G.t0) * 9) * 0.22 * u, w = s / len; return v1.copy(tip).add(v2.set(sw * w * w, -s, 0)).addScaledVector(nrm, 0.05 + 0.10 * w * w * Math.sin(u * 3.14)).clone(); }, draw() {
      const u = cl((t - G.t0) / DROP_T), e = u < 0.75 ? (u / 0.75) ** 1.7 : 1 + 0.05 * Math.sin((u - 0.75) / 0.25 * Math.PI) ; let a = G.at(0);
      segs.forEach((m, i) => { const b = G.at(Math.min(e, 1) * (i + 1) * k * SEG); m.position.copy(a); m.quaternion.setFromUnitVectors(v2.set(0, -1, 0), v1.copy(b).sub(a).normalize()); m.scale.y = Math.max(0.05, b.distanceTo(a) / SEG); a = b; });
    } }; return G;
  }
  function span(a, b) {
    const A = a.clone().add(V(0, 0.01, 0)), Bq = b.clone().add(V(0, 0.01, 0)), d = Bq.clone().sub(A), L = Math.hypot(d.x, d.z) || 0.1, K = 32;
    // 가는 길: 두 발판을 잇는 곧은 길에서, 땅이 솟은 곳만 넘을 만큼 들어 올림(들어 올린 높이들의 바깥 껍질 → 고르게 폄)
    const need = Array.from({ length: K + 1 }, (_, i) => { const u = i / K, y = high(A.x + d.x * u, A.z + d.z * u); return i === 0 || i === K || y < -2 ? 0 : Math.max(0.02 * Math.sin(Math.PI * u), Math.min(2, y + 0.09 - (A.y + d.y * u))); }), hull = [0];
    for (let i = 1; i <= K; i++) { while (hull.length > 1) { const [p, q] = hull.slice(-2); if ((need[q] - need[p]) * (i - p) <= (need[i] - need[p]) * (q - p)) hull.pop(); else break; } hull.push(i); }
    let H = need.map((_, i) => { const j = Math.max(1, hull.findIndex((h) => h >= i)), p = hull[j - 1], q = hull[j]; return need[p] + (need[q] - need[p]) * (i - p) / (q - p); }); for (let k = 0; k < 5; k++) H = H.map((h, i) => (i === 0 || i === K ? 0 : (H[i - 1] + h * 2 + H[i + 1]) / 4));
    const at = (u) => { const k = Math.min(K - 1e-6, Math.max(0, u * K)), i = Math.floor(k); return V(A.x + d.x * u, A.y + d.y * u + H[i] + (H[i + 1] - H[i]) * (k - i), A.z + d.z * u); }, n = Math.max(3, Math.round(Math.hypot(L, d.y) / FOLD)), g = new THREE.Group(), yaw = Math.atan2(-d.z, d.x), segs = Array.from({ length: n }, () => { const m = mesh(geo.Fold); g.add(m); return m; }); scene.add(g);
    const G = { type: 'span', t0: t, busy: t + 1.6, at, len: L, draw() {      // 닿을 발판 밑에 지그재그로 접혀 있다가 건너올 쪽으로 쭉 펴짐
      const u = cl((t - G.t0) / UNFOLD_T), e = Math.max(0.04, u < 1 ? back(u) : 1), h = 0.5 * FOLD * Math.sqrt(Math.max(0, 1 - Math.min(1, e) ** 2)), J = (i) => { const p = at(1 - i / n * Math.min(e, 1)); p.y += (i % 2 ? -h : h) - h; return p; };
      let p = J(0); segs.forEach((m, i) => { const q = J(i + 1); v1.copy(q).sub(p); const l = v1.length(); m.position.copy(p).addScaledVector(v1, 0.5); m.rotation.set(0, yaw, Math.atan2(-v1.y * Math.sign(1), Math.hypot(v1.x, v1.z)), 'YXZ'); m.scale.set(l / FOLD, 1, 1); p = q; });
    } }; return G;
  }

  // ───────── 이정표 ─────────
  let signs = [];
  function plant(spots) {
    const m = mat('#ffffff');
    signs = route.forks.map((fk) => {
      const s = createSign(signGeo, m, { phase: fk.i * 0.63 }), X = fk.ways.map((w) => stands[w.cells[0]].x), big = fk.i === 0, at = spots[fk.at]; s.group.scale.setScalar(big ? 0.95 : 0.6);
      if (big) { const p = stands[fk.at].clone().add(V(0.15, 0, -0.95)); p.y = high(p.x, p.z); s.group.position.copy(p); }
      else { const q = [-0.52, 0.52].map((x) => V(x, 0.1, 0.02).applyAxisAngle(V(0, 1, 0), at.yaw).add(at.pos)), far = (p) => Math.min(...fk.ways.map((w) => p.distanceTo(stands[w.cells[0]]))); s.group.position.copy(far(q[0]) > far(q[1]) ? q[0] : q[1]); }
      scene.add(s.group); const safe = fk.ways.findIndex((w) => w.type === 'luck'); return { s, i: fk.i, side: X[safe] < X[1 - safe] ? 'L' : 'R' };
    });
  }
  /** S.signs(누가 지나가서 드러난 갈림길) */
  const setSigns = (map) => { for (const o of signs) if (map.has(o.i) && !o.s.shown) o.s.reveal(o.side, t); };

  // ───────── 갈림길 구름: 갈래마다 큰 덩어리로 넓게 덮고, 고양이가 뛰어든 칸 둘레만 걷힘 ─────────
  const puffs = [], groups = {}, hidden = new Set(); let cloud = null;
  /** 구름 속 발판은 그리지 않다가, 걷히면 톡 나타남 */
  /** 섬의 얼굴(눈 둘, 코와 볼)을 구름이 덮지 않게: 앞에서 보아 그 자리까지 남은 거리(m). 자리는 tools/board/make_land.py 와 같음 */
  const FACE = [[-3.45, 17.55, 1.3], [3.45, 17.55, 1.3], [-1.22, 15.75, 1.4], [1.22, 15.75, 1.4], [0, 16.9, 1.0]], face = (p) => (p.y < 13 || p.z > -10 ? 9 : Math.min(...FACE.map(([x, y, r]) => Math.hypot(p.x - x, p.y - y) - r)));
  const veil = (id, on) => { const o = F[id]; if (o) { o.f.group.visible = !!on; o.show0 = on ? t : null; o.f.group.scale.setScalar(on ? 0.01 : 1); } };
  function brew(fog) {
    for (const id of fog) { hidden.add(id); veil(id, 0); } const open = data.nodes.filter((n) => stands[n.id] && !fog.has(n.id)).map((n) => stands[n.id].clone().add(V(0, 0.2, 0))).concat(data.links.filter(([a, b]) => !fog.has(a) && !fog.has(b) && stands[a] && stands[b]).map(([a, b]) => stands[a].clone().lerp(stands[b], 0.5)), signs.flatMap((o) => [0.4, 1.0].map((k) => o.s.group.position.clone().add(V(0, 1.75 * k * o.s.group.scale.y, 0))))), out = (p, r) => { for (let i = 0; i < 24 && high(p.x, p.z) > p.y - 0.1; i++) p.z += 0.08; p.z += 0.22 * r; return p; }, room = (p) => Math.min(...open.map((q) => (p.z > q.z ? Math.min(...[0, 0.35, 0.75].map((k) => Math.hypot(p.x - q.x, p.y - q.y - k * (p.z - q.z)))) : q.distanceTo(p))));      // 앞에 있는 구름은 카메라 높이 셋에서 보아 칸을 가리는지로
    for (const fk of route.forks) fk.ways.forEach((w, wi) => {
      const ids = w.cells.filter((id) => fog.has(id)); if (!ids.length) return; const key = `${fk.i}-${wi}`, line = [stands[w.cells[w.cells.indexOf(ids[0]) - 1]], ...ids.map((id) => stands[id])], end = fk.rejoin ?? route.main[w.side]?.[4]; if (stands[end]) line.push(stands[end]);
      const mid = V(); ids.forEach((id) => { mid.add(stands[id]); groups[id] = key; }); groups[key] = mid.divideScalar(ids.length);
      const own = (p) => ids.reduce((a, id) => (stands[id].distanceTo(p) < stands[a].distanceTo(p) ? id : a)), put = (p, r, must) => puffs.push({ p, r, r1: r, from: r, id: own(p), must, kind: Math.floor(R() * 4), yaw: (R() - 0.5) * 0.9, k: R() * 6.28, t0: -1, to: V() });
      for (const id of ids) put(stands[id].clone().add(V((R() - 0.5) * 0.1, 0.10, 0.14)), Math.min(1.15, Math.max(0.66, Math.min(room(stands[id]) - 0.15, face(stands[id]) + 0.25))), true);      // 숨은 칸은 구름 하나가 통째로 품음
      const more = [];      // 그 둘레를 넓게: 길을 따라 옆·위아래로 흩어 놓고 큰 것부터 고름(큼직한 덩어리 몇 개로 보이게). 보이는 칸은 비켜 감
      for (let k = 0; k < 260; k++) { const i = 1 + Math.floor(R() * (line.length - 1)), p = out(line[i - 1].clone().lerp(line[i], R()).add(V((R() - 0.5) * 3.0, (R() - 0.42) * 1.9, (R() - 0.35) * 0.4)), 1), size = Math.min(1.2 + R() * 0.55, (room(p) - 0.32) / 0.95, face(p) + 0.1); if (size >= 0.6) more.push([p, size]); }
      for (const [p, size] of more.sort((a, b) => b[1] - a[1])) if (!puffs.some((q) => q.p.distanceTo(p) < (q.r + size) * 0.47)) put(p, size, false);
    });
    cloud = createClouds(cloudGeo, puffs, { pal, halo: 0 }); scene.add(cloud.group);
  }
  /** 구름이 걷힌 칸 맞추기. 새로 걷힌 칸이 있으면 true */
  function setFog(fog) {
    let any = false;
    for (const id of [...hidden]) if (!fog.has(id)) {
      hidden.delete(id); veil(id, 1); any = true; const c = stands[id];
      for (const p of puffs) {
        if (p.gone) continue; const cover = p.must && hidden.has(p.id), d = p.p.distanceTo(c), need = p.r1 * 0.95 + 0.35; if (p.id !== id && d >= need) continue;
        const away = v1.copy(p.p).sub(c).setZ(0); if (away.lengthSq() < 0.02) away.set(R() - 0.5, 0.5, 0); away.normalize(); p.from = p.r1; p.t0 = t + d * 0.12;
        if (p.id === id) { p.gone = true; p.r1 = 0; p.to.copy(away).multiplyScalar(0.8).setZ(0.35); } else if (!cover) { const sh = Math.min(0.5, need - d); p.to.copy(away).multiplyScalar(sh); p.r1 = Math.min(p.r1, (d + sh - 0.35) / 0.95); if (p.r1 < 0.5) { p.gone = true; p.r1 = 0; } } else p.r1 = Math.max(0.6, Math.min(p.r1, (d - 0.2) / 0.95));
      }
    }
    if (any) dots(); return any;
  }
  const cloudAt = (id) => groups[groups[id]]?.clone().add(V(0, 0.1, 0.9));
  // 칸을 잇는 점선(구름 속은 안 보임)
  let dotM = null, taken = new Set(); const dotP = [];
  /** 고른 길(route-mark.js)이 지나는 점선은 잠깐 거둠. pairs = [[발판, 발판]] */
  const lend = (pairs) => { taken = new Set(pairs.flatMap(([a, b]) => [`${a}-${b}`, `${b}-${a}`])); dots(); };
  function dots() {
    if (!dotM) {
      for (const [a, b] of data.links) { const p = stands[a], q = stands[b]; if (!p || !q) continue; const L = p.distanceTo(q), n = Math.max(2, Math.round(L / 0.3)); for (let i = 1; i < n; i++) { const u = i / n; if (u * L < 0.4 || (1 - u) * L < 0.25) continue; dotP.push({ a, b, p: p.clone().lerp(q, u).add(V(0, 0.06, 0.12 + 0.25 * Math.sin(Math.PI * u))) }); } }
      dotM = new THREE.InstancedMesh(new THREE.SphereGeometry(0.045, 8, 6), new THREE.MeshBasicMaterial({ color: '#fff4da' }), dotP.length); dotM.frustumCulled = false; scene.add(dotM);
    }
    dotP.forEach((d, i) => { const s = d.off || taken.has(`${d.a}-${d.b}`) || hidden.has(d.a) || hidden.has(d.b) ? 0 : 1; dotM.setMatrixAt(i, M.makeScale(s, s, s).setPosition(d.p)); }); dotM.instanceMatrix.needsUpdate = true;
  }

  /** 엔딩 캣타워가 솟을 자리(c 둘레 r m)의 발판과 점선을 치움. 반환 = 치울 발판들(작아지게 하는 것은 부른 쪽) */
  function clearRound(c, r) { const far = (p) => Math.hypot(p.x - c.x, p.z - c.z) > r || Math.abs(p.y - c.y) > 1; for (const d of dotP) d.off ||= !far(d.p); dots(); return Object.entries(F).filter(([id]) => !far(stands[id])).map(([id, o]) => { if (loose[id]) loose[id].visible = false; return o.f.group; }); }

  // ───────── 왕관(까마귀가 떨어뜨린 것은 발판 위에 떠 있음) · 놀랄 물건 ─────────
  const loose = {};
  const addCrown = (id) => { const o = F[id]; if (loose[id] || (o?.kind === 'crown' && !o.taken)) return; const m = mesh(geo.Crown); m.scale.setScalar(1.15); scene.add(m); loose[id] = m; };
  const takeCrown = (id) => { if (loose[id]) { scene.remove(loose[id]); delete loose[id]; } else if (F[id]?.kind === 'crown') { F[id].taken = true; F[id].take0 = t; live(F[id], 1.3); } };
  const boo = mesh(new THREE.CapsuleGeometry(0.05, 0.24, 6, 14).rotateZ(Math.PI / 2), new THREE.MeshLambertMaterial({ color: '#4f8a3a' })); boo.visible = false; scene.add(boo); let boo0 = -9, booAt = null;
  /** 밟은 순간에야 나타나는 오이: 톡 튀어나와 구르다가 고양이가 뛰면 걷어차여 떨어짐 */
  const scare = (id) => { boo0 = t; booAt = stands[id].clone().add(V(0.05, 0.05, 0.12)); };

  /** eye = 카메라 자리, focus = 지금 보여 줘야 하는 점들: 그 앞을 가로막은 구름은 잠깐 비켜 작아짐. 구름 속 발판은 아예 안 그리므로(veil) 숨은 칸을 품은 구름도 비킴 */
  function update(now, eye = null, focus = []) {
    const dt = Math.min(0.1, Math.max(0, now - t)); t = now;
    for (const id in F) { const o = F[id]; if (t <= o.busy) poseFoot(o); else if (!o.still) { poseFoot(o); o.still = true; } if (t <= o.busy) o.still = false; }
    for (const id in gifts) { const G = gifts[id]; if (G && t <= G.busy) G.draw(); }
    for (const o of signs) o.s.update(t);
    if (cloud) {      // 둥실거림 + 걷힐 때: 살짝 납작해졌다가 옆으로 비켜나며 작아짐
      puffs.forEach((p, i) => {
        let clear = 1; if (eye && !p.gone) for (const f of focus) {
          v1.copy(f).sub(eye); const L = v1.length(), k = v2.copy(p.p).sub(eye).dot(v1) / (L * L), r = p.r1; if (k <= 0 || k > 1 + 0.6 * r / L) continue;
          clear = Math.min(clear, (v2.copy(eye).addScaledVector(v1, k).distanceTo(p.p) - 0.34) / (r * 0.95)); clear = Math.min(clear, 0.18 * k * L / r);      // 보여 줄 점을 안 가리는 크기까지만. 카메라 코앞의 것은 화면을 크게 덮지 않게
        }
        if (clear < 0.4) clear = 0;
        p.see = (p.see ?? 1) + (clear - (p.see ?? 1)) * (1 - Math.exp(-dt * 7)); const s = p.t0 < 0 ? 0 : cl((t - p.t0) / 0.75), u = ss(s), r = p.t0 < 0 ? p.r1 : p.from + (p.r1 - p.from) * (p.gone ? cl((s - 0.18) / 0.82) ** 1.6 : u), flat = 0.16 * Math.sin(Math.PI * cl(s * 2.2)) + 0.025 * Math.sin(t * 1.1 + p.k); cloud.set(i, p.p.x + p.to.x * u, p.p.y + p.to.y * u + 0.03 * Math.sin(t * 0.7 + p.k * 2), p.p.z + p.to.z * u, Math.max(0.0001, r * p.see), p.yaw, flat); }); cloud.flush();
    }
    for (const id in F) { const o = F[id]; if (o.show0 == null) continue; const u = cl((t - o.show0) / 0.4); o.f.group.scale.setScalar(Math.max(0.01, back(u))); if (u >= 1) o.show0 = null; }
    for (const id in loose) { loose[id].visible = !hidden.has(+id); loose[id].position.copy(stands[id]).add(v1.set(0.02, 0.2 + 0.03 * Math.sin(t * 2.2 + +id), 0.05)); loose[id].rotation.y = t * 1.6; }
    const s = t - boo0; boo.visible = s >= 0 && s < 1.5; if (boo.visible) { const k = back(cl(s / 0.16)), u = Math.max(0, s - 0.45); boo.scale.setScalar(Math.max(0.01, k)); boo.position.copy(booAt).add(v1.set(0.9 * u, 1.6 * u - 5.5 * u * u, 0.9 * u)); boo.rotation.set(u * 9, 0.4 + Math.sin(s * 30) * 0.2 * (s < 0.45), u * 5); }
  }
  return { step, shelf, F, stands, load, sink, out, lift, edge, side, rim, deckEdge, top, gift, plant, setSigns, get signs() { return signs; }, brew, setFog, trim: (cam) => cloud?.trim(cam), cloudAt, hidden, dots, lend, clearRound, addCrown, takeCrown, scare, update, puffs, gifts };
}
