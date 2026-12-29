# AI Game System · 프로젝트 지침 및 색인

목표는 자연어 요청에서 구현·실행·평가·수정까지 반복하는 재사용 가능한 빌더다. 첫 적용 분야는 브라우저 3D 게임이다. 새 세션에서는 [현재 상태](docs/STATUS.md)와 [전체 문서 색인](docs/INDEX.md)을 읽고, 아래에서 작업에 해당하는 문서를 연다.

## 작업별 진입점

| 작업 | 기준 문서 |
| --- | --- |
| 작업 시작, 언어 선택, 직접 푸시, 실패 복구 | [개발과 Git](docs/rules/development.md) |
| SNS 영상 링크와 화면 녹화 | [영상 검토](docs/references/video.md) |
| 레퍼런스 검색, 그래픽 평가 | [선정 기준](docs/rules/references.md) · [렌더링 근거](docs/references/rendering.md) · [동물 시점 근거](docs/references/animals.md) |
| 자동 테스트와 실제 화면 검증 | [검증 및 완료 판정](docs/rules/verification.md) |
| 기획, 런타임, 수정 정책 변경 | [빌더 구조](docs/architecture/builder.md) |
| 그래픽 개선 순서와 완료 기준 | [그래픽 체크리스트](docs/rules/graphics.md) |
| 표면 재질, Blender, 전후 화면 비교 | [그래픽 제작](docs/architecture/materials.md) |
| 오브젝트 제작 순서와 검증 | [개발 체크리스트](docs/architecture/asset-pipeline.md) · [등록 기준](docs/rules/asset-quality.md) |
| 자산 검색과 재질 설계 | [등록부](docs/architecture/asset-registry.md) · [표면 맵](docs/architecture/surface-mapping.md) · [웨더링](docs/architecture/weathering.md) |
| 촬영 카메라와 안전 교육 | [횡단보도 촬영실](docs/games/crosswalk.md) |
| 게임별 구현 및 조작 | [월하검무](docs/games/moonfall.md) · [Sunset Drive](docs/games/sunset-drive.md) · [Above the Clouds](docs/games/above-the-clouds.md) · [Crowflight](docs/games/crowflight.md) |
| 규칙 추가, 결정 기록, 날짜별 검색 | [문서 관리](docs/rules/documentation.md) · [날짜별 색인](docs/INDEX.md#날짜별-기록) |

## 모든 작업에 적용

- 작업 중 [세션 교체와 인계](docs/rules/development.md#세션-교체와-인계) 기준에 해당하면 사용자가 묻기 전에 교체 시점과 인계 문구를 안내한다.

- 사용자가 달리 요청하지 않으면 PR 승인 없이 최신 main에 직접 반영한다. 기존 변경을 보존하고 강제 푸시하지 않는다. 로컬 테스트와 푸시 후 CI 확인까지 진행한다.
- 실제 구현·실행·검토·개선의 근거를 남긴다. 합격 기준을 임의로 완화하지 않는다. 모의 결과와 실제 브라우저·모델 결과를 구분한다.
- 현행 규칙의 원문은 주제별 문서에서 관리한다. 새 문서를 만들 때 [전체 색인](docs/INDEX.md)에 연결하고 변경 이유는 날짜별 기록에 남긴다.
- 중요한 제품 결정은 사용자에게 맡기고 일상적인 개발과 검증은 자동화한다. 비밀과 사용자 파일을 보호한다.
- 게임은 전략적 선택에 깊이를 주고 이미 결정한 행동의 반복은 자동화한다. 일괄 구매·조합·복구는 수동 절차와 같은 비용과 결과를 유지한다. 실행 전 비용과 소모 대상을 표시하고 기존 전력은 명시적 선택 없이 소모하지 않는다.
