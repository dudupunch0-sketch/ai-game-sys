# Above the Clouds

[문서 색인](../INDEX.md) · [명세](../../examples/above-the-clouds/spec.json) · [실행 파일](../../examples/above-the-clouds/index.html) · [시점 회전](../evidence/above-the-clouds.webp)

구름층과 산 위를 안정적으로 비행한다. ← →로 선회하고 ↑ ↓로 고도, W S로 속도를 조절한다. 모바일에서는 방향 버튼과 − +를 사용한다. R 또는 ↻로 초기화한다.

[동작](../../game/scene.js), [기체](../../game/mesh.js), [구름과 카메라](../../game/world.js)에서 확장한다. 같은 입력을 재생해 상승·하강과 양방향 조향, 속도, 재시작을 확인한다. 선회 시 날개가 잘리지 않고 밝은 구름 위에서도 기체와 HUD가 읽히는지 검토한다.
