"""Small hero props: keyboards, gamepad, mouse, toy coupe, cats and shark slides.
Executed by build_room.py.  Everything here is an original design: no logos, no characters from anywhere else."""
def puffy(out, t, n=12, c=(0, 0), p=5, q=.5, back=1.0, sub=5):
    """closed outline (right half, top to bottom, mirrored) inflated along Z: a plump, flat-topped clay shape"""
    half_ = [V((x, y, 0)) for x, y in out]; r = spline(half_, sub); L = r+[V((-a.x, a.y, 0)) for a in r[-2:0:-1]]; N = len(L)
    bm = bmesh.new(); C = V((*c, 0)); rim_ = None
    for s in (1, -1):
        prev = None
        for j in range(n, -1, -1):
            k = (j/n)**.7
            if j == n and rim_: ring = rim_
            else:
                z = s*t*(1 if s > 0 else back)*(max(0, 1-k**p))**q
                ring = [bm.verts.new((C.x, C.y, z))] if j == 0 else [bm.verts.new((C.x+(a.x-C.x)*k, C.y+(a.y-C.y)*k, z)) for a in L]
            if j == n: rim_ = ring
            if prev:
                for i in range(N):
                    f = list(dict.fromkeys([prev[i], prev[(i+1) % N], ring[(i+1) % N if len(ring) > 1 else 0], ring[i if len(ring) > 1 else 0]])); bm.faces.new(f)
            prev = ring
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:]); return bm
def local(m, f):
    """colour function written in the object's own space"""
    i = m.inverted(); return lambda v: f(i@v)
def egg(rx, ry, rz, n=26, k=16): b = ball(1, n, k); b.transform(M.Diagonal((rx, ry, rz, 1))); return b
put = lambda m, w=2, grp='static': (lambda bm, c, q=M.Identity(4), g=.35, sm=60, uv=None: add(grp, bm, c, g, uv, m@q, smooth=sm, w=w))
def mir(f):
    for s in (-1, 1): f(s)

# ------------------------------------------------------------------ 75% keyboard: lies in XY, keys up; colours and legends come from the atlas
def keyboard(m, w, cell, case, knob='#cfd3d8', loose=()):
    """loose: indices of the keys that go to their own group (key-0, key-1...), so the site can press them"""
    u = w/16.7; X = lambda x: (x-8)*u; Y = lambda y: (3.125-y)*u; a = put(m)
    a(puffy([(0, 3.62*u), (7.6*u, 3.62*u), (8.2*u, 3.5*u), (8.36*u, 3.2*u), (8.36*u, 0), (8.36*u, -3.2*u), (8.2*u, -3.5*u), (7.6*u, -3.62*u), (0, -3.62*u)], .015, 6, p=26, q=.5), case, TRS((0, 0, .015)), .4)
    a(box(16.05*u, 6.3*u, .004, .001, 1), '#8d929b', TRS((0, 0, .0295)), .1)
    def caps(keys, grp):
        bm = bmesh.new(); lu = bm.loops.layers.uv.new('UV0'); lp = bm.loops.layers.uv.new('LMP')
        for kx, ky, kw in keys:
            R = [[bm.verts.new((X(x), Y(y), z)) for x, y in ((kx+i, ky+1-i), (kx+kw-i, ky+1-i), (kx+kw-i, ky+i), (kx+i, ky+i))] for i, z in ((.04, .030), (.10, .044), (.17, .0475))]
            for lo, hi in zip(R, R[1:]):
                for i in range(4): bm.faces.new((lo[i], lo[(i+1) % 4], hi[(i+1) % 4], hi[i]))
            bm.faces.new(R[-1])
        for f in bm.faces:
            for l in f.loops: c = l.vert.co; l[lu].uv = cuv(cell, (c.x/u+8)/16, 1-(3.125-c.y/u)/6.25, 1); l[lp].uv = (c.x, c.y)
        add(grp, bm, '#ffffff', .3, m=m, smooth=30, keepuv=True, w=2, keep=True)
    K = CELLS['_keys']; caps([k for i, k in enumerate(K) if i not in loose], 'static')
    for n, i in enumerate(loose): kx, ky, kw = K[i]; caps([K[i]], 'key-%d' % n); DATA['pivots']['key-%d' % n] = r4(m@V((X(kx+kw/2), Y(ky+.5), .03)))
    a(cyl(.46*u, .021, 28, .004), knob, TRS((X(15.42), Y(.5), .029)), .8)

