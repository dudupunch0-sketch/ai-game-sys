# 현재 상태 · 2026-12-24

[문서 색인](INDEX.md) · [실행 방법](../README.md#바로-플레이) · [최신 CI](https://github.com/dudupunch0-sketch/ai-game-sys/actions/workflows/browser.yml)

자동차, 비행기, 까마귀 예제를 한국어 키워드 또는 JSON 명세로 선택한다. 자동 보정 대상은 화면에 보이는 주인공의 폭이다. 임의 장르 생성과 외부 비전 모델 호출은 기본 실행에 포함되지 않는다.

- [게임 검증](https://github.com/dudupunch0-sketch/ai-game-sys/actions/runs/51569776544)에서 기본 명세와 한국어 요청 재생, 배포 HTML 재현, 문서 검사가 통과했다. [측정 결과와 화면](INDEX.md#실행-증거)
- [Pages 배포](https://github.com/dudupunch0-sketch/ai-game-sys/actions/runs/51578751372)가 완료됐다. [공개 게임](../README.md#바로-플레이) 모두 Chrome에서 열리는 것을 확인했다.

## 다음 작업

- 실제 스마트폰에서 프레임 속도와 터치 조작을 확인하고 장시간 연속 입력을 시험한다.
- 역광에서 까마귀 고리의 대비와 숲의 반복감을 개선한다.
- 비행 중 산과 구름이 만나는 경계의 계단 현상을 줄인다.
