# 월영 내려베기 · 검 추적과 접지, 보조 본 관성

[전체 색인](../../../INDEX.md) · [이전 실험과 원본 출처](2027-01-02-sword-motion.md) · [개발 계획](../../../architecture/video-to-motion.md) · [선정 기준](../../../rules/references.md)

## 추적과 이식

이전 실험과 같은 CC BY-SA 4.0 영상의 32~76 프레임을 사용했다. Astra Light가 [검 추적기](../../../../tools/blade_tracker.py)를 맡고 주 세션에서 평가 표식 분리, 기존 추출기와 월영 리그 통합, 렌더와 검증을 진행했다.

- 기존 표식 25개 중 양 끝을 포함한 9개로 시각 기반 3차 보간을 하고 고정 배경과의 차이로 주변 검 방향을 보정했다. 나머지 16개는 오차 계산에만 썼다. 평가 표식 값을 바꿔도 추적 결과가 유지되는지 회귀 검사한다.
- 같은 9개로 선형 보간했을 때와 비교하면 평균 손잡이 오차는 8.71 → 5.09 px, 검 각도 오차는 6.04 → 2.34°였다. 검출이 약하거나 회전이 빠른 33, 34, 56, 57, 59, 60번은 검수 대상으로 표시했다. 단일 장면 내 평가이며 새 동작의 정확도는 미확인이다.
- [골반과 보조 본](../../../../tools/motion_dynamics.py)은 발끝 대비 골반 중심 이동을 평활화한 measuredShift와 왼쪽으로 검을 뻗는 자세를 더한 shift를 따로 기록한다. 수평·수직 이동 폭은 각각 1.90·1.20 cm에서 4.02·2.26 cm로 변했다. 무게중심이나 지면 반력을 측정한 값은 아니다.
- 골반을 낮춰 다리를 늘리지 않고 양발을 고정했다. 머리와 옷자락 본의 각도는 최대 1/240초 간격으로 감쇠 스프링을 적분해 저장했다. 머리카락과 옷감의 표면 충돌은 처리하지 않는다.
- 저장한 Blender 액션을 다시 열어 45프레임을 검사했다. 최대 손잡이 오차 0.00126 mm, 검 방향 벡터 차이 0.00000205, 발바닥 높이 오차 0.00024 mm, 발 미끄러짐 0.00035 mm 이하였다. 이는 리그 목표 대비 오차다. 양쪽 시점에서 검 끝이 잘리지 않도록 반대편 카메라 중심을 수정했다.
- Neon에 전후 이미지 시트를 각각 첨부했다. 첫 검토의 무릎 굽힘과 상체 전진을 반영했다. 두 번째 검토에서 자세 개선과 반대편 왼손목 꺾임·소매 형태 문제를 확인했다. 정지 화면만으로 떨림을 판단할 수 없다. 다음은 손목 관절 범위와 몸통 간격 검사, 다른 영상에서의 추적 검증이다.

## 물리 후보

2027-01-02 GitHub API 조회값이다. 별 수는 누적값이다. README와 코드 활동을 확인했고 엔진 간 성능은 비교하지 않았다.

| 저장소 | 별 | 라이선스 | 코드 변경과 판단 |
|---|---:|---|---|
| [three-vrm](https://github.com/pixiv/three-vrm) | 2,464 | MIT | [2026-12-22 관절 변경](https://github.com/pixiv/three-vrm/commit/88bd229fbf054388c0fae9b3fb48a9c7b3f5dea8)과 [VRMSpringBoneJoint.ts](https://github.com/pixiv/three-vrm/blob/88bd229fbf054388c0fae9b3fb48a9c7b3f5dea8/packages/three-vrm-springbone/src/VRMSpringBoneJoint.ts)를 참고해 보조 본을 분리했다. 각도 적분은 자체 구현했다. |
| [JoltPhysics](https://github.com/jrouwe/JoltPhysics) | 14,085 | MIT | [2026-12-30 본체](https://github.com/jrouwe/JoltPhysics/commit/294d99a680c085d9afcd398a8e38c84854e249eb)와 [12-28 SoftBodyMotionProperties.cpp](https://github.com/jrouwe/JoltPhysics/commit/369c35c2df3f6a1043bd931245ab58ae6a245f75) 변경 확인. 충돌과 변형체 실험 후보이며 JS 바인딩은 별도 평가한다. |
| [Rapier](https://github.com/dimforge/rapier) | 6,746 | Apache-2.0 | [2026-10-06 src 변경](https://github.com/dimforge/rapier/commit/0867d42eb95de8486a8b54c266aa44184e7c3bf3). 강체 후보로 기존 rapier.js 저장소 보관 처리 이후의 배포 경로를 확인해야 한다. |
| [Bullet](https://github.com/bulletphysics/bullet4) | 15,052 | Apache-2.0 | [2027-01-02 src 변경](https://github.com/bulletphysics/bullet4/commit/8495090b623127f52f1bf1abfd77fcd4f3835c8b). v4.0.0-alpha 호환성 검증 보류. |

외부 엔진 의존성은 추가하지 않았다. 실제 충돌이 필요한 장면에서는 관통 횟수, 프레임 시간, 웹 초기 로딩 비용을 같은 입력으로 비교한다.

## 재현

이전 실험의 /tmp/base.blend, /tmp/extract, /tmp/keys.json을 준비한다. 새 영상에 직접 찍은 표식만 넣을 때는 --stride 1을 사용한다. 전달한 Wolyoung-Flow.json이 있으면 Blender 단계부터 실행할 수 있다.

```sh
python -m pip install opencv-python-headless==5.1.0.95
python tools/blade_tracker.py /tmp/extract /tmp/keys.json /tmp/tracked.json
python tools/sword_track.py /tmp/extract /tmp/tracked.json Wolyoung-Flow.json /tmp/tracked.report.json
blender -b /tmp/base.blend --python-exit-code 1 -P tools/wolyoung_motion.py -- Wolyoung-Flow.json /tmp/flow.blend
blender -b /tmp/flow.blend --python-exit-code 1 -P tools/check_sword_motion.py -- Wolyoung-Flow.json
PYTHONPATH=tests python -m unittest test_blade_tracker test_motion_dynamics test_motion_rig test_sword_track test_docs
```
