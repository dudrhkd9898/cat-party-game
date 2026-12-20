// 개울 셰이더를 원본(Water.blend) 물 모양 위에 그려 블렌더 기준 그림과 견주는 화면(개발용).
// 주소: creek-demo.html?ref=1&dbg=0~10&frame=1&px=480&hash=new   (원본 물 모양은 public/water-ref/water_mesh.json: tools/water/creek_ref_render.py 가 만듦, git 제외)
import * as THREE from 'three';
import { createCreekRef } from './water/creek.js';
export async function runCreekRef(Q) {
  const px = Number(Q.get('px') || 480), dbg = Number(Q.get('dbg') || 0), frame = Number(Q.get('frame') || 1);
  document.getElementById('ui').style.display = 'none'; document.getElementById('credit').style.display = 'none';
  const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1); renderer.setSize(px, px, false); document.getElementById('view').appendChild(renderer.domElement);
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0, 0, 0);
  const data = await (await fetch('./water-ref/water_mesh.json')).json();
  const bed = Q.get('bed');   // 한 색 바닥(선형 r,g,b): 물만 견줄 때
  if (bed) { const c = bed.split(',').map(Number); const m = new THREE.Mesh(new THREE.PlaneGeometry(4, 4), new THREE.MeshBasicMaterial({ color: new THREE.Color().setRGB(c[0], c[1], c[2], THREE.LinearSRGBColorSpace) })); m.position.z = 0.5; scene.add(m); }
  const o = { debug: dbg, hash: Q.get('hash') || 'new' };
  for (const k of ['glint', 'ior', 'dotBright', 'colorK']) if (Q.has(k)) o[k] = Number(Q.get(k));
  const ref = createCreekRef(data, o); scene.add(ref.mesh);
  const cam = new THREE.OrthographicCamera(-0.7, 0.7, 0.7, -0.7, 0.1, 20); cam.position.set(0, 0, 5); cam.lookAt(0, 0, 0);
  ref.setFrame(frame); ref.render(renderer, scene, cam);
  window.__ref = ref; window.__ready = true;
}
