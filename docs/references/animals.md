# 동물의 시점과 움직임

[문서 색인](../INDEX.md) · [선정 기준](../rules/references.md) · [Crowflight](../games/crowflight.md)

2026-12-24 확인. 조건에 맞는 완성형 까마귀 게임 저장소는 확인하지 못했다. 다음 두 저장소에서 개별 동작을 검토했다. 코드와 동물 에셋은 가져오지 않았다.

| 프로젝트 | 스타·라이선스 | 저장소 변경일과 검토 파일 | 적용 |
| --- | --- | --- | --- |
| [Three.js](https://github.com/mrdoob/three.js) | 122.3k · MIT | [12월 24일](https://github.com/mrdoob/three.js/commit/6f694ad364203de760f9bfe917970625eb2267ac) · [새 무리 예제](https://github.com/mrdoob/three.js/blob/6f694ad364203de760f9bfe917970625eb2267ac/examples/webgl_gpgpu_birds.html) | 위상에 따라 날개 정점을 움직이는 원리를 참고했다. 날개 안쪽과 끝깃의 지연을 다르게 구현했다. |
| [DeepMind dm_control](https://github.com/google-deepmind/dm_control) | 4.8k · Apache-2.0 | [12월 17일](https://github.com/google-deepmind/dm_control/commit/45eab8c8187dcc87cb460cceb336c6da6a363226) · [설치류 모델의 egocentric_camera](https://github.com/google-deepmind/dm_control/blob/45eab8c8187dcc87cb460cceb336c6da6a363226/dm_control/locomotion/walkers/rodent.py) | 몸체 기준 카메라를 별도 관찰 시점으로 제공하는 구조를 참고했다. 까마귀 머리 위치와 선회 기울기는 직접 설계했다. |

시점은 플레이용 근사치다. 실제 까마귀의 시야각, 색각, 비행 생체역학을 재현한 실험 모델은 아니다.