# ------------------------------------------------------------------ gamepad and mouse: XY plane, front +Z, top +Y
def gamepad(m, body, grip, metal='#c3c7cd', stick='#25262b', btn='#f6f6f4'):
    a = put(m, 2.2)
    sh = puffy([(0, .046), (.035, .050), (.062, .046), (.080, .022), (.092, -.020), (.096, -.060), (.086, -.084), (.070, -.082), (.058, -.064), (.040, -.044), (.020, -.032), (0, -.030)], .021, 14, (0, .005), 5, .55, 1.25, 7)
    def cutp(b, s, inner):                                                 # shell and rubber grips are cut apart, so the seam is a clean line
        no = V((s*.85, -.5, 0)); bmesh.ops.bisect_plane(b, geom=b.verts[:]+b.edges[:]+b.faces[:], dist=1e-6, plane_co=no*(.060/no.length_squared), plane_no=no, clear_outer=inner, clear_inner=not inner); return b
    for s in (-1, 1): a(cutp(sh.copy(), s, False), grip, g=.12, sm=180)
    a(cutp(cutp(sh, 1, True), -1, True), body, g=.4, sm=180)
    mir(lambda s: a(tube(spline([(s*.014, .046, -.004), (s*.04, .050, -.004), (s*.066, .040, -.006)], 5), .0085, 10), body, g=.45, sm=180))
    for x, y in ((-.052, .022), (.026, -.013)):
        a(cyl(.0165, .004, 26, .0015), '#3a3b41', TRS((x, y, .019))); a(cyl(.007, .014, 14, .002), metal, TRS((x, y, .020)), .7); a(lathe([(0, 0), (.0115, 0), (.0135, .003), (.0125, .0065), (.009, .0050), (0, .0045)], 26, False), stick, TRS((x, y, .031)), .25)
    a(lathe([(0, 0), (.0155, 0), (.0165, .003), (.0150, .005), (0, .0030)], 8, False), metal, TRS((-.027, -.013, .019)), .9, 20)
    for i in range(2): a(box(.026, .0075, .0035, .0012, 1), '#dfe2e6', TRS((-.027, -.013, .0245), (0, 0, i*pi/2)), .9)
    for x, y in ((0, .0125), (0, -.0125), (.0125, 0), (-.0125, 0)): a(ball(.0062, 14, 8, .6), btn, TRS((.052+x, .022+y, .0205)), .6)
    a(cyl(.0075, .003, 22, .001), metal, TRS((0, .032, .0195)), .8); mir(lambda s: a(ball(.0036, 10, 6, .6), btn, TRS((s*.013, .016, .021)), .5))
def mouse(m, c='#f7f7f5', dark='#33343a', grp='static'):
    a = put(m, 2.2, grp); a(puffy([(0, .060), (.018, .059), (.029, .050), (.031, .025), (.028, -.004), (.031, -.034), (.024, -.054), (0, -.061)], .034, 12, (0, -.006), 2.6, .55, .12, 6), c, g=.45, sm=180)
    zt = lambda y: .034*(max(0, 1-(abs(y+.006)/.066)**(2.6*1.0)))**.55
    a(tube([(0, y, zt(y)-.0004) for y in [.052-.006*i for i in range(9)]], .0012, 6), dark, g=.2); a(tube(spline([(0, .004, zt(.004)), (.012, .000, .0305), (.026, -.006, .018)], 5), .0010, 6), dark, g=.2); a(tube(spline([(0, .004, zt(.004)), (-.012, .000, .0305), (-.026, -.006, .018)], 5), .0010, 6), dark, g=.2)
    w = cyl(.0085, .007, 20, .002); w.transform(TRS((-.0035, 0, 0), (0, pi/2, 0))); a(w, dark, TRS((0, .034, .0265)), .3); a(box(.005, .009, .003, .001, 1), dark, TRS((0, .013, .0335)), .3)
    for y in (.006, -.012): a(box(.004, .014, .005, .0015, 1), dark, TRS((-.0290, y, .014)), .3)

