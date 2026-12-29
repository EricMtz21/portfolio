"""Cozy diorama: a clay-like bedroom with two plain walls, standing in a field of blue agave.  Run inside Blender 5.x:
    exec(open(r'<repo>/art/blender/build_room.py').read())
Metres, X right, Y to the back wall, Z up.  Left wall x=-S, back wall y=+S, the other two sides are open.
Also writes src/scripts/world/scene.json: reading surfaces, pivots, lamps, labels and click volumes."""
import os
ROOT = globals().get('ROOT') or r'C:\Users\ericm\OneDrive\Documentos\Projects\portfolio'
exec(compile(open(os.path.join(ROOT, 'art/blender/kit.py'), encoding='utf8').read(), 'kit.py', 'exec'))
S, H = 2.1, 2.45
WALL_B = lambda x, z, d=0: TRS((x, S-d, z))
WALL_L = lambda y, z, d=0: TRS((-S+d, y, z), (0, 0, pi/2))
ISO = V((1, -1, 0)).normalized()
WOODC, OAK, CHOC, CREAM, PINK, SAGE, BUTTER, GOLD, ROSE, SKY = '#eee9e1', '#f7f4ee', '#6a3a34', '#f7ead6', '#ec9a88', '#8fb08a', '#f5cf72', '#e2ab4a', '#c9605a', '#93b9cf'
wood = ('box', 'wood', 260); PAINT = None          # floor and garden show their grain; the furniture is painted white
LOOSE = (30, 33, 35, 37, 45, 47, 49, 51, 53, 60, 62, 64, 55, 74)                 # keys of the desk keyboard that can be pressed
DATA = {'surfaces': {}, 'pivots': {}, 'lamps': [], 'spots': {}, 'targets': {}}
r4 = lambda v: [round(x, 4) for x in v]
def surface(k, m, w, h, px, col='#fffaf0', grp='paper', lean=0):
    """a sheet the site writes on: printed plane + its frame for the HTML that lands on it"""
    bm = grid(1, 1, lambda u, v: ((u-.5)*w, 0, (v-.5)*h)); o = add(grp, bm, col, .05, m=m, smooth=0, w=1.3)
    if grp != 'paper':
        for l, uv in zip(o.data.uv_layers['UV0'].data, ((0, 0), (1, 0), (1, 1), (0, 1))): l.uv = uv
    r = m.to_3x3(); DATA['surfaces'][k] = {'c': r4(m.translation), 'r': r4((r@V((1, 0, 0))).normalized()), 'u': r4((r@V((0, 0, 1))).normalized()), 'w': w, 'h': h, 'px': px, 'lean': lean}
LAY = TRS(rot=(-pi/2, 0, 0))                     # lays a card down: its top points to +Y
def soften(bm, off=.02, seg=3, ang=50):
    bm.normal_update(); bmesh.ops.bevel(bm, geom=[e for e in bm.edges if len(e.link_faces) == 2 and e.calc_face_angle() > rad(ang)], offset=off, segments=seg, profile=.5, affect='EDGES', clamp_overlap=True); return bm
def leg(p, q, r0, r1, col, grp='static', g=.35, u=PAINT): add(grp, tube([p, q], r0, 14, rf=lambda t: 1+(r1/r0-1)*t), col, g, u, smooth=60)

# ------------------------------------------------------------------ walls: two thick slabs that meet in the corner and go down into the soil
WT, WALLC, FT = .30, '#f3e3cd', .44                # wall thickness, colour, how deep the walls and the footing reach
add('shell', box(WT, 2*S+WT, H+FT, .03, 4), WALLC, .05, m=TRS((-S-WT/2, WT/2, (H-FT)/2)), smooth=35)
add('shell', box(2*S+.02, WT, H+FT, .03, 4), WALLC, .05, m=TRS((.01, S+WT/2, (H-FT)/2)), smooth=35)
# adobe finish: terracotta lower half with a thin moulding, and a coping of clay barrel tiles (its own random, so the rest of the room stays put)
CLAY, DADO, DZT = ('#cd7350', '#d27b57', '#c66b49', '#d6845f', '#cb7552'), '#d99c7d', .885
for w_ in (WALL_L, WALL_B):
    add('shell', box(2*S, .02, DZT, .004, 1), DADO, .05, m=w_(0, DZT/2, .004))
    add('shell', box(2*S, .05, .042, .014, 3), CREAM, .2, m=w_(0, DZT+.012, .012))
def teja(r, L, t=.016, n=8, flare=1.12):
    """half-round clay tile along Y, its wide end towards -Y (the room)"""
    bm = bmesh.new(); ends = []
    for y, k in ((-L/2, flare), (L/2, 1)): ends.append([[bm.verts.new((q*k*cos(pi*i/n), y, q*k*sin(pi*i/n))) for i in range(n+1)] for q in (r, r-t)])
    (ao, ai), (bo, bi) = ends
    for i in range(n):
        for q in ((ao[i], ao[i+1], bo[i+1], bo[i]), (ai[i+1], ai[i], bi[i], bi[i+1]), (ao[i+1], ao[i], ai[i], ai[i+1]), (bo[i], bo[i+1], bi[i+1], bi[i])): bm.faces.new(q)
    for i in (0, n): bm.faces.new((ao[i], bo[i], bi[i], ai[i]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:]); return soften(bm, .006, 2, 60)
tr = random.Random(11); TZ, TILT, TN = H, rad(9), 31; TP = (2*S-.12)/TN
for back in (0, 1):
    at_ = (lambda s, z: TRS((s, S+WT/2, z))) if back else (lambda s, z: TRS((-S-WT/2, -s, z), (0, 0, pi/2)))      # s runs from the corner to the open end
    add('shell', box(2*S-.05, WT+.11, .05, .012, 2), CLAY[2], .05, m=at_(.035, TZ)@TRS(rot=(TILT, 0, 0)), w=.6)
    for i in range(TN):
        s = -S+.15+TP*(i+.5)-.03
        add('shell', teja(.066, WT+.17), tr.choice(CLAY), .12, m=at_(s, TZ+.022+tr.uniform(-.004, .004))@TRS((0, tr.uniform(-.008, .008), 0), (TILT, 0, tr.uniform(-.03, .03))), smooth=50, w=.6)
add('shell', box(WT+.13, WT+.13, .05, .02, 2), CLAY[2], .05, m=TRS((-S-WT/2, S+WT/2, TZ)), w=.6)
add('shell', teja(.08, WT*1.41+.04, .016, 10), CLAY[1], .12, m=TRS((-S-WT/2+.03, S+WT/2-.03, TZ), (0, 0, pi/4))@TRS(rot=(rad(5), 0, 0)), smooth=50, w=.8)
# footing: closes the gap between the floor and the soil; the two open sides get a kerb of rounded stones
x0, x1, y0, y1 = -S-WT-.05, S+.03, -S-.03, S+WT+.05
add('shell', box(x1-x0, y1-y0, FT-.17, .03, 3), '#cdb08c', .05, m=TRS(((x0+x1)/2, (y0+y1)/2, -(FT+.17)/2)), w=.5)
STONE = ('#d9c3a3', '#cbb08d', '#e2cfb2', '#c4a583', '#d3b795')
for side, a, b in (('front', x0-.02, S+.17), ('right', -S-.01, S+WT+.06)):
    c = a
    while c < b-.02:
        L = tr.uniform(.26, .42); L = b-c if b-c-L < .2 else L; h = FT-.135+tr.uniform(-.012, .012); q = c+L/2; c += L
        add('shell', box(L-.012, .17, h, .04, 4), tr.choice(STONE), .05, m=TRS((q, -S-.085, -FT+h/2)) if side == 'front' else TRS((S+.085, q, -FT+h/2), (0, 0, pi/2)), smooth=60, w=.6)
# floor: fat planks
add('shell', box(2*S+.04, 2*S+.04, .16, .03), '#b5a48a', .3, wood, TRS((0, 0, -.115)), w=.4)
n = 12; pw = 2*S/n; OAKS = ('#cfbd9f', '#c9b799', '#c4b194', '#bfad91', '#bdad93', '#c6b599', '#d2c1a4')   # pale oak, the planks barely differ
for i in range(n):
    y = -S+pw*(i+.5); x = -S-rng.random()*.9
    while x < S:
        L = 1.1+rng.random()*.9; a, b = max(-S, x), min(S, x+L); x += L
        if b-a < .06: continue
        bm = box(b-a-.008, pw-.008, .05, .012, 2); t = rng.uniform(.98, 1.02); add('shell', bm, [c*t for c in lin(rng.choice(OAKS))], .25, wood, TRS(((a+b)/2, y, -.025)))
for m_, L in ((WALL_L(0, .07, .02), 2*S), (WALL_B(0, .07, .02), 2*S)): add('static', box(L, .045, .15, .018, 3), CREAM, .3, m=m_, w=.7)

# ------------------------------------------------------------------ the field outside and two small clouds
from mathutils.bvhtree import BVHTree
exec(compile(open(os.path.join(ROOT, 'art/blender/garden.py'), encoding='utf8').read(), 'garden.py', 'exec'))
exec(compile(open(os.path.join(ROOT, 'art/blender/props.py'), encoding='utf8').read(), 'props.py', 'exec'))
def puff(p, s, seed):
    q = random.Random(seed); e = [((x*s, q.uniform(-.1, .1)*s, q.uniform(-.05, .12)*s), q.uniform(.42, .62)*s, (1, .9, .85)) for x in (-.55, -.2, .2, .55)]
    e.append(((0, 0, .22*s), .55*s, (1, .9, .9))); add('shell', metab(e, .07*s+.02), '#fff8f0', .1, m=TRS(p, (0, 0, pi/4)), smooth=180, w=.25)
puff((-3.7, -2.1, 2.5), .85, 1); puff((2.1, 3.9, 2.6), .75, 2)

