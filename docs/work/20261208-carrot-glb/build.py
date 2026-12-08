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
# weld split seams so decimation can't tear them
bm=bmesh.new(); bm.from_mesh(o.data); bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=1e-5)
print('BOUNDARY',sum(e.is_boundary for e in bm.edges))
# stand it up: long axis (Blender -Y..+Y = glTF Z) -> +Z (glTF +Y), thick end at the bottom
co=np.array([v.co[:] for v in bm.verts])
ax=1; lo,hi=co[:,ax].min(),co[:,ax].max(); L=hi-lo
def width(sel): return np.ptp(co[sel][:,0])+np.ptp(co[sel][:,2])
near_lo=co[:,ax]<lo+0.15*L; near_hi=co[:,ax]>hi-0.15*L
thick_lo=width(near_lo)>width(near_hi)
print('thick end', 'lo' if thick_lo else 'hi')
# axis through the base centre and the tip
base=co[near_lo if thick_lo else near_hi].mean(0); tip=co[co[:,ax].argmin() if not thick_lo else co[:,ax].argmax()]
d=mathutils.Vector(tip-base).normalized()
q=d.rotation_difference(mathutils.Vector((0,0,1)))
M=mathutils.Matrix.Translation((0,0,0))@q.to_matrix().to_4x4()@mathutils.Matrix.Translation(-mathutils.Vector(base))
bm.transform(M)
zs=[v.co.z for v in bm.verts]; zmin,zmax=min(zs),max(zs)
# base slightly into the head: put the lowest point at 0 and normalise length to 1
S=1/(zmax-zmin); bm.transform(mathutils.Matrix.Diagonal((S,S,S,1))@mathutils.Matrix.Translation((0,0,-zmin)))
bm.to_mesh(o.data); bm.free()
if ratio<1:
    m=o.modifiers.new('d','DECIMATE'); m.ratio=ratio; bpy.ops.object.modifier_apply(modifier='d')
bpy.ops.object.shade_smooth()
xs=[v.co.x for v in o.data.vertices]; ys=[v.co.y for v in o.data.vertices]
print('RADIUS',max(map(abs,xs)),max(map(abs,ys)))
im=[i for i in bpy.data.images if i.size[0]>0][0]; im.scale(tex,tex); im.file_format='JPEG'
o.data.materials[0].name='carrot'
bpy.ops.export_scene.gltf(filepath=out,export_format='GLB',export_image_format='JPEG',export_jpeg_quality=85,export_yup=True,export_apply=True,export_animations=False)
print('TRIS',sum(len(p.vertices)-2 for p in o.data.polygons))
