"""Build the offline geometry comparison page with the existing outcrop baseline."""
import subprocess

from .assembly import ROOT


def studio():
    game = ROOT / 'game'
    # tools/assets.py emits one declaration per mesh. Leave vehicle data out.
    assets = (game / 'assets.js').read_text(encoding='utf8').splitlines()
    mesh = '\n'.join(line for line in assets if line.startswith('const basalt='))
    registry = (game / 'asset-registry.js').read_text(encoding='utf8')
    wall = (game / 'brick-wall.js').read_text(encoding='utf8')
    drum = (game / 'studio-drum.js').read_text(encoding='utf8')
    code = '\n'.join([mesh, registry, wall, drum, (game / 'studio-surfaces.js').read_text(encoding='utf8'), '''const catalog=assetRegistry(
      [...drafts,brickDraft,...surfaceDrafts,drumDraft],
      {basalt,plank:[plankMesh.vertices,plankMesh.faces],
       drum:[drumMesh.vertices,drumMesh.faces,drumMesh.uvs,drumMesh.normals]},
      {brickWall:createBrickWall})
    '''])
    subprocess.run(['node'], input=code + "catalog.select('basalt')", text=True, check=True)
    code += (game / 'materials.js').read_text(encoding='utf8')
    return (game / 'asset-studio.html').read_text(encoding='utf8').replace('/*ENGINE*/', code)


if __name__ == '__main__':
    (ROOT / 'examples/asset-studio.html').write_text(studio(), encoding='utf8')