# ------------------------------------------------------------------ window over the bed
wy, wz, ww, wh = .86, 1.58, .98, 1.08; W = WALL_L(wy, wz)
bm = grid(1, 1, lambda u, v: ((u-.5)*ww, -.012, (v-.5)*wh)); o = add('E_window', bm, m=W, smooth=0)
for l, uv in zip(o.data.uv_layers['UV0'].data, ((0, 0), (1, 0), (1, 1), (0, 1))): l.uv = uv
for x, z, sx, sz in ((0, wh/2, ww+.2, .12), (0, -wh/2, ww+.2, .12), (-ww/2, 0, .12, wh+.1), (ww/2, 0, .12, wh+.1)): add('static', box(sx, .11, sz, .035, 4), WOODC, .35, PAINT, W@TRS((x, -.045, z)))
add('static', box(.07, .07, wh, .022, 3), WOODC, .35, PAINT, W@TRS((0, -.035, 0))); add('static', box(ww, .06, .06, .02, 3), WOODC, .35, PAINT, W@TRS((0, -.03, .1)))
add('static', box(ww+.34, .24, .07, .03, 4), WOODC, .35, PAINT, W@TRS((0, -.1, -wh/2-.07)))
add('static', tube([W@V((-.86, -.15, wh/2+.17)), W@V((.86, -.15, wh/2+.17))], .026, 14), GOLD, .8, smooth=60)
for s in (-1, 1): add('static', ball(.05, 16, 10), GOLD, .8, m=W@TRS((s*.87, -.15, wh/2+.17)))
for a, b, sd in ((-.8, -.40, 1), (.40, .8, 5)):
    def cur(u, v, a=a, b=b, sd=sd):
        k = u*4*2*pi+sd; pin = .16*math.exp(-((v-.36)/.17)**2); mid = a if sd == 1 else b
        x = a+(b-a)*u; x = x+(mid-x)*pin*2.2; return (x, -.15+.038*sin(k)*(1-pin*2.4), -.565+v*(1.265))
    kd = 'l' if sd == 1 else 'r'; add('curtain-'+kd, grid(96, 30, cur, lm=(.75, 1.265)), '#29282e', .12, m=W, smooth=180, w=1.1, keep=True)
    mx = a+.128 if sd == 1 else b-.128; tie = tube([(.150*cos(q), .046*sin(q), .02*cos(q)*(1 if sd == 1 else -1)) for q in [k*2*pi/36 for k in range(36)]], .0105, 8, True); tie.transform(M.Diagonal((1, 1, 2.4, 1))); DATA['pivots']['tie-'+kd] = r4(W@V((-.87 if sd == 1 else .87, -.15, -.11))); add('tie-'+kd, tie, GOLD, .3, m=W@TRS((mx, -.15, -.11)), smooth=180)

# ------------------------------------------------------------------ bed
bx, by0, by1, bw = -1.31, .22, 1.93, 1.34; bm_ = (by0+by1)/2
add('static', box(bw+.14, by1-by0+.1, .22, .06, 4), OAK, .35, PAINT, TRS((bx, bm_, .2)))
for x in (-.6, .6): add('static', lathe([(0, 0), (.045, 0), (.06, .03), (.065, .12), (0, .12)], 18), WOODC, .35, m=TRS((bx+x, by0+.06, 0)), w=.5)
hb = box(bw+.2, .17, 1.12, .08, 5)
for v in hb.verts:
    if v.co.z > .2: v.co.z -= .22*(abs(v.co.x)/(bw/2+.1))**2.6
add('static', hb, SAGE, .12, weave, TRS((bx, 2.0, .6)), smooth=60)
for i in (-1, 0, 1): add('static', ball(.03, 14, 8, .6), '#7a9b76', .2, m=TRS((bx+i*.42, 1.905, .88), (pi/2, 0, 0)))
add('static', box(bw, by1-by0, .26, .09, 5), '#eceded', .05, weave, TRS((bx, bm_, .41)), w=.7)
MT = TRS((bx, bm_, .42)); coll = box(bw+.03, by1-by0, .3, .09, 4); coll.transform(MT); fl = box(5, 5, .1, 0); fl.transform(TRS((bx, 1, -.03)))
d = cloth(grid(60, 46, lambda u, v: (bx+(u-.5)*1.78, by0-.1+v*1.4, .66+.03*noise.noise((u*5, v*5, 3)))), 60, (coll, fl), stiff=3, bend=2.2, mass=.5, thick=.014)
for _ in range(3): bmesh.ops.smooth_vert(d, verts=d.verts[:], factor=.5, use_axis_x=True, use_axis_y=True, use_axis_z=True)
for sx_ in (-1, 1):                                                        # relax the two front corners: a tight fold there pierced itself once the cloth got its thickness
    cn = V((bx+sx_*(bw/2+.01), by0, 0)); zone = [v for v in d.verts if (v.co.xy-cn.xy).length < .24]
    for k in range(60): r_ = .24-.10*k/60; bmesh.ops.smooth_vert(d, verts=[v for v in zone if (v.co.xy-cn.xy).length < r_], factor=.5, use_axis_x=True, use_axis_y=True, use_axis_z=True)
d.normal_update(); bmesh.ops.solidify(d, geom=d.faces[:], thickness=-.05); bmesh.ops.recalc_face_normals(d, faces=d.faces[:]); soften(d, .016, 2, 70)
BV = BVHTree.FromBMesh(d); add('static', d, '#d5d6da', .05, weave, smooth=180, keep=True)
bedz = lambda x, y: BV.ray_cast(V((x, y, 2)), V((0, 0, -1)))[0].z
pl = cushion(.62, .44, 20, 13)
for x, r, c in ((-.33, .07, '#dfe0e3'), (.33, -.09, '#dfe0e3')): add('static', pl.copy(), c, .04, weave, TRS((bx+x, 1.72, .76), (rad(42), 0, r)), smooth=180)
cu = cushion(.42, .42, 18, 13)
add('static', cu.copy(), '#c6c8cd', .04, weave, TRS((bx-.36, 1.45, .80), (rad(52), 0, .14)), smooth=180)

# cats: a black one and a siamese, both asleep
CATS = {'cat': ((-1.08, 1.31), -.72), 'cat2': ((-1.67, .68), -1.18)}
for k, ((x, y), r) in CATS.items(): CATS[k] = V((x, y, bedz(x, y)-.014)), r
catm = lambda k: M.Translation(CATS[k][0])@M.Rotation(CATS[k][1], 4, 'Z')@M.Scale(.95, 4)
loaf('cat', catm('cat'), lambda p: lin('#211e25'), lid='#8d8592', ear='#5a4650', nose='#4a3a42', whisk='#8d8790', gl=.24)
def points(p):
    """siamese: cream coat, dark mask, ears, paws and tail"""
    d = max(step(.105, .055, (p-V((.325, 0, .100))).length), step(.100, .085, p.z)*step(.265, .325, p.x), step(.055, .105, p.x)*step(.125, .140, p.y)*(p.z < .09), step(.095, .070, p.z)*step(.150, .185, math.hypot((p.x+.02)*.80, p.y))*(p.x < .16 and p.y < .05))
    return mixc(mixc(lin('#f3e8d6'), lin('#dcc6a8'), step(.17, .05, p.z)*.6), lin('#54403a'), d)
loaf('cat2', catm('cat2'), points, lid='#1d1412', ear='#8a6a66', nose='#33262a', side=-1, whisk='#ffffff', gl=.2, earc='#54403a')

# journal: the "about me" pages
jz = bedz(-1.06, .60); J = TRS((-1.06, .58, jz+.105), (rad(17), 0, .05))
w_ = cu.copy(); w_.transform(M.Diagonal((1.25, .5, .62, 1))); add('static', w_, '#c6c8cd', .04, weave, TRS((-1.06, .78, jz+.035), (rad(12), 0, .05)), smooth=180)
add('static', rbox(.76, .52, .035, .045, .014), CHOC, .3, m=J@TRS((0, 0, -.045)))
for s, k in ((-1, 'journal-l'), (1, 'journal-r')):
    add('static', rbox(.352, .472, .05, .03, .010), '#f2e2c8', .05, m=J@TRS((s*.1765, 0, -.013))); surface(k, J@TRS((s*.1765, 0, .0135))@LAY, .33, .44, [420, 560], lean=9)
for i in range(5): add('static', tube([J@V((.02*cos(a), -.19+i*.095, .012+.02*sin(a))) for a in [pi*q/8 for q in range(9)]], .005, 8), GOLD, .8, w=.6)
add('static', tube([J@V((.22, -.225, -.022)), J@V((.225, -.262, -.014)), J@V((.232, -.288, -.008))], .008, 8), ROSE, .2); add('static', ball(.019, 14, 9), SAGE, .5, m=J@TRS((.235, -.300, -.004)))

# pegboard over the bed: keyboards, mouse, gamepad and one print per project (each opens its project), plus the fairy lights
PB = WALL_B(-1.2, 1.655); pb = put(PB, 1.4)
add('static', rbox(1.35, .034, .85, .055, .013, 1), '#fbfaf7', .3, m=PB@TRS((0, -.030, 0)), w=1); card('peg', 1.30, .80, PB@TRS((0, -.0476, 0)), 'static', .25, 1.6)
for x in (-.62, .62):
    for z in (-.37, .37): pb(cyl(.011, .007, 16, .002), '#b9bcc2', TRS((x, -.047, z), (pi/2, 0, 0)), .8)
def hook(x, z, d=.06, up=.018, c='#3a3b41'): pb(tube(spline([(x, -.045, z), (x, -.045-d*.7, z-.002), (x, -.045-d, z+.004), (x, -.047-d, z+up)], 4), .0042, 8), c, g=.6, sm=180)
for z, cell, case, kn in ((.255, 'kb', '#f4f5f6', '#cfd3d8'), (.035, 'kb2', '#3b3d46', '#e8a87c')):
    keyboard(PB@TRS((-.375, -.098, z), (rad(66), 0, 0)), .47, cell, case, kn)
    for x in (-.52, -.23): hook(x, z-.090, .098, .030)
