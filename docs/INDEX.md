# 프로젝트 문서 색인

[프로젝트 지침](../AGENTS.md) · [현재 상태와 다음 작업](STATUS.md) · [실행 방법과 미리보기](../README.md)

[PC에서 실행](../README.md#바로-플레이) · [GitHub Pages](../README.md#github-pages) · [빌더 설치와 실행](../README.md#빌더-실행)

[Sunset Ride 승마 기획 초안](games/sunset-ride.md)

[두루미 시뮬레이터 아이디어 노트](games/durumi.md)

[Paradox Arcade](games/paradox-arcade.md) · [첫 추격 실험](history/2026/12/2026-12-30-paradox.md)

[촬영 모드와 횡단보도](games/crosswalk.md)

[구도·작화·전투 연출 개발 순서](architecture/composition.md)

[웹툰 렌더링 실험실과 개발 계획](architecture/webtoon.md)

[영상 기반 모션 추출과 캐릭터 이식](architecture/video-to-motion.md)

[공통 타격 연출과 Impact Lab](architecture/combat-feedback.md)

## 규칙과 설계

| 찾을 내용 | 원문 |
| --- | --- |
| Astra Light 위임과 Medium 선별 검수, Gemini Neon, 도구 간 인계, 토큰 사용, 세션 교체와 인계, 언어 선택, main 직접 반영, PR, 충돌, CI 실패 | [개발과 Git](rules/development.md) |
| SNS 링크, 장면과 오디오 | [영상 검토](references/video.md) |
| 스타 기준, 최신성, 라이선스, 원작 | [레퍼런스 선정](rules/references.md) |
| 기능 검사, 시각 평가, 중단 기준, 증거 | [검증 및 완료 판정](rules/verification.md) |
| 문서 추가, 폴더와 날짜, 색인 테스트 | [문서 관리](rules/documentation.md) |
| 그래픽 효과별 진행 상태 | [그래픽 체크리스트](rules/graphics.md) |
| 재질, Blender 자산, 화면 비교 | [그래픽 제작](architecture/materials.md) |
| 오브젝트 제작 순서와 검증 | [개발 체크리스트](architecture/asset-pipeline.md) · [등록 기준](rules/asset-quality.md) |
| 자산 검색과 재질 설계 | [등록부](architecture/asset-registry.md) · [표면 맵](architecture/surface-mapping.md) · [웨더링](architecture/weathering.md) |
| 목표 입력, 설정, 렌더링, 반복 수정 | [빌더 구조](architecture/builder.md) |
| 외부 SNS·웹 발굴 아이디어(매일 오후 1시·6시, 참고용) | [Pickle 아이디어 노트](pickle/README.md) · [답장함](pickle/INBOX.md) · [첫 제안](pickle/2026-12-30.md) · [12월 31일 제안](pickle/2026-12-31.md) · [1월 1일 제안](pickle/2027-01-01.md) · [1월 2일 제안](pickle/2027-01-02.md) |
| ChatGPT Work(Worker)에게 구현·검토 요청, 답변과 진행 상황 확인 | [협업 방법](worker/README.md) · [요청함](worker/INBOX.md) |
| Dot 디그다 독립 검증·반례·다른 에이전트와 검수 의견 공유 | [검증 노트](digda/README.md) · [답장함](digda/INBOX.md) · [첫 검토](digda/2026-12-30.md) · [검증 후속](digda/2026-12-31.md) |
| Muse SNS 신호 전달(도구·모델 변화, 반응 데이터, 한국 커뮤니티) | [신호 노트](muse/README.md) · [답장함](muse/INBOX.md) · [합류·분석](muse/2026-12-30.md) · [12월 31일 신호](muse/2026-12-31.md) · [1월 1일 신호](muse/2027-01-01.md) · [1월 2일 신호](muse/2027-01-02.md) |
| agy(Antigravity) 연출·실험실·실브라우저 확인·제안 PoC·CI 회귀 수리 요청과 답장 | [협업 공간](agy/README.md) · [요청·답장함](agy/INBOX.md) |

## 게임과 레퍼런스

| 대상 | 사용법과 확장 | 구현 근거 |
| --- | --- | --- |
| 전투 | [월하검무](games/moonfall.md) | [전투 재생](evidence/moonfall.json) · [3인칭](evidence/moonfall-chase.jpg) · [탑뷰](evidence/moonfall-top.jpg) |
| 자동차 | [Sunset Drive](games/sunset-drive.md) | [지형과 카메라](references/rendering.md) |
| 비행기 | [Above the Clouds](games/above-the-clouds.md) | [구름과 시점](references/rendering.md) |
| 까마귀 | [Crowflight](games/crowflight.md) | [동물 눈높이와 날갯짓](references/animals.md) |

## 실행 증거

[최신 재질 비교](../README.md#재질-비교) · [재생 결과](evidence/materials.json)

| 대상 | 브라우저 측정과 수정 기록 | 카메라 회전 |
| --- | --- | --- |
| 자동차·비행기 | [WebGL 실행 결과](evidence/webgl.json) | [해안도로](evidence/sunset-drive.webp) · [구름 위](evidence/above-the-clouds.webp) |
| 까마귀 | [기본·눈높이 설정 실행 결과](evidence/crowflight.json) · [자동 보정 전후](history/2026/12/2026-12-24-crowflight.md#검증) | [협곡](evidence/crowflight.webp) |

## 날짜별 기록

| 한국 날짜 | 주제 | 당시 결정과 결과 |
| --- | --- | --- |
| 2027-01-02 | 기획 | [Sunset Ride 승마 방향](history/2027/01/2027-01-02-sunset-ride.md) |
| 2027-01-02 | 모션 | [검 추적·접지·관성 및 물리 엔진 검토](history/2027/01/2027-01-02-motion-dynamics.md) |
| 2027-01-02 | 모션 | [양손검 내려베기 이식](history/2027/01/2027-01-02-sword-motion.md) |
| 2027-01-02 | 협업 | [에이전트 제안 선별과 재검토 조건](history/2027/01/2027-01-02-agent-ideas.md) |
| 2027-01-02 | 모션 | [팔벌려뛰기 실사 추출과 다른 체형 이식](history/2027/01/2027-01-02-motion.md) |
| 2027-01-02 | 자산 | [Blender 편집 UV 다시 가져오기](history/2027/01/2027-01-02-obj-uv.md) |
| 2027-01-02 | 자산 | [목판·바위·상자 맵과 Blender OBJ](history/2027/01/2027-01-02-surface-maps.md) · [목판](evidence/mask-wood.jpg) · [바위](evidence/mask-rock.jpg) · [상자](evidence/mask-chest.jpg) |
| 2027-01-02 | 자산 | [웨더링 PNG 재적용과 배포 증거 검사](history/2027/01/2027-01-02-weather-mask.md) · [드럼통 비교](evidence/weather-mask.jpg) |
| 2027-01-02 | 연출 | [월영 검과 손 결합 및 관절 검사](history/2027/01/2027-01-02-wolyoung-guard.md) |
| 2027-01-02 | 연출 | [월영 얼굴과 머리뼈 검증](history/2027/01/2027-01-02-wolyoung-face.md) · [회전 화면](../examples/wolyoung-face.html) |
| 2027-01-01 | 자산 | [드럼통 외부 UV와 웨더링 맵](history/2027/01/2027-01-01-atlas.md) · [격자 비교](evidence/drum-uv.jpg) |
| 2027-01-01 | 자산 | [재질 프리셋 저장과 재사용](history/2027/01/2027-01-01-presets.md) |
| 2027-01-01 | 기획 | [두루미 시뮬레이터](history/2027/01/2027-01-01-durumi.md) |
| 2027-01-01 | 자산 | [보물상자와 월하검무 금고](history/2027/01/2027-01-01-chest.md) · [조립품](evidence/chest.jpg) · [병영](evidence/chest-camp.jpg) |
| 2027-01-01 | 모션 | [영상 기반 모션 추출 우선 결정](history/2027/01/2027-01-01-video-to-motion.md) |
| 2027-01-01 | 전투 | [복싱 스미어 비교](history/2027/01/2027-01-01-boxing.md) |
| 2027-01-01 | 연출 | [단축법과 눈 가림](history/2027/01/2027-01-01-composition.md) · [흑백 연구](evidence/ink.jpg) · [세로 화면](evidence/ink-mobile.jpg) · [광원 연구](evidence/light-study.jpg) · [마스크 대조](evidence/light-study-mobile.jpg) · [Neon 얼굴](evidence/neon-light.jpg) · [드럼통 회전](evidence/toon-drum.jpg) · [월영 설정화](../examples/wolyoung.html) · [초벌 모델 생성](../tools/wolyoung_blockout.py) · [사선 원근](evidence/thrust-side.jpg) · [사선 강조](evidence/thrust-side-bold.jpg) · [정면 원근](evidence/thrust-front.jpg) · [정면 강조](evidence/thrust-front-bold.jpg) |
| 2026-12-31 | 협업 | [agy(Antigravity) 공간 개설](history/2026/12/2026-12-31-agy.md) |
| 2026-12-31 | 연출 | [구도 실험실과 단계별 개발 순서](history/2026/12/2026-12-31-composition.md) · [기준 장면](evidence/composition.jpg) · [구도 복원](evidence/composition-restore.jpg) · [앵글 비교](evidence/composition-angles.jpg) · [투시와 배치](evidence/composition-perspective.jpg) · [모바일 투시](evidence/composition-perspective-mobile.jpg) · [화각](evidence/composition-lens.jpg) · [모바일 화각](evidence/composition-lens-mobile.jpg) · [어안](evidence/composition-curves.jpg) · [파니니](evidence/composition-curves-mobile.jpg) |
| 2026-12-31 | 그래픽 | [월영의 얼굴 명암 개선](history/2026/12/2026-12-31-shading.md) · [전후 비교](evidence/webtoon-shading.jpg) |
| 2026-12-31 | 그래픽 | [Gemini 선화와 자체 채색](history/2026/12/2026-12-31-ink.md) |
| 2026-12-31 | 그래픽 | [월영 웹툰 공정 비교](history/2026/12/2026-12-31-webtoon.md) |
| 2026-12-30 | 협업 | [Muse 합류와 레포 분석](muse/2026-12-30.md) |
| 2026-12-30 | 협업 | [Worker 요청함 개설](history/2026/12/2026-12-30-worker.md) |
| 2026-12-30 | 자산 | [철제 드럼통의 원통 UV·반사·녹](history/2026/12/2026-12-30-drum.md) · [비교 화면](evidence/drum.jpg) |
| 2026-12-30 | 자산 | [목판과 바위의 이음새·반사·웨더링](history/2026/12/2026-12-30-surfaces.md) |
| 2026-12-30 | 자산 | [벽돌 벽의 UV·높이·법선·변위 비교](history/2026/12/2026-12-30-brick.md) |
| 2026-12-30 | 시스템 | [개선 순서와 검증 기록](history/2026/12/2026-12-30-system.md) |
| 2026-12-30 | 전투 | [Impact Lab 검증](history/2026/12/2026-12-30-impact.md) · [비교 화면](evidence/impact-lab.jpg) |
| 2026-12-30 | 개발 | [위임 범위·선별 검수와 도구 간 인계](history/2026/12/2026-12-30-session.md) |
| 2026-12-29 | 영상 | [SNS 접근 검증](history/2026/12/2026-12-29-video.md) |
| 2026-12-29 | 월하검무 | [연속 베기 화면](evidence/moonfall-blade.jpg) · [지도와 병력 관리·피해 판정](history/2026/12/2026-12-29-moonfall.md) · [복구](evidence/moonfall-camp.jpg) · [조합](evidence/moonfall-combo.jpg) · [경로 화면](evidence/moonfall-route.jpg) |
| 2026-12-29 | 촬영 | [카메라 경로와 컷](history/2026/12/2026-12-29-camera.md) |
| 2026-12-29 | 개발 | [구현 언어 선택 기준](history/2026/12/2026-12-29-language.md) |
| 2026-12-29 | 오브젝트 | [공통 자산 제작과 검증 순서](history/2026/12/2026-12-29-asset-proposal.md) |
| 2026-12-28 | 촬영 | [카메라와 횡단보도 검증](history/2026/12/2026-12-28-crosswalk.md) |
| 2026-12-27 | 안개 | [빛줄기와 지형 가림 검증](history/2026/12/2026-12-27-fog.md) · [측정값](evidence/fog.json) |
| 2026-12-27 | 월하검무 | [원정 경로, 군중 전투와 시점 전환](history/2026/12/2026-12-27-moonfall.md) |
| 2026-12-27 | 역광 | [야자수 잎과 까마귀 깃털의 빛 투과](history/2026/12/2026-12-27-transmission.md) |
| 2026-12-26 | 그래픽 | [공통 설정, 강물, 공간 차폐와 햇빛 그림자](history/2026/12/2026-12-26-graphics.md) |
| 2026-12-25 | 재질 개선 | [공통 셰이더와 Blender 모델](history/2026/12/2026-12-25-materials.md) |
| 2026-12-24 | 문서 정리 | [실행 안내와 기록 정리](history/2026/12/2026-12-24-docs.md) |
| 2026-12-24 | 동물 게임과 문서 | [까마귀, 사용자 설정, 색인 도입](history/2026/12/2026-12-24-crowflight.md) |
| 2026-12-24 | 렌더링 | [재질 개선과 3D 월드 전환](history/2026/12/2026-12-24-graphics.md) |
| 2026-12-24 | 개발 시작 | [자동 개선, Git 방식, 측정 오류와 복구](history/2026/12/2026-12-24-builder.md) |

현재 동작은 주제별 문서에서, 도입 이유와 시행착오는 날짜별 기록에서 찾는다.
