"""The field the room stands on: a floating island of red earth planted with blue agave, in rows.
Executed by build_room.py.  Field coordinates: s = to the right of the overview camera, t = towards it."""
SIDE = V((1, 1, 0)).normalized()
def st(s, t, z=0): return V((ISO.x*t+SIDE.x*s, ISO.y*t+SIDE.y*s, z))
def ts(x, y): return (x+y)*.70711, (x-y)*.70711
GZ = -.30                                         # height of the soil
g_ = random.Random(23); fbm = lambda x, y, k=1.0, o=0.0: noise.noise((x*k+o, y*k, o*1.7))
mixc = lambda a, b, k: [p+(q-p)*max(0, min(1, k)) for p, q in zip(a, b)]
step = lambda a, b, x: (lambda k: k*k*(3-2*k))(max(0, min(1, (x-a)/(b-a))))
def rim(a):
    """island outline, polar around (0, 1)"""
    c, s_ = cos(a), sin(a); return (1/((abs(c)/5.0)**2.4+(abs(s_)/(3.9 if s_ > 0 else 3.0))**2.4)**(1/2.4))*(1+(.022*sin(a*5+1)+.012*sin(a*9))*(1-max(0, s_)**6))
edge = lambda s, t: math.hypot(s, t-1)/rim(math.atan2(t-1, s))               # 0 in the middle, 1 on the rim
ROW, GAP, Y0 = .52, .42, -2.78                                               # rows follow the X axis, like the planks indoors
yard = lambda x, y: max(max(-2.75-x, x-2.2), max(-2.2-y, y-2.75))            # distance to the room, negative under it
TRACK = [st(s, t) for s, t in ((-1.35, 1.45), (-1.75, 1.95), (-2.45, 2.32), (-3.3, 2.36), (-4.1, 2.62), (-5.4, 3.25))]; TRACK = spline(TRACK, 7)    # dirt track, from the room to the edge
def track(x, y):
    best = 9
    for a, b in zip(TRACK, TRACK[1:]):
        dx, dy = b.x-a.x, b.y-a.y; k = max(0, min(1, ((x-a.x)*dx+(y-a.y)*dy)/(dx*dx+dy*dy))); best = min(best, math.hypot(x-a.x-dx*k, y-a.y-dy*k))
    return best
def ridge(x, y): return (.5+.5*cos((y-Y0)/ROW*2*pi))*step(.36, .52, track(x, y))*step(.12, .34, yard(x, y))*step(.95, .86, edge(*ts(x, y)))
def ground(s, t): p = st(s, t); return GZ+.02*fbm(s, t, .9)+.075*ridge(p.x, p.y)
SOIL, FURROW, YARD, GREEN, RUT = (lin(c) for c in ('#c4744a', '#ab5f3b', '#dcb183', '#8db25f', '#c8986a'))
def tint(p):
    """flat colours: red ridges, darker furrows, a swept yard round the room and a green lip"""
    c = mixc(FURROW, SOIL, step(.2, .7, ridge(p.x, p.y))); c = mixc(c, YARD, step(.24, .17, yard(p.x, p.y))); c = mixc(c, GREEN, step(.90, .925, edge(*ts(p.x, p.y))+.012*fbm(p.x, p.y, 2)))
    d = track(p.x, p.y); c = mixc(c, YARD, step(.40, .33, d+.03*fbm(p.x, p.y, 3))); return mixc(c, RUT, step(.10, .05, abs(d-.20))*step(.10, .30, yard(p.x, p.y)))
NA, NR = 280, 110
def top(u, v):
    a = u*2*pi; r = rim(a)*(.18+.82*v); s, t = r*cos(a), 1+r*sin(a); return st(s, t, ground(s, t)-.10*step(.95, 1, v))
g = grid(NA, NR, top, lm=(24, 4), wrap=True)
bmesh.ops.delete(g, geom=[v for v in g.verts if -2.2 < v.co.x < 1.85 and -1.85 < v.co.y < 2.2], context='VERTS')
add('shell', g, tint, .05, smooth=180, w=.42)
def cliff(u, v):
    a = u*2*pi; r0 = rim(a); s, t = r0*cos(a), 1+r0*sin(a); z0 = ground(s, t)-.10; q = v*5; i = min(4, int(q)); f = q-i
    ks, zs = (1, 1.004, .965, .84, .55, .12), (0, -.12, -.45, -.95, -1.45, -1.85); k = ks[i]+(ks[i+1]-ks[i])*f; z = zs[i]+(zs[i+1]-zs[i])*f
    rk = 1+.10*noise.noise((cos(a)*4, sin(a)*4, z*2))*min(1, v*5)
    return st(r0*k*rk*cos(a), 1+r0*k*rk*sin(a), z0+z*(1+.15*sin(a*7)))
