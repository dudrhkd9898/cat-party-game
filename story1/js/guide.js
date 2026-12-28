// 길 안내와 도움: 새 할 일이 생기면 그곳을 비추고 돌아옴 → 15초 동안 나아가지 못하면 쓸 물건이 반짝임 → 30초가 넘으면 다음 행동 하나만 말로 알려 줌
import * as THREE from 'three';
import { G, shot, screen, wait, height, tapSpot, route } from './stage.js';
import { at } from './world.js';
import { tip, talkState, goal } from './talk.js';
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
  if (!T) return; const on = (G.on || T.el) && !talkState.on && !document.body.classList.contains('writing') && !document.hidden; if (on) T.t += dt; T.flash = Math.max(0, T.flash - dt);
  const hot = T.t > SHOW && on, p = (hot || T.flash > 0) && T.at ? T.at() : null; ring.visible = arrow.visible = !!p; let out = false;
  if (p) {
    const [x, y, h = .5] = p, b = height(x, y), k = 1 + Math.sin(G.t * 5) * .10; ring.position.copy(at(x, y, b + .025)); ring.scale.setScalar(k * T.r); for (const x of ring.children) x.material.opacity = .72 + .28 * Math.sin(G.t * 5); arrow.position.copy(at(x, y, b + h + .22 + Math.abs(Math.sin(G.t * 4)) * .10)); arrow.rotation.y = G.t * 2; spark -= dt; if (spark < 0) { spark = .42; fxOf(G.scene).pop(at(x + (Math.random() - .5) * .3, y, b + h * .7), 2, .5, { c: '#ffe08a', k: .6, d: .8, s: .026, up: 1.7, g: 5 }); }
    if (hot) { const [sx, sy, front] = screen(x, y, b + h), w = innerWidth, H = innerHeight, m = 62; if (!front || sx < m || sx > w - m || sy < m || sy > H - m) { const a = Math.atan2((sy - H / 2) * (front ? 1 : -1), (sx - w / 2) * (front ? 1 : -1)), k2 = Math.min((w / 2 - m) / Math.abs(Math.cos(a) || 1e-3), (H / 2 - m) / Math.abs(Math.sin(a) || 1e-3)), E = $('edge'); out = true; E.style.left = w / 2 + Math.cos(a) * k2 + 'px'; E.style.top = H / 2 + Math.sin(a) * k2 + 'px'; E.firstElementChild.style.transform = `rotate(${a}rad)`; } }
  }
  if ($('edge').hidden === out) $('edge').hidden = !out; T.el?.classList.toggle('hey', hot);
  if (T.t > T.next && on && !talking()) { T.next = T.t + (T.said < 1 ? 25 : 45); T.said++; if (T.said === 1) note({ kind: '막힘', where: T.id }); const w = typeof T.say === 'function' ? T.say() : T.say; if (w) tip(w); }
}
/** 카메라가 그곳을 잠깐 비추고 돌아옴 */
export async function glance([x, y, h = .3], { w = 4.6, hold = 1.1 } = {}) { G.on = false; if (G.me) G.me.path = null; flash(3.2); shot({ x, y: y + .15, h, w }, { speed: 2.6 }); await wait(1.0 + hold); shot('follow', { speed: 3 }); await wait(.7); }
/** 고양이가 그곳에서 r 안으로 들어올 때까지 */
export const near = (p, r = .9) => new Promise((ok) => { const f = () => { const [x, y] = typeof p === 'function' ? p() : p; if (G.on && G.me && Math.hypot(G.me.x - x, G.me.y - y) < r) { G.every.splice(G.every.indexOf(f), 1); ok(); } }; G.every.push(f); });
/** 할 일 하나: 글을 띄우고, 그곳을 비추고, 닿을 때까지 기다림. 끝나면 조작이 멈춘 상태 */
export async function go({ id, text, say, p, r = .9, look = true, h = .6, size = 1.4 }) {
  goal(text, say); guide({ id, at: () => [p[0], p[1], h], say, r: size }); if (look) await glance([p[0], p[1], .3]); else shot('follow'); G.on = true; await near(p, r); G.on = false; if (G.me) G.me.path = null; guide(null); goal(null); sfx('get', { v: .6 });
}
/**
 * 가까이 가면 뜨는 큰 단추. 물건을 바로 눌러도 됨. n 번 누를 때까지 each(몇 번째) 를 차례로 기다림
 * o = {id, label, p() 물건 자리, r 뜨는 거리, n, each, say, from 걸어가 설 자리}
 */
export function press({ id, label, p, r = 1.1, n = 1, each, say, from, key = 'Space' }) {
  return new Promise((ok) => {
    const b = $('act'); b.textContent = label; let k = 0, busy = false; guide({ id, at: () => { const [x, y, h] = p(); return [x, y, h ?? .6]; }, say, r: 1.3, el: null });
    const close = () => { const [x, y] = p(); return Math.hypot(G.me.x - x, G.me.y - y) < r; }, tick = () => { const s = !close() || busy || !G.on; if (b.hidden !== s) b.hidden = s; }, hit = async () => { if (busy || !G.on || !close()) return; busy = true; b.hidden = true; k++; progress(); G.me.path = null; await each?.(k); busy = false; if (k >= n) end(); };
    const key_ = (e) => { if (e.code === key && !e.repeat) { e.preventDefault(); hit(); } }, end = () => { G.every.splice(G.every.indexOf(tick), 1); b.hidden = true; b.onclick = null; tapSpot.f = null; removeEventListener('keydown', key_); guide(null); ok(); };
    b.onclick = hit; addEventListener('keydown', key_); G.every.push(tick);
    tapSpot.f = (sx, sy) => { if (!G.on) return false; const [x, y, h = .5] = p(), [a, c] = screen(x, y, height(x, y) + h * .5); if (Math.hypot(sx - a, sy - c) > 110) return false; if (close()) { hit(); return true; } const q = from?.() || [x, y]; G.me.path = route(G.me, q[0], q[1]); return true; };
  });
}
