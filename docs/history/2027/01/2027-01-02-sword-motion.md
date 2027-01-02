# 월영의 양손검 내려베기

[전체 색인](../../../INDEX.md) · [영상 기반 모션](../../../architecture/video-to-motion.md) · [기존 검과 손](2027-01-02-wolyoung-guard.md) · [골격 추출](2027-01-02-motion.md)

## 범위와 결과

[Kuroczynski의 검술 연습](https://commons.wikimedia.org/wiki/File:%22IMG_8252%22_Hand-and-a-half_sword_%28Bastard_sword%29_exercises.webm) 영상에서 발췌·크롭한 화면과 파생 동작은 [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)으로 제공한다. 영상, 모델 가중치, 동작 파일과 Blender 파일은 저장소에 올리지 않는다. 세션의 Wolyoung-Slash.json에 출처와 표식이 포함된다.

- 9.1초부터 잘라낸 고정 카메라 구간의 98프레임에서 MediaPipe Full로 관절을 추출했다. 이 중 인덱스 32~76을 사용했다. 가려지는 오른손과 검의 깊이는 불확실하다. 손잡이 위치와 화면 각도를 25곳에 직접 표시하고 나머지는 표시 시각에 따라 보간했다. 완전 자동 무기 추적은 미구현이다.
- 골격 회전을 다시 읽어 어깨, 몸통과 팔꿈치 방향에 반영했다. 양손을 모으기 위해 왼손 메시를 쥔 형태로 교체하고 손잡이를 연장했다. 양팔이 닿는 범위로 손잡이 목표를 이동한 뒤 뼈 길이를 유지하는 역운동학을 적용했다. 월영의 기존 얼굴 셰이더로 양쪽을 렌더했다. 초안에서 발끝이 뜨고 칼끝이 잘려 고정 자세 다리 보정과 구도 변경을 적용했다.
- 저장된 Blender 액션 45프레임을 다시 열어 왼손 소켓 위치 오차 최대 1.18e-6m 미만, 검 방향 단위벡터 차이 2.08e-6 미만, 신발 바닥 높이 오차 3.59e-8m 미만과 고정점 이동 0을 확인했다. 원본 동작의 정확도와는 별개다. 양쪽 렌더 모두 모든 프레임에서 화면 안에 들어왔다.
- Astra Light가 리그 초안을 작성한 후 중단되어 주 세션이 양손·접지 구현과 검수를 마쳤다. Neon 이미지 첨부는 연결이 끊겼고 재연결 뒤에도 응답이 지연됐다. 이미지 검수는 주 세션에서 진행했다. 이전 Neon의 단안 깊이와 접지 검토 의견을 참고했다.
- 검은 화면 평면을 따라 움직인다. 고정 하체와 제한된 고개 회전은 시범용이다. 무기와 머리의 입체 간섭, 손목 관절 범위, 손가락별 접촉, 체중 이동과 다른 장면의 자동 추적은 추가 검증이 필요하다. 연출과 게임 판정은 연결하지 않았다.

## 재현

저장소 루트에서 Blender 4.3.2와 전달한 Wolyoung-Slash.json을 사용한다. 첫 명령은 새 경로가 필요하다. 비교용 렌더에는 EGL과 Python moderngl 5.13.0, Pillow가 필요하다.

```sh
blender -b --python-exit-code 1 -P tools/wolyoung_blockout.py -- /tmp/base.blend
blender -b /tmp/base.blend --python-exit-code 1 -P tools/wolyoung_motion.py -- Wolyoung-Slash.json /tmp/slash.blend
blender -b /tmp/slash.blend --python-exit-code 1 -P tools/check_sword_motion.py -- Wolyoung-Slash.json
blender -b /tmp/slash.blend --python-exit-code 1 -P tools/motion_mesh.py -- /tmp/triangles
python tools/motion_render.py /tmp/triangles 0 /tmp/side
python tools/motion_render.py /tmp/triangles -145 /tmp/other
python -m unittest discover -s tests -p test_sword_track.py
```

원본부터 재구성할 때는 아래 순서로 실행한다. 새 영상에는 표식을 새로 지정한다. 각 행은 프레임 번호, 손잡이 중심 x와 y 픽셀, 화면 오른쪽을 기준으로 반시계 방향으로 잰 연속 각도다. 프레임 번호는 0부터 센다. 현재 구현은 일정한 프레임 속도로 촬영한 직립 측면 동작에 맞췄다.

```sh
ffmpeg -ss 9.1 -i source.webm -t 3.3 -an -vf 'crop=864:1152:80:384,scale=504:672' -c:v libx264 -crf 14 -vsync 0 /tmp/strike.mp4
python -c "import json; c=json.load(open('Wolyoung-Slash.json')); json.dump(c['keys'],open('/tmp/keys.json','w')); print(c['credit'])" > /tmp/credit.txt
python tools/video_motion.py /tmp/strike.mp4 /tmp/extract --seconds 3.3 --credit "$(cat /tmp/credit.txt)"
python tools/sword_track.py /tmp/extract /tmp/keys.json /tmp/retarget.json
```
