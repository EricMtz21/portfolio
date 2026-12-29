"""Mesh kit shared by the room builder: primitives, cloth, foliage. Executed by build_room.py."""
import bpy, bmesh, json, math, os, random
from math import pi, sin, cos, radians as rad
from mathutils import Vector as V, Matrix as M, Euler, noise

# ROOT comes from build_room.py
CELLS = json.load(open(os.path.join(ROOT, 'art/textures/cells.json')))
rng = random.Random(4)
AT = 2048.0

# ------------------------------------------------------------------ scene
old = bpy.data.scenes.get('Room')
sc = bpy.data.scenes.new('RoomTmp')
bpy.context.window.scene = sc
if old: bpy.data.scenes.remove(old)
sc.name = 'Room'
for o in list(bpy.data.objects):
    if not o.users_scene or o.name.startswith(('R_', 'Cube', 'Light', 'Camera')): bpy.data.objects.remove(o)
bpy.ops.outliner.orphans_purge(do_recursive=True)
cols = {}
for n in ('COL_Static', 'COL_Interactive', 'COL_Emissive', 'COL_Lights', 'COL_BakeOnly'):
    c = bpy.data.collections.get(n) or bpy.data.collections.new(n)
    if c.name not in sc.collection.children: sc.collection.children.link(c)
    cols[n] = c

img = bpy.data.images.load(os.path.join(ROOT, 'art/textures/atlas.png'), check_existing=True); img.reload()
def static_mat(name):
    m = bpy.data.materials.new(name); m.use_nodes = True
    nt = m.node_tree; b = nt.nodes['Principled BSDF']
    t = nt.nodes.new('ShaderNodeTexImage'); t.image = img
    uv = nt.nodes.new('ShaderNodeUVMap'); uv.uv_map = 'UV0'
    a = nt.nodes.new('ShaderNodeVertexColor'); a.layer_name = 'Col'
    x = nt.nodes.new('ShaderNodeMix'); x.data_type = 'RGBA'; x.blend_type = 'MULTIPLY'; x.inputs[0].default_value = 1
    nt.links.new(uv.outputs[0], t.inputs[0]); nt.links.new(t.outputs[0], x.inputs[6]); nt.links.new(a.outputs[0], x.inputs[7])
    nt.links.new(x.outputs[2], b.inputs['Base Color']); b.inputs['Roughness'].default_value = .7
    return m
MA, MB = static_mat('M_Shell'), static_mat('M_Props')
def emis_mat(name, hexc, s):
    m = bpy.data.materials.new(name); m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']; c = lin(hexc)
    b.inputs['Emission Color'].default_value = (*c, 1); b.inputs['Emission Strength'].default_value = s; b.inputs['Base Color'].default_value = (*c, 1)
    return m
def lin(h):
    h = h.lstrip('#'); r = [int(h[i:i+2], 16)/255 for i in (0, 2, 4)]
    return [c/12.92 if c <= .04045 else ((c+.055)/1.055)**2.4 for c in r]

# ------------------------------------------------------------------ mesh kit
def TRS(loc=(0,0,0), rot=(0,0,0), s=(1,1,1)):
    if isinstance(s, (int, float)): s = (s,)*3
    return M.LocRotScale(V(loc), Euler(rot), V(s))
def cuv(cell, u, v, pad=2.0):
    x, y, w, h = CELLS[cell]
    u = min(1, max(0, u)); v = min(1, max(0, v))
    return ((x+pad+u*(w-2*pad))/AT, 1-(y+pad+(1-v)*(h-2*pad))/AT)
