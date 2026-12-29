"""prepare(): lightmap UVs.  bake(atlas, ch): one grayscale irradiance map per light channel.  export(): GLB."""
import bpy, os, json, time
import numpy as np
SIZE=2048
CH=['pendant','floor','orb','led','window','fairy']
SKIP=('E_','btn_','screen','tablet','glass','water','koi')
def groups():
    lit=[o for o in bpy.context.scene.objects if o.type=='MESH' and o.name.startswith('R_') and o.name!='R_front' and not o.name[2:].startswith(SKIP)]
    return {'shell':[o for o in lit if o.name=='R_shell'],'props':[o for o in lit if o.name!='R_shell']}
def mark_hidden():
    """Faces no reachable camera can see get a sliver of lightmap and are dropped at export (after baking, so light never leaks)."""
    from mathutils.bvhtree import BVHTree
    from mathutils import Vector as V
    from math import sin,cos,radians as R
    cams=[V((13.5*cos(R(p))*sin(R(y)),-13.5*cos(R(p))*cos(R(y)),.5+13.5*sin(R(p)))) for y in (14,30,45,60,76) for p in (12,26,40)]
    cams+=[V((x,y,z)) for x in (-.6,.6,1.7) for y in (-1.7,-.5,.6) for z in (1.1,2.0)]+[V(c) for c in ((-1,.1,1.9),(-1.2,-.3,1.7),(-.3,-1.15,1.65),(-.4,-1.1,.8),(1.1,.3,1.25),(1.7,.7,1.2),(.42,-1,1.6),(-.05,1,.95),(-.25,1.1,1.5),(4,-4,3),(2.6,-2.6,1.6),(1.2,.5,1.3),(1.5,1.0,1.1),(.9,1.0,1.2),(-.35,-1.3,1.12))]
    vs=[];fs=[];obs=[o for g in groups().values() for o in g]
    for o in obs:
        if o.get('mover'): continue                         # curtains, tails, books...: they move away, so they hide nothing
        b=len(vs); vs+=[o.matrix_world@v.co for v in o.data.vertices]; fs+=[tuple(b+i for i in p.vertices) for p in o.data.polygons]
    bvh=BVHTree.FromPolygons(vs,fs,epsilon=0); hid=0; tot=0
    for o in obs:
        me=o.data; mw=o.matrix_world; flag=[False]*len(me.polygons)
        for p in ([] if o.get('mover') else me.polygons):
            c=mw@p.center; seen=False; q4=[mw@me.vertices[i].co for i in p.vertices]; mid=[a.lerp(b,.5) for a,b in zip(q4,q4[1:]+q4[:1])] if p.area>2e-3 else []
            pts=[c]+[c.lerp(q,k) for k in ((.6,.97) if p.area>2e-3 else (.85,)) for q in q4[:4]+mid[:4]]     # big faces are often covered in the middle and visible at the rim
            for q in pts:
                for cam in cams:
                    d=cam-q; L=d.length; d/=L
                    if bvh.ray_cast(q+d*.0015,d,L-.01)[0] is None: seen=True; break
                if seen: break
            flag[p.index]=not seen and not me.attributes['keep'].data[p.index].value; tot+=1
        for _ in range(3):                                 # grow the visible set: sampling misses faces deep in folds and on curved clay
            vis={}
            for p in me.polygons:
                if not flag[p.index]:
                    for i in p.vertices: vis.setdefault(i,[]).append(p.normal.copy())
            for p in me.polygons:
                if flag[p.index] and any(p.area<6e-4 or n.dot(p.normal)>.8 for i in p.vertices for n in vis.get(i,())): flag[p.index]=False
        hid+=sum(flag)
        a=me.attributes.get('hidden') or me.attributes.new('hidden','BOOLEAN','FACE'); a.data.foreach_set('value',flag)
    import bmesh
    for o in obs:                                          # rip hidden regions off so they unwrap as separate islands
        bm=bmesh.new(); bm.from_mesh(o.data); l=bm.faces.layers.bool.get('hidden')
        E=[e for e in bm.edges if len({f[l] for f in e.link_faces})>1]
        bmesh.ops.split_edges(bm,edges=E); bm.to_mesh(o.data); bm.free()
    return hid,tot
