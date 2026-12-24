// 시험용(개발 때만, half-test.html?cat=half): 동작 이름마다 한 마리씩 나란히 세워 본다. window.__clock 을 올려 가며 __ht.step(t) 로 한 장씩. &only=sand = 그 고양이만. __ht.near(x, y, 거리) = 가까이 보기
import * as THREE from 'three';
import { loadDollRig, makeFeltDoll } from './felt-doll.js';
import { createFabrics } from './from-quilt/fabric.js';
import { CATS } from './title-cats.js';
window.__clock = 0; const only = new URLSearchParams(location.search).get('only'), KINDS = only ? only.split(',') : CATS.map((c) => c[0]);
const rig = await loadDollRig(undefined, window.CAT_USER, { all: true }), fab = createFabrics();
const R = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); R.setSize(1280, 720); document.body.append(R.domElement); R.shadowMap.enabled = true;
const sc = new THREE.Scene(); sc.background = new THREE.Color('#dfe7ee'); sc.add(new THREE.HemisphereLight('#fff', '#b9a890', 1.7)); const sun = new THREE.DirectionalLight('#fff2dd', 2.4); sun.position.set(3, 6, 4); sun.castShadow = true; Object.assign(sun.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4 }); sun.shadow.mapSize.setScalar(2048); sc.add(sun);
const g = new THREE.Mesh(new THREE.PlaneGeometry(20, 20), new THREE.MeshStandardMaterial({ color: '#b9d39a' })); g.rotation.x = -Math.PI / 2; g.receiveShadow = true; sc.add(g);
const cam = new THREE.PerspectiveCamera(26, 16 / 9, .1, 50); cam.position.set(1.2, 1.5, 6.2); cam.lookAt(0, .62, 0);
const K = .44, L = [['Idle_Loop'], ['Walk_Loop', .45], ['Jog_Fwd_Loop', 1.1], ['Jump_Loop'], ['Punch_Jab'], ['Swim_Idle_Loop'], ['Push_Loop'], ['Dance_Loop'], ['Sitting_Idle_Loop'], ['Hit_Knockback']];
const D = L.map(([n, v], i) => { const d = makeFeltDoll(fab, rig, KINDS[i % KINDS.length]); d.object.scale.setScalar(K); d.object.position.set((i % 5 - 2) * .85, 0, i < 5 ? -1 : .55); sc.add(d.object); return { d, n, v, x: d.object.position.x, z: d.object.position.z }; });
window.__ht = { D, R, sc, cam, rig, step(t) { window.__clock = t; for (const { d, n, v, x, z } of D) { const o = d.object; if (v) { const a = t * v / .3; o.position.set(x + Math.cos(a) * .3, 0, z + Math.sin(a) * .3); o.rotation.y = -a; }
  if (n === 'Jump_Loop') { const u = (t % .8) / .5; if (u < 1) { o.position.y = 1.4 * u * (1 - u); d.poseMix([[n, u * .5, 1]]); } else { o.position.y = 0; d.poseMix([['Jump_Land', (u - 1) * .5, 1]]); } }
  else if (n === 'Swim_Idle_Loop') { o.position.y = .35; d.arms?.(1); d.poseMix([[n, t * 2.6, 1]]); }
  else if (n === 'Hit_Knockback') { const u = t % 3; d.poseMix([[u < .5 ? 'Idle_Loop' : u < 2 ? n : 'LayToIdle', .3, 1]]); }
  else if (n === 'Push_Loop') d.poseMix([[n, .35, 1]]); else d.poseMix([[n, n === 'Punch_Jab' ? (t % 1) * 1.6 > .56 ? 0 : (t % 1) * 1.6 : Math.floor(t * 12) / 12, 1]]); } },
  near(x, y, z, d = 1.6) { cam.position.set(x + d * .12, y + d * .1, z + d); cam.lookAt(x, y, z); },
  draw() { R.render(sc, cam); return R.domElement.toDataURL('image/jpeg', .85); } };