WHITE = cuv('white', .5, .5)
PARTS = {}
def add(grp, bm, col='#ffffff', gloss=.15, uv=None, m=None, smooth=35, w=1.0, keepuv=False, keep=False):
    """uv: None | ('box', cell, px_per_m).  col: hex, linear rgb or a function of the final vertex position.
    A mesh that arrives with an 'LMP' uv layer keeps it as its lightmap layout (one island, no seams across soft shapes).
    keep: never drop its faces as unseen."""
    if m is not None: bm.transform(m)
    lay = bm.loops.layers.uv.get('UV0') or bm.loops.layers.uv.new('UV0')
    bm.normal_update()
    if not keepuv:
        if uv is None:
            for f in bm.faces:
                for l in f.loops: l[lay].uv = WHITE
        else:
            _, cell, ppm = uv
            cw, ch = CELLS[cell][2:]
            lo = V([min(v.co[i] for v in bm.verts) for i in range(3)]); hi = V([max(v.co[i] for v in bm.verts) for i in range(3)])
            d = hi-lo; ox, oy = rng.random(), rng.random()
            for f in bm.faces:
                n = [abs(c) for c in f.normal]; k = n.index(max(n))
                ax = [i for i in range(3) if i != k]
                if d[ax[1]] > d[ax[0]]: ax = ax[::-1]       # grain follows the long side
                su, sv = d[ax[0]]*ppm/cw, d[ax[1]]*ppm/ch
                fu, fv = min(1, 1/max(su, 1e-6)), min(1, 1/max(sv, 1e-6))
                su, sv = su*fu, sv*fv
                for l in f.loops:
                    p = l.vert.co-lo
                    l[lay].uv = cuv(cell, ox*(1-su)+p[ax[0]]*ppm/cw*fu, oy*(1-sv)+p[ax[1]]*ppm/ch*fv)
    preset = bm.loops.layers.uv.get('LMP') is not None
    if not preset: bm.loops.layers.uv.new('LMP')
    me = bpy.data.meshes.new('part'); bm.to_mesh(me); bm.free()
    for k_, on in (('lmp', preset), ('keep', keep)): me.attributes.new(k_, 'BOOLEAN', 'FACE').data.foreach_set('value', [on]*len(me.polygons))
    for p in me.polygons: p.use_smooth = smooth > 0
    if smooth > 0: me.set_sharp_from_angle(angle=rad(smooth))
    a = me.attributes.new('Col', 'FLOAT_COLOR', 'POINT')
    c = lin(col) if isinstance(col, str) else col
    a.data.foreach_set('color', [x for v in me.vertices for x in (*c(v.co), gloss)] if callable(c) else [*c, gloss]*len(me.vertices))
    wt = me.attributes.new('lmw', 'FLOAT', 'POINT'); wt.data.foreach_set('value', [w]*len(me.vertices))
    o = bpy.data.objects.new('part', me)
    PARTS.setdefault(grp, []).append(o)
    return o
def box(sx, sy, sz, bev=.01, seg=2):
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1, matrix=M.Diagonal((sx, sy, sz, 1)))
    if bev: bmesh.ops.bevel(bm, geom=bm.edges[:], offset=min(bev, .49*min(sx, sy, sz)), segments=seg, profile=.5, affect='EDGES')
    return bm
def rbox(sx, sy, sz, r=.04, bev=.01, ax=2, seg=5):
    """slab whose outline has round corners (radius r, seen along axis ax) and softened rims"""
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1, matrix=M.Diagonal((sx, sy, sz, 1)))
    bmesh.ops.bevel(bm, geom=[e for e in bm.edges if abs((e.verts[0].co-e.verts[1].co).normalized()[ax]) > .9], offset=r, segments=seg, profile=.5, affect='EDGES'); bm.normal_update()
    bmesh.ops.bevel(bm, geom=[e for e in bm.edges if e.calc_face_angle() > 1], offset=min(bev, .49*(sx, sy, sz)[ax]), segments=3, profile=.5, affect='EDGES'); return bm
def lathe(prof, n=32, cap=True):
    bm = bmesh.new(); rings = []
    for r, z in prof:
        if r < 1e-5: rings.append([bm.verts.new((0, 0, z))])
        else: rings.append([bm.verts.new((r*cos(2*pi*i/n), r*sin(2*pi*i/n), z)) for i in range(n)])
    for a, b in zip(rings, rings[1:]):
        for i in range(n):
            j = (i+1) % n
            q = [a[i % len(a)], a[j % len(a)], b[j % len(b)], b[i % len(b)]]
            q = list(dict.fromkeys(q))
            if len(q) > 2: bm.faces.new(q)
    if cap:
        for r in (rings[0], rings[-1]):
            if len(r) > 2: bm.faces.new(r)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:]); return bm
