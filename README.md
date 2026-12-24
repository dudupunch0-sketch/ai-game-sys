# AI Game System · Golden Hour

한국어 한 문장 또는 테스트 명세를 받아 플레이 가능한 HTML을 조립하고, Chromium에서 같은 입력을 재생한 뒤 화면과 상태를 기준으로 수정하는 빌더다. 주행과 비행 템플릿을 지원한다.

## 그래픽 개선 전후

동일한 시드와 시작 위치에서 촬영한 Chromium 화면이다. 각 버전의 자동 크기 보정이 끝난 상태로 비교했다.

| 기존 버전 | 현재 버전 |
| --- | --- |
| ![이전 해안도로](docs/evidence/coast-before.jpg) | ![새로운 해안도로](docs/evidence/sunset-drive-2.jpg) |
| ![이전 비행](docs/evidence/flight-before.jpg) | ![새로운 비행](docs/evidence/above-the-clouds-2.jpg) |

- [차량·기체 메시와 재질](game/mesh.js)에서 단면을 이어 바퀴, 엔진과 동체를 만들고, 면의 방향과 시선에 따라 유리·금속·도장과 고무에 다른 반사를 적용한다.
- [하늘과 구름](game/atmosphere.js)은 노이즈로 산과 물결을 만들고, 구름의 높이 차로 빛을 받는 면을 계산한다. 같은 화면 크기에서는 하늘과 구름 이미지를 재사용한다.
- [장면](game/scene.js)은 시점에 따라 도로와 지형을 투영한다. 먼 야자수의 잎과 노면 입자는 가까워질 때 세부 묘사가 늘어난다.

## 한 문장으로 실행

아래 재현 절차로 도구를 설치한 뒤 저장소 루트에서 실행한다.

```sh
python -m builder plan --intent "왼쪽에 해가 보이는 해안도로에서 파란 자동차 운전"
python -m builder run --intent "흰색 비행기로 구름 위를 날아"
```

plan은 실행할 명세와 계획을 runs에 저장한다. run은 명세 생성부터 화면 검사와 보정까지 수행한다. 이미 만든 명세는 --spec으로 다시 실행한다. 키워드 기반으로 examples의 adapter.json과 spec.json을 선택한다. 빨강·파랑·흰색·초록 계열의 도색과 좌우 태양 위치를 해석한다. 지원하는 장르가 섞여 있거나 일치하지 않으면 review로 멈춘다. 추가로 언급한 임의의 게임 규칙은 생성하지 않는다.

## 바로 플레이

저장소를 내려받아 아래 HTML을 브라우저에서 연다. 각 파일은 외부 리소스 없이 동작한다. GitHub 파일 보기에서는 소스가 표시된다.

| 게임 | 키보드 | 모바일 |
| --- | --- | --- |
| [Sunset Drive](examples/sunset-drive/index.html) | ← → 조향, ↑ ↓ 가감속 | 아래 방향 버튼 |
| [Above the Clouds](examples/above-the-clouds/index.html) | ← → 선회, ↑ ↓ 고도, W S 가감속 | 방향 버튼과 − + |

가드레일에 부딪히면 속도가 줄고 차가 안쪽으로 튕긴다. R 또는 ↻ 버튼으로 처음부터 다시 시작한다. WebGL 2로 차량과 기체를 그리고 Canvas로 배경을 합성한다. WebGL을 쓸 수 없는 브라우저에서는 평면 도형으로 대체한다.

| 현재 버전의 보정 전 | 객체 크기 자동 보정 후 |
| --- | --- |
| ![주행 전](docs/evidence/sunset-drive-1.jpg) | ![주행 후](docs/evidence/sunset-drive-2.jpg) |
| ![비행 전](docs/evidence/above-the-clouds-1.jpg) | ![비행 후](docs/evidence/above-the-clouds-2.jpg) |

[도로 조향](docs/evidence/sunset-drive-turn.jpg) · [충돌 순간](docs/evidence/impact.jpg) · [비행 선회](docs/evidence/above-the-clouds-turn.jpg) · [실행 로그](docs/evidence/webgl.json)

## 재현

