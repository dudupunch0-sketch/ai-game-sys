# 월영 · 검과 손 결합

[전체 색인](../../../INDEX.md) · [이전 얼굴 작업](2027-01-02-wolyoung-face.md) · [회전 화면](../../../../examples/wolyoung-guard.html)

기준 aeb6351. 오른손에 직검을 쥐고 왼손은 편 자세를 시안으로 정했다. [손가락](../../../../tools/wolyoung_grip.py)은 각 손가락의 연속 메시를 관절 세 곳에 가중치로 연결한다. [검](../../../../tools/wolyoung_sword.py)은 기존 단면 생성기를 사용하고 hand.R 아래 weapon.R을 따라간다. 칼날의 밝고 어두운 면은 고정 색이다. 얼굴의 삼각형 내보내기와 WebGL 외곽선·셀 명암·시점 조작을 재사용한다.

## 재현과 검사

저장소 루트에서 Blender 4.3.2로 실행한다. 출력 blend 경로는 비어 있어야 한다. 첫 명령은 game/guard-mesh.js도 갱신한다.

```sh
blender -b --python-exit-code 1 -P tools/wolyoung_blockout.py -- /tmp/Wolyoung-Guard.blend --guard
blender -b /tmp/Wolyoung-Guard.blend --python-exit-code 1 -P tools/check_wolyoung_grip.py
REQUIRE_WEBGL=1 PYTHONPATH=tests python -m unittest test_webtoon.Webtoon.test_guard_orbit
```

- 첫 장착 때 칼끝 방향이 뒤집혀 로컬 변환을 수정했다. 손가락과 손잡이 사이 간격을 줄였다. 저장 후 다시 열어 양손 관절 30개를 각각 양방향으로 굽히고 복원했다. 오른쪽 팔뚝·손목 회전 중 검 전체의 손 기준 정점 오차는 0.00001 Blender 단위 미만이었다. 기존 --portrait 재생성 결과는 이전 파일과 동일했다.
- Chromium WebGL에서 확대 범위 전환, 후면, 초기화, 오류와 320·390·1150px 폭을 검사했다. 같은 광원과 포즈로 [정면](../../../evidence/guard.png)과 [엄지 쪽](../../../evidence/grip.png)을 캡처했다. 정면은 눈과 칼끝이 분리되지만 손 확대 후 후면으로 돌리면 소매가 가린다.
- 브라우저는 정지 자세다. 손목과 손바닥의 연속 피부, 관절 전 범위의 충돌 방지, 실기기 성능은 미검증이다. 다음은 측후면에서 겉옷과 뒷머리의 가려진 형상을 확정하는 작업이다.
