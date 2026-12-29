// 15챕터: 밤에서 아침으로. dawn(k) k = 0 밤, .5 해 뜰 무렵, 1 아침. 하늘·안개·빛·땅의 색을 함께 바꿈
import { G, THREE, at, tween } from './tale.js';
import { get } from './stage.js';
const S = [0, .30, .46, .5, 1], SKY = [['#1c2350', '#343c78', '#6a659f', '#7a73a8', '#7a73a8'], ['#6f7fc6', '#e39fb4', '#ffb27f', '#ffd9a0', '#ffd9a0'], ['#8cc4ec', '#bfe0ee', '#fdf0d2', '#fbf1d6', '#e6ecd0']], FOG = ['#7a73a8', '#ffcf9d', '#f1efd8'], SUN = ['#c3d2ff', '#ffc78c', '#fff0cc'], HEMI = [['#c4ccff', '#8f86b8'], ['#ffdcd2', '#d99a8a'], ['#eef5ff', '#dcd9b4']], POW = [[1, 1], [1.15, .95], [1.12, 1.0]];
const c = (h) => new THREE.Color(h), mixc = (L, k) => { const i = Math.min(1, Math.floor(k * 2)), u = k * 2 - i; return c(L[i]).lerp(c(L[i + 1]), u); }, num = (L, k) => { const i = Math.min(1, Math.floor(k * 2)), u = k * 2 - i; return L[i] + (L[i + 1] - L[i]) * u; };
let DAY = null, disc = null, last = -1; const NIGHT = {};
/** 아침의 땅 색을 미리 받아 둠 */
export async function loadDawn() { DAY ||= await get('data/altarday.json'); }
/** 해: 바다 끝에서 떠오르는 빛나는 동그라미 */
function sunDisc() { const o = new THREE.Group(), cv = document.createElement('canvas'), g = cv.getContext('2d'); cv.width = cv.height = 256; const q = g.createRadialGradient(128, 128, 20, 128, 128, 128); q.addColorStop(0, 'rgba(255,236,170,.95)'); q.addColorStop(.35, 'rgba(255,205,120,.55)'); q.addColorStop(1, 'rgba(255,190,120,0)'); g.fillStyle = q; g.fillRect(0, 0, 256, 256); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; const m = (x) => ({ transparent: true, depthWrite: false, fog: false, ...x }), glow = new THREE.Mesh(new THREE.PlaneGeometry(46, 46), new THREE.MeshBasicMaterial(m({ map: t }))), core = new THREE.Mesh(new THREE.CircleGeometry(6.2, 48), new THREE.MeshBasicMaterial(m({ color: '#fff0b8' }))); glow.renderOrder = -8; core.renderOrder = -7; o.add(glow, core); o.visible = false; G.scene.add(o); return o; }
/** 해의 높이 h(바다 끝에서 떠오른 만큼) */
export function sunAt(h, x = 0) { disc ||= sunDisc(); disc.visible = true; disc.position.copy(at(x, 74, h)); }
export function dawn(k) {
  const W = G.W; W.sky.paint(S.map((s, i) => [s, '#' + mixc(SKY.map((L) => L[i]), k).getHexString()])); W.fog.copy(mixc(FOG, k)); W.sun.color.copy(mixc(SUN, k)); W.hemi.color.copy(mixc(HEMI.map((q) => q[0]), k)); W.hemi.groundColor.copy(mixc(HEMI.map((q) => q[1]), k)); W.sun.intensity = 2.35 * num(POW.map((q) => q[0]), k); W.hemi.intensity = 1.62 * num(POW.map((q) => q[1]), k); if (W.sky.stars) W.sky.stars.material.opacity = .85 * Math.max(0, 1 - k * 2.4);
  if (DAY && (Math.abs(k - last) > .045 || k === 0 || k === 1) && k !== last) { last = k; for (const n in DAY) { const a = W.G[n].attributes.color, A = NIGHT[n] ||= { a: a.array.slice(), b: day(DAY[n]) }; for (let i = 0; i < a.array.length; i++) a.array[i] = A.a[i] + (A.b[i] - A.a[i]) * k; a.needsUpdate = true; } }
}
const day = (t) => { const s = atob(t), o = new Uint16Array(s.length); for (let i = 0; i < s.length; i++) o[i] = Math.round((s.charCodeAt(i) / 255) ** 2 * 65535); return o; };
/** 해돋이: sec 초 동안 */
export const sunrise = (sec) => tween(sec, (u) => { dawn(u); sunAt(-9 + 19.5 * (1 - (1 - u) ** 1.6)); });
