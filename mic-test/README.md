# 마이크 시험

유튜브 한글 영상의 무료 게임에 넣을 ‘소리 내어 읽기’가 진짜 패드에서 되는지 보는 시험 쪽. 고양이 파티 게임과는 상관이 없다.

- 주소: https://dudrhkd9898.github.io/cat-party-game/mic-test/
- **내리기: 이 폴더만 지우면 된다.** 밖에서 쓰는 것은 `../story1/fonts/Jua.woff2`와 `../story1/img/`의 낱말 그림뿐이다.
- 목소리는 기기 밖으로 나가지 않는다. 결과도 그 기기에만 적히고, 선생님이 직접 복사해서 보낸다. 시험이 끝나면 1번의 ‘받은 것 지우기’로 240MB를 돌려준다.

| 파일 | 하는 일 |
| --- | --- |
| `index.html` | 화면: 받기 → 켜기 → 읽기 → 결과 복사 |
| `worker.js` | 듣기 프로그램 일꾼: 240MB 받기(끊기면 이어 받기, 깨졌는지 확인), 켜기, 소리를 글로 바꾸기 |
| `rec.js` | 마이크 소리를 조금씩 모으기 |
| `graph.onnx`, `meta.json` | 듣기 프로그램의 짜임과 글자표. 큰 무게 값은 받은 파일에서 조금씩 읽는다 |
| `hello.wav` | 켜졌는지 확인하는 시험 소리(“기차가 가요”, 만든 목소리) |

- 주소 뒤 `?src=/파일` = 같은 곳에 있는 큰 파일로 시험(개발용).
- 듣기 프로그램: [SenseVoice Small](https://github.com/FunAudioLLM/SenseVoice)(Alibaba Group FunAudioLLM, [쓰는 조건](https://github.com/modelscope/FunASR/blob/main/MODEL_LICENSE): 만든 곳과 이름을 밝힐 것)을 sherpa-onnx 가 바꿔 둔 int8 판. 받는 곳은 [Hugging Face](https://huggingface.co/csukuangfj/sherpa-onnx-sense-voice-zh-en-ja-ko-yue-2024-07-17). 돌리는 도구는 onnxruntime-web 1.31.1(MIT).
