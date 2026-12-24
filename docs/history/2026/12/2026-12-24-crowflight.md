# 2026-12-24 · Crowflight와 문서 관리

[전체 색인](../../../INDEX.md) · [현재 상태](../../../STATUS.md) · [게임 안내](../../../games/crowflight.md)

## 결정

- 사용자가 첫 동물로 까마귀를 선택했다. 동물 눈높이와 기존 게임처럼 뒤에서 따라가는 방식 사이를 전환하게 했다.
- [참고 자료](../../../references/animals.md)에서 카메라와 날갯짓 원리를 확인했다. 모델과 지형은 절차적으로 만들었다. 사용자가 다음 버전을 직접 만들 수 있도록 실시간 설정과 명세 저장을 넣었다.
- 길어진 AGENTS.md와 STATUS.md를 각각 프로젝트 진입점과 최신 상태로 정리했다. 이전 기록은 같은 날짜의 [빌더](2026-12-24-builder.md)와 [그래픽](2026-12-24-graphics.md) 문서에 보존했다. 주제별 현행 규칙과 날짜별 결정 기록을 분리하고 누락 검사를 추가했다.

## 검증

Node에서 기본 및 1인칭 명세를 재생해 선회, 상승, 하강, 점수와 초기화를 확인했다. 공통 렌더러 변경 후 기존 배포 파일의 불일치를 검출해 다시 빌드했다.

[Chromium 실행](https://github.com/dudupunch0-sketch/ai-game-sys/actions/runs/51531124536)에서 기본 설정과 숲이 울창한 눈높이 설정이 통과했다. 처음에는 날개가 작아 깃털 구분이 어려웠다. 실루엣 폭 측정값이 [수정 전](../../../evidence/crowflight-before.jpg) 17.4%에서 [자동 조정 후](../../../evidence/crowflight-start.jpg) 34.6%로 바뀌었다. [선회](../../../evidence/crowflight-move.jpg)와 [회전](../../../evidence/crowflight-orbit.jpg)에서 좌우 산의 겹침과 꼬리 방향이 다르다. [눈높이](../../../evidence/crowflight-eyes.jpg)에서는 새가 시야를 가리지 않는다. [세로 화면](../../../evidence/crowflight-mobile.jpg)에서는 버튼이 분리되지만 먼 고리의 대비가 약하다. 다음 개선 후보는 역광에서 고리 테두리의 명암과 숲의 반복감이다.

설정 범위를 재검토하며 1 Hz에서 기존 선회 구간이 날갯짓 한 주기보다 짧은 문제를 발견했다. 선회 검사는 유지하고 날갯짓 횟수는 독립된 90프레임 구간에서 확인한다. Node에서 1 Hz와 속도·양력의 최솟값·최댓값 조합을 모두 재생해 통과했다. 실제 스마트폰 성능은 확인하지 않았다.

## 재검증과 인수인계

[변경 후 브라우저 실행](https://github.com/dudupunch0-sketch/ai-game-sys/actions/runs/51532046540)에서 세 게임의 기본 명세와 한국어 요청을 모두 통과했다. 까마귀의 [반복별 설정과 측정값](../../../evidence/crowflight.json), [고정 시간 카메라 회전](../../../evidence/crowflight.webp)을 색인에 연결했다. 두 시점에서 내보낸 custom.json을 각각 `python -m builder run --engine node --spec <파일경로>`로 다시 실행해 통과했다. 브라우저에서 얻은 기본 설정으로 재생성한 HTML과 배포본의 바이트가 일치한다.

`python -m unittest discover -s tests`로 로컬 테스트 28개가 통과했다. [문서 검사](../../../../tests/test_docs.py)는 전체 색인, 프로젝트 지침의 진입점, 돌아가기 링크, 날짜 경로, 게임별 안내와 상대 링크를 확인한다. [배포본 검사](../../../../tests/test_examples.py)는 모든 기본 명세에 대응하는 브라우저 결과와 HTML 재현 여부를 확인한다.
