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

다음은 Webtoon Lab에서 흰 여백, 먹칠, 빗금, 조합, 채색을 같은 선화로 비교한다.
