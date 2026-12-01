# 출처: Patchwork Quilt

이 폴더는 블렌디(@blendi)의 Patchwork Quilt 원본을 그대로 가져온 것이다(참고용, 고치지 않는다). 가져다 쓰는 코드는 `pixel-quilt/src/from-quilt/`로 옮겨서 쓴다.

| 항목 | 내용 |
| --- | --- |
| 원본 | https://patch.gg/blendi/patchwork-quilt |
| 저장소 | https://git.patch.gg/blendi/patchwork-quilt.git |
| 버전 | v1.0.3 (커밋 `2a1dad474025c7326e4366e3cf162a88e020936f`, 2026-11-11) |
| 받은 날짜 | 2026-12-01 (`pch clone blendi/patchwork-quilt`, pch 2.1.0) |
| 라이선스 | 코드 MIT, 그림 CC0 1.0, 물리 Rapier Apache-2.0, 인형 뼈대·동작 CC0 (Patch 기본 뼈대 + Quaternius) |

- 원본의 `LICENSE`와 `LICENCE-NOTES.md`는 받은 그대로 보관한다. 고치지 않는다.
- 원본의 `.git` 기록은 가져오지 않았다. 파일만 복사했다.
- 판매하거나 배포할 때: MIT 문구(`LICENSE`), Rapier의 Apache-2.0 문구(`src/figure/rapier/LICENSE`), three.js 안내(`THIRD-PARTY-NOTICES.md`, 빌드할 때 생김)를 함께 넣고 크레딧에 블렌디/Patch를 적는다.
- `lib/patch-block.js`는 `LICENCE-NOTES.md`에 "Patch's, shipped with every block"이라고만 적혀 있고 라이선스가 명시되어 있지 않다. 판매 전에 확인하거나 빼야 한다.
