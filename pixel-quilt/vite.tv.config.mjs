// TV + 휴대폰 페이지만 따로 빌드해서 저장소 맨 위 game/ 폴더에 넣는다(GitHub Pages가 그대로 보여 줌).
// 쓰는 법: tools/build-tv.sh
import { fileURLToPath } from 'node:url';

const here = fileURLToPath(new URL('.', import.meta.url));

export default {
  root: here,
  base: './',
  publicDir: false,   // 필요한 그림·모델만 build-tv.sh가 골라 복사
  build: {
    target: 'es2022',
    outDir: `${here}../game`,
    emptyOutDir: true,
    rollupOptions: { input: { tv: `${here}tv-game.html`, pad: `${here}pad.html`, title: `${here}title.html`, solo: `${here}solo.html`, potato: `${here}potato-game.html`, fog: `${here}fog-game.html`, pull: `${here}pull-game.html`, dye: `${here}dye-game.html`, grill: `${here}grill-game.html`, yarn: `${here}yarn-game.html`, course: `${here}course-game.html`, mugung: `${here}mugung-game.html`, dog: `${here}dog-game.html`, catnip: `${here}catnip-game.html`, join: `${here}join.html`, step: `${here}step-demo.html`, things: `${here}things-demo.html`, sign: `${here}sign-demo.html`, foothold: `${here}foothold-demo.html`, fish: `${here}fish-game.html`, hide: `${here}hide-game.html`, boat: `${here}boat-game.html`, bell: `${here}bell-game.html`, raft: `${here}raft-game.html` } },
  },
};
