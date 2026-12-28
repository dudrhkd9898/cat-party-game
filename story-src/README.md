# 학년말 복습 게임(story1/) 만드는 도구

`story1/` 은 사이트에 올라가는 묶음이다. 여기에는 그 묶음을 고치고 시험할 때 쓰는 것만 둔다. 게임 `game/` 과는 따로 돌아간다.

## 어디에 무엇이 있나

| 경로 | 역할 |
| --- | --- |
| `story1/v/<표식>/js` | 코드 원본(줄이지 않음). `story.js` 1챕터 이야기와 모든 챕터가 함께 쓰는 도우미, `story2.js` 2챕터 이야기, `lines.js`·`lines2.js` 대사, `co.js` 함께 하기, `net.js` 연결, `write.js`·`hangul.js` 글씨. 문제 화면은 `desk.js` 위에: `count.js` 빗 세기와 치즈의 수, `block.js` 글자 조각, `fix.js` 말 가루, `chart.js` 바다 지도와 노 젓기, `gulls.js` 갈매기. 2챕터 문제는 `shapes.js` 벽·담·자국·창문, `change.js` 가운데 낱말·낱말 잇기·쪽지·창고 채우기. 2챕터 곳과 물건은 `glade.js` 숲 어귀, `yard.js` 창고와 생선 줄, `bear.js` 곰. `babble.js` 옹알옹알 말소리, `talk.js` 말풍선 |
| `story1/data`, `audio`, `img`, `fonts`, `lib` | 모델, 소리, 그림, 글꼴, three.js |
| `bot.js` | 저절로 노는 시험용 봇(올리지 않음) |
| `tools/` | 묶기, 소리 만들기, 대본 뽑기, 가상 TV와 패드로 시험하기 |

## 챕터

- 1챕터 '떠내려온 뗏목': 국어 1-2의 겹받침이 있는 낱말, 수학 1-2의 100까지의 수. 2챕터 '곰이 나왔다': 국어 1-2의 5단원 글자 하나 바꾸기, 수학 1-2의 3단원 □, △, ○ 모양.
- 지금 챕터는 표 `X` 의 `ch`(없으면 1). `main.js` 의 `BOOK` 에 챕터마다 부를 파일을 적는다. 챕터가 바뀌면 모든 기기가 화면을 새로 연다. 하던 곳은 `was1`, `was2` 에 남는다.
- 새 챕터를 넣을 때: `storyN.js` 에서 `SCENES`, `opening`, `arrange`, `play` 를 내보내고 `BOOK` 에 한 줄을 더한다. 진짜 말로 읽는 줄은 `audio/voiceN.mp3`.
- 네모 그림의 주소에는 `&c=챕터` 가 붙어, 패드가 처음부터 맞는 챕터를 연다.
- 시험 도구는 앞에 `CH=2` 를 붙이거나(`co_menu`, `co_fin`, `co_real`, `co_404`, `co_pack_test`) 옵션에 `"ch":2` 를 적으면(`co_play`, `co_break`, `co_snap`) 2챕터로 돈다. `co_nine.py` 는 2챕터 문제 아홉 개의 화면을 한 장에 모으고, `co_book.py` 는 첫 화면의 이야기 고르기, `co_next.py` 는 끝 카드의 '다음 이야기 하기'.

## 고치는 순서

도구 안의 주소는 `/home/claude/ch1` 을 기준으로 적혀 있다.

1. `/home/claude/ch1/co/` 에 `story1/v/<표식>/` 의 `js nb style.css lib` 와 `story1/` 의 `data audio img fonts lib index.html` 을 합쳐 놓고, `index.html` 의 `v/<표식>/` 과 `window.__v` 줄을 지운다. `style.css` 의 `../../fonts` 는 `fonts` 로 되돌린다. `bot.js` 도 넣는다.
2. `python3 -m http.server 5500 --bind 127.0.0.1`(폴더 `/home/claude/ch1`)과 `node broker.cjs`(포트 9101, 9102)를 켠다.
3. 고친 뒤 `co_play.py`(끝까지. TV 없이, 둘, 한 명, 일부러 틀리기는 옵션으로), `co_break.py`(도중에 새로 열기·끊기), `co_menu.py`(선생님 메뉴), `co_fin.py`(끝난 뒤), `co_snap.py`(원하는 순간의 사진), `co_tour.py`(사진 모으기), `co_real.py`(진짜 빠르기로 걸린 시간)로 확인한다. 일부러 틀리게 할 때는 세 봇에 같은 답을 주어야 한다(글자 조각, 노 젓기, 갈매기 떼는 셋이 뜻이 같아야 넘어감).
4. `pack3.py` 로 묶고 `co_pack_test.py`(`ROOT=pub3`), `co_404.py`(묶음으로 끝까지, 빠진 파일)로 본 뒤 `story1/` 을 통째로 바꾼다.
5. 이야기 짜임(장면의 차례나 표 `X` 에 적는 것)이 바뀌면 `net.js` 의 저장 이름과 길 이름, `store.js` 의 저장 이름 번호를 올린다. 방 이름(네모 그림)은 그대로 둔다.

목소리: `lines.js` 의 `REAL` 에 드는 줄만 진짜 말소리(`voice3.py`), 나머지는 옹알옹알(`babble.py` → `babble2.py`). 녹음 대본은 `script3.mjs`(뒤에 `2` 를 붙이면 2챕터), 쓰지 않는 대사 찾기는 `used.mjs`.
쓰기 문제의 도움말은 글과 소리가 다르다(답은 소리로만 들려줌. `lines.js` 의 셋째 칸이 소리).

소품: `make_more.py`(닭·흙·달·묶음·등불·깃발·구름, 냥봉섬과 같은 재질로 빚어 `data/more.json`), 그림 아이콘은 `icons3.html` + `icons4.py`·`icons5.py`. 2챕터는 `make_glade.py`(숲 어귀 땅, `data/glade.json`)와 `make_two.py`(곰·창고·벽·통·생선 줄, `data/two.json`)로 빚고 `lab.py` 로 본다.
