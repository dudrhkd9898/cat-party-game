// 개인전 미니게임 "어부 옷 염색하기" 화면(2026-12-25 첫 판). 규칙 game/dye-rules.js, 뼈대 mini-kit.js.
// 넷이 똑같은 자리(기준 그림 art/reference/dye-station-gemini-2026-12-25.png)를 하나씩: 통·선반·유리병 넷·옷걸이·디딤대 = props/dye.glb(tools/props/make_dye.py).
// 네 자리는 한 바닥 위에 2×2 로 멀찍이 놓고 평행 카메라 하나로 봄 → 넷으로 나눈 화면이 되고, 던진 물감이 칸을 넘어 날아감.
// 가운데 말풍선 = 어부가 바라는 색. 통의 물과 말풍선의 옷은 빛을 받지 않는 색 그대로라 눈으로 견줄 수 있음.
import './senses.js';
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { runMini, W } from './mini-kit.js';
import { only } from './mini-scenes.js';
import { createDye, dyeBot, mixHex, mixRGB, DYE as D, PAINT, CLOTH } from './game/dye-rules.js';
import { loadProps } from './props.js';
import { loadBoss, BOSS_TALL } from './boss.js';
import { tinted } from './fish-scene.js';
import { photo } from './mugs.js';
import { sfx } from './sfx.js';
import { icon } from './mini-icons.js';
import { addCss } from './ui-look.js';
import { setTimeout } from './pause.js';
import { clothSvg } from './own-pads.js';
import { clamp01, lerp, smooth, TAU, rng } from './game/mini-util.js';

const SIZE = 0.66, PITCH = 32, V0 = -0.46, PH = 1.86, SN = Math.sin(PITCH * Math.PI / 180), CS = Math.cos(PITCH * Math.PI / 180), ROW = PH / SN, WALL_Y = 0.68, WALL_H = (V0 + PH - WALL_Y * SN) / CS;
const JX = [-0.405, -0.135, 0.135, 0.405], JAR_H = 0.655, JAR_Y = 0.42, SPOUT = [0.183, 0.67], TUB_R = 0.49, CAT = [0.96, -0.02, 0.249], HANG = { hat: 0.70, vest: 0.53, apron: 0.47 }, HX = -0.98;
const V = (x, y, z) => new THREE.Vector3(x, y, z), C = (h) => new THREE.Color(h), CREAM = '#f3e7d4', NAME = { hat: 'Hat', vest: 'Vest', apron: 'Apron' };

