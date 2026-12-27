// 소품 묶음에서 물건 하나만 따로 파일로: 그 물건 하나만 쓰는 게임이 묶음을 통째로 받지 않게.
//   node tools/props/pick.mjs public/props/yarn.glb BallBlue public/props/ball.glb
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { prune } from '@gltf-transform/functions';
const [src, name, out] = process.argv.slice(2), io = new NodeIO().registerExtensions(ALL_EXTENSIONS), doc = await io.read(src);
for (const n of doc.getRoot().listNodes()) if (n.getMesh() && n.getName() !== name) n.dispose();
await doc.transform(prune({ keepAttributes: true })); await io.write(out, doc); console.log(out, doc.getRoot().listMeshes().map((m) => m.listPrimitives()[0].getIndices().getCount() / 3), '삼각형');
