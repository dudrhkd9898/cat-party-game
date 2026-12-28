// 길 안내와 도움: 새 할 일이 생기면 그곳을 비추고 돌아옴 → 15초 동안 나아가지 못하면 쓸 물건이 반짝임 → 30초가 넘으면 다음 행동 하나만 말로 알려 줌
import * as THREE from 'three';
import { G, shot, screen, wait, height } from './stage.js';
import { me as dev } from './net.js';
import { SHAPE, mark, pings } from './co.js';
import { at } from './world.js';
import { tip, talkState } from './talk.js';
import { talking, sfx } from './sound.js';
import { note } from './store.js';
import { fxOf } from '../nb/juice.js';
const $ = (i) => document.getElementById(i), SHOW = 15, TELL = 31;
let T = null, ring = null, arrow = null, spark = 0;
function build() {
  const m = (c, o = {}) => new THREE.MeshBasicMaterial({ color: c, transparent: true, depthWrite: false, fog: false, ...o });
  ring = new THREE.Group(); for (const [a, b, c] of [[.285, .385, '#fffaf0'], [.30, .37, '#ffa51f']]) { const x = new THREE.Mesh(new THREE.RingGeometry(a, b, 48).rotateX(-Math.PI / 2), m(c)); x.renderOrder = 3 + ring.children.length; ring.add(x); } arrow = new THREE.Group(); const cone = (r, h, c, o) => { const x = new THREE.Mesh(new THREE.ConeGeometry(r, h, 24).rotateX(Math.PI), m(c, { transparent: false, depthWrite: true })); x.renderOrder = o; return x; }; arrow.add(cone(.105, .18, '#fffaf0', 5), cone(.085, .15, '#ffa51f', 6)); arrow.children[1].position.set(0, .004, 0); arrow.children[0].material.side = THREE.BackSide; G.scene.add(ring, arrow); G.every.push(tick);
}
/** 지금 할 일을 정함. o = {id 기록에 남길 이름, at() → [x, y, 높이] 또는 null, say 다음 행동을 말하는 대사(또는 그것을 고르는 함수), el 반짝일 단추, r 고리 크기} */
export function guide(o) { if (!ring) build(); T?.el?.classList.remove('hey'); T = o ? { t: 0, next: TELL, said: 0, flash: 0, r: 1, ...o } : null; if (!T) { ring.visible = arrow.visible = false; $('edge').hidden = true; } }
/** 한 걸음 나아갔음: 도움을 처음부터 다시 셈 */
export const progress = () => { if (T) { T.t = 0; T.next = TELL; T.el?.classList.remove('hey'); } };
/** 표시를 s 초 동안 바로 보여 줌 */
export const flash = (s = 2) => { if (T) T.flash = s; };
export const now = () => T;
function tick(dt) {
  calls(); if (!T) return; const on = (G.on || T.el) && !talkState.on && !document.body.classList.contains('writing') && !document.hidden; if (on) T.t += dt; T.flash = Math.max(0, T.flash - dt);
  const hot = T.t > SHOW && on, p = (hot || T.flash > 0) && T.at ? T.at() : null; ring.visible = arrow.visible = !!p; let out = false;
  if (p) {
    const [x, y, h = .5] = p, b = height(x, y), k = 1 + Math.sin(G.t * 5) * .10; ring.position.copy(at(x, y, b + .025)); ring.scale.setScalar(k * T.r); for (const x of ring.children) x.material.opacity = .72 + .28 * Math.sin(G.t * 5); arrow.position.copy(at(x, y, b + h + .22 + Math.abs(Math.sin(G.t * 4)) * .10)); arrow.rotation.y = G.t * 2; spark -= dt; if (spark < 0) { spark = .42; fxOf(G.scene).pop(at(x + (Math.random() - .5) * .3, y, b + h * .7), 2, .5, { c: '#ffe08a', k: .6, d: .8, s: .026, up: 1.7, g: 5 }); }
    if (hot) { const [sx, sy, front] = screen(x, y, b + h), w = innerWidth, H = innerHeight, m = 62; if (!front || sx < m || sx > w - m || sy < m || sy > H - m) { const a = Math.atan2((sy - H / 2) * (front ? 1 : -1), (sx - w / 2) * (front ? 1 : -1)), k2 = Math.min((w / 2 - m) / Math.abs(Math.cos(a) || 1e-3), (H / 2 - m) / Math.abs(Math.sin(a) || 1e-3)), E = $('edge'); out = true; E.style.left = w / 2 + Math.cos(a) * k2 + 'px'; E.style.top = H / 2 + Math.sin(a) * k2 + 'px'; E.firstElementChild.style.transform = `rotate(${a}rad)`; } }
  }
  if ($('edge').hidden === out) $('edge').hidden = !out; T.el?.classList.toggle('hey', hot);
  if (T.t > T.next && on && !talking()) { T.next = T.t + (T.said < 1 ? 25 : 45); T.said++; if (T.said === 1) note({ kind: '막힘', where: T.id }); const w = typeof T.say === 'function' ? T.say() : T.say; if (w && dev.role !== 'tv') tip(w); }
}
/** 친구가 '여기 봐!'를 누르면 4초 동안 그쪽을 가리킴 */
let pingEl = null; function calls() { if (dev.role === 'tv') return; while (pings.length && G.t - pings[0].t > 4) pings.shift(); const q = [...pings].reverse().find((p) => G.team[p.s] && G.team[p.s] !== G.me), E = pingEl ??= $('ping'); if (!q || !G.on) { if (!E.hidden) E.hidden = true; return; } const c = G.team[q.s], [sx, sy, front] = screen(c.x, c.y, height(c.x, c.y) + .9), w = innerWidth, H = innerHeight, m = 60, inside = front && sx > m && sx < w - m && sy > m && sy < H - m; if (E.dataset.s !== String(q.s)) { E.dataset.s = q.s; E.innerHTML = mark(q.s) + '<b>여기 봐!</b>'; } let x = sx, y = sy; if (!inside) { const a = Math.atan2((sy - H / 2) * (front ? 1 : -1), (sx - w / 2) * (front ? 1 : -1)), k = Math.min((w / 2 - m) / Math.abs(Math.cos(a) || 1e-3), (H / 2 - m) / Math.abs(Math.sin(a) || 1e-3)); x = w / 2 + Math.cos(a) * k; y = H / 2 + Math.sin(a) * k; } E.style.left = x + 'px'; E.style.top = y + 'px'; E.hidden = false; }
/** 카메라가 그곳을 잠깐 비추고 돌아옴 */
export async function glance([x, y, h = .3], { w = 4.6, hold = 1.1 } = {}) { G.on = false; if (G.me) G.me.path = null; flash(3.2); shot({ x, y: y + .15, h, w }, { speed: 2.6 }); await wait(1.0 + hold); shot('follow', { speed: 3 }); await wait(.7); }