// ───────── 옷 그림(말풍선·점수판·휴대폰 버튼): 3D 옷과 같은 선 ─────────
const CSS = `
.dy { position: absolute; inset: 0; pointer-events: none; font-family: 'Kedu', 'Jua', sans-serif; color: #5a3427; } .mk.intro .dy > :not(.dtalk) { display: none; } .dy .cl { display: block; width: 100%; height: 100%; overflow: visible; }
.dy .bx, .dy .by { position: absolute; background: #fff6df; box-shadow: 0 0 0 max(1px, .13cqw) #a8794f; } .dy .bx { left: 0; right: 0; top: 50%; height: .7cqw; margin-top: -.35cqw; } .dy .by { top: 0; bottom: 0; left: 50%; width: .7cqw; margin-left: -.35cqw; }
.dy.bye .card, .dy.bye .want { opacity: 0 !important; transition: opacity .25s; }
.dy .want { position: absolute; left: 50%; top: 50%; width: 32cqh; height: 32cqh; margin: -16cqh; box-sizing: border-box; border: 1.1cqh solid #fff; border-radius: 50%; background: radial-gradient(circle at 50% 40%, #fffdf6 40%, #ffeecb 100%); box-shadow: 0 0 0 .45cqh #a8794f, 0 1.2cqh 0 .45cqh #a8794f, 0 2.6cqh 3cqh #3b1d5e40; transition: transform .45s cubic-bezier(.3, 1.6, .5, 1); }
.dy .want .cl { position: absolute; left: 14%; top: 11%; width: 72%; height: 72%; } .dy .want img { position: absolute; right: -6.5cqh; bottom: -5.5cqh; width: 15cqh; height: 15cqh; box-sizing: border-box; border: .8cqh solid #fff; border-radius: 50%; background: linear-gradient(180deg, #ffd9b8, #ffb98f); box-shadow: 0 0 0 .4cqh #a8794f, 0 .9cqh 0 .4cqh #a8794f; transition: transform .3s cubic-bezier(.3, 1.8, .5, 1); } .dy .want.show { transform: scale(1.75); } .dy .want.hop img { transform: translateY(-1.6cqh) rotate(-5deg) scale(1.08); }
.dy .pn { position: absolute; width: 50%; height: 50%; } .dy .mine { position: absolute; top: 3cqh; display: flex; gap: .9cqh; } .dy .mine i { width: 6.6cqh; height: 6.6cqh; opacity: .38; } .dy .mine i.on { opacity: 1; animation: dypop .5s cubic-bezier(.3, 1.7, .5, 1) both; } .dy .mine b { display: flex; align-items: center; gap: .5cqh; height: 5.4cqh; margin-top: .6cqh; padding: 0 1.8cqh; border: .5cqh solid #fff; border-radius: 9cqh; box-sizing: border-box; background: var(--c); box-shadow: 0 0 0 .3cqh color-mix(in srgb, var(--c) 55%, #3a1a50), 0 .8cqh 0 .3cqh color-mix(in srgb, var(--c) 55%, #3a1a50); color: #fff; font: 400 3.6cqh/1 'Kedu', 'Jua', sans-serif; } .dy .mine b .ic { width: 3.6cqh; height: 3.6cqh; color: #ffd23f; stroke-width: 0; } .dy .mine u { text-decoration: none; min-width: 2.2cqh; text-align: right; } .dy .pn.R .mine { flex-direction: row-reverse; }
.dy .pn.L .mine { left: 1.4cqw; } .dy .pn.R .mine { right: 1.4cqw; } .dy .pn.B .mine { top: 3.4cqh; } .dy .pn .mine.low { top: auto; bottom: 1.8cqh; flex-direction: row; } .dy .mine.low i { width: 5.8cqh; height: 5.8cqh; }
.dy .card { position: absolute; left: 50%; top: 46%; transform: translate(-50%, -50%); display: flex; align-items: center; gap: 1cqw; padding: .8cqh 2cqh .8cqh 1.6cqh; border: .7cqh solid #fff; border-radius: 4cqh; background: linear-gradient(180deg, #fffffa, #fff3d2 46%, #ffe6b4); box-shadow: 0 0 0 .4cqh var(--c), 0 1.1cqh 0 .4cqh var(--c), 0 2.4cqh 3cqh #3b1d5e40; animation: dycard .5s cubic-bezier(.3, 1.6, .5, 1) both; } .dy .card span { width: 15cqh; height: 15cqh; } .dy .card b { min-width: 13cqh; text-align: center; font: 400 11.5cqh/1 'Kedu', 'Jua', sans-serif; color: var(--c); }
.dy .card.best { border-color: #ffd23e; } .dy .card .ic { position: absolute; right: -3cqh; top: -4cqh; width: 9cqh; height: 9cqh; color: #ffc21f; stroke: #fff; stroke-width: 1.4; opacity: 0; } .dy .card.best .ic { opacity: 1; animation: dypop .5s cubic-bezier(.3, 1.7, .5, 1) both; }
@keyframes dycard { from { scale: .2; opacity: 0; } } @keyframes dypop { 0% { transform: scale(.2) rotate(-30deg); } }
.dy .dtalk { position: absolute; width: 62cqh; height: 24cqh; display: flex; gap: 2cqh; padding: 2.4cqh 3.4cqh; box-sizing: border-box; border-radius: 9cqh; background: #fffdf6; box-shadow: 0 0 0 .6cqh #a8794f, 0 1.6cqh 0 .6cqh #a8794f; transform-origin: 12% 110%; } .dy .dtalk::after { content: ''; position: absolute; left: 7cqh; bottom: -4.6cqh; width: 6cqh; height: 6cqh; background: #fffdf6; clip-path: polygon(0 0, 100% 0, 10% 100%); } .dy .dtalk[hidden] { display: none; }`;

