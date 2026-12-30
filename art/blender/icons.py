"""Objects of the room, each one alone, for the menu at the bottom of the phone (components/Dock.astro). In the open room.blend (nothing is saved to it; revert the file afterwards):
     import runpy; runpy.run_path(r'<repo>/art/blender/icons.py')['shoot'](out)      then: bun scripts/icons.mjs <out>     The house is house-warm.png of stills.py"""
import bpy, os, runpy
from mathutils import Vector as V
S=runpy.run_path(os.path.join(os.path.dirname(os.path.abspath(__file__)),'stills.py')); N=S['N']; lin=S['lin']
ITEMS={  # objects, direction the camera looks from, box to cut out of the furniture (it is one single mesh)
 'about':(('cat','tail'),(-.15,-1,.42),None), 'skills':(('tome-0','tome-1','tome-2','tome-3'),(.75,-1,.45),None),
 'projects':(('static','screen'),(.45,-1,.22),((.54,1.74,.794),(1.572,1.885,1.625))), 'resume':(('clipboard','paper'),(.35,-.8,1.5),((.1,-.9,.4),(.62,-.2,.56))), 'contact':(('phone','handset'),(.45,-1,.6),None)}
def boxed(m,box):
    q=N.__new__(N); q.m=m; q.t=m.node_tree; q.out=next(n for n in q.t.nodes if n.type=='OUTPUT_MATERIAL'); sh=q.out.inputs[0].links[0].from_socket; p=q.xyz(q.n('NewGeometry').outputs['Position']); k=0
    for i in range(3): k=q.f('MAXIMUM',k,q.f('MAXIMUM',q.f('LESS_THAN',p[i],box[0][i]),q.f('GREATER_THAN',p[i],box[1][i])))
    return q.end(q.shader(k,sh,q.n('BsdfTransparent').outputs[0]))
def shoot(out,names=None,px=512,spp=256):
    sc=bpy.context.scene; old=bpy.data.objects.get('ST_key'); old and bpy.data.objects.remove(old); S['setup']('white',False,1,spp); M=dict(S['MOODS']['white'],sun=(0,None,None)); r=sc.render; os.makedirs(out,exist_ok=True)
    r.image_settings.media_type='IMAGE'; r.image_settings.file_format='PNG'; r.image_settings.color_mode='RGBA'; r.image_settings.color_depth='8'; r.resolution_x=r.resolution_y=px; sc.view_settings.view_transform='Standard'; sc.view_settings.look='None'
    bg=sc.world.node_tree.nodes['Background']; bg.inputs[0].default_value=(1,.95,.9,1); bg.inputs[1].default_value=.6
    key=bpy.data.objects.new('ST_key',bpy.data.lights.new('ST_key','SUN')); sc.collection.objects.link(key); key.data.energy=1.9; key.data.angle=.35; key.data.color=(1,.95,.88)
    c=bpy.data.objects['R_CAM_Overview']; sc.camera=c; c.data.type='ORTHO'; c.data.shift_y=0; c.data.sensor_fit='AUTO'; c.rotation_mode='XYZ'
    q=N('ST_on'); z=q.xyz(q.n('NewGeometry').outputs['Position'])[2]; on=q.end(q.emit(q.mix(q.step(.95,1.57,z),lin('#ffb46a'),lin('#d9562a'))))      # the monitor is on: the sunset of the page
    for n in names or ITEMS:
        obs,d,box=ITEMS[n]; obs=[bpy.data.objects['R_'+o] for o in obs]; m=S['clay']('ST_icon_'+n,M,False); pp=S['clay']('ST_iconp_'+n,M,False,True)
        if box: m,pp=boxed(m,box),boxed(pp,box)
        for o in sc.objects: o.hide_render=o not in obs and o is not key
        for o in obs: o.data.materials[0]=on if o.name=='R_screen' else pp if o.name=='R_paper' else m
        lo,hi=box or ([min((o.matrix_world@V(b))[i] for o in obs for b in o.bound_box) for i in range(3)],[max((o.matrix_world@V(b))[i] for o in obs for b in o.bound_box) for i in range(3)])
        mid=(V(lo)+V(hi))/2; d=V(d).normalized(); c.location=mid+d*8; c.rotation_euler=(-d).to_track_quat('-Z','Y').to_euler(); c.data.ortho_scale=(V(hi)-V(lo)).length*1.04
        key.rotation_euler=(d+V((-.7,0,.9))).to_track_quat('Z','Y').to_euler(); r.filepath=os.path.join(out,n+'.png'); bpy.ops.render.render(write_still=True)
    return os.listdir(out)
