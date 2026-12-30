"""Photographs of the room for the page without 3D, rendered with Cycles. In the open room.blend (nothing is saved to it; revert the file afterwards):
     import runpy; S=runpy.run_path(r'<repo>/art/blender/stills.py'); S['shoot'](['warm'],['room'],out)      then: bun scripts/stills.mjs <out>
Lights, colours and tone mapping are the ones of the live room (world/config.ts, world/materials.ts). The screens are off: what they show changes with the projects."""
import bpy, os, re, json, time
import numpy as np
from math import radians, atan, tan
from mathutils import Vector as V
ROOT=os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
CFG=open(os.path.join(ROOT,'src/scripts/world/config.ts'),encoding='utf8').read()
DATA=json.load(open(os.path.join(ROOT,'src/scripts/world/scene.json'),encoding='utf8'))
CH=['pendant','floor','orb','led','window','fairy']
def lin(h): c=np.array([int(h[i:i+2],16)/255 for i in (1,3,5)]); return np.where(c<=.04045,c/12.92,((c+.055)/1.055)**2.4)
def srgb(c): c=np.clip(c,0,None); return np.where(c<=.0031308,c*12.92,1.055*np.power(c,1/2.4)-.055)
def read_moods():
    out={}; suns=CFG[CFG.index('export const SUNSETS'):CFG.index('export const MOODS')]; moods=CFG[CFG.index('export const MOODS'):]
    for m in ('warm','purple','white','cyber','off'):
        b=re.search(r'\n  '+m+r': \{(.*?)\n  \}',moods,re.S).group(1); s=re.search(r'\n  '+m+r': \{ power: ([\d.]+), discs: \[\["(#\w+)", "(#\w+)"',suns)
        L={c:lin(h)*float(p) for c,h,p in re.findall(r'(\w+): \["(#\w{6})", ([\d.]+)\]',b)}; sky=re.search(r'sky: \["(#\w+)", "(#\w+)"\]',b)
        out[m]=dict(L=[L[c] for c in CH],day=float(re.search(r'day: ([\d.]+)',b).group(1)),sky=(lin(sky[1]),lin(sky[2])),sun=(float(s[1]),lin(s[2]),lin(s[3])))
    return out
MOODS=read_moods()

# ---- tone mapping of three.js (ACES filmic) and its inverse, for the things the site paints in display colours
IN=np.array([[.59719,.35458,.04823],[.07600,.90834,.01566],[.02840,.13383,.83777]]); OUT=np.array([[1.60475,-.53108,-.07367],[-.10208,1.10813,-.00605],[-.00327,-.07276,1.07602]])
def aces(c): x=(c/.6)@IN.T; x=(x*(x+.0245786)-.000090537)/(x*(.983729*x+.4329510)+.238081); return np.clip(x@OUT.T,0,1)
def unaces(c):
    y=np.clip(np.linalg.inv(OUT)@np.clip(c,0,1),1e-4,.985); a=1-.983729*y; b=.0245786-.432951*y; k=-.000090537-.238081*y
    return np.clip(np.linalg.inv(IN)@((-b+np.sqrt(b*b-4*a*k))/(2*a)),0,None)*.6

