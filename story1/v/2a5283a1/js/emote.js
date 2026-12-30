// 감정 표현: 패드의 얼굴 단추를 누르면 가진 것이 펼쳐지고, 고른 것이 모두의 화면에서 그 고양이 머리 위에 나옴
import { G, tween, wait, E, height } from './stage.js';
import { at } from './world.js';
import { EMO } from './goods.js';
import { V } from './vault.js';
import { cast, on } from './net.js';
import { my, TV } from './co.js';
import { kid } from './who.js';
import { sfx } from './sound.js';
import { el } from './talk.js';
import { tagAt } from './desk.js';
import { stars, puff } from './mill.js';
const $ = (i) => document.getElementById(i); export const owns = (id, k = kid()) => { const it = EMO.find((q) => q.id === id); return it?.v === 0 || !!V.own[k]?.[id]; };
/** s 자리의 고양이가 감정을 드러냄 */
export async function show(s, id) {
  const c = G.team[s], it = EMO.find((q) => q.id === id); if (!c || !it || c.emo) return; c.emo = 1; const sec = it.sec || 2.4, t = tagAt('', () => [c.x, c.y, (c.h || 0) + (c.lift || 0) + 1.0], 'emo'); t.d.innerHTML = it.icon; sfx('bell-pick', { v: .5, r: 1.1 }); c.feel(it.mood, sec, true);
  if (it.move === 'dance') { c.clip = ['Dance_Loop']; for (let k = 0; k < 4; k++) wait(k * 1).then(() => stars(c.x, c.y, .8, 6, ['#ff9fc0', '#ffd65a', '#8fd3ea', '#c9a6ee'][k])); } else if (it.move === 'spin') tween(1.5, (u) => { c.want = null; c.face = u * Math.PI * 6; c.lift = Math.abs(Math.sin(u * Math.PI * 3)) * .16; }).then(() => { c.lift = 0; c.want = 0; }); else if (it.sleep) tween(sec, (u) => { c.tilt = -.18 * Math.sin(Math.min(1, u * 4) * Math.PI / 2) * (u > .9 ? (1 - u) * 10 : 1); }).then(() => { c.tilt = 0; }); else tween(.45, (u) => { c.lift = Math.sin(u * Math.PI) * .22; }).then(() => { c.lift = 0; });
  if (it.fx === 'heart') for (let k = 0; k < 4; k++) wait(k * .3).then(() => stars(c.x + (k % 2 - .5) * .4, c.y, .75, 7, k % 2 ? '#ff8fa3' : '#ef5f78')); if (it.fx === 'star') stars(c.x, c.y, 1, 16); if (it.fx === 'boom') for (let k = 0; k < 5; k++) wait(k * .35).then(() => { sfx('box-open', { v: .4, r: 1.2 + k * .1 }); stars(c.x + (k % 3 - 1) * .8, c.y + .2, 1.5 + (k % 2) * .4, 20, ['#ef5f78', '#ffc83d', '#5a9fe0', '#6fbf6a', '#c9a6ee'][k]); });
  if (it.fx === 'fish') for (let k = 0; k < 9; k++) { const o = G.W.mesh('Fish' + k % 3), x = c.x + (Math.random() - .5) * 1.6, y = c.y + (Math.random() - .5) * 1.0; o.scale.setScalar(1.5); o.visible = false; G.scene.add(o); wait(k * .13).then(() => { o.visible = true; return tween(.7, (u) => { o.position.copy(at(x, y, height(x, y) + .05 + 2.2 * (1 - E.bounce(u)))); o.rotation.set(0, k, 1.4); }); }).then(() => { sfx('land', { v: .2 }); return wait(1.2); }).then(() => tween(.3, (u) => o.scale.setScalar(1.5 * (1 - u) + .01))).then(() => G.scene.remove(o)); }
  await wait(sec); t.off(); if (it.move === 'dance') c.clip = null; c.emo = 0; void puff;
}
on('emo', (o) => { if (G.playing) show(o.s, o.e); });
/** 단추와 펼친 판. 문제를 푸는 동안에는 숨음(CSS) */
export function emoButton() {
  if (TV()) return; const b = $('emoB'), P = $('emoP'); b.hidden = false; let last = -9; const close = () => { P.hidden = true; }; b.onclick = () => { sfx('tap'); if (!P.hidden) { close(); return; } P.replaceChildren(...EMO.filter((q) => owns(q.id)).map((q) => { const x = el('button'); x.innerHTML = q.icon; x.append(el('span', '', q.n)); x.onclick = () => { close(); if (G.t - last < 1.5) return; last = G.t; const s = my(); show(s, q.id); cast({ k: 'emo', s, e: q.id }); }; return x; })); P.hidden = false; }; addEventListener('pointerdown', (e) => { if (!P.hidden && !P.contains(e.target) && !b.contains(e.target)) close(); });
}
