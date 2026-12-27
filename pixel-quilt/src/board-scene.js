// TV 섬 말판 장면 (2026-12-22): 땅·바다·하늘(board-land.js) + 발판(board-set.js) + 고양이 + 카메라.
// 규칙·진행은 board-play.js. 여기는 보이는 것만: 칸 자리 stand(id), 카메라 frame()/overview(), 고양이 동작 hop/fall/…, 칸 숫자 표. 발판·밧줄·접이식 다리·이정표·구름은 board-set.js.
import { sfx } from './sfx.js';
import * as THREE from 'three';
import { loadPlants, createPlants } from './board-plants.js';
import { loadLand, landSky, createFilm } from './board-land.js';
import { buildBoard } from './island-catwalk.js';
import { en } from './en-glyph.js';
import { loadFootholds } from './foothold.js';
import { loadSign } from './sign-post.js';
import { loadClouds } from './cloud.js';
import { loadProps, propMaterial, prop } from './props.js';
import { createCage } from './throne-cage.js';
import { createTower } from './throne-tower.js';
import { restPose } from './rest-poses.js';
import { createSet, HEAR, DROP_T, UNFOLD_T } from './board-set.js';
import { createBrawl } from './brawl-cloud.js';
import { createDizzy, headOf, headTop } from './dizzy.js';
import { mugshots } from './mugs.js';
import { fxOf } from './juice.js';
import { crowd } from './half/cats.js';
import { createRoute, farK } from './route-mark.js';

const B = (x, y, z) => new THREE.Vector3(x, z, -y), V = (x, y, z) => new THREE.Vector3(x, y, z);
const cl = (a, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, a)), smooth = (t) => { t = cl(t); return t * t * (3 - 2 * t); }, lerp = (a, b, t) => a + (b - a) * t;
export const CAT_H = 0.55;

/** 지형·바다는 한 번만 만들어 두고 판마다 다시 씀(board-land.js) */
export const loadTerrain = () => loadLand();

const SUN = 2.2;   // 햇빛 세기(고양이·나무에 바로 듣고, 땅과 발판은 제 계산에서 1 로 봄)
const NEAR = 0.72;   // 2026-12-23 사용자: 말판 화면을 확대(전보다 고양이를 1.4배쯤 크게). 섬 전체에서 어디인지는 작은 지도(board-map.js)로
const SHIFT = 0.075, ROOM = 0.92, TALL = 0.80;   // 아래 한 줄 이름표(2026-12-27)만큼 장면 가운데를 위로 올리고, 남은 자리에 들어오게 맞춤
const CROWN = (() => { const s = new THREE.Shape(); s.moveTo(-40, -6); for (const [x, y] of [[-47, 40], [-22, 21], [0, 53], [22, 21], [47, 40], [40, -6]]) s.lineTo(x, y); s.quadraticCurveTo(0, -16, -40, -6); return s; })();
const crownGeo = new THREE.ExtrudeGeometry(CROWN, { depth: 16, bevelEnabled: true, bevelSize: 4, bevelThickness: 4, bevelSegments: 2, curveSegments: 6 }).translate(0, 0, -8).scale(0.0036, 0.0036, 0.0036);

