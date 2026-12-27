# 그래픽 품질 체크리스트

[전체 색인](../INDEX.md) · [재질 제작](../architecture/materials.md) · [검증 규칙](verification.md)

장면에 필요한 효과를 고른다. 체크는 해당 범위의 구현과 화면 검증을 마친 항목에만 붙인다. 근사 효과는 범위를 명시하고 목표에 도달할 때까지 열어 둔다.

## 기반과 재질

- [x] 01 Procedural Noise · 도로와 암석에 같은 시드의 결을 고정한다.
- [x] 02 Normal Mapping · 표면 기울기 맵으로 요철에 따른 조명 변화를 만든다.
- [x] 03 Roughness Map · 도장과 도로의 반사 폭을 위치별로 바꾼다.
- [x] 09 Fresnel Rim Light · 시선을 돌리면 유리와 깃털 가장자리의 빛이 달라진다.

[재질 전후 비교](../../README.md#재질-비교) · [측정 결과](../evidence/materials.json)

## 수면과 성능

[반사 전후 비교](../../README.md#그래픽-효과-비교) · [검증 기록](../history/2026/12/2026-12-26-graphics.md)

- [x] 장면 고정과 효과별 전환 · 현재 제공하는 설정을 개별 조절하고 다시 켜면 같은 화면으로 돌아온다.
- [x] 반사 품질 자동 조절 · 브라우저 프레임 간격을 표시하고 느린 구간에서 반사 해상도만 조절한다.
- [x] 07 Planar Reflection · 강과 바다에 시점에 맞춰 지형을 반사한다. 수면 아래 물체와 UI는 제외한다.
- [x] 08 Water Caustics · 까마귀의 얕은 강바닥에 움직이는 집광 무늬를 근사하고 수심에 따라 감쇠한다. [비교](../evidence/caustics.jpg) · [검사 결과](../evidence/caustics.json)
- [ ] 실기기 성능 · 같은 경로에서 효과별 프레임 시간 분포와 발열에 따른 변화를 측정한다.

## 깊이와 빛

- [x] 04 Ambient Occlusion · 주행과 까마귀의 화면 깊이로 지형과 바퀴의 접촉부를 어둡게 한다. [주행](../evidence/sunset-drive-ao.jpg) · [강둑](../evidence/crowflight-ao.jpg)
- [x] 05 Soft Directional Shadows · 주행과 까마귀의 근거리 지형 및 차량에 햇빛 방향으로 부드러운 그림자를 드리운다. [주행](../evidence/sunset-drive-shadows.jpg) · [강둑](../evidence/crowflight-shadows.jpg)
- [x] 06 Subsurface Scattering · 야자수 잎과 까마귀 깃털에 상대 두께에 따른 역광 투과를 근사한다. [확인 범위와 비교](../history/2026/12/2026-12-27-transmission.md)
- [x] 10 Volumetric Fog · 주행과 까마귀에서 근거리 지형이 가린 구간을 안개 속 직사광 계산에서 제외한다. [대조 검사](../history/2026/12/2026-12-27-fog.md)

## 후처리

- [ ] 11 Emissive Bloom · 후미등과 고리 주변에만 빛이 번진다. HUD 글자는 선명해야 한다.
- [ ] 12 ACES Filmic Tone Mapping · 선형 고휘도 장면에서 밝은 구름과 어두운 깃의 디테일을 함께 유지한다.

## 매 단계 확인

같은 시드·카메라·입력으로 효과 하나만 바꾸고 비교한다. 시뮬레이션 상태, 화면 차이, 회전과 세로 화면, WebGL 오류 및 대체 경로를 확인한다. 검증 기록은 날짜별 문서에 연결한다.