# ---- node helpers
class N:
    def __init__(s,name): s.m=bpy.data.materials.get(name) or bpy.data.materials.new(name); s.m.use_nodes=True; s.t=s.m.node_tree; s.t.nodes.clear(); s.out=s.n('OutputMaterial')
    def n(s,k,**p):
        x=s.t.nodes.new('ShaderNode'+k)
        for a,b in p.items(): setattr(x,a,b)
        return x
    def put(s,v,sock):
        if isinstance(v,bpy.types.NodeSocket): s.t.links.new(v,sock)
        elif v is not None: sock.default_value=v
    def f(s,op,*a):
        x=s.n('Math',operation=op)
        for i,v in enumerate(a): s.put(v,x.inputs[i])
        return x.outputs[0]
    def v(s,op,a,b=None,out=0):
        x=s.n('VectorMath',operation=op); s.put(a,x.inputs[0]); s.put(b,x.inputs[1]); return x.outputs[out]
    def step(s,a,b,x):
        r=s.n('MapRange',interpolation_type='SMOOTHSTEP'); flip=a>b; s.put(x,r.inputs[0]); r.inputs[1].default_value,r.inputs[2].default_value=(b,a) if flip else (a,b); r.inputs[3].default_value,r.inputs[4].default_value=(1,0) if flip else (0,1); return r.outputs[0]
    def mix(s,k,a,b,blend='MIX'):
        x=s.n('Mix',data_type='RGBA',blend_type=blend); s.put(k,x.inputs[0]); s.put(rgba(a),x.inputs[6]); s.put(rgba(b),x.inputs[7]); return x.outputs[2]
    def emit(s,c,k=1): x=s.n('Emission'); s.put(rgba(c),x.inputs[0]); s.put(k,x.inputs[1]); return x.outputs[0]
    def xyz(s,v): x=s.n('SeparateXYZ'); s.put(v,x.inputs[0]); return x.outputs
    def facing(s): g=s.n('NewGeometry'); return s.f('ABSOLUTE',s.v('DOT_PRODUCT',g.outputs['Normal'],g.outputs['Incoming'],1))
    def shader(s,k,a,b): x=s.n('MixShader'); s.put(k,x.inputs[0]); s.put(a,x.inputs[1]); s.put(b,x.inputs[2]); return x.outputs[0]
    def end(s,sh): s.put(sh,s.out.inputs[0]); return s.m
def rgba(c): return c if c is None or isinstance(c,bpy.types.NodeSocket) else (*[float(x) for x in c],1)

def lines():
    """pencil lines of the sheets: eight pages, one above the other"""
    if 'ST_lines' in bpy.data.images: return bpy.data.images['ST_lines']
    W,H,r=1024,1024,np.random.RandomState(4); a=np.ones((H*8,W,4),'f4'); y=(np.arange(H)+.5)/H*9; x=(np.arange(W)+.5)/W
    for k in range(8):
        for row in range(1,8):
            j=np.clip((.24-np.abs(y%1-.5))/.03,0,1)*(np.floor(y)==row); i=np.clip((x-.1)/.004,0,1)*np.clip((.55+.33*r.rand()-x)/.004,0,1); a[k*H:(k+1)*H,:,:3]*=1-.42*(j[:,None]*i[None])[...,None]
    im=bpy.data.images.new('ST_lines',W,H*8); im.colorspace_settings.name='Non-Color'; im.pixels.foreach_set(a[::-1].ravel()); im.update(); im.pack(); return im
def paper_uv(o):
    uv=o.data.uv_layers.get('ST') or o.data.uv_layers.new(name='ST'); S=list(DATA['surfaces'].values())
    for p in o.data.polygons:
        c=o.matrix_world@p.center; i=min(range(len(S)),key=lambda i:(V(S[i]['c'])-c).length); s=S[i]
        for l in p.loop_indices:
            d=o.matrix_world@o.data.vertices[o.data.loops[l].vertex_index].co-V(s['c']); uv.data[l].uv=(d.dot(V(s['r']))/s['w']+.5,1-(p.index%8+.5-d.dot(V(s['u']))/s['h'])/8)