def cyl(r, h, n=24, bev=.004, r2=None):
    r2 = r if r2 is None else r2; b = min(bev, h*.45)
    return lathe([(0, 0), (r-b, 0), (r, b), (r2, h-b), (r2-b, h), (0, h)], n, False)
def ball(r, n=20, m=12, sq=1): return lathe([(r*sin(pi*i/m), -r*sq*cos(pi*i/m)) for i in range(m+1)], n, False)
def tube(pts, r, n=8, closed=False, rf=None):
    bm = bmesh.new(); pts = [V(p) for p in pts]; L = len(pts); rings = []; up = V((0, 0, 1)); prev = None
    for i, p in enumerate(pts):
        t = ((pts[(i+1) % L] if closed or i < L-1 else p) - (pts[i-1] if closed or i > 0 else p)).normalized()
        if prev is None:
            a = up if abs(t.z) < .9 else V((1, 0, 0)); u = t.cross(a).normalized()
        else: u = (prev - t*prev.dot(t)).normalized()
        prev = u; v = t.cross(u); rr = r*(rf(i/(L-1)) if rf else 1)
        rings.append([bm.verts.new(p+(u*cos(2*pi*k/n)+v*sin(2*pi*k/n))*rr) for k in range(n)])
    rg = list(zip(rings, rings[1:]+([rings[0]] if closed else [])))
    if closed: rg = list(zip(rings, rings[1:]+rings[:1]))
    for a, b in rg:
        for k in range(n): bm.faces.new((a[k], a[(k+1) % n], b[(k+1) % n], b[k]))
    if not closed: bm.faces.new(rings[0][::-1]); bm.faces.new(rings[-1])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:]); return bm
def spline(ps, n=8):
    ps = [V(p) for p in ps]; out = []
    for i in range(len(ps)-1):
        p0, p1, p2, p3 = ps[max(i-1, 0)], ps[i], ps[i+1], ps[min(i+2, len(ps)-1)]
        for k in range(n):
            t = k/n; out.append(.5*((2*p1)+(p2-p0)*t+(2*p0-5*p1+4*p2-p3)*t*t+(3*p1-p0-3*p2+p3)*t**3))
    return out+[ps[-1]]
def grid(nx, ny, f, cell=None, solid=0, lm=None, wrap=False):
    """lm: (width, height) in metres of the unrolled sheet, used as lightmap layout.  wrap: weld u=0 to u=1"""
    bm = bmesh.new(); lay = bm.loops.layers.uv.new('UV0'); lp = bm.loops.layers.uv.new('LMP') if lm else None
    vs = [[bm.verts.new(f(i/nx, j/ny)) for i in range(nx+1)] for j in range(ny+1)]
    for j in range(ny):
        for i in range(nx):
            fc = bm.faces.new((vs[j][i], vs[j][i+1], vs[j+1][i+1], vs[j+1][i]))
            for l, (a, b) in zip(fc.loops, ((i, j), (i+1, j), (i+1, j+1), (i, j+1))): l[lay].uv = cuv(cell, a/nx, b/ny) if cell else WHITE
            if lm:
                for l, (a, b) in zip(fc.loops, ((i, j), (i+1, j), (i+1, j+1), (i, j+1))): l[lp].uv = (a/nx*lm[0], b/ny*lm[1])
    if wrap: bmesh.ops.remove_doubles(bm, verts=bm.verts[:], dist=1e-5)
    if solid: 
        bm.normal_update(); g = bmesh.ops.solidify(bm, geom=bm.faces[:], thickness=solid)
    return bm
