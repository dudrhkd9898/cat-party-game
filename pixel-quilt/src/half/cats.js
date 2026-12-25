// 새 고양이 아홉 마리(2026-12-24, 캐릭터 채팅에서 만듦): 모델 파일과 물리에 쓰는 값. 파일은 public/figure/cats/<이름>.glb(만들기 tools/cats/pack.mjs), 몸통·팔·다리는 모두 똑같고 머리·귀·꼬리·털·얼굴만 다르다.
// tail = 꼬리 뼈 네 점 [뒤로, 높이] cm, tr = 꼬리 마디 반지름 cm, hr = 머리 공 반지름 cm(모두 같게: 다르게 하면 맞았을 때 날아가는 거리가 고양이마다 달라짐)
const CAT = { tail: [[6.7, 7.3], [11.4, 5.7], [16.0, 4.55], [21.0, 3.95]], tr: [1.55, 1.55, 1.55], hr: 6.6 };
const FOLD = { tail: [[6.62, 6.53], [10.16, 6.91], [12.91, 7.35], [16.48, 7.97]], tr: [1.55, 1.73, 1.71], hr: 6.6 };
const MANUL = { tail: [[6.82, 7.49], [9.59, 5.93], [11.63, 5.05], [14.95, 3.71]], tr: [1.77, 2.17, 2.28], hr: 6.6 };
// ears = 귀가 옆으로 넓어서 팔을 귀 앞쪽으로 드는 고양이(engine.js clearEars). from~to = 손이 이만큼 올라가면, ua·fa = 위팔·아래팔이 향하는 쪽(바깥, 위, 앞)
const SAND = { tail: [[6.7, 7.24], [10.98, 5.74], [15.04, 4.72], [19.46, 4.06]], tr: [1.38, 1.38, 1.45], hr: 6.6, ears: { from: .1, to: .35, ua: [.5, .35, .8], fa: [.1, .95, .3] } };
export const MODELS = { orange: CAT, calico: CAT, hood: CAT, manul: MANUL, fold_gray: FOLD, fold_cream: FOLD, fold_white: FOLD, sand: SAND, tux: CAT };
/** 돌진할 때 뒤에 남는 잔상의 색(털색) */
/** 얼굴이 두 가지(2026-12-25): 이름 그대로 = 3D 얼굴, 뒤에 -pic = 그림 얼굴(얼굴 없는 몸 + 그림판, drawn.js). 게임은 이 이름을 고양이 종류로 들고 다니면 됨 */
export const PIC = '-pic', picOf = (kind, on) => kind.replace(PIC, '') + (on ? PIC : ''), isPic = (kind) => kind.endsWith(PIC), plain = (kind) => kind.replace(PIC, '');
for (const k of Object.keys(MODELS)) MODELS[k + PIC] = MODELS[k];
/** 예전 종류 이름으로 부르는 곳(미니게임 단독 페이지)에서는 색이 가까운 고양이로 */
const OLD = { cheese: 'orange', mack: 'fold_gray', berry: 'fold_white', black: 'manul' };
export const idOf = (kind) => (MODELS[kind] ? kind : OLD[kind] || 'orange');
/** 모델의 키(귀 끝까지, 기본 고양이 기준). 귀 모양이 달라도 몸 크기는 같게 보이도록 화면에서의 크기는 늘 이 값으로 정함 */
export const TALL = 1.24;
/** 같은 판의 고양이들(doll.object)이 서로 닿으면 몸이 밀리게 함(half/doll.js touch, 2026-12-25 사용자가 세기 1.9 로 정함). 보이는 몸만 건드리고 자리는 읽기만 하므로 규칙은 그대로. 주소에 nocrowd 가 있으면 끔(비교용). 예전 고양이는 건너뜀 */
export function crowd(objects, k = 1.9) { if (new URLSearchParams(location.search).has('nocrowd')) return; const list = objects.filter((o) => o.touch); for (const o of list) o.crowd = { list, k }; }
