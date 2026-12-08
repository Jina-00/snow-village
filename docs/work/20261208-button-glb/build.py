import bpy,sys,bmesh,numpy as np,mathutils,math
args=sys.argv[sys.argv.index('--')+1:]
src,out,ratio,tex=args[0],args[1],float(args[2]),int(args[3])
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=src)
o=[o for o in bpy.context.scene.objects if o.type=='MESH'][0]
mw=o.matrix_world.copy(); o.parent=None; o.matrix_world=mw
for x in list(bpy.context.scene.objects):
    if x is not o: bpy.data.objects.remove(x)
bpy.context.view_layer.objects.active=o; o.select_set(True); bpy.ops.object.transform_apply(location=True,rotation=True,scale=True)
bm=bmesh.new(); bm.from_mesh(o.data); bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=1e-5)
print('BOUNDARY',sum(e.is_boundary for e in bm.edges))
# Blender: face normal along -Y (glTF +Z is Blender -Y), standing on z=0. Lay it down: front (glTF +Z) -> up (+Z here)
bm.transform(mathutils.Matrix.Rotation(math.radians(90),4,'X'))   # -Y -> +Z
co=np.array([v.co[:] for v in bm.verts]); mn,mx=co.min(0),co.max(0); c=(mn+mx)/2
R=max(mx[0]-mn[0],mx[1]-mn[1])/2
# radius 1, back face on z=0 (same frame as the shape button)
bm.transform(mathutils.Matrix.Diagonal((1/R,1/R,1/R,1))@mathutils.Matrix.Translation((-c[0],-c[1],-mn[2])))
co=np.array([v.co[:] for v in bm.verts]); print('SIZE',co.min(0).round(3),co.max(0).round(3))
bm.to_mesh(o.data); bm.free()
if ratio<1:
    m=o.modifiers.new('d','DECIMATE'); m.ratio=ratio; bpy.ops.object.modifier_apply(modifier='d')
bpy.ops.object.shade_smooth()
# texture: grey shading only (the colour comes from the material), brightened so the mean sits near white
im=[i for i in bpy.data.images if i.size[0]>0][0]; im.scale(tex,tex)
a=np.empty(tex*tex*4,dtype=np.float32); im.pixels.foreach_get(a); a=a.reshape(tex,tex,4)
lum=a[...,:3]@np.array([0.3,0.59,0.11]); med=np.median(lum)
g=np.clip(lum/med*0.88,0,1); a[...,0]=g; a[...,1]=g; a[...,2]=g
print('LUM median',med)
im.pixels.foreach_set(a.ravel()); im.file_format='JPEG'
o.data.materials[0].name='button'
bpy.ops.export_scene.gltf(filepath=out,export_format='GLB',export_image_format='JPEG',export_jpeg_quality=85,export_yup=True,export_apply=True,export_animations=False)
print('TRIS',sum(len(p.vertices)-2 for p in o.data.polygons))
