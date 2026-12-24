// 새 고양이 시험 주소만 빌드해서 game/ 에 더한다(있던 파일은 지우지 않음). 쓰는 법: tools/build-cats.sh
import { fileURLToPath } from 'node:url';

const here = fileURLToPath(new URL('.', import.meta.url));

export default {
  root: here,
  base: './',
  publicDir: false,
  build: { target: 'es2022', outDir: `${here}../game`, emptyOutDir: false, assetsDir: 'cats-assets', rollupOptions: { input: { cats: `${here}cats.html`, 'cats-join': `${here}cats-join.html` } } },
};