def clay(name,M,cut,paper=False):
    """atlas x vertex colour, gloss in its alpha; the disc of the sunset lamp; optionally everything outside the house cut away"""
    q=N(name); uv=q.n('UVMap',uv_map='UV0'); tx=q.n('TexImage',image=bpy.data.images['atlas.png']); q.put(uv.outputs[0],tx.inputs[0]); vc=q.n('VertexColor',layer_name='Col')
    base=q.mix(1,tx.outputs[0],vc.outputs[0],'MULTIPLY')
    if paper: u=q.n('UVMap',uv_map='ST'); t=q.n('TexImage',image=lines()); q.put(u.outputs[0],t.inputs[0]); base=q.mix(1,vc.outputs[0],t.outputs[0],'MULTIPLY')
    b=q.n('BsdfPrincipled'); g=vc.outputs[1]; q.put(base,b.inputs['Base Color']); q.put(q.f('SUBTRACT',.78,q.f('MULTIPLY',g,.42)),b.inputs['Roughness']); q.put(q.f('ADD',.12,q.f('MULTIPLY',g,.38)),b.inputs['Specular IOR Level'])
    geo=q.n('NewGeometry'); P=geo.outputs['Position']; x,y,z=q.xyz(P); sh=b.outputs[0]
    pw,core,ring=M['sun']
    if pw and not paper:
        s=DATA['suns'][0]; d=V(s['d']).normalized(); L=q.v('SUBTRACT',P,tuple(s['p'])); Ln=q.v('NORMALIZE',L); ang=q.f('DIVIDE',q.f('ARCCOSINE',q.v('DOT_PRODUCT',Ln,tuple(d),1)),.66)
        wall=q.step(.28,.12,q.f('MINIMUM',q.f('ADD',x,2.1),q.f('SUBTRACT',2.1,y)))
        for c in (q.f('GREATER_THAN',x,-2.13),q.f('LESS_THAN',y,2.13),q.f('LESS_THAN',z,2.38)): wall=q.f('MULTIPLY',wall,c)
        k=q.f('MULTIPLY',q.f('MULTIPLY',q.step(1,.9,ang),q.step(0,.25,q.f('MULTIPLY',q.v('DOT_PRODUCT',geo.outputs['Normal'],Ln,1),-1))),q.f('MULTIPLY',wall,pw*.92))
        tint=q.mix(q.step(.42,.86,ang),core,ring); pale=q.mix(1,base,(.12,.12,.12),'LIGHTEN')
        sun=q.emit(q.mix(1,tint,pale,'MULTIPLY'),q.f('MULTIPLY',1.25,q.f('ADD',.95,q.f('MULTIPLY',.55,q.step(.55,0,ang)))))
        sh=q.shader(q.f('MULTIPLY',k,q.n('LightPath').outputs['Is Camera Ray']),sh,sun)
    if cut:
        far=q.f('MAXIMUM',q.f('ABSOLUTE',x),q.f('ABSOLUTE',y)); lim=q.f('ADD',2.16,q.f('ADD',q.f('MULTIPLY',q.f('GREATER_THAN',z,-.02),.14),q.f('MULTIPLY',q.f('GREATER_THAN',z,2),.4)))
        sh=q.shader(q.f('MAXIMUM',q.f('GREATER_THAN',far,lim),q.f('LESS_THAN',z,-.12)),sh,q.n('BsdfTransparent').outputs[0])
    return q.end(sh)

