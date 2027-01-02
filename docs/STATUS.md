# 현재 상태 · 2027-01-02

[문서 색인](INDEX.md) · [구현과 검수](rules/development.md#구현과-검수) · [Gemini Neon](rules/development.md#gemini-neon-활용) · [세션 교체와 인계](rules/development.md#세션-교체와-인계) · [실행 방법](../README.md#바로-플레이) · [최신 CI](https://github.com/dudupunch0-sketch/ai-game-sys/actions/workflows/browser.yml)

## 진행 중인 인계

[양손검 내려베기 이식](history/2027/01/2027-01-02-sword-motion.md) · 월영 Blender 액션과 두 시점 검증 완료. 무기는 수동 표식 보간, 하체는 고정이다. 다음은 검 자동 추적과 체중 이동 검증이다.

[Video-to-Motion](architecture/video-to-motion.md) · [실사 팔벌려뛰기 추출·이식 및 재현 명령](history/2027/01/2027-01-02-motion.md). 저장한 회전으로 긴 팔·짧은 다리 캐릭터를 동기 재생했다. 다음은 잽과 복귀 수동 기준, 접지 IK와 측면 가림 검증이다. 최종 목표는 영상 기반 모션 자산 자동 생성·재사용이다. 스미어는 후순위다.

[보물상자와 월하검무 금고](history/2027/01/2027-01-01-chest.md) · fad07d4 포함 배포 완료. [운영 실행](https://github.com/dudupunch0-sketch/ai-game-sys/actions/runs/53258522815)에서 119개 시험 통과 후 Impact Lab 가로·세로 PNG와 패킷을 대조했다. [Worker 승인](https://github.com/dudupunch0-sketch/ai-game-sys/issues/2#issuecomment-8300742168) 후 실패 작업만 재실행해 배포 성공, 공개 SHA `246d67f` 일치 확인.

[구도·작화·전투 연출 계획](architecture/composition.md) · [해질녘의 검객](https://dudupunch0-sketch.github.io/ai-game-sys/examples/composition-lab.html) 기준 장면·[앵글 비교](https://dudupunch0-sketch.github.io/ai-game-sys/examples/composition-lab.html#angles)·투시선과 소실점·기울기·화면 배치를 구현하고 검증했다. [화각 비교](https://dudupunch0-sketch.github.io/ai-game-sys/examples/composition-lab.html#lens)에서 위치 고정과 거리 보정을 비교할 수 있다. [곡선 투영](https://dudupunch0-sketch.github.io/ai-game-sys/examples/composition-lab.html#curves)에서 일반 광각·어안·파니니의 용마루와 얼굴 비율을 비교한다. [단축법 실험](https://dudupunch0-sketch.github.io/ai-game-sys/examples/composition-lab.html#thrust)에서 사선·정면의 손과 칼날 강조, 눈 가림을 비교한다. [검증 기록](history/2027/01/2027-01-01-composition.md) · [흑백 연구](https://dudupunch0-sketch.github.io/ai-game-sys/examples/webtoon-lab.html#print)에서 월영의 여백·먹칠·빗금·조합·채색을 비교하고 PNG로 저장한다. [광원 연구](https://dudupunch0-sketch.github.io/ai-game-sys/examples/webtoon-light.html)에서 좌측광·정면광·우측광과 얼굴·목 마스크를 대조한다. 월영 기본 작화를 Neon 선화로 바꾸고 [입체 작화 연구](https://dudupunch0-sketch.github.io/ai-game-sys/examples/toon-lab.html)에서 드럼통 회전을 검증했다. [월영 전신 설정화](https://dudupunch0-sketch.github.io/ai-game-sys/examples/wolyoung.html)와 Blender 초벌 모델을 겹쳐 볼 수 있다. [월영 얼굴 회전](https://dudupunch0-sketch.github.io/ai-game-sys/examples/wolyoung-face.html)에서 눈매와 턱선을 광원별로 대조한다. [검과 손 결합](https://dudupunch0-sketch.github.io/ai-game-sys/examples/wolyoung-guard.html)과 [관절 회전·복원 검사](history/2027/01/2027-01-02-wolyoung-guard.md)를 마쳤다. 다음은 측후면에서 겉옷과 뒷머리의 가려진 형상을 확정한다. [결정 기록](history/2026/12/2026-12-31-composition.md)

[공통 시스템 개선](history/2026/12/2026-12-30-system.md) · 기준 1679c44. 환경 고정과 조립기 분리 검증 완료. [Actions 요약](rules/verification.md#actions-결과-읽기)에서 실패와 생략 항목을 먼저 확인한다. 동일 SHA 배포 게이트 코드 및 회귀 시험을 추가했다. Pages Source를 GitHub Actions로 전환하고 활성화 변수와 main 환경 제한을 확인했다. [최초 활성화 CI](https://github.com/dudupunch0-sketch/ai-game-sys/actions/runs/52918599001)는 설치 지연으로 취소되어 후보·배포가 차단됐고 기존 공개 사이트는 유지됐다. 후속 CI는 성공 배포했고 디그다가 공개 SHA 및 HTML 일치를 독립 확인했다. 초기 기준 변수 제거와 별도 실패·누락·REVIEW 실제 대조는 남았다. 캐시 적중 및 Docker WebGL2·78개 단위 시험 통과를 확인했다. 설치 시간 절감은 미입증이다. 동일 SHA/공개 기준 SHA의 host·Docker 전체 replay 비교 완료(91개 시험, 양쪽 REVIEW; Docker 21.4% 느리고 Impact Lab 세로 픽셀 차이 개수 불일치). Neon 중간 검토에 따라 운영 전환 보류, 비교 fail-closed 보강 후 두 CI가 Muse 노트 AGENTS 색인 누락으로 사전 차단됐다. 연결 복구 및 Impact Lab 반복 캡처·해시·렌더러 증거 추가(시각 모의 3개, 비교 9개 통과; 실제 CI 98개 및 전체 18단계 성공, Impact Lab 양쪽 REVIEW로 배포 차단). [환경 최적화](rules/verification.md#ci-환경-최적화). 운영 replay 및 배포 게이트 유지. 동일 환경 반복 캡처 8쌍 모두 일치, Host/Docker 화면 해시 불일치. 실제 비교 PNG에서 모바일 헤더 45px 이동 확인. Docker 운영 전환 보류, 사용자 반복 승인 없는 Worker 시각 검수 절차를 구현했다(동일 실행·SHA·기준·증거에 한정, 로컬 게이트 12개 통과, 실제 원격 승인/배포 대기). [전환 절차](rules/verification.md#pages-배포-게이트) [교대 기준](rules/development.md#세션-교체와-인계)

## 구현과 검증

- [Blender에서 편집한 UV](architecture/asset-pipeline.md#blender-교환)를 원래 자산으로 가져온다. 무수정 저장과 좌우 반전을 목판·바위·드럼통·상자에서 검증했다. [Neon 검수와 실험](history/2027/01/2027-01-02-obj-uv.md)
- [공통 맵 저장과 적용](architecture/asset-pipeline.md#웨더링-맵-재적용)을 목판·바위·보물상자까지 확장했다. [OBJ 내보내기](architecture/asset-pipeline.md#blender-교환)는 드럼통을 포함해 Blender에서 형상과 UV를 대조했다. [검사 기록](history/2027/01/2027-01-02-surface-maps.md)
- [드럼통 웨더링 PNG](architecture/asset-pipeline.md#웨더링-맵-재적용)를 각각 적용하고 해제한다. 최소 배율 경계 검사와 배포용 PNG 판독 수정을 로컬에서 확인했다. [개발 기록](history/2027/01/2027-01-02-weather-mask.md)
- [드럼통 UV 전개도](architecture/asset-pipeline.md#드럼통-전개도)에서 외부 JSON을 적용하고 도장 벗겨짐과 녹을 각각 PNG로 저장한다. [검사 기록](history/2027/01/2027-01-01-atlas.md)
- [재질 프리셋](architecture/asset-pipeline.md#재질-프리셋)을 제작실에서 저장하고 월하검무 금고와 입체 작화 연구에서 선택한다. [d8a4921 검사](https://github.com/dudupunch0-sketch/ai-game-sys/actions/runs/53123264219)에서 replay 성공 후 Impact Lab 가로·세로 REVIEW로 배포 보류. [개발 기록](history/2027/01/2027-01-01-presets.md)

- [보물상자](https://dudupunch0-sketch.github.io/ai-game-sys/examples/asset-studio.html#chest)의 재질·뚜껑·충돌과 [월하검무 병영 금고](games/moonfall.md#병영과-병력-관리)에 같은 모델을 사용한다. [검증 기록](history/2027/01/2027-01-01-chest.md)

- [웹툰 렌더링 실험실](architecture/webtoon.md)에서 코드 작화와 [Gemini 선화의 자체 채색](history/2026/12/2026-12-31-ink.md)을 비교한다. [얼굴 명암](history/2026/12/2026-12-31-shading.md)의 강도와 광원 방향을 독립적으로 조절할 수 있다. 회전 메시의 명암·외곽선 검증은 [통합 계획](architecture/composition.md)의 입체화 단계에 연결했다. [개발 이력](history/2026/12/2026-12-31-webtoon.md)

- [철제 드럼통](https://dudupunch0-sketch.github.io/ai-game-sys/examples/asset-studio.html#drum)에서 원통 이음새와 철 노출·녹을 비교한다. [검증 기록](history/2026/12/2026-12-30-drum.md)

- [나무판자와 바위 재질](architecture/asset-pipeline.md#표면-실험)에서 이음새·거칠기·웨더링을 비교한다. [검증 기록](history/2026/12/2026-12-30-surfaces.md)

- [벽돌 벽 표면 비교](architecture/asset-pipeline.md#표면-실험)에서 UV 격자, 높이, 법선과 변위를 확인한다. [검증 기록](history/2026/12/2026-12-30-brick.md)

- [NEON HUNGER](games/paradox-arcade.md)에서 같은 미로의 시점을 바꿔 추격과 역전을 체험한다.

- [브라우저 진단과 타격 시점](rules/verification.md#브라우저-진단과-타격-시점) · [자산 제작실 현무암 비교](architecture/asset-pipeline.md) · [검증 이력](history/2026/12/2026-12-30-system.md)

- [월하검무 전투 성능과 반복 플레이](rules/verification.md#전투-성능과-반복-플레이)에서 이전 커밋과 생존 전투 시간을 비교한다.

- [변경 영향과 화면 비교](rules/verification.md#변경-영향과-화면-비교)에서 검토할 장면과 증거 경로를 확인한다.

- [Impact Lab](architecture/combat-feedback.md)에서 타격 프리셋을 비교하고 저장하면 월하검무를 새로 열 때 적용된다. [검증](history/2026/12/2026-12-30-impact.md)
- [복싱 스미어](history/2027/01/2027-01-01-boxing.md)에서 같은 펀치의 변형 전후와 적중·가드·빗나감을 비교한다.
- [SNS 영상 검토](references/video.md)에서 공개 링크와 로컬 영상의 화면 및 오디오를 확인한다.
월하검무, 자동차, 비행기, 까마귀 예제를 한국어 키워드 또는 JSON 명세로 선택한다. 자동 보정 대상은 화면에 보이는 주인공의 폭이다. 임의 장르 생성과 외부 비전 모델 호출은 기본 실행에 포함되지 않는다.

- [횡단보도 촬영실](games/crosswalk.md)에서 시점 전환, [경로 편집](games/crosswalk.md#카메라-경로-편집)과 사진·영상 저장을 지원한다. [검증 기록](history/2026/12/2026-12-28-crosswalk.md)
- [월하검무](games/moonfall.md)는 [직접 베기와 부대 돌진](history/2026/12/2026-12-29-moonfall.md#직접-베기와-부대-돌진)을 지원한다. 대장과 군주의 예고된 특수 공격만 병사에게 피해를 준다. 병사 영구 사망과 원가 복구, 조합 및 소집을 추가했다. [병영 검증](history/2026/12/2026-12-29-moonfall.md#병영과-병력-관리) [원정 지도](history/2026/12/2026-12-29-moonfall.md)에서 목적지와 보상을 보고 이동한다. 기존 생존 모드도 유지한다. [검증과 남은 과제](history/2026/12/2026-12-27-moonfall.md)
- [기존 게임 검증](https://github.com/dudupunch0-sketch/ai-game-sys/actions/runs/52045571277)에서 기본 명세와 한국어 요청 재생, 배포 HTML 재현, 문서 검사가 통과했다. [측정 결과와 화면](INDEX.md#실행-증거)
- [Pages 배포](https://github.com/dudupunch0-sketch/ai-game-sys/actions/runs/52045570114)가 완료됐다. [공개 게임](../README.md#바로-플레이)의 기본값은 새 재질이다.

- [공통 재질과 Blender 자산](architecture/materials.md)을 적용했다. [전후 비교](../README.md#재질-비교)와 [검증 기록](history/2026/12/2026-12-25-materials.md)을 확인할 수 있다.

- [그래픽 체크리스트](rules/graphics.md)에 따라 장면 고정, 효과별 전환, 반사 해상도 자동 조절과 강·바다 평면 반사와 [얕은 강의 빛무늬](evidence/caustics.jpg)를 적용했다. [검증 기록](history/2026/12/2026-12-26-graphics.md)

- 주행과 까마귀에 [접촉부 음영과 햇빛 그림자](../README.md#접촉부-음영과-햇빛-그림자)를 적용했다. [범위와 제약](architecture/materials.md#접촉부와-햇빛)

- [잎과 깃의 빛 투과](history/2026/12/2026-12-27-transmission.md)를 주행과 까마귀에 적용했다.

- 주행과 까마귀에 [안개 속 빛줄기](history/2026/12/2026-12-27-fog.md)를 적용했다.

## 다음 작업

- [시스템 개선 계획](history/2026/12/2026-12-30-system.md)에 따라 배포 순서를 확인하고 HUD 겹침·공격 연출 시차·프레임 시간을 측정한다.

- [Blender 교환](architecture/asset-pipeline.md#blender-교환)에서 사용한 전개도와 PNG, 재질 수치를 같은 버전으로 묶고 게임에서 읽는 경로를 검토한다. 바위의 면 경계와 기기 간 전개도 차이를 확인한다.
- 자동차 후미등과 까마귀 고리의 빛 번짐을 HUD와 분리해 구현하고 비교한다.
- 실제 스마트폰에서 프레임 속도와 터치 조작을 확인하고 장시간 연속 입력을 시험한다.
- 까마귀의 선회 중 깃털 반사와 숲의 반복감을 개선한다.
- 비행 중 산과 구름이 만나는 경계의 계단 현상을 줄인다.
