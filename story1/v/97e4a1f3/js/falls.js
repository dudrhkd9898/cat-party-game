// 폭포와 동굴(9챕터): 떨어지는 물, 물보라, 동굴 안의 등불과 일기장 받침
import { prop, solid, mesh, G, THREE, at, puff, each, light, twinkle } from './tale.js';
export const FALL = [-1.7, 2.55], CAVE = [8.3, .1];
export function dressFalls(P) {
  // 흘러내리는 물: 세로줄 무늬를 아래로 흘림
  const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = 256; c.height = 256; g.fillStyle = '#8fd3e4'; g.fillRect(0, 0, 256, 256); let s = 5; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 60; i++) { g.fillStyle = r() < .6 ? 'rgba(255,255,255,.75)' : 'rgba(90,175,205,.6)'; const x = r() * 256, y = r() * 256, h = 40 + r() * 120; g.beginPath(); g.roundRect(x, y, 5 + r() * 9, h, 6); g.fill(); g.beginPath(); g.roundRect(x, y - 256, 5 + r() * 9, h, 6); g.fill(); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1.2, 1.4); t.colorSpace = THREE.SRGBColorSpace; const m = new THREE.MeshBasicMaterial({ map: t, transparent: true, opacity: .93, side: THREE.DoubleSide }), geo = new THREE.PlaneGeometry(1.7, 1, 12, 20), p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i) + .5; const top = Math.max(0, y - .86) / .14; p.setZ(i, .10 * Math.cos(x * 1.8) - top * .55 * top); p.setY(i, y - top * .02); } geo.computeVertexNormals(); const w = new THREE.Mesh(geo, m), H = 2.15; w.scale.y = H; w.position.copy(at(FALL[0], FALL[1] - .10, -.18)); G.scene.add(w); P.water = w; G.every.push((dt) => { t.offset.y += dt * .85; });
  let k = 0; G.every.push((dt) => { if (G.dark || G.rush) return; k -= dt; if (k < 0) { k = .16; puff(FALL[0] + (Math.random() - .5) * 1.5, FALL[1] - .35, .02, 1, .8, '#ffffff'); } });
  for (const [x, y] of [[-3.0, 2.2], [-.5, 2.25]]) { prop('RockA', x, y, { s: 1.6, r: x }); solid(x, y, .42); }
  // 동굴: 입구 아치, 등불, 일기장 받침
  for (const [x, y] of [[6.6, 1.1], [10.3, 1.0], [10.6, -1.3]]) { const o = prop('Post', x, y, { s: 1.2 }), l = mesh('Lantern'); l.position.y = .60; l.scale.setScalar(.9); o.add(l); solid(x, y, .14); } prop('Altar', CAVE[0], CAVE[1] + 1.25, { s: 1.0 }); solid(CAVE[0], CAVE[1] + 1.25, .62); P.diary = prop('Diary', CAVE[0], CAVE[1] + 1.18, { h: .74, s: 1.5, r: .1 }); P.diary.rotation.x = .28; twinkle(CAVE[0], CAVE[1] + 1.1, 1.1); P.glow = []; for (const [x, y, h] of [[6.6, 1.1, .75], [10.3, 1.0, .75], [8.3, 1.2, 1.3]]) { const l = new THREE.PointLight('#ffcf80', 0, 5.5, 1.4); l.position.copy(at(x, y - .3, h)); G.scene.add(l); P.glow.push(l); }
  void each; return P;
}
/** 동굴 안의 어둠 */
export const inCave = (P, v, sec = .6) => { light(v ? .16 : 1, v ? .42 : 1, sec); for (const l of P.glow) l.intensity = v ? 3.2 : 0; };