def lamps(M,aspect):
    L=M['L']; amb=L[0]*.10+L[1]*.05+L[2]*.03+L[3]*.04+L[4]*.4; mats={}; roll=lambda c,k:c/(1+k*c.max())
    def ramp(name,fn,n=9):                                 # colour by how much the surface faces the camera
        q=N('ST_'+name); r=q.n('ValToRGB'); e=r.color_ramp.elements; top=max(fn(i/(n-1)).max() for i in range(n)) or 1
        for i in range(n): x=e[0] if i==0 else e[-1] if i==n-1 else e.new(i/(n-1)); x.color=rgba(fn(i/(n-1))/top)
        q.put(q.facing(),r.inputs[0]); mats[name]=q.end(q.emit(r.outputs[0],float(top)))
    def paper(l,gain):
        def fn(f): core=.35+.65*f**1.4; return roll((l+l[0]*np.array([0,.035,.01])*core)*core*gain+np.array([.85,.8,.74])*amb*(.45+.55*f),.55)
        return fn
    def tube(l,gain,white=.45,cap=0,sign=False):
        def fn(f):
            c=(l*(1-white*f)+l.max()*white*f)*gain+.8*amb
            if sign: k=np.clip((M['day']-.6)/.4,0,1); k=k*k*(3-2*k); c=c*(1-k)+np.array([.95,.13,.07])*(.75+.35*f)*k
            return roll(c,cap)
        return fn
    ramp('E_pendant',paper(L[0],1.5)); ramp('E_floor',paper(L[1],1.05)); ramp('E_lantern',paper(L[5],2.2))
    ramp('E_pc',tube(L[3],3,.12,.35)); ramp('E_led',tube(L[3],1.8)); ramp('E_neon',tube(L[3],2.4,sign=True)); ramp('E_fairy',tube(L[5],9))
    # mushroom lamp: orange opal glass, hottest around the bulb
    q=N('ST_E_orb'); lum=float(L[2].max()); k=min(lum/.7,1); k=k*k*(3-2*k); f=q.facing(); p=q.n('NewGeometry').outputs['Position']; o=DATA['lamps'][2]; x,y,z=q.xyz(q.v('SUBTRACT',p,tuple(o)))
    r2=q.f('ADD',q.f('MULTIPLY',x,x),q.f('MULTIPLY',y,y)); bulb=q.f('MULTIPLY',q.f('EXPONENT',q.f('DIVIDE',r2,-.0075)),q.step(-.02,.05,z)); spill=q.f('MULTIPLY',q.step(.03,-.05,z),q.step(-.17,-.06,z))
    lit=q.mix(q.step(.1,.95,f),unaces(np.array([.88,.20,.02])**2.2),unaces(np.array([1,.40,.05])**2.2)); lit=q.mix(q.f('MINIMUM',q.f('ADD',bulb,q.f('MULTIPLY',spill,.3)),1),lit,unaces(np.array([1,.74,.26])**2.2))
    glass=np.array([1,.11,.004])*amb; cold=q.mix(f,glass*.8,glass*1.3); g=q.n('BsdfGlossy'); g.inputs['Roughness'].default_value=.12; fr=q.n('Fresnel'); mats['E_orb']=q.end(q.shader(fr.outputs[0],q.emit(q.mix(k,cold,lit)),g.outputs[0]))
    # window pane: the same sky as the page, in screen space
    q=N('ST_E_window'); w=q.xyz(q.n('TexCoord').outputs['Window']); r=q.n('ValToRGB'); e=r.color_ramp.elements; cs=[]; n=12
    for i in range(n): t=i/(n-1); s=t*t*(3-2*t); cs.append(unaces(M['sky'][1]*(1-s)+M['sky'][0]*s))
    top=max(c.max() for c in cs)
    for i,c in enumerate(cs): x=e[0] if i==0 else e[-1] if i==n-1 else e.new(i/(n-1)); x.color=rgba(c/top)
    q.put(w[1],r.inputs[0]); cb=q.n('CombineXYZ'); q.put(q.f('MULTIPLY',w[0],aspect),cb.inputs[0]); q.put(w[1],cb.inputs[1]); vo=q.n('TexVoronoi',voronoi_dimensions='2D'); q.put(cb.outputs[0],vo.inputs['Vector']); vo.inputs['Scale'].default_value=26
    star=q.f('MULTIPLY',q.f('MULTIPLY',q.step(.05,.02,vo.outputs['Distance']),q.f('GREATER_THAN',q.xyz(vo.outputs['Color'])[0],.8)),q.f('MULTIPLY',q.step(.1,.6,w[1]),(1-M['day'])*.8))
    mats['E_window']=q.end(q.emit(q.mix(star,r.outputs[0],np.array([1,.92,.8])*2/top),float(top)))
    # PC fans
    q=N('ST_E_pcfan'); u=q.v('SUBTRACT',q.v('SCALE',q.n('UVMap',uv_map='UV0').outputs[0]),(1,1,0)); u.node.inputs[0].links[0].from_node.inputs['Scale'].default_value=2; x,y,_=q.xyz(u); r=q.f('SQRT',q.f('ADD',q.f('MULTIPLY',x,x),q.f('MULTIPLY',y,y))); a=q.f('ARCTAN2',y,x); l=L[3]
    am=L[0]*.08+L[4]*.2+L[1]*.03+.004; blade=q.step(.25,.75,q.f('ADD',.5,q.f('MULTIPLY',.5,q.f('SINE',q.f('ADD',q.f('MULTIPLY',a,7),q.f('MULTIPLY',r,3.5)))))); disc=roll(l*.95+am,.45); dim=roll(l*.24,.45); ring=roll((l*.92+l.max()*.08)*2.6,.45); hub=roll(l*.35+.8*am,.45)
    c=q.mix(blade,dim,disc); c=q.mix(q.step(.28,.26,r),c,hub); c=q.mix(q.step(.835,.85,r),c,ring); mats['E_pcfan']=q.end(q.shader(q.f('GREATER_THAN',r,.96),q.emit(c),q.n('BsdfTransparent').outputs[0]))
    # lens of the sunset lamp
    q=N('ST_E_sun_0'); pw,core,ring=M['sun']; k=q.step(.75,1,q.v('DOT_PRODUCT',q.n('NewGeometry').outputs['Normal'],tuple(V(DATA['suns'][0]['d']).normalized()),1)); off=np.array([.05,.05,.06]); mats['E_sun_0']=q.end(q.emit(q.mix(k,unaces(off*(1-pw)+ring*1.3*pw),unaces(off*(1-pw)+(core+.35)*1.3*pw))))
    # tempered glass, and the two screens: switched off
    q=N('ST_glass'); g=q.n('BsdfGlossy'); g.inputs['Roughness'].default_value=.05; mats['glass']=q.end(q.shader(.05,q.n('BsdfTransparent').outputs[0],g.outputs[0]))
    q=N('ST_screen'); b=q.n('BsdfPrincipled'); b.inputs['Base Color'].default_value=(.016,.016,.02,1); b.inputs['Roughness'].default_value=.22; mats['screen']=mats['tablet']=q.end(b.outputs[0])
    return mats
