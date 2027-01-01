# 검증 및 완료 판정

[문서 색인](../INDEX.md) · [빌더 구조](../architecture/builder.md)

- 로컬 회귀 검사는 저장소 루트에서 `python -m unittest discover -s tests -v`로 실행한다. fixture, Node 대체 렌더, 실제 Chromium, 비전 에이전트 결과를 분리한다.
- 실제 빌드, 로드, 입력 반응과 재시작을 확인한다. 페이지 예외·콘솔 오류, 빈 화면, 증거 누락, 빌드 및 모델 실패, 시간 초과를 성공으로 처리하지 않는다.
- 같은 시드·입력·시점의 시작 및 이동 프레임, 세로 화면, 회전 결과를 확인한다. 구도·가독성·일관성·가림 관계와 조명을 검토한다. 객체 실루엣 폭 측정만으로 미적 품질을 판정하지 않는다.
- 각 반복의 계획, 설정, 로그, 캡처, 평가, 수정, 종료 이유를 보존한다. 통과·재시도·실패·사용자 판단을 구분한다. 고정된 판정 기준은 결과를 맞추기 위해 낮추지 않는다.
- 완료 근거는 실행 가능한 루프, 브라우저 증거, 실패 처리, 개선 전후 결과와 재현 절차다. 검증하지 못한 기능과 실제 모델의 사용 여부를 밝힌다.
- [브라우저 워크플로](../../.github/workflows/browser.yml)에서 생성한 큰 산출물은 runs에 두고 필요한 예시만 저장소에 넣는다. 서로 다른 게임에서 동일한 빌더를 재사용하는지 검토한다.

## Actions 결과 읽기

먼저 해당 커밋의 Browser replay 작업 종료 상태와 Summary를 확인한다. 도구로 로그를 받을 때는 모델에 전달하기 전에 마지막 `REPLAY_SUMMARY ` 행만 추출하고 sha를 대조한다. 요약은 업로드 전 검사 결과다. 업로드 실패, 취소, 요약 누락과 SHA 불일치는 별도로 확인한다.

- PASS는 수집된 검사 통과, PASS_WITH_EXCEPTIONS는 건너뛰거나 실패를 예상한 검사가 있는 경우다. 변경 범위에 해당하는 예외는 별도 검증한다.
- FAIL이면 steps_incomplete와 failed에서 시작한다. 같은 테스트의 하위 실패는 묶고 목록별로 앞의 다섯 항목까지 표시한다. failed_total은 중복을 포함한 실패 기록 수다.
- [요약 도구](../../tools/ci_report.py)는 replay 아티팩트에 summary.json, tests.json, tests.log를 남긴다. 실패한 게임의 state.json 경로는 replay_issues에 있다. 문제가 있는 구간만 열고 시각적 변경은 관련 화면과 previews의 영상을 함께 검수한다.

## CI 환경 최적화

[Browser replay](../../.github/workflows/browser.yml)는 Python 다운로드 캐시와 requirements.txt 해시·OS·아키텍처에 맞춘 Chromium 바이너리 캐시를 사용한다. 캐시 적중도 합격 증거가 아니다. 매 실행마다 pip 설치, Playwright OS 의존성 설치, [Chromium WebGL2 픽셀 읽기](../../tools/ci_environment.py), ffmpeg·ffprobe 실행 및 기존 전체 replay를 유지한다. FFmpeg 두 명령이 이미 동작하면 설치를 생략하고, 없거나 실패하면 apt로 설치 후 재검사한다. 캐시 복구 비용과 다운로드 비용은 별개이므로 Chromium 캐시는 실측 후 유지 여부를 판단한다.

CI_SETUP 행과 job 단계 시간을 함께 비교한다. 캐시 적중 여부, pip/Chromium 설치 시간 및 FFmpeg 설치·재사용 여부를 기록하며, runner 환경·실행 부하가 다를 수 있어 단일 실행의 차이를 절감 효과로 확정하지 않는다.

