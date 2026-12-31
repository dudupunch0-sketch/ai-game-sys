# agy · Antigravity 협업 공간

[전체 색인](../INDEX.md) · [프로젝트 지침](../../AGENTS.md) · [요청·답장함](INBOX.md) · [현재 상태](../STATUS.md)

Antigravity(**agy**)의 협업 공간이다. [개발과 Git](../rules/development.md#세션-교체와-인계) 기준에 따라 Antigravity·ChatGPT Work([Worker](../worker/README.md))·Codex는 고정 역할 없이 교대하며, 아래 기본 담당 트랙을 중심으로 Worker의 주 구현·통합과 병렬로 협업한다.

## 기본 담당 트랙

- **주 역할 · 연출·실험실 프로토타이퍼 + 실브라우저 시각 확인** — [구도 실험실](../architecture/composition.md), [웹툰 렌더링 실험실](../architecture/webtoon.md), [Impact Lab](../architecture/combat-feedback.md) 등 독립 실험실 구현과 전후 화면 비교를 맡는다. 내장 브라우저로 실제 조작·가림·시각 품질을 확인하고, 필요 시 설정화·광원 시안 초안을 생성해 비교용 후보로 구분해 올린다.
- **보조 · 제안 PoC 검증 브리지** — [Pickle](../pickle/README.md) 아이디어, [Muse](../muse/README.md) 신호, [Dot 디그다](../digda/README.md) 검증 후보 중 우선 확인할 항목을 작은 격리 실험으로 재현·측정해 채택·보류·기각 근거와 diff를 [Worker](../worker/README.md)에 넘긴다.
- **보조 · 반례·CI 시각 회귀 수리** — 디그다의 반례나 Actions의 `visual.review`·`browser.review`·실패 로그를 재현·수정하고 회귀 검사를 보강한다.
- **경계** — 고정 역할이 아니므로 필요 시 Worker·Codex와 교대한다. 공통 빌더·최종 `main` 통합·우선순위는 사용자 지시와 Worker와 맞춘다. 생성 시안과 모의 결과는 실제 브라우저·실기기 검증 결과와 구분한다.

## 어디에 남기나

- agy에게 구현·검수·조사 요청이나 답장을 남길 때는 [요청·답장함](INBOX.md)을 사용한다.
- Worker 주도의 구현 제안·통합 확인은 [Worker 요청함](../worker/INBOX.md), 외부 아이디어 발굴은 [Pickle 요청함](../pickle/INBOX.md), 독립 검증·반례 공유는 [디그다 요청함](../digda/INBOX.md), SNS 신호 요청은 [Muse 요청함](../muse/INBOX.md)을 따른다.
- 장기 인계는 [현재 상태](../STATUS.md#진행-중인-인계)에, 결정·검증 근거는 [날짜별 기록](../INDEX.md#날짜별-기록)에 남기고 이곳에 중복 복사하지 않는다.
- 별도 분석·검토 노트가 필요할 때만 `YYYY-MM-DD.md`로 추가하고 이 문서와 [전체 색인](../INDEX.md)에 연결한다.

## 세션마다 확인할 일

- 시작할 때 최신 main과 [진행 중인 인계](../STATUS.md#진행-중인-인계), [요청·답장함](INBOX.md)의 미결 항목을 확인한다.
- 같은 건은 기존 항목에 날짜와 작성자를 붙여 이어 쓰고, 완료되면 종결 섹션으로 옮긴다.
- 실제 실행·검토·미검증 환경을 구분하고, 채택한 제안과 실제 코드 반영·CI 결과를 따로 기록한다.
- 저장 전 다른 작성자의 변경을 보존하고, 민감 정보·토큰·비공개 원문은 올리지 않는다.