/** 판 하나의 장면. route = makeIslandRoute(…), cats = [{doll, slot, color}] */
export async function buildScene(renderer, tv, route, cats, clock) {
  const [T, geo, signGeo, cloudGeo, plantGeo, cageGeo] = await Promise.all([loadTerrain(), loadFootholds(), loadSign('./sign/sign-low.glb'), loadClouds(), loadPlants(), loadProps('cage')]), { look, meta, U: sky } = T, scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, 16 / 9, 0.3, 600);
  const toSun = B(...meta.toSun).normalize(), sun = new THREE.DirectionalLight('#fff4dc', SUN); sun.castShadow = true; sun.shadow.mapSize.setScalar(2048); sun.shadow.radius = 2.5; sun.shadow.bias = -0.0003; sun.shadow.normalBias = 0.03;
  scene.add(sun, sun.target, landSky(sky), T.group, new THREE.HemisphereLight('#f4f0ff', '#f6cdc6', 2.05));   // 둘레 빛은 고양이에게만 듣는다(지형·발판 재질은 제 계산을 씀)
  look.uniforms.uIslSunMax.value = SUN; const plants = createPlants(plantGeo, sky, T.mats); scene.add(plants.group);
  const data = await (await fetch(`./board/board-${route.length}-${route.layout}-${route.luck}.json`)).json();
  const set = createSet({ scene, look, terrain: [T.terrain], rock: [T.rock], water: [T.water], high: T.high, geo, signGeo, cloudGeo, pal: new URLSearchParams(location.search).get('cloud') || 'pink', data, route });
  const board = buildBoard(look.plainMaterial('#ffffff', { vertexColors: true }), [T.terrain], data, { rock: [T.rock], step: set.step, shelf: set.shelf, altar: plants.throne }); scene.add(board);
  const stands = Object.assign(set.stands, board.userData.stands), N = route.nodes;
  for (const b of data.bridges) { const [p, q] = b.ins.map((i) => stands[i]); stands[b.node] = p.clone().add(q).multiplyScalar(0.5).add(V(0, -0.07 * p.distanceTo(q) - 0.02, 0)); }
  { const f = stands[route.front]; f.z += 0.5; const h = T.high(f.x, f.z); if (Math.abs(h - f.y) < 0.5) f.y = h + 0.02; }      // 왕좌 앞에 서는 자리: 케이지(throne-cage.js)와 자물쇠가 가려지지 않게 조금 앞
  const stand = (id) => stands[id].clone(), throneAt = stand(route.top).add(V(0, -0.5, 0));

  set.dots(); set.plant(board.userData.spots);
  plants.sow([...Object.values(stands).map((p) => p.clone().add(V(0, 0.15, 0))), ...data.links.flatMap(([a, b]) => (stands[a] && stands[b] ? [0.25, 0.5, 0.75].map((k) => stands[a].clone().lerp(stands[b], k).add(V(0, 0.1, 0))) : [])), ...set.signs.map((o) => o.s.group.position.clone().add(V(0, 0.5, 0))), ...Array.from({ length: 10 }, (_, i) => throneAt.clone().add(V(Math.sin(i * 0.6283) * 0.85, 0.2, Math.cos(i * 0.6283) * 0.85))), ...Array.from({ length: 16 }, (_, i) => throneAt.clone().add(V(Math.sin(i * 0.3927) * 1.25, 0.2, 0.22 + Math.cos(i * 0.3927) * 1.25)))]);      // 마지막 두 고리 = 왕좌와 엔딩 캣타워 바닥판 자리

  // 돌·털뭉치 (임시 모양: 비주얼 단계에서 바꿈)
  const lam = (c) => new THREE.MeshLambertMaterial({ color: c });
  const stone = new THREE.Mesh(new THREE.DodecahedronGeometry(0.24), lam('#8d8378')); stone.castShadow = true; stone.visible = false; scene.add(stone);
  const yarn = new THREE.Mesh(new THREE.SphereGeometry(0.13, 14, 10), lam('#d9534f')); yarn.visible = false; scene.add(yarn);

  // ───────── 움직임 시계: 시간이 흐르며 fn(0→1) ─────────
  const jobs = new Set(); let t = clock();
  const run = (d, fn) => new Promise((ok) => jobs.add({ t0: t, d, fn, ok })), wait = (d) => run(d, () => {});

  // ───────── 고양이 ─────────
  const S0 = (() => { const o = cats[0].doll.object; cats[0].doll.poseMix([['Idle_Loop', 0, 1]]); o.position.set(0, 0, 0); o.scale.setScalar(1); o.rotation.set(0, 0, 0); o.updateMatrixWorld(true); return CAT_H / (cats[0].doll.tall || new THREE.Box3().setFromObject(o, true).getSize(V()).y); })();
  const puffGeo = new THREE.SphereGeometry(1, 10, 8), puffMat = new THREE.MeshLambertMaterial({ color: '#fff3dc', emissive: '#b9a68a', emissiveIntensity: 0.4 });
  const C = cats.map(({ doll, slot, color }, i) => {
    const pin = document.createElement('div'); pin.className = 'bpin'; pin.style.setProperty('--c', color); pin.innerHTML = en(`${slot + 1}P`); tv.querySelector('#bpins').append(pin);
    const root = new THREE.Group(); root.add(doll.object); doll.object.position.set(0, 0, 0); doll.object.rotation.set(0, 0, 0); doll.object.scale.setScalar(1); scene.add(root);
    return { i, slot, color, doll, root, pin, pos: V(), node: null, yaw: 0, tilt: 0, q: 0, qT: -9, amp: 0, mix: null, arms: 0, dizzy: 0, foot: null };
  });
  crowd(C.map((c) => c.doll.object), 0.7);      // 한 칸에 여럿이 서면 몸이 살짝 밀림(보이는 몸만, 약하게)
  /** 고양이가 밟고 있는 발판(없으면 null). 발판이 눌리면 고양이도 같이 내려감 */
  const stepOn = (c, id) => { if (c.foot === id) return; if (c.foot != null) set.load(c.foot, false); c.foot = id != null && set.F[id] ? id : null; if (c.foot != null) set.load(c.foot, true); };
  /** 한 칸에 여럿이면 옆으로 나눠 섬 */
  const spot = (c, id) => { const same = C.filter((o) => o === c || o.node === id), k = same.indexOf(c), w = { shelf: 0.3, start: 0.42, front: 0.42, top: 0 }[N[id].kind] ?? 0.24; return stand(id).add(V((k - (same.length - 1) / 2) * w, 0, 0)); };
  const settle = () => { for (const c of C) if (c.node != null && !c.busy) { const p = spot(c, c.node); if (p.distanceTo(c.pos) > 0.01) { const a = c.pos.clone(); run(0.25, (u) => { if (!c.busy) c.pos.lerpVectors(a, p, smooth(u)); }); } } };
  const place = (i, id) => { const c = C[i]; c.node = id; stepOn(c, id); C.forEach((o) => { if (o.node === id) o.pos.copy(spot(o, id)); }); };
  function puff(p, n = 7, r = 0.34) { for (let k = 0; k < n; k++) { const m = new THREE.Mesh(puffGeo, puffMat), a = k / n * 6.283; scene.add(m); run(0.45, (u) => { const s = 1 - (1 - u) ** 3; m.position.set(p.x + Math.cos(a) * r * s, p.y + 0.05 + 0.1 * u, p.z + Math.sin(a) * r * 0.7 * s + 0.04); m.scale.setScalar(0.075 * (1 - u) + 0.001); }).then(() => scene.remove(m)); } }
  const land = (c, amp = 0.32) => { c.qT = t; c.amp = amp; };
  /** 표정(새 고양이만): 이름, 초, over = 널브러지는 동안에도. 대부분은 동작에서 저절로 정해짐(half/doll.js) */
  const feel = (c, name, sec, over) => c.doll.feel?.(name, sec, over);
  /** 다음 칸으로. how = 'trap'(낮은데 비쌈: 발판이 들어가거나 솟아 매달려 오름) · 'gift'(높거나 먼데 쌈: 밧줄·접이식 다리) */
  async function hop(i, id, { high = 0.35, how = null } = {}) {
    if (how === 'trap' && set.F[id]) return climb(i, id);
    if (how === 'gift' && set.F[id]) { const G = set.gift(id, C[i].node); if (G) return G.type === 'rope' ? ropeUp(i, id, G) : walk(i, id, G); }
    const c = C[i], a = c.pos.clone(); c.busy = true; c.node = id; const b = spot(c, id); await leap(c, a, b, high); await arrive(c, id);
  }
  async function crouch(c, turn = 0) { await run(0.13, (u) => { c.q = 0.28 * u; c.mix = [['Jump_Start', 0.3 + u * 0.2, u], ['Idle_Loop', t, 1 - u]]; c.yaw = turn * u; }); stepOn(c, null); }
  async function leap(c, a, b, high, { arms = 0.7, fast = 1, up = false, face = null } = {}) {
    const dy = b.y - a.y, d = a.distanceTo(b), top = Math.max(a.y, b.y) + high, ua = Math.sqrt(top - a.y), dn = Math.sqrt(top - b.y), k = ua / (ua + dn), turn = face ?? cl((b.x - a.x) * 1.2, -0.9, 0.9);
    await crouch(c, turn); sfx('jump'); c.doll.dash?.({ dir: v2.copy(b).sub(a).clone(), air: true, wind: 0, k: 0.45 + 0.3 * cl(d), dust: true });
    await run((0.34 + 0.11 * d + Math.max(0, dy) * 0.05) * fast, (u) => {
      const y = u < k ? top - (top - a.y) * (1 - u / k) ** 2 : top - (top - b.y) * ((u - k) / (1 - k)) ** 2;
      c.pos.set(lerp(a.x, b.x, smooth(u) * 0.4 + u * 0.6), y, lerp(a.z, b.z, u) + 0.3 * Math.sin(Math.PI * u) * cl(d)); c.q = -0.16 * Math.sin(Math.PI * u); c.mix = [['Jump_Loop', u * 0.5, 1]]; c.yaw = face ?? turn * (1 - u * 0.6); c.arms = up ? smooth(u * 1.6) : arms * Math.sin(Math.PI * u);
    }); c.q = 0;
  }
  async function arrive(c, id) {
    const y0 = c.yaw; c.q = c.arms = c.tilt = 0; stepOn(c, id); land(c); sfx('land'); puff(c.pos); settle();
    await run(0.17, (u) => { c.mix = [['Jump_Land', 0.05 + u * 0.24, 1 - u], ['Idle_Loop', t, u]]; c.yaw = y0 * (1 - u); }); c.mix = null; c.yaw = 0; c.busy = false;
  }
  const HAND = cats[0].doll.half ? 0.93 : 0.71;   // 팔을 들었을 때 손 높이(키의 몇 배). 새 체형은 팔이 길다
  const hangAt = (id, pulled) => set.edge(id, pulled).add(V(0, -CAT_H * HAND, 0.10));
  const startle = (c) => (feel(c, 'wow', 1.1), run(HEAR, (u, s) => { const k = cl(s / 0.24); c.pos.y = c.y0 + 0.09 * Math.sin(Math.PI * k); c.q = -0.2 * Math.exp(-6 * s) * Math.cos(s * 18); }));
  /** 버둥거리며 매달림: h 는 한 번 끌어올리는 박자 */
  const dangle = (c, p, s) => { const h = (s * 1.75) % 1; c.pos.copy(p).y += 0.13 * Math.sin(Math.PI * h) ** 2 * cl(s / 0.3) - 0.05 * cl(s / 0.1); c.arms = 1; c.tilt = 0.2 * Math.exp(-2 * s) * Math.sin(s * 9) + 0.07 * Math.sin(s * 11); c.q = -0.14 * Math.sin(Math.PI * h) ** 2; c.mix = [['Swim_Idle_Loop', s * 2.6, 1]]; };
  async function mount(c, id, d = 0.45) { sfx('swish', { v: 0.7 }); const a = c.pos.clone(); await run(d, (u) => { const b = set.top(id); c.pos.set(lerp(a.x, b.x, u), lerp(a.y, b.y, u) + 0.32 * Math.sin(Math.PI * u) * (1 - u * 0.4), lerp(a.z, b.z, u) + 0.1 * Math.sin(Math.PI * u)); c.arms = 1 - u; c.tilt = 0; c.q = -0.12 * Math.sin(Math.PI * u); c.mix = [['Jump_Loop', u * 0.5, 1]]; }); }
  /** 낮은데 비쌈: 발판이 달아나고(벽 속으로 / 땅에서 위로) 고양이는 매달려 기어오름 */
  async function climb(i, id) {
    const c = C[i], o = set.F[id]; c.busy = true; c.y0 = c.pos.y; set.sink(id); sfx(o.wall ? 'appear-down' : 'appear-up'); puff(o.wall ? set.stands[id] : set.stands[id].clone().add(v1.set(0, -0.2, 0)), 8, 0.4); await startle(c); await run(0.12, () => {});
    c.node = id; await leap(c, c.pos.clone(), hangAt(id, true), 0.3, { up: true, fast: 0.8 }); land(c, 0.15); const p = c.pos.clone(); sfx('stretch');
    await run(1.35, (u, s) => dangle(c, p, s)); if (o.wall) wait(0.05).then(() => { set.out(id); sfx('appear-up'); });
    await mount(c, id); c.pos.copy(stand(id)); await arrive(c, id); if (!o.wall) { await wait(0.12); set.out(id); sfx('appear-down'); c.busy = true; await wait(0.5); land(c, 0.22); puff(c.pos); await wait(0.25); c.busy = false; }
  }
  /** 높은데 쌈: 위에서 매듭 밧줄이 풀려 내려오고 타고 오름 */
  async function ropeUp(i, id, G) {
    const c = C[i]; c.busy = true; c.y0 = c.pos.y; feel(c, 'joy', 3); if (t - G.t0 < 0.1) { sfx('rope'); await run(DROP_T + 0.25, (u) => { c.q = u > 0.6 ? -0.06 * Math.sin((u - 0.6) / 0.4 * Math.PI) : 0; }); }
    c.node = id; const s0 = cl(G.tip.y - c.pos.y - 0.45, 0.45, G.len - 0.12), grip = (s) => G.at(s).add(v2.set(0, -CAT_H * (HAND + 0.03), 0.12)); await leap(c, c.pos.clone(), grip(s0), 0.12, { up: true, fast: 0.8 }); const T1 = Math.max(0.5, (s0 - 0.1) * 0.62);
    await run(T1, (u, s) => { const n = Math.max(2, Math.round((s0 - 0.1) / 0.3)), k = u * n, f = Math.floor(k), w = Math.min(1, f / n + smooth((k - f) * 1.5) / n); c.pos.copy(grip(lerp(s0, 0.1, w))); c.arms = 1; c.yaw = Math.PI; c.tilt = 0.12 * Math.sin(k * Math.PI); c.q = -0.1 * Math.sin(Math.PI * cl((k - f) * 1.5)); c.mix = [['Swim_Idle_Loop', s * 2.6, 1]]; });
    await mount(c, id, 0.4); c.yaw = 0; c.pos.copy(stand(id)); await arrive(c, id);
  }
  /** 먼데 쌈: 발판 밑에 접혀 있던 다리가 펴지고 걸어서 건넘 */
  async function walk(i, id, G) {
    const c = C[i]; c.busy = true; c.y0 = c.pos.y; feel(c, 'joy', 2.2); if (t - G.t0 < 0.1) { sfx('bridge'); await wait(UNFOLD_T + 0.2); } const a = G.at(0), b = G.at(1), yaw = Math.atan2(b.x - a.x, b.z - a.z), p0 = c.pos.clone(); stepOn(c, null); c.node = id; let foot = -1;
    await run(Math.max(0.7, G.len * 0.42), (u, s) => { const f = Math.floor(s * 11 / Math.PI); if (f !== foot) { foot = f; sfx('step'); } c.pos.copy(G.at(u)); c.pos.lerp(p0, Math.max(0, 1 - s / 0.15)); c.pos.y += 0.035 * Math.abs(Math.sin(s * 11)); c.yaw = yaw * cl(s / 0.15) * cl((1 - u) / 0.12); c.mix = [['Walk_Loop', s * 1.5, 1]]; });
    c.mix = null; c.pos.copy(stand(id)); await arrive(c, id);
  }
  /** 포물선으로 한 바퀴 돌며 to 칸까지 날아감(오이·싸움구름). up = 꼭대기 높이(m), spin = 처음에 휘리릭 도는 바퀴 수. 앞의 땅에 걸리지 않게 바깥으로 휨 */
  async function fly(c, to, up, spin = 0) {
    stepOn(c, null); c.node = to; if (spin) feel(c, 'hurt', 9, true); const H = CAT_H * 0.5, a = c.pos.clone(), b = spot(c, to), top = Math.max(a.y, b.y) + up, ua = Math.sqrt(top - a.y), dn = Math.sqrt(top - b.y), k = ua / (ua + dn), D = (ua + dn) * 0.44, dir = b.x < a.x ? 1 : -1; sfx('swish'); sfx('fall', { d: ua * 0.44 });
    const at = (u, out, p) => p.set(lerp(a.x, b.x, u), u < k ? top - (top - a.y) * (1 - u / k) ** 2 : top - (top - b.y) * ((u - k) / (1 - k)) ** 2, lerp(a.z, b.z, u) + out * Math.sin(Math.PI * u) ** 0.8);
    let out = 0.5; for (; out < 4; out += 0.3) { let ok = true; for (let u = 0.08; u < 0.95 && ok; u += 0.05) { at(u, out, v1); if (T.high(v1.x, v1.z) > v1.y - 0.05) ok = false; } if (ok) break; }
    const S1 = Math.min(0.55, D * 0.5); let tr = 0;
    await run(D, (u, s) => {
      at(u, out, c.pos); const w = smooth(u / 0.92) * Math.PI * 2 * dir; c.tilt = w; c.pos.x += Math.sin(w) * H; c.pos.y += H - Math.cos(w) * H;
      c.q = u < k ? -0.3 * (1 - u / k) : -0.12 * (u - k) / (1 - k); c.arms = 1; c.mix = u < k ? [['Swim_Idle_Loop', s * 3.4, 1]] : [['Hit_Knockback', lerp(0.05, 0.3, (u - k) / (1 - k)), 1]];
      if (spin) { const q = Math.max(0, 1 - s / S1); c.yaw = -dir * spin * 6.2832 * q * q; fight.smear(c, dir * spin * 12.566 * q / S1); }
      if (u < k * 0.7 && s > tr) { tr = s + 0.07; puff(c.pos, 2, 0.08); }
    }); c.pos.copy(b); c.arms = c.q = 0; if (spin) { c.yaw = 0; fight.smear(c, 0); }
  }
  /** 오이를 밟음(2026-12-24 사용자): 굳었다가 → 푹 움츠리고 → 높은 포물선으로 튀어 오름 */
  async function launch(c, to) {
    const y0 = c.pos.y, x0 = c.pos.x; sfx('scare'); feel(c, 'wow', 9, true);
    await run(0.42, (u, s) => { c.q = u < 0.6 ? -0.16 * smooth(s / 0.07) : lerp(-0.16, 0.42, smooth((u - 0.6) / 0.4)); c.arms = u < 0.6 ? smooth(s / 0.07) : 1 - smooth((u - 0.6) / 0.4); c.pos.x = x0 + (u < 0.6 ? 0.012 * Math.sin(s * 90) : 0); c.mix = [['Idle_Loop', 0.4, 1]]; });
    c.pos.set(x0, y0, c.pos.z); puff(c.pos, 14, 0.7); shakeT = t; await fly(c, to, 2.6);
  }
  // ───────── 매달렸다 떨어지기(2026-12-25 사용자) ─────────
  /** 옆 끝을 두 손으로 턱 → 발판 밑으로 시계추 → 버둥거리며 아래를 힐끗 → 한 손이 빠지고 굳음 → 남은 손도 빠짐. 초 */
  const HANG = { swing: 0.8, kick: 0.7, slip: 0.4 }, GRIP = 0.055, bump = (s, a, b, r = 0.12) => smooth((s - a) / r) * (1 - smooth((s - b + r) / r));
  /** 붙잡을 곳: {p 두 손 가운데, u 두 손이 벌어지는 쪽, n 발판 앞쪽, d 발판이 있는 쪽(1 오른쪽 · -1 왼쪽), yaw 몸이 보는 쪽, front 앞 끝을 잡음}. 뛰어온 쪽 옆 끝 → 반대쪽 → (땅에 닿거나 발판이 들어가 버리면) 앞 끝 */
  function gripOf(c, at, trap) {
    const o = set.F[at]; if (o && !(trap && o.wall)) { const a = c.pos.x < stand(at).x ? -1 : 1; for (const s of [a, -a]) { const g = set.side(at, s); if (g) { const y = Math.atan2(g.n.x, g.n.z); return { ...g, u: g.n, d: -s, yaw: now.yaw + (y - now.yaw) * 0.2 - s * 0.16, open: now.yaw + (y - now.yaw) * 0.2 - s * 0.04, front: false }; } } if (!o.wall && !trap) return null; }      // 낮은 땅 발판: 매달릴 높이가 없음 → slip()
    if (!o && (N[at].kind !== 'shelf' || T.high(stand(at).x, stand(at).z + 0.4) > stand(at).y - 0.6)) return null;      // 땅에 놓인 쉼터
    const e = o ? null : set.deckEdge(stand(at)), p = o ? set.edge(at, trap).add(V(0, 0.03, 0)) : e.p, n = o ? V(0, 0, 1).transformDirection(o.f.group.matrixWorld) : e.n, y = Math.atan2(n.x, n.z), d = c.pos.x < p.x ? 1 : -1; return { p, n, u: V(n.z, 0, -n.x).multiplyScalar(d), d, yaw: y, open: y, front: true };
  }
  async function hangOn(c, G) {
    const { p, u, n, d } = G, w = V(d, 0, 0).applyQuaternion(q0.setFromAxisAngle(V(0, 1, 0), Math.atan2(n.x, n.z))).clone(), { swing, kick, slip } = HANG, E = swing + kick, out = G.front ? n : w.clone().negate(), Rot = new THREE.Quaternion(), sw = new THREE.Quaternion(), hl = V(), at = V(), h = { legs: [0, 0], nod: 0, look: 0, free: 0, pull: 0 }, grip = { l: V(), r: V(), k: 0, to: out.clone().negate().add(V(0, -0.5, 0)).normalize() };
    const inner = u.clone().multiplyScalar(-GRIP), outer = u.clone().multiplyScalar(GRIP), left = V(1, 0, 0).applyAxisAngle(V(0, 1, 0), G.yaw).dot(u) > 0 ? 1 : -1;      // left = 앞쪽(카메라 쪽) 손이 왼손(1)인지 오른손(-1)인지
    const theta = (s) => (G.front ? 0.34 : 0.7) * Math.exp(-1.35 * Math.max(0, s)) * Math.sin(Math.max(0, s) * 7.4) * (1 - 0.6 * smooth((s - E) / 0.15));
    /** 매달리고 s 초 뒤의 자리와 자세 */
    const pose = (s) => {
      const a = theta(s), lag = theta(s - 0.1) - a, one = smooth((s - E) / 0.13), gone = cl((s - E - slip + 0.12) / 0.12), k = bump(s, swing - 0.1, E + 0.05), beat = Math.sin((s - swing) * 13.5), pull = 0.75 * bump(s, swing - 0.05, swing + 0.42, 0.18);
      h.legs[0] = lag * 1.3 + k * (0.2 + 0.85 * beat) + one * 0.25; h.legs[1] = lag * 1.3 + k * (0.2 - 0.85 * beat) - one * 0.15; h.pull = pull; h.nod = 0.36 * bump(s, swing + 0.3, E + 0.05, 0.15) - 0.1 * one; h.look = G.front ? 0 : d * (0.12 * one - 0.1 * (1 - one) + 0.25 * bump(s, swing + 0.3, E + 0.05, 0.15)); h.free = one > 0 ? left : 0;
      const hold = -left; sw.setFromAxisAngle(n, d * a); c.yaw = lerp(G.yaw, G.open, one); c.tilt = hold * 0.3 * one * (1 + 0.25 * Math.exp(-6 * Math.max(0, s - E)) * Math.sin(Math.max(0, s - E) * 16));
      Rot.setFromAxisAngle(V(0, 1, 0), c.yaw).multiply(q1.setFromAxisAngle(V(0, 0, 1), c.tilt)).premultiply(sw);
      hl.set(hold * 0.08 * one, (G.front ? 0.53 : 0.60) + 0.05 * Math.abs(theta(s)) - 0.06 * pull + 0.02 * one + 0.10 * gone * gone, G.front ? -0.03 : 0.05); at.copy(p).addScaledVector(outer, 0.8 * one); c.pos.copy(at).sub(hl.applyQuaternion(Rot)); c.sw = sw;
      const front = left > 0 ? 'l' : 'r', back = left > 0 ? 'r' : 'l'; (grip[back] ||= V()).copy(p).addScaledVector(outer, -1 + 1.8 * one).addScaledVector(out, 0.012 + 0.03 * gone).y -= 0.02 + 0.03 * gone; if (one > 0) grip[front] = null; else grip[front].copy(p).add(outer).addScaledVector(out, 0.012).y -= 0.02; grip.k = cl(s / 0.06);
    };
    const from = c.pos.clone(); pose(0); const a = c.pos.clone(); c.pos.copy(from); c.sw = null; c.tilt = c.yaw = 0; await leap(c, from, a, 0.25, { up: true, fast: 0.85 }); const y0 = c.yaw; sfx('stretch'); let said = false; c.mix = [['Hang_Loop', 0, 1]]; c.arms = 0;
    await run(E + slip, (_, s) => { pose(s); c.yaw = lerp(y0, c.yaw, smooth(s / 0.14)); c.doll.hang(h, grip); if (!said && s >= E - 0.1) { said = true; sfx('swish', { v: 0.8 }); feel(c, 'wow', 9, true); } });
    // 손을 놓음: 엉덩이 자리는 그대로 두고 몸만 똑바로 선 기준으로 바꿈(그다음은 물리로 허우적)
    const hip = V(0, CAT_H * 0.3, 0), b = c.pos.clone().add(hip.clone().applyQuaternion(Rot)).sub(hip); c.sw = null; c.tilt = 0; c.pos.copy(b); c.doll.hang(null, null, true);
  }
  /** 아래 벽 발판에 배로 턱 걸쳤다가 버둥거리며 올라섬(푹신 쿠션으로 한 칸만 떨어질 때). 옆 끝에 자리가 없으면 false */
  async function drape(c, to) {
    const f = set.F[to], a = c.pos.x < stand(to).x ? -1 : 1, s = (f.f.item && !f.taken ? [-1] : [a, -a]).find((x) => set.side(to, x, true)); if (!s) return false;      // 물건은 오른쪽에 놓여 있음
    const e = set.side(to, s, true), w = V(s, 0, 0).applyQuaternion(q0.setFromAxisAngle(V(0, 1, 0), Math.atan2(e.n.x, e.n.z))).clone(), PEL = CAT_H * 0.295, h = { lay: 0, legs: [0, 0], nod: 0, look: 0, free: 0, pull: 0 }, at = (o, y) => e.p.clone().addScaledVector(w, o).addScaledVector(e.n, -0.04).add(V(0, y - PEL, 0)), s0 = c.pos.clone(), y0 = c.yaw, yaw = now.yaw + (Math.atan2(e.n.x, e.n.z) - now.yaw) * 0.5 - s * 0.95, b = at(0.04, 0.075), D = 0.36 + 0.1 * s0.distanceTo(b);
    sfx('fall', { d: D }); c.node = to; c.doll.hang(h, null, true); feel(c, 'wow', D + 0.35, true); const kick = (k, t0) => { const q = Math.sin(t0 * 14); h.legs = [k * (0.05 + 0.95 * q), k * (0.05 - 0.95 * q)]; };
    await run(D, (u, t0) => { c.pos.set(lerp(s0.x, b.x, smooth(u)), lerp(s0.y, b.y, u * u), lerp(s0.z, b.z, smooth(u)) + 0.22 * Math.sin(Math.PI * u)); c.yaw = lerp(y0, yaw, smooth(u * 1.3)); h.lay = smooth((u - 0.45) / 0.5); kick(0.8, t0); c.mix = [['Drape_Loop', 0, 1]]; });
    stepOn(c, to); land(c, 0.45); sfx('flop', { v: 0.8 }); puff(e.p, 8, 0.35); shakeT = t; shakeK = 0.6; feel(c, 'hurt', 0.5, true); h.lay = 1;
    // 스르르 미끄러지다 붙잡고, 버둥거리며 조금씩 올라탐
    await run(1.05, (_, r) => { const slide = smooth(r / 0.32), climb = smooth((r - 0.4) / 0.6); c.pos.copy(at(0.04 + 0.035 * slide - 0.10 * climb, 0.075 - 0.045 * slide + 0.06 * climb)); c.pos.y += 0.012 * Math.sin((r - 0.4) * 14) * climb; kick(smooth((r - 0.22) / 0.15) * (1 - 0.4 * climb), r); h.nod = -0.3 * climb; h.look = -s * 0.3 * climb; c.dizzy = 0; });
    stepOn(c, null); await mount(c, to, 0.34); c.arms = 0; c.pos.copy(stand(to)); c.yaw = yaw * 0.5; await arrive(c, to); c.doll.hang(null, null); return true;
  }
  /** 매달릴 높이가 없는 낮은 발판·쉼터·왕좌 앞(2026-12-25 사용자): 배로 턱 걸쳐 버둥거리다 → 쭈룩 미끄러져 바닥에 머리를 쿵 → 그 반동으로 뒤로 넘어가 데굴데굴(tumble). b = 굴러가 멈출 자리(null 이면 뒤로 한 바퀴만) */
  async function slip(c, at, b) {
    const o = set.F[at], from = c.pos.clone(), v = stand(at).sub(from).setY(0), open = (e) => !e || [[0.1, 0], [0.1, 0.1], [0.1, -0.1], [-0.12, 0]].every(([a, b]) => T.high(e.p.x + e.n.x * a + e.n.z * b, e.p.z + e.n.z * a - e.n.x * b) < e.p.y + 0.06), e0 = set.rim(at, stand(at), v.x, v.z), e = open(e0) ? e0 : set.rim(at, stand(at), 0, -1), n = e ? e.n : v.normalize().negate().clone(), p = e ? e.p : stand(at).addScaledVector(n, 0.25), PEL = CAT_H * 0.295;      // n = 뛰어온 쪽(바깥)
    const h = { lay: 0, legs: [0, 0], back: 0, nod: 0, look: 0, free: 0, pull: 0 }, floor = (q) => T.high(q.x, q.z), pos = (out, y) => { const q = p.clone().addScaledVector(n, out); q.y = Math.max(p.y + y, floor(q) + 0.07) - PEL; h.back = Math.acos(cl((q.y + PEL - floor(q)) / 0.17)); return q; };
    const a = pos(0.03, 0.07), yaw = Math.atan2(-n.x, -n.z), grip = { l: V(), r: V(), k: 0, to: V(0, -1, 0).addScaledVector(n, -0.4).normalize() };      // 가는 쪽을 봄: 뒤로 가면 뒷모습, 옆으로 가면 옆모습(2026-12-25 사용자)
    await leap(c, from, a, 0.25, { up: true, fast: 0.85, face: yaw }); const y0 = c.yaw; c.arms = 0; c.mix = [['Drape_Loop', 0, 1]]; c.doll.hang(h, null, true); sfx('flop', { v: 0.8 }); land(c, 0.4); puff(p, 7, 0.3); if (o) { set.load(at, true); set.load(at, false); }
    const w = V(Math.sin(yaw), 0, Math.cos(yaw)), u = V(Math.cos(yaw), 0, -Math.sin(yaw)); let said = false;
    // 턱(0.25초) → 배를 깔고 두 다리를 번갈아 크게 바둥바둥(0.9초) → 쭈룩: 턱이 발판 끝에 걸렸다가 빠지며 앞으로 엎어짐(0.47초) → 쿵
    const K0 = 0.22, K1 = 1.15, END = 1.62;
    await run(END, (_, s) => {
      const q = cl((s - K1) / (END - K1)), k = bump(s, K0, K1 + 0.08, 0.16), b = Math.sin((s - K0) * 15.5), dn = smooth(q / 0.7), slap = q ** 4; h.lay = smooth(s / 0.12); c.yaw = lerp(y0, yaw, smooth(s / 0.14));
      const o1 = lerp(0.03 - 0.035 * k, 0.43, q ** 1.5); c.pos.copy(pos(o1, 0.07 - 0.02 * smooth(s / 0.2) + 0.02 * k - 0.45 * dn)); c.pos.y += 0.008 * k * Math.abs(b);
      h.flat = 0.32 * k - 0.3 * dn * (1 - slap) + 0.62 * slap; h.back = lerp(lerp(h.back, Math.max(h.back, 0.95 + 0.4 * k), k), 1.3, dn); h.legs = [k * 0.85 * b, -k * 0.85 * b]; h.nod = -0.3 * k + 1.05 * slap; h.look = 0;
      grip.k = smooth((s - 0.2) / 0.15) * (1 - smooth((q - 0.55) / 0.15)); for (const [m, x] of [['l', 1], ['r', -1]]) grip[m].copy(p).addScaledVector(w, 0.12).addScaledVector(u, 0.06 * x).addScaledVector(n, -0.03 + 0.05 * dn).y += 0.03; c.doll.hang(h, grip, true);
      if (!said && s > K1 - 0.08) { said = true; sfx('stretch'); feel(c, 'wow', 9, true); }
    });
    const hd = V().setFromMatrixPosition(c.doll.B.Head.matrixWorld); hd.y = Math.max(floor(hd), hd.y - 0.12); fxOf(scene).impact(hd, CAT_H, 0.6); sfx('hit-hard'); puff(hd, 4, 0.3); shakeT = t; shakeK = 0.9; feel(c, 'hurt', 9, true);
    await run(0.14, (u) => { c.doll.setHeadSquash(1.6 * (1 - u * 0.5)); });
    await tumble(c, h, b, n, yaw, 0.25 + 0.85 + h.flat);
  }
  /** 뒤로 데굴데굴: 바닥에서 튕겨 올라 뒤로 넘어간 다음, 몸을 말고 땅을 따라 b 까지. f0 = 지금 앞으로 엎어진 각 */
  async function tumble(c, h, b, n, yaw, f0) {
    const PEL = CAT_H * 0.295, ARM = 0.13, R = 0.17, ax = (f, y) => V(Math.sin(y) * Math.sin(f), Math.cos(f), Math.cos(y) * Math.sin(f)), C0 = c.pos.clone().add(V(0, PEL, 0)).addScaledVector(ax(f0, yaw), ARM), to = b ? b.clone() : C0.clone().addScaledVector(n, 0.5), dh = Math.hypot(to.x - C0.x, to.z - C0.z), Th = b ? Math.min(1.9, 0.6 + 0.34 * dh) : 0.55, up = b && b.y > C0.y + 0.05;
    const mid = C0.clone().addScaledVector(n, Math.min(0.6, 0.25 + dh * 0.25)), way = (u, o) => { const e = u * (1.3 - 0.3 * u), k = 1 - e; return [k * k * C0.x + 2 * k * e * mid.x + e * e * to.x, k * k * C0.z + 2 * k * e * mid.z + e * e * to.z + o * Math.sin(Math.PI * e)]; };
    let out = 0; if (b) for (let o = 0; o < 1.8; o += 0.2) { let ok = true; for (let u = 0.1; u < 0.92 && ok; u += 0.04) { const [x, z] = way(u, o); ok = T.high(x, z) < Math.max(C0.y, b.y) + 0.12; } if (ok) { out = o; break; } }      // 벽을 뚫지 않는 길
    // 높이를 미리 셈: 튕겨 오른 뒤 떨어지고, 땅에 닿으면 땅을 따라감
    const ys = []; let y = C0.y, vy = 1.05;
    for (let k = 1; k < 260; k++) {
      const u = Math.min(1, k / 60 / Th), [x, z] = way(u, out); if (up) { ys.push(lerp(C0.y, b.y + R, u) + 1.5 * u * (1 - u)); if (u >= 1) break; continue; }
      vy -= 9.5 / 60; y += vy / 60; const g = T.high(x, z), d = Math.hypot(to.x - x, to.z - z); let fl = g < y + 0.15 ? g : -99; if (b && y > b.y) fl = Math.max(fl, d < 0.02 || fl < -9 ? (d < 0.3 ? b.y : fl) : lerp(fl, Math.max(fl, b.y), smooth((0.5 - d) / 0.25))); if (y < fl + R) { y = fl + R; vy = vy < -2.2 ? -vy * 0.22 : 0; } ys.push(y); if (u >= 1 && (!b || y <= b.y + R + 0.01 || vy === 0)) break;
    }
    const D = ys.length / 60, turns = b ? Math.max(1, Math.round(D * 1.2)) : 1, f1 = b ? -1.4 - 6.2832 * turns : -6.2832, yaw1 = b && dh > 0.15 ? Math.atan2(C0.x - to.x, C0.z - to.z) : yaw, dy = Math.atan2(Math.sin(yaw1 - yaw), Math.cos(yaw1 - yaw)); let dust = 0.3;
    c.mix = [['Tumble_Loop', 0, 1]]; h.tuck = 0; h.pitch = f0; sfx('swish'); if (b && D > 0.9) sfx('rock', { d: 0.3, v: 0.5 });
    await run(D, (u, s) => {
      const k = Math.min(ys.length - 1, s * 60), i = Math.floor(k), yy = lerp(ys[i], ys[Math.min(ys.length - 1, i + 1)], k - i), [x, z] = way(Math.min(1, s / Th), out); h.pitch = lerp(f0, f1, u * (1.25 - 0.25 * u)); h.tuck = smooth(s / 0.28) * (1 - smooth((u - 0.88) / 0.12)); c.yaw = yaw + dy * smooth(s / 0.45); c.dizzy = b ? smooth((s - 0.1) / 0.2) : 0;
      c.pos.set(x, yy + 0.085 * Math.abs(Math.cos(h.pitch)) * smooth(s / 0.15), z).addScaledVector(ax(h.pitch, c.yaw), -ARM); c.pos.y -= PEL; if (b) c.pos.lerp(b, smooth((u - 0.85) / 0.15)); c.doll.hang(h, null, true); c.doll.setHeadSquash(0.8 * Math.max(0, 1 - s / 0.15));
      if (b && s > dust && yy - T.high(x, z) < R + 0.05) { dust = s + 0.16; puff(V(x, yy - R, z), 2, 0.12); }
    });
    c.doll.hang(null, null, true);
  }
  /** 칸까지 못 미쳐 매달렸다가 아래 칸으로 떨어짐. at = 매달리는 칸, to = 떨어지는 칸, hang = 매달리는 시간(오이에 놀라 튀어 오르면 0, 바로 떨어지면 null). how 'fling' = 싸움구름에서 튕겨 나감 */
  async function fall(i, at, to, { hang = 1.1, how = null } = {}) {
    let low = false; const c = C[i], o = set.F[at], trap = how === 'trap' && o, g = o ? null : stand(at).add(V(0, -CAT_H * (HAND + 0.24), 0.16)); c.busy = true;
    if (hang) {
      if (trap) { c.y0 = c.pos.y; set.sink(at); sfx(o.wall ? 'appear-down' : 'appear-up'); await startle(c); await wait(0.12); } const G = c.doll.half && gripOf(c, at, trap);
      if (G) { await hangOn(c, G); if (trap) wait(0.35).then(() => set.out(at)); if (set.F[to]?.wall) { stepOn(c, null); if (await drape(c, to)) return; } }
      else if (c.doll.half) { low = !set.F[to]?.wall; stepOn(c, null); c.node = to; await slip(c, at, low ? spot(c, to) : null); if (trap) wait(0.35).then(() => set.out(at)); if (!low && await drape(c, to)) return; }
      else {      // 예전 고양이는 전과 같음
      const p = g || hangAt(at, !!trap);
      await leap(c, c.pos.clone(), p, 0.25, { up: true, fast: 0.85 });
      sfx('stretch'); await run(hang, (u, s) => { dangle(c, p, s); c.pos.y -= 0.10 * smooth((u - 0.75) * 4); }); if (trap) wait(0.35).then(() => set.out(at)); }
    }
    if (hang === 0) { if (how === 'fling') { c.pos.y += 0.14; await fly(c, to, 0.8, 3); } else await launch(c, to); }
    stepOn(c, null); c.tilt = 0;
    c.node = to; const s0 = c.pos.clone(), b = spot(c, to);
    if (hang !== 0 && !low) { sfx('fall'); feel(c, 'wow', 9, true); } if (hang !== 0 && !low) await run(0.4 + 0.09 * s0.distanceTo(b), (u) => { c.pos.set(lerp(s0.x, b.x, u), lerp(s0.y, b.y, u * u), lerp(s0.z, b.z, u) + 0.5 * Math.sin(Math.PI * u)); c.mix = [['Hit_Knockback', lerp(0.05, 0.3, u), 1]]; c.arms = 1 - u; c.tilt = -0.7 * Math.sin(Math.PI * u); });
    c.arms = c.tilt = 0; if (c.doll.half) c.yaw = 0; feel(c, null); land(c, 0.5); sfx('flop'); puff(c.pos, 10, 0.5); shakeT = t; stepOn(c, to); settle();
    await run(c.doll.half ? 1.5 : 1.0, (u) => { c.dizzy = 1; c.mix = [['Hit_Knockback', lerp(0.3, 0.82, smooth(u * 2.5)), 1]]; });
    await run(1.2, (u, s) => { c.dizzy = 1 - u; c.mix = [['Hit_Knockback', 0.82, cl(1 - s / 0.2)], ['LayToIdle', s * 1.25, cl(s / 0.2)]]; });
    c.dizzy = 0; c.mix = null; c.q = 0; c.busy = false; c.doll.hang?.(null, null);
  }
  /** 털뭉치 던지기 */
  async function throwYarn(i, j) { const a = C[i].pos.clone().add(V(0, 0.4, 0)), c = C[j]; yarn.visible = true; sfx('swish'); await run(0.5 + a.distanceTo(c.pos) * 0.05, (u) => { yarn.position.lerpVectors(a, v1.copy(c.pos).add(v2.set(0, 0.3, 0)), u); yarn.position.y += Math.sin(Math.PI * u) * 1.2; yarn.rotation.x = u * 12; }); yarn.visible = false; sfx('hit-soft'); land(c, 0.4); puff(c.pos); feel(c, 'hurt', 1.6); feel(C[i], 'smug', 2.2); }
  /** 낙석: d 초 동안 고양이에게 떨어짐. dodged() 가 참이 되면 고양이가 옆으로 비켰다가 돌아옴. 반환 = 떨어지기 전에 피했는지 */
  async function rock(i, d, dodged) {
    const c = C[i], a = c.pos.clone(); let at = null; stone.visible = true; c.busy = true; feel(c, 'wow', d + 0.15); sfx('rock', { d: Math.max(0, d - 1.1) });
    const side = (s) => { if (at == null) return; const u = cl((s - at) / 0.22); c.pos.copy(a).add(v1.set(0.42 * smooth(u), 0.22 * Math.sin(Math.PI * u), 0)); };
    await run(d, (u, s) => { if (at == null && dodged()) at = s; side(s); stone.position.copy(a).add(v2.set(0, 0.4 + 6 * (1 - u * u), 0.05)); stone.rotation.set(u * 5, u * 3, 0); });
    if (at == null && dodged()) at = d; sfx(at == null ? 'hit-hard' : 'land'); feel(c, at == null ? 'hurt' : 'joy', 1.8); shakeT = t; puff(a, 9, 0.5);
    await run(0.7, (u, s) => { side(d + s); stone.position.copy(a).add(v2.set(-0.7 * u, 0.4 + 1.2 * u - 7 * u * u, 0.05 + 1.6 * u)); stone.rotation.x += 0.1; if (at == null && s > 0.05) stone.visible = u < 1; }); stone.visible = false;
    if (at != null) { const b = c.pos.clone(); await run(0.25, (u) => { c.pos.lerpVectors(b, a, smooth(u)); }); } c.busy = false; settle(); return at != null;
  }
  /** 두 고양이가 한 칸에서 치고받음 = 싸움구름(brawl-cloud.js). i 는 왼쪽, j 는 오른쪽. 반환 {hit(0|1) 그쪽 주인이 한 번 흔듦, lean(왼쪽이 앞선 정도 0~1), end() 터지는 순간 풀리는 약속} */
  function brawl(i, j, id) {
    for (const c of [C[i], C[j]]) { c.arms = c.tilt = 0; if (c.foot !== id) { stepOn(c, null); stepOn(c, id); } }
    fight.start(C[i], C[j], stand(id), () => { set.load(id, false); set.load(id, true); }); return fight;
  }
  /** 구름이 걷히며 이긴 고양이: 휘리릭 돌던 것이 풀려 앞을 보고 서고, 두 팔을 번쩍 들며 한 번 폴짝 */
  async function proud(i, id) {
    const c = C[i], p = spot(c, id), A = 18.85, K = 3.7, D = 0.62; c.busy = true; c.node = id; c.tilt = 0; c.mix = null; feel(c, 'joy', 2.4); if (c.foot !== id) stepOn(c, id);
    await run(D, (u) => { const k = 1 - u; c.pos.copy(p); c.yaw = A * k * k + K * k; c.q = -0.14 * k; fight.smear(c, -(2 * A * k + K) / D); }); fight.smear(c, 0); sfx('get');
    await run(0.85, (u, s) => { c.yaw = -(K / D / 15) * Math.exp(-6 * s) * Math.sin(15 * s); c.arms = smooth(s / 0.12) * smooth((0.85 - s) / 0.15); const h = cl((s - 0.1) / 0.34); c.pos.copy(p).y += 0.16 * Math.sin(Math.PI * h); c.q = h > 0 && h < 1 ? -0.1 * Math.sin(Math.PI * h) : 0; if (h >= 1 && !c.up) { c.up = true; land(c, 0.25); puff(c.pos, 6, 0.3); set.load(id, false); set.load(id, true); } });
    c.up = false; c.arms = c.yaw = c.q = 0; c.pos.copy(p); c.busy = false; settle();
  }
  const cheer = (i, on = true) => { C[i].dance = on; };
  // ───────── 엔딩(throne-tower.js 캣타워 · rest-poses.js 쉬는 자세) ─────────
  let tower = null; const loungeP = loadProps('lounge');
  /** n 등의 쉬는 자세로 들어감. dip = 앉은 자리가 출렁이는 정도 */
  const relax = (c, n, dip = null) => { c.dance = false; c.busy = true; c.mix = null; feel(c, { 1: 'smug', 2: 'joy', 4: 'sad' }[n], 1e9); c.rest = { P: restPose(c.doll, c.root, n, CAT_H), t0: t, y0: c.yaw, dip }; };
  /** 폴짝 뛰어 왕좌에 앉음 */
  async function sit(i) { const c = C[i], a = c.pos.clone(), b = stand(route.top).add(V(0, 0.02, -0.03)); c.dance = false; c.busy = true; stepOn(c, null); await run(0.42, (u) => { c.pos.lerpVectors(a, b, smooth(u)); c.pos.y += 0.24 * Math.sin(Math.PI * u); c.mix = [['Jump_Loop', u * 0.5, 1]]; }); relax(c, 1); land(c, 0.3); sfx('land'); }
  /** 왕좌 밑이 열리고 캣타워로 솟음. first = 1등 */
  async function towerUp(first) {
    const c = C[first], y0 = c.pos.y; tower = createTower({ G: await loungeP, mat: propMaterial(sky, { rim: 0.4, color: '#fff3ea' }), scene, at: throneAt, throne: plants.group.getObjectByName('Throne'), run, wait, puff, shake: (k) => { shakeT = t; shakeK = k; } });
    for (const o of C) if (o !== c) { o.busy = true; stepOn(o, null); o.node = null; o.root.visible = false; o.hide = true; }
    for (const m of board.children) if (m.userData.ends?.some((p) => Math.hypot(p.x - throneAt.x, p.z - throneAt.z - 0.22) < 2.3 && Math.abs(p.y - throneAt.y) < 1)) m.visible = false;      // 그 자리로 올라오던 덩굴도
    const gone = set.clearRound(throneAt.clone().add(V(0, 0, 0.22)), 2.3); for (const o of gone) puff(o.position, 6, 0.3); run(0.35, (u) => { for (const o of gone) o.scale.setScalar(Math.max(0.001, 1 - u * u)); }).then(() => { for (const o of gone) o.visible = false; });
    const ride = (y) => { c.pos.y = y0 + y; }; await tower.open(ride); await tower.rise(ride); land(c, 0.25); for (let n = 2; n <= 4; n++) { await tower.sprout(n); await wait(0.05); }
  }
  /** n 등(2~4)이 옆에서 나타나 제 자리로 폴짝폴짝 올라 쉼 */
  async function towerSeat(i, n) {
    const c = C[i], s = tower.seat(n), side = { 2: [[-2.0, 1.55], [-1.6, 1.4]], 3: [[2.05, 1.5], [1.7, 1.3]], 4: [[1.1, 1.9], [0.9, 1.6]] }[n]; let from = null;
    for (const [x, z] of side) { const h = T.high(throneAt.x + x, throneAt.z + z); if (Math.abs(h - throneAt.y) < 0.6) { from = V(throneAt.x + x, h, throneAt.z + z); break; } } from ||= throneAt.clone().add(V(side[1][0], 0, side[1][1]));
    c.hide = false; c.root.visible = true; c.q = c.arms = c.tilt = 0; c.mix = null; c.pos.copy(from); land(c, 0.35); sfx('appear-up', { v: 0.7 }); puff(from, 10, 0.45); await wait(0.3); const mid = from.clone().lerp(s, 0.5); mid.y = Math.max(T.high(mid.x, mid.z), throneAt.y - 0.2); if (Math.abs(mid.y - throneAt.y) < 0.6 && n !== 4) { await leap(c, from, mid, 0.25, { fast: 0.85 }); land(c, 0.25); puff(c.pos, 5, 0.25); }
    await leap(c, c.pos.clone(), s, 0.38, { up: s.y - c.pos.y > 0.6 }); c.arms = 0; c.pos.copy(s); tower.bounce(n); land(c, 0.3); sfx('land'); puff(s, 6, 0.3); relax(c, n, () => tower.dip(n)); await wait(0.75);
  }
  const stars = createDizzy(scene, C.length), heads = C.map((c) => headOf(c.doll));
  const up = V(), v1 = V(), v2 = V(), q0 = new THREE.Quaternion(), q1 = new THREE.Quaternion();
  /** 팔을 위로(k 만큼): 위팔 뼈가 아래팔을 향하는 방향을 위로 돌림 */
  function raise(c, k) {
    const Bn = c.doll.B; c.root.updateMatrixWorld(true);
    for (const s of ['l', 'r']) {
      const a = Bn[`upperarm_${s}`], b = Bn[`lowerarm_${s}`]; if (!a || !b) continue;
      v1.setFromMatrixPosition(a.matrixWorld); v2.setFromMatrixPosition(b.matrixWorld).sub(v1).normalize(); up.set(s === 'l' ? 0.25 : -0.25, 1, 0.1).normalize().applyQuaternion(c.root.quaternion);
      q0.setFromUnitVectors(v2, up); q1.identity().slerp(q0, k); a.parent.getWorldQuaternion(q0); a.quaternion.premultiply(q0.clone().invert().multiply(q1).multiply(q0)); a.updateMatrixWorld(true);
    }
  }
  let shakeT = -9, shakeK = 1;
  const cage = createCage({ G: cageGeo, mat: propMaterial(sky, { rim: 0.4, color: '#fff3ea' }), scene, cam, at: throneAt, high: T.high, crownGeo, run, wait, puff, shake: (k) => { shakeT = t; shakeK = k; } });
  const fight = createBrawl({ scene, cam, H: CAT_H, now: () => t, shake: (k) => { shakeT = t; shakeK = k; } });
  function drawCat(c) {
    const b = t - c.qT, q = c.q + (b < 1.2 ? c.amp * Math.exp(-7 * b) * Math.cos(b * 21) : 0);
    if (!c.rest || c.doll.half) c.doll.poseMix(c.mix || [[c.dance ? 'Dance_Loop' : 'Idle_Loop', t + c.i * 0.7, 1]]); if (!c.rest) c.doll.swish(t, 1);
    c.root.position.copy(c.pos); if (c.foot != null) c.root.position.y += set.lift(c.foot); c.root.rotation.set(0, c.yaw, c.tilt); if (c.sw) c.root.quaternion.premultiply(c.sw); c.root.scale.set(S0 * (1 + q * 0.5), S0 * (1 - q), S0 * (1 + q * 0.5)); if (c.doll.half) c.doll.arms(c.arms); else if (c.arms > 0 && !c.rest) raise(c, c.arms);
    if (c.rest) { const k = (t - c.rest.t0) / 0.55; if (c.rest.dip) c.root.position.y += c.rest.dip(); c.root.rotation.y = lerp(c.rest.y0, c.rest.P.yaw, smooth(k)); c.rest.P.update(t + c.i * 1.7, k); }
    fight.stick(c); (c.pinAt ? v1.copy(c.pinAt) : v1.copy(c.pos).add(v2.set(0, CAT_H * (1 - q) + 0.1 + (c.rest ? 0 : c.doll.lift?.() || 0), 0))).project(cam); c.pin.style.transform = `translate(${((v1.x * 0.5 + 0.5) * tv.clientWidth).toFixed(1)}px, ${((0.5 - v1.y * 0.5) * tv.clientHeight).toFixed(1)}px) translate(-50%, -100%)`; c.pin.classList.toggle('on', v1.z < 1 && !c.hide);
  }

  // ───────── 카메라 ─────────
  const now = { p: V(0, 9, 0), d: 46, yaw: 0, pit: 0.2 }, goal = { p: V(0, 9, 0), d: 46, yaw: 0, pit: 0.2 }; let ease = 3.2;
  let track = null, view = [];   // 따라갈 고양이 · 지금 화면에 담는 점들
  const dirOf = (yaw, pit) => V(Math.sin(yaw) * Math.cos(pit), Math.sin(pit), Math.cos(yaw) * Math.cos(pit));
  const seen = (p, dir, d) => { for (let s = 0.5; s < d; s += 0.22) if (T.high(p.x + dir.x * s, p.z + dir.z * s) > p.y + 0.25 + dir.y * s) return false; return true; };
  /** 점들이 다 들어오게. 땅에 가리는 점이 가장 적은 방향을 고르고, 비슷하면 지금 방향에 가까운 쪽 */
  function frame(pts, { min = 6, pad = 1.35, side = 0, cut = false } = {}) {
    min *= NEAR; pad *= 0.88;
    const box = new THREE.Box3().setFromPoints(pts), mid = box.getCenter(V()), tan = Math.tan(cam.fov * Math.PI / 360);
    let best = null; view = pts.map((p) => p.clone());
    for (const yaw of [0, 0.3, -0.3, 0.6, -0.6, 0.9, -0.9]) for (const pit of [0.2, 0.36, 0.08, 0.55, 0.75]) {
      const dir = dirOf(yaw, pit), r = V(Math.cos(yaw), 0, -Math.sin(yaw)), w = V().crossVectors(dir, r); let hx = 0, hy = 0, near = 0;
      for (const p of pts) { v1.copy(p).sub(mid); hx = Math.max(hx, Math.abs(v1.dot(r))); hy = Math.max(hy, Math.abs(v1.dot(w))); near = Math.max(near, v1.dot(dir)); }
      const d = Math.max(min, near + pad * Math.max((hy + 0.45) / tan / TALL, (hx + 0.5) / tan / cam.aspect / ROOM)), hid = pts.filter((p) => !seen(p, v2.copy(mid).addScaledVector(dir, d).sub(p).normalize().clone(), d)).length;
      const cost = hid * 3 + Math.abs(yaw) * 0.9 + Math.abs(pit - 0.2) * 0.9 + Math.abs(yaw - goal.yaw) * 0.25 + (T.high(mid.x + dir.x * d, mid.z + dir.z * d) > mid.y + dir.y * d - 0.5 ? 9 : 0);
      if (!best || cost < best.cost) best = { cost, yaw, pit, d, hid };
    }
    goal.p.copy(mid); goal.d = best.d; goal.yaw = best.yaw; goal.pit = best.pit; goal.side = side; ease = 3.2; if (cut) jump(); return best;
  }
  // 섬 전체: 두 귀와 그 위의 돌문·큰 나무까지 다 보이는 거리(2026-12-25 사용자)
  function overview(cut) { goal.p.set(-0.5, 13, -9); goal.d = 60; goal.yaw = 0; goal.pit = 0.2; ease = 2.2; if (cut) jump(); }
  const jump = () => { now.p.copy(goal.p); now.d = goal.d; now.yaw = goal.yaw; now.pit = goal.pit; };

  function follow(i, d = 4.9) { track = i == null ? null : { c: C[i], d }; }

  // ───────── 칸 위 숫자 표 ─────────
  let marks = [];
  /** list = [{id, text, on(고른 길), low(고른 원판 앞 아래쪽에)}] */
  function showMarks(list) {
    const box = tv.querySelector('#bmarks'); box.innerHTML = ''; marks = list.map((m) => { const e = document.createElement('div'); e.className = 'bmark' + (m.on ? ' on' : '') + (m.big ? ' big' : ''); e.dataset.id = m.id; e.innerHTML = `<i>${m.text === '?' ? '?' : en(String(m.text))}</i>`; box.append(e); return { e, low: m.low && !m.at, p: m.at || stand(m.id).add(m.low ? V() : V(0, m.big ? 0.62 : m.text === '?' ? 0.5 : 0.02, 0.2)) }; });
  }

  const sR = V().crossVectors(V(0, 1, 0), toSun).normalize(), sU = V().crossVectors(toSun, sR).normalize(), clouds = [];
  function fitShadow(p, half) { const k = sun.shadow.camera; if (Math.abs(k.right - half) > 0.01) { k.left = k.bottom = -half; k.right = k.top = half; k.near = 1; k.far = 150; k.updateProjectionMatrix(); } const px = 2 * half / sun.shadow.mapSize.x; sun.target.position.set(0, 0, 0).addScaledVector(sR, Math.round(p.dot(sR) / px) * px).addScaledVector(sU, Math.round(p.dot(sU) / px) * px).addScaledVector(toSun, p.dot(toSun)); sun.position.copy(sun.target.position).addScaledVector(toSun, 75); }
  let last = clock(), shade = false;      // shade: 그림자 지도는 두 장에 한 번만 다시 그림(섬과 나무가 그림의 절반 가까운 일)
  /** look = false 이면 움직임만 계산하고 그리지 않음(시험용: 시간을 빨리 넘길 때) */
  function draw(look = true) {
    const n = clock(), dt = Math.min(0.1, n - last); last = n; t = n;
    for (const j of [...jobs]) { const s = t - j.t0, u = j.d > 0 ? cl(s / j.d) : 1; j.fn(u, s); if (u >= 1) { jobs.delete(j); j.ok(); } }
    set.update(t, cam.position, now.d > 26 ? [] : track ? [0, 0.3, 0.7].map((h) => track.c.pos.clone().add(v2.set(0, h, 0))) : view.filter((p) => ![...set.hidden].some((id) => stands[id].distanceTo(p) < 0.3)));
    if (track) { goal.p.copy(track.c.pos).add(v1.set(0, 0.5, 0)); goal.d = track.d; ease = 5; const dir = dirOf(goal.yaw, goal.pit); if (!seen(track.c.pos, dir, goal.d)) { for (const [y, p] of [[0, 0.36], [0.5, 0.3], [-0.5, 0.3], [0, 0.7], [0.9, 0.5], [-0.9, 0.5], [0, 1]]) if (seen(track.c.pos, dirOf(y, p), goal.d)) { goal.yaw = y; goal.pit = p; break; } } }
    const k = 1 - Math.exp(-ease * dt); now.p.lerp(goal.p, k); now.d = Math.exp(lerp(Math.log(now.d), Math.log(goal.d), k)); now.yaw = lerp(now.yaw, goal.yaw, k); now.pit = lerp(now.pit, goal.pit, k);
    cam.position.copy(now.p).addScaledVector(dirOf(now.yaw, now.pit), now.d); cam.lookAt(now.p);
    const sh = t - shakeT; if (sh < 0.5) { const a = 0.05 * shakeK * (1 - sh * 2) ** 2; cam.position.x += a * Math.sin(sh * 60); cam.position.y += a * Math.sin(sh * 47); } else shakeK = 1;
    if (Math.abs(shift - shiftTo) > 1e-4) { shift = lerp(shift, shiftTo, k); cam.setViewOffset(vw, vh, 0, shift * vh, vw, vh); }
    cam.updateMatrixWorld(); T.update(t); tower?.update(t, cam); v1.set(cam.position.x - Math.sin(now.yaw) * 390, cam.position.y, cam.position.z - Math.cos(now.yaw) * 390).project(cam); sky.uHorizon.value = v1.y * 0.5 + 0.5;
    fitShadow(now.p, cl(now.d * 0.62, 7, 34));
    fight.update(now.yaw); for (const c of C) { drawCat(c); stars.set(c.i, c.dizzy > 0 ? headTop(heads[c.i], 0.15, v1) : v1, c.dizzy, t, cam); }
    for (const m of marks) { const z = m.low ? farK(cam.position.distanceTo(m.p)) : 1; if (m.low) { v1.set(0, -0.12 - 0.24 * (z - 1), 0.42 + 0.2 * (z - 1)).add(m.p); } else v1.copy(m.p); v1.project(cam); m.e.style.transform = `translate(${((v1.x * 0.5 + 0.5) * tv.clientWidth).toFixed(1)}px, ${((0.5 - v1.y * 0.5) * tv.clientHeight).toFixed(1)}px) translate(-50%, -50%) scale(${(1 - 0.25 * (z - 1)).toFixed(2)})`; }
    path.update(t); if (cool) warmed.on(); T.trim(cam); set.trim(cam);
    if (look) { renderer.shadowMap.autoUpdate = false; renderer.shadowMap.needsUpdate = shade = !shade; film.render(scene, cam, now.d); tower?.over(renderer, cam); if (cool) { cool(); warmed.off(); cool = null; } }
  }
  const film = createFilm(renderer, sky); let cool = fight.warm(C, V(-0.5, 10.4, -9).lerp(stand(route.start), 0.5));      // 첫 장(가려져 있을 때)에 싸움구름과 고른 길을 미리 준비
  await document.fonts.load('100px Kedu', '칸').catch(() => {}); const path = createRoute({ scene, cam, stand, high: T.high, dots: set.lend, sunk: (id, from) => set.F[id]?.pull0 > from }), warmed = path.warm(stand(route.start).add(V(0, 0.4, 0)));
  /** 차례인 고양이 머리 위: 남은 칸 수(없으면 다시 이름표) */
  function count(i, n) { const e = C[i].pin, on = n > 0; if (on && e.dataset.n === String(n)) return; e.dataset.n = on ? n : ''; e.classList.toggle('go', on); e.innerHTML = on ? en(String(n)) : en(`${C[i].slot + 1}P`); if (on) e.firstChild.animate([{ scale: 0.5 }, { scale: 1.35, offset: 0.35 }, { scale: 0.92, offset: 0.65 }, { scale: 1 }], { duration: 420, easing: 'ease-out' }); }
  let shift = SHIFT, shiftTo = SHIFT, vw = 16, vh = 9;
  function resize(w, h, pr) { vw = w; vh = h; cam.aspect = w / h; cam.setViewOffset(w, h, 0, shift * h, w, h); sky.uRes.value.set(w * pr, h * pr); }
  function dispose() { renderer.shadowMap.autoUpdate = true; scene.remove(T.group); tower?.dispose(); C.forEach((c) => { c.root.visible = true; c.rest?.P.off(); }); film.dispose(); cage.dispose(); fight.dispose(); path.dispose(); stars.dispose(); plants.group.traverse((o) => { if (o.isInstancedMesh) o.dispose(); }); board.traverse((o) => o.geometry?.dispose()); sun.shadow.map?.dispose(); C.forEach((c) => { c.pin.remove(); c.root.remove(c.doll.object); }); showMarks([]); }
  return {
    mugs: () => mugshots(renderer, scene, C, CAT_H, S0), scene, cam, C, feel: (i, ...a) => feel(C[i], ...a), stand, links: data.links, high: T.high, run, wait, hop, fall, place, cheer, sit, towerUp, towerSeat, get tower() { return tower; }, center: () => { shiftTo = 0; }, push: (k, e) => { goal.d *= k; ease = e; }, cage, frame, overview, follow, showMarks, path: (i, L, end) => { path.show(C[i], L, end); for (const c of C) c.pin.classList.toggle('shy', !!path.text && c !== C[i]); }, get trail() { return path.text; }, ring: (i) => path.ring(i == null ? null : C[i]), count, mark: (id) => tv.querySelector(`#bmarks [data-id="${id}"]`), addCrown: set.addCrown, takeCrown: set.takeCrown, scare: set.scare, brew: set.brew, setFog: set.setFog, setSigns: set.setSigns, cloudAt: set.cloudAt, set, throwYarn, rock, brawl, proud, draw, resize, dispose, now, goal, seen: (id) => { const p = stand(id); return seen(p, dirOf(0, 0.2), 12); }, puff };
}