def buttons(mood):
    for m,(a,b) in dict(warm=('#ff8a3a','#ff5a1e'),purple=('#9a4dff','#6a1fe0'),white=('#fff6e6','#f0dfc6'),cyber=('#ff7a1a','#8a2bff'),off=('#4a4250','#2c2632')).items():
        q=N('ST_btn_'+m); x,y,z=q.xyz(q.n('TexCoord').outputs['Object']); nz=q.xyz(q.n('NewGeometry').outputs['Normal'])[2]
        q.end(q.emit(q.mix(q.step(-.002,.002,q.f('ADD',z,q.f('MULTIPLY',x,.6))),lin(b),lin(a)),q.f('ADD',.62+(1.2 if m==mood else 0),q.f('MULTIPLY',nz,.2)))); bpy.data.objects['R_btn_'+m].data.materials[0]=q.m

VIEWS={  # position, point looked at, vertical field of view, size. The same framing the page is laid out for
 'room':((4.2,-4.2,2.3),(.05,.25,1.12),25,(2880,1440)), 'bed':((.5,-.75,1.3),(-1.42,1.02,.8),44,(1800,1950)), 'shelf':((1.9,-.24,1.3),(-1.95,-.24,1.12),23,(2880,1238)),
 'desk':(None,None,38,(2250,1800)), 'table':((1.75,-2.15,1.75),(.3,-.42,.32),40,(1650,1950)), 'house':((8.7,-8.7,6.9),(0,0,.72),24,(3200,2400)),
 'lost':((.34,.02,1.32),(-1.3,1.06,.93),46,(2200,1900))}      # the 404 page, only with 'off' and 'warm'
