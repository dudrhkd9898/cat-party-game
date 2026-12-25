// 고를 수 있는 고양이(TV 타이틀·휴대폰 참가 화면 공용). [felt-doll 종류, 이름, 이름표 색]. 앞의 넷 = 1P~4P 기본
const OLD = [['cheese', '치즈', '#ef8f35'], ['mack', '고등어', '#5f7fb5'], ['berry', '딸기', '#e5709a'], ['tux', '턱시도', '#4a4a5c'], ['calico', '삼색', '#b8603f'], ['black', '까망', '#6d5a8c']];
// 새 고양이 아홉 마리(2026-12-25부터 기본. 예전 인형은 주소 뒤에 ?cat=old). 앞의 넷은 생김새도 이름표 색도 가장 다른 넷. 이름은 짧게(이름표 넷이 나란히 붙음). 까망이·회색이·크림이·하양이·모래는 임시 이름
const NEW = [['orange', '치즈', '#ef8f35'], ['hood', '까망이', '#4a4a5c'], ['fold_gray', '회색이', '#5f7fb5'], ['manul', '마눌', '#7f9a45'], ['calico', '삼색이', '#b8503f'], ['fold_cream', '크림이', '#d9a21f'], ['fold_white', '하양이', '#e5709a'], ['sand', '모래', '#2f9e97'], ['tux', '턱시도', '#7a5bb0']];
const Q = new URLSearchParams(location.search), first = (Q.get('first') || '').split(','), rank = (c) => (first.indexOf(c[0]) + 1 || 99);
/** &first=sand,manul = 이 고양이들을 맨 앞(1P부터)으로: 저절로 도는 화면에서 보고 싶은 고양이를 고를 때 */
/** 새 고양이인지(3D 얼굴과 그림 얼굴을 고를 수 있음) */
export const NEW_CATS = (Q.get('cat') || 'half') === 'half';
export const CATS = [...(NEW_CATS ? NEW : OLD)].sort((a, b) => rank(a) - rank(b));
