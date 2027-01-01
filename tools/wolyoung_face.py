"""Face surfaces in turnaround sheet coordinates, with ordered ink layers."""
from math import cos, sin, pi, exp, sqrt
import bpy
from mathutils import Matrix


def build_face(parts, rig, point, colors):
    for key, code in dict(line='251928', brow='362339', white='fff9ef', lip='c26965',
                          iris='ae5225', amber='f7aa4c', shine='ffffff', ear='dd9381',
                          strand='403253', glint='766188', rose='ffe2bc').items():
        mat = bpy.data.materials.new(key)
        mat.diffuse_color = [(int(code[i:i+2],16)/255)**2.2 for i in (0,2,4)]+[1]
        colors[key] = mat

    def mesh(name, color, verts, faces):
        data = bpy.data.meshes.new(name)
        data.from_pydata([point(x,y,d) for x,y,d in verts], [], faces)
        data.update()
        for poly in data.polygons:
            poly.use_smooth = True
        obj = bpy.data.objects.new(name,data)
        parts.objects.link(obj)
        data.materials.append(colors[color])
        obj.parent, obj.parent_type, obj.parent_bone = rig, 'BONE', 'head'
        bone = rig.data.bones['head']
        obj.matrix_parent_inverse = (bone.matrix_local @ Matrix.Translation((0,bone.length,0))).inverted()

    def loft(name,color,rows,closed=True):
        n = len(rows[0])
        faces = []
        for k in range(len(rows)-1):
            for j in range(n if closed else n-1):
                a,b = k*n+j,k*n+(j+1)%n
                faces.append((a,a+n,b+n,b))
        if closed:
            faces += [tuple(range(n)),tuple(reversed(range((len(rows)-1)*n,len(rows)*n)))]
        mesh(name,color,[v for row in rows for v in row],faces)

    def ellipse(name,color,x,y,d,w,h,r,n=16):
        rows = []
        for j in range(11):
            t = (j/10-.5)*3.12
            rows.append([(x+w*cos(t)*cos(i*2*pi/n),y+h*sin(t),d+r*cos(t)*sin(i*2*pi/n)) for i in range(n)])
        loft(name,color,rows)

    # Half-width, forehead-to-chin contour depth and occipital depth.
    profile = [(58,19,-24,30),(70,38,-43,44),(86,46,-53,51),(99,49,-57,53),
               (111,49,-58,52),(121,48,-56,49),(132,46,-55,43),(141,43,-54,34),
               (151,39,-55,22),(159,33,-54,12),(166,25,-52,2),(174,14,-48,-17),
               (178,7,-46,-29),(180,2,-43,-37)]

    def sample(keys,t):
        for a,b in zip(keys,keys[1:]):
            if t<=b[0]:
                u = max(0,(t-a[0])/(b[0]-a[0]))
                return tuple(v+(w-v)*u for v,w in zip(a[1:],b[1:]))
        return keys[-1][1:]

    def plane(x,y):
        w,f,b = sample(profile,y)
        z = max(0,1-(x/w)**2)
        depth = (f+b)/2 - (b-f)/2*z**.39
        bridge = sample([(110,0),(124,3),(138,7),(143,10),(145,10),(149,3),(151,0)],y)[0]
        return (depth-bridge*exp(-(x/5.3)**2)
                -2.2*exp(-((abs(x)-23)/13)**2-((y-138)/9)**2)
                -0.65*exp(-(x/12)**2-((y-159)/3)**2))

    rows = []
    for y in range(58,181,2):
        w,f,b = sample(profile,y)
        row = []
        for i in range(96):
            a = i*pi/48
            x = w*sin(a)
            d = plane(x,y) if cos(a)>=0 else (f+b)/2-(b-f)/2*cos(a)
            row.append((x,y,d))
        rows.append(row)
    loft('Face', 'skin', rows)

    def ribbon(name,color,keys,offset,sign=1,steps=32):
        rows = []
        for i in range(steps+1):
            x = keys[0][0]+(keys[-1][0]-keys[0][0])*i/steps
            upper,lower = sample(keys,x)
            row = []
            for j in range(5):
                y = upper+(lower-upper)*j/4
                row.append((x*sign,y,plane(x,y)-offset))
            rows.append(row[::-1] if sign>0 else row)
        loft(name,color,rows,False)

    for sign,side in [(1,'.L'),(-1,'.R')]:
        ellipse('Ear'+side,'skin',47*sign,130,-1,7,13,7)
        ellipse('Ear hollow'+side,'ear',50*sign,130,-4,4.4,8,4.8)
        ellipse('Ear fold'+side,'skin',51*sign,133,-6,3.1,4,3)
        ribbon('Brow'+side,'brow',[(6,115,115.3),(10,114,117),(24,108,111.5),(31,106,108.5),(39,107,107.2)],.65,sign)
        ribbon('Fold'+side,'ear',[(9,124,124.1),(19,118,119),(30,115,115.8),(36,115,115.1)],.7,sign)
        eye=[(9,129,129.1),(14,125,130),(20,122,131),(26,121,130.6),(32,120,127),(37,119,119.1)]
        ribbon('Sclera'+side,'white',eye,.7,sign)
        for name,color,cx,cy,r,offset in [('Iris rim','line',22,124.3,6.65,1.05),
                                          ('Iris','iris',22,124.3,5.8,1.28),
                                          ('Amber','amber',22,126.4,4.1,1.51),
                                          ('Pupil','line',22,123.9,3.25,1.74),
                                          ('Catchlight','shine',22-2.6*sign,124,1.35,2.0)]:
            keys = []
            for i in range(25):
                x = cx+r*(i/12-1)
                dy = sqrt(max(0,r*r-(x-cx)**2))
                top,bot = sample(eye,x)
                keys.append((x,max(top,cy-dy),min(bot,cy+dy)))
            ribbon(name+side,color,keys,offset,sign,24)
        ribbon('Lash'+side,'line',[(8,130,130.1),(14,124,125.7),(20,120.4,123),(26,119,122),
                                  (33,117.8,121),(38,116,119),(41,114,114.1)],2.24,sign)
        ribbon('Lower lid'+side,'line',[(11,129,129.2),(20,130.6,131.4),(26,130,131),(32,126,127.4),(37,119,121)],1.94,sign)
        ribbon('Nostril'+side,'lip',[(2,148,148.1),(4,147,147.8),(6,147.6,147.7)],.6,sign)
    ribbon('Lower lip','lip',[(-9,161,161.2),(-2,160,162.8),(5,160,162),(10,159,159.2)],.5)
    ribbon('Smile','line',[(-14,158,158.1),(-12,158,159.5),(-4,159.5,160.6),(0,159,160.4),
                           (5,159,160.2),(12,157.5,159),(15,155.6,156.2)],.52)
    ellipse('Bun silk','hair',0,35,37,31,21,32,32)
    ellipse('Crown silk','hair',0,81,8,54,36,62,40)
    ellipse('Side sweep','hair',0,102,11,52,28,55,36)
    ellipse('Nape','hair',0,95,41,49,52,39,28)
    for sign,side in [(1,'.L'),(-1,'.R')]:
        def lock(name,color,keys):
            rows = []
            for y in range(keys[0][0],keys[-1][0]+1,2):
                x,d,w,h = sample(keys,y)
                rows.append([(x*sign+w*cos(i*pi/7),y,d+h*sin(i*pi/7)) for i in range(14)])
            loft(name+side,color,rows)
        lock('Temple','hair',[(64,32,-19,12,19),(84,40,-28,15,27),(108,48,-22,9,32),
                             (122,48,-20,5,14),(144,43,-24,3,6),(160,36,-33,.2,.3)])
        lock('Forelock','strand',[(66,15,-38,2,3),(74,17,-47,14,12),(84,22,-51,19,14),
                                 (94,34,-51,15,11),(106,43,-44,10,10),(120,53,-27,5,4),(136,58,-17,.2,.3)])
        lock('Part','hair',[(72,10,-55,2,2),(80,9,-59,10,7),(89,4,-59,5,6),(96,0,-59,.2,.4)])
        lock('Silk light','glint',[(74,21,-58,.3,.4),(80,26,-63,4,2),(88,34,-63,2,1),(96,41,-60,.2,.2)])
        lock('Fine curl','hair',[(80,30,-49,1,1),(96,51,-46,1.8,2),(114,65,-37,1.3,2),
                                 (124,66,-30,.9,1.1),(134,63,-22,.15,.2)])
        lock('Cheek curl','hair',[(104,46,-24,3,5),(126,46,-24,2.6,4),(150,43,-27,2.7,3),
                                  (175,49,-25,1.3,2),(190,44,-21,.2,.2)])
        lock('Crown sweep','strand',[(46,18,4,1,1),(52,28,-15,6,7),(64,40,-22,7,8),
                                     (82,48,-25,6,7),(96,54,-20,.3,.3)])
        lock('Fringe','hair',[(70,17,-47,1,1),(76,18,-57,4,4),(86,12,-61,2,3),(96,4,-61,.2,.2)])
        lock('Wisp','hair',[(80,24,-60,1,2),(94,39,-60,4,4),(110,55,-43,3,4),(126,61,-34,1.8,2),(138,57,-29,.2,.3)])
    for i in range(5):
        t=i*2*pi/5
        ellipse('Plum petal','rose',39+8*sin(t),53+8*cos(t),-1,5,5.5,3)
    ellipse('Plum center','gold',39,53,-5,4,4,3)
