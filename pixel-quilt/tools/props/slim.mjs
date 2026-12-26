// 소품·맵 glb 의 삼각형 줄이기(2026-12-26 노트북 최적화): 모양·점 색·면 방향이 거의 그대로인 만큼만 합침. 만드는 스크립트(make_*.py)를 다시 돌린 뒤 이것도 다시 돌림.
//   node tools/props/slim.mjs public/props/yarn.glb [더 …]        허용 오차 E=0.0015(물건 크기에 견준 값. 맵처럼 큰 덩어리로 합친 것은 E=0.0004), 양자화 안 함 RAW=1(맵), ONLY=leaf,rock = 이름에 이 글자가 든 물건만
//   맵: ONLY=leaf,cap,rock,stone E=0.0004 RAW=1 node tools/props/slim.mjs public/maps/potato-camp.glb public/maps/raft-sea.glb
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { dequantize, weld, quantize, prune } from '@gltf-transform/functions';
import { MeshoptSimplifier as S } from 'meshoptimizer';
import { statSync } from 'node:fs';
await S.ready; const io = new NodeIO().registerExtensions(ALL_EXTENSIONS), E = +(process.env.E || 0.0015), WC = E / 0.012, WN = E / 0.15;      // 색 1.2%·면 방향 0.15 만큼 달라지는 것을 모양이 E 만큼 달라지는 것과 같게 봄
for (const f of process.argv.slice(2)) {
  const doc = await io.read(f), kb0 = statSync(f).size >> 10; await doc.transform(dequantize(), weld()); let a = 0, b = 0; const only = process.env.ONLY?.split(','), named = new Map(); for (const o of doc.getRoot().listNodes()) if (o.getMesh()) named.set(o.getMesh(), o.getName());
  for (const m of doc.getRoot().listMeshes()) if (!only || only.some((w) => named.get(m)?.includes(w))) for (const p of m.listPrimitives()) {
    const P = p.getAttribute('POSITION'), N = p.getAttribute('NORMAL'), C = p.getAttribute('COLOR_0'), I = p.getIndices(); if (!I || p.listTargets().length || p.getAttribute('JOINTS_0')) continue;
    const n = P.getCount(), pos = new Float32Array(n * 3), k = 3 + (C ? C.getElementSize() : 0), at = new Float32Array(n * k), v = [], w = [WN, WN, WN, ...Array(k - 3).fill(WC)]; for (let i = 0; i < n; i++) { P.getElement(i, v); pos.set(v.slice(0, 3), i * 3); N.getElement(i, v); at.set(v.slice(0, 3), i * k); if (C) { C.getElement(i, v); at.set(v.slice(0, k - 3), i * k + 3); } }
    const src = Uint32Array.from(I.getArray()), [out] = S.simplifyWithAttributes(src, pos, 3, at, k, w, null, 3, E, []); a += src.length / 3; b += out.length / 3; I.setArray(out);
  }
  await doc.transform(prune({ keepAttributes: true, keepLeaves: true, keepExtras: true }), weld()); const { compactPrimitive } = await import('@gltf-transform/functions'); for (const m of doc.getRoot().listMeshes()) for (const p of m.listPrimitives()) compactPrimitive(p);
  if (!process.env.RAW) await doc.transform(quantize({ quantizeNormal: 8, quantizeColor: 8 })); await io.write(f, doc); console.log(f.split('/').pop(), `손댄 것의 삼각형 ${a} → ${b}, ${kb0} → ${statSync(f).size >> 10}KB`);
}
