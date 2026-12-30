// 15챕터: 밤에서 아침으로. dawn(k) k = 0 밤, .5 해 뜰 무렵, 1 아침. 하늘·안개·빛·땅의 색을 함께 바꿈
import { G, THREE, at, tween } from './tale.js';
const S = [0, .40, .455, .487, .5, 1], SKY = [['#2b3865', '#3f5080', '#7f7ea6', '#efc9b4', '#f8dcbc', '#f8dcbc'], ['#6f7fc6', '#b99ac6', '#ef9fa8', '#ffb67f', '#ffd9a0', '#ffd9a0'], ['#8cc4ec', '#acd6ee', '#d6e9e6', '#fdf0d2', '#fbf1d6', '#e6ecd0']], FOG = ['#8f9fb8', '#ffcf9d', '#f1efd8'], SUN = ['#dcdcff', '#ffc78c', '#fff0cc'], HEMI = [['#dfe0ff', '#b9a3b4'], ['#ffdcd2', '#d99a8a'], ['#eef5ff', '#dcd9b4']], POW = [[1, 1], [1.15, .95], [1.12, 1.0]];
const c = (h) => new THREE.Color(h), mixc = (L, k) => { const i = Math.min(1, Math.floor(k * 2)), u = k * 2 - i; return c(L[i]).lerp(c(L[i + 1]), u); }, num = (L, k) => { const i = Math.min(1, Math.floor(k * 2)), u = k * 2 - i; return L[i] + (L[i + 1] - L[i]) * u; };
let disc = null;
/** 해: 바다 끝에서 떠오르는 빛나는 동그라미 */
function sunDisc() { const o = new THREE.Group(), cv = document.createElement('canvas'), g = cv.getContext('2d'); cv.width = cv.height = 256; const q = g.createRadialGradient(128, 128, 20, 128, 128, 128); q.addColorStop(0, 'rgba(255,236,170,.95)'); q.addColorStop(.35, 'rgba(255,205,120,.55)'); q.addColorStop(1, 'rgba(255,190,120,0)'); g.fillStyle = q; g.fillRect(0, 0, 256, 256); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; const m = (x) => ({ transparent: true, depthWrite: false, fog: false, ...x }), glow = new THREE.Mesh(new THREE.PlaneGeometry(46, 46), new THREE.MeshBasicMaterial(m({ map: t }))), core = new THREE.Mesh(new THREE.CircleGeometry(6.2, 48), new THREE.MeshBasicMaterial(m({ color: '#fff0b8' }))); glow.renderOrder = -8; core.renderOrder = -7; o.add(glow, core); o.visible = false; G.scene.add(o); return o; }
/** 해의 높이 h(바다 끝에서 떠오른 만큼) */
export function sunAt(h, x = 0) { disc ||= sunDisc(); disc.visible = true; disc.position.copy(at(x, 74, h)); }
export function dawn(k) {
  const W = G.W; W.sky.paint(S.map((s, i) => [s, '#' + mixc(SKY.map((L) => L[i]), k).getHexString()])); W.fog.copy(mixc(FOG, k)); W.sun.color.copy(mixc(SUN, k)); W.hemi.color.copy(mixc(HEMI.map((q) => q[0]), k)); W.hemi.groundColor.copy(mixc(HEMI.map((q) => q[1]), k)); W.sun.intensity = 2.35 * num(POW.map((q) => q[0]), k); W.hemi.intensity = 1.62 * num(POW.map((q) => q[1]), k); if (W.sky.stars) W.sky.stars.material.opacity = .85 * Math.max(0, 1 - k * 2.4);
}
/** 해돋이: sec 초 동안 */
export const sunrise = (sec) => tween(sec, (u) => { dawn(u); sunAt(-9 + 19.5 * (1 - (1 - u) ** 1.6)); });
