"""Bake evaluated Wolyoung triangles to the existing face-view shader layout."""
from pathlib import Path
import sys
import bpy
import numpy as np

scene = bpy.context.scene
directory = Path(sys.argv[sys.argv.index('--')+1])
directory.mkdir(exist_ok=True)
deps = bpy.context.evaluated_depsgraph_get()
objects = [o for o in scene.objects if o.type == 'MESH' and not o.hide_render]
for frame in range(scene.frame_start, scene.frame_end+1):
    scene.frame_set(frame)
    batches = []
    for obj in objects:
        o = obj.evaluated_get(deps)
        mesh = o.data
        mat = np.array(o.matrix_world)
        vertices = np.empty((len(mesh.vertices),3),np.float32)
        normals = np.empty_like(vertices)
        mesh.vertices.foreach_get('co', vertices.ravel())
        mesh.vertices.foreach_get('normal', normals.ravel())
        mesh.calc_loop_triangles()
        ids = np.empty(len(mesh.loop_triangles)*3,np.int32)
        mesh.loop_triangles.foreach_get('vertices',ids)
        rgb = np.array(mesh.materials[0].diffuse_color[:3])**(1/2.2)
        points = vertices@mat[:3,:3].T + mat[:3,3]
        batches.append(np.hstack((points*500, normals@mat[:3,:3].T,
                                   np.broadcast_to(rgb,vertices.shape)))[ids])
    np.vstack(batches).astype('<f4').tofile(directory/f'{frame:03}.bin')
