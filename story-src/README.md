# 학년말 복습 게임(story1/) 만드는 도구

`story1/` 은 사이트에 올라가는 묶음이다. 여기에는 그 묶음을 고치고 시험할 때 쓰는 것만 둔다. 게임 `game/` 과는 따로 돌아간다.

## 어디에 무엇이 있나

| 경로 | 역할 |
| --- | --- |
| `story1/v/<표식>/js` | 코드 원본(줄이지 않음). `story.js` 이야기, `lines.js` 대사, `co.js` 함께 하기, `net.js` 연결, `write.js`·`hangul.js` 글씨, `gulls.js` 갈매기, `count.js` 빗 세기, `babble.js` 옹알옹알 말소리, `talk.js` 말풍선 |
| `story1/data`, `audio`, `img`, `fonts`, `lib` | 모델, 소리, 그림, 글꼴, three.js |
| `bot.js` | 저절로 노는 시험용 봇(올리지 않음) |
| `tools/` | 묶기, 소리 만들기, 대본 뽑기, 가상 TV와 패드로 시험하기 |

## 고치는 순서

도구 안의 주소는 `/home/claude/ch1` 을 기준으로 적혀 있다.

1. `/home/claude/ch1/co/` 에 `story1/v/<표식>/` 의 `js nb style.css lib` 와 `story1/` 의 `data audio img fonts lib index.html` 을 합쳐 놓고, `index.html` 의 `v/<표식>/` 과 `window.__v` 줄을 지운다. `style.css` 의 `../../fonts` 는 `fonts` 로 되돌린다. `bot.js` 도 넣는다.
2. `python3 -m http.server 5500 --bind 127.0.0.1`(폴더 `/home/claude/ch1`)과 `node broker.cjs`(포트 9101, 9102)를 켠다.
3. 고친 뒤 `co_play.py`(끝까지), `co_break.py`(도중에 새로 열기·끊기), `co_tour.py`(사진), `co_real.py`(진짜 빠르기)로 확인한다.
4. `pack3.py` 로 묶어 `story1/` 을 통째로 바꾼다.

목소리: `lines.js` 의 `REAL` 에 드는 줄만 진짜 말소리(`voice3.py`), 나머지는 옹알옹알(`babble.py` → `babble2.py`). 녹음 대본은 `script3.mjs`.
