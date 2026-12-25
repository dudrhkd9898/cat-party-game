// <이름>.glb + <이름>.json(얼굴 치수) → 게임 파일 public/figure/cats/<이름>.glb (2026-12-24). 들어가는 것 = "냥봉섬 고양이 표정" 페이지의 m/ 폴더, 또는 export.py 가 .blend 에서 꺼낸 것
//   node tools/cats/pack.mjs <폴더> [그림 크기, 안 쓰면 1024]
// 점의 값을 짧게 적고 그림을 줄이고, 얼굴 치수(json)를 glb 안(장면의 extras.face)에 같이 넣어 늘 짝이 맞게 한다. 모양·뼈·무게는 그대로. 얼굴 움직임은 src/half/face.js(같은 짝)
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url'; import sharp from 'sharp';
import { NodeIO } from '@gltf-transform/core'; import { ALL_EXTENSIONS } from '@gltf-transform/extensions'; import { dedup, prune, quantize, weld } from '@gltf-transform/functions';
const [, , from, size = 1024] = process.argv, OUT = path.join(path.dirname(fileURLToPath(import.meta.url)), '../../public/figure/cats'), io = new NodeIO().registerExtensions(ALL_EXTENSIONS); fs.mkdirSync(OUT, { recursive: true });
const short = (v) => (typeof v === 'number' ? +v.toPrecision(6) : Array.isArray(v) ? v.map(short) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, short(x)])) : v);
for (const f of fs.readdirSync(from).filter((n) => n.endsWith('.glb'))) {
  const id = f.slice(0, -4), d = await io.read(path.join(from, f)), root = d.getRoot();
  if (!root.listExtensionsUsed().some((e) => e.extensionName === 'KHR_mesh_quantization')) await d.transform(dedup(), weld(), prune(), quantize({ quantizePosition: 14, quantizeNormal: 12, quantizeTexcoord: 13, quantizeWeight: 8 }));
  for (const t of root.listTextures()) if (!t.getName().startsWith('dummy')) t.setImage(new Uint8Array(await sharp(t.getImage()).resize(+size, +size, { kernel: 'lanczos3' }).jpeg({ quality: 90, chromaSubsampling: '4:4:4', mozjpeg: true }).toBuffer())).setMimeType('image/jpeg');
  for (const m of root.listMaterials()) m.setExtension('KHR_materials_specular', null);
  root.listScenes()[0].setExtras({ face: short(JSON.parse(fs.readFileSync(path.join(from, `${id}.json`), 'utf8'))) }); await d.transform(prune()); root.listExtensionsUsed().find((e) => e.extensionName === 'KHR_materials_specular')?.dispose();
  const out = path.join(OUT, f); await io.write(out, d); console.log(id, Math.round(fs.statSync(out).size / 1024) + 'KB', root.listTextures().map((t) => `${t.getName()} ${t.getSize()[0]} ${Math.round(t.getImage().length / 1024)}KB`).join(', '));
}
