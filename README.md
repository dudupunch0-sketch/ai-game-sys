# AI Game System · Golden Hour

한국어 한 문장 또는 테스트 명세를 받아 플레이 가능한 HTML을 조립하고, Chromium에서 같은 입력을 재생한 뒤 화면과 상태를 기준으로 수정하는 빌더다. 자동차, 비행기, 까마귀를 지원한다.

[문서 색인](docs/INDEX.md) · [현재 상태](docs/STATUS.md) · [까마귀 설정 가이드](docs/games/crowflight.md)

## Crowflight

[까마귀 게임 HTML](examples/crowflight/index.html)을 내려받아 브라우저에서 연다. 날개 버튼이나 F로 날갯짓하고, ◉ 또는 V로 까마귀의 눈높이와 추적 시점을 바꾼다. 오른쪽 비행 설정에서 수치를 조절한 뒤 JSON으로 저장할 수 있다.

| 추적 시점 | 까마귀 눈높이 |
| --- | --- |
| ![추적 카메라 회전](docs/evidence/crowflight.webp) | ![눈높이](docs/evidence/crowflight-eyes.jpg) |

[시작 화면](docs/evidence/crowflight-start.jpg) · [선회 화면](docs/evidence/crowflight-move.jpg) · [세로 화면](docs/evidence/crowflight-mobile.jpg) · [조작과 확장 방법](docs/games/crowflight.md)

## 카메라 회전

게임 시간을 정지한 상태에서 카메라만 회전한 Chromium 캡처다. 직접 플레이할 때는 화면을 좌우로 드래그한다. 손을 놓으면 추적 시점으로 돌아온다. 키보드에서는 Q와 E로 회전하고 C로 복귀한다.

| Sunset Drive | Above the Clouds |
| --- | --- |
| ![해안도로 카메라 회전](docs/evidence/sunset-drive.webp) | ![비행 카메라 회전](docs/evidence/above-the-clouds.webp) |

## 그래픽 개선 전후

같은 시드와 시작 위치에서 비교한 화면이다. 카메라, 도로의 곡률, 지형, 조명과 구름 표현을 변경했다.

| 이전 합성 방식 | 월드 공간 렌더링 | 측면 시점 |
| --- | --- | --- |
| ![이전 주행](docs/evidence/drive-flat.jpg) | ![주행](docs/evidence/sunset-drive-2.jpg) | ![주행 회전](docs/evidence/sunset-drive-orbit.jpg) |
| ![이전 비행](docs/evidence/flight-flat.jpg) | ![비행](docs/evidence/above-the-clouds-2.jpg) | ![비행 회전](docs/evidence/above-the-clouds-orbit.jpg) |

- [월드와 카메라](game/world.js)에서 도로와 절벽, 산, 야자수와 [탈것 메시](game/mesh.js)를 같은 원근 카메라와 깊이 버퍼로 그린다. 진행 방향에 따라 시선이 변하고 거리가 멀어질수록 대기색이 강해진다.
- 비행 장면은 시선이 구름층을 통과하는 구간에서 밀도를 누적한다. 저사양 환경에서는 WebGL 2 성능에 따라 프레임 속도가 달라질 수 있다.
- [참고한 소스와 선정 근거](docs/references/rendering.md)를 기록했다. 다운로드한 HTML에 외부 라이브러리 설치는 필요 없다.

## 한 문장으로 실행

아래 재현 절차로 도구를 설치한 뒤 저장소 루트에서 실행한다.

```sh
python -m builder plan --intent "왼쪽에 해가 보이는 해안도로에서 파란 자동차 운전"
python -m builder run --intent "까마귀로 협곡을 날아가는 1인칭 게임"
python -m builder run --intent "흰색 비행기로 구름 위를 날아"
```

plan은 실행할 명세와 계획을 runs에 저장한다. run은 명세 생성부터 화면 검사와 보정까지 수행한다. 이미 만든 명세는 --spec으로 다시 실행한다. 키워드 기반으로 examples의 adapter.json과 spec.json을 선택한다. 빨강·파랑·흰색·초록 계열의 도색과 좌우 태양 위치를 해석한다. 지원하는 장르가 섞여 있거나 일치하지 않으면 review로 멈춘다. 추가로 언급한 임의의 게임 규칙은 생성하지 않는다.

## 바로 플레이

저장소를 내려받아 아래 HTML을 브라우저에서 연다. 각 파일은 외부 리소스 없이 동작한다. GitHub 파일 보기에서는 소스가 표시된다.

| 게임 | 키보드 | 모바일 |
| --- | --- | --- |
| [Crowflight](examples/crowflight/index.html) | 방향키, F 날갯짓, V 시점 | 방향 버튼, 날개, ◉ |
| [Sunset Drive](examples/sunset-drive/index.html) | ← → 조향, ↑ ↓ 가감속 | 아래 방향 버튼 |
| [Above the Clouds](examples/above-the-clouds/index.html) | ← → 선회, ↑ ↓ 고도, W S 가감속 | 방향 버튼과 − + |

가드레일에 부딪히면 속도가 줄고 차가 안쪽으로 튕긴다. R 또는 ↻ 버튼으로 처음부터 다시 시작한다. WebGL 2가 없는 환경에서는 이전 Canvas 렌더러로 전환되며 카메라 회전은 지원되지 않는다.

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
python -m builder.preview
python -m builder run --spec examples/sunset-drive/spec.json
python -m builder run --spec examples/above-the-clouds/spec.json
```

Linux에서 시스템 라이브러리가 부족하면 CI처럼 설치 단계에서 `python -m playwright install --with-deps chromium`을 사용한다. Chromium 실행 환경이 없으면 `npm install --no-save @napi-rs/canvas@0.1.100` 후 실행 명령에 `--engine node`를 붙인다. 이 경로는 Canvas 대체 렌더러를 사용한다. WebGL·DOM·터치·브라우저 콘솔은 검증하지 않는다.

## 실행 계약

- 입력은 examples 아래 spec.json을 기준으로 한다. intent의 키워드로 지원 모드를 선택하고 title, seed, scale과 선택 사항인 composition으로 장면을 구성한다. steps는 keys, frames, checks로 구성한다. 검사는 [상태 필드, 비교 연산자, 기준 상태 인덱스] 형식이다. 초기 상태가 0이고 각 스텝이 상태 하나를 추가한다. subject는 객체 실루엣 폭의 허용 구간이고 visual은 검토 지침이다.
- 각 실행은 runs 아래 새 폴더를 만든다. state.json의 selected가 가리키는 번호 폴더에서 index.html을 연다. 종료값 0은 자동 기준 통과다. 실패 시 이전에 기능 검사를 통과한 후보가 있으면 해당 번호로 복귀하며 기존 파일은 덮어쓰지 않는다. 복귀한 후보는 시각 기준에서 탈락했을 수 있다.
- 각 반복에서 plan.json, config.json, build.log, test.log, 시작 및 이동 캡처, evaluation.json, decision.json을 기록한다. 수정 시 patch.json, 브라우저에서는 mobile.png와 renderer.json이 추가된다. 앞 단계에서 실패하면 이후 증거가 없을 수 있다. decision과 reason을 먼저 확인한다.
- 기본 반복 상한은 3회다. --limit으로 1~10회를 선택한다. 빌드·실행 각각 65초 제한을 둔다. 고정 시드와 60Hz 입력 재생을 사용한다. 일반 플레이는 실시간으로 진행된다.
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
