// 물건 대신 일이 벌어지는 낱말들(모래·고래·나비·비·해·달·파도·바다·치즈·새)과 큰 물결
import * as THREE from 'three';
import { G, shot as shot0, shake, tween, wait, E, height } from './stage.js';
import { at } from './world.js';
import { clay, tinted, C } from './look.js';
import { PLACE } from './set.js';
import { Gull } from './actors.js';
import { sfx } from './sound.js';
import { say as say0, tipAll } from './talk.js';
import { puff, stars, squash } from './mill.js';
import { fxOf } from '../nb/juice.js';
/** soft = 친구를 기다리는 동안의 덤: 카메라를 돌리지 않고 이야기도 멈추지 않음 */
let soft = false; const shot = (...a) => { if (!soft) shot0(...a); }, say = (id) => (soft ? tipAll(id, 300) : say0(id));
const [MX, MY] = PLACE.mill, lerp = (a, b, k) => a + (b - a) * k;

/** 말려 올라가는 물결. 앞(+y 쪽)으로 말림. 너비 W, 높이 1 */
export function bigWave(W = 22) {
  const P = [[-2.3, 0], [-1.5, .22], [-.85, .52], [-.35, .80], [.10, .97], [.50, 1.0], [.82, .90], [.95, .74], [.90, .62], [.72, .66], [.48, .62], [.30, .46], [.22, .24], [.34, 0]], nx = 64, np = P.length, pos = [], col = [], idx = [], deep = C('#4fa9b5'), mid = C('#83cfcb'), foam = C('#fffaf0'), k = new THREE.Color();
  for (let i = 0; i <= nx; i++) { const x = (i / nx - .5) * W, h = .86 + .10 * Math.sin(x * .9) + .06 * Math.sin(x * 2.3 + 1); for (const [j, [f, y]] of P.entries()) { pos.push(x, y * h, -(f + .12 * Math.sin(x * 1.4 + j * .1))); const lip = j >= 5 && j <= 9 ? 1 : j === 4 || j === 10 ? .35 + .3 * Math.sin(x * 5) : 0; k.copy(deep).lerp(mid, Math.min(1, y * 1.1)); k.lerp(foam, Math.max(0, lip)); col.push(k.r, k.g, k.b, 1); if (i < nx && j < np - 1) { const a = i * np + j, b = a + np; idx.push(a, b, a + 1, b, b + 1, a + 1); } } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 4)); g.setIndex(idx); g.computeVertexNormals(); const m = new THREE.Mesh(g, clay('prop', { double: true })); m.frustumCulled = false; return m;
}
/** 고래가 바다에서 뛰어오름 */
async function whale() {
  const o = G.W.mesh('Whale'), x = -1.2, y = -5.6; G.scene.add(o); o.visible = false; shot({ x: x + .2, y: y + .7, h: .5, w: 6.4, pit: 26 }); await wait(.9); G.W.water.userData.ring(x - 1, y, 1.6); sfx('wave'); o.visible = true;
  await tween(1.5, (u) => { o.position.copy(at(x - 1.1 + 2.2 * u, y, -.75 + Math.sin(u * Math.PI) * 1.75)); o.rotation.z = lerp(.95, -.95, u); o.scale.setScalar(1.7); if (Math.abs(u - .5) < .05) fxOf(G.scene).pop(o.position.clone().add(new THREE.Vector3(.2, .7, 0)), 3, .5, { c: '#ffffff', k: 1, d: .8, s: .04, up: 3 }); }); o.visible = false; sfx('splash'); shake(1); for (const d of [0, .3, .6]) { G.W.water.userData.ring(x + 1.1, y, 2.2 + d); fxOf(G.scene).pop(at(x + 1.1, y, 0), 14, .5, { c: '#fffaf0', k: 1.7, d: .9, s: .05, up: 4 }); await wait(.18); } G.scene.remove(o); await wait(.4); await say('f13');
}
async function bfly() {
  const L = [], cols = ['#ffffff', '#ffd98a', '#f6b0c4', '#bfe3ef', '#d9c3f0']; for (let i = 0; i < 7; i++) { const g = new THREE.Group(), b = G.W.mesh('BflyBody'), nw = 'BflyWing' + i % 3, m = G.W.has(nw) ? null : clay('prop', { tint: cols[i % 5] }), w = [1, -1].map((s) => { const q = m ? new THREE.Mesh(G.W.G.BflyWing, m) : G.W.mesh(nw); q.position.y = .06; q.scale.x = s; g.add(q); return q; }); g.add(b); g.scale.setScalar(1.7); G.scene.add(g); L.push({ g, w, a: i * .9, r: .5 + i * .13, h: .6 + (i % 3) * .28 }); } sfx('appear-up'); stars(MX, MY, .5, 12);
  const f = () => { for (const q of L) { const s = Math.sin(G.t * 17 + q.a * 3); q.w[0].rotation.z = .25 + s * .9; q.w[1].rotation.z = -.25 - s * .9; } }; G.every.push(f); const p = tween(5.2, (u) => { for (const [i, q] of L.entries()) { const k = Math.min(1, u * 3.5), a = q.a + u * 9, out = u > .62 ? (u - .62) / .38 : 0; q.g.position.copy(at(MX + Math.cos(a) * q.r * k * 1.5 + out * (i % 2 ? 4 : -5), MY - .3 + Math.sin(a) * q.r * k - out * .5, .5 + q.h * k + Math.sin(u * 25 + i) * .05 + out * 2.2)); q.g.rotation.y = -a + Math.PI; } }); await wait(1.5); await say('f14'); await p; G.every.splice(G.every.indexOf(f), 1); for (const q of L) G.scene.remove(q.g);
}
async function rain(crew) {
  const n = 260, m = new THREE.InstancedMesh(new THREE.CylinderGeometry(.006, .006, .26, 5), new THREE.MeshBasicMaterial({ color: '#bfe2ee', transparent: true, opacity: .8 }), n), D = Array.from({ length: n }, () => [MX - .6 + (Math.random() - .5) * 7, MY - .6 + (Math.random() - .5) * 5, Math.random() * 4]), o = new THREE.Object3D(), s0 = G.W.sun.intensity, h0 = G.W.hemi.intensity; m.frustumCulled = false; G.scene.add(m); let on = 1; const f = (dt) => { D.forEach((d, i) => { d[2] -= dt * 7.5; if (d[2] < 0) { if (Math.random() < .12) G.W.water.userData.ring(d[0], d[1] - 3, .3); d[2] += 4; } o.position.copy(at(d[0], d[1], d[2])); o.scale.setScalar(on); o.updateMatrix(); m.setMatrixAt(i, o.matrix); }); m.instanceMatrix.needsUpdate = true; }; G.every.push(f); sfx('cloud'); sfx('splash', { d: .3, v: .6 }); for (const c of crew) c.feel('fluster', 4, true);
  tween(.6, (u) => { G.W.sun.intensity = s0 * (1 - .45 * u); G.W.hemi.intensity = h0 * (1 - .22 * u); }); await wait(1.1); await say('f11'); await wait(.8); await tween(.8, (u) => { on = 1 - u; G.W.sun.intensity = s0 * (.55 + .45 * u); G.W.hemi.intensity = h0 * (.78 + .22 * u); }); G.every.splice(G.every.indexOf(f), 1); G.scene.remove(m); for (const c of crew) c.feel('joy', 1.5);
}
async function sun(crew) {
  const o = new THREE.Mesh(tinted(new THREE.SphereGeometry(.16, 28, 20), '#ffc94a'), clay('prop', { glow: 1 })), l = new THREE.PointLight('#ffd070', 0, 6, 1.6); o.add(l); G.scene.add(o); sfx('appear-up'); sfx('crown', { d: .3 }); for (const c of crew) c.feel('wow', 3, true); await tween(1.7, (u) => { o.position.copy(at(MX, MY, .4 + 1.25 * E.io(u))); o.scale.setScalar(.3 + .9 * E.back(Math.min(1, u * 1.5)) + Math.sin(u * 30) * .03); l.intensity = 6 * u; }); await wait(.5); sfx('stretch'); await tween(.7, (u) => { o.scale.setScalar(1.2 * (1 + Math.sin(u * 40) * .1) * (1 - u * .5)); l.intensity = 6 * (1 - u); }); sfx('fail', { v: .6 }); puff(MX, MY, 1.6, 9, 1.1, '#e9dcef'); G.scene.remove(o); for (const c of crew) c.feel('sad', 2, true); await wait(.4); await say('f12');
}
/** 맷돌에서 달이 떠올라 잠깐 밤이 됨 */
async function moon(crew) {
  const o = new THREE.Group(), m = new THREE.Mesh(G.W.G.Moon, clay('prop', { glow: .6 })), f = new THREE.Mesh(G.W.G.MoonFace, clay('prop')); o.add(m, f); G.scene.add(o); const s0 = G.W.sun.intensity, h0 = G.W.hemi.intensity, dim = (k) => { G.W.sun.intensity = s0 * (1 - .72 * k); G.W.hemi.intensity = h0 * (1 - .38 * k); }; sfx('appear-up'); for (const c of crew) c.feel('wow', 3, true); await tween(1.5, (u) => { o.position.copy(at(MX, MY, .4 + .95 * E.io(u))); o.scale.setScalar(.4 + 2.5 * E.back(Math.min(1, u * 1.3))); o.rotation.y = (1 - u) * 6; dim(u); }); stars(MX, MY, 1.9, 12, '#fff6c0'); await say('f18'); await wait(.6); sfx('cloud'); puff(MX, MY, 1.8, 9, 1.2, '#fff3c0'); await tween(.4, (u) => { o.scale.setScalar(2.9 * (1 - u)); dim(1 - u); }); G.scene.remove(o);
}
async function wave(crew) {
  const o = bigWave(16); G.scene.add(o); o.scale.set(1, .5, .5); sfx('wave'); shot({ x: MX - 1.6, y: -2.2, h: .3, w: 6.4, pit: 34 }); await wait(.5); for (const c of crew) c.feel('wow', 3, true); let hopped = false;
  await tween(2.3, (u) => { const y = -7.5 + 5.6 * E.io(u); o.position.copy(at(MX - 1.5, y, -.3)); o.scale.set(1, .75 * Math.sin(Math.min(1, u * 1.25) * Math.PI * .72 + .25), .55); if (!hopped && u > .62) { hopped = true; sfx('splash'); shake(1.2); for (let i = 0; i < 5; i++) fxOf(G.scene).pop(at(MX - 3.4 + i * .9, -2.3, .1), 9, .5, { c: '#fffaf0', k: 1.3, d: .8, s: .045, up: 3.4 }); for (const c of crew) { c.d.hit?.({ k: .5, lines: false }); tween(.5, (q) => { c.lift = Math.sin(q * Math.PI) * .35; }).then(() => { c.lift = 0; }); } } }); G.scene.remove(o); await say('f17');
}
async function sea() { G.W.water.userData.ring(0, -4.5, 2); sfx('wave'); shot({ x: 0, y: -4.0, h: 0, w: 7.5, pit: 36 }); await wait(1.4); await say('f15'); }
async function sand() { const o = G.W.mesh('Castle'); G.scene.add(o); o.position.copy(at(.75, -1.35, height(.75, -1.35))); sfx('hole'); await tween(.8, (u) => { o.scale.set(2.1 * E.back(u), 2.1 * E.back(Math.max(0, u * 1.2 - .2)), 2.1 * E.back(u)); if (Math.random() < .3) puff(.75, -1.35, .05, 2, .8, '#f3d6a6'); }); await squash(o, 2.1, .15); await say('f16'); return o; }
async function bird() { const g = new Gull(G.W, G.scene, { x: MX, y: MY, s: .24 }); g.h = .5; g.fly = 1; G.actors.push(g); sfx('appear-up'); sfx('gull', { d: .25, v: .6, r: 1.25 }); await tween(3.2, (u) => { const a = u * 7, r = .9 + u * 1.1; g.x = MX + Math.sin(a) * r + u * u * 3; g.y = MY - .4 + Math.cos(a) * r * .6 + u * u * 2; g.h = .5 + u * 1.4 + u * u * 1.4; g.face = Math.atan2(Math.cos(a), Math.sin(a) * .6); }); G.scene.remove(g.g); G.actors.splice(G.actors.indexOf(g), 1); await say('f5'); }
async function cheese(crew) { const ch = crew[crew.length - 1]; ch.feel('wow', 2, true); sfx('jump'); await tween(.6, (u) => { ch.lift = Math.sin(u * Math.PI) * .5; }); ch.lift = 0; sfx('land'); puff(ch.x, ch.y, height(ch.x, ch.y), 5, .7); ch.want = 0; await say('f10'); }
/** 이름대로 일을 벌임. crew = [나, 치즈] */
export const happen = (fx, crew, { gentle = false } = {}) => { soft = gentle; return ({ whale, bfly, rain, sun, moon, wave, sea, sand, bird, cheese }[fx])(crew); };
