# 지형과 카메라 참고 자료

[문서 색인](../INDEX.md) · [선정 기준](../rules/references.md) · [조사 이력](../history/2026/12/2026-12-24-graphics.md)

2026-12-24 확인. 아래 날짜는 저장소 코드 변경일의 한국 시간이다.

| 프로젝트 | 스타·라이선스 | 근거와 적용 |
| --- | --- | --- |
| Three.js | 122.3k · MIT | [12월 24일](https://github.com/mrdoob/three.js/commit/6f694ad364203de760f9bfe917970625eb2267ac) · [지형](https://github.com/mrdoob/three.js/blob/6f694ad364203de760f9bfe917970625eb2267ac/examples/webgl_geometry_terrain.html)과 [구름](https://github.com/mrdoob/three.js/blob/6f694ad364203de760f9bfe917970625eb2267ac/examples/webgl_volume_cloud.html)의 원근 투영과 밀도 적분 참고 |
| Babylon.js | 26.8k · Apache-2.0 | [12월 24일](https://github.com/BabylonJS/Babylon.js/commit/3f3262ca201f1dbf01a1dd8a3b8e5faf82d9dece) · [추적 카메라](https://github.com/BabylonJS/Babylon.js/blob/3f3262ca201f1dbf01a1dd8a3b8e5faf82d9dece/packages/dev/core/src/Cameras/followCamera.pure.ts)의 회전 반경과 지연 추적 참고 |

[현재 렌더러](../../game/world.js)는 직접 작성한 코드로 동작한다. 두 엔진이나 외부 모델을 배포 파일에 포함하지 않는다.

## 재질 구현

2026-12-25에 위 Three.js 커밋의 [법선 맵 처리](https://github.com/mrdoob/three.js/blob/6f694ad364203de760f9bfe917970625eb2267ac/src/renderers/shaders/ShaderChunk/normal_fragment_maps.glsl.js)와 [물리 재질 조명](https://github.com/mrdoob/three.js/blob/6f694ad364203de760f9bfe917970625eb2267ac/src/renderers/shaders/ShaderChunk/lights_physical_pars_fragment.glsl.js)을 검토했다. 법선 기울기 복원과 재질별 거칠기 개념을 참고했다. [공통 재질](../architecture/materials.md)은 기존 셰이더에 맞춰 직접 구현했다.

## 수면 반사

2026-12-26에 위 Three.js 버전의 [Reflector.js](https://github.com/mrdoob/three.js/blob/6f694ad364203de760f9bfe917970625eb2267ac/examples/jsm/objects/Reflector.js)를 검토했다. 별도 렌더 타깃과 수면 기준 클리핑 원리를 참고했다. [공통 렌더러](../../game/world.js)는 수평 수면에 맞춰 정점을 반사하고 물 아래 조각을 제외한다. 외부 코드를 포함하지 않는다.

## 강물의 움직임

2026-12-26에 위 Three.js 커밋의 [Water.js](https://github.com/mrdoob/three.js/blob/6f694ad364203de760f9bfe917970625eb2267ac/examples/jsm/objects/Water.js)를 검토했다. 시간에 따라 다른 방향으로 움직이는 파형을 합성하는 원리를 참고했다. [강둑 보간과 빛무늬](../../game/crow.js)는 이 프로젝트의 강 지형에 맞게 작성했다.

## 공간 차폐와 햇빛 그림자

2026-12-26에 위 Three.js 버전의 [GTAONode](https://github.com/mrdoob/three.js/blob/6f694ad364203de760f9bfe917970625eb2267ac/examples/jsm/tsl/display/GTAONode.js)에서 주변 깊이의 반경과 거리 감쇠를, [그림자 셰이더](https://github.com/mrdoob/three.js/blob/6f694ad364203de760f9bfe917970625eb2267ac/src/renderers/shaders/ShaderChunk/shadowmap_pars_fragment.glsl.js)에서 깊이 비교 필터를 검토했다. [자체 구현](../../game/lighting.js)은 화면 공간의 근접 샘플과 직교 그림자 지도를 사용한다.

## 얇은 표면의 역광

2026-12-27에 같은 Three.js 버전의 [MeshSSSNodeMaterial](https://github.com/mrdoob/three.js/blob/6f694ad364203de760f9bfe917970625eb2267ac/src/materials/nodes/MeshSSSNodeMaterial.js)에서 시선, 광원 방향, 법선으로 산란광을 조절하는 부분을 검토했다. [이 프로젝트](../architecture/materials.md#잎과-깃의-빛-투과)는 깃대와 잎맥에 부여한 상대 두께에 따라 색상별 감쇠를 계산한다.

## 안개 속 빛줄기

2026-12-27에 위 Three.js 버전의 [VolumeNodeMaterial](https://github.com/mrdoob/three.js/blob/6f694ad364203de760f9bfe917970625eb2267ac/src/materials/nodes/VolumeNodeMaterial.js)과 [VolumetricLightingModel](https://github.com/mrdoob/three.js/blob/6f694ad364203de760f9bfe917970625eb2267ac/src/nodes/functions/VolumetricLightingModel.js)을 검토했다. 장면 깊이에서 적분을 멈추고 광선 경로에서 그림자를 검사하는 원리를 참고했다. [공통 셰이더](../../game/lighting.js)는 각 표면까지의 거리와 기존 햇빛 지도를 사용한다.
