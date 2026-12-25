// 두 페이지(픽셀 버전 index.html, 퀼트 버전 quilt.html)를 함께 빌드한다
import { fileURLToPath } from 'node:url';

const here = fileURLToPath(new URL('.', import.meta.url));

export default {
  root: here,
  base: './',
  build: {
    target: 'es2022',
    outDir: `${here}dist`,
    emptyOutDir: true,
    rollupOptions: { input: { pixel: `${here}index.html`, quilt: `${here}quilt.html`, cat: `${here}cat.html`, biped: `${here}biped.html`, tune: `${here}tune.html`, title: `${here}title.html`, join: `${here}join.html`, board: `${here}board.html`, assets: `${here}assets-compare.html`, cliff: `${here}cliff.html`, rocks: `${here}rocks.html`, island: `${here}island.html`, routeBoard: `${here}route-board.html`, wallSample: `${here}wall-sample.html`, cucumberPond: `${here}cucumber-pond.html`, cucumberDraft: `${here}cucumber-draft.html`,
        floraSample: `${here}flora-sample.html`, boardGame: `${here}board-game.html`, caveGame: `${here}cave-game.html`, hockeyGame: `${here}hockey-game.html`, kingGame: `${here}king-game.html`, laserGame: `${here}laser-game.html`, hideGame: `${here}hide-game.html`, mazeGame: `${here}maze-game.html`, fishGame: `${here}fish-game.html`, boatGame: `${here}boat-game.html`, fogGame: `${here}fog-game.html`, pullGame: `${here}pull-game.html`, dyeGame: `${here}dye-game.html`, grillGame: `${here}grill-game.html`, yarnGame: `${here}yarn-game.html`, mugungGame: `${here}mugung-game.html`, dogGame: `${here}dog-game.html`, catnipGame: `${here}catnip-game.html`, potatoGame: `${here}potato-game.html`, raftGame: `${here}raft-game.html`, mapEditor: `${here}map-editor.html`, tvGame: `${here}tv-game.html`, pad: `${here}pad.html`, islandSlice: `${here}island-slice.html`, islandBoard: `${here}island-board.html`, mapLook: `${here}map-look.html`, waterDemo: `${here}water-demo.html`, creekDemo: `${here}creek-demo.html`, waterfallDemo: `${here}waterfall-demo.html`, riverDemo: `${here}river-demo.html`, layerfallDemo: `${here}layerfall-demo.html` } },
  },
};
