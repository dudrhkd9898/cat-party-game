# 마이크 시험

유튜브 한글 영상의 무료 게임에 넣을 ‘소리 내어 읽기’가 진짜 패드에서 되는지 보는 시험 쪽. 고양이 파티 게임과는 상관이 없다.

- 주소: https://dudrhkd9898.github.io/cat-party-game/mic-test/
- **내리기: 이 폴더만 지우면 된다.** 밖에서 쓰는 것은 `../story1/fonts/Jua.woff2`와 `../story1/img/`의 낱말 그림뿐이다.
- 목소리는 기기 밖으로 나가지 않는다. 결과도 그 기기에만 적히고, 선생님이 직접 복사해서 보낸다. 시험이 끝나면 1번의 ‘받은 것 지우기’로 자리를 돌려준다.

| 파일 | 하는 일 |
| --- | --- |
| `index.html` | 화면: 받기 → 켜기 → 누가 읽는지 → 읽기 → 결과 복사 |
| `tiny.js` | 듣기 프로그램 일꾼(TinyASR 한국어, 38MB): 받기(끊기면 이어 받기, 깨졌는지 확인), 켜기, 소리를 글로 바꾸기, 못 알아들으면 두 번 이어 다시 듣기 |
| `tiny.wasm`, `tiny-relaxed.wasm`, `vad.bin` | TinyASR 를 돌리는 도구(뒤의 것은 더 빠른 셈을 할 줄 아는 브라우저용)와 말소리 찾는 부분. 받은 그대로 |
| `rec.js` | 마이크 소리를 조금씩 모으기 |
| `hello.wav` | 켜졌는지 확인하는 시험 소리(“기차가 가요”, 만든 목소리) |
| `worker.js`, `graph.onnx`, `meta.json` | **견주기용** 큰 것(SenseVoice, 240MB). 2027-01-02 아침까지 쓰던 것으로, 이미 받아 둔 기기에서만 함께 켜서 같은 소리를 듣고 결과에 나란히 적는다. 새로 받는 단추는 없다. 견주기가 끝나면 이 세 파일을 지운다 |
| `licenses.txt` | TinyASR(Apache 2.0)와 Silero VAD(MIT)의 조건 글. 함께 두어야 한다 |

- 주소 뒤 `?src=/파일` = 같은 곳에 있는 모델 파일로 시험(개발용).
- 일꾼 파일을 고치면 `index.html`의 `tiny.js?v=` 숫자를 올린다.
- 듣기 프로그램: [TinyASR](https://github.com/dkaraush/tinyasr)(Telegram Messenger, Apache 2.0). 모델은 [Hugging Face](https://huggingface.co/TelegramMessenger/TinyASR)의 `models/ko.tzf.gz`(688bb32 판)를 받아, 켤 때 한글만 고르게 하고 말소리로 치는 문턱을 낮춰서 쓴다(`tiny.js`의 `tune`).
- 견주기용: [SenseVoice Small](https://github.com/FunAudioLLM/SenseVoice)(Alibaba Group FunAudioLLM, [쓰는 조건](https://github.com/modelscope/FunASR/blob/main/MODEL_LICENSE): 만든 곳과 이름을 밝힐 것)을 sherpa-onnx 가 바꿔 둔 int8 판. 돌리는 도구는 onnxruntime-web 1.31.1(MIT).
