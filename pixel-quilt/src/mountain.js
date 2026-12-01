// 퀼트 산 장면: 픽셀 버전과 퀼트 버전이 같이 쓴다
import * as THREE from 'three';
import { sewQuilt } from './from-quilt/quilt.js';
import { ribbon } from './from-quilt/sew.js';
import { noise } from './from-quilt/noise.js';

// ---------- 산 모양 ----------
const Q = { w: 22, d: 15.4, s: 1.1, nx: 20, nz: 14 };
export const PEAK = { x: 0, z: -2.6 };
const sstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const stuffing = (x, z) => 6.4 * Math.exp(-(((x - PEAK.x) / 5.2) ** 2 + ((z - PEAK.z) / 4.4) ** 2))
  + 2.0 * Math.exp(-(((x + 5.8) / 3.0) ** 2 + ((z - 1.2) / 3.0) ** 2))
  + 1.5 * Math.exp(-(((x - 6.2) / 2.8) ** 2 + ((z + 0.4) / 2.8) ** 2))
  + 0.25 * noise(x / 2.6 + 3, z / 2.6);
export function mound(x, z) {
  const edge = Math.min(Q.w / 2 - Math.abs(x), Q.d / 2 - Math.abs(z));
  return 0.09 + Math.max(stuffing(x, z) * sstep(0, 2.4, edge), -0.04);
}

/** 장면을 만든다. 돌려주는 것: 장면, 퀼트(표면 높이 함수 포함), 리본 길의 점들, 휴식 바위 위치 */
export function buildMountain(fabrics, { tableDepth = 24 } = {}) {
  const scene = new THREE.Scene();
  const quilt = sewQuilt(fabrics, Q, mound, { uneven: true });
  scene.add(quilt.group);

  // 탁자 위 리넨 천 (산 뒤로는 탁자가 없어서 하늘이 보인다)
  const table = new THREE.Mesh(new THREE.PlaneGeometry(80, tableDepth), fabrics.linen('#cdb89a'));
  table.rotation.x = -Math.PI / 2;
  table.position.z = 15 - tableDepth / 2;
  table.receiveShadow = true;
  scene.add(table);

  // 리본 길: 산 아래에서 꼭대기까지 지그재그로
  const pathPts = [];
  for (let i = 0; i <= 80; i++) {
    const t = i / 80;
    const x = Math.sin(t * Math.PI * 2.6) * 3.6 * (1 - t * 0.85) + 0.6 * (1 - t);
    const z = 6.6 - (6.6 - PEAK.z - 0.4) * t;
    pathPts.push(new THREE.Vector3(x, 0, z));
  }
  const path = new THREE.Mesh(ribbon(pathPts, 0.55, quilt.surface, { across: 4, sub: 2, lift: 0.05 }), fabrics.satin('#c2473d'));
  path.castShadow = path.receiveShadow = true;
  scene.add(path);
  for (const p of pathPts) p.y = quilt.surface(p.x, p.z);

  // 휴식 바위: 길 위에 꿰매 단 단추
  const buttonMat = fabrics.felt('#eadfc8');
  const holeMat = fabrics.thread('#5a4036');
  const rests = [];
  for (const t of [0.3, 0.62]) {
    const p = pathPts[Math.round(t * 80)];
    const btn = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.52, 0.16, 20), buttonMat);
    btn.position.set(p.x, p.y + 0.1, p.z);
    btn.castShadow = btn.receiveShadow = true;
    scene.add(btn);
    for (const [dx, dz] of [[-0.13, -0.13], [0.13, -0.13], [-0.13, 0.13], [0.13, 0.13]]) {
      const hole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.02, 8), holeMat);
      hole.position.set(p.x + dx, p.y + 0.19, p.z + dz);
      scene.add(hole);
    }
    rests.push(btn.position.clone());
  }

  // 꼭대기 뒤 노란 펠트 해 아플리케
  const sunDisc = new THREE.Mesh(new THREE.CylinderGeometry(1.7, 1.7, 0.14, 40), fabrics.felt('#f2c64a'));
  sunDisc.rotation.x = Math.PI / 2;
  sunDisc.position.set(PEAK.x + 4.2, mound(PEAK.x, PEAK.z) + 1.2, PEAK.z - 5.5);
  sunDisc.castShadow = true;
  scene.add(sunDisc);

  return { scene, quilt, pathPts, rests };
}
