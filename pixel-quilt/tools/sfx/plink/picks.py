K={}
def _(t):
    for l in t.strip().split('\n'):
        a,b=l.split('|'); K[a]=b
_('''jump-soft|부드러운 폴짝
jump-cartoon|보잉 하고 튐
hop|아주 작은 폴짝
land|톡 내려앉음
step-wood|나무 위 한 걸음
piece-lock|짧게 탁
step-sand|모래 위
step-grass|풀 위
step-carpet|폭신한 바닥
tap|말랑한 톡
click-soft|둥근 딸깍
plink|물방울 하나
confirm|밝은 확인
success|맑은 확인
toggle-on|두 음이 올라감
dice-roll|주사위가 구르다 멈춤
bounce|공이 통통
chip-stack|칩이 달그락
tick|아주 작은 틱
slot-spin|빠르게 도는 틱틱
ratchet|톱니가 도는 소리
pop-down|아래로 뽁
hurt|아야
low-health|삐빅 하고 경고
fall-whistle|휘이익 떨어지는 피리
minimize|짧게 내려감
squish|철퍽
body-fall|털썩
stomp|말랑한 쿵
whoosh|휙
toss|가볍게 던짐
dash|빠른 돌진
bonk|머리에 꽁
punch|만화 같은 퍽
slap|찰싹
splash|물에 풍덩
dive-splash|깊이 풍덩, 보글보글
water-drop|물 한 방울
star|별을 얻은 듯 반짝
pickup-soft|부드러운 뽁, 띵
sparkle|반짝반짝
buzzer-wrong|퀴즈 틀림
error|낮은 삑삑
cancel|부드럽게 내려감
round-start|경기 시작
countdown-go|출발
countdown|3, 2, 1 한 번
heartbeat|두근
whistle|심판 호루라기
timer-done|타이머 따르릉
level-complete|올라가며 완성
achievement|해냈다
puzzle-solved|짜잔
lose|와와와
game-over|천천히 슬프게
power-down|힘이 빠짐
pop|위로 뽁
spring|용수철 보잉
ding-correct|딩딩
notify|두 음의 종
message|띠링
merge|훅 하고 합쳐짐
swipe|가볍게 스침
lever|덜컥
lock-open|찰칵 풀림
click-hard|단단한 딸깍
locked|덜컹덜컹
inventory|천과 버클 부스럭
chest-open|삐걱 열림
loot-rare|귀한 물건이 나옴
secret-found|비밀을 찾음
bee-buzz|벌이 지나감
rock-crumble|돌이 우르르
debris|돌 조각이 떨어짐
stone-drop|조약돌 하나
victory|우승 팡파르
highscore|신나는 신기록
fire-crackle|타닥타닥
ignite|확 불붙음
explosion-small|작은 펑
firework|불꽃놀이 펑
explosion-retro|옛날 게임 펑
crate-break|나무 상자 와장창
axe-chop|도끼로 콱
eat|와작와작
ocean-wave|파도가 밀려옴
ghost-moan|우우우
music-box|으스스한 오르골
whisper|속삭임
drop|쏙 들어감
fish-bite|찌가 쏙
swim|한 번 휘젓기
step-water|찰박
bubble|보글보글
grenade-launch|텅 하고 쏨
slime-blob|꿀렁
thud|둔한 쿵
ball-kick|뻥
zap|찌릿
spell-cast|마법을 씀
leaf-rustle|잎이 바스락
harvest|부스럭 뽁
chirp|작은 짹
fire-loop|타닥타닥 계속
wind-loop|바람 계속
wind|바람 한 번
cricket-loop|밤 풀벌레 계속
bird-chirp|새 세 번
cat-meow|야옹
creature-hurt|깨갱
snake-hiss|쉬익
question|갸웃
crowd-cheer|와아 하는 함성
line-clear|지퍼처럼 촤르륵
fishing-cast|낚싯줄이 풀림
jumpscare|깜짝 놀람
horror-sting|쨍 하는 놀람''')
G=[('often','자주 나오는 소리',[
('jump','깡총 점프','칸마다 뛸 때, 미니게임 점프','jump-soft hop jump-cartoon'),
('land','착지','발판에 내려앉을 때','land step-wood piece-lock'),
('step','발소리','미니게임에서 뛰어다닐 때','step-carpet step-grass step-sand'),
('tap','버튼 톡','휴대폰 버튼, 고양이 바꾸기, 발판 고르기','tap click-soft plink'),
('ok','준비, 확인','준비를 누르거나 정할 때','confirm toggle-on success'),
('dice','주사위 구르기','주사위가 굴러갈 때','dice-roll bounce chip-stack'),
('wheel','룰렛 틱틱','체력 ?, 사건 룰렛이 돌 때','tick slot-spin ratchet'),
('heart','하트 닳음','뛰면서 체력을 쓸 때','pop-down hurt low-health'),
('fall','추락','발판에서 떨어질 때','fall-whistle minimize'),
('flop','철퍼덕','바닥이나 큰 물고기가 떨어질 때','squish body-fall stomp'),
('swish','휙','냥펀치, 돌진, 고구마 던지기','toss whoosh dash'),
('hit','퍽','냥펀치와 밀치기에 맞을 때','bonk punch slap'),
('splash','풍덩','물에 빠질 때','splash dive-splash water-drop'),
('get','반짝 얻음','왕관 조각, 아이템, 안개 미로 물건','star pickup-soft sparkle'),
('fail','실패','물고기를 놓치거나 색이 틀릴 때','cancel error buzzer-wrong'),
('count','셋, 둘, 하나','시작 전에 셀 때, 마지막 10초','countdown tick heartbeat'),
('go','시작','미니게임과 대결이 시작될 때','countdown-go round-start'),
('stop','끝','시간이 다 됐을 때','whistle timer-done'),
('first','짧은 팡파르','1등, 섬으로 출발','level-complete puzzle-solved achievement'),
('worst','꼴찌','꼴찌와 탈락','lose power-down game-over')]),
('board','말판',[
('appear','뿅 나타남','고양이 등장, 발판이 솟거나 들어갈 때','pop spring'),
('turn','띵','내 차례, 종 칸','ding-correct notify message'),
('rope','밧줄과 다리','밧줄이 풀리거나 다리가 펴질 때. 비슷한 소리로 골랐어요','line-clear fishing-cast ratchet'),
('cloud','구름 걷힘','구름이 열릴 때. 비슷한 소리로 골랐어요','swipe merge'),
('lever','철컥','레버, 칸막이, 손전등','lever lock-open click-hard'),
('shake','덜컹덜컹','상자를 흔들 때, 기계가 고장 날 때','locked inventory'),
('open','상자 열림','아이템이 나올 때','loot-rare chest-open secret-found'),
('scare','화들짝','오이, 유령에게 잡힘. 무서운 쪽 소리가 섞여 있어요','creature-hurt horror-sting jumpscare'),
('bee','벌떼','벌집 칸','bee-buzz'),
('rock','돌 구르기','낙석, 돌다리가 움직일 때','rock-crumble debris stone-drop'),
('win','왕좌 도착','한 판의 우승','victory highscore')]),
('mini','미니게임',[
('hot','앗 뜨거워','군고구마를 받을 때. 비슷한 소리로 골랐어요','ignite fire-crackle'),
('bang','고구마 펑','고구마가 터질 때','explosion-small firework explosion-retro'),
('bite','상어가 콰직','통나무를 씹을 때','crate-break axe-chop eat'),
('ghost','귀신','물귀신, 유령이 가까울 때','ghost-moan music-box whisper'),
('hole','구멍에 쏙','물고기를 알맞은 구멍에 넣을 때','drop fish-bite pop-down'),
('row','노 젓기','종이배 노가 물을 밀 때','swim step-water'),
('shoot','물대포','물 덩어리를 쏠 때. 비슷한 소리로 골랐어요','grenade-launch bubble slime-blob'),
('bump','나무에 쿵','배가 바위나 통나무에 부딪힐 때','thud ball-kick stomp'),
('flash','눈부심','유령에게 빛을 비출 때','zap spell-cast'),
('ham','망치','숨바꼭질 뿅망치. 뿅 소리는 없어서 비슷한 것으로','bonk spring stomp'),
('bush','덤불 바스락','덤불이 꿈틀댈 때','leaf-rustle harvest'),
('mouse','생쥐 찍찍','숨은 왕이 들켰을 때','chirp')]),
('loop','배경과 고양이',[
('camp','모닥불','군고구마 내내','fire-loop'),
('wind','바람','폭풍, 숨바꼭질 노을','wind-loop wind'),
('sea','섬 배경, 큰 파도','파도와 새를 섞어 쓸 수 있어요','ocean-wave bird-chirp cricket-loop'),
('meow','고양이 냥','리액션 버튼. 야옹은 하나뿐이에요','cat-meow'),
('hiss','고양이 하악','리액션 버튼. 원래는 뱀 소리예요','snake-hiss')])]
