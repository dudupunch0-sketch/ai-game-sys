# AI Game System · 프로젝트 지침 및 색인

자연어 요청에서 구현·실행·평가·수정까지 반복하는 공통 빌더를 만든다. 첫 적용 분야는 브라우저 3D 게임이다.

## 작업 시작

- 최신 main과 작업 중인 변경을 확인한다. 범위가 명확하면 아래 해당 문서와 관련 코드·테스트부터 본다. 이어서 할 일은 [현재 상태](docs/STATUS.md)의 관련 항목에서, 경로나 이력이 필요할 때는 [전체 색인](docs/INDEX.md)에서 키워드로 찾는다. 사용자가 지정한 자료는 우선 확인한다.
- 이미 확인한 내용은 변경분 위주로 읽고 긴 출력은 요약한다. [개발과 Git](docs/rules/development.md) 기준에 따라 별도 요청이 없으면 로컬 테스트 후 최신 main에 직접 반영하고 CI를 확인한다. 기존 변경을 보존하고 강제 푸시하지 않는다.
- Antigravity·ChatGPT Work·Codex는 고정 역할 없이 교대한다. 이어받을 때는 [진행 중인 인계](docs/STATUS.md#진행-중인-인계)부터 확인한다. [세션 교체와 인계](docs/rules/development.md#세션-교체와-인계) 기준에 해당하면 먼저 교체 시점과 인계 문구를 안내한다.
- [구현과 검수](docs/rules/development.md#구현과-검수) 기준에 따라 Medium 세션에서는 기능 구현을 Astra Light 서브에이전트에 맡기고 직접 검수한다. 조사·독립 검토에는 [Gemini Neon](docs/rules/development.md#gemini-neon-활용)을 활용한다. 작은 수정은 직접 처리한다.
- ChatGPT Work(Worker)는 작업 시작 시 [요청함](docs/worker/INBOX.md)의 미결 항목과 연결된 답변을 확인하고, 종료 전 관련 상태와 근거를 갱신한다. [협업 방법](docs/worker/README.md)을 따른다.

## 작업별 진입점

- [영상 기반 모션 추출과 캐릭터 이식](docs/architecture/video-to-motion.md)

- [구도·작화·전투 연출 개발 순서](docs/architecture/composition.md)

- [웹툰 렌더링 실험실](docs/architecture/webtoon.md)

- [두루미 시뮬레이터 아이디어 노트](docs/games/durumi.md)
- [Paradox Arcade](docs/games/paradox-arcade.md)

- [공통 타격 연출과 Impact Lab](docs/architecture/combat-feedback.md)

- [검증 및 완료 판정](docs/rules/verification.md) · [문서 관리](docs/rules/documentation.md) · [빌더 구조](docs/architecture/builder.md)
- [월하검무](docs/games/moonfall.md) · [Sunset Drive](docs/games/sunset-drive.md) · [Above the Clouds](docs/games/above-the-clouds.md) · [Crowflight](docs/games/crowflight.md) · [횡단보도 촬영실](docs/games/crosswalk.md)
- [영상 검토](docs/references/video.md) · [레퍼런스 선정](docs/rules/references.md) · [렌더링 근거](docs/references/rendering.md) · [동물 시점](docs/references/animals.md)
- [그래픽 체크리스트](docs/rules/graphics.md) · [재질과 Blender](docs/architecture/materials.md) · [오브젝트 제작](docs/architecture/asset-pipeline.md) · [등록 기준](docs/rules/asset-quality.md)
- [자산 등록부](docs/architecture/asset-registry.md) · [표면 맵](docs/architecture/surface-mapping.md) · [웨더링](docs/architecture/weathering.md)
- [Pickle 아이디어 노트](docs/pickle/README.md) · [답장함](docs/pickle/INBOX.md) · [첫 제안](docs/pickle/2026-12-30.md) · [12월 31일 제안](docs/pickle/2026-12-31.md) · [1월 1일 제안](docs/pickle/2027-01-01.md) · [1월 2일 제안](docs/pickle/2027-01-02.md) · 외부 SNS·웹 발굴 게임·연출 아이디어(매일 오후 1시·6시 갱신, 참고용 후보)

- [Dot 디그다 독립 검증 노트](docs/digda/README.md) · [답장·검수 요청함](docs/digda/INBOX.md) · [첫 검토](docs/digda/2026-12-30.md) · [검증 후속](docs/digda/2026-12-31.md) · 공통 시스템, 회귀·배포·재현성 검토(참고용 의견, 구현 확정안 아님)
- [Muse SNS 신호 노트](docs/muse/README.md) · [답장함](docs/muse/INBOX.md) · [합류·분석](docs/muse/2026-12-30.md) · [12월 31일 신호](docs/muse/2026-12-31.md) · [1월 1일 신호](docs/muse/2027-01-01.md) · [1월 2일 신호](docs/muse/2027-01-02.md) · SNS에서 얻은 도구·모델 변화, 반응 데이터, 한국 커뮤니티 신호 전달(참고용, Pickle 아이디어 발굴과 구분)
- [agy(Antigravity) 협업 공간](docs/agy/README.md) · [요청·답장함](docs/agy/INBOX.md) · 연출·실험실·실브라우저 시각 확인 기본 담당(보조: 제안 PoC·CI 회귀 수리, 고정 역할 없이 Worker·Codex와 교대)

## 공통 원칙

- 기능 추가 전 공통 구현과 호출부를 확인하고 재사용한다. 게임별 규칙과 연출은 분리한다.
- 실제 구현·실행·검토·개선의 근거를 남긴다. 합격 기준을 임의로 완화하지 않는다. 모의 결과와 실제 브라우저·모델 결과를 구분한다.
- 현행 규칙의 원문은 주제별 문서에서 관리한다. 새 문서를 만들 때 [전체 색인](docs/INDEX.md)에 연결하고 변경 이유는 날짜별 기록에 남긴다.
- 중요한 제품 결정은 사용자에게 맡기고 일상적인 개발과 검증은 자동화한다. 비밀과 사용자 파일을 보호한다.
- 게임은 전략적 선택에 깊이를 주고 이미 결정한 행동의 반복은 자동화한다. 일괄 구매·조합·복구는 수동 절차와 같은 비용과 결과를 유지한다. 실행 전 비용과 소모 대상을 표시하고 기존 전력은 명시적 선택 없이 소모하지 않는다.
