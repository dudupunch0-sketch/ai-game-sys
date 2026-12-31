# 구도 실험실과 단계별 개발 순서

[전체 색인](../../../INDEX.md) · [통합 계획](../../../architecture/composition.md) · [현재 상태](../../../STATUS.md)

## 결정

기준 1bd910e. 사용자가 공유한 만화 연출 자료의 중심은 구도와 표현이다. 기울어진 투시, 단축법, 하이·로우 앵글, 곡선 투영, 공격 궤적을 각각 따로 비교한다. 같은 장면에서 변수를 하나씩 바꾸기 위해 카메라 실험을 작화와 전투 통합보다 앞에 두었다.

## 확인한 범위

[촬영 경로](2026-12-29-camera.md), [고정 포즈의 명암](2026-12-31-shading.md), [타격 연출](../../../architecture/combat-feedback.md)의 기존 범위를 대조했다. 기존 웹툰 체크리스트는 유지하고 전체 진행 순서를 통합 계획에 연결했다. 이번 변경은 계획과 탐색 문서에 한정한다.

## 남은 작업

기와마을과 검사의 기준 장면을 만들고 구도 복원부터 검증한다. 원작 이미지와 PDF는 저장소에 포함하지 않았다.

## 기준 장면 구현

계획 저장 후 259d544에서 이어갔다. [검사](../../../../game/roof-warrior.js)와 [기와마을](../../../../game/roof-village.js)은 고정된 입체 형상이다. [장면 렌더러](../../../../game/roof-stage.js)가 원근 투영과 깊이 검사를 수행한다. 먼 산과 노을은 시선 방향에 따라 그린다. [실험실](../../../../examples/composition-lab.html)의 [조작 코드](../../../../game/composition.js)는 공통 [filmCamera](../../../../game/camera.js)의 궤도 모드와 상태 복원을 사용한다. 마을 시드와 조명, 포즈, 장면 시간을 고정했다.

[가로와 세로 비교](../../../evidence/composition-restore.jpg)에서 같은 구도로 돌아온 모습을 확인했다. [자동 검사](../../../../tests/test_composition.py)는 Chromium에서 폭 1150, 390, 320으로 회전 중심과 거리를 바꾸고 저장한다. 드래그 후 복원과 새로고침 후 복원에서 세 기준점과 캔버스 PNG가 저장 시점과 일치했고 crosswalk.track.v1 값도 유지됐다. 잘못된 저장값은 기본 화면으로 열렸다.

실행 명령은 `REQUIRE_WEBGL=1 python -m unittest discover -s tests -p test_composition.py`다. 설치 경로를 따로 지정할 때만 COMPOSITION_CHROMIUM을 쓴다. 로컬 검사는 소프트웨어 WebGL을 사용했다. 실제 휴대폰 성능과 카메라 장애물 회피는 확인 범위에 포함되지 않는다. 다음 작업은 앵글별 인물 가림과 검 끝 가독성 비교다.

## 앵글 비교 구현

기준 4c6bb61. [프리셋 함수](../../../../game/shot-angles.js)는 눈과 회전 중심 높이, 거리, 수평 방향을 받아 공통 카메라가 읽을 구도를 만든다. [렌더러](../../../../game/roof-stage.js)는 더치 앵글의 회전축을 배경, 형상, 기준점에 함께 적용한다. 기존 저장값에는 기울기 기본값을 적용한다. 모아보기는 별도 카메라로 같은 장면을 평가하고 하나의 WebGL 컨텍스트를 공유한다.

초기 눈높이 구도에서는 검 끝이 누각 처마와 겹쳤다. 비교용 수평 방향을 함께 조절해 검 끝을 처마 왼쪽에 놓았다. 기존 기본 구도는 유지했다. [가로](../../../evidence/composition-angles.jpg)와 [세로](../../../evidence/composition-angles-mobile.jpg)에서 하이 앵글의 지붕선과 검이 가까우나 눈과 칼끝이 구분되는 것을 확인했다.

[브라우저 검사](../../../../tests/test_composition.py)에서 기준점의 화면 내 위치, 눈높이, 각 컷의 차이, 모아보기 선택, 기울기 복원, 이전 저장 형식 호환을 확인했다. 다음은 투시선과 인물 배치다.

## 투시선·소실점과 화면 배치 구현

기준 `eca6f09`. 사용자가 공유한 참고 자료의 1·2·3점 투시 비교, 기울어진 소실점 삼각형, 인물의 좌·우 삼분할 배치를 구현 기준으로 반영했다. 원작 이미지와 PDF는 저장소에 포함하지 않았다.

- [공통 투시 모듈](../../../../game/perspective.js)에 카메라 기저(`basis`), 주점 수평 이동(`lens`), 투영(`project`), 근평면·사각형 클리핑과 3축(`X`·`Y`·`Z`) 소실점·수평선·소실점 삼각형 계산(`guides`)을 분리했다. [렌더러](../../../../game/roof-stage.js)의 하늘·도형 셰이더와 기준점 투영이 같은 계산을 사용한다.
- [실험실 화면](../../../../examples/composition-lab.html)과 [조작 코드](../../../../game/composition.js)에 **투시선** SVG 오버레이, 우하단(모바일 우상단) 소실점 삼각형 미니맵, **기울기**(-45°~45°), **배치**(-25%~25% 및 `좌 1/3`·`중앙`·`우 1/3` 빠른 선택)를 추가했다.
- 화면 밖 소실점은 가장자리 방향 화살표로, 화면과 평행한 축은 `∥ 평행`으로 처리해 1·2·3점 투시를 자동 판정한다. 안내선을 꺼도 카메라 각도와 배치가 그대로 유지되며, 기존 저장값(기울기·배치 누락) 호환을 유지했다.

실브라우저 확인 중 세 가지를 수정했다. `SVGElement`는 HTML `.hidden` 속성을 지원하지 않아 `toggleAttribute('hidden', ...)`로 바꿨고, `320px` 폭에서 `.actions` 가로 넘침(`349px`)을 `flex-wrap`으로 해결했다. 모바일에서 `수평선`·`VP-Y` 라벨이 배지(`#vp-panel`, `#info`)와 겹치던 위치도 조정했다.

[가로](../../../evidence/composition-perspective.jpg)와 [세로](../../../evidence/composition-perspective-mobile.jpg) 캡처에서 기울어진 수평선, 화면 안 `VP-Z`, 화면 밖 `VP-X`·`VP-Y` 화살표, 소실점 삼각형 미니맵과 좌·우 1/3 배치를 확인했다.

실행 명령은 `REQUIRE_WEBGL=1 COMPOSITION_CHROMIUM=/usr/bin/google-chrome python3 -m unittest discover -s tests -p test_composition.py -v`이며 순수 수학(`PerspectiveMath`)과 WebGL 브라우저 검사 4건이 모두 통과했다(`17.332s`). `PerspectiveMath`는 WebGL 없이도 실행된다. 다음 작업은 고정 위치 화각 비교와 거리 보정 비교다.
