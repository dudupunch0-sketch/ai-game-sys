# 웹툰 렌더링 실험실

[열기](https://dudupunch0-sketch.github.io/ai-game-sys/examples/webtoon-lab.html) · [전체 색인](../INDEX.md) · [개발 이력](../history/2026/12/2026-12-31-webtoon.md)

목표는 같은 캐릭터를 게임과 세로 컷에서 일관되게 표현하는 것이다. 사용자 제공 사례에서 콘티의 구도, 선화 때 결정한 명암, 배경의 정보량 조절, 검기의 앞뒤 배치와 식자 순서를 참고했다. 원본 이미지는 배포하지 않는다.

## 개발 순서

전체 진행 순서는 [구도·작화·전투 연출 계획](composition.md)을 따른다. 여기서는 웹툰 작화와 자산별 세부 검사를 관리한다.

### 광원 연구

[광원 연구](https://dudupunch0-sketch.github.io/ai-game-sys/examples/webtoon-light.html) · [Neon 기본 화면](../evidence/neon-light.jpg) · [코드 작화 비교](../evidence/light-study.jpg) · [세로 화면](../evidence/light-study-mobile.jpg)

- 화면 기준 좌측광·정면광·우측광을 한 줄로 본다. **얼굴 확대**를 끄면 검까지 확인할 수 있다.
- 그림을 누른 뒤 경계를 밀어 왼쪽 기존 명암과 오른쪽 새 명암을 비교한다. **영역 확인**에서는 기본 그림자, 짙은 그림자, 반사광을 서로 다른 색으로 표시한다. 오른쪽 원본 PNG는 전체 그림을 저장한다.
- [Neon 선화](../../game/ink-portrait.js)가 기본이다. [코드 작화](../../game/swordswoman.js)의 채색 단계에서 `lightStudy`를 `cel` 또는 `mask`로 지정한다. 광원 값은 −1, 0, 1이다. [비교 화면](../../game/light-study.js)은 이 세 값만 사용한다. 중간 각도나 다른 자세에 대한 자동 보간은 검증하지 않았다. 흑백 연구는 빗금 분리가 가능한 코드 작화를 유지한다.

### 흑백 연구

[흑백 연구](https://dudupunch0-sketch.github.io/ai-game-sys/examples/webtoon-lab.html#print) · [가로](../evidence/ink.jpg) · [세로](../evidence/ink-mobile.jpg)

- 썸네일로 오른쪽 그림을 고르고 **비교 기준**에서 왼쪽 그림을 선택한다. 그림을 드래그하거나 방향키로 경계를 움직인다.
- **여백**에서 눈과 검의 위치를 익힌 뒤 **먹칠**로 큰 덩어리를 보고, **빗금**에서 앞머리의 결, 턱선과 옷깃을 따라가는 방향을 확인한다. **조합**은 검은 면 사이의 흰 틈을 남긴다. **채색**은 같은 인물의 고정 광원 비교용이다.
- 현재 공정 PNG에는 오른쪽 그림만, 비교표 PNG에는 모든 표현이 들어간다. 둘 다 비교선을 제외한다.
- [표현 선택과 비교표](../../game/print-study.js)는 [공통 합성기](../../game/webtoon.js)를 사용한다. 다른 선화에 적용할 때 [월영](../../game/swordswoman.js)의 부위별 마스크와 곡선은 해당 선화에 맞게 다시 지정한다.

### 공정 비교

- [x] [얼굴의 부위별 그림자](../history/2026/12/2026-12-31-shading.md)를 양쪽 작화에 적용하고 광원 방향과 강도를 따로 조절한다.

- [x] [Gemini 선화](https://dudupunch0-sketch.github.io/ai-game-sys/examples/webtoon-lab.html#gemini)에 수작업 영역 마스크를 적용하고 코드 작화와 비교한다. [비교 결과](../history/2026/12/2026-12-31-ink.md)

- [x] 오리지널 검사 한 장면을 고정해 선화, 명암, 채색, 배경, 보정을 비교하고 PNG로 저장한다.
- [x] 빗금과 역광을 분리하고 광원 방향을 바꿔 얼굴과 실루엣을 확인한다.
- [x] [드럼통 프리셋](asset-pipeline.md#재질-프리셋)을 양쪽에 적용한다. 카툰에서는 국소 거칠기가 광택 폭과 강도를 정하고 노출된 철은 금속성에 따라 더 밝아진다.
- [x] [입체 작화 연구](https://dudupunch0-sketch.github.io/ai-game-sys/examples/toon-lab.html)에서 [재질 제작실](asset-pipeline.md)의 드럼통을 끌거나 자동 회전한다. 단계형 명암을 켜면 외곽선, 테두리 빛과 빗금을 따로 바꿀 수 있다. [화면 비교](../evidence/toon-drum.jpg)

### 캐릭터와 입체화

- [x] [월영 전신 설정화](https://dudupunch0-sketch.github.io/ai-game-sys/examples/wolyoung.html)에서 기준선을 켜고 정면·오른쪽·후면의 설정화와 Blender 초안을 겹친다. [제작 기록과 재생성 방법](../history/2027/01/2027-01-01-composition.md#월영-전신-설정화)
- [x] [월영 얼굴 회전](https://dudupunch0-sketch.github.io/ai-game-sys/examples/wolyoung-face.html)에서 원화와 입체 얼굴을 비교한다. [Blender 재생성과 검증](../history/2027/01/2027-01-02-wolyoung-face.md)
- [x] [검과 손 결합](https://dudupunch0-sketch.github.io/ai-game-sys/examples/wolyoung-guard.html)에서 상체·손·전신을 회전한다. [생성과 관절 검사](../history/2027/01/2027-01-02-wolyoung-guard.md)
- [ ] 겉옷과 뒷머리의 가려진 부분을 확정한다.
- [ ] 레이어 캐릭터와 리깅한 메시를 같은 시점에서 비교하고 자유 시점에 필요한 형상을 선택한다.
- [ ] UV와 법선을 공유하며 얼굴 그림자 마스크, 머리 결, 천, 금속 반사를 분리한다. 눈과 손의 변형, 회전 시 이음새를 확인하고 자산 등록부에 연결한다.

### 전투와 촬영

- [ ] [Impact Lab](combat-feedback.md)의 접촉 시간에 맞춰 붓 자국 형태의 검기, 잔광, 입자, 집중선과 배경 단순화를 순차 적용한다.
- [ ] 마무리 공격에서만 컷 경계를 넘는 검과 손을 실험한다. 촬영 경로와 정지 포즈를 재사용하고 말풍선과 효과음 글자를 별도 레이어로 내보낸다.

### 실제 게임 검증

- [ ] [월하검무](../games/moonfall.md)에서 같은 입력의 기존 화면과 비교한다. 위험 표시, 판정, 동작 줄이기 설정을 유지한다.
- [ ] 모바일 실기기 프레임 시간, 시점별 떨림, Neon 독립 검수, Actions 회귀 결과를 기록하고 재사용 가능한 스타일 프리셋을 정리한다.