def card(cell, w, h, m, grp='static', gloss=.2, wt=1.0):
    """printed plane, facing -Y before the transform"""
    add(grp, grid(1, 1, lambda u, v: ((u-.5)*w, 0, (v-.5)*h), cell), gloss=gloss, m=m, smooth=0, keepuv=True, w=wt)
WALL_B = lambda x, z, d=0: TRS((x, 2.6-d, z))
WALL_L = lambda y, z, d=0: TRS((-3+d, y, z), (0, 0, pi/2))      # faces +X
WALL_R = lambda y, z, d=0: TRS((3-d, y, z), (0, 0, -pi/2))      # faces -X
def frame(cell, w, h, m, col='#1b1718', t=.018, grp='static'):
    for sx, sz, x, z in ((w+2*t, t, 0, h/2+t/2), (w+2*t, t, 0, -h/2-t/2), (t, h, w/2+t/2, 0), (t, h, -w/2-t/2, 0)):
        add(grp, box(sx, .026, sz, .003, 1), col, .5, m=m@TRS((x, -.013, z)))
    card(cell, w, h, m@TRS((0, -.012, 0)), grp, .55, 1.3)

WOOD, WALNUT, CREAM, INK = '#b98352', '#6b3d26', '#eee3d2', '#1d191c'
wood = ('box', 'wood', 330); weave = ('box', 'weave', 560); cord = ('box', 'cord', 900)

# ------------------------------------------------------------------ cloth
def cloth(bm, frames=45, colliders=(), pressure=None, stiff=5, bend=.3, mass=.3, thick=.006, selfc=False, shrink=0, pin=None):
    me = bpy.data.meshes.new('cl'); bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new('cl', me); sc.collection.objects.link(o)
    cs = []
    for c in colliders:
        cm = bpy.data.meshes.new('co'); c.to_mesh(cm); c.free(); co = bpy.data.objects.new('co', cm); sc.collection.objects.link(co)
        md = co.modifiers.new('c', 'COLLISION'); co.collision.thickness_outer = .012; co.collision.cloth_friction = 25; cs.append(co)
    md = o.modifiers.new('cloth', 'CLOTH'); s = md.settings
    s.quality = 6; s.mass = mass; s.tension_stiffness = s.compression_stiffness = stiff*3; s.shear_stiffness = stiff; s.bending_stiffness = bend; s.air_damping = 2
    if pressure: s.use_pressure = True; s.uniform_pressure_force = pressure; s.effector_weights.gravity = 0; s.shrink_min = shrink
    md.collision_settings.distance_min = thick; md.collision_settings.use_self_collision = selfc
    if selfc: md.collision_settings.self_distance_min = .006
    md.point_cache.frame_start = 1; md.point_cache.frame_end = frames
    for f in range(1, frames+1): sc.frame_set(f)
    dg = bpy.context.evaluated_depsgraph_get(); r = bmesh.new(); r.from_mesh(o.evaluated_get(dg).to_mesh())
    for x in [o, *cs]: bpy.data.objects.remove(x)
    sc.frame_set(1); return r
def cushion(w, h, res=20, p=6, puff=.03):
    """inflated pillow lying in XY"""
    bm = bmesh.new(); vs = {}
    def vert(i, j, s):
        e = i in (0, res) or j in (0, res); k = (i, j, 0 if e else s)
        if k not in vs: vs[k] = bm.verts.new(((i/res-.5)*w, (j/res-.5)*h, 0 if e else s*.012))
        return vs[k]
    for s in (1, -1):
        for i in range(res):
            for j in range(res):
                q = [vert(i, j, s), vert(i+1, j, s), vert(i+1, j+1, s), vert(i, j+1, s)]
                bm.faces.new(q if s > 0 else q[::-1])
    cid = [(vs[i, j, 0].index, vs[a, b, 1].index, vs[a, b, -1].index) for (i, j), (a, b) in (((0, 0), (1, 1)), ((res, 0), (res-1, 1)), ((0, res), (1, res-1)), ((res, res), (res-1, res-1)))] if not bm.verts.index_update() else []
    r = cloth(bm, 34, pressure=p, stiff=4, bend=.05, shrink=-.02); r.verts.ensure_lookup_table()
    pinch = [tuple(r.verts[k] for k in c) for c in cid]                    # round the corners off: the paper-thin tips only caught black
    for tip, a, b in pinch: a.co = b.co = (a.co+b.co)/2; bmesh.ops.delete(r, geom=[tip], context='VERTS')
    bmesh.ops.remove_doubles(r, verts=[v for t in pinch for v in t[1:]], dist=1e-4)
    return r