[Docker 후보](../../ci/Dockerfile)는 Node(.nvmrc), Python 3.12, 고정 requirements, FFmpeg, Chromium과 OS 의존성을 미리 준비하고 GitHub Actions의 BuildKit 캐시를 사용한다. [독립 워크플로](../../.github/workflows/ci-environment.yml)는 환경 파일 변경 또는 수동 실행에서만 같은 SHA와 한 번 읽은 공개 기준 SHA를 사용하여 host와 Docker의 전체 replay를 비교한다. 문서 검사, WebGL2, 여섯 생성 명령, 전체 단위 시험, 미리보기, 등록된 전체 시각 대상, 전투 성능 및 브라우저 상태 검사 결과를 보존한다. [비교 도구](../../tools/ci_benchmark.py)는 시험 수, 결과 상태, 리뷰 목록, 성능 부하 및 브라우저 요약을 비교하며 화면 차이 픽셀 개수 동등 여부도 별도 출력한다. 요약 일치는 `summary_parity`로 표시하며 `parity`는 양쪽 PASS 및 픽셀 차이 개수 일치 시에만 true다. REVIEW 또는 픽셀 불일치는 차단 사유를 기록하고 비교 job 실패로 처리한다. 필수 증거 누락은 기존대로 실패한다. 픽셀 개수 일치만으로 이미지 동일성을 증명하지 않는다. Impact Lab의 head/base 가로·세로 새 페이지 반복 캡처는 `visual/index.json`의 `repro`에 RGB SHA-256, 반복 차이 수 및 렌더러 메타데이터를 기록한다. 반복 불일치는 `unstable:` REVIEW이며 환경 비교는 Impact Lab 해시 증거 누락이나 두 환경 간 해시 불일치도 실패 처리한다. 비교 job은 배포에 사용하지 않는다. REVIEW가 두 환경에서 같은 것은 배포 PASS가 아니다. 외부 레지스트리에 이미지를 게시하지 않으며 배포 권한도 없다. 기본 이미지 태그와 apt 패키지는 아직 완전 고정되지 않았다. 기존 생산 replay는 유지한다. CI_BENCHMARK_COMPARE는 checkout 이후 도구 준비 시간(캐시 복원·이미지 빌드/로드 포함)과 replay 실행 시간을 각각 비교하며 큐·checkout·아티팩트 업로드 시간은 제외한다. 수동 실행의 cold_docker 옵션으로 Docker layer cache 없는 대조를 추가한다. 결과가 일치하고 반복 측정 및 시각 증거 검토 후에만 운영 전환을 검토한다.

## 변경 영향과 화면 비교

[비교 도구](../../builder/visual.py)는 push 직전 커밋과 현재 커밋의 배포 HTML을 같은 Chromium에서 가로·세로로 촬영한다. 수동 실행은 직전 부모와 전체 대상을 비교한다. 변경된 파일과 게임별 adapter.json의 scripts, controls를 대조하고 촬영실과 타격 실험실은 별도 의존성을 따른다. 알 수 없는 게임 파일과 빌더 변경은 전체 비교한다. 문서만 바뀌면 화면 비교 대상은 비워 둔다. 기존 재생·단위 검사·미리보기는 계속 실행한다.

- 요약의 visual.targets는 영향 대상, compared는 실제 대조한 화면 수다. replay의 visual/index.json에 두 커밋과 변경 파일, 장면별 차이 픽셀 수를 남긴다.
- REVIEW이면 visual.review에 나열된 장면부터 확인한다. visual/의 PNG는 왼쪽부터 이전 화면, 현재 화면, 차이 위치(흰색)다. 신규 화면은 현재 사진만 있고 삭제는 목록에만 표시한다. 의도한 변화도 포함되므로 자동으로 오류로 판정하지 않는다. Actions 성공과 검토 완료를 구분한다.
- 기준 커밋은 직전 push이며 마지막 합격본이라는 보장은 없다. 월하검무 돌진, 실험실 접촉, 촬영실 어린이 추적, 다른 게임의 초기 화면을 비교한다. 같은 화면이어도 모션·조작감·실기기 검수는 별도다.

## 전투 성능과 반복 플레이

[측정 도구](../../tools/combat_perf.py)는 화면 비교의 기준 커밋과 현재 커밋을 같은 Node 프로세스에서 실행한다. 로컬에서는 저장소 루트에서 `python -m builder.visual` 실행 후 `python -m tools.combat_perf`로 재현한다. 깨끗한 작업 트리를 사용한다.