add('shell', grid(150, 14, cliff, lm=(24, 3), wrap=True), lambda p: mixc(mixc(lin('#b5673f'), lin('#8a5a45'), step(-.7, -1.3, p.z)), GREEN, step(-.52, -.44, p.z)), .05, keepuv=True, smooth=180, w=.3)

egg_ = lambda r, sq: ball(r, 14, 9, sq)
# ------------------------------------------------------------------ stones
def rock(p, r, seed, sq=.68, col=None, w=.4, n=16):
    q = random.Random(seed); o = q.random()*50; b = ball(1, n, max(6, n*2//3)); ax = (q.uniform(.85, 1.2), q.uniform(.75, 1.0))
    for v in b.verts: k = 1+.26*noise.noise((v.co.x*1.1+o, v.co.y*1.1, v.co.z*1.1)); v.co = V((v.co.x*k*ax[0]*r, v.co.y*k*ax[1]*r, min(v.co.z*k, .82)*sq*r))
    add('shell', b, col or q.choice(('#cbb49b', '#b79f8a', '#d8c4aa')), .1, m=M.Translation(p)@M.Rotation(q.random()*6.28, 4, 'Z'), smooth=70, w=w)

# ------------------------------------------------------------------ blue agave
BLUE = ('#6fa9a6', '#83bab2', '#5e9896', '#93c6ba')
def blade(L, W):
    """plump leaf growing +Y: gently channelled, with a blunt tip"""
    bm = bmesh.new(); rows = []
    for t, k in ((0, .66), (.25, 1), (.55, .92), (.80, .66), (.94, .34), (1, 0)):
        y, z, w = L*t, L*.10*t*t, W*k; rows.append([bm.verts.new((x*w, y, z+abs(x)*w*.38)) for x in (-1, 0, 1)] if k else [bm.verts.new((0, y, z))])
    for a, b in zip(rows, rows[1:]):
        for i in range(2): bm.faces.new(list(dict.fromkeys([a[i], a[i+1], b[min(i+1, len(b)-1)], b[min(i, len(b)-1)]])))
    return bm
def agave(p, s, seed, n=19):
    q = random.Random(seed); o = q.random()*6.28; c = q.choice(BLUE)
    for i in range(n):
        k = i/(n-1); a = o+i*2.39996; e = rad(14+68*k**.85); L = s*(.30-.05*k)*q.uniform(.93, 1.07)
        add('shell', blade(L*.95, s*.040*(1-.22*k)), c if i % 3 else BLUE[(BLUE.index(c)+1) % 4], .12, m=aim(p+V((.03*s*cos(a), .03*s*sin(a), .03*s+.05*s*k)), (cos(a)*cos(e), sin(a)*cos(e), sin(e))), smooth=180, w=.4)
    add('shell', ball(.055*s, 10, 7, .9), '#cfe0c0', .1, m=M.Translation(p+V((0, 0, .03*s))), smooth=180, w=.3)
KEEP = [(3.95, -.15, .55), (3.35, 1.05, .42), (-4.0, .05, .58), (2.05, 3.05, .36), (-1.70, 3.42, .78), (-1.62, 4.02, .62)]     # clearings: tree, barrels, second tree, lantern, name sign and the view of it
FIELD = []
for j in range(-7, 18):
    y = Y0-.52+j*ROW
    for i in range(27):
        x = -5.4+i*GAP+(j % 2)*GAP/2+g_.uniform(-.03, .03); s, t = ts(x, y)
        if yard(x, y) < .42 or edge(s, t) > .89 or track(x, y) < .60 or any(math.hypot(s-a, t-b) < r for a, b, r in KEEP): continue
        FIELD.append((x, y)); agave(V((x, y+g_.uniform(-.02, .02), ground(s, t)-.01)), g_.uniform(1.0, 1.22), 300+len(FIELD))

# ------------------------------------------------------------------ harvest corner: hearts, barrels and the long-handled blade
def heart_(p, r, seed, grp='shell', w=.7):
    """a trimmed agave heart: pale ball with a lattice of cut leaves"""
    b = ball(r, 30, 20, 1.12)
    for v in b.verts: q = v.co.normalized(); a, h = math.atan2(q.y, q.x)*7, q.z*8; v.co *= 1+.028*(abs(sin((a+h)/2*1.0))*abs(sin((a-h)/2*1.0)))**.6
    add(grp, b, '#e6e3b4', .1, m=TRS(p, (g_.uniform(-.5, .5), g_.uniform(-.5, .5), seed)), smooth=60, w=w)
hc = lambda s, t, z: st(s, t, ground(s, t)+z)
for i, (s, t, z) in enumerate(((3.16, 1.24, .10), (3.40, 1.30, .10), (3.28, 1.10, .10), (3.28, 1.22, .28))): heart_(hc(s, t, z), .13, i)
def barrel(m, r=.15, h=.36):
    pr = [(0, 0), (r*.80, 0)]+[(r*(.82+.18*sin(pi*k/10)), h*k/10) for k in range(11)]+[(r*.80, h), (r*.76, h-.012), (0, h-.012)]; add('shell', lathe(pr, 28, False), '#c98d58', .25, wood, m, smooth=50, w=.8)
    for k in (.24, .76): q = r*(.835+.18*sin(pi*k)); add('shell', tube([(q*cos(a), q*sin(a), h*k) for a in [i*2*pi/28 for i in range(28)]], .013, 8, True), '#7d736b', .5, m=m, smooth=60, w=.5)
barrel(TRS(hc(3.62, .92, -.01))); barrel(TRS(hc(3.30, .74, .135), (pi/2, 0, .35), .9)@TRS((0, 0, -.18)))
p = hc(3.62, .92, 0); add('shell', tube([p+V((.17, -.17, 0)), p+V((.03, -.02, .86))], .013, 9), '#a87447', .2, smooth=60, w=.4); add('shell', cyl(.065, .010, 24, .003), '#c9ced2', .8, m=TRS(p+V((.03, -.02, .88)), (.3, pi/2-.2, .5)), w=.6)

# ------------------------------------------------------------------ the old farm truck: plain, boxy, wooden rails, a few hearts in the back.  Nose towards +X
def truck(m):
    a = lambda bm, c, q=M.Identity(4), g=.35, sm=40, uv=None, w=.8: add('truck', bm, c, g, uv, m@q, smooth=sm, w=w*.6)
    CR, DU, DK, IR, WD = '#efe5d0', '#8fa9ad', '#2d2c30', '#b9b4aa', '#b57f52'
    a(box(1.40, .40, .07, .015, 2), DK, TRS((-.02, 0, .165)), .1, w=.4)                                       # chassis
    hd = box(.46, .50, .20, .055, 4)
    for v in hd.verts: v.co.z -= .035*max(0, v.co.x+.05)/.28*(v.co.z > 0)
    a(hd, CR, TRS((.475, 0, .325)), sm=60); a(box(.44, .60, .22, .045, 4), CR, TRS((.075, 0, .315)), sm=60); a(box(.445, .606, .045, .012, 2), DU, TRS((.075, 0, .345)))
    gl = box(.38, .53, .23, .035, 3)                                                                          # cab: dark glass, pillars and a cap
    for v in gl.verts: k = v.co.z/.23+.5; v.co.y *= 1-.13*k; v.co.x -= .075*k*(v.co.x > 0)
    a(gl, '#3b4a54', TRS((.065, 0, .525)), .9, 60)
    rf = box(.335, .485, .05, .024, 4); a(rf, CR, TRS((.028, 0, .650)), sm=60)
    for s in (-1, 1):
        for x0, x1 in ((.250, .180), (-.120, -.118), (.045, .040)): a(tube([(x0, s*.263, .415), (x1, s*.232, .640)], .0125, 8), CR, sm=60)
        a(box(.27, .10, .075, .030, 4), CR, TRS((.475, s*.255, .305)), sm=60); a(box(.215, .015, .011, .004, 2), IR, TRS((.02, s*.306, .385)), .7); a(box(.05, .012, .012, .004, 2), DK, TRS((-.06, s*.309, .372)), .4)
        a(tube([(.225, s*.268, .440), (.245, s*.325, .485)], .006, 7), DK); a(box(.018, .048, .066, .008, 3), DK, TRS((.245, s*.335, .505)), .5)
        a(cyl(.046, .018, 26, .006), IR, TRS((.697, s*.185, .335), (0, pi/2, 0)), .8); a(ball(.037, 20, 10, .55), '#fff3cf', TRS((.713, s*.185, .335), (0, pi/2, 0)), .9, 180); a(box(.012, .040, .045, .005, 2), '#c9503f', TRS((-.735, s*.245, .315)), .6)
        for x in (.475, -.460):                                                                               # wheels
            q = TRS((x, s*.262, .135), (-s*pi/2, 0, 0)); a(cyl(.135, .085, 34, .022), '#333136', q@TRS((0, 0, -.035)), .1, 50, w=.8); a(cyl(.078, .054, 28, .008), CR, q, .4, 50); a(cyl(.030, .064, 18, .008), IR, q, .7, 50)
        a(box(.60, .035, .125, .014, 3), CR, TRS((-.435, s*.285, .325)), sm=60); a(box(.605, .040, .028, .008, 2), DU, TRS((-.435, s*.286, .335)))
        for i in range(3): a(box(.60, .016, .040, .006, 2), WD, TRS((-.435, s*.283, .425+i*.062)), .15, uv=wood)
        for x in (-.70, -.435, -.17): a(box(.030, .020, .225, .006, 2), '#96653f', TRS((x, s*.266, .475)), .15)
    a(box(.012, .29, .085, .004, 2), DK, TRS((.704, 0, .335)), .3)
    for i in range(3): a(box(.010, .28, .010, .003, 1), IR, TRS((.711, 0, .309+i*.026)), .7)
    for x, z in ((.735, .200), (-.755, .205)): a(box(.040, .60, .055, .016, 3), IR, TRS((x, 0, z)), .6, 60)
    a(box(.60, .55, .025, .006, 2), WD, TRS((-.435, 0, .270)), .1, uv=wood); a(box(.030, .56, .125, .012, 3), CR, TRS((-.735, 0, .325)), sm=60); a(box(.030, .56, .16, .012, 3), CR, TRS((-.148, 0, .345)), sm=60)
    for i in range(2): a(box(.016, .55, .040, .006, 2), WD, TRS((-.735, 0, .425+i*.062)), .15, uv=wood)
    for i, (x, y, z) in enumerate(((-.60, -.12, .375), (-.60, .13, .375), (-.36, -.13, .375), (-.34, .12, .375), (-.48, .00, .53))): heart_(m@V((x, y, z)), .112, 20+i, 'truck', .4)
_p = st(-3.18, 2.36); _d = st(.97, -.16).normalized(); DATA['pivots']['truck'] = r4((_p.x, _p.y, ground(-3.18, 2.36)+.13)); truck(TRS((_p.x, _p.y, ground(-3.18, 2.36)-.005), (0, 0, math.atan2(_d.y, _d.x)), 1.02))
for i, (k, sd) in enumerate(((6, 1), (9, -1), (15, 1), (19, -1), (25, 1), (28, -1))):
    a_, b_ = TRACK[k], TRACK[k+1]; n_ = V((a_.y-b_.y, b_.x-a_.x, 0)).normalized()*sd*.46; s, t = ts(a_.x+n_.x, a_.y+n_.y); rock(st(s, t, ground(s, t)), (.07, .05, .08)[i % 3], 90+i, .8, w=.5)

# ------------------------------------------------------------------ a storm lantern on a post
LS = (2.05, 3.05); LP = st(*LS, ground(*LS)); POST = '#9a6a45'
add('shell', tube([LP, LP+V((0, 0, .82))], .030, 10), POST, .2, wood, smooth=60, w=.7); arm_ = V((.7, -.7, 0))*.26; add('shell', tube([LP+V((0, 0, .76))-arm_*.18, LP+V((0, 0, .76))+arm_], .020, 9), POST, .2, wood, smooth=60, w=.6)
LANT = LP+arm_*.88+V((0, 0, .54)); IRON = '#4a4642'
add('E_lantern', lathe([(0, -.062), (.040, -.062), (.054, -.02), (.050, .03), (.034, .060), (0, .060)], 24, False), m=TRS(LANT), smooth=180)
for bm, z in ((cyl(.058, .026, 24, .008), -.088), (lathe([(0, 0), (.052, 0), (.046, .018), (.020, .040), (.014, .055), (0, .057)], 24, False), .058)): add('shell', bm, IRON, .5, m=TRS(LANT+V((0, 0, z))), smooth=50, w=.8)
for i in range(4): a = i*pi/2+.4; add('shell', tube([LANT+V((.060*cos(a), .060*sin(a), z)) for z in (-.07, 0, .065)], .0045, 6), IRON, .5, smooth=60, w=.5)
add('shell', tube(spline([LANT+V((-.02, 0, .108)), LANT+V((0, 0, .195)), LANT+V((.02, 0, .108))], 6), .004, 6), IRON, .5, smooth=60, w=.4)

# ------------------------------------------------------------------ two shade trees, flat and round, one on each side of the room
def blob(p, r, col, seed, sz=(1, 1, .7), n=30, amp=.09, k=2.4, w=.45):
    b = ball(1, n, n*2//3); o = seed*3.7
    for v in b.verts: d = 1+amp*noise.noise((v.co.x*k+o, v.co.y*k, v.co.z*k)); v.co = V((v.co.x*sz[0]*d*r, v.co.y*sz[1]*d*r, v.co.z*sz[2]*d*r))
    c0, c1 = lin(col[0]), lin(col[1]); add('shell', b, lambda v: mixc(c0, c1, .55+.45*(v.z-p.z)/(r*sz[2])), .05, None, M.Translation(p), smooth=180, w=w)
def tree(s0, t0, k, flip, seed, cols, crown):
    """k: size, flip: -1 mirrors it"""
    SP = st(s0, t0, ground(s0, t0)-.04); off = lambda s, t, z: SP+st(s*k*flip, t*k, z*k)
    def br(pts, r0, r1): add('shell', tube(spline([off(*p) for p in pts], 6), r0*k, 10, rf=lambda q: 1+(r1/r0-1)*q), '#8a5d44', .1, wood, smooth=180, w=.45)
    br([(0, 0, 0), (.05, -.02, .35), (-.04, 0, .7), (.02, .02, 1.0)], .075, .04); br([(-.02, 0, .55), (-.2, .05, .82), (-.34, .02, 1.02)], .038, .022); br([(-.03, 0, .7), (.18, .06, .9), (.36, 0, 1.06)], .036, .02)
    for i, (c, r) in enumerate(crown): blob(off(*c), r*k, cols, seed+i, (1, 1, .74))
tree(4.0, -.15, 1, 1, 1, ('#6f9f58', '#8fbb68'), (((-.36, .04, 1.12), .27), ((.02, .10, 1.10), .32), ((.38, .02, 1.12), .27), ((-.15, -.08, 1.34), .28), ((.2, -.06, 1.35), .27), ((.02, 0, 1.50), .2)))
tree(-4.05, .02, .84, -1, 11, ('#5f9560', '#85b574'), (((-.33, .02, 1.10), .28), ((.04, .10, 1.06), .30), ((.37, .02, 1.14), .25), ((-.10, -.06, 1.36), .30), ((.22, -.02, 1.38), .23), ((-.02, .02, 1.62), .21)))
for i, (s, t, r) in enumerate(((4.42, .35, .16), (4.28, .52, .09), (-4.35, .75, .17), (-4.5, .55, .1), (.35, 4.72, .13), (.56, 4.68, .08), (-2.6, 4.02, .12), (1.78, 3.2, .08))): rock(st(s, t, ground(s, t)), r, 60+i, .8, w=.5)
for i in range(44):                                                       # tufts on the green lip
    a = g_.uniform(-.55, pi+.55); r = rim(a)*g_.uniform(.935, .97); s, t = r*cos(a), 1+r*sin(a)
    if track(*st(s, t).xy) < .5: continue
    for k in range(4): b = k*1.6+i; add('shell', leaf(g_.uniform(.10, .16), .012, .6, .1, 0, 2, 4), g_.choice(('#9cc268', '#7fa553')), .1, m=aim(st(s, t, ground(s, t)-.04), (cos(b)*.6, sin(b)*.6, 1)), smooth=180, w=.3)
