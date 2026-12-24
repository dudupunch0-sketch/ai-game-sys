# 현재 상태 · 2026-12-24

[프로젝트 지침](../AGENTS.md) · [문서 색인](INDEX.md) · [최근 작업](history/2026/12/2026-12-24-crowflight.md) · [최신 CI](https://github.com/dudupunch0-sketch/ai-game-sys/actions/workflows/browser.yml)

[Sunset Drive](games/sunset-drive.md), [Above the Clouds](games/above-the-clouds.md), [Crowflight](games/crowflight.md)를 같은 빌더에서 실행한다. 구현은 검증된 명세와 템플릿 기반이다. 별도의 유료 모델이나 임의 장르의 코드 생성기는 연결하지 않았다.

[브라우저 검증](https://github.com/dudupunch0-sketch/ai-game-sys/actions/runs/51531124536)에서 까마귀의 초기 크기를 자동 보정했다. [보정 전후와 시점별 평가](history/2026/12/2026-12-24-crowflight.md#검증)를 기록했다.

[렌더링](references/rendering.md)과 [동물 시점](references/animals.md) 문서에 스타 수, 변경일, 검토 코드와 적용 근거를 기록했다. [실행 증거](INDEX.md#실행-증거)에서 게임별 측정값과 카메라 회전 결과를 확인할 수 있다.

[날갯짓 검사 수정 후 브라우저 재실행](https://github.com/dudupunch0-sketch/ai-game-sys/actions/runs/51532046540)과 로컬 테스트 28개가 통과했다. 저장한 비행 설정을 다시 불러와 재생했다.

## 다음 작업

- 까마귀의 시점, 속도와 날갯짓은 설정 패널에서 먼저 조정한다. 날개 구조와 생태계 변경은 [확장 안내](games/crowflight.md#코드에서-확장할-곳)를 참고한다.
- 실제 스마트폰 성능, 장거리 연속 입력과 구름·지형 경계는 추가 검증이 필요하다.
- 이전 결정은 [날짜별 기록](INDEX.md#날짜별-기록)에서 확인한다. 새 작업을 마치면 [문서 관리 규칙](rules/documentation.md)에 따라 기록한다.