/** 통의 물: 섞기 전에는 넣은 만큼씩 얼룩덜룩, 저을수록 한 색으로. 빛을 받지 않음 */
const liquidMat = () => new THREE.ShaderMaterial({ uniforms: { uC: { value: [C('#f3fafb'), ...PAINT.map(C)] }, uA: { value: [1, 0, 0, 0, 0] }, uF: { value: C('#f3fafb') }, uM: { value: 1 }, uT: { value: 0 }, uP: { value: V(0, 0, 0) }, uPC: { value: C('#fff') }, uS: { value: 0 } },
  vertexShader: 'varying vec2 vP; void main() { vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: `varying vec2 vP; uniform vec3 uC[5], uF, uP, uPC; uniform float uA[5], uM, uT, uS;
float h2(vec2 p) { p = fract(p * vec2(127.13, 311.71)); p += dot(p, p + 34.53); return fract(p.x * p.y); } float vn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y); }
void main() { float r = length(vP); float a = uS * (1.6 - r) + 0.12 * uT; vec2 q = mat2(cos(a), -sin(a), sin(a), cos(a)) * vP; q += 0.10 * vec2(vn(q * 5.0 + uT * 0.25), vn(q * 5.0 + 7.3 - uT * 0.2));
  float n = 0.62 * vn(q * 6.2 + 3.1) + 0.38 * vn(q * 13.0 + 9.7); n = smoothstep(0.16, 0.84, n); float s = 0.0; vec3 c = uC[0]; for (int i = 1; i < 5; i++) { s += uA[i - 1]; c = mix(c, uC[i], uA[i] > 0.001 ? smoothstep(s - 0.03, s + 0.03, n) : 0.0); }
  c = mix(c, uF, smoothstep(0.0, 1.0, uM)); float d = length(vP - uP.xy) + 0.03 * sin(atan(vP.y - uP.y, vP.x - uP.x) * 5.0 + uT * 6.0); c = mix(c, uPC, uP.z * smoothstep(0.15, 0.10, d));
  gl_FragColor = vec4(c, 1.0);
#include <colorspace_fragment>
}` });
const glassMat = () => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, vertexShader: 'varying vec3 vN; void main() { vN = normalize(normalMatrix * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'varying vec3 vN; void main() { vec3 n = normalize(vN); float f = pow(1.0 - abs(n.z), 2.0), s = smoothstep(0.10, 0.0, abs(n.x + 0.52)) * smoothstep(0.6, 0.2, abs(n.y)); gl_FragColor = vec4(mix(vec3(0.90, 0.97, 1.0), vec3(1.0), s), 0.10 + 0.5 * f + 0.5 * s);\n#include <colorspace_fragment>\n }' });

async function build(K) {
  addCss('dycss', CSS); const { S, scene, cats, mat } = K, [G, F, H, boss] = await Promise.all([loadProps('dye'), loadProps('fish'), loadProps('shop'), loadBoss(K.U)]), rand = rng(11), play = new THREE.Group(), stage = new THREE.Group(); scene.add(play, stage); stage.visible = false; scene.background = C(CREAM); K.light({ at: [-3.4, 8, 5.4], area: 5.4, sun: 2.45, sky: 1.45 });
  const paintMat = (hex) => { const m = mat.clone(); m.onBeforeCompile = mat.onBeforeCompile; m.customProgramCacheKey = mat.customProgramCacheKey; m.color.set(hex); return m; }, solid = (g, hex) => { const m = new THREE.Mesh(tinted(g, hex), mat); m.castShadow = m.receiveShadow = true; return m; };
  // ───────── 바닥과 벽: 두 줄이 같은 바닥 위에 앞뒤로 ─────────
  const plank = ['#dcb288', '#d5a97d', '#e0b88f', '#d8ad82'], floor = (y0, y1, to) => { const L = []; for (let i = 0; i < 34; i++) { const w = 0.40, x = (i - 16.5) * (w + 0.012); L.push(tinted(new RoundedBoxGeometry(w, 0.06, y1 - y0, 2, 0.016).translate(x, -0.03, -(y0 + y1) / 2), plank[(i * 7) % 4])); } const m = new THREE.Mesh(mergeGeometries(L), mat); m.receiveShadow = true; to.add(m); }, wall = (y, h, to) => { const m = solid(new THREE.BoxGeometry(14, h, 0.1).translate(0, h / 2, -y - 0.05), CREAM), b = solid(new RoundedBoxGeometry(14, 0.13, 0.05, 2, 0.02).translate(0, 0.065, -y + 0.01), '#fff8ea'); m.castShadow = false; to.add(m, b); };
  floor(-1.6, WALL_Y, play); wall(WALL_Y, WALL_H, play); floor(ROW - 1.4, ROW + WALL_Y, play); wall(ROW + WALL_Y, 2.4, play);
  // ───────── 자리 넷 ─────────
  const glass = glassMat(), PM = PAINT.map((c, i) => paintMat(i === 3 ? '#cfeaf5' : c)), T = S.players.map((p, i) => {
    const g = new THREE.Group(), add = (n, x, y, h = 0, r = 0, s = 1, m = mat) => { const o = new THREE.Mesh(G[n], m); o.castShadow = o.receiveShadow = true; o.position.copy(W(x, y, h)); o.rotation.y = r; o.scale.setScalar(s); g.add(o); return o; }; play.add(g); add('Tub', 0, 0); add('Rack', 0, 0); add('Stand', HX, -0.02); add('Stool', CAT[0], CAT[1], 0, 0.12); add('Bucket', 0.50, -0.74, 0, 0.6); add('Towel', -0.56, -0.74, 0, 0.35, 0.95);
    const jars = JX.map((x, k) => { const q = new THREE.Group(), pt = new THREE.Mesh(G.Paint, PM[k]), gl = new THREE.Mesh(G.Glass, glass); q.position.copy(W(x, JAR_Y, JAR_H)); gl.renderOrder = 3; pt.castShadow = true; q.add(pt, new THREE.Mesh(G.Lid, mat), gl); g.add(q); const tp = add('Tap', x, 0.305, 0.755), vl = add('Valve', x, 0.253, 0.803), st = new THREE.Mesh(new THREE.CylinderGeometry(0.021, 0.026, 1, 12).translate(0, -0.5, 0), new THREE.MeshBasicMaterial({ color: PAINT[k] })); st.position.copy(W(x, SPOUT[0], SPOUT[1])); st.visible = false; g.add(st); void tp; return { q, pt, vl, st, k: 0 }; });
    const lm = liquidMat(), water = new THREE.Mesh(new THREE.CircleGeometry(1, 56), lm); water.rotation.x = -Math.PI / 2; g.add(water); const stick = add('Paddle', 0, 0), cm = paintMat('#ffffff'), cloth = Object.fromEntries(CLOTH.map((k) => { const o = new THREE.Mesh(G[NAME[k]], cm); o.castShadow = o.receiveShadow = true; o.visible = false; g.add(o); return [k, o]; })); stick.receiveShadow = false;
    return { g, jars, water, lm, stick, cloth, cm, lv: 0.13, spin: 0, sp: 0, m: 1, hex: '#ffffff', kick: -9 };
  });
  const drops = [0, 1, 2, 3].map(() => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.075, 18, 14), new THREE.MeshLambertMaterial({ color: '#fff', emissive: '#fff', emissiveIntensity: 0.25 })); m.visible = false; scene.add(m); return m; });
  // ───────── 어부: 말풍선 옆 얼굴(가만히·흐뭇·못마땅) + 처음 컷신 ─────────
  const man = new THREE.Group(); man.add(boss.group); const face = {}; if (!K.o.attract) {
    const all = Object.values(boss.act).flat(), pose = (n, t) => { for (const x of all) x.a.setEffectiveWeight(0); const a = boss.act[n][0].a; a.reset().play(); a.setEffectiveWeight(1); a.time = t; boss.mixer.update(0); man.updateMatrixWorld(true); }, cam = new THREE.PerspectiveCamera(20, 1, 0.05, 30); scene.add(man);
    for (const [k, n, t] of [['calm', 'idle', 0.1], ['good', 'good_l', 0.75], ['bad', 'bad_l', 0.75]]) { pose(n, t); let hd = null; man.traverse((o) => { if (o.isBone && /^head$/i.test(o.name)) hd = o; }); const c = new THREE.Vector3().setFromMatrixPosition(hd.matrixWorld); c.y += 0.13; cam.position.set(c.x + 0.25, c.y + 0.18, c.z + 2.95); cam.lookAt(c); face[k] = photo(K.renderer, scene, [man], cam, 224); }
    for (const x of all) { x.a.stop(); x.w = x.to = 0; } const i = boss.act.idle[0]; i.a.reset().play(); i.w = i.to = 1; scene.remove(man);
  }
  // ───────── 화면 글상자 ─────────
  const el = document.createElement('div'); el.className = 'dy'; el.hidden = !!K.o.attract; el.innerHTML = `<div class="bx"></div><div class="by"></div>${S.players.map((p, i) => `<div class="pn ${i % 2 ? 'R' : 'L'} ${i > 1 ? 'B' : 'T'}" style="--c:${K.LOOK[p.kind].color};left:${i % 2 ? 50 : 0}%;top:${i > 1 ? 50 : 0}%"><div class="mine"><b>${K.LOOK[p.kind].slot == null ? icon('paw') : K.num(`${K.LOOK[p.kind].slot + 1}P`)}${icon('star')}<u></u></b></div><div class="mine low">${CLOTH.map((k) => `<i>${clothSvg(k, '#fffdf6')}</i>`).join('')}</div></div>`).join('')}<div class="want"><span></span><img alt="" src="${face.calm || ''}"></div><div class="dtalk" hidden>${CLOTH.map((k, i) => `<i style="flex:1">${clothSvg(k, ['#f58a33', '#3cb062', '#8d52bd'][i])}</i>`).join('')}</div>`; if (!K.o.attract) K.wrap.append(el);
  let bye = false;
  const pn = [...el.querySelectorAll('.pn')], nums = pn.map((e) => e.querySelector('.mine u')), want = el.querySelector('.want'), mug = want.querySelector('img'), talk = el.querySelector('.dtalk'), setMug = (k) => { if (face[k]) mug.src = face[k]; want.classList.remove('hop'); void want.offsetWidth; if (k !== 'calm') want.classList.add('hop'); };
  let scoreAt = -9, shown = 0, best = 0; const at = (i) => T[i].g.position, hand = V(0.60, 0.80, 0.10), up = V(0, 1, 0), dir = V(), dq = new THREE.Quaternion(), camDir = V(0, SN, CS);
  const place = () => { const w = K.frame({ w: 0, h: PH * 2, cy: (V0 + PH) / SN, pitch: PITCH }).W; T.forEach((s, i) => s.g.position.set((i % 2 ? 1 : -1) * w / 4, 0, i > 1 ? 0 : -ROW)); };
  const HAT = (k) => (k === 'hat' ? 0.05 : 0);

  function draw(dt) {
    place(); const t = S.t, now = K.t, ck = CLOTH[S.round];
    S.players.forEach((p, i) => {
      const s = T[i], o = s.g.position, tot = p.a.reduce((a, b) => a + b, 0), lv = 0.13 + 0.29 * clamp01(tot / D.FULL); s.lv += (lv - s.lv) * Math.min(1, dt * 8 + (dt ? 0 : 1)); const stirring = t - p.stirT < 0.32 && p.stirT > 0; s.sp += ((stirring ? 9 : 0) - s.sp) * Math.min(1, dt * 7); s.spin += s.sp * dt; s.m += (p.m - s.m) * Math.min(1, dt * 9 + (dt ? 0 : 1));
      // 통의 물
      const sl = 0.505 + 0.05 * s.lv / 0.5 - 0.02, U = s.lm.uniforms, first = clamp01(tot / 0.45), fin = tot ? mixRGB(p.a) : null; s.water.position.y = s.lv + 0.006 * Math.sin(now * 2 + i); s.water.scale.set(sl, sl, 1); U.uA.value = [1 - first, ...p.a.map((v) => (tot ? v / tot * first : 0))]; U.uM.value = Math.min(s.m, first >= 1 ? 1 : 0); if (fin) U.uF.value.setRGB(...fin, THREE.SRGBColorSpace); else U.uF.value.set('#f3fafb'); U.uT.value = now; U.uS.value = s.spin * 0.35; U.uP.value.set(p.pour >= 0 ? JX[p.pour] / sl : 0, p.pour >= 0 ? SPOUT[0] / sl : 0, p.pour >= 0 ? 1 : 0); if (p.pour >= 0) U.uPC.value.set(PAINT[p.pour]);
      // 꼭지
      s.jars.forEach((j, k) => { const on = p.pour === k; j.k += ((on ? 1 : 0) - j.k) * Math.min(1, dt * 16); j.vl.rotation.y = j.k * 1.5; j.st.visible = j.k > 0.15; j.st.scale.set(1 + 0.12 * Math.sin(now * 31), (SPOUT[1] - s.lv) * Math.min(1, j.k * 1.4), 1 + 0.12 * Math.sin(now * 27)); j.pt.scale.y = 1 - 0.05 * p.a[k]; j.q.scale.set(1 + 0.03 * j.k * Math.sin(now * 26), 1 - 0.02 * j.k * Math.sin(now * 26), 1); if (on && dt && Math.random() < dt * 24) K.bits.add(V(o.x + JX[k], s.lv + 0.03, o.z - SPOUT[0]), 1, { c: PAINT[k], v: 0.5, up: 1.0, s: 0.022, d: 0.4, g: 4 }); });
      // 옷: 걸려 있다가 통 위로 → 담금 → 물든 채 올라와 다시 걸림
      const m = s.cloth[ck], u = p.done ? t - p.doneT : -1, hx = HX + (ck === 'hat' ? 0.03 : 0), hy = ck === 'hat' ? -0.10 : -0.10, hh = HANG[ck]; for (const k of CLOTH) s.cloth[k].visible = k === ck; const sway = 0.05 * Math.sin(now * 1.7 + i); let x = hx, y = hy, h = hh, rz = sway * 0.6, sc = 1, col = '#ffffff';
      if (u >= 0) { const a = smooth(u / 0.35), b = smooth((u - 1.35) / 0.35), dip = u < 0.35 ? 0 : u < 0.6 ? smooth((u - 0.35) / 0.25) : u < 1.0 ? 1 : 1 - smooth((u - 1.0) / 0.25), top = 0.98; x = lerp(hx, 0, a) * (1 - b) + hx * b; y = lerp(hy, -0.10, a); h = lerp(hh, top, a) + 0.25 * Math.sin(a * Math.PI) - (top - 0.02) * dip + 0.03 * dip * Math.sin(u * 22); h = lerp(h, hh, b) + 0.25 * Math.sin(b * Math.PI); if (u > 0.8) col = p.hex[S.round] || '#ffffff'; rz = dip > 0 && dip < 1 ? 0.1 * Math.sin(u * 20) : sway * 0.6; sc = 1 + 0.16 * Math.sin(clamp01((u - 1.0) / 0.3) * Math.PI); if (!s.wet && u > 0.45) { s.wet = true; K.bits.add(V(o.x, s.lv + 0.05, o.z), 22, { c: mixHex(p.a), v: 1.0, up: 1.9, s: 0.04, d: 0.6, g: 4.5 }); } if (dt && u > 1.0 && u < 3.2 && Math.random() < dt * 9) K.bits.add(V(o.x + x + (Math.random() - 0.5) * 0.24, h - 0.2, o.z - y), 1, { c: col, v: 0.05, up: 0, s: 0.022, d: 0.35, g: 5 }); } else s.wet = false;
      m.position.copy(W(x, y, h)); m.rotation.set(-0.10, HAT(ck), rz); m.scale.setScalar(sc * (ck === 'hat' ? 0.86 : 0.92)); s.cm.color.set(col);
      // 주걱: 손에서 통 안으로. 옷을 담그는 동안은 통 가장자리로
      const a = s.spin + 0.6, R = 0.16 + 0.05 * clamp01(s.sp / 6), out = u >= 0 ? 1 : 0; s.po = (s.po ?? 0) + (out - (s.po ?? 0)) * Math.min(1, dt * 9); const px = lerp(0.12 + R * Math.cos(a), 0.40, s.po), pz = lerp(R * Math.sin(a), 0.10, s.po), base = V(px, s.lv - 0.10, pz); s.stick.position.copy(base); dir.copy(hand).sub(base).normalize(); s.stick.quaternion.setFromUnitVectors(up, dir);
      if (stirring && dt && Math.random() < dt * 12) K.bits.add(V(o.x + px, s.lv + 0.02, o.z + pz), 1, { c: '#ffffff', v: 0.4, up: 0.7, s: 0.02, d: 0.35 });
      // 고양이
      const c = cats[p.kind], hit = now - s.kick; let mix = null, f = Math.PI + 0.72; if (stirring) mix = [['Scoop', (now * 2.4) % 1, 1]]; else if (hit < 0.7) mix = [['Wobble', hit, 1]]; if (S.phase === 'score' && now - scoreAt > 1.3) { if (p.got[S.round] >= best && best >= 40) mix = [['Dance_Loop', now, 1]]; f = -Math.PI / 2; } if (S.drops.some((d) => d.from === p.kind && t - d.t0 < 0.34)) mix = [['Punch_Cross', t - S.drops.find((d) => d.from === p.kind).t0, 1]]; K.pose(p.kind, o.x + CAT[0], -o.z + CAT[1], CAT[2], f, dt, mix); if (dt) { const w = p.pour >= 0 ? V(o.x + JX[p.pour], 0.8, o.z - 0.3) : S.phase === 'show' ? V(0, 0.9, 1.5) : V(o.x, 0.35, o.z); K.look(p.kind, w); }
    });
    // 날아가는 물감 한 방울: 칸을 넘어 포물선으로(늘 앞에 보이게 카메라 쪽으로 당김)
    drops.forEach((m, i) => { const d = S.drops[i]; m.visible = !!d; if (!d) return; const u = clamp01((t - d.t0 - 0.12) / (D.FLY - 0.12)), a = at(S.players.findIndex((p) => p.kind === d.from)), b = at(S.players.findIndex((p) => p.kind === d.to)); m.position.set(lerp(a.x + 0.8, b.x, u), lerp(0.75, 0.4, u) + 0.75 * Math.sin(u * Math.PI), lerp(a.z, b.z, u)).addScaledVector(camDir, 6 * Math.sin(u * Math.PI)); m.material.color.set(PAINT[d.i]); m.material.emissive.set(PAINT[d.i]); const w = 0.18 * Math.sin(now * 22); m.scale.set(1 + w, 1 - w, 1 + w); if (dt) K.bits.add(m.position, 1, { c: PAINT[d.i], v: 0.1, up: 0, s: 0.03, d: 0.3, g: 1 }); });
    if (!K.o.attract) S.players.forEach((p, i) => { const v = S.phase === 'score' && now - scoreAt < 1.25 ? p.score - p.got[S.round] : p.score, q = nums[i]; if (q.dataset.v !== `${v}`) { if (q.dataset.v) q.parentNode.animate([{ scale: 1 }, { scale: 1.25, offset: 0.3 }, { scale: 1 }], 420); q.dataset.v = `${v}`; q.innerHTML = K.num(v); } });
    // 점수판: 하나씩
    if (S.over && !bye) { bye = true; el.classList.add('bye'); }      // 결과 글자와 겹치지 않게 점수 카드와 말풍선을 치움
    if (S.phase === 'score' && !K.o.attract) { while (shown < S.players.length && now - scoreAt > 0.15 + shown * 0.25) { const p = S.players[shown], e = document.createElement('div'); e.className = 'card'; e.innerHTML = `<span>${clothSvg(ck, [S.wantHex, p.hex[S.round]])}</span><b>${K.num(p.got[S.round])}</b>${icon('star')}`; pn[shown].append(e); shown++; } if (shown === S.players.length && now - scoreAt > 1.25) { shown++; S.players.forEach((p, i) => { if (p.got[S.round] === best && best > 0) pn[i].querySelector('.card').classList.add('best'); if (p.got[S.round] === best && best >= 40) K.feel(p.kind, 'joy', 2); else if (p.got[S.round] < 40) K.feel(p.kind, 'sad', 2); }); setMug(best >= 60 ? 'good' : 'bad'); } }
  }

  // ───────── 처음 컷신: 빨랫줄의 흰 옷 → 고양이들이 뛰어오다 물감 양동이를 엎음 → 얼룩 → 어부가 화냄 → 새 색으로 물들여 달라 ─────────
  const TALL = 1.25, sc = TALL / BOSS_TALL, line = [], splats = []; let pail = null, ink = null, did = {};
  if (!K.o.attract && !K.manual || new URLSearchParams(location.search).has('cut')) {
    floor(-3.6, 1.3, stage); wall(1.3, 3.2, stage); man.scale.setScalar(sc); man.position.copy(W(-1.45, 0.05)); stage.add(man); const tb = new THREE.Mesh(H.Center, mat); tb.castShadow = tb.receiveShadow = true; tb.position.copy(W(-1.45, -0.33)); stage.add(tb);
    for (const x of [-0.72, 1.62]) stage.add(solid(new THREE.CylinderGeometry(0.04, 0.05, 1.52, 14).translate(x, 0.76, -0.45), '#d8a876'), solid(new THREE.SphereGeometry(0.06, 16, 12).translate(x, 1.54, -0.45), '#d8a876')); { const q = new THREE.CatmullRomCurve3([V(-0.72, 1.47, -0.45), V(0.45, 1.36, -0.45), V(1.62, 1.47, -0.45)]); stage.add(solid(new THREE.TubeGeometry(q, 30, 0.012, 8), '#fff6e4')); }
    CLOTH.forEach((k, i) => { const g = new THREE.Group(), m = new THREE.Mesh(G[NAME[k]], mat), x = -0.20 + i * 0.68; m.castShadow = m.receiveShadow = true; m.position.y = k === 'hat' ? -0.16 : k === 'vest' ? -0.27 : -0.33; g.position.copy(W(x, 0.45, 1.40 - (i === 1 ? 0.03 : 0))); g.add(m); for (const s of [-1, 1]) { const c = solid(new RoundedBoxGeometry(0.035, 0.10, 0.05, 2, 0.012), '#f2c46a'); c.position.set(s * (k === 'hat' ? 0.05 : 0.10), -0.01, 0); g.add(c); } stage.add(g); line.push(g);
      for (let j = 0; j < 4; j++) { const a = j * 2.1 + i, r = 0.035 + 0.045 * rand(), L = [new THREE.SphereGeometry(r, 16, 10).scale(1, 1, 0.22)]; for (let n = 0; n < 5; n++) { const b = n * 1.26 + a, w = r * (0.3 + 0.35 * rand()); L.push(new THREE.SphereGeometry(w, 12, 8).scale(1, 1, 0.22).translate(Math.cos(b) * r * 1.15, Math.sin(b) * r * 1.15, 0)); } const q = solid(mergeGeometries(L), '#5b4a7c'); q.castShadow = false; q.position.set((k === 'hat' ? 0.09 : 0.12) * Math.cos(a) * (0.5 + rand() * 0.5), m.position.y + (k === 'hat' ? 0.045 + 0.055 * Math.sin(a) : 0.15 * Math.sin(a)), k === 'hat' ? 0.195 : 0.064); g.add(q); splats.push({ q, t: 2.55 + 0.05 * (i * 2 + j) + rand() * 0.12 }); } });
    pail = new THREE.Group(); { const b = new THREE.Mesh(G.Bucket, mat); b.castShadow = true; b.scale.setScalar(1.9); ink = solid(new THREE.CylinderGeometry(0.18, 0.18, 0.02, 24), '#5b4a7c'); ink.position.y = 0.27; pail.add(b, ink); pail.position.copy(W(0.62, -0.25)); stage.add(pail); }
  }
  function intro(u, dt) {
    if (!pail) return true; play.visible = false; stage.visible = true; K.frame({ h: 2.35, w: 4.5, pitch: 18, z: 0.80, cx: 0.08 }); const once = (k, at, f) => { if (u >= at && !did[k]) { did[k] = 1; f(); } }, now = K.t;
    once('hi', 0.05, () => boss.see(1, true)); once('run', 0.9, () => sfx('mouse', { v: 0.5 }));
    // 고양이 넷: 오른쪽에서 우르르. 첫째가 양동이에 걸려 넘어짐
    S.players.forEach((p, i) => { const st = 0.75 + i * 0.13, X0 = 3.4 + i * 0.35, X1 = [0.30, 1.12, 1.55, 2.0][i], y = [-0.30, -0.62, -0.18, -0.55][i], T1 = 2.30 + i * 0.07, w = clamp01((u - st) / (T1 - st)); let x = lerp(X0, X1, i ? 1 - (1 - w) ** 1.25 : w), mix = null, h = 0, f = Math.PI; if (w >= 1) { const v = u - T1; if (!i) { if (v < 1.9) { mix = [['Hit_Knockback', Math.min(v, 0.5), 1]]; h = 0.28 * Math.sin(clamp01(v / 0.4) * Math.PI); x -= 0.25 * smooth(v / 0.4); } else { mix = [['LayToIdle', v - 1.9, 1]]; x -= 0.25; } } else mix = v < 0.8 ? [['Wobble', v, 1]] : null; f = lerp(Math.PI, Math.PI - 0.55, smooth((v - 0.8) / 0.4)); } K.pose(p.kind, x, y, h, f, dt, mix, 1.2); });
    // 양동이가 날아가며 쏟아짐
    { const v = u - 2.32, a = clamp01(v / 0.62); pail.position.copy(W(0.62 + (v > 0 ? 0.14 * a : 0), -0.25 + (v > 0 ? 0.20 * a : 0), v > 0 ? 0.95 * Math.sin(a * Math.PI) : 0)); pail.rotation.set(0, 0, v > 0 ? -a * (TAU + Math.PI / 2) : 0); if (v > 0.62) pail.position.y = 0.15; ink.visible = v < 0.1; }
    once('trip', 2.32, () => { sfx('hit-soft', { v: 0.8 }); sfx('splash', { v: 0.9, d: 0.12 }); K.feel(S.players[0].kind, 'wow', 1.2, true); }); once('ink', 2.44, () => { K.shake(0.8); K.bits.add(V(0.7, 0.7, 0.1), 60, { c: '#5b4a7c', v: 1.6, up: 2.6, s: 0.055, d: 0.8, g: 4.5 }); });
    splats.forEach((s) => { const w = (u - s.t) / 0.22; s.q.visible = w > 0; if (w > 0) s.q.scale.setScalar(w < 1 ? smooth(w) * (1 + 0.5 * Math.sin(w * Math.PI)) : 1); }); once('spl', 2.62, () => sfx('flop', { v: 0.7 })); line.forEach((g, i) => { const k = Math.exp(-Math.max(0, u - 2.55) * 2) * (u > 2.55 ? 1 : 0); g.rotation.set(0.35 * k * Math.sin((u - 2.55) * 11 + i), 0, 0.03 * Math.sin(now * 1.8 + i)); });
    once('mad', 3.15, () => { boss.see(1, false); for (const p of S.players) K.feel(p.kind, 'fluster', 1.6, true); }); once('bang', 3.75, () => K.shake(1.6)); once('sad', 4.2, () => { for (const p of S.players) K.feel(p.kind, 'sad', 3, true); });
    { const w = clamp01((u - 4.75) / 0.35), z = 1 - clamp01((u - 7.0) / 0.2); if (w > 0 && talk.hidden) sfx('cloud', { v: 0.6 }); talk.hidden = w <= 0; const q = V(-1.35, 1.45, 0).project(K.cam); talk.style.left = `${q.x * 50 + 50}%`; talk.style.top = `${50 - q.y * 50}%`; talk.style.transform = `translate(-8%, -100%) scale(${(smooth(w) * (1 + 0.25 * Math.sin(w * Math.PI)) * z).toFixed(3)})`; }
    boss.update(dt); return u > 7.3;
  }
  place();
  // 말판의 시연 장면(mini-scenes.js): 첫 자리가 주인공. 앞 장면에 이어서 한 벌을 끝까지
  const me = S.players[0], tub = (p, h = 0.5) => () => V(at(S.players.indexOf(p)).x, h, at(S.players.indexOf(p)).z), ready = () => { S.t = 3; S.t0 = 0.5; S.phase = 'mix'; S.drops.length = 0; for (const p of S.players) Object.assign(p, { done: false, flung: false, pour: -1 }); }, want0 = S.recipe.map((v) => v / S.recipe.reduce((a, b) => a + b, 0) * 3), foe = S.players[1]; let t1 = 0;
  const scenes = (on) => [
    { s: '가운데 옷과 같은 색이 되게 물감을 부어요', now: () => me.a.some((v) => v > 0.9) && on(tub(me, 0.7)), input: only(me.kind, () => ({ pour: S.recipe.indexOf(Math.max(...S.recipe)) })) },
    { s: '흔들어 섞어야 진짜 색이 보여요', set: () => { ready(); me.a = want0.slice(); me.m = 0; foe.a = want0.map((v, i) => v + (i === 0 ? 1.4 : 0)); foe.m = 0.4; }, now: () => me.m >= 1 && on(tub(me)), input: only(me.kind, () => ({ stir: Math.floor(S.t * 60) % 14 ? 0 : 1 })) },
    { s: '다 됐으면 옷을 담가요', set: () => { ready(); me.m = 1; t1 = S.t; }, now: () => me.done && S.t - me.doneT > 1.7 && on(() => V(at(0).x + HX, 0.6, at(0).z)), input: only(me.kind, () => ({ done: S.t - t1 > 0.4 })) },
    { s: '먼저 끝내면 물감 한 방울을 던질 수 있어요', set: () => { me.flung = false; }, see: (e) => e.type === 'plop' && on(tub(foe)), input: only(me.kind, () => ({ fling: foe.kind })) },
    { s: '색이 비슷할수록 점수가 높아요', set: () => { for (const p of S.players) if (!p.done && p !== foe) p.a = want0.map((v, i) => v + (i === p.i % 3 ? 0.35 * p.i : 0)); }, now: () => S.phase === 'score' && S.t - S.t0 > 1.5 && (() => [0.5, 0.5]), input: () => ({ done: true }) },
  ];
  return {
    scenes, draw, left: () => S.left, hud: (p) => ({ num: p.score }), intro: pail ? intro : null, introEnd() { stage.visible = false; play.visible = true; talk.hidden = true; },
    on(e) {
      const i = e.who ? S.players.findIndex((p) => p.kind === e.who) : -1, o = i >= 0 ? at(i) : null;
      if (e.type === 'want') { want.querySelector('span').innerHTML = clothSvg(CLOTH[e.round], e.hex); want.classList.add('show'); setMug('calm'); el.querySelectorAll('.card').forEach((c) => c.remove()); }
      if (e.type === 'dip') { K.feel(e.who, 'joy', 0.9); K.buzz(e.who, 40); const p = S.players[i]; const r = S.round; setTimeout(() => { const q = pn[i]?.querySelectorAll('.mine i')[r]; if (q) { q.classList.add('on'); q.innerHTML = clothSvg(CLOTH[r], p.hex[r]); } }, K.manual ? 0 : 1300); }
      if (e.type === 'fling') { K.dash(e.who, { k: 0.55, wind: 0.05, lines: false, dust: false }); K.feel(e.who, 'smug', 1.4); K.buzz(e.who, 30); }
      if (e.type === 'plop') { const j = S.players.findIndex((p) => p.kind === e.to), b = at(j); K.bits.add(V(b.x, T[j].lv + 0.05, b.z), e.hit ? 16 : 8, { c: PAINT[e.i], v: 0.9, up: 1.7, s: 0.038, d: 0.55, g: 4.5 }); if (e.hit) { K.hit(e.to, { k: 0.6 }); K.fx.pop(V(b.x, T[j].lv + 0.1, b.z), 12, 0.9, { c: [PAINT[e.i], '#ffffff'], s: 0.03, up: 2.6 }); T[j].kick = K.t; K.feel(e.to, 'wow', 1); K.buzz(e.to, 120); K.shake(0.35); } }
      if (e.type === 'full') { K.pop(V(o.x, 0.75, o.z), K.icon('no'), '#ffb3a8'); K.buzz(e.who, 40); }
      if (e.type === 'score') { scoreAt = K.t; shown = 0; best = e.best; }
    },
    tick() { if (S.phase === 'mix') want.classList.remove('show'); },
  };
}
export const runDyeGame = (o) => runMini(o, { game: 'dye', size: SIZE, rules: createDye, bot: dyeBot, own: { name: 'dye', state: (p, S, L) => ({ cloth: CLOTH[S.round], done: p.done, dip: S.phase === 'mix' && p.a.reduce((a, b) => a + b, 0) >= D.MIN, fl: p.done && !p.flung && S.phase === 'mix' && S.players.some((o) => !o.done) ? S.players.filter((o) => o !== p).map((o) => [o.kind, L[o.kind].color, L[o.kind].slot, o.done]) : null }) }, hud: { names: false }, build: async (K) => { const v = await build(K), d = v.draw; v.draw = (dt) => { d(dt); v.tick(); }; return v; } });