def prepare():
    sc=bpy.context.scene; rep={'hidden':mark_hidden()}
    for k,obs in groups().items():
        bpy.ops.object.select_all(action='DESELECT')
        for o in obs:
            o.select_set(True)
            uv=o.data.uv_layers.get('LM') or o.data.uv_layers.new(name='LM'); o.data.uv_layers.active=uv
        bpy.context.view_layer.objects.active=obs[0]
        def seen():                                        # only what can be seen gets lightmap space
            bpy.context.tool_settings.mesh_select_mode=(False,False,True)
            bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='DESELECT'); bpy.ops.object.mode_set(mode='OBJECT')
            for o in obs:
                h=np.empty(len(o.data.polygons),'?'); o.data.attributes['hidden'].data.foreach_get('value',h); o.data.polygons.foreach_set('select',~h)
            bpy.ops.object.mode_set(mode='EDIT')
        seen()
        sc.tool_settings.use_uv_select_sync=False
        bpy.ops.uv.select_all(action='SELECT')
        bpy.ops.uv.smart_project(angle_limit=1.22,island_margin=0,area_weight=0,scale_to_bounds=False)
        bpy.ops.object.mode_set(mode='OBJECT')
        for o in obs:                                      # soft shapes bring their own unwrapping
            me=o.data; n=len(me.loops); a,b=np.empty(n*2,'f4'),np.empty(n*2,'f4'); me.uv_layers['LM'].data.foreach_get('uv',a); me.uv_layers['LMP'].data.foreach_get('uv',b)
            f=np.empty(len(me.polygons),'?'); me.attributes['lmp'].data.foreach_get('value',f); lt=np.empty(len(me.polygons),'i4'); me.polygons.foreach_get('loop_total',lt); f=np.repeat(f,lt*2)
            me.uv_layers['LM'].data.foreach_set('uv',np.where(f,b,a))
        seen(); bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.average_islands_scale(); bpy.ops.object.mode_set(mode='OBJECT')
        for o in obs:                                      # artistic density: weight lives on the vertices
            me=o.data; n=len(me.loops); uv=np.empty(n*2,'f4'); me.uv_layers['LM'].data.foreach_get('uv',uv)
            vi=np.empty(n,'i4'); me.loops.foreach_get('vertex_index',vi); w=np.empty(len(me.vertices),'f4'); me.attributes['lmw'].data.foreach_get('value',w)
            uv=uv.reshape(-1,2)*w[vi][:,None]; me.uv_layers['LM'].data.foreach_set('uv',uv.ravel())
        seen(); bpy.ops.uv.select_all(action='SELECT')
        t=time.time(); bpy.ops.uv.pack_islands(rotate=True,scale=True,margin_method='FRACTION',margin=4/SIZE,shape_method='AABB' if k=='props' else 'CONCAVE')
        bpy.ops.object.mode_set(mode='OBJECT'); rep[k]=round(time.time()-t,1)
        for o in obs:                                      # unseen faces are parked off the map: they still cast shadows, but bake nowhere
            me=o.data; n=len(me.loops); uv=np.empty(n*2,'f4'); me.uv_layers['LM'].data.foreach_get('uv',uv); hf=np.empty(len(me.polygons),'?'); me.attributes['hidden'].data.foreach_get('value',hf); lt=np.empty(len(me.polygons),'i4'); me.polygons.foreach_get('loop_total',lt)
            uv[np.repeat(hf,lt*2)]=2; me.uv_layers['LM'].data.foreach_set('uv',uv); me.uv_layers.active=me.uv_layers['LM']
    return rep
def setup(atlas,spp):
    sc=bpy.context.scene; sc.render.engine='CYCLES'; sc.cycles.device='GPU'; sc.cycles.samples=spp; sc.cycles.use_denoising=False
    sc.cycles.max_bounces=8; sc.cycles.diffuse_bounces=6; sc.cycles.sample_clamp_indirect=4
    im=bpy.data.images.get('LM_'+atlas) or bpy.data.images.new('LM_'+atlas,SIZE,SIZE,float_buffer=True,alpha=True); im.colorspace_settings.name='Non-Color'
    m=bpy.data.materials['M_Shell' if atlas=='shell' else 'M_Props']; nt=m.node_tree
    n=nt.nodes.get('BAKE') or nt.nodes.new('ShaderNodeTexImage'); n.name='BAKE'; n.image=im
    for x in nt.nodes: x.select=False
    n.select=True; nt.nodes.active=n
    return im
