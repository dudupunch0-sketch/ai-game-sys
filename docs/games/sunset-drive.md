# Sunset Drive

[문서 색인](../INDEX.md) · [명세](../../examples/sunset-drive/spec.json) · [실행 파일](../../examples/sunset-drive/index.html) · [시점 회전](../evidence/sunset-drive.webp)

목표는 석양의 굽은 해안도로를 달리며 차로와 속도를 조절하는 것이다. ← →로 조향하고 ↑ ↓로 가감속한다. 가드레일에 닿으면 감속과 반동이 생긴다. R로 초기화한다. 모바일은 방향 버튼과 ↻를 사용한다.

[동작](../../game/scene.js)에서 조향·충돌을, [차량](../../game/mesh.js)에서 차체와 바퀴를, [월드](../../game/world.js)에서 도로와 카메라를 바꾼다. 고정 시드에서 바다 반사광과 도로 깊이, 차체 윤곽, 충돌 뒤 복귀와 초기화를 확인한다.
