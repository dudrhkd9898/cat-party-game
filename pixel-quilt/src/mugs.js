// 이름표에 넣는 고양이 얼굴 사진(2026-12-24). 지금 장면의 고양이 모형을 그대로 찍으므로, 고양이 모형이 바뀌면 사진도 저절로 바뀜
import * as THREE from 'three';
import { headOf } from './dizzy.js';
/** C = 고양이들 [{root, doll}](scene 에 들어 있는 것), H = 고양이 키, unit = 그 키가 되는 배율. 반환 = 고양이마다 그림 주소(바탕 투명) */
export function mugshots(renderer, scene, C, H, unit, size = 192) {
  const rt = new THREE.WebGLRenderTarget(size, size, { samples: 4 }), cam = new THREE.PerspectiveCamera(20, 1, 0.05, 30), px = new Uint8Array(size * size * 4), cv = document.createElement('canvas'), g = cv.getContext('2d'), p = new THREE.Vector3(), clear = renderer.getClearColor(new THREE.Color()), alpha = renderer.getClearAlpha();
  const LUT = new Uint8ClampedArray(256).map((_, i) => { const c = i / 255; return 255 * (c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055); }), hid = scene.children.filter((o) => o.visible && !o.isLight); cv.width = cv.height = size;
  hid.forEach((o) => { o.visible = false; }); renderer.setClearColor(0, 0); const out = [];
  for (const c of C) {
    const { position: P, rotation: R, scale: S } = c.root, keep = [P.clone(), R.clone(), S.clone()]; P.set(0, 0, 0); R.set(0, -0.32, 0); S.setScalar(unit); c.root.visible = true; c.doll.poseMix([['Idle_Loop', 0, 1]]); c.doll.portrait?.(); c.root.updateMatrixWorld(true);
    p.setFromMatrixPosition(headOf(c.doll).matrixWorld); const h = Math.max(H * 0.5, H - p.y * 0.86) * (c.doll.wide || 1); p.y = (p.y * 0.9 + H) / 2; cam.position.set(p.x, p.y + H * 0.16, p.z + h / 0.33); cam.lookAt(p.x, p.y, p.z);
    renderer.setRenderTarget(rt); renderer.clear(); renderer.render(scene, cam); renderer.readRenderTargetPixels(rt, 0, 0, size, size, px);
    const im = g.createImageData(size, size); for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) { const a = (y * size + x) * 4, b = ((size - 1 - y) * size + x) * 4, k = px[a + 3]; for (let j = 0; j < 3; j++) im.data[b + j] = LUT[k ? Math.min(255, px[a + j] * 255 / k) | 0 : 0]; im.data[b + 3] = k; }
    g.putImageData(im, 0, 0); out.push(cv.toDataURL()); c.root.visible = false; P.copy(keep[0]); R.copy(keep[1]); S.copy(keep[2]);
  }
  renderer.setRenderTarget(null); renderer.setClearColor(clear, alpha); hid.forEach((o) => { o.visible = true; }); rt.dispose(); return out;
}

/** 그 물체들만 투명 바탕에 찍은 사진 한 장(그림 주소). cam 은 이미 놓아 둔 카메라 */
export function photo(renderer, scene, things, cam, size = 192) {
  const rt = new THREE.WebGLRenderTarget(size, size, { samples: 4 }), px = new Uint8Array(size * size * 4), cv = document.createElement('canvas'), g = cv.getContext('2d'), clear = renderer.getClearColor(new THREE.Color()), alpha = renderer.getClearAlpha(), bg = scene.background, hid = scene.children.filter((o) => o.visible && !o.isLight && !things.includes(o));
  cv.width = cv.height = size; hid.forEach((o) => { o.visible = false; }); scene.background = null; renderer.setClearColor(0, 0); cam.updateMatrixWorld(true); renderer.setRenderTarget(rt); renderer.clear(); renderer.render(scene, cam); renderer.readRenderTargetPixels(rt, 0, 0, size, size, px); renderer.setRenderTarget(null); renderer.setClearColor(clear, alpha); scene.background = bg; hid.forEach((o) => { o.visible = true; }); rt.dispose();
  const im = g.createImageData(size, size), up = (v) => { const c = v / 255; return 255 * (c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055); }; for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) { const a = (y * size + x) * 4, b = ((size - 1 - y) * size + x) * 4, k = px[a + 3]; for (let j = 0; j < 3; j++) im.data[b + j] = up(k ? Math.min(255, px[a + j] * 255 / k) : 0); im.data[b + 3] = k; } g.putImageData(im, 0, 0); return cv.toDataURL();
}