def merge():
    """one stand-in for all the props: Cycles prepares the scene again for every baked object, so fifty of them take ten times longer"""
    obs=[o for o in groups()['props'] if o.visible_shadow]; new=[]
    for o in obs: c=o.copy(); c.data=o.data.copy(); bpy.context.scene.collection.objects.link(c); new.append(c); o.hide_render=True
    bpy.ops.object.select_all(action='DESELECT')
    for c in new: c.select_set(True)
    bpy.context.view_layer.objects.active=new[0]; bpy.ops.object.join(); new[0].name='B_props'; me=new[0].data; me.uv_layers.active=me.uv_layers['LM']
def unmerge():
    bpy.data.objects.remove(bpy.data.objects['B_props'])
    for o in groups()['props']: o.hide_render=False
def bake(atlas,ch,out,spp=384):
    sc=bpy.context.scene; t=time.time(); im=setup(atlas,spp)
    for o in sc.objects:
        if o.type=='LIGHT': o.hide_render=o['channel']!=ch; o.data.color=(1,1,1)
        elif o.name.startswith('R_E_') or o.name in ('R_screen','R_tablet','R_water','R_glass','R_koi'): o.hide_render=True   # light goes through water and glass
    sc.world.node_tree.nodes['Background'].inputs[1].default_value=.55 if ch=='window' else 0      # the sky belongs to the window group
    obs=groups()[atlas]
    if atlas=='props': obs=[bpy.data.objects['B_props']]+[o for o in obs if not o.hide_render]
    bpy.ops.object.select_all(action='DESELECT')
    for o in obs: o.select_set(True)
    bpy.context.view_layer.objects.active=obs[0]
    b=sc.render.bake; b.use_pass_direct=b.use_pass_indirect=True; b.use_pass_color=False; b.margin=6; b.margin_type='EXTEND'; b.use_selected_to_active=False
    bpy.ops.object.bake(type='DIFFUSE',pass_filter={'DIRECT','INDIRECT'},use_clear=True,margin=6)
    a=np.empty(SIZE*SIZE*4,'f4'); im.pixels.foreach_get(a); a=a.reshape(SIZE,SIZE,4)[::-1]
    np.save(os.path.join(out,f'{atlas}_{ch}.npy'),a[...,:3].astype('f2')); 
    return round(time.time()-t,1)
def fill(a):
    """grow the lit texels over the empty ones, so neither the denoiser nor the compression drags black into the seams"""
    a=a.copy(); m=a>0; mean=a[m].mean()
    for _ in range(24):
        s=np.zeros_like(a); c=np.zeros_like(a)
        for ax,d in ((0,1),(0,-1),(1,1),(1,-1)): s+=np.roll(a*m,d,ax); c+=np.roll(m,d,ax)
        new=~m&(c>0); a[new]=s[new]/c[new]; m|=new
    a[~m]=mean; return a
def denoise(a):
    """OIDN through the compositor on one float map"""
    sc=bpy.context.scene; h,w=a.shape
    im=bpy.data.images.new('dn_in',w,h,float_buffer=True); im.colorspace_settings.name='Non-Color'
    b=np.ones((h,w,4),'f4'); b[...,:3]=a[::-1][...,None]; im.pixels.foreach_set(b.ravel()); im.update()
    t=bpy.data.node_groups.new('dn','CompositorNodeTree'); t.interface.new_socket('Image',in_out='OUTPUT',socket_type='NodeSocketColor')
    i=t.nodes.new('CompositorNodeImage'); i.image=im; d=t.nodes.new('CompositorNodeDenoise'); o=t.nodes.new('NodeGroupOutput')
    t.links.new(i.outputs[0],d.inputs[0]); t.links.new(d.outputs[0],o.inputs[0])
    keep=(sc.render.resolution_x,sc.render.resolution_y,sc.render.engine)
    sc.compositing_node_group=t; sc.render.use_compositing=True; sc.render.resolution_x,sc.render.resolution_y=w,h; sc.render.resolution_percentage=100
    sc.render.engine='BLENDER_WORKBENCH'; sc.render.image_settings.file_format='OPEN_EXR'; sc.render.image_settings.color_depth='32'; sc.view_settings.view_transform='Raw'
    p=os.path.join(bpy.app.tempdir,'dn.exr'); sc.render.filepath=p; bpy.ops.render.render(write_still=True)
    r=bpy.data.images.load(p); r.colorspace_settings.name='Non-Color'; c=np.empty(w*h*4,'f4'); r.pixels.foreach_get(c)
    bpy.data.images.remove(r); bpy.data.images.remove(im); sc.compositing_node_group=None; bpy.data.node_groups.remove(t); sc.render.resolution_x,sc.render.resolution_y,sc.render.engine=keep
    return c.reshape(h,w,4)[::-1,:,0]
