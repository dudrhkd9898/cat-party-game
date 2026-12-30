// 모으는 것: 고양이 옷(모자·얼굴·등·발자국), 감정 표현, 물고기, 꽃. 값과 이름, 3D 모양. 그림은 img/g-<이름>.webp(tools/icons7.py 가 이 모양 그대로 찍음)
import * as THREE from 'three';
import { clay, tinted } from './look.js';
const mat = {}, M = (k) => (mat[k] ??= k === 'glow' ? clay('prop', { glow: .7 }) : k === 'two' ? clay('prop', { double: true }) : clay('prop'));
const part = (g, c, p = [0, 0, 0], r = [0, 0, 0], s = [1, 1, 1], k = 'prop') => { const o = new THREE.Mesh(tinted(g, c), M(k)); o.position.set(...p); o.rotation.set(...r); o.scale.set(...s); o.castShadow = o.receiveShadow = true; return o; }, G = (...L) => { const g = new THREE.Group(); g.add(...L.filter(Boolean)); return g; };
const ball = (c, r, p, s, k) => part(new THREE.SphereGeometry(r, 26, 18), c, p, undefined, s, k), cyl = (c, a, b, h, p, r) => part(new THREE.CylinderGeometry(a, b, h, 30), c, p, r), cone = (c, r, h, p, rot, n = 28) => part(new THREE.ConeGeometry(r, h, n), c, p, rot), tor = (c, r, t, p, rot, arc = Math.PI * 2) => part(new THREE.TorusGeometry(r, t, 12, 36, arc), c, p, rot), box = (c, w, h, d, p, r) => part(new THREE.BoxGeometry(w, h, d), c, p, r);
/** 게임 안의 물건을 그대로 씀. W = 세계(물건 묶음) */
const RB = ['#ef6f68', '#ffb03f', '#ffe05a', '#7fcf6a', '#5aaee6', '#b48ae0'];
/** 같은 모양에 다른 색: 밝고 어두운 결은 그대로 두고 색만 바꿈(하얀 곳은 그대로). 'rainbow' 는 머리부터 꼬리까지 무지개 */
const flower5 = (c, s, p, r = [0, 0, 0]) => { const g = new THREE.Group(); for (let i = 0; i < 5; i++) { const a = i * Math.PI * 2 / 5; g.add(ball(c, .30, [Math.cos(a) * .32, Math.sin(a) * .32, 0], [1, 1, .5])); } g.add(ball('#ffc83d', .22, [0, 0, .10], [1, 1, .7])); g.scale.setScalar(s); g.position.set(...p); g.rotation.set(...r); return g; };
/** 모서리가 둥근 상자, 두 점을 잇는 막대, 점들을 잇는 끈 */
export const rbox = (c, w, h, d, r, p, rot, k) => { const g = new THREE.BoxGeometry(w, h, d, 6, 6, 6), P = g.attributes.position, N = g.attributes.normal, v = new THREE.Vector3(), q = new THREE.Vector3(), R = Math.min(r, w / 2, h / 2, d / 2); for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i); const n = 6, f = (x, L) => { const u = x / (L / 2); return Math.sign(u) * (Math.abs(u) > .99 ? 1 : Math.abs(u) > .6 ? .5 + .5 * (1 - R * 2 / L) + .5 * R * 2 / L * .55 : Math.abs(u)) * L / 2; }; void n; v.set(f(v.x, w), f(v.y, h), f(v.z, d)); q.set(Math.max(-w / 2 + R, Math.min(w / 2 - R, v.x)), Math.max(-h / 2 + R, Math.min(h / 2 - R, v.y)), Math.max(-d / 2 + R, Math.min(d / 2 - R, v.z))); v.sub(q); if (v.lengthSq() > 1e-12) v.normalize(); N.setXYZ(i, v.x, v.y, v.z); P.setXYZ(i, q.x + v.x * R, q.y + v.y * R, q.z + v.z * R); } return part(g, c, p, rot, undefined, k); };
export const rod = (c, r, a, b, r2 = r) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), o = part(new THREE.CylinderGeometry(r2, r, d.length(), 14), c, A.clone().lerp(B, .5).toArray()); o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); return o; };
export const tube = (c, r, P, flat = 1) => part(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P.map((p) => new THREE.Vector3(...p))), 28, r, 10), c, [0, 0, 0], undefined, [1, 1, flat]);
/** 옷. slot: hat 머리 위 · face 얼굴 · back 등과 목 · step 발자국. 모양은 data/fine_hat·fine_wear(tools/fine/wears.py). on = 모자 자리 [높이, 앞, 크기, 앞뒤 기울기, 옆 기울기, 옆], fold·sand = 머리가 다른 고양이의 자리 */
const hat = (id, n, v, on, fold, sand) => ({ id, n, slot: 'hat', v, on, fold: { on: fold }, sand: { on: sand } }), hat2 = (...a) => ({ ...hat(...a), two: 1 }), mine = (id, n, slot, v, o = {}) => ({ id, n, slot, v, two: 1, ...o });      // two = 새 옷 묶음(tools/fine/gear27.py), per = 머리마다 따로 빚은 것
export const WEAR = [
  hat('sprout', '새싹 핀', 10, [.4735, .000, 1, -.05, 0, 0], [.4745, .000, 1.08, -.05, 0, 0], [.4655, .000, 1, -.05, 0, 0]),
  hat('ribbon', '빨간 리본', 25, [.488, .050, .66, -.10, -.30, .068], [.482, .062, .74, -.25, -.34, .078], [.470, .052, .70, -.15, -.10, .062]),
  hat('party', '고깔모자', 15, [.466, .004, .86, -.05, .06, 0], [.468, .002, .96, -.05, .06, 0], [.458, .002, .90, -.05, .06, 0]),
  hat('beret', '베레모', 15, [.448, .004, 1.10, -.04, .10, 0], [.446, .002, 1.20, -.04, .10, 0], [.446, -.004, 1, -.06, .12, 0]),
  hat('straw', '밀짚모자', 30, [.446, .004, 1, -.07, 0, 0], [.442, .002, 1.12, -.07, 0, 0], [.444, -.006, 1, -.12, 0, 0]),
  hat('garland', '꽃 머리띠', 80, [.448, .002, 1, -.13, 0, 0], [.440, .000, 1.13, -.12, 0, 0], [.440, -.004, 1, -.14, 0, 0]),
  hat('wool', '방울 털모자', 45, [.436, .002, .96, -.08, 0, 0], [.434, .000, 1.08, -.08, 0, 0], [.430, -.006, .96, -.12, 0, 0]),
  hat('fishhat', '생선 모자', 55, [.472, .000, 1.12, 0, 0, 0], [.474, .000, 1.18, 0, 0, 0], [.462, .000, 1.10, 0, 0, 0]),
  hat('cook', '요리사 모자', 25, [.446, .004, 1.10, -.06, 0, 0], [.446, .000, 1.15, -.06, 0, 0], [.440, -.006, 1, -.10, 0, 0]),
  hat('chick', '끼룩이 모자', 90, [.474, .000, .98, 0, 0, 0], [.476, .000, 1.06, 0, 0, 0], [.464, .000, 1, 0, 0, 0]),
  hat('witch', '마법사 모자', 100, [.443, .004, 1.06, -.10, .04, 0], [.442, .002, 1.12, -.10, .04, 0], [.442, -.006, 1, -.14, .04, 0]),
  hat('crown', '작은 왕관', 130, [.450, .003, 1.10, -.04, 0, 0], [.448, .000, 1.20, -.04, 0, 0], [.440, -.008, 1, -.08, 0, 0]),
  mine('muff', '털 귀마개', 'hat', 35, { per: 1 }), mine('bee', '꿀벌 더듬이', 'hat', 45, { per: 1 }), mine('bunny', '토끼 귀', 'hat', 60, { per: 1 }),
  hat2('explorer', '탐험가 모자', 50, [.440, .000, 1, -.08, 0, 0], [.436, .000, 1.10, -.08, 0, 0], [.436, -.006, 1, -.12, 0, 0]),
  hat2('berry', '딸기 모자', 70, [.434, .000, 1, -.08, 0, 0], [.432, .000, 1.10, -.08, 0, 0], [.428, -.006, 1, -.12, 0, 0]),
  hat2('pumpkin', '호박 모자', 80, [.434, .000, 1, -.08, 0, 0], [.432, .000, 1.08, -.08, 0, 0], [.428, -.006, 1, -.12, 0, 0]),
  hat2('pirate', '해적 모자', 95, [.442, .000, 1, -.08, 0, 0], [.438, .000, 1.10, -.08, 0, 0], [.436, -.006, 1, -.12, 0, 0]),
  mine('helmet', '우주 헬멧', 'hat', 150, { per: 1 }),
  { id: 'glasses', n: '동그란 안경', slot: 'face', v: 20 },
  { id: 'shades', n: '멋쟁이 안경', slot: 'face', v: 35 },
  mine('goggle', '물안경', 'face', 30), mine('starg', '별 안경', 'face', 45), mine('heartg', '하트 안경', 'face', 45),
  mine('bow', '나비넥타이', 'back', 35, { bone: 'neck_01' }),
  { id: 'scarf', n: '줄무늬 목도리', slot: 'back', bone: 'neck_01', v: 60 },
  { id: 'bag', n: '꼬마 배낭', slot: 'back', v: 85 },
  { id: 'cape', n: '빨간 망토', slot: 'back', v: 30, drape: 1 },
  { id: 'balloon', n: '둥실 풍선', slot: 'back', hang: 'hand_l', v: 40 },
  { id: 'wings', n: '나비 날개', slot: 'back', v: 110, flap: 'wing' },
  mine('shellbag', '거북 등딱지 가방', 'back', 90), mine('rcape', '무지개 망토', 'back', 120, { drape: 1 }), mine('awing', '천사 날개', 'back', 140, { flap: 'awing' }), mine('rocket', '로켓 배낭', 'back', 160),
  /* 도감 선물(gift.js): 상점에서는 살 수 없음 */ { id: 'whale', n: '꼬마 고래 배낭', slot: 'back', v: 999, gift: 'fish', pack: 'fine_gift' }, { id: 'brolly', n: '꽃비 우산', slot: 'back', v: 999, gift: 'flower', pack: 'fine_gift', hang: 'hand_l', stiff: .30, rain: ['#f59ab8', '#fbd3e0', '#ffffff'] },
  { id: 'star', n: '별 발자국', slot: 'step', v: 70, c: ['#ffd65a', '#fff3c0'], make: () => G(ball('#ffd65a', .05, [0, .05, 0], undefined, 'glow'), ball('#fff3c0', .034, [.10, .10, 0], undefined, 'glow'), ball('#ffb36b', .028, [-.09, .12, 0], undefined, 'glow')) },
  { id: 'petal', n: '꽃잎 발자국', slot: 'step', v: 100, c: ['#ff9fc0', '#ffd6e4'], make: () => G(flower5('#ff9fc0', .11, [0, .05, 0]), flower5('#ffd6e4', .075, [.11, .11, 0]), flower5('#ff9fc0', .06, [-.10, .12, 0])) },
  { id: 'st-heart', n: '하트 발자국', slot: 'step', v: 90, shape: 'heart', c: ['#f2718f', '#f7a3b8'] }, { id: 'st-note', n: '음표 발자국', slot: 'step', v: 90, shape: 'note', c: ['#5a8fd8', '#e98a4a', '#6bb26a'] }, { id: 'st-snow', n: '눈송이 발자국', slot: 'step', v: 110, shape: 'snow', c: ['#7db9e8', '#a4c8f0'] }, { id: 'st-rain', n: '무지개 발자국', slot: 'step', v: 160, shape: 'dot', c: ['#f08a8a', '#f6b26b', '#f7dc78', '#93cf8a', '#83b6ec', '#b496e0'] },
];
export const SLOT = { hat: '모자', face: '안경', back: '등과 목', step: '발자국' };
/** 감정 표현. v 0 = 처음부터 있음. mood 표정, clip 몸짓, icon 머리 위 그림(SVG), sec */
const I = (s) => `<svg viewBox="0 0 48 48" aria-hidden="true">${s}</svg>`, heart = '<path d="M24 41C8 29 6 20 9 14c4-7 12-6 15 0 3-6 11-7 15 0 3 6 1 15-15 27z" fill="#ef5f78" stroke="#fff" stroke-width="2"/>';
export const EMO = [
  { id: 'joy', n: '좋아!', v: 0, mood: 'joy', icon: I('<circle cx="24" cy="24" r="19" fill="#ffd65a"/><path d="M13 21q4-6 8 0M27 21q4-6 8 0" fill="none" stroke="#5a3624" stroke-width="3" stroke-linecap="round"/><path d="M14 28q10 13 20 0z" fill="#c2453f"/>') },
  { id: 'wow', n: '깜짝이야!', v: 0, mood: 'wow', icon: I('<path d="M20 5h9l-2 26h-5z" fill="#ef5f4f"/><circle cx="24.500" cy="39" r="4.500" fill="#ef5f4f"/>') },
  { id: 'cry', n: '훌쩍훌쩍', v: 10, mood: 'sad', icon: I('<path d="M24 5c9 13 13 19 13 26a13 13 0 0 1-26 0c0-7 4-13 13-26z" fill="#5ab4e6"/><path d="M18 31a7 7 0 0 0 6 7" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"/>') },
  { id: 'huff', n: '흥! 뿔났어', v: 10, mood: 'glare', icon: I('<g fill="none" stroke="#e0505a" stroke-width="5" stroke-linecap="round"><path d="M9 19q10 0 10-10M39 19q-10 0-10-10M9 29q10 0 10 10M39 29q-10 0-10 10"/></g>') },
  { id: 'love', n: '하트 뿅뿅', v: 30, mood: 'joy', fx: 'heart', icon: I(heart) },
  { id: 'zzz', n: '쿨쿨', v: 15, mood: 'sad', sleep: 1, icon: I('<g fill="#6f7fc6" font-family="Jua" text-anchor="middle"><text x="15" y="41" font-size="22">Z</text><text x="27" y="30" font-size="18">z</text><text x="38" y="19" font-size="14">z</text></g>') },
  { id: 'idea', n: '좋은 생각!', v: 20, mood: 'smug', fx: 'star', icon: I('<path d="M24 5a14 14 0 0 0-8 25c2 2 2 3 2 5h12c0-2 0-3 2-5a14 14 0 0 0-8-25z" fill="#ffd65a"/><path d="M19 38h10M20 43h8" stroke="#8a6248" stroke-width="3" stroke-linecap="round"/>') },
  { id: 'spin', n: '빙글빙글', v: 30, mood: 'joy', move: 'spin', icon: I('<path d="M24 8a16 16 0 1 1-15 11" fill="none" stroke="#6fbf6a" stroke-width="5" stroke-linecap="round"/><path d="M3 22l7-9 7 9z" fill="#6fbf6a"/>') },
  { id: 'dance', n: '둠칫둠칫 춤', v: 50, mood: 'joy', move: 'dance', sec: 4.4, icon: I('<path d="M18 36V11l20-4v24" fill="none" stroke="#9b6fd0" stroke-width="4"/><ellipse cx="13" cy="37" rx="7" ry="5.500" fill="#9b6fd0"/><ellipse cx="33" cy="32" rx="7" ry="5.500" fill="#9b6fd0"/>') },
  { id: 'fish', n: '생선 비', v: 60, mood: 'joy', fx: 'fish', icon: I('<path d="M34 24l10-9v18z" fill="#3f93ab"/><ellipse cx="22" cy="24" rx="17" ry="11" fill="#6fc4d8"/><circle cx="13" cy="21" r="2.500" fill="#3b2a22"/>') },
  { id: 'boom', n: '펑펑 불꽃', v: 80, mood: 'wow', fx: 'boom', icon: I('<g stroke-width="4" stroke-linecap="round"><path d="M24 19V6M24 42V29" stroke="#ef5f78"/><path d="M19 24H6M42 24H29" stroke="#ffc83d"/><path d="M20 20l-9-9M37 37l-9-9" stroke="#5a9fe0"/><path d="M28 20l9-9M11 37l9-9" stroke="#6fbf6a"/></g>') },
];
/** 물고기: [이름표, 이름, 드묾 1~3(1 평범한 물고기, 2·3 희귀한 물고기), 한마디, 가장 작은·큰 크기 cm]. 모양은 fine_fish 묶음의 F1~F20(tools/fine/gear15.py, 받은 그림 30·31)과 fine_fish2 의 F21~F32(gear26.py, 받은 그림 33) */
export const FISH = [['f1', '귤돔', 1, '귤처럼 동글동글해요.', 8, 50], ['f2', '풀빛치', 1, '풀숲에 잘 숨어요.', 7, 45], ['f3', '포도돔', 1, '포도 냄새가 나요.', 8, 48], ['f4', '하늘복어', 1, '놀라면 커져요.', 8, 54], ['f5', '딸기치', 1, '달콤한 냄새가 나요.', 7, 42], ['f6', '밤톨돔', 1, '단단해 보이지만 순해요.', 10, 58], ['f7', '뾰족소라', 1, '귀에 대면 바다 소리가 나요.', 5, 30], ['f8', '부채조개', 1, '부채처럼 펴져요.', 5, 28], ['f9', '꽃게', 1, '옆으로만 걸어요.', 6, 38], ['f10', '보라조개', 1, '비가 오면 입을 벌려요.', 5, 32], ['f11', '은빛치', 2, '반짝반짝 거울 같아요.', 16, 78], ['f12', '노을돔', 2, '해 질 녘에 나와요.', 15, 74], ['f13', '솜사탕복어', 2, '몸이 폭신폭신해요.', 13, 68], ['f14', '해파리', 2, '둥실둥실 떠다녀요.', 15, 82], ['f15', '불가사리', 2, '팔이 다섯 개예요.', 9, 50], ['f16', '밤하늘복어', 2, '밤에만 돌아다녀요.', 13, 70], ['f17', '황금치', 3, '만나면 좋은 일이 생겨요!', 24, 90], ['f18', '무지개돔', 3, '비 온 뒤에만 나온대요!', 22, 86], ['f19', '꼬마 고래', 3, '연못까지 놀러 왔어요!', 40, 100], ['f20', '달물고기', 3, '달빛을 먹고 자라요!', 24, 94],
  ['f21', '꽁치', 1, '몸이 길고 아주 빨라요.', 10, 56], ['f22', '가자미', 1, '두 눈이 한쪽에 모여 있어요.', 9, 52], ['f23', '새우', 1, '등이 동그랗게 굽었어요.', 5, 32], ['f24', '문어', 1, '다리가 몇 개인지 세어 봐요.', 10, 60], ['f25', '오징어', 1, '문어보다 다리가 많아요.', 10, 58], ['f26', '해마', 1, '서서 헤엄쳐요.', 6, 36],
  ['f27', '가오리', 2, '날개를 펄럭이며 헤엄쳐요.', 18, 84], ['f28', '거북', 2, '등에 집을 지고 다녀요.', 16, 78], ['f29', '등불아귀', 2, '깜깜한 바다에서 불을 켜요.', 15, 76], ['f30', '수박복어', 2, '수박 냄새가 솔솔 나요.', 14, 70], ['f31', '꼬마 용', 3, '비를 부르는 용의 아기예요!', 26, 92], ['f32', '별똥고기', 3, '소원을 말해 봐요!', 22, 90]].map(([id, n, r, t, lo, hi]) => ({ id, n, m: id.toUpperCase(), r, t, lo, hi }));
