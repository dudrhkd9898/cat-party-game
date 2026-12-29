// 3챕터부터의 곳: 땅은 tools/make_land.py 가 표대로 빚음(data/<이름>.json, 나무·덤불·풀도 그 안에). 여기에는 하늘과 빛, 카메라가 따라다닐 범위, 꺼내 쓸 물건 묶음
const DAY = { sky: [[0, '#8fc1ea'], [.30, '#c4e1f0'], [.47, '#eef4e6'], [.5, '#f1f3e0'], [1, '#e6ecd0']], fog: '#e6efdf', sun: '#fff3d4', hemi: ['#eef5ff', '#dcd9b4'] };
const SEA = { sky: [[0, '#a9d3ee'], [.34, '#c9e4f1'], [.475, '#e3f0ee'], [.5, '#e6f1ec'], [1, '#d5ebea']], fog: '#d9ecec', sun: '#fff2d6', hemi: ['#eef6ff', '#e6d7bb'] };
const MORN = { sky: [[0, '#a3cdea'], [.30, '#cbe5ea'], [.47, '#f1f4dc'], [.5, '#f2f4da'], [1, '#e6ecd0']], fog: '#e9efd6', sun: '#fff0cc', hemi: ['#eef5ff', '#dcd9b4'] };
const DUSK = { sky: [[0, '#a99fcb'], [.24, '#cdb4cf'], [.40, '#f0c4bb'], [.49, '#fbd9b4'], [.5, '#fbd9b4'], [1, '#f3cdb4']], fog: '#f7d3b8', sun: '#ffdcb4', hemi: ['#ffeee6', '#e3b79c'] };
const NIGHT = { sky: [[0, '#1c2350'], [.30, '#343c78'], [.46, '#6a659f'], [.5, '#7a73a8'], [1, '#7a73a8']], fog: '#7a73a8', sun: '#c3d2ff', hemi: ['#c4ccff', '#8f86b8'], night: true };
const SUMMIT = { sky: [[0, '#2b3865'], [.40, '#3f5080'], [.455, '#7f7ea6'], [.487, '#efc9b4'], [.5, '#f8dcbc'], [1, '#f8dcbc']], fog: '#8f9fb8', sun: '#dcdcff', hemi: ['#dfe0ff', '#b9a3b4'], night: true };      // 해 뜨기 바로 전의 꼭대기(14·15챕터)
const GORGE = { sky: [[0, '#26335f'], [.28, '#3b4a7c'], [.42, '#5f6496'], [.5, '#8a7dab'], [1, '#8a7dab']], fog: '#807da9', sun: '#cfd8ff', hemi: ['#d2d8ff', '#9a8fb6'], night: true };      // 밤의 다리(13챕터)
const EVE = { sky: [[0, '#6e66b4'], [.24, '#b57fb4'], [.40, '#f59a8c'], [.49, '#ffc48e'], [.5, '#ffc48e'], [1, '#ffc48e']], fog: '#f8b796', sun: '#ffcfa6', hemi: ['#ffe8e6', '#cfa3a2'] };      // 노을 캠핑장
const NOOK = { sky: [[0, '#4a3a4c'], [.5, '#574557'], [1, '#4a3a4c']], fog: '#574557', sun: '#ffe3bd', hemi: ['#fff0e2', '#c79a86'] };      // 등불 책방 안
const P = ['have', 'new', 'more', 'two', 'kit3'], mk = (data, sky, bound, more = {}) => ({ data, packs: P, ...sky, bound, ...more });
export const LAND = {
  village: mk('village', MORN, [-4.6, 8.6, -2.6, 2.2], { fine: ['fine_tree', 'fine_house'] }), foot: mk('foot', DAY, [-4.4, 6.4, -2.2, 1.8], { fine: ['fine_tree'] }), market: mk('market', SEA, [-4.4, 4.6, -1.8, 2.2], { fine: ['fine_tree', 'fine_stall'] }), fall: mk('fall', DAY, [-4.4, 22, -2.8, 1.6], { fine: ['fine_tree', 'fine_cavein', 'fine_story'] }),
  face: mk('face', DUSK, [-4.6, 5.2, -1.9, 2.4], { fine: ['fine_tree', 'fine_gate', 'fine_story'] }), book: mk('book', NOOK, [-1.7, 1.7, -2.0, .9], { fine: ['fine_tree', 'fine_gate', 'fine_shelf'] }), bridge: mk('bridge', GORGE, [-4.4, 9.6, -2.2, 1.9], { fine: ['fine_tree', 'fine_night', 'fine_story'] }), altar: mk('altar', SUMMIT, [-3.6, 3.6, -1.8, 2.0], { fine: ['fine_tree', 'fine_story'] }), camp: mk('camp', EVE, [-4.8, 7.0, -3.0, 2.2], { packs: ['have', 'new', 'more', 'kit3'] }), play: mk('play', DAY, [-4.8, 6.8, -2.4, 1.8], { packs: [...P, 'dog'], fine: ['fine_fish'] }),
};
