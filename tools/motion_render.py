"""Render baked geometry using the portrait renderer's shader pair (EGL)."""
from pathlib import Path
import math
import re
import sys
import moderngl as gl
from PIL import Image


def render(folder, angle, output):
    text = (Path(__file__).resolve().parents[1]/'game/face-view.js').read_text()
    vert, frag = re.findall(r'attach\(gl\.\w+_SHADER,`([^`]+)`\)',text)
    ctx = gl.create_standalone_context(backend='egl')
    program = ctx.program(vertex_shader='#version 330\n'+vert, fragment_shader='#version 330\n'+frag)
    program['key'] = (-.55,-.61,.57)
    a = math.radians(angle)
    program['orbit'] = (math.cos(a),math.sin(a))
    program['frame'] = ({0: -95, -145: 0}.get(angle, 100),0,552,655)
    output.mkdir(exist_ok=True)
    fbo = ctx.simple_framebuffer((1536,1536),components=4)
    fbo.use()
    ctx.enable(gl.DEPTH_TEST)
    for file in sorted(folder.glob('*.bin')):
        buf = ctx.buffer(file.read_bytes())
        vao = ctx.vertex_array(program, [(buf,'3f 3f 3f','position','normal','color')])
        fbo.clear(0,0,0,0)
        ctx.enable(gl.CULL_FACE)
        ctx.cull_face = 'front'
        program['contour'] = True
        vao.render()
        ctx.disable(gl.CULL_FACE)
        program['contour'] = False
        vao.render()
        im = Image.frombytes('RGBA',fbo.size,fbo.read(components=4),'raw','RGBA',0,-1)
        im.resize((768,768),Image.Resampling.LANCZOS).save(output/(file.stem+'.png'))
        vao.release()
        buf.release()
    ctx.release()


if __name__ == '__main__':
    render(Path(sys.argv[1]),float(sys.argv[2]),Path(sys.argv[3]))
