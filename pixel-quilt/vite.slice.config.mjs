// 냥봉섬 벽 시험 화면(island-slice.html)만 따로 빌드해서 저장소 맨 위 island-slice/ 폴더에 넣는다(GitHub Pages가 그대로 보여 줌).
// 쓰는 법: tools/build-slice.sh
import { fileURLToPath } from 'node:url';

const here = fileURLToPath(new URL('.', import.meta.url));

export default {
  root: here,
  base: './',
  publicDir: false,   // 필요한 파일만 build-slice.sh가 골라 복사
  build: {
    target: 'es2022',
    outDir: `${here}../island-slice`,
    emptyOutDir: true,
    rollupOptions: { input: { index: `${here}island-slice.html` } },
  },
};