def aim(name):
    sc=bpy.context.scene; c=bpy.data.objects['R_CAM_Overview']; sc.camera=c; a,b,f,size=VIEWS[name]; c.data.shift_y=0
    if name=='desk': s=DATA['surfaces']['monitor']; b=V(s['c']); a=b+V(s['r']).cross(V(s['u']))*2.05; c.data.shift_y=-.06      # square to the monitor
    c.rotation_mode='XYZ'; c.location=a; c.rotation_euler=(V(b)-V(a)).to_track_quat('-Z','Y').to_euler(); c.data.sensor_fit='VERTICAL'; c.data.angle_y=radians(f); c.data.clip_start=.05; c.data.clip_end=100; c.data.dof.use_dof=False
    sc.render.resolution_x,sc.render.resolution_y=size; bpy.context.view_layer.update(); return c
def corners():
    """monitor corners in % of the desk print: --x --y --w in global.css"""
    from bpy_extras.object_utils import world_to_camera_view as W
    c=aim('desk'); s=DATA['surfaces']['monitor']; o=[]
    for a,b in ((-1,1),(1,1),(1,-1),(-1,-1)): p=W(bpy.context.scene,c,V(s['c'])+V(s['r'])*a*s['w']/2+V(s['u'])*b*s['h']/2); o.append([round(p.x*100,2),round(100-p.y*100,2)])
    return o

def setup(mood,house,aspect,spp):
    sc=bpy.context.scene; M=MOODS[mood]; r=sc.render; r.engine='CYCLES'; p=bpy.context.preferences.addons['cycles'].preferences; p.compute_device_type='OPTIX'; p.refresh_devices()
    for d in p.devices: d.use=d.type=='OPTIX'
    cy=sc.cycles; cy.device='GPU'; cy.samples=spp; cy.use_adaptive_sampling=True; cy.adaptive_threshold=.008; cy.use_denoising=True; cy.denoiser='OPENIMAGEDENOISE'; cy.denoising_input_passes='RGB_ALBEDO_NORMAL'; cy.max_bounces=8; cy.diffuse_bounces=6; cy.sample_clamp_indirect=4; cy.transparent_max_bounces=16
    r.film_transparent=True; r.resolution_percentage=100; r.use_compositing=False; r.use_sequencer=False; vl=bpy.context.view_layer; vl.use_pass_emit=vl.use_pass_diffuse_color=vl.use_pass_z=True
    im=r.image_settings; im.media_type='MULTI_LAYER_IMAGE'; im.file_format='OPEN_EXR_MULTILAYER'; im.color_depth='32'
    for o in sc.objects:
        if o.type=='LIGHT':
            if 'st_e' not in o: o['st_e']=o.data.energy
            l=M['L'][CH.index(o['channel'])]; k=float(l.max()); o.data.color=l/k if k else (0,0,0); o.data.energy=o['st_e']*k; o.hide_render=k==0 or (house and o.name=='R_L_fairy.014')
    bg=sc.world.node_tree.nodes['Background']; bg.inputs[0].default_value=rgba(M['L'][4]); bg.inputs[1].default_value=.55
    paper_uv(bpy.data.objects['R_paper']); m=clay('ST_clay',M,house); pp=clay('ST_paper',M,house,True); L=lamps(M,aspect); buttons(mood)
    for o in sc.objects:
        if o.type!='MESH': continue
        n=o.name[2:]
        if n.startswith('btn_'): continue
        o.data.materials[0]=L.get(n) or (pp if n=='paper' else m)
        if n.startswith('E_') or n=='glass': o.visible_diffuse=o.visible_shadow=False       # their light comes from the lamps
        elif o.name.startswith('R_'): o.visible_shadow=True
    bpy.data.objects['B_mouse'].hide_render=True
    for n in ('R_truck','R_sign','R_E_lantern'): bpy.data.objects[n].hide_render=house

