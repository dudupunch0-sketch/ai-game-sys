"""Wolyoung's sword in hand-local sheet coordinates."""


def build_sword(volume, colors):
    for label, rgb in [('Moon silver', 'e1f2fa'), ('Blue steel', '7391af')]:
        if label not in colors:
            mat = colors['ivory'].copy()
            mat.name = label
            mat.diffuse_color = [pow(c / 255, 2.2) for c in bytes.fromhex(rgb)] + [1]
            mat.metallic = .78
            mat.roughness = .25
            colors[label] = mat

    def part(name, color, rings):
        return volume('Sword ' + name, 'weapon.R', color, rings)

    def axial(name, color, profile):
        return part(name, color, [(y, 0, 0, w, h) for y, w, h in profile])

    # Preserve the generator's coordinate transform. Straighten the arcs
    # between cardinal vertices to make flat bevels and a crisp spine.
    def facet(obj):
        mesh = obj.data
        for start in range(0, len(mesh.vertices), 16):
            for i in range(0, 16, 4):
                a = mesh.vertices[start + i].co
                b = mesh.vertices[start + (i + 4) % 16].co
                for j in range(1, 4):
                    mesh.vertices[start + i + j].co = a.lerp(b, j / 4)
        mesh.update()

    blade = [(-470, .06, .03), (-440, 7, 1.9), (-105, 11, 3),
             (-75, 12, 3.3), (-50, 12, 3.3)]
    facet(axial('blade', 'Moon silver', blade))
    # A second diamond under the left bevel leaves a narrow silver edge.
    facet(part('shadow bevel', 'Blue steel',
               [(y, -.43*w, 0, .49*w, .68*h) for y, w, h in blade[1:]]))
    for side, suffix in [(-1, 'front'), (1, 'back')]:
        facet(part('filigree ' + suffix, 'gold',
                   [(y, 0, side*d, w, h) for y, d, w, h in
                    [(-339, 2.18, .07, .1), (-105, 2.94, .65, .32),
                     (-90, 3.08, 2, .68), (-80, 3.22, .3, .25)]]))

    axial('grip', 'leather', [(-37, 8.1, 8.1), (58, 8.1, 8.1)])
    for i, y in enumerate([-35, -30, 28, 34, 40, 46, 52, 57]):
        axial('binding %02d' % i, 'gold' if i in (0, 7) else 'red',
              [(y-1.8, 8.05, 8.05), (y, 8.7, 8.7), (y+1.8, 8.05, 8.05)])

    axial('collar', 'gold', [(-78, 12.3, 4), (-58, 14, 6), (-48, 13, 8)])
    axial('guard', 'gold', [(-51, 19, 8), (-46, 35, 9),
                            (-42, 30, 9), (-36, 10, 8)])
    for s, suffix in [(-1, 'left'), (1, 'right')]:
        for color, scale in [('gold', 1), ('red', .64)]:
            part('wing ' + suffix + ' ' + color, color,
                 [(y, s*x, 0, w*scale, h*(1.2 if color == 'red' else 1))
                  for y, x, w, h in [(-64, 37, .4, .5), (-52, 31, 7, 5),
                                     (-46, 23, 12, 7), (-40, 17, 8, 6)]])
    for name, y, width in [('seal', -46, 14), ('pommel', 66, 10)]:
        for color, radius, depth in [('gold', width, 11), ('red', width*.72, 13)]:
            facet(axial(name + ' ' + color, color,
                        [(y-radius, .5, 3), (y, radius, depth), (y+radius, .5, 3)]))