def uvfit(bm, cell, ax=(0, 1)):
    lay = bm.loops.layers.uv.get('UV0') or bm.loops.layers.uv.new('UV0')
    a, b = ax; lo = [min(v.co[i] for v in bm.verts) for i in ax]; hi = [max(v.co[i] for v in bm.verts) for i in ax]
    for f in bm.faces:
        for l in f.loops: l[lay].uv = cuv(cell, (l.vert.co[a]-lo[0])/(hi[0]-lo[0]), (l.vert.co[b]-lo[1])/(hi[1]-lo[1]))
    return bm


# ------------------------------------------------------------------ props
def metab(els, res=.018, dec=.35):
    mb = bpy.data.metaballs.new('mb'); mb.resolution = res; mb.threshold = .3; o = bpy.data.objects.new('mbo', mb); sc.collection.objects.link(o)
    for (x, y, z), r, s in els:
        e = mb.elements.new(type='ELLIPSOID'); e.co = (x, y, z); e.radius = r; e.size_x, e.size_y, e.size_z = s; e.stiffness = 3
    dg = bpy.context.evaluated_depsgraph_get(); dg.update(); r = bmesh.new(); r.from_mesh(o.evaluated_get(dg).to_mesh()); bpy.data.objects.remove(o)
    return r
def fuse(bm, vox, passes=4, ratio=.2):
    """overlapping solids -> one continuous skin: no seams where they meet, and the inner corners get a soft fillet"""
    me = bpy.data.meshes.new('fu'); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new('fu', me); sc.collection.objects.link(o); r = None
    md = o.modifiers.new('r', 'REMESH'); md.mode = 'VOXEL'; md.voxel_size = vox
    md = o.modifiers.new('s', 'SMOOTH'); md.factor = .5; md.iterations = passes
    md = o.modifiers.new('d', 'DECIMATE'); md.ratio = ratio
    dg = bpy.context.evaluated_depsgraph_get(); dg.update(); r = bmesh.new(); r.from_mesh(o.evaluated_get(dg).to_mesh()); bpy.data.objects.remove(o)
    return r
def pot(m_, r, h, c, gloss=.5, grp='static'):
    add(grp, lathe([(0, 0), (r*.72, 0), (r*.76, .008), (r, h-.01), (r, h), (r*.9, h), (r*.88, h*.86), (0, h*.86)], 28, False), c, gloss, m=m_)
    add(grp, lathe([(0, h*.875), (r*.88, h*.87)], 14, False), '#2b1a12', 0, m=m_, w=.5)
def mug(m_, c):
    add('static', lathe([(0, 0), (.034, 0), (.039, .006), (.041, .085), (.038, .088), (.035, .084), (.033, .012), (0, .010)], 28, False), c, .8, m=m_)
    add('static', lathe([(0, .068), (.0345, .068)], 24, False), '#2a130a', .95, m=m_, smooth=0); add('static', tube(spline([(.038, 0, .068), (.064, 0, .066), (.066, 0, .034), (.038, 0, .02)], 6), .006, 8), c, .8, m=m_)