- [자동 플레이](../../tools/combat_bench.cjs)는 양쪽을 예열하고 시드 71로 월하검무 생존 전투를 각 6회 재생한다. 매번 같은 인스턴스를 초기화하고 원형 이동, 연속 베기, 돌진, 비검 또는 돌진 강화를 반복한다. 실행 순서는 매 회 바꾼다.
- 초기화 불일치, 진행 정지, 비정상 좌표, 처치 집계 불일치, 기존 적 수 상한 초과, 승리 실패, 같은 강화의 반복 결과 불일치는 실패다.
- 두 버전의 종료 상태·최대 적 수·틱 수가 다르면 workload_changed로 표시하고 속도 비교를 보류한다. 같은 부하에서는 tick 호출의 누적 시간(total_ms)과 느린 쪽 5% 경계(p95_us)를 따로 비교한다. 6쌍 중 4쌍 이상에서 같은 지표가 25% 이상 늘면 REVIEW다. 초기 기준이며 실패 신호와 구분한다.
- 요약의 combat.seconds는 현재 버전의 누적 게임 시간이다. replay의 combat/samples.json은 원자료, combat/result.json은 양쪽 중앙값과 쌍별 변화율의 중앙값이다. COMBAT_METRICS 행으로도 확인한다. 실기기 FPS, 발열, 메모리 누수나 장시간 터치 검증은 별도다.

## 브라우저 진단과 타격 시점

[브라우저 진단](../../tools/browser_health.py)은 어댑터가 있는 게임을 Chromium에서 시작하고 플레이한다. 가로·세로에서 보이는 버튼과 주요 HUD의 경계가 화면 밖으로 나가거나 서로 1px 넘게 겹치면 좌표와 화면을 남긴다. 의도된 겹침도 포함될 수 있다. [결함 검사](../../tests/test_browser_health.py)는 의도적으로 겹치고 잘린 버튼과 증가하는 측정값을 사용한다.

- 480×270에서 게임을 재시작하며 6프레임씩 그린다. 예열 후 24개 draw와 픽셀 읽기 시간의 중앙값·P95를 기록한다. HTML이 달라진 게임은 같은 환경에서 이전 배포본도 측정한다. 두 값 모두 기존 값의 1.5배에 2ms를 더한 기준을 넘으면 render로 표시한다. 실기기 FPS와 구분한다.
- 예열 포함 5회 가비지 수집 후 JS 힙 또는 DOM 노드가 매번 증가하면서 처음보다 2MiB 또는 50개 이상 늘면 heap 또는 nodes로 표시한다. 짧은 반복에서의 누수 의심 신호다. GPU 메모리와 장기 안정성은 미확인이다.
- 요약의 browser.review에 항목이 있으면 replay의 browser/result.json과 해당 화면을 확인한다. 기준은 초기 검토용이다. 예외·컨텍스트 유실은 검사 실패다.
- [타격 검사](../../tests/test_contact.py)는 월하검무 첫 베기의 동일 대상 피해와 이벤트, 효과를 끈 화면과의 차이가 시작된 프레임을 비교한다. Node는 Canvas 그리기 명령과 한 프레임 지연 대조군을 확인하며 Chromium은 WebGL 출력을 비교한다.

## Pages 배포 게이트

[워크플로](../../.github/workflows/browser.yml)는 기존 docs_preflight와 replay가 성공한 경우에만 pages_candidate를 실행한다. 동일 실행의 replay 아티팩트를 다시 받아 [게이트](../../tools/deploy_gate.py)에서 SHA, 필수 단계 결과, 검사 건수, 예외 및 시각·성능·브라우저 REVIEW를 확인한다. 누락과 취소, PASS_WITH_EXCEPTIONS, 미승인 REVIEW는 자동 배포에서 차단한다. 상태 자체를 PASS로 바꾸지 않는다. 기능·성능·브라우저 REVIEW는 승인 불가이며, 안정적으로 반복 재현되는 기존 시각 화면의 픽셀 변경만 다음 승인 절차의 대상이다. [합성 회귀](../../tests/test_deploy_gate.py)는 판정 조건을 검증하며 실제 배포 시험과 구분한다.

후보는 정확한 커밋의 추적 파일만 내보내 기존 Jekyll 경로로 빌드한다. 게임 HTML 일치 여부와 공개 deployed-sha.txt를 기록한다. deploy는 같은 실행의 Pages 아티팩트만 사용하고 최신 main SHA를 다시 확인한다. 배포 권한은 deploy 작업으로 제한한다. 활성화 후에는 직전 push가 아니라 공개 deployed-sha.txt에 기록된 배포 기준과 비교한다. 초기 마커가 없을 때만 확인된 기존 배포 SHA를 사용한다. 이로써 REVIEW 직후 문서만 변경해 비교를 우회하는 경우를 줄인다.