# ------------------------------------------------------------------ toy coupe: a rounded rear-engined sports car of our own, nose towards +X
def coupe(m, white='#f6f6f4', black='#26272c'):
    a = put(m, 2.4, 'coupe'); L, W = .27, .122; g_e = lambda x, c, s: math.exp(-((x-c)/s)**2); XF, XR = .29, -.28
    hw = lambda x: W/2*(1-abs(2*x)**6*.42)*(.94+.09*g_e(x, XR, .16)+.03*g_e(x, XF, .13))
    zt = lambda x: .0505+.004*g_e(x, -.1, .3)-.022*max(0, x-.12)/.38*(max(0, x-.12)/.38)**.6-.012*(max(0, -x-.28)/.22)**1.6
    def sect(u, v):
        x = v-.5; q = u*2*pi; e = lambda t, k: math.copysign(abs(t)**k, t); y = hw(x)*e(cos(q), .55); z0, z1 = .013+.006*abs(2*x)**5, zt(x); z = (z0+z1)/2+(z1-z0)/2*e(sin(q), .62)
        if sin(q) > 0: z += (.0085*g_e(x, XF, .13)+.007*g_e(x, XR, .15))*abs(y/hw(x))**2.2*sin(q)**.5
        return (x*L, y, z)
    b = grid(56, 48, sect, wrap=True); ends = [[v for v in b.verts if abs(v.co.x-s*L/2) < 1e-5] for s in (-1, 1)]
    for s, e in zip((-1, 1), ends):
        r = sorted(e, key=lambda v: math.atan2(v.co.z-.03, v.co.y)); b.faces.new(r)
    bmesh.ops.recalc_face_normals(b, faces=b.faces[:]); BL, WH = lin(black), lin(white)
    a(b, local(m, lambda p: BL if p.z > .030 and .30*L*.42 < p.x < .415*L and abs(p.y) < .034-.10*max(0, p.x-.04)*1.0 or p.z < .0185 else WH), g=.75, sm=60)
    def cab(u, v):                                                       # greenhouse: short windscreen, long sloping tail
        x = -.44+v*.63; s = v; h = .042*(sin(pi*min(1, s**.86))**.62 if 0 < s < 1 else 0); q = u*pi; e = lambda t, k: math.copysign(abs(t)**k, t)
        w0 = .050*(1-.30*abs(2*s-1.1)**3); return (x*L, w0*e(cos(q), .75)*(1-.30*sin(q)*min(1, h/.04)), zt(x)-.004+h*e(sin(q), .72))
    cb = grid(36, 40, cab); bmesh.ops.remove_doubles(cb, verts=cb.verts[:], dist=1e-5); bmesh.ops.recalc_face_normals(cb, faces=cb.faces[:]); GL, RF = lin('#15161b'), lin('#2b2c32')
    def cc(p):
        x = p.x/L
        if p.z < zt(x)+.0035: return WH
        return RF if p.z > .0845 and x > -.16 else GL
    a(cb, local(m, cc), g=.9, sm=180); mir(lambda s: a(tube([V(cab(.5-s*.315, v)) for v in [.10+.82*i/20 for i in range(21)]], .0026, 8), white, g=.7, sm=180)); mir(lambda s: a(tube([V(cab(.5-s*q, .50+(.5-q)*.12)) for q in (.32, .37, .42, .47)], .0022, 8), white, g=.7, sm=180))
    for x in (XF, XR):
        for s in (-1, 1):
            y = s*(hw(x)-.004); q = TRS((x*L, y, .0265), (-s*pi/2, 0, 0)); a(cyl(.0305, .0055, 32, .001), '#17181b', q, .1); a(cyl(.0262, .0105, 32, .003), '#222327', q, .15); a(cyl(.0190, .0112, 28, .001), '#0f1012', q, .3); a(ball(.0055, 10, 6, .4), '#d0372c', q@TRS((.011, .003, .0112)), .5)
            for i in range(5): k = i*2*pi/5; a(box(.0175, .0042, .0025, .0008, 1), '#8f939b', q@TRS((.0095*cos(k), .0095*sin(k), .0118), (0, 0, k)), .8)
            a(ball(.0042, 12, 7, .5), '#c8ccd2', q@TRS((0, 0, .0120)), .8)
    def pair(s):
        a(egg(.0125, .0105, .0085, 20, 12), '#2a2b30', TRS((.405*L, s*.0395, .0405), (0, .5, s*.25)), .6); a(egg(.0112, .0092, .0085, 20, 12), '#eef4fb', TRS((.411*L, s*.0395, .0415), (0, .5, s*.25)), .95)
        a(egg(.006, .009, .0055, 14, 9), white, TRS((.075*L, s*.0605, .066)), .7); a(tube([(.08*L, s*.050, .058), (.075*L, s*.0585, .0645)], .002, 6), black)
        a(box(.008, .026, .010, .003, 2), '#17181b', TRS((.492*L, s*.027, .0235), (0, 0, -s*.22)), .3); a(box(.022, .004, .011, .0018, 2), '#17181b', TRS((-.135*L, s*(hw(-.135)-.0004), .040), (0, .35, 0)), .3); a(box(.017, .0025, .003, .001, 1), '#c8ccd2', TRS((-.02*L, s*(hw(-.02)-.0002), .042)), .8)
    mir(pair); a(box(.008, .024, .008, .003, 2), '#17181b', TRS((.4975*L, 0, .0225)), .3)
    a(tube([(-.487*L, y, .0385) for y in (-.036, 0, .036)], .0032, 8), '#d63a2e', g=.8); a(box(.022, .096, .0045, .002, 2), black, TRS((-.44*L, 0, .0600), (0, .10, 0)), .6); mir(lambda s: a(box(.012, .004, .012, .001, 1), black, TRS((-.43*L, s*.034, .0535))))

