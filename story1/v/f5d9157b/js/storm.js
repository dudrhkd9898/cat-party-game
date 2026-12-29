// 먹구름 대장(받은 그림 15, 모양 tools/fine/cloud.py): 제단 위에 떠서 심술을 부림. 문제를 풀 때마다 움찔하며 작아지고, 볼을 부풀려 바람을 불고, 끝내 달아남
import * as THREE from 'three';
import { G, tween, E, wait, shake } from './stage.js';
import { at } from './world.js';
import { sfx } from './sound.js';
import { puff, stars } from './mill.js';
const SH = [.6469, -.225, .0225], MOUTH = [0, -.2419, .63], BROW = [.2588, .1575, .52];
export function storm(x, y, h, s = 1.7, face = 0) {
  const W = G.W, g = new THREE.Group(), b = new THREE.Group(), calm = W.mesh('Boss'), blow = W.mesh('BossBlow'), eyes = W.mesh('BossEyes', 'prop', false), piv = ([px, py, pz], m) => { const o = new THREE.Group(); o.position.set(px, py, pz); m.position.set(-px, -py, -pz); o.add(m); return o; };
  const brow = [piv([-BROW[0], BROW[1], BROW[2]], W.mesh('BossBrowL', 'prop', false)), piv(BROW, W.mesh('BossBrowR', 'prop', false))], la = piv(SH, W.mesh('BossArm')), lb = piv(SH, W.mesh('BossArm')), fl = new THREE.Group(); fl.scale.x = -1; fl.add(lb);
  b.add(calm, blow, eyes, ...brow, la, fl); g.add(b); G.scene.add(g); blow.visible = false;
  const o = { g, x, y, h, s, face, sq: 0, fat: 0, hurt: 0, gone: false, k: s, a: 0, seed: Math.random() * 9 };
  const tick = (dt) => {
    if (o.gone) return; const t = G.t + o.seed; o.hurt = Math.max(0, o.hurt - dt); const w = o.hurt > 0 ? 1 : 0; o.a += (w - o.a) * Math.min(1, dt * 9); o.k += (o.s - o.k) * Math.min(1, dt * 3.2); o.sq *= Math.exp(-dt * 5);
    g.position.copy(at(o.x + Math.sin(t * .6) * .10 + Math.sin(t * 38) * .035 * o.a, o.y, o.h + Math.sin(t * 1.1) * .07)); g.rotation.set(0, o.face, Math.sin(t * .8) * .03); const br = Math.sin(t * 1.5) * .014, q = o.fat; g.scale.setScalar(o.k); b.scale.set(1 + br + q * .10 + o.sq * .3, 1 - br + q * .06 - o.sq * .5, 1 + br + q * .12 + o.sq * .3);
    // 화난 눈썹(가만히 있을 때) ↔ 놀라서 안쪽이 올라간 눈썹(맞았을 때). 팔은 허리춤에서 흔들다가 맞으면 번쩍 듦
    brow.forEach((m, i) => { const k = i ? 1 : -1; m.rotation.z = k * (-.62 * o.a + Math.sin(t * 1.3) * .03); m.position.y = BROW[1] + .055 * o.a; }); const arm = Math.sin(t * 1.4) * .10 + 1.9 * o.a - .35 * q; la.rotation.z = arm + Math.sin(t * 30) * .12 * o.a; lb.rotation.z = arm + Math.cos(t * 30) * .12 * o.a; la.rotation.x = lb.rotation.x = -.5 * q;
  };
  G.every.push(tick); tick(0); const mouth = () => b.localToWorld(new THREE.Vector3(...MOUTH));
  return Object.assign(o, {
    /** 맞은 시늉: 움찔하고 to 배로 작아짐 */
    ouch(to = o.s) { o.hurt = 1.3; o.sq = .30; o.s = to; sfx('stretch', { r: 1.3 }); stars(o.x, o.y - .4, o.h, 12); },
    /** 볼을 부풀렸다가 바람을 붊. 흰 뭉게구름이 (tx, ty) 쪽으로 날아감 */
    async gust(tx = o.x, ty = o.y - 3, n = 7) { await tween(.75, (u) => { o.fat = E.io(u); }); calm.visible = false; blow.visible = true; sfx('swish', { r: .55, v: .7 }); shake(.5); const m0 = mouth(), mat = new THREE.MeshLambertMaterial({ color: '#ffffff', transparent: true }), geo = new THREE.IcosahedronGeometry(.16, 3); for (let i = 0; i < n; i++) wait(i * .13).then(() => { const g_ = new THREE.Group(), M = mat.clone(); for (const [a, c, e, r] of [[0, 0, 0, 1], [.13, .03, .02, .75], [-.12, .02, .03, .7], [.02, .12, 0, .72], [0, -.08, .05, .7]]) { const p = new THREE.Mesh(geo, M); p.position.set(a, c, e); p.scale.setScalar(r); g_.add(p); } G.scene.add(g_); const e = at(tx + (Math.random() - .5) * 2.2, ty + (Math.random() - .5) * 1.0, .5 + Math.random() * .5); tween(1.15, (u) => { g_.position.lerpVectors(m0, e, 1 - (1 - u) ** 1.7); g_.position.y += Math.sin(u * Math.PI) * .25; g_.scale.setScalar(.35 + u * 1.9); g_.rotation.z = u * 2 + i; M.opacity = u < .55 ? .95 : .95 * (1 - (u - .55) / .45); }).then(() => G.scene.remove(g_)); }); await tween(1.1, (u) => { o.fat = 1 - .8 * E.io(u); }); blow.visible = false; calm.visible = true; o.fat = 0; },
    /** 작아지며 하늘로 달아남 */
    async flee() { if (o.gone) return; o.hurt = 9; if (!G.rush) { sfx('repel', { r: 1.2 }); const x0 = o.x, h0 = o.h; await tween(1.5, (u) => { const e = u * u; o.x = x0 + Math.sin(u * 14) * .35 * (1 - u) + e * 3.2; o.h = h0 + e * 4.2; o.s = Math.max(.02, s * .55 * (1 - e)); }); puff(o.x, o.y, o.h, 8, 1.2, '#cfc6e4'); } o.drop(); },
    drop() { o.gone = true; G.scene.remove(g); const i = G.every.indexOf(tick); if (i >= 0) G.every.splice(i, 1); },
  });
}
