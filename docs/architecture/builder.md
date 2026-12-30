# 빌더 구조

[문서 색인](../INDEX.md) · [실행 방법](../../README.md) · [검증 기준](../rules/verification.md)

사용자 목표를 실행과 평가로 이어가는 단일 에이전트 루프가 우선이다. 다중 에이전트와 대시보드는 후속 범위다.

1. [Planner](../../builder/planner.py)가 한국어 입력을 예제 어댑터에 연결하거나 JSON 명세를 검증한다. 아직 임의 장르의 코드를 자유롭게 만들지는 않는다.
2. [조립기](../../builder/assembly.py)가 검증된 설정과 저장소 코드를 조립한다. 각 examples 하위 adapter.json에 고유한 mode, 검색어 terms, game 폴더의 실행 순서대로 scripts와 입력 파일 controls를 등록한다. [Runtime](../../builder/runtime.py)은 실행과 브라우저 재생을 맡는다. 각 HTML은 외부 자산 없이 열리도록 구성한다. JavaScript와 WebGL 2를 사용하고 WebGL 2가 없으면 Canvas로 표시한다.
3. [실행 루프](../../builder/__main__.py)는 상태 검사와 [화면 검사](../../builder/critic.py)를 조합한다. 기본 규칙은 실루엣 폭을 보고 크기를 조정한다. 실패하면 직전 기능 통과 후보를 가리킨다.
4. [비전 연동](../../builder/vision.py)은 감독 에이전트와 파일로 통신한다. 자동 유료 API 호출은 없다. Work 구독이 API 인증을 제공한다고 전제하지 않는다.

새 장르는 examples의 어댑터·명세, game의 모델과 입력 로직, 실행 경로, 회귀 검사를 함께 추가한다. 공통 판정은 게임별 특수 조건과 분리하고 재사용 가능한 인터페이스로 확장한다. 게임별 시점·입력·캠프·다운로드 검사는 [브라우저 검사 모듈](../../builder/browser_checks.py)에 모으고 공통 실행기는 촬영과 상태 수집을 담당한다.

## 실행 계약

- 입력은 examples 아래 spec.json을 기준으로 한다. intent의 키워드로 지원 모드를 선택하고 title, seed, scale과 선택 사항인 composition으로 장면을 구성한다. 까마귀 명세는 [animal 설정](../games/crowflight.md#내-설정으로-재생성)도 필요하다. steps는 keys, frames, checks로 구성한다. 검사는 [상태 필드, 비교 연산자, 기준 상태 인덱스] 형식이다. 초기 상태가 0이고 각 스텝이 상태 하나를 추가한다. subject는 객체 실루엣 폭의 허용 구간이고 visual은 검토 지침이다.
- 각 실행은 runs 아래 새 폴더를 만든다. state.json의 selected가 가리키는 번호 폴더에서 index.html을 연다. selected가 null이면 선택된 후보가 없다. 종료값 0은 자동 기준 통과다. 실패 시 이전에 기능 검사를 통과한 후보가 있으면 해당 번호로 복귀하며 기존 파일은 덮어쓰지 않는다. 복귀한 후보는 시각 기준에서 탈락했을 수 있다.
- 각 반복에서 plan.json, config.json, build.log, test.log, 시작 및 이동 캡처, evaluation.json, decision.json을 기록한다. 수정 시 patch.json, 브라우저에서는 mobile.png와 renderer.json이 추가된다. 앞 단계에서 실패하면 이후 증거가 없을 수 있다. decision과 reason을 먼저 확인한다.
- 기본 반복 상한은 3회다. --limit으로 1~10회를 선택한다. 구문 검사·실행 각각 65초 제한을 둔다. 고정 시드와 60Hz 입력 재생을 사용한다. 일반 플레이는 실시간으로 진행된다.
- 런타임은 신뢰하는 저장소 코드와 데이터만 사용한다. HTML은 CSP로 외부 요청을 제한하고 Playwright는 메모리에서 단일 페이지를 반환한다. 별도 OS 샌드박스를 제공하지 않으므로 신뢰하지 않는 JS나 플러그인을 호스트에서 실행하지 않는다.

## 화면 검증

같은 시뮬레이션 상태에서 자동차, 비행기 또는 까마귀를 그리기 전후의 캔버스를 비교한다. 그림자를 포함해 눈에 보이는 영역을 마스크로 남긴다. 배경과 완전히 같은 색인 부분은 검출되지 않을 수 있다. 시작 화면과 세로 화면에서 마스크 폭을 min(가로, 세로 × 1.65)로 나눈 값이 subject 구간에 들어야 한다. 이동 화면은 기울기 변화가 있어 잘림과 존재 여부만 검사한다.

| 파일 | 용도 |
| --- | --- |
| start.png, start-background.png | 측정용 캔버스와 배경 |
| start-mask.png | 차이로 구한 이진 마스크 |
| start-ui.png, start.jpg | 조작 버튼을 포함한 브라우저 화면과 검토용 JPEG |
| evaluation.json | 상태, 경계 상자, 픽셀 수, 폭과 기능 검사 결과 |

같은 파일 규칙이 move와 mobile에도 적용된다. 까마귀는 추적 시점에서 폭을 측정하고 눈높이 화면은 eyes.jpg로 별도 저장한다. CI에서는 REQUIRE_WEBGL=1을 지정해 대체 렌더러로 통과하지 않도록 한다.

## 비전 에이전트 연동

기본 실행은 무료 규칙 기반으로 객체 실루엣 폭을 조정한다. 화면의 구도와 색감까지 검토할 때 아래처럼 별도 에이전트와 파일을 주고받는다.

```sh
python -m builder run --spec examples/sunset-drive/spec.json --vision --budget 3
```

감독 에이전트가 출력된 Review 폴더의 start.jpg, move.jpg, plan.json, evaluation.json을 읽고 120초 안에 review.json을 원자적으로 저장한다. 아래는 응답 형식 예시다.

```json
{"action":"retry","reason":"절벽에 가린 해를 왼쪽으로 옮긴다.","patch":{"sun":0.217,"relief":0.84}}
```

retry만 patch를 요구한다. sun은 0.18~0.78, relief는 0.4~1.4 범위다. pass, fail, review는 사유와 함께 전달한다. 에이전트가 통과를 제안해도 기능과 폭 기준은 유지한다. budget은 호출 횟수 한도이며 유료 API나 과금은 연결하지 않았다. 응답자가 없으면 시간 초과로 종료한다.