# ------------------------------------------------------------------ cats: asleep, chin on the paws, eyes closed; face +X
def loaf(name, m, col, lid, ear='#c98a90', nose='#3a2a30', side=1, dz=0, whisk='#d9d4d6', gl=.3, earc=None):
    hz = .122+dz; els = [((-.04, 0, .10), .27, (1, .64, .56)), ((.09, 0, .105), .17, (.85, .84, .85)), ((.230, 0, hz), .125, (.92, 1.08, .86)), ((.308, 0, hz-.030), .050, (.8, 1.2, .72)), *[((-.10, s*.085, .07), .14, (1.15, .7, .85)) for s in (-1, 1)]]
    tail = [((-.02+.225*cos(an), side*(.03+.170*sin(an)), .036), .056-.008*q, (1, 1, 1)) for q, an in [(k/12, pi-.2-k/12*2.0) for k in range(13)]]
    b, tl = metab(els+tail[:2], .013), metab(tail, .013)                   # the tail is a piece of its own: the site bends it from its root
    for b_ in (b, tl):
        for _ in range(2): bmesh.ops.smooth_vert(b_, verts=b_.verts[:], factor=.5, use_axis_x=True, use_axis_y=True, use_axis_z=True)
    add(name.replace('cat', 'tail'), tl, local(m, col), gl, m=m, smooth=180, w=1.8); DATA['pivots'][name.replace('cat', 'tail')] = r4(m@V(tail[1][0]))
    arm = lambda s: [((.10+.034*k, s*(.082-.0035*k), .040-.0016*k), .058-.0012*k, (1, 1, .86)) for k in range(7)]      # forelegs: out of the chest, under the chin, ending in a round paw
    paw = lambda x, y, r: [((x, y, .030), .064*r, (1.05, 1.0, .74))]+[((x+(.030-.007*abs(q))*r, y+q*.0165*r, .025), .030*r, (1.15, .85, .9)) for q in (-1, 0, 1)]
    limbs = [(arm(s)+paw(.335, s*.060, 1), .335, s*.060, 1) for s in (-1, 1)]+[([((.0+.03*k, -side*(.150+.004*k), .032), .056, (1, 1, .8)) for k in range(4)]+paw(.115, -side*.166, .92), .115, -side*.166, .92)]   # the third is the hind foot on the side without tail
    for els_, x, y, r in limbs:
        l_ = metab(els_, .0075)
        for _ in range(2): bmesh.ops.smooth_vert(l_, verts=l_.verts[:], factor=.5, use_axis_x=True, use_axis_y=True, use_axis_z=True)
        l_.normal_update(); L_ = BVHTree.FromBMesh(l_); add(name, l_, local(m, col), gl, m=m, smooth=180, w=1.8)
        for q in (-1, 1):                                                  # the two folds between the toes
            c = [L_.ray_cast(V((x+.14, y+q*.0085*r, z)), V((-1, 0, 0)))[0] for z in (.018, .028, .036)]
            if all(c): add(name, tube(spline(c, 3), .0013, 5), nose, .1, m=m, smooth=180, w=.4)
    b.normal_update(); T_ = BVHTree.FromBMesh(b); hit = lambda y, z: T_.ray_cast(V((.8, y, z)), V((-1, 0, 0)))[:2]; c_ = local(m, col); add(name, b, c_, gl, m=m, smooth=180, w=1.8)
    ez = lambda y, x: T_.ray_cast(V((x, y, .8)), V((0, 0, -1)))[0].z
    for s in (-1, 1):
        e = lathe([(.043, -.022), (.040, .004), (.026, .036), (.008, .062), (0, .066)], 18, False); e.transform(M.Diagonal((.55, 1, 1, 1))); q = TRS((.222, s*.058, ez(s*.058, .222)-.006), (s*-.24, .05, 0)); add(name, e, earc or c_, gl, m=m@q, smooth=180, w=1.8)
        i_ = lathe([(.027, .000), (.024, .010), (.014, .034), (0, .052)], 14, False); i_.transform(M.Diagonal((.30, 1, 1, 1))); add(name, i_, ear, .1, m=m@q@TRS((.0165, 0, .002), (0, -.12, 0)), smooth=180, w=1.8)
        arc = [hit(s*(.041+.021*k), hz+.004+.011*k*k) for k in (-1, -.6, -.2, .2, .6, 1)]; add(name, tube(spline([p+n_*.0008 for p, n_ in arc], 4), .0029, 7), lid, .2, m=m, smooth=180, w=.8)   # closed lid: a soft downward curve
        p, n = hit(s*.024, hz-.030)
        for j in (-1, 0, 1): add(name, tube(spline([p, p+V((.010, s*.045, .004+j*.012)), p+V((-.004, s*.088, .000+j*.024))], 4), .0011, 5), whisk, .2, m=m, smooth=180, w=.5)
    p, n = hit(0, hz-.014); add(name, egg(.006, .0100, .0068, 14, 9), nose, .5, m=m@M.Translation(p), smooth=180)
    for s in (-1, 1): add(name, tube(spline([hit(0, hz-.024)[0]+V((.001, 0, 0)), hit(s*.010, hz-.034)[0]+V((.001, 0, 0)), hit(s*.021, hz-.030)[0]+V((.001, 0, 0))], 4), .0017, 6), nose, .1, m=m, smooth=180, w=.5)