/** 꽃: [이름표, 이름, 드묾]. 모양은 B1~B12(받은 그림 32)와 fine_fish2 의 B13~B24(받은 그림 34) */
export const FLOWER = [['b1', '방울꽃', 1], ['b2', '햇살꽃', 1], ['b3', '구름꽃', 1], ['b4', '하늘꽃', 1], ['b5', '포도꽃', 1], ['b6', '귤꽃', 1], ['b7', '새벽꽃', 2], ['b8', '바다꽃', 2], ['b9', '풀잎꽃', 2], ['b10', '노을꽃', 2], ['b11', '별빛꽃', 3], ['b12', '무지개꽃', 3],
  ['b13', '나팔꽃', 1], ['b14', '민들레', 1], ['b15', '해바라기', 1], ['b16', '무궁화', 1], ['b17', '코스모스', 1], ['b18', '튤립', 1], ['b19', '장미', 1], ['b20', '연꽃', 1], ['b21', '눈송이꽃', 2], ['b22', '하트꽃', 2], ['b23', '고양이꽃', 3], ['b24', '왕관꽃', 3]].map(([id, n, r]) => ({ id, n, k: id.toUpperCase(), r }));
/** 보물(보물섬에서 파냄): [이름표, 이름, 드묾, 한마디]. 모양은 fine_dig 의 Tr1~Tr12 */
export const TREASURE = [['j1', '금화', 1, '고양이 발바닥이 찍혀 있어요.'], ['j2', '유리구슬', 1, '햇빛에 비추면 반짝여요.'], ['j3', '소라고둥', 1, '불면 뿌우 소리가 나요.'], ['j4', '낡은 열쇠', 1, '어느 문을 여는 걸까요?'], ['j5', '유리병 편지', 1, '먼 섬에서 떠내려왔어요.'], ['j6', '나침반', 2, '늘 북쪽을 가리켜요.'], ['j7', '진주 목걸이', 2, '조개가 만든 구슬이에요.'], ['j8', '보석 반지', 2, '커다란 보석이 박혀 있어요.'], ['j9', '해적 망원경', 2, '먼 바다까지 보여요.'], ['j10', '황금 생선 뼈', 3, '해적 고양이의 보물이에요!'], ['j11', '요술 램프', 3, '문지르면 누가 나올까요?'], ['j12', '별 보석', 3, '하늘에서 떨어진 별이래요!']].map(([id, n, r, t]) => ({ id, n, r, t, m: 'Tr' + id.slice(1) }));
/** 별자리(별섬에서 이음): [이름표, 이름, 드묾]. 모양은 link.js 의 SHAPES */
export const STARS = [['s1', '하트자리', 1], ['s2', '집자리', 1], ['s3', '나무자리', 1], ['s4', '물고기자리', 1], ['s5', '버섯자리', 1], ['s6', '우산자리', 1], ['s7', '고양이자리', 2], ['s8', '돛단배자리', 2], ['s9', '토끼자리', 2], ['s10', '나비자리', 2], ['s11', '왕관자리', 3], ['s12', '로켓자리', 3]].map(([id, n, r]) => ({ id, n, r }));
export const flowerMesh = (W, f) => G(W.mesh(f.k)), fishMesh = (W, f) => G(W.mesh(f.m));
/** 빚은 모양의 긴 쪽(m)과 가운데 [x, y](data/fine_fish.json, fine_fish2.json 의 h, c). 세로가 더 길면 tall */
const LONG = { f1: [.234, .023, .1], f2: [.288, .027, .091], f3: [.266, .023, .093], f4: [.221, .022, .087], f5: [.245, .026, .098], f6: [.28, .022, .091], f7: [.233, -.001, .124, 1], f8: [.203, 0, .084], f9: [.251, 0, .075], f10: [.184, .005, .074], f11: [.285, .025, .093], f12: [.285, .025, .093], f13: [.221, .022, .095], f14: [.2, .002, .1, 1], f15: [.215, 0, .108], f16: [.221, .022, .095], f17: [.314, .039, .105], f18: [.285, .025, .093], f19: [.273, .034, .108], f20: [.219, -.041, .112, 1],
  f21: [.325, .021, .08], f22: [.267, .014, .108], f23: [.299, -.015, .136, 1], f24: [.334, .003, .13], f25: [.293, -.014, .148, 1], f26: [.313, .007, .153, 1], f27: [.289, .045, .149], f28: [.291, -.019, .066], f29: [.284, .014, .116], f30: [.241, .021, .102], f31: [.28, .019, .136, 1], f32: [.258, .017, .102] };
for (const f of FISH) { const [z, x, y, t] = LONG[f.id]; f.z = z; f.mid = [x, y]; f.tall = !!t; }
/** 긴 쪽이 len 미터가 되게 하는 배율 */
export const fishScale = (f, len) => len / f.z;
export const isRare = (f) => f.r > 1;
export const byId = (id) => WEAR.find((q) => q.id === id) || EMO.find((q) => q.id === id) || FISH.find((q) => q.id === id) || FLOWER.find((q) => q.id === id) || TREASURE.find((q) => q.id === id) || STARS.find((q) => q.id === id);