def grade(exr,mood,name,out):
    """what the shaders of the site do after lighting: light that saturates next to a lamp, tone mapping, sky and the halo of each lamp"""
    import OpenImageIO as oiio
    f=oiio.ImageInput.open(exr); ch={}; i=0                # one part per pass
    while f.seek_subimage(i,0):
        sp=f.spec(); a=np.asarray(f.read_image(i,0,0,sp.nchannels,'float')).reshape(sp.height,sp.width,-1); i+=1
        for k,n in enumerate(sp.channelnames): ch[n.split('.',1)[1]]=a[...,k]
    f.close(); get=lambda p,s:np.stack([ch[p+'.'+k] for k in s],-1); has=lambda *n:next(x for x in n if any(c.startswith(x+'.') for c in ch))
    col=get('Combined','RGBA'); al=np.clip(col[...,3:],0,1); em=get(has('Emission','Emit'),'RGB'); dc=get(has('Diffuse Color','DiffCol'),'RGB'); d=has('Depth','Z'); z=next(ch[c] for c in ch if c.startswith(d+'.'))
    M=MOODS[mood]; H,W=z.shape; lit=np.maximum(col[...,:3]-em,0); al3=al
    lit+=dc*M['L'][4]*.022; irr=(lit/np.maximum(dc,.03)).max(-1,keepdims=True); c=lit/(1+.32*irr)+em
    c=srgb(aces(c/np.maximum(al3,1e-3)))
    if name!='house':
        t=1-(np.arange(H)+.5)/H; t=(t*t*(3-2*t))[:,None,None]; sky=srgb(M['sky'][1]*(1-t)+M['sky'][0]*t); c=c*al+sky*(1-al)
        cam=bpy.data.objects['R_CAM_Overview']; inv=cam.matrix_world.inverted(); fpx=H/2/tan(cam.data.angle_y/2); yy,xx=np.mgrid[0:H,0:W]
        P=DATA['lamps']
        for p,k,w,h,s in ((P[0],0,2.2,2,.13),(P[1],1,1.3,2.7,.12),(P[2],2,1.2,1.2,.07),(P[5],5,2.8,.7,.08),(DATA['lantern'],5,1.1,1.1,.12)):
            q=inv@V(p); d=-q.z-.42
            if d<.1: continue
            u=(xx+.5-(W/2+q.x*fpx/d))/(w/2*fpx/d); v=(yy+.5-(H/2-(q.y*fpx/d-cam.data.shift_y*H)))/(h/2*fpx/d); g=np.maximum(1-np.sqrt(u*u+v*v),0)**2.6
            seen=(z>d).astype('f4'); seen=(seen+np.roll(seen,1,0)+np.roll(seen,-1,0)+np.roll(seen,1,1)+np.roll(seen,-1,1))/5
            c=c+srgb(np.minimum(M['L'][k],2)*(g*s*(1-.5*M['day']))[...,None])*seen[...,None]
        al=np.ones_like(al)
    px=np.concatenate([np.clip(c,0,1),al],-1); px=(px*255+np.random.RandomState(1).rand(H,W,1)).clip(0,255).astype('u1')
    o=oiio.ImageOutput.create(out); sp=oiio.ImageSpec(W,H,4 if name=='house' else 3,'uint8'); sp.attribute('oiio:UnassociatedAlpha',1); o.open(out,sp); o.write_image(np.ascontiguousarray(px[...,:sp.nchannels])); o.close()
def shoot(moods,names,out,spp=512,scale=1):
    t=time.time(); sc=bpy.context.scene; done=[]; os.makedirs(out,exist_ok=True)
    for mood in moods:
        for n in names:
            size=VIEWS[n][3]; bpy.data.objects['R_chair'].hide_render=n=='lost'; setup(mood,n=='house',size[0]/size[1],spp); aim(n); sc.render.resolution_percentage=int(scale*100); p=os.path.join(out,'tmp.exr'); sc.render.filepath=p
            bpy.ops.render.render(write_still=True); grade(p,mood,n,os.path.join(out,f'{n}-{mood}.png')); os.remove(p); done.append([n,mood,round(time.time()-t,1)])
    return done