# ------------------------------------------------------------------ shark slides: toes towards +Y, the open mouth is where the foot shows
SOLE = [(0, .140), (.022, .1365), (.043, .122), (.056, .092), (.0585, .055), (.055, .010), (.051, -.040), (.049, -.080), (.041, -.112), (.022, -.129), (0, -.133)]
def slide(m, grp):
    a = put(m, 2.2, grp); GR, BED, IV = '#5d626a', '#4a4f57', '#f7fafc'
    r = spline([V((x, y, 0)) for x, y in SOLE], 5); L = r+[V((-q.x, q.y, 0)) for q in r[-2:0:-1]]; N = len(L)
    nor = [(lambda t: V((-t.y, t.x, 0)))((L[(i+1) % N]-L[i-1]).normalized()) for i in range(N)]; nor = [n if n.dot(q) < 0 else -n for n, q in zip(nor, L)]      # inwards
    lift = lambda y: .009*step(.05, .14, y)+.004*step(-.08, -.13, y)       # toe and heel curl up a little
    bm = bmesh.new(); rings = []                                           # sole: a fat rounded rim around a sunken foot bed
    for d, z in ((.024, .0), (.012, .0005), (.0045, .004), (.0005, .012), (0, .021), (.002, .030), (.0065, .037), (.012, .0395), (.0175, .037), (.0215, .0305), (.0245, .0255), (.029, .0235)):
        rings.append([bm.verts.new(q+n*d+V((0, 0, z+lift(q.y)*z/.04))) for q, n in zip(L, nor)])
    for k in (.6, .25): rings.append([bm.verts.new((v.co.x*k, v.co.y*k, .0225+(v.co.z-.0225)*k)) for v in rings[11]])
    for A, B in zip(rings, rings[1:]):
        for i in range(N): bm.faces.new((A[i], A[(i+1) % N], B[(i+1) % N], B[i]))
    bm.faces.new(rings[0]); bm.faces.new(rings[-1]); bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    C0, C1 = lin(GR), lin(BED); a(bm, local(m, lambda p: C1 if p.z < .034 and p.z > .015 and hw(p.y)-abs(p.x) > .0185 and p.y < .118 else C0), g=.18, sm=180)
    # the head: a wide band from side to side, high at the back and low at the lip
    def band(u, s, off=0):
        q = u*pi; c, y = cos(q), -.040-.012*abs(cos(q))**2+s*(.120+.004*sin(q)); h = .069-.021*s**1.3; w = hw(y)+.0015
        return V(((w-off)*math.copysign(abs(c)**.80, c), y, .016+(h-off)*sin(q)**.72+lift(y)*.5))
    prof = [(.0, .0045), (.012, .0012)]+[(.03+.94*k/12, 0) for k in range(13)]+[(.988, .0012), (1, .0045), (.988, .0078)]+[(.97-.94*k/8, .009) for k in range(9)]+[(.012, .0078), (.0, .0045)]
    def skin(u, v): s, off = prof[round(v*(len(prof)-1))]; return band(u, s, off)
    bd = grid(44, len(prof)-1, skin, wrap=True); bmesh.ops.recalc_face_normals(bd, faces=bd.faces[:]); a(bd, GR, g=.18, sm=180)
    def on(u, s, off=0):                                                   # frame on the head: X towards the toes, Y up over the band, Z out of it
        p = band(u, s); f = (band(u, s+.01)-band(u, s-.01)).normalized(); t = (band(u+.01, s)-band(u-.01, s)).normalized(); n = f.cross(t).normalized()
        if n.dot(p-V((0, p.y, .02))) < 0: n = -n
        t = n.cross(f); return M.Translation(p+n*off)@M((f, t, n)).transposed().to_4x4()
    def tooth(w, h): b = lathe([(0, h*.34), (w*.55, h*.28), (w*.90, h*.16), (w, 0), (w*.90, -h*.32), (w*.66, -h*.64), (w*.34, -h*.90), (0, -h)], 16, False); b.transform(M.Diagonal((1, .42, 1, 1))); return b
    for i in range(8):                                                     # upper teeth, hanging side by side from the lip
        u = .135+.73*i/7; q = on(u, .985); n = q.to_3x3()@V((0, 0, 1)); f = V((0, 1, 0)); t = f.cross(n).normalized(); n = t.cross(f)
        a(tooth(.0088, .0125), IV, M.Translation(band(u, 1, .0085)+V((0, -.0020, 0)))@M((t, f, n)).transposed().to_4x4(), .5, 180)
    toe = [(q, n) for q, n in zip(L, nor) if q.y > .083]; toe = sorted(toe, key=lambda e: math.atan2(e[0].y-.07, e[0].x))
    ln = [0]
    for (p0, _), (p1, _) in zip(toe, toe[1:]): ln.append(ln[-1]+(p1-p0).length)
    for i in range(7):                                                     # lower teeth, standing on the rim of the toe
        d = ln[-1]*(.03+.94*i/6); j = min(range(len(ln)), key=lambda k: abs(ln[k]-d)); q, n = toe[j]; up = (V((0, 0, 1))+n*.55).normalized(); t = n.cross(up).normalized(); f = t.cross(up)
        a(tooth(.0090, .0125), IV, M.Translation(q+n*.0135+V((0, 0, .0385+lift(q.y))))@M((t, f, -up)).transposed().to_4x4(), .5, 180)
    def side(s):
        u = .5-s*.335
        a(egg(.0112, .0098, .0030, 24, 12), '#23262b', on(u, .755), .5, 180); a(egg(.0094, .0081, .0034, 24, 12), '#0c0d10', on(u, .755, .0009), 1, 180)     # eye: a flat glossy oval with a rim
        for k in range(3): a(egg(.0017, .0078-.0010*abs(k-1), .0010, 10, 8), '#17191d', on(.5-s*(.318+.004*k), .27+.075*k, .0002)@M.Rotation(-.18, 4, 'Z'), .1, 180)       # gills
        a(egg(.0105, .0300, .0068, 20, 14), GR, TRS((s*(hw(-.045)+.0075), -.046, .021), (0, s*.25, s*.42)), .18, 180)                                   # side fin, swept back
        a(egg(.0095, .0145, .0068, 18, 12), GR, TRS((s*.0085, -.1475, .0235), (0, 0, s*.72)), .18, 180)                                                  # tail
    mir(side); a(egg(.0085, .0140, .0070, 16, 10), GR, TRS((0, -.1360, .0220)), .18, 180)
    fin_ = puffy([(0, .027), (.009, .024), (.0155, .013), (.020, .001), (.022, -.012), (0, -.014)], .0100, 9, p=2.6)
    for v in fin_.verts: v.co.x -= .42*max(0, v.co.y)
    a(fin_, GR, TRS(band(.5, .24)+V((0, 0, .001)), (pi/2-.0, 0, pi/2)), .18, 180)
def hw(y):
    """half width of the sole at y"""
    r = spline([V((x, q, 0)) for x, q in SOLE], 5); return next((a.x+(b.x-a.x)*(a.y-y)/(a.y-b.y) for a, b in zip(r, r[1:]) if a.y >= y >= b.y and a.y != b.y), 0)