def pack(src,out):
    """3 channels per texture, sqrt-encoded and normalised; scales go to JSON"""
    scale={}
    for at in ('shell','props'):
        for n,tri in enumerate((CH[:3],CH[3:])):
            rgb=np.zeros((SIZE,SIZE,3),'f4')
            for c,ch in enumerate(tri):
                a=np.load(os.path.join(src,f'{at}_{ch}.npy')).astype('f4').mean(-1)
                a=np.minimum(a,np.percentile(a[a>0],99.9)*2); lit=a>0; a=np.maximum(denoise(fill(a)),0)
                m=float(np.percentile(a[lit],99.7)); scale.setdefault(ch,{})[at]=m; rgb[...,c]=np.clip(a/m,0,1)**.5
            im=bpy.data.images.new('o',SIZE,SIZE); im.colorspace_settings.name='Non-Color'; b=np.ones((SIZE,SIZE,4),'f4'); b[...,:3]=rgb[::-1]; im.pixels.foreach_set(b.ravel())
            im.filepath_raw=os.path.join(out,f'lm_{at}_{n}.png'); im.file_format='PNG'; im.save(); bpy.data.images.remove(im)
    json.dump(scale,open(os.path.join(out,'lightmaps.json'),'w'),indent=1)
def drop_hidden():
    import bmesh
    for g in groups().values():
        for o in g:
            bm=bmesh.new(); bm.from_mesh(o.data); l=bm.faces.layers.bool.get('hidden')
            bmesh.ops.delete(bm,geom=[f for f in bm.faces if f[l]],context='FACES'); bm.to_mesh(o.data); bm.free()
def export(path):
    drop_hidden(); sc=bpy.context.scene; bpy.ops.object.select_all(action='DESELECT')
    for o in sc.objects:
        if o.type=='MESH' and o.name.startswith('R_') and o.name!='R_front': 
            o.select_set(True); me=o.data
            if 'LMP' in me.uv_layers: me.uv_layers.remove(me.uv_layers['LMP'])
            if 'LM' in me.uv_layers: me.uv_layers['UV0'].active_render=True
            me.color_attributes.active_color=me.color_attributes['Col']
    bpy.ops.export_scene.gltf(filepath=path,export_format='GLB',use_selection=True,export_yup=True,export_apply=False,export_animations=False,export_materials='PLACEHOLDER',export_vertex_color='ACTIVE',export_all_vertex_colors=False,export_attributes=False,export_normals=True,export_texcoords=True,export_lights=False,export_cameras=False)
    return os.path.getsize(path)

if __name__=='__main__' and bpy.app.background:
    import sys
    out,tex=(os.path.abspath(a) for a in sys.argv[sys.argv.index('--')+1:][:2]);   # Blender resolves relative image paths elsewhere
    spp=int(sys.argv[sys.argv.index('--')+3])
    p=bpy.context.preferences.addons['cycles'].preferences; p.compute_device_type='OPTIX'; p.refresh_devices()
    for d in p.devices: d.use=d.type=='OPTIX'
    if '--pack-only' in sys.argv: pack(out,tex); sys.exit()
    print('prepare',prepare(),flush=True); merge()
    for a in ('shell','props'):
        for c in CH: print(a,c,bake(a,c,out,spp),flush=True)
    unmerge(); pack(out,tex); print('packed',flush=True)
    print('glb',export(os.path.join(tex,'room.raw.glb')),flush=True)
