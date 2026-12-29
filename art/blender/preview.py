import bpy, os
from math import radians
from mathutils import Vector as V
VIEWS={'over':((8.6,-8.6,6.6),(.45,-.45,.2),42),'bed':((-.6,-1.1,1.9),(-1.15,1.2,.8),55),'board':((.6,-1.12,1.6),(-2.1,-1.12,1.25),52),'desk':((1.05,-.3,1.5),(1.05,2,1.3),55),'table':((.45,-1.35,1.35),(.42,-.5,.45),48),'night':((-.2,.75,1.05),(-.25,2,.8),55)}
def go(names, out, spp=96, res=(960,600)):
    sc=bpy.context.scene; sc.render.engine='CYCLES'; sc.cycles.device='GPU'; sc.cycles.samples=spp; sc.cycles.use_denoising=True
    sc.render.resolution_x,sc.render.resolution_y=res; sc.render.resolution_percentage=100; sc.view_settings.view_transform='AgX'; sc.view_settings.exposure=-.5
    C={'pendant':(1,.72,.48),'floor':(1,.6,.35),'orb':(1,.65,.4),'led':(1,.75,.7),'window':(1,.95,.9),'fairy':(1,.75,.4)}
    for o in sc.objects:
        if o.type=='LIGHT': o.data.color=C[o['channel']]
        if o.name.startswith('R_E_') or o.name=='R_screen': o.visible_shadow=False
    c=sc.camera
    for n in names:
        a,b,f=VIEWS[n]; c.location=a; c.rotation_euler=(V(b)-V(a)).to_track_quat('-Z','Y').to_euler(); c.data.angle=radians(f)
        sc.render.filepath=os.path.join(out,n+'.png'); bpy.ops.render.render(write_still=True)
