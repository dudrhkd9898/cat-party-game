// 비교 페이지를 파일 하나(dist/index.html)로 묶는다
// 실행: node build.mjs   (three, esbuild 가 설치된 node_modules 경로를 NODE_PATH 로 주거나 이 폴더에서 npm i three esbuild)
import { build } from 'esbuild';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
const here = new URL('.', import.meta.url).pathname;
const b64 = (p) => readFileSync(p).toString('base64');
mkdirSync(here + 'dist', { recursive: true });
for (const [entry, tpl, out] of [['main.js', 'template.html', 'index.html'], ['pixelmethods.js', 'template-pixel.html', 'pixel-methods.html'], ['baked.js', 'template-baked.html', 'baked-light.html'], ['felt.js', 'template-felt.html', 'felt.html'], ['proportions.js', 'template-prop.html', 'proportions.html']]) {
const res = await build({ entryPoints: [here + 'src/' + entry], bundle: true, minify: true, format: 'iife', write: false });
let html = readFileSync(here + tpl, 'utf8');
html = html.replace('__FONT__', () => b64(here + '../mockup/fonts/Galmuri11-Bold.woff2'));
html = html.replace('__GLB__', () => b64(here + 'blender/cat_blender.glb'));
html = html.replace('__PIX__', () => readFileSync(here + '../mockup/pix.js', 'utf8'));
html = html.replace('__SCENES__', () => readFileSync(here + '../mockup/scenes.js', 'utf8'));
html = html.replace('__APP__', () => res.outputFiles[0].text.replace(/<\/script/g, '<\\/script'));
writeFileSync(here + 'dist/' + out, html);
console.log('dist/' + out, (html.length / 1024).toFixed(0), 'KB');
}
