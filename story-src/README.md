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

- 1·2챕터는 `story.js`·`story2.js`, 3~15챕터는 `ch3.js`~`ch15.js` 와 대사 `lines3.js`~`lines15.js`. 챕터마다 문제 일곱(혼자·함께, 주관식·객관식을 섞음). 문제 표와 배움 표는 `book.js` 한곳에 있고, 첫 화면(이야기 지도)·선생님 메뉴·보고서가 함께 읽는다.
- 지금 챕터는 표 `X` 의 `ch`(없으면 1). `main.js` 의 `LOAD` 가 챕터에 맞는 파일을 부른다. 챕터가 바뀌면 모든 기기가 화면을 새로 연다.
- 새 챕터는 `tale.js` 의 `tale({n, place, who, text, end, set, state, scenes})` 로 쓴다. 배우(치즈·섬지기·닭·곰·끼룩이·불독·대왕 갈매기·마을 고양이), 한 줄로 서기 `line`, 대사 `talk`, 줍기 `hunt`, 말 걸기 `meet`, 저마다 푸는 문제 `alone`, 글씨 `pen`, 받아쓰기 `dictation`, 끝 카드 `curtain` 이 들어 있다. 대사 적는 법은 `script.js` 의 첫머리.
- 문제 틀은 `kit.js`(혼자: 카드 고르기·차례 놓기·빈칸에 수·띄어 읽기·시계·무늬·글과 그림 / 함께: 같은 것 고르기·수 하나씩·둘씩 고르기·차례 맞추기·수 배열표 칠하기). 우당탕 놀이는 `arena.js`(3·5·9·11·14챕터)와 `climb.js`(7챕터). 그림은 `art.js`.
- 곳: `lands.js` 의 표 → `tools/make_land.py` 가 땅을 빚어 `data/<이름>.json`. 꾸미기는 `village.js`(4~6) `market.js`(8) `falls.js`(9) `face.js`(10~12) `altar.js`(14·15). 15챕터의 해돋이는 `dawn.js`.
- `bank.js`: 배움마다 문제를 만들어 내는 은행. 15챕터의 '다시 만난 문제'가 아이마다 약한 배움을 골라 낸다. 바꾸면 `tools/bank_test.py` 로 셈과 답을 확인한다.
- 네모 그림의 주소에는 `&c=챕터` 가 붙어, 패드가 처음부터 맞는 챕터를 연다.

## 저장, 쉬운 문제, 보고서

- `vault.js`: 아이마다 별명과 비밀번호(`who.js`), 진도, 푼 기록을 사건으로 쌓아 두고, 교실 기기끼리 서로 베껴 둔다. 인터넷 서버에는 올리지 않는다. 한 대가 지워져도 다른 기기에서 돌아온다. 선생님 화면에서 파일로 내보내고 불러올 수 있다.
- `ease.js`: 80초쯤 막히거나 세 번 틀리면 '쉬운 문제로 바꾸기' 단추가 나온다. 문제마다 `e` 에 쉬운 판을 적는다.
- `report.js`: 기록을 배움(`SKILL`)마다 묶어 보충할 것을 보여 준다. `teacher.html` 에서 본다. 글과 그림은 `leaf.js` 로 다시 그린다.

## 고치는 순서

시험: `runq.sh 챕터 '{"abad":4,"kbad":3}'`(틀리기를 섞어 끝까지), `runq.sh 챕터 '{"easy":1}'`(쉬운 문제로 끝까지), `tour.sh 챕터`(화면 모아 찍기), `CH=챕터 python3 co_404.py`(묶음에 빠진 파일). 이야기 지도 그림은 `bookpics.sh`. 모두 되면 `pack3.py` → `ship.sh`.

도구 안의 주소는 `/home/claude/ch1` 을 기준으로 적혀 있다.

1. `/home/claude/ch1/co/` 에 `story1/v/<표식>/` 의 `js nb style.css lib` 와 `story1/` 의 `data audio img fonts lib index.html` 을 합쳐 놓고, `index.html` 의 `v/<표식>/` 과 `window.__v` 줄을 지운다. `style.css` 의 `../../fonts` 는 `fonts` 로 되돌린다. `bot.js` 도 넣는다.
2. `python3 -m http.server 5500 --bind 127.0.0.1`(폴더 `/home/claude/ch1`)과 `node broker.cjs`(포트 9101, 9102)를 켠다.
3. 고친 뒤 `co_play.py`(끝까지. TV 없이, 둘, 한 명, 일부러 틀리기는 옵션으로), `co_break.py`(도중에 새로 열기·끊기), `co_menu.py`(선생님 메뉴), `co_fin.py`(끝난 뒤), `co_snap.py`(원하는 순간의 사진), `co_tour.py`(사진 모으기), `co_real.py`(진짜 빠르기로 걸린 시간)로 확인한다. 일부러 틀리게 할 때는 세 봇에 같은 답을 주어야 한다(글자 조각, 노 젓기, 갈매기 떼는 셋이 뜻이 같아야 넘어감).
4. `pack3.py` 로 묶고 `co_pack_test.py`(`ROOT=pub3`), `co_404.py`(묶음으로 끝까지, 빠진 파일)로 본 뒤 `story1/` 을 통째로 바꾼다.
5. 이야기 짜임(장면의 차례나 표 `X` 에 적는 것)이 바뀌면 `net.js` 의 저장 이름과 길 이름, `store.js` 의 저장 이름 번호를 올린다. 방 이름(네모 그림)은 그대로 둔다.

목소리: `lines.js` 의 `REAL` 에 드는 줄만 진짜 말소리(`voice3.py`), 나머지는 옹알옹알(`babble.py` → `babble2.py`). 녹음 대본은 `script3.mjs`(뒤에 `2` 를 붙이면 2챕터), 쓰지 않는 대사 찾기는 `used.mjs`.
쓰기 문제의 도움말은 글과 소리가 다르다(답은 소리로만 들려줌. `lines.js` 의 셋째 칸이 소리).

소품: `make_more.py`(닭·흙·달·묶음·등불·깃발·구름, 냥봉섬과 같은 재질로 빚어 `data/more.json`), 그림 아이콘은 `icons3.html` + `icons4.py`·`icons5.py`. 2챕터는 `make_glade.py`(숲 어귀 땅, `data/glade.json`)와 `make_two.py`(곰·창고·벽·통·생선 줄, `data/two.json`)로 빚고 `lab.py` 로 본다.