Python 3.12, Node.js 22 이상을 권장한다. Node는 HTML 내부 JavaScript의 구문 검사에 사용한다. 아래는 Linux와 macOS용 예시다.

```sh
python -m venv .venv
. .venv/bin/activate
python -m pip install -r requirements.txt
python -m playwright install chromium
python -m unittest discover -s tests -v
python -m builder run --spec examples/sunset-drive/spec.json
python -m builder run --spec examples/above-the-clouds/spec.json
```

Linux에서 시스템 라이브러리가 부족하면 CI처럼 설치 단계에서 `python -m playwright install --with-deps chromium`을 사용한다. Chromium 실행 환경이 없으면 `npm install --no-save @napi-rs/canvas@0.1.100` 후 실행 명령에 `--engine node`를 붙인다. 이 경로는 Canvas 대체 렌더러를 사용한다. WebGL·DOM·터치·브라우저 콘솔은 검증하지 않는다.

## 실행 계약

- 입력은 examples 아래 spec.json을 기준으로 한다. intent의 키워드로 지원 모드를 선택하고 title, seed, scale과 선택 사항인 composition으로 장면을 구성한다. steps는 keys, frames, checks로 구성한다. 검사는 [상태 필드, 비교 연산자, 기준 상태 인덱스] 형식이다. 초기 상태가 0이고 각 스텝이 상태 하나를 추가한다. subject는 객체 실루엣 폭의 허용 구간이고 visual은 검토 지침이다.
- 각 실행은 runs 아래 새 폴더를 만든다. state.json의 selected가 가리키는 번호 폴더에서 index.html을 연다. 종료값 0은 자동 기준 통과다. 실패 시 이전에 기능 검사를 통과한 후보가 있으면 해당 번호로 복귀하며 기존 파일은 덮어쓰지 않는다. 복귀한 후보는 시각 기준에서 탈락했을 수 있다.
- 각 반복에서 plan.json, config.json, build.log, test.log, 시작 및 이동 캡처, evaluation.json, decision.json을 기록한다. 수정 시 patch.json, 브라우저에서는 mobile.png와 renderer.json이 추가된다. 앞 단계에서 실패하면 이후 증거가 없을 수 있다. decision과 reason을 먼저 확인한다.
- 기본 반복 상한은 3회다. --limit으로 1~10회를 선택한다. 빌드·실행 각각 35초 제한을 둔다. 고정 시드와 60Hz 입력 재생을 사용한다. 일반 플레이는 실시간으로 진행된다.
- 런타임은 신뢰하는 저장소 코드와 데이터만 사용한다. HTML은 CSP로 외부 요청을 제한하고 Playwright는 메모리에서 단일 페이지를 반환한다. 별도 OS 샌드박스를 제공하지 않으므로 신뢰하지 않는 JS나 플러그인을 호스트에서 실행하지 않는다.

## 화면 검증

같은 시뮬레이션 상태에서 차량 또는 기체를 그리기 전후의 캔버스를 비교한다. 그림자를 포함해 눈에 보이는 영역을 마스크로 남긴다. 배경과 완전히 같은 색인 부분은 검출되지 않을 수 있다. 시작 화면과 세로 화면에서 마스크 폭을 min(가로, 세로 × 1.65)로 나눈 값이 subject 구간에 들어야 한다. 이동 화면은 기울기 변화가 있어 잘림과 존재 여부만 검사한다.

| 파일 | 용도 |
| --- | --- |
| start.png, start-background.png | 측정용 캔버스와 배경 |
| start-mask.png | 차이로 구한 이진 마스크 |
| start-ui.png, start.jpg | 조작 버튼을 포함한 브라우저 화면과 검토용 JPEG |
| evaluation.json | 상태, 경계 상자, 픽셀 수, 폭과 기능 검사 결과 |

같은 파일 규칙이 move와 mobile에도 적용된다. CI에서는 REQUIRE_WEBGL=1을 지정해 대체 렌더러로 통과하지 않도록 한다.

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

[검증 결과와 다음 개발 작업](docs/STATUS.md) · [브라우저 검증 워크플로](.github/workflows/browser.yml)
