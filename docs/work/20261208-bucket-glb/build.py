import bpy,sys,bmesh,numpy as np
args=sys.argv[sys.argv.index('--')+1:]
src,out,ratio,tex=args[0],args[1],float(args[2]),int(args[3])
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=src)
o=[o for o in bpy.context.scene.objects if o.type=='MESH'][0]
mw=o.matrix_world.copy(); o.parent=None; o.matrix_world=mw
for x in list(bpy.context.scene.objects):
    if x is not o: bpy.data.objects.remove(x)
bpy.context.view_layer.objects.active=o; o.select_set(True); bpy.ops.object.transform_apply(location=True,rotation=True,scale=True)
body=o.data.materials[0]; body.name='bucket'
handle=bpy.data.materials.new('handle'); o.data.materials.append(handle)
bm=bmesh.new(); bm.from_mesh(o.data); bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=1e-5)
# parts: the two shells and the lug plates are the body; the wire handle and its two knobs keep their steel grey
bm.verts.ensure_lookup_table(); comp={}; n=0
for v in bm.verts:
    if v.index in comp: continue
    st=[v]
    while st:
        x=st.pop()
        if x.index in comp: continue
        comp[x.index]=n
        st.extend(e.other_vert(x) for e in x.link_edges if e.other_vert(x).index not in comp)
    n+=1
size={}
for i,c in comp.items(): size[c]=size.get(c,0)+1
hand={c for c,k in size.items() if 150<k<1000}   # wire (344) and knobs (201 each); plates are 102, shells 1800+
for f in bm.faces: f.material_index=1 if comp[f.verts[0].index] in hand else 0
print('PARTS',sorted(size.values(),reverse=True),'handle parts',len(hand))
bm.to_mesh(o.data); bm.free()
if ratio<1:
    m=o.modifiers.new('d','DECIMATE'); m.ratio=ratio; bpy.ops.object.modifier_apply(modifier='d')
bpy.ops.object.shade_smooth()
# texture: grey shading only, body brightened near white (the material gives the colour); the handle's texels
# get the same scale and the handle material darkens them back to steel
im=[i for i in bpy.data.images if i.size[0]>0][0]; im.scale(tex,tex)
a=np.empty(tex*tex*4,dtype=np.float32); im.pixels.foreach_get(a); a=a.reshape(tex,tex,4)
lum=a[...,:3]@np.array([0.3,0.59,0.11]); blue=(a[...,2]-a[...,0])>0.08; med=np.median(lum[blue])
g=np.clip(lum/med*0.85,0,1); a[...,0]=g; a[...,1]=g; a[...,2]=g
print('body median',round(float(med),3))
im.pixels.foreach_set(a.ravel()); im.file_format='JPEG'
for mat in (handle,):
    mat.use_nodes=True; p=mat.node_tree.nodes['Principled BSDF']; t=mat.node_tree.nodes.new('ShaderNodeTexImage'); t.image=im
    mat.node_tree.links.new(t.outputs['Color'],p.inputs['Base Color'])
bpy.ops.export_scene.gltf(filepath=out,export_format='GLB',export_image_format='JPEG',export_jpeg_quality=85,export_yup=True,export_apply=True,export_animations=False)
print('TRIS',sum(len(p.vertices)-2 for p in o.data.polygons))
