// 잠든 강아지(불독, 2026-12-25) glb 를 게임용으로 줄임: 점 값을 짧게, 그림은 jpg.  node tools/creatures/pack_bulldog.mjs <들어가는 glb> [그림 크기]
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url'; import sharp from 'sharp';
import { NodeIO } from '@gltf-transform/core'; import { ALL_EXTENSIONS } from '@gltf-transform/extensions'; import { dedup, prune, quantize, weld } from '@gltf-transform/functions';
const [, , from, size = 1536] = process.argv, out = path.join(path.dirname(fileURLToPath(import.meta.url)), '../../../public/props/dozy-dog.glb'), io = new NodeIO().registerExtensions(ALL_EXTENSIONS), d = await io.read(from), R = d.getRoot();
for (const a of R.listAccessors()) a.setSparse(false);      // 움직이는 점만 적는 방식은 값이 0으로 저장돼서 끔(gltf-transform 4.5.1)
await d.transform(dedup(), weld(), prune({ keepAttributes: true }), quantize({ quantizePosition: 14, quantizeNormal: 10, quantizeTexcoord: 13, quantizeColor: 8, quantizeWeight: 8 }));
for (const t of R.listTextures()) t.setImage(new Uint8Array(await sharp(t.getImage()).resize(+size, +size, { kernel: 'lanczos3' }).jpeg({ quality: 88, chromaSubsampling: '4:4:4', mozjpeg: true }).toBuffer())).setMimeType('image/jpeg');
for (const m of R.listMaterials()) m.setExtension('KHR_materials_specular', null);
R.listExtensionsUsed().find((e) => e.extensionName === 'KHR_materials_specular')?.dispose(); await io.write(out, d); const p = R.listMeshes()[0].listPrimitives(); console.log(Math.round(fs.statSync(out).size / 1024) + 'KB', '덩어리', p.length, p[0].listSemantics().join(), '모양', p[0].listTargets().length, R.listTextures().map((t) => Math.round(t.getImage().length / 1024) + 'KB').join());