mouse(PB@TRS((-.545, -.056, -.245), (pi/2, 0, .10), 1.2)); hook(-.545, -.330, .05)
gamepad(PB@TRS((-.315, -.092, -.225), (rad(84), 0, 0), 1.25), '#2f3138', '#191a1e', btn='#d9dbe0'); mir(lambda s: hook(-.315+s*.045, -.278, .07, .014))
for i in range(4): pb(tube([(-.085+(.052-.003*i)*cos(a), -.062-.004*i, -.235+(.062-.002*i)*sin(a)) for a in [k*2*pi/34 for k in range(34)]], .0042, 7, True), '#b9d2e2', g=.3, sm=180)
hook(-.085, -.178, .035); pb(box(.014, .016, .030, .004, 2), '#e9ebee', TRS((-.085, -.080, -.298)), .5)
PHOTOS = []
for i in range(6):
    x, z = .030+(i % 3)*.222, .275-(i//3)*.225; q = PB@TRS((x, -.060, z), (rad(-3), (.035, -.03, .02, -.025, .03, -.035)[i], 0)); g = 'photo-%d' % i
    add(g, box(.198, .004, .157, .001, 1), '#fffdf8', .1, m=q, w=1.5); card('ph%d' % i, .196, .155, q@TRS((0, -.0026, 0)), g, .3, 2.2); PHOTOS.append(PB@V((x, -.06, z)))
    add(g, box(.022, .012, .020, .003, 2), (GOLD, SAGE, ROSE)[i % 3], .6, m=q@TRS((0, -.003, .080))); hook(x, z+.092, .026, .010, '#b9bcc2')
pb(box(.40, .105, .018, .007, 3), OAK, TRS((.325, -.098, -.335)), .35)                       # small shelf with succulents
for x, r, c, k in ((.19, .036, '#b9d2e2', 0), (.31, .042, '#f4f4f2', 1), (.445, .036, '#c6c8cd', 2)):
    q = PB@TRS((x, -.098, -.326)); pot(q, r, r*1.6, c)
    for j in range(15): t = j/15; a = j*2.4; L = (.060, .075, .055)[k]*(1-.35*t); add('static', leaf(L, L*(.24, .13, .30)[k], -.25, .3, 0, 2, 5), ('#7fb58c', '#8fc07a', '#a3c9a0')[k], .3, m=q@aim((.004*cos(a), .004*sin(a), r*1.5), (cos(a), sin(a), .35+1.9*t)), smooth=180, w=.6)
wire = spline([(-S+.03, 1.95, 2.28), (-1.75, S-.04, 2.12), (-1.3, S-.04, 2.3), (-.85, S-.04, 2.12), (-.4, S-.04, 2.3), (0, S-.04, 2.12), (.3, S-.04, 2.3)], 7)
add('static', tube(wire, .006, 6), '#8a6a50', .2, w=.3); BULBS = []
for i, p in enumerate(wire):
    if i % 3 == 1: BULBS.append(p-V((-.004, .012, .05))); add('E_fairy', ball(.032, 12, 9, 1.25), m=TRS(BULBS[-1]), smooth=180); add('static', cyl(.014, .02, 10), GOLD, .7, m=TRS(p-V((0, .008, .02))), w=.4)

# ------------------------------------------------------------------ nightstand: lamp, phone, letter
nx, ny, nz = -.25, 1.83, .57
add('static', box(.66, .52, .06, .026, 4), OAK, .35, PAINT, TRS((nx, ny, nz-.03))); add('static', box(.6, .47, .34, .035, 4), WOODC, .35, PAINT, TRS((nx, ny, .36)))
add('static', box(.5, .04, .24, .02, 3), OAK, .35, PAINT, TRS((nx, ny-.235, .36))); add('static', ball(.032, 16, 10), GOLD, .85, m=TRS((nx, ny-.275, .36)))
for x in (-.23, .23):
    for y in (-.17, .17): leg((nx+x, ny+y, .2), (nx+x*1.1, ny+y*1.1, 0), .036, .024, WOODC)
ORB = V((nx-.135, ny+.085, nz+.185))                                        # mushroom lamp: orange glass, dimpled cap
cap_ = spline([(0, 0, .222), (.018, 0, .218), (.04, 0, .232), (.075, 0, .262), (.11, 0, .266), (.142, 0, .243), (.163, 0, .200), (.166, 0, .160), (.158, 0, .138), (.148, 0, .134), (.135, 0, .150), (.07, 0, .172), (.03, 0, .176)], 5)
add('E_orb', lathe([(max(0, p.x), p.z) for p in cap_], 56, False), m=TRS((ORB.x, ORB.y, nz)), smooth=180)
add('E_orb', lathe([(p.x, p.z) for p in spline([(0, 0, .001), (.078, 0, .001), (.086, 0, .008), (.078, 0, .019), (.05, 0, .034), (.036, 0, .07), (.031, 0, .12), (.036, 0, .18)], 5)], 40, False), m=TRS((ORB.x, ORB.y, nz)), smooth=180)
PC = '#e56f5b'; PH = TRS((nx-.13, ny-.13, nz), (0, 0, .12), 1.18)
b = box(.21, .175, .085, .034, 5)
for v in b.verts: k = (v.co.z+.0425)/.085; v.co.x *= 1-.2*k; v.co.y = v.co.y*(1-.3*k)+.016*k
add('phone', b, PC, .5, m=PH@TRS((0, 0, .045)), smooth=60); DM = PH@TRS((0, -.053, .049), (rad(62), 0, 0))
add('phone', cyl(.058, .022, 32, .008), CREAM, .5, m=DM)
for i in range(9): a = rad(-50+i*32); add('phone', ball(.0095, 10, 6, .5), CHOC, .3, m=DM@TRS((.040*cos(a), .040*sin(a), .021)), w=.5)
add('phone', ball(.022, 18, 8, .5), PC, .5, m=DM@TRS((0, 0, .021)))
for s in (-1, 1): add('phone', box(.03, .055, .045, .012, 3), PC, .5, m=PH@TRS((s*.045, .014, .1)))
add('handset', tube(spline([(-.11, 0, .114), (-.07, 0, .137), (0, 0, .144), (.07, 0, .137), (.11, 0, .114)], 5), .021, 14), PC, .5, m=PH@TRS((0, .014, 0)), smooth=60)
for s in (-1, 1): add('handset', lathe([(0, 0), (.032, 0), (.040, .008), (.040, .026), (.03, .044), (0, .046)], 22), PC, .5, m=PH@TRS((s*.112, .014, .082), (0, s*.12, 0)), smooth=60)
LT = TRS((nx+.185, ny+.04, nz+.170), (rad(-14), 0, -.05))
add('static', box(.29, .02, .36, .008, 3), '#f3b9a8', .15, m=LT@TRS((0, .013, 0))); surface('letter', LT, .27, .34, [400, 504], lean=2)
add('static', box(.3, .07, .035, .014, 3), OAK, .35, m=TRS((nx+.185, ny-.0, nz+.012), (0, 0, -.05)))

# mood switch
SX, SZ = -.25, 1.46
add('switch', box(.21, .045, .62, .035, 5), '#fff1dd', .4, m=TRS((SX, S-.022, SZ)), w=1.6); add('switch', box(.25, .02, .66, .03, 4), PINK, .4, m=TRS((SX, S-.01, SZ)))
for i, k in enumerate(('warm', 'purple', 'white', 'cyber', 'off')):
    z = SZ+.23-i*.115; add('switch', lathe([(.042, 0), (.051, 0), (.051, .008), (.047, .013), (.042, .010)], 28), GOLD, .8, m=TRS((SX, S-.045, z), (pi/2, 0, 0)))
    add('btn_'+k, lathe([(.041, 0), (.041, .012), (.037, .022), (.026, .030), (.013, .034), (0, .035)], 32, False), m=TRS((SX, S-.045, z), (pi/2, 0, 0)), smooth=180)
    DATA['pivots']['btn_'+k] = r4((SX, S-.045, z)); DATA['targets'][k] = [r4((SX-.055, S-.1, z-.055)), r4((SX+.055, S, z+.055))]

# ------------------------------------------------------------------ lamps
PEND = V((.1, -.1, 2.12))
prof = lambda R, h, n_: [(R*sin(pi*(i/60*.9+.05))*(1+.02*cos(i/60*n_*2*pi)), -h*cos(pi*(i/60*.9+.05))) for i in range(61)]
add('E_pendant', lathe(prof(.27, .21, 8), 64, False), m=TRS(PEND), smooth=180); add('pendant', tube([PEND+V((0, 0, .19)), (PEND.x, PEND.y, 3.05)], .009, 8), CHOC, .3, w=.4); add('pendant', cyl(.06, .05, 20, .015), GOLD, .7, m=TRS((PEND.x, PEND.y, PEND.z+.185)))
# sunset lamp in the far left corner: a thin pole whose lens throws a disc of colour on the wall; the disc itself is painted by the site (materials.ts)
DATA['suns'] = []
for k, (foot, hz_, tgt) in enumerate((((-1.50, -1.93), 1.30, (-2.1, -1.62, 1.86)),)):
    h = V((*foot, hz_)); d = (V(tgt)-h).normalized(); f = V((h.x-d.x*.05, h.y-d.y*.05, 0)); BK = '#2a292e'
    add('static', lathe([(0, 0), (.085, 0), (.088, .006), (.082, .014), (.012, .020), (0, .020)], 36, False), BK, .4, m=TRS(f), smooth=50); add('sunlamp', tube([f+V((0, 0, .015)), f+V((0, 0, hz_-.05))], .0085, 10), BK, .4, smooth=60, w=1.4)
    b = ball(.052, 26, 18); q = M.Translation(h)@d.to_track_quat('Z', 'Y').to_matrix().to_4x4(); bmesh.ops.bisect_plane(b, geom=b.verts[:]+b.edges[:]+b.faces[:], plane_co=(0, 0, .036), plane_no=(0, 0, 1), clear_outer=True); add('sunlamp', b, BK, .6, m=q, smooth=60, w=1.4)
    add('sunlamp', tube([(.0375*cos(a), .0375*sin(a), .036) for a in [i*2*pi/28 for i in range(28)]], .0045, 8, True), GOLD, .8, m=q, smooth=60); add('E_sun_%d' % k, lathe([(.036, .033), (.028, .041), (.014, .046), (0, .047)], 28, False), m=q, smooth=180)
    DATA['pivots']['sunlamp'] = DATA['pivots']['E_sun_%d' % k] = r4(f+V((0, 0, .015))); DATA['suns'].append({'p': r4(h), 'd': r4(d)}); DATA['targets']['sun-%d' % k] = [r4((h.x-.09, h.y-.09, .5)), r4((h.x+.09, h.y+.09, hz_+.08))]
FL = V((-1.80, -.12, 0)); pr = []
for i in range(97): t = i/96; pr.append((.085+.115*abs(sin(t*4*pi))**.6*(1+.018*cos(t*4*7*2*pi)), .08+t*1.46))
add('E_floor', lathe(pr, 64, False), m=TRS(FL), smooth=180); add('static', cyl(.15, .06, 30, .025), WOODC, .35, m=TRS(FL))

# ------------------------------------------------------------------ shelf + cork board, left wall
sy, sL, sd = -1.12, 1.26, .42; sx = -S+sd/2+.02
for z, t in ((.1, .06), (.5, .055), (.9, .07)): add('static', box(sd+(.03 if z > .8 else 0), sL+(.05 if z > .8 else 0), t, .024, 3), OAK, .35, PAINT, TRS((sx, sy, z)))
for y in (-sL/2+.03, sL/2-.03): add('static', box(sd-.01, .06, .82, .022, 3), WOODC, .35, PAINT, TRS((sx, sy+y, .5)))
add('static', box(.02, sL-.04, .8, 0), '#b87a55', .2, m=TRS((-S+.03, sy, .5)), w=.6)
for y in (-.52, .52): add('static', ball(.045, 14, 9), WOODC, .35, m=TRS((sx+.12, sy+y, .04)), w=.4)
def spine(cell, y, z, h, th, dep):
    b = box(dep, th, h, .014, 3); lay = b.loops.layers.uv.new('UV0'); b.normal_update()
    for f in b.faces:
        for l in f.loops:
            c = l.vert.co
            l[lay].uv = cuv(cell, min(.985, max(.015, c.y/th+.5)), min(.985, max(.015, c.z/h+.5))) if f.normal.x > .3 else (cuv(cell, .5, .985) if f.normal.z < .8 else WHITE)
    add('books', b, '#ffffff', .25, m=TRS((sx+sd/2-.045-dep/2, y, z+h/2)), keepuv=True, smooth=35, w=1.5)
yy = sy-sL/2+.075                                                          # as tall as their texture cell says, so the lettering keeps its shape
for i in range(16): spine('s%d' % i, yy+.036, .528, CELLS['s%d' % i][3]/CELLS['s%d' % i][2]*.068, .068, .26); yy += .0695
def basket(m_, c):
    add('static', lathe([(0, 0), (.13, 0), (.15, .03), (.165, .2), (.175, .23), (.16, .235), (.145, .2), (0, .18)], 30), c, .1, cord, m_, smooth=60)
    for s in (-1, 1): add('static', tube(spline([(s*.165, -.05, .17), (s*.2, -.04, .24), (s*.2, .04, .24), (s*.165, .05, .17)], 5), .013, 8), CHOC, .3, m=m_)
basket(TRS((sx+.02, sy-.38, .13)), '#e9c79c'); basket(TRS((sx+.02, sy+.02, .13)), PINK)
for i in range(3): add('static', ball(.062, 16, 10), (BUTTER, SKY, SAGE)[i], .05, cord, TRS((sx+.02+.05*cos(i*2.1), sy-.38+.06*sin(i*2.1), .36)), smooth=180)
for i, c in enumerate((SAGE, CREAM, ROSE)): add('static', box(.27-.02*i, .2, .06, .02, 3), c, .25, m=TRS((sx+.03, sy+.41, .16+i*.062), (0, 0, .08*i-.05)))
TZ = .935; TT = TRS((sx+.01, sy+.33, TZ))                                 # record player
add('static', box(.36, .46, .08, .03, 4), PINK, .35, m=TT@TRS((0, 0, .06))); add('static', cyl(.152, .018, 40, .006), CREAM, .5, m=TT@TRS((0, -.045, .1)))
for x in (-.13, .13):
    for y in (-.17, .17): add('static', ball(.022, 10, 7), CHOC, .3, m=TT@TRS((x, y, .016)), w=.4)
add('vinyl', lathe([(0, .118), (.05, .118)]+[(.052+i*.0076, .1185+(.0022 if i % 2 else 0)) for i in range(12)]+[(.142, .118), (.144, .112)], 48, False), '#3a2c34', .7, m=TT@TRS((0, -.045, 0)))
b = bmesh.new(); bmesh.ops.create_circle(b, cap_ends=True, radius=.05, segments=32); uvfit(b, 'label'); add('vinyl', b, gloss=.3, m=TT@TRS((0, -.045, .121)), smooth=0, keepuv=True, w=2)
add('tonearm', cyl(.026, .045, 18, .01), GOLD, .8, m=TT@TRS((-.11, .175, .1))); add('tonearm', tube(spline([(-.11, .175, .145), (-.02, .17, .15), (.05, .145, .145), (.08, .06, .134)], 6), .009, 10), GOLD, .8, m=TT); add('tonearm', box(.035, .026, .022, .008, 3), CHOC, .4, m=TT@TRS((.083, .055, .131)))
for i in range(2): add('static', cyl(.02, .02, 16, .008), BUTTER, .5, m=TT@TRS((.13, .13+i*.055, .098)))
COU = TRS((sx+.03, sy-.19, TZ), (0, 0, -1.02), 1.06); coupe(COU)
def cact(r, h, n=40, nz_=14):
    b = lathe([(r*(1 if t < .6 else max(0, 1-((t-.6)/.4)**2)**.5)*(.85+.15*min(1, t*5)), t*h) for t in [i/nz_ for i in range(nz_+1)]], n, False)
    for v in b.verts: k = 1-.12*(1-abs(cos(math.atan2(v.co.y, v.co.x)*4))); v.co.x *= k; v.co.y *= k
    return b
CA = TRS((sx, sy-.52, TZ-.005)); pot(CA, .07, .09, PINK); add('static', cact(.05, .13), '#6fa06a', .25, m=CA@TRS((0, 0, .07)), smooth=180); add('static', ball(.022, 12, 8, .7), PINK, .2, m=CA@TRS((0, 0, .2)))
# board
B = WALL_L(sy, 1.63); add('static', rbox(1.24, .06, 1.02, .075, .026, 1), OAK, .35, PAINT, B@TRS((0, -.02, 0))); add('static', rbox(1.12, .03, .9, .045, .010, 1), '#e6c29d', .02, cord, B@TRS((0, -.045, 0)))
for i, (x, z, c, r) in enumerate(((-.275, .215, '#ffe9a8', .012), (.275, .212, '#ffd3c6', -.010), (-.272, -.215, '#d6e8cc', -.008), (.276, -.213, '#d3e4f1', .012))):
    m_ = B@TRS((x, -.0645, z), (0, r, 0)); surface('note-%d' % (i+1), m_, .5, .396, [330, 261], c); add('static', ball(.02, 14, 9), (ROSE, SAGE, PINK, GOLD)[i], .6, m=m_@TRS((0, -.012, .172)))

# ------------------------------------------------------------------ desk, back wall
DX, DY, DZ = 1.1, 1.72, .76
add('static', box(1.82, .74, .09, .035, 4), OAK, .35, PAINT, TRS((DX, DY, DZ-.045)), w=1.2)
add('static', box(.48, .62, .64, .04, 4), WOODC, .35, PAINT, TRS((DX-.6, DY+.02, .37)))
for z in (.21, .53): add('static', box(.40, .05, .26, .022, 3), OAK, .35, PAINT, TRS((DX-.6, DY-.30, z))); add('static', tube([(DX-.66, DY-.345, z), (DX-.54, DY-.345, z)], .02, 12), GOLD, .85, smooth=60)
add('static', box(.09, .62, .7, .035, 4), CREAM, .3, m=TRS((DX+.82, DY+.02, .36)))
MX, MY, MZ, mw, mh = 1.06, 1.80, 1.26, .93, .62
add('static', box(mw+.13, .11, mh+.13, .055, 5), OAK, .4, m=TRS((MX, MY+.056, MZ))); add('static', box(mw+.02, .02, mh+.02, .008, 2), '#3a2c34', .5, m=TRS((MX, MY+.006, MZ)))
surface('monitor', TRS((MX, MY-.006, MZ)), mw, mh, [960, 640], '#ffffff', 'screen')
add('static', cyl(.05, .16, 22, .015), CREAM, .4, m=TRS((MX, MY+.07, DZ))); e = cyl(.19, .035, 36, .015); e.transform(M.Diagonal((1, .72, 1, 1))); add('static', e, CREAM, .4, m=TRS((MX, MY+.03, DZ)))
TB_ = TRS((1.80, 1.74, DZ+.285), (rad(-13), 0, -.16)); tw, th = .33, .495
add('static', rbox(tw+.055, .035, th+.055, .045, .014, 1), PINK, .4, m=TB_@TRS((0, .019, 0))); surface('tablet', TB_, tw, th, [390, 585], '#ffffff', 'tablet')
for s in (-1, 1): leg(TB_@V((s*.09, .05, .12)), (1.80+s*.13, 1.98, DZ), .016, .016, CHOC)
add('static', box(.3, .1, .03, .012, 3), CHOC, .35, m=TRS((1.80, 1.68, DZ+.015), (0, 0, -.16)))
keyboard(TRS((MX, 1.5, DZ+.002), (rad(3), 0, 0)), .48, 'kb', '#f4f5f6', loose=LOOSE)
mouse(TRS((MX+.335, 1.49, DZ+.005), (0, 0, -.08), 1.25), grp='mouse')
def cup(m_, c):
    add('static', lathe([(0, 0), (.04, 0), (.056, .012), (.064, .05), (.058, .088), (.055, .096), (.049, .096), (.048, .08), (0, .078)], 32, False), c, .5, m=m_, smooth=80)
    add('static', lathe([(0, .084), (.0485, .084)], 24, False), '#5a2f22', .8, m=m_, smooth=0); add('static', tube(spline([(.055, 0, .075), (.09, 0, .078), (.098, 0, .045), (.06, 0, .026)], 6), .013, 12), c, .5, m=m_, smooth=60)
def coaster(m_):
    for i in range(9): a = i*2*pi/9; add('static', ball(.042, 16, 10, .55), '#fff6f0', .3, m=m_@TRS((.082*cos(a), .082*sin(a), .022)), smooth=180)
    add('static', cyl(.085, .03, 24, .012), '#fff6f0', .3, m=m_)
C1 = TRS((MX-.36, 1.49, DZ)); coaster(C1); cup(C1@TRS((0, 0, .03), (0, 0, 2.6)), PINK)
GP = TRS((DX+.05, S-.145, 1.83)); gs = put(GP, 2)                              # gamepad on its stand, on the shelf
gs(puffy([(0, .045), (.045, .043), (.062, .025), (.062, -.025), (.045, -.043), (0, -.045)], .008, 6, p=9), '#e4e6ea', TRS((0, 0, .008)), .4, 180); mir(lambda s: gs(tube(spline([(s*.030, .020, .012), (s*.032, .022, .055), (s*.034, -.020, .066), (s*.034, -.034, .080)], 5), .007, 10), '#e4e6ea', g=.4, sm=180))
gamepad(GP@TRS((0, -.004, .140), (rad(68), 0, 0), 1.42), '#f6f6f4', '#26272c')
PCU = TRS((1.57, 1.47, DZ)); add('static', lathe([(0, 0), (.055, 0), (.062, .008), (.062, .10), (.07, .104), (.07, .13), (.055, .13), (.053, .03), (0, .03)], 30), SAGE, .35, m=PCU, smooth=50)
for i, (c, a) in enumerate(((BUTTER, .4), (PINK, 2.4), (SKY, 4.4))):
    m_ = PCU@TRS((.022*cos(a), .022*sin(a), .03), (.16*sin(a)*-1, .16*cos(a), 0)); add('static', cyl(.013, .16, 10, .002), c, .35, m=m_); add('static', lathe([(.013, .16), (.004, .187), (0, .19)], 10, False), CREAM, .2, m=m_, smooth=60)
# gaming PC: glass on two sides, everything that glows is on the LED channel, so it follows the chosen light
PW, PD, PH_ = .26, .46, .46; PCM = TRS((.35, 1.645, DZ)); SNOW, ASH = '#fbf9f5', '#d6d3d2'
pc = lambda bm, x, y, z, c=SNOW, g=.4, rot=(0, 0, 0), w=1.6, uv=None, sm=35: add('static', bm, c, g, uv, PCM@TRS((x, y, z), rot), smooth=sm, w=w)
for x in (-.1, .1):
    for y in (-.19, .19): pc(cyl(.02, .022, 14, .004), x, y, 0, w=.5)
pc(rbox(PW, PD, .052, .022, .014), 0, 0, .046); pc(rbox(PW, PD, .036, .022, .014), 0, 0, PH_-.018); pc(box(PW-.05, PD-.07, .004, .001, 1), 0, 0, PH_+.001, ASH, .1, uv=('box', 'cord', 2600))
pc(box(.075, PD-.004, .37, .004, 1), -PW/2+.038, 0, .255); pc(box(PW-.08, .014, .37, .004, 1), .036, PD/2-.008, .255); pc(box(.012, .012, .37, .003, 1), PW/2-.007, PD/2-.02, .255)
pc(box(.008, .25, .27, .002, 1), -.050, .06, .285, '#b9b6ba', .3); pc(box(.02, .05, .16, .005, 2), -.040, .165, .335); pc(box(.02, .11, .04, .005, 2), -.040, .07, .405); pc(box(.016, .1, .03, .004, 2), -.040, .04, .245, ASH)
pc(cyl(.036, .045, 30, .006), -.046, .085, .335, rot=(0, pi/2, 0)); glow = lambda bm, x, y, z, rot=(0, 0, 0): add('E_pc', bm, m=PCM@TRS((x, y, z), rot), smooth=60)
glow(tube([(.027*cos(a), .027*sin(a), 0) for a in [i*2*pi/28 for i in range(28)]], .0035, 6, True), .001, .085, .335, (0, pi/2, 0))
for i in range(4): y = .028-i*.015; pc(box(.04, .008, .105, .002, 1), -.026, y, .335, w=1); glow(box(.012, .009, .107, .002, 1), .0, y, .335)
pc(box(.062, .31, .118, .012, 3), .012, .055, .165); pc(box(.05, .31, .008, .003, 1), .012, .055, .232, ASH)          # graphics card, fans towards the glass
for i in range(3):
    y = -.045+i*.1; pc(tube([(.046*cos(a), .046*sin(a), 0) for a in [k*2*pi/30 for k in range(30)]], .004, 6, True), .045, y, .165, ASH, rot=(0, pi/2, 0), sm=60); pc(cyl(.044, .002, 30, .0005), .0425, y, .165, '#8f8b92', .2, (0, pi/2, 0)); pc(cyl(.014, .008, 18, .003), .044, y, .165, rot=(0, pi/2, 0))
    for k in range(9): b = box(.028, .013, .0015, 0); b.transform(TRS((.028, 0, .004), (.5, 0, .25))); pc(b, .043, y, .165, '#e9e6ea', .3, (k*2*pi/9, pi/2, 0) if False else tuple((M.Rotation(pi/2, 3, 'Y')@M.Rotation(k*2*pi/9, 3, 'Z')).to_euler()), sm=0, w=1)
def fan(x, y, z, rot, s):                                                  # lit fan: its spinning blades are drawn by the site
    pc(box(s, .02, s, .006, 2), x, y, z, rot=rot, w=1); bm = grid(1, 1, lambda u, v: ((u-.5)*s*.97, -.0115, (v-.5)*s*.97)); o = add('E_pcfan', bm, m=PCM@TRS((x, y, z), rot), smooth=0)
    for l, uv in zip(o.data.uv_layers['UV0'].data, ((0, 0), (1, 0), (1, 1), (0, 1))): l.uv = uv
for i in range(3): fan(-.005, -.155, .132+i*.118, (0, 0, .85), .115)
fan(.045, PD/2-.026, .36, (0, 0, 0), .115)
for i in range(4): pc(tube(spline([(.0, .10+i*.012, .23), (.03, .13+i*.013, .255), (.01, .16+i*.012, .285), (-.04, .165+i*.012, .29)], 5), .005, 7), 0, 0, 0, sm=60, w=.8)
for i in range(2): pc(tube(spline([(.0, .075+i*.022, .35), (.045, .05+i*.03, .385), (.04, -.02+i*.03, .41), (.03, -.06+i*.03, .445)], 6), .0085, 9), 0, 0, 0, SNOW, .3, sm=60, w=.8)
glow(box(.005, PD-.03, .005, .001, 1), PW/2-.012, 0, .076); glow(box(PW-.09, .005, .005, .001, 1), .035, -PD/2+.012, .076); glow(box(.005, PD-.06, .005, .001, 1), PW/2-.02, 0, .424)
for i in range(3): pc(cyl(.005, .003, 10, .001), .02+i*.022, -PD/2-.001, .046, '#3a3a40', .3, (pi/2, 0, 0), w=.6)
pc(tube([(.011*cos(a), 0, .011*sin(a)) for a in [i*2*pi/18 for i in range(18)]], .002, 6, True), -.03, -PD/2-.001, .046, '#8d8a90', .5)
for a, b, c, d in ((V((PW/2-.001, -PD/2+.004, .072)), V((0, PD-.022, 0)), V((0, 0, .355)), 0), (V((-.052, -PD/2+.002, .072)), V((PW/2+.051, 0, 0)), V((0, 0, .355)), 1)):
    bm = grid(1, 1, lambda u, v: a+b*u+c*v); o = add('glass', bm, m=PCM, smooth=0)
    for l, uv in zip(o.data.uv_layers['UV0'].data, ((0, 0), (1, 0), (1, 1), (0, 1))): l.uv = uv
# headset resting on the PC
HS = PCM@TRS((.0, -.02, PH_-.003), (rad(-7), 0, .62), 1.12); hs = lambda bm, c, q=M.Identity(4), g=.45, uv=None: add('static', bm, c, g, uv, HS@q, smooth=60, w=1.7)
arc = lambda r, a0, a1, n=22: [(r*sin(a), 0, .062+r*1.12*cos(a)) for a in [a0+(a1-a0)*i/n for i in range(n+1)]]
def band(r, a0, a1, th, wd): b = tube(arc(r, a0, a1), th, 12); b.transform(M.Diagonal((1, wd/th, 1, 1))); return b
hs(band(.104, -1.25, 1.25, .0075, .023), SNOW); hs(band(.094, -1.05, 1.05, .0085, .020), INK, g=.1, uv=weave)
for q in (-1, 1):
    CU = TRS((q*.088, 0, .058), (0, q*pi/2+q*.10, 0)); cup_ = lathe([(0, -.004), (.040, -.004), (.043, .004), (.041, .018), (.030, .028), (0, .031)], 34, False); cup_.transform(M.Diagonal((1.22, .98, 1, 1))); hs(cup_, SNOW, CU)
    pad = tube([(.036*1.2*cos(a), .034*sin(a), -.012) for a in [i*2*pi/30 for i in range(30)]], .012, 10, True); hs(pad, INK, CU, .1, weave); hs(cyl(.03, .004, 24, .001), '#111014', CU@TRS((0, 0, -.012)), .05)
    for y in (-.017, .017): hs(tube([(q*.108, y, .058), (q*.112, y, .09), (q*.103, y, .118)], .0024, 6), '#34333a')
    hs(box(.012, .046, .022, .005, 2), SNOW, TRS((q*.106, 0, .112), (0, q*.35, 0))); hs(cyl(.009, .012, 16, .003), ASH, CU@TRS((.026, 0, .024)))
hs(tube(spline([(-.105, -.028, .040), (-.106, -.066, .022), (-.085, -.098, .018), (-.055, -.112, .022)], 7), .0036, 8), INK); hs(ball(.013, 16, 11, .85), INK, TRS((-.050, -.113, .023)), .05, weave)
# shelf, books, trailing plants, neon
add('static', box(1.62, .27, .06, .025, 4), OAK, .35, PAINT, TRS((DX, S-.135, 1.80)))
for x in (-.55, .55): add('static', tube(spline([(DX+x, S-.02, 1.62), (DX+x, S-.1, 1.68), (DX+x, S-.17, 1.77)], 5), .02, 10), GOLD, .8, smooth=60)
add('E_led', box(1.5, .016, .014, .005), m=TRS((DX, S-.05, 1.762))); add('E_led', box(1.7, .012, .016, .005), m=TRS((DX, S-.02, DZ-.06)))
def pothos2(p, drops, seed, pc, sc_=1.35):
    r = random.Random(seed); p = V(p); pot(TRS(p), .09, .125, pc, .35)
    for dx, dy, L in drops:
        e = p+V((dx, dy, .11)); pts = spline([p+V((0, 0, .11)), p+V((dx*.6, dy*.6, .18)), e, e+V((dx*.12, dy*.12, -L*.5)), e+V((r.uniform(-.03, .03), dy*.05, -L))], 6); add('static', tube(pts, .006, 6), '#7ba36c', .3, w=.3)
        for k in range(3, len(pts), 2): a = r.random()*6.28; s = r.uniform(.075, .1)*sc_; add('static', leaf(s, s*.56, .5, .10, 0, 4, 9), r.choice(('#6fa268', '#83b377', '#5f935f')), .3, m=aim(pts[k], (cos(a)*.8+(.5 if p.x < 0 else 0), sin(a)*.5-.5, -.35)), smooth=180, w=.5)
    for k in range(11): a = k*2.4; add('static', leaf(.12*sc_, .066*sc_, .6, .10, 0, 4, 9), ('#6fa268', '#83b377', '#5f935f')[k % 3], .3, m=aim(p+V((.02*cos(a), .02*sin(a), .12)), (cos(a), sin(a), .8)), smooth=180, w=.5)
pothos2((DX-.68, S-.14, 1.83), ((-.05, -.12, .42), (.05, -.12, .22)), 3, CREAM); pothos2((DX+.66, S-.14, 1.83), ((.09, -.1, .5), (-.05, -.13, .3)), 9, PINK)
for i, (c, h, t) in enumerate(((ROSE, .23, .055), (BUTTER, .2, .06), (SAGE, .24, .05), (SKY, .21, .055))): add('tome-%d' % i, box(t, .16, h, .016, 3), c, .25, m=TRS((DX-.42+i*.062, S-.13, 1.83+h/2))); DATA['pivots']['tome-%d' % i] = r4((DX-.42+i*.062, S-.21, 1.83))
GB = TRS((DX+.36, S-.13, 1.83), (0, 0, -.12)); add('static', box(.13, .05, .2, .022, 4), '#d8c8e6', .35, m=GB@TRS((0, 0, .1)), w=2); add('static', box(.09, .008, .07, .003, 2), '#7f9a5c', .5, m=GB@TRS((0, -.026, .14)), w=2)
for x, z in ((.028, .06), (.045, .078)): add('static', ball(.011, 10, 7, .6), ROSE, .4, m=GB@TRS((x, -.026, z), (pi/2, 0, 0)), w=2)
add('static', box(.036, .012, .012, .004, 2), CHOC, .4, m=GB@TRS((-.032, -.027, .068)), w=2); add('static', box(.012, .012, .036, .004, 2), CHOC, .4, m=GB@TRS((-.032, -.027, .068)), w=2)
ring = lambda x, a0=0, a1=2*pi, n=16: [(x+.18*cos(a), .28+.28*sin(a)) for a in [a0+(a1-a0)*i/n for i in range(n+1)]]
GLYPH = {'f': (.33, [[(.33, .95), (.24, 1), (.14, .94), (.11, .78), (.11, .4), (.11, 0)], [(0, .56), (.30, .56)]]), 'u': (.36, [[(0, .56), (0, .24), (.05, .06), (.17, 0), (.30, .07), (.36, .24)], [(.36, .56), (.36, 0)]]), 'l': (0, [[(0, 1), (0, .5), (0, 0)]]),
    's': (.31, [[(.30, .47), (.22, .55), (.10, .55), (.02, .45), (.07, .34), (.23, .25), (.30, .13), (.21, .01), (.09, 0), (0, .09)]]), 't': (.29, [[(.12, .84), (.12, .5), (.12, .16), (.18, .02), (.29, .02)], [(0, .56), (.28, .56)]]), 'a': (.36, [ring(.18), [(.36, .56), (.36, 0)]]),
    'c': (.31, [ring(.18, .75, 2*pi-.75, 12)]), 'k': (.31, [[(0, 1), (0, .5), (0, 0)], [(.29, .55), (0, .22)], [(.10, .335), (.31, 0)]])}
WORD, NS, NGAP = 'fullstack', .21, .245; nw = sum(GLYPH[c][0] for c in WORD)+NGAP*(len(WORD)-1); cx_ = 0
for c in WORD:
    for s in GLYPH[c][1]:
        q = spline([((cx_+x-nw/2)*NS, 0, (z-.5)*NS) for x, z in s], 3); add('E_neon', tube(q, .0125, 10), m=WALL_B(DX+.04, 2.235, .06), smooth=180)
        for e in (q[0], q[-1]): add('E_neon', ball(.0125, 10, 6), m=WALL_B(DX+.04, 2.235, .06)@TRS(e), smooth=180)
    cx_ += GLYPH[c][0]+NGAP
nw *= NS

# ------------------------------------------------------------------ the name, on a wooden sign that hangs beside the dirt track; in soft relief
CAPS = {'E': (.66, [[(0, 0), (0, .5), (0, 1)], [(0, 1), (.66, 1)], [(0, .52), (.56, .52)], [(0, 0), (.66, 0)]]), 'R': (.74, [[(0, 0), (0, .5), (0, 1)], [(0, 1), (.40, 1), (.64, .92), (.72, .73), (.64, .54), (.40, .46), (0, .46)], [(.42, .46), (.74, 0)]]),
    'I': (0, [[(0, 0), (0, .5), (0, 1)]]), 'Í': (0, [[(0, 0), (0, .5), (0, 1)], [(-.01, 1.28), (.17, 1.43)]]), 'C': (.80, [[(.46+.46*cos(a), .5+.5*sin(a)) for a in [.80+(2*pi-1.60)*i/14 for i in range(15)]]]),
    'M': (.94, [[(0, 0), (0, 1)], [(0, 1), (.47, .30)], [(.47, .30), (.94, 1)], [(.94, 1), (.94, 0)]]), 'A': (.88, [[(0, 0), (.44, 1)], [(.44, 1), (.88, 0)], [(.16, .34), (.72, .34)]]), 'T': (.80, [[(0, 1), (.80, 1)], [(.40, 1), (.40, 0)]]),
    'N': (.78, [[(0, 0), (0, 1)], [(0, 1), (.78, 0)], [(.78, 0), (.78, 1)]]), 'Z': (.76, [[(0, 1), (.76, 1)], [(.76, 1), (0, 0)], [(0, 0), (.76, 0)]])}       # low and wide capitals; the unit is the height
SGP = (-1.70, 3.42); SG = TRS(st(*SGP, ground(*SGP)), (0, 0, pi/4-.06)); BOARD = '#b57f52'
for s in (-1, 1): add('shell', tube([SG@V((s*.77, 0, -.05)), SG@V((s*.77, 0, 1.09))], .036, 12), POST, .2, wood, smooth=60, w=.7); add('shell', ball(.044, 16, 10, .7), POST, .2, m=SG@TRS((s*.77, 0, 1.09)), smooth=180, w=.7)
add('shell', tube([SG@V((-.87, 0, 1.0)), SG@V((.87, 0, 1.0))], .026, 12), POST, .2, wood, smooth=60, w=.7)
add('sign', rbox(1.32, .055, .56, .10, .020, 1), BOARD, .2, wood, SG@TRS((0, 0, .63)), smooth=60, w=1); DATA['pivots']['sign'] = r4(SG@V((0, 0, 1.0)))
for s in (-1, 1): add('sign', tube([SG@V((s*.44, 0, .89)), SG@V((s*.44, 0, 1.02))], .013, 8), '#efe0c2', .1, smooth=60, w=.6); add('sign', tube([SG@V((s*.44, .034*cos(a), 1.0+.034*sin(a))) for a in [i*2*pi/18 for i in range(18)]], .011, 7, True), '#efe0c2', .1, smooth=60, w=.6)
for word, z0 in (('ERIC', .690), ('MARTÍNEZ', .420)):                        # every letter is one soft relief: strokes fused into a single skin, then laid flat on the board
    k, gap, r_ = .150, .31, .0172; wd = sum(CAPS[c][0] for c in word)+gap*(len(word)-1); x0 = -wd/2
    for c in word:
        b = bmesh.new()
        for s in CAPS[c][1]:
            q = spline([((x0+x)*k, 0, z0+z*k) for x, z in s], 4)
            for p_, piece in [(V((0, 0, 0)), tube(q, r_, 16)), (q[0], ball(r_, 16, 12)), (q[-1], ball(r_, 16, 12))]:
                piece.transform(M.Translation(p_)); t_ = bpy.data.meshes.new('t'); piece.to_mesh(t_); piece.free(); b.from_mesh(t_); bpy.data.meshes.remove(t_)
        b = fuse(b, .0026, 6, .16); b.transform(M.Translation((0, -.0265, 0))@M.Diagonal((1, .78, 1, 1)))
        bmesh.ops.bisect_plane(b, geom=b.verts[:]+b.edges[:]+b.faces[:], plane_co=(0, -.0265, 0), plane_no=(0, 1, 0), clear_outer=True)
        lp = b.loops.layers.uv.new('LMP')                                   # seen from the front in one piece, so the light has no seams either
        for f in b.faces:
            for l in f.loops: l[lp].uv = (l.vert.co.x, l.vert.co.z)
        add('sign', b, '#fff6e4', .15, m=SG.copy(), smooth=180, w=1.8, keep=True); x0 += CAPS[c][0]+gap

# desk chair (swivels): white frame, black mesh; it looks towards +Y before turning
CP = V((.36, .90, 0)); CR = TRS(CP, (0, 0, -.42)); FR, BLK = '#f8f6f2', '#2d2b30'
ch = lambda bm, c, q=M.Identity(4), g=.4, uv=None, sm=60, w=1.2: add('chair', bm, c, g, uv, CR@q, smooth=sm, w=w)
for i in range(5):
    a = i*2*pi/5+.3; d = V((cos(a), sin(a), 0)); b = tube(spline([d*.03+V((0, 0, .125)), d*.15+V((0, 0, .115)), d*.285+V((0, 0, .078))], 6), .034, 12, rf=lambda k: 1-.35*k); ch(b, FR)
    e = d*.285; ch(cyl(.012, .03, 10, .003), BLK, TRS(e+V((0, 0, .05))), w=.5)
    for q in (-1, 1): ch(cyl(.031, .02, 20, .006), BLK, TRS(e+V((-d.y*(.006 if q > 0 else -.026), d.x*(.006 if q > 0 else -.026), .031)), (pi/2, 0, a)), w=.6)
ch(cyl(.05, .07, 24, .012), FR, TRS((0, 0, .09))); ch(cyl(.036, .12, 22, .006), FR, TRS((0, 0, .15)), w=.6); ch(cyl(.022, .15, 18, .004), BLK, TRS((0, 0, .25)), .6, w=.5)
ch(box(.2, .22, .045, .014, 3), BLK, TRS((0, -.01, .405)), w=.5); ch(tube([(.1, .04, .405), (.24, .05, .40)], .007, 8), BLK, w=.5); ch(box(.035, .02, .05, .008, 2), BLK, TRS((.245, .05, .385)), w=.5)
st_ = box(.50, .48, .10, .046, 6)
for v in st_.verts: v.co.z += .02*(abs(v.co.x)/.25)**2-.035*max(0, v.co.y-.1)/.14*(v.co.y > .1); v.co.x *= 1-.10*max(0, -v.co.y)/.24
ch(st_, BLK, TRS((0, .02, .475)), .08, weave); ch(box(.43, .40, .035, .014, 3), FR, TRS((0, .01, .425)))
# back: shield shaped frame, leaning back; bp(x, z) puts a drawing of it on the curved plane
bp = lambda x, z, o=0: V((x, -.215-.16*(z-.5)+.5*x*x+.05*sin((z-.5)*5)+o, z))
OUTL = [(-.13, .56), (-.175, .68), (-.225, .86), (-.235, .985), (-.20, 1.035), (0, 1.045), (.20, 1.035), (.235, .985), (.225, .86), (.175, .68), (.13, .56), (0, .545)]
lo_ = spline([V((x, z, 0)) for x, z in OUTL+[OUTL[0]]], 7)[:-1]; fr = tube([bp(p.x, p.y) for p in lo_], .021, 10, True); ch(fr, FR, sm=180)
def mesh_(u, v):
    z = .555+v*.485; xs = [abs(a.x+(b.x-a.x)*(z-a.y)/(b.y-a.y)) for a, b in zip(lo_, lo_[1:]) if (a.y-z)*(b.y-z) <= 0 and a.y != b.y]; w = max(xs) if xs else .1; return bp((u*2-1)*w, z, .004)
ch(grid(18, 16, mesh_, lm=(.45, .49)), '#3a383e', g=.1, uv=('box', 'cord', 1500), sm=180)
for q in (-1, 1): ch(tube(spline([bp(q*.222, .90, -.012), bp(q*.15, .80, -.035), bp(q*.055, .70, -.05), bp(q*.035, .56, -.055), V((q*.03, -.15, .43))], 7), .021, 10), FR, sm=180)
ch(box(.115, .035, .14, .016, 4), FR, TRS(bp(0, .665, -.05), (rad(9), 0, 0))); ch(cyl(.032, .022, 26, .006), '#9d9ba3', TRS(bp(0, .69, -.064), (pi/2, 0, 0)), .6)
lum = grid(14, 6, lambda u, v: bp((u*2-1)*.165, .635+v*.115, .02+.012*sin(v*pi)), lm=(.33, .12)); ch(lum, FR, sm=180)
for q in (-1, 1): ch(tube([bp(q*.045, 1.03, -.008), bp(q*.04, 1.12, -.012)], .011, 9), FR)                       # headrest
hr = box(.27, .05, .125, .024, 5)
for v in hr.verts: v.co.y += 1.1*v.co.x**2; v.co.x *= 1+.5*(v.co.z)
ch(hr, FR, TRS(bp(0, 1.165, .0), (rad(8), 0, 0))); hp = box(.225, .03, .09, .014, 4)
for v in hp.verts: v.co.y += 1.1*v.co.x**2; v.co.x *= 1+.5*(v.co.z)
ch(hp, BLK, TRS(bp(0, 1.165, .024), (rad(8), 0, 0)), .08, weave)
for q in (-1, 1):                                                          # arms
    ch(tube(spline([(q*.19, -.04, .42), (q*.27, -.07, .43), (q*.292, -.10, .54), (q*.292, -.07, .645)], 7), .026, 12, rf=lambda k: 1-.15*k), FR, sm=180); ch(cyl(.036, .04, 24, .008), FR, TRS((q*.292-.02, -.10, .55), (0, pi/2, 0)))
    ch(box(.055, .25, .024, .010, 3), FR, TRS((q*.292, .035, .662), (rad(5), 0, 0))); ch(box(.075, .26, .026, .012, 4), BLK, TRS((q*.292, .035, .684), (rad(5), 0, 0)), .1, weave)

# ------------------------------------------------------------------ rug, table with the CV, beanbag, plants
RG = V((.42, -.55, 0))
for i in range(11): r_ = .06+i*.093; add('shell', tube([(RG.x+r_*cos(a), RG.y+r_*sin(a), .018) for a in [k*2*pi/72 for k in range(72)]], .048, 8, True), ('#eba391', '#f3bcab', CREAM)[(0, 0, 1, 2, 1, 0, 0, 1, 2, 1, 0)[i]], .02, None, smooth=180)
TB = V((.42, -.55, .03)); tz = .42
add('static', lathe([(0, 0), (.40, 0), (.44, .02), (.45, .045), (.44, .07), (.41, .085), (0, .085)], 56), OAK, .4, PAINT, TRS(TB+V((0, 0, tz-.085))), smooth=60, w=1.3)
for a in (.5, 2.6, 4.7): leg(TB+V((.22*cos(a), .22*sin(a), tz-.07)), TB+V((.31*cos(a), .31*sin(a), 0)), .05, .032, WOODC)
CL = TRS(TB+V((-.05, .0, tz)), (0, 0, .07)); add('clipboard', rbox(.37, .5, .022, .04, .009), CHOC, .35, m=CL@TRS((0, 0, .01)))
surface('cv', CL@TRS((0, -.022, .0245))@LAY, .315, .42, [420, 560], lean=16); add('clipboard', box(.317, .422, .003, 0), '#efe0c6', .05, m=CL@TRS((0, -.022, .0222)))
add('clipboard', box(.13, .045, .024, .01, 4), GOLD, .8, m=CL@TRS((0, .222, .03))); add('clipboard', ball(.018, 14, 9), GOLD, .8, m=CL@TRS((0, .245, .04)))
PN = TT2 = TRS(TB+V((.22, -.12, tz+.018)), (0, pi/2, 1.35)); add('static', cyl(.017, .15, 16, .006), PINK, .4, m=PN, w=2); add('static', cyl(.0185, .012, 16, .003), GOLD, .8, m=PN@TRS((0, 0, .06)), w=2); add('static', lathe([(.012, 0), (.009, -.014), (.002, -.034), (0, -.035)], 14, False), GOLD, .8, m=PN, smooth=60)
C2 = TRS(TB+V((.26, .17, tz))); coaster(C2); cup(C2@TRS((0, 0, .03), (0, 0, .4)), BUTTER); MUG = C2.translation+V((0, 0, .13))
BG = TRS((-.72, -1.40, 0), (0, 0, .62))                                    # bean bag: a plump round cushion with a low, soft back
def bag(u, v):
    a = u*2*pi; back = max(0, cos(a)); pk = (.5+.5*cos(a))**1.7               # a = 0 is the back
    hr_ = .37+.20*pk; rr = .47-.03*pk
    ctl = [(0, 0), (.28, 0), (.42, .030), (.505, .125), (.520, .235), (rr+.015, hr_-.085), (rr-.060, hr_-.012), (rr-.150, hr_-.002), (rr-.240, hr_-.045-.03*pk), (.140, .300+.055*pk), (.065, .288), (0, .285)]
    x = v*(len(ctl)-1); i = min(len(ctl)-2, int(x)); f = x-i; g3 = lambda k: V((*ctl[max(0, min(len(ctl)-1, k))], 0)); p0, p1, p2, p3 = g3(i-1), g3(i), g3(i+1), g3(i+2)
    p = .5*((2*p1)+(p2-p0)*f+(2*p0-5*p1+4*p2-p3)*f*f+(3*p1-p0-3*p2+p3)*f**3); r_, z = max(0, p.x), p.y; inn = step(.60, .75, v)*step(1, .86, v)
    seam = sum(math.exp(-((math.atan2(sin(a-q), cos(a-q)))/.035)**2) for q in (.95, -.95, 2.3, -2.3))*step(.12, .2, v)*step(.66, .52, v)
    fold = inn*(.020*sin(a*7+1.5*sin(a*2))*.35+.010*noise.noise((cos(a)*2.4, sin(a)*2.4, z*7)))+.014*noise.noise((cos(a)*2, sin(a)*2, z*4+5))*step(.1, .3, v); r_ = r_*(1-.028*seam)+(fold if r_ > .02 else 0)
    ce = -.03*step(.62, 1, v); return (r_*sin(a)*1.02, r_*cos(a)*1.0+ce, max(0, z+inn*.005*sin(a*5+2)))
bb = grid(120, 66, bag, lm=(2.6, 1.5), wrap=True); bmesh.ops.remove_doubles(bb, verts=bb.verts[:], dist=1e-4); bmesh.ops.recalc_face_normals(bb, faces=bb.faces[:]); bmesh.ops.smooth_vert(bb, verts=bb.verts[:], factor=.4, use_axis_x=True, use_axis_y=True, use_axis_z=True)
add('static', bb, '#868994', .05, ('box', 'weave', 420), BG, smooth=180, w=1.2, keep=True)
for s in (0, 1): slide(TRS((-.93+s*.205, -.07+s*.055, 0), (0, 0, -2.42-s*.12), 1.18), 'slide-%d' % s); DATA['pivots']['slide-%d' % s] = r4((-.93+s*.205, -.07+s*.055, 0))
MO = V((1.68, -1.62, 0)); pot(TRS(MO), .2, .26, PINK, .35)
for i in range(11):
    a = i*2.399; rr = .12+.24*(1-i/14); h = .38+.42*i/11; tip = MO+V((rr*cos(a), rr*sin(a), h)); add('static', tube(spline([MO+V((0, 0, .2)), MO+V((rr*.25*cos(a), rr*.25*sin(a), .2+h*.45)), tip], 5), .012, 8), '#7ba36c', .3, w=.5)
    s = rng.uniform(.85, 1.1); add('static', monstera(.29*s, .6), rng.choice(('#6fa268', '#83b377', '#5f935f')), .35, m=aim(tip, (cos(a), sin(a), .2), rng.uniform(-.3, .3)), smooth=180, w=.8)
P2 = TRS((1.22, -1.86, 0)); pot(P2, .11, .14, BUTTER, .35); add('static', cact(.075, .24), '#6fa06a', .25, m=P2@TRS((0, 0, .11)), smooth=180); add('static', ball(.034, 12, 8, .7), PINK, .2, m=P2@TRS((0, 0, .355)))
pothos2((-1.86, -1.93, 1.62), ((.12, -.03, .35), (.05, .11, .25), (.09, -.1, .5)), 21, CREAM, 1.2)
for a in (0, 2.1, 4.2): add('static', tube([(-1.86+.085*cos(a), -1.93+.085*sin(a), 1.73), (-1.86, -1.93, 2.3)], .005, 6), CHOC, .2, w=.3)
add('static', tube(spline([(-S, -1.93, 2.34), (-1.95, -1.93, 2.36), (-1.86, -1.93, 2.3)], 5), .014, 10), GOLD, .8)
CK = TRS((.27, S-.03, 2.02)) if False else WALL_L(-.13, 2.06); add('static', cyl(.17, .06, 44, .025), PINK, .4, m=CK@TRS((0, 0, 0), (pi/2, 0, 0))); add('static', cyl(.135, .008, 44, .002), '#fff6e6', .3, m=CK@TRS((0, -.056, 0), (pi/2, 0, 0)))
for i in range(12): a = i*pi/6; add('static', ball(.011 if i % 3 == 0 else .006, 8, 6, .5), CHOC, .3, m=CK@TRS((.108*sin(a), -.064, .108*cos(a)), (pi/2, 0, 0)), w=.4)
add('clock_h', box(.019, .008, .068, .004, 2), CHOC, .4, m=CK@TRS((0, -.071, .026))); add('clock_m', box(.013, .008, .105, .004, 2), CHOC, .4, m=CK@TRS((0, -.081, .043))); add('clock_s', box(.005, .005, .125, .002, 1), ROSE, .4, m=CK@TRS((0, -.0885, .040))); add('static', ball(.013, 12, 8, .6), GOLD, .8, m=CK@TRS((0, -.090, 0), (pi/2, 0, 0)))

# ------------------------------------------------------------------ data for the site
P = {'chair': CP, 'vinyl': TT@V((0, -.045, .1)), 'tonearm': TT@V((-.11, .175, .1)), **{k: v[0] for k, v in CATS.items()}, 'clock_s': CK@V((0, -.07, 0)), 'handset': PH@V((0, .014, .11)), 'clock_h': CK@V((0, -.07, 0)), 'clock_m': CK@V((0, -.07, 0))}
P.update({'pendant': V((PEND.x, PEND.y, 3.05)), 'E_pendant': V((PEND.x, PEND.y, 3.05)), 'mouse': V((MX+.335, 1.49, DZ)), 'coupe': COU.translation})
for k, v in P.items(): DATA['pivots'][k] = r4(v)
DATA['lamps'] = [r4(PEND), r4(FL+V((0, 0, .8))), r4(ORB), r4((DX, S-.1, 1.76)), r4((3, -4, 6)), r4((-1, S-.1, 2.2))]; DATA['lantern'] = r4(LANT)
DATA['mugs'] = [r4(MUG), r4(C1.translation+V((0, 0, .13)))]; DATA['neon'] = r4((DX+.04, S-.06, 2.22))
DATA['spots'] = {'about': r4((-.95, .12, .42)), 'skills': r4((-1.95, sy, 2.26)), 'projects': r4((MX+.2, MY, 1.72)), 'resume': r4((TB.x, TB.y, .72)), 'contact': r4((nx+.12, ny, .98)), 'lights': r4((SX, S-.05, SZ+1.12))}
T = DATA['targets']; T.update({**{k: [r4(v[0]-V((.24, .27, .02))), r4(v[0]+V((.30, .27, .27)))] for k, v in CATS.items()}, **{'photo-%d' % i: [r4(p-V((.1, .02, .08))), r4(p+V((.1, .05, .09)))] for i, p in enumerate(PHOTOS)}, 'about': [[-2.0, .1, .1], [-.58, 2.05, 1.2]], 'vinyl': [r4((-S, sy+.08, .93)), r4((-1.62, sy+.58, 1.12))], 'skills': [r4((-S, sy-.66, 0)), r4((-1.62, sy+.66, 2.16))],
    'projects': [[.2, 1.34, .7], [2.02, S, 1.66]], 'resume': [r4((TB.x-.45, TB.y-.45, 0)), r4((TB.x+.45, TB.y+.45, .62))], 'orb': [r4(ORB-V((.16, .16, .18))), r4(ORB+V((.16, .16, .09)))], 'contact': [[-.6, 1.56, 0], [.1, S, .94]],
    'lights': [r4((SX-.15, S-.12, SZ-.36)), r4((SX+.15, S, SZ+.36))], 'pendant': [r4(PEND-V((.3, .3, .24))), r4(PEND+V((.3, .3, .26)))], 'floor': [r4(FL-V((.21, .21, 0))), r4(FL+V((.21, .21, 1.56)))], 'chair': [r4(CP-V((.33, .33, 0))), r4(CP+V((.33, .33, 1.22)))], 'neon': [r4((DX+.04-nw/2, S-.12, 2.11)), r4((DX+.04+nw/2, S, 2.36))]})
T.update({'curtains': [r4((-S, wy-.84, wz-.57)), r4((-S+.21, wy+.84, wz+.74))], 'tomes': [r4((DX-.46, S-.22, 1.83)), r4((DX-.20, S-.04, 2.08))], 'keyboard': [r4((MX-.25, 1.38, DZ)), r4((MX+.25, 1.62, DZ+.07))], 'mouse': [r4((MX+.28, 1.40, DZ)), r4((MX+.39, 1.58, DZ+.07))],
    'slippers': [[-1.06, -.25, 0], [-.60, .09, .14]], 'coupe': [r4(COU.translation-V((.14, .15, 0))), r4(COU.translation+V((.14, .15, .11)))]})
json.dump(DATA, open(os.path.join(ROOT, 'src/scripts/world/scene.json'), 'w'), indent=1)

# ------------------------------------------------------------------ join groups
MOVERS = ('curtain', 'tie', 'tail', 'slide', 'key-', 'mouse', 'tome', 'sign')      # the site moves these far enough to show what is behind them
EM = {'E_window': ('#8fc3e8', 1), 'E_fairy': ('#ffc46b', 6), 'E_orb': ('#ffb06a', 3), 'E_pendant': ('#ffb06a', 2.5), 'E_floor': ('#ffa25a', 2.2), 'E_led': ('#c890ff', 5), 'E_neon': ('#ff7fb4', 5), 'E_pc': ('#c890ff', 5), 'E_pcfan': ('#c890ff', 2), 'E_lantern': ('#ffb45a', 4), 'screen': ('#dfe8ff', .8), 'tablet': ('#dfe8ff', .8)}
report = {}
for g, parts in PARTS.items():
    kind = 'COL_Emissive' if g in EM or g.startswith('btn') else ('COL_Static' if g in ('static', 'shell') else 'COL_Interactive')
    for o in parts: cols[kind].objects.link(o)
    bpy.ops.object.select_all(action='DESELECT')
    for o in parts: o.select_set(True)
    bpy.context.view_layer.objects.active = parts[0]
    if len(parts) > 1: bpy.ops.object.join()
    o = bpy.context.view_layer.objects.active; o.name = o.data.name = 'R_'+g
    p = V(DATA['pivots'][g]) if g in DATA['pivots'] else V((0, 0, 0)); o.data.transform(M.Translation(-p)); o.location = p
    o.data.materials.clear(); o.data.materials.append(emis_mat('M_'+g, *EM.get(g, ('#ffddaa', 1))) if kind == 'COL_Emissive' else (MA if g == 'shell' else MB))
    if g.startswith(MOVERS): o['mover'] = 1
    if g.startswith(('tail', 'mouse')): o.visible_shadow = o.visible_diffuse = False     # they slide over cloth and desk: a baked shadow would stay behind
    if g == 'mouse':                                                                      # a smaller stand-in keeps the contact shadow, always under the real one
        q = o.copy(); q.data = o.data.copy(); q.name = q.data.name = 'B_mouse'; q.data.transform(M.Diagonal((.74, .80, .9, 1))); q.visible_shadow = q.visible_diffuse = True; cols['COL_BakeOnly'].objects.link(q)
    if g.startswith('E_') or g in ('screen', 'tablet'): o.visible_shadow = False
    o.data.calc_loop_triangles(); report[g] = len(o.data.loop_triangles)

# ------------------------------------------------------------------ light rig, one group per lightmap channel ("window" is the sky + sun)
wld = bpy.data.worlds.get('R_World') or bpy.data.worlds.new('R_World'); wld.use_nodes = True; sc.world = wld; wld.node_tree.nodes['Background'].inputs[0].default_value = (1, 1, 1, 1); wld.node_tree.nodes['Background'].inputs[1].default_value = .55
def light(ch, kind, loc, e, size=.1, rot=(0, 0, 0), sy=None):
    l = bpy.data.lights.new('R_L_'+ch, kind); l.energy = e
    if kind == 'AREA':
        l.size = size
        if sy: l.shape = 'RECTANGLE'; l.size_y = sy
    elif kind == 'SUN': l.angle = size
    else: l.shadow_soft_size = size
    o = bpy.data.objects.new('R_L_'+ch, l); o.location = loc; o.rotation_euler = rot; o['channel'] = ch; cols['COL_Lights'].objects.link(o); return o
light('pendant', 'POINT', PEND, 70, .2)
for i in range(4): light('floor', 'POINT', FL+V((.02, 0, .08+1.46*(i+.5)/4)), 13, .12)
light('orb', 'POINT', ORB+V((0, 0, -.02)), 26, .10)
light('led', 'AREA', (DX, S-.05, 1.75), 12, 1.5, (0, 0, 0), .03); light('led', 'AREA', (DX, S-.03, DZ-.06), 9, 1.7, (rad(-25), 0, 0), .03)
light('led', 'AREA', (MX, S-.06, MZ), 12, .8, (rad(90), 0, 0), .5); light('led', 'AREA', (DX+.04, S-.1, 2.235), 8, nw, (rad(-90), 0, 0), .25); light('led', 'AREA', (DX+.04, S-.09, 2.235), 5, nw, (rad(90), 0, 0), .25)
for q in (PCM@V((.07, -.10, .39)), PCM@V((.09, .02, .10))): light('led', 'POINT', q, .55, .03)          # inside the PC
light('led', 'AREA', PCM@V((PW/2+.02, 0, .25)), 3.5, .4, (0, rad(-90), 0), .34)
light('led', 'AREA', (MX, MY-.02, MZ), 5, mw, (rad(-90), 0, 0), mh)
s = light('window', 'SUN', (4, -4, 6), 2.4, .16); s.rotation_euler = V((-.62, .55, -.78)).to_track_quat('-Z', 'Y').to_euler()
for p in BULBS: light('fairy', 'POINT', p+V((0, -.05, 0)), 1.3, .03)
light('fairy', 'POINT', LANT, 9, .07)
cd = bpy.data.cameras.new('R_CAM'); cd.lens_unit = 'FOV'; co = bpy.data.objects.new('R_CAM_Overview', cd); cols['COL_Lights'].objects.link(co); sc.camera = co
result = {'tris': report, 'total': sum(report.values())}
