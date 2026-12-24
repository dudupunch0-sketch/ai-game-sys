# AI Game System · Golden Hour

한국어 게임 목표와 테스트 명세를 받아 플레이 가능한 HTML을 조립하고, Chromium에서 같은 입력을 재생한 뒤 화면과 상태를 기준으로 수정하는 빌더다. 주행과 비행 템플릿을 지원한다.

## 바로 플레이

저장소를 내려받아 아래 HTML을 브라우저에서 연다. 각 파일은 외부 리소스 없이 동작한다. GitHub 파일 보기에서는 소스가 표시된다.

| 게임 | 키보드 | 모바일 |
| --- | --- | --- |
| [Sunset Drive](examples/sunset-drive/index.html) | ← → 조향, ↑ ↓ 가감속 | 아래 방향 버튼 |
| [Above the Clouds](examples/above-the-clouds/index.html) | ← → 선회, ↑ ↓ 고도, W S 가감속 | 방향 버튼과 − + |

R 또는 ↻ 버튼으로 처음부터 다시 시작한다.

| Chromium 첫 실행 | 자동 조정 후 |
| --- | --- |
| ![주행 전](docs/evidence/sunset-drive-1.jpg) | ![주행 후](docs/evidence/sunset-drive-2.jpg) |
| ![비행 전](docs/evidence/above-the-clouds-1.jpg) | ![비행 후](docs/evidence/above-the-clouds-2.jpg) |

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

Linux에서 시스템 라이브러리가 부족하면 CI처럼 설치 단계에서 `python -m playwright install --with-deps chromium`을 사용한다. Chromium 실행 환경이 없으면 `npm install --no-save @napi-rs/canvas@0.1.100` 후 실행 명령에 `--engine node`를 붙인다. 이 경로는 동일 장면을 그리지만 DOM·터치·브라우저 콘솔을 검증하지 않는다.

## 실행 계약

- 입력은 examples 아래 spec.json을 기준으로 한다. intent의 키워드로 지원 모드를 선택하고 title, seed, scale과 선택 사항인 composition으로 장면을 구성한다. steps는 keys, frames, checks로 구성한다. 검사는 [상태 필드, 비교 연산자, 기준 상태 인덱스] 형식이다. 초기 상태가 0이고 각 스텝이 상태 하나를 추가한다. subject는 도색 폭의 허용 구간이고 visual은 검토 지침이다.
- 각 실행은 runs 아래 새 폴더를 만든다. state.json의 selected가 가리키는 번호 폴더에서 index.html을 연다. 종료값 0은 자동 기준 통과다. 실패 시 이전에 기능 검사를 통과한 후보가 있으면 해당 번호로 복귀하며 기존 파일은 덮어쓰지 않는다. 복귀한 후보는 시각 기준에서 탈락했을 수 있다.
- 각 반복에서 plan.json, config.json, build.log, test.log, 시작 및 이동 캡처, evaluation.json, decision.json을 기록한다. 수정 시 patch.json, 브라우저에서는 mobile.png가 추가된다. 앞 단계에서 실패하면 이후 증거가 없을 수 있다. decision과 reason을 먼저 확인한다.
- 기본 반복 상한은 3회다. --limit으로 1~10회를 선택한다. 빌드·실행 각각 35초 제한을 둔다. 고정 시드와 60Hz 입력 재생을 사용한다. 일반 플레이는 실시간으로 진행된다.
- 런타임은 신뢰하는 저장소 코드와 데이터만 사용한다. HTML은 CSP로 외부 요청을 제한하고 Playwright는 메모리에서 단일 페이지를 반환한다. 별도 OS 샌드박스를 제공하지 않으므로 신뢰하지 않는 JS나 플러그인을 호스트에서 실행하지 않는다.

## 비전 에이전트 연동

기본 실행은 무료 규칙 기반으로 도색 폭을 조정한다. 화면의 구도와 색감까지 검토할 때 아래처럼 별도 에이전트와 파일을 주고받는다.

```sh
python -m builder run --spec examples/sunset-drive/spec.json --vision --budget 3
```

감독 에이전트가 출력된 Review 폴더의 start.jpg, move.jpg, plan.json, evaluation.json을 읽고 120초 안에 review.json을 원자적으로 저장한다. 아래는 응답 형식 예시다.

```json
{"action":"retry","reason":"절벽에 가린 해를 왼쪽으로 옮긴다.","patch":{"sun":0.217,"relief":0.84}}
```

retry만 patch를 요구한다. sun은 0.18~0.78, relief는 0.4~1.4 범위다. pass, fail, review는 사유와 함께 전달한다. 에이전트가 통과를 제안해도 기능과 폭 기준은 유지한다. budget은 호출 횟수 한도이며 유료 API나 과금은 연결하지 않았다. 응답자가 없으면 시간 초과로 종료한다.

[검증 결과와 다음 개발 작업](docs/STATUS.md) · [브라우저 검증 워크플로](.github/workflows/browser.yml)