# ------------------------------------------------------------------ foliage
def monstera(L, bend=.5, fold=.18):
    """heart blade as a fan of lobes either side of the midrib, growing +Y"""
    bm = bmesh.new(); LOB = 6
    def P(x, y): a = bend*max(0, y/L)**2; return (x, y*cos(a*.8), fold*abs(x)-abs(x)**2*1.6/L*.5-y*sin(a))
    def half(t): return L*.47*(sin(pi*(.16+.84*t))**.7)*(1-.18*t)          # half width at midrib param t
    for s in (-1, 1):
        for k in range(LOB):
            t0, t1 = k/LOB, (k+1)/LOB; g = .10 if k else 0; back = -.20*(1-k/LOB)**1.5*L
            prev = None
            for q in range(9):
                u = q/8; cut = g*max(0, u-.35)/.65*.5
                a, b = t0+(t1-t0)*cut, t1-(t1-t0)*cut*1.0
                sweep = lambda t: (back+L*.10*(t-.2))*u
                wa, wb = half(t0+.02)*u, half(min(t1, .985))*u
                if u > .55: mid = (a+b)/2; c_ = max(.48, 1-((u-.55)/.45)**2.4); a, b = mid+(a-mid)*c_, mid+(b-mid)*c_
                row = (bm.verts.new(P(s*wa, L*a+sweep(t0))), bm.verts.new(P(s*wb, L*b+sweep(t1))))
                if prev: bm.faces.new((prev[0], row[0], row[1], prev[1]) if s > 0 else (prev[0], prev[1], row[1], row[0]))
                prev = row
    return bm
def leaf(L, W, bend=.4, fold=.25, notch=0, nx_=4, ny_=8):
    """leaf growing +Y, up +Z"""
    bm = bmesh.new(); rows = []
    for j in range(ny_+1):
        t = j/ny_; w = W*(sin(pi*min(1, t*.93+.07))**.58)*(1-.22*t) if 0 < t < 1 else 0
        if notch and j % 2 and .15 < t < .9: w *= 1-notch
        ang = bend*t*t; y = L*t*cos(ang*.8); z = -L*t*sin(ang)
        rows.append([bm.verts.new((w*(i/nx_*2-1), y+(-.12*L*abs(i/nx_*2-1) if t < .3 else 0), z+fold*abs(w*(i/nx_*2-1)))) for i in range(nx_+1)] if w else [bm.verts.new((0, y, z))])
    for a, b in zip(rows, rows[1:]):
        for i in range(nx_):
            q = list(dict.fromkeys([a[min(i, len(a)-1)], a[min(i+1, len(a)-1)], b[min(i+1, len(b)-1)], b[min(i, len(b)-1)]]))
            if len(q) > 2: bm.faces.new(q)
    return bm
GRN = ['#2f6b3f', '#3b7d47', '#4b8f50', '#28593a']
def aim(p, d, roll=0):
    d = V(d).normalized(); return M.Translation(V(p))@d.to_track_quat('Y', 'Z').to_matrix().to_4x4()@M.Rotation(roll, 4, 'Y')
def pothos(p, drops, seed, pc='#efe3cd'):
    r = random.Random(seed); p = V(p); pot(TRS(p), .075, .11, pc)
    for dx, dy, L in drops:
        e = p+V((dx, dy, .1)); pts = spline([p+V((0, 0, .1)), p+V((dx*.6, dy*.6, .16)), e, e+V((dx*.12, dy*.12, -L*.5)), e+V((dx*.05+r.uniform(-.03, .03), dy*.05+r.uniform(-.03, .03), -L))], 8)
        add('static', tube(pts, .003, 5), '#5a8a4a', .3, w=.3)
        for k in range(3, len(pts), 1 if L < .5 else 2):
            a = r.random()*6.28; s = r.uniform(.055, .085); add('static', leaf(s, s*.48, .5, .2, 0, 2, 5), r.choice(GRN), .55, m=aim(pts[k], (cos(a)-(.5 if p.x > 0 else -.5), sin(a), -.5)), smooth=180, w=.5)
    for k in range(12):
        a = k*2.4; add('static', leaf(.09, .042, .6, .2, 0, 2, 5), r.choice(GRN), .55, m=aim(p+V((.02*cos(a), .02*sin(a), .11)), (cos(a), sin(a), .9)), smooth=180, w=.5)

