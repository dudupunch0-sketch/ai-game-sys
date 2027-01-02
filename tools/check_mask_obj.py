"""Run after test_surface_maps with blender -b --factory-startup --python-exit-code 1 -P tools/check_mask_obj.py."""
import subprocess
from pathlib import Path

import bpy

folder = Path(__file__).resolve().parents[1]/'runs/surface-maps'
for asset in ('wood', 'rock', 'chest', 'drum'):
    path = folder/(asset+'.obj')
    lines = path.read_text(encoding='utf8').splitlines()
    uv = [tuple(map(float, line.split()[1:])) for line in lines if line.startswith('vt ')]
    indices = [int(item.split('/')[0])-1 for line in lines if line.startswith('f ') for item in line.split()[1:]]
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.wm.obj_import(filepath=str(path), forward_axis='NEGATIVE_Z', up_axis='Y')
    mesh = bpy.context.active_object.data
    assert len(mesh.vertices) == sum(line.startswith('v ') for line in lines)
    assert len(mesh.loops) == len(indices) == len(uv) == 3*len(mesh.polygons)
    assert [loop.vertex_index for loop in mesh.loops] == indices
    imported = mesh.uv_layers.active.data
    error = max(abs(imported[i].uv[k]-pair[k]) for i, pair in enumerate(uv) for k in range(2))
    assert error < 1e-6, (asset, error)
    print('MASK_OBJ', asset, len(mesh.polygons), 'triangles', error, 'max UV error')

    # Blender shares texture indices on export. Check both an untouched
    # round trip and an intentional edit with the production importer.
    for variant in ('same', 'flip'):
        if variant == 'flip':
            for corner in imported:
                corner.uv.x = 1 - corner.uv.x
        target = folder/(asset+'-'+variant+'.obj')
        bpy.ops.wm.obj_export(filepath=str(target), export_materials=False,
                              forward_axis='NEGATIVE_Z', up_axis='Y')

subprocess.run(['node', str(Path(__file__).with_name('check_uv_return.cjs')), str(folder)], check=True)