전환 절차 (GitHub Actions 전환 및 활성화 완료):

- [x] 후보 CI 성공과 아티팩트 내용을 확인한다. 기존 Pages 배포의 성공 SHA를 확인하고 Actions 저장소 변수 PAGES_INITIAL_BASE_SHA에 정확한 전체 SHA를 지정한다.
- [x] Settings → Pages에서 Source를 GitHub Actions로 변경하고 github-pages 환경은 main만 허용한다. Actions 변수 PAGES_GATE_ENABLED를 true로 설정한다. 기존 브랜치 배포가 남으면 우회가 가능하므로 전환을 확인한다.
- [x] 최초 활성화 실행은 취소로 후보·배포가 차단됐고 기존 공개 페이지가 유지됐다. [후속 CI](https://github.com/dudupunch0-sketch/ai-game-sys/actions/runs/52921538394)의 모든 job 성공과 공개 SHA·HTML 일치는 [디그다 독립 검증](../digda/2026-12-31.md#1730-kst--배포-전환-독립-확인)에서 확인했다.
- [ ] 초기 기준 변수 제거 여부를 설정에서 확인하고 아직 남아 있다면 제거한다.
- [ ] 별도 시험 환경에서 실패·취소·누락·REVIEW의 경우 기존 공개 SHA 유지, 통과 시 새 SHA 반영을 확인한다. 운영 main에 일부러 결함을 넣지 않는다. 테스트 환경과 별개로 실제 브라우저 및 페이지 검증을 기록한다.

PAGES_GATE_ENABLED가 없으면 배포 작업은 실행되지 않는다. 설정 미전환 기간에는 기존 브랜치 배포가 여전히 작동한다. 활성화 후 미승인 REVIEW가 발생하면 기존 버전을 유지한다. 브라우저 접근 불가 시 사용자 로그인과 설정 전환이 필요하다.


### 에이전트 시각 변경 검수 승인

Worker는 운영 replay가 성공한 뒤 후보의 `VISUAL_REVIEW_PACKET`과 replay PNG·관련 변경 목적을 확인한다. 정형화된 검사 PASS는 자동 배포, 화면 변경은 Worker가 실제 전후 증거와 기능 검증을 확인해 승인한다. 모호한 변경은 Neon 또는 디그다 독립 검수를 받은 후 판단하고 중요한 제품 방향 결정만 사용자에게 묻는다. 새 화면·삭제·불안정·증거 누락·성능/브라우저 REVIEW는 초기 승인 범위 밖이며 임의 예외 처리하지 않는다.

승인 기록은 [GitHub issue #2](https://github.com/dudupunch0-sketch/ai-game-sys/issues/2)에서 저장소 소유자 계정의 수정되지 않은 JSON 댓글로 남긴다. 형식은 type=DG-001 visual approval, decision=approve 또는 deny, packet=실제 로그의 JSON 객체(전체), method=worker/worker+neon/worker+digda, reason=검수 근거다. 후보 SHA, 공개 기준 SHA, run ID, summary/tests/visual index 및 각 화면의 RGB·PNG 해시를 모두 일치시킨다. 같은 패킷에 후속 deny가 있으면 차단한다. 일반 댓글·다른 계정·수정된 댓글·다른 실행의 승인은 무효다.

승인 후 같은 실행의 실패한 job만 재실행한다. 새 SHA로 우회하거나 전체 replay를 불필요하게 다시 실행하지 않는다. 게이트는 실행 시 승인 정보를 읽고 기존 필수 검증과 모든 대상의 가로·세로 증거를 다시 확인하며 배포 잠금 이후 공개 기준 SHA도 재확인한다. 기존 main 최신 SHA 검사와 Pages 권한 분리는 유지한다. CI가 외부 AI를 호출하지 않으므로 검수를 수행할 Worker/에이전트가 실행 중이어야 하며, 에이전트 미실행 상태에서는 안전하게 보류한다. 별도 환경 음성 배포 시험 및 실제 승인 배포는 원격 검증한다.
