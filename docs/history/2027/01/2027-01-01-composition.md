# 2027-01-01 · 단축법과 눈 가림

[전체 색인](../../../INDEX.md) · [현재 상태](../../../STATUS.md) · [단계별 계획](../../../architecture/composition.md)

## 결정

[단축법 실험](https://dudupunch0-sketch.github.io/ai-game-sys/examples/composition-lab.html#thrust)에서 검을 앞으로 찌르는 자세를 고정했다. 실제 원근을 먼저 기록한 뒤 손과 검의 단면을 강조했다. 기본 시점은 두 눈이 모두 보이고 칼날이 화면 대각선을 가로지르는 사선이다.

| 시점 | 실제 원근 | 손·검 강조 |
| --- | --- | --- |
| 사선 | [손 너비 68%, 양쪽 눈 보임](../../../evidence/thrust-side.jpg) | [105%, 양쪽 눈 보임](../../../evidence/thrust-side-bold.jpg) |
| 정면 | [손 너비 90%, 한쪽 눈 가림](../../../evidence/thrust-front.jpg) | [139%, 양쪽 눈 가림](../../../evidence/thrust-front-bold.jpg) |

손 너비는 화면에 투영한 손 기준점 간 거리를 양 광대 기준점 간 거리로 나눈 값이다. [칼날 삼각형](../../../../game/roof-warrior.js)이 각 눈 기준점을 덮는지 [화면 좌표에서 검사](../../../../game/thrust-study.js)한다. 눈과 검의 간격은 화면 왼쪽 눈에서 검막이와 칼끝을 이은 선분까지의 최단 거리다. 정면에서 이 거리가 같아도 날이 두꺼워지면 눈 가림이 달라진다.

## 구현과 검증

기준 5c3de03. [렌더러](../../../../game/roof-stage.js)는 배경을 공유하고 기본·찌르기·강조 모형 중 하나를 그린다. 관절과 검 중심선의 월드 좌표는 두 찌르기 모형에서 같다. 게임 충돌 코드는 변경하지 않았다.

[회귀 검사](../../../../tests/test_composition.py)는 Node에서 기준점의 일치를, Chromium에서 가로·세로의 가림과 손 너비, 관절 표시, 실험 전환 후 더치 구도와 저장값 복원을 검사한다. 실행 명령은 `REQUIRE_WEBGL=1 python -m unittest discover -s tests -p test_composition.py -v`다. 모바일은 모의 화면이다. 실제 게임의 충돌이나 움직이는 인물은 검사 범위에 포함하지 않았다.

## 월영의 흑백 표현

기준 5e032b0. [Webtoon Lab](../../../../examples/webtoon-lab.html#print)의 흑백 연구는 코드 작화에만 적용한다. Gemini 선화의 빗금은 원본에 포함되어 독립적으로 끌 수 없다. [표현별 사용법](../../../architecture/webtoon.md#흑백-연구)

[가로 화면](../../../evidence/ink.jpg)과 [세로 화면](../../../evidence/ink-mobile.jpg)에서 먹칠은 머리와 옷의 큰 덩어리를 강조했고, 조합은 눈과 칼날의 여백을 남기면서 턱 밑을 보완했다. 빗금은 부위별 윤곽 안에서 두 곡선 사이를 보간한다. 자동 명암 추론은 사용하지 않았다.

[Chromium 검사](../../../../tests/test_webtoon.py)에서 각 표현의 픽셀 차이, 기본 선화와 여백의 일치, 비교 기준 교체, 비교 중 단독 PNG, 비교표 크기, 좁은 화면의 가로 넘침, 초기화와 Gemini 전환을 확인했다. 실기기 검증은 남아 있다. 다음은 광원별 마스크와 수작업 기준 대조다.
