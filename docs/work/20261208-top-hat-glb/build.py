import bpy,sys,numpy as np
args=sys.argv[sys.argv.index('--')+1:]
src,out,ratio=args[0],args[1],float(args[2])
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=src)
o=[o for o in bpy.context.scene.objects if o.type=='MESH'][0]
mw=o.matrix_world.copy(); o.parent=None; o.matrix_world=mw
for x in list(bpy.context.scene.objects):
    if x is not o: bpy.data.objects.remove(x)
bpy.context.view_layer.objects.active=o; o.select_set(True); bpy.ops.object.transform_apply(location=True,rotation=True,scale=True)
# weld the split seams so decimation can't tear them open, and close the small holes Tripo left where the
# band meets the brim (the brim's open underside rim is a big loop and stays as it is)
import bmesh
bm=bmesh.new(); bm.from_mesh(o.data)
bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=1e-5)
nb=sum(e.is_boundary for e in bm.edges)
from mathutils.geometry import intersect_point_line
for it in range(6):  # T-junctions: a boundary vertex lying on another boundary edge -> split that edge there and weld
    bv=[v for v in bm.verts if v.is_boundary]; be=[e for e in bm.edges if e.is_boundary]; done=0; used=set()
    for v in bv:
        best=None
        for e in be:
            if e in used or v in e.verts: continue
            a,b=e.verts[0].co,e.verts[1].co; q,t=intersect_point_line(v.co,a,b)
            if 0.02<t<0.98:
                d=(q-v.co).length
                if d<0.003 and (best is None or d<best[0]): best=(d,e,t)
        if best:
            used.add(best[1]); ne,nv=bmesh.utils.edge_split(best[1],best[1].verts[0],best[2]); bmesh.ops.pointmerge(bm,verts=[v,nv],merge_co=v.co); done+=1
            break_ok=True
    bmesh.ops.remove_doubles(bm,verts=[v for v in bm.verts if v.is_boundary],dist=1e-4)
    print('TJ pass',it,'fixed',done)
    if not done: break
bmesh.ops.holes_fill(bm,edges=[e for e in bm.edges if e.is_boundary],sides=12)
bmesh.ops.triangulate(bm,faces=bm.faces)
print('BOUNDARY',nb,'->',sum(e.is_boundary for e in bm.edges))
bm.to_mesh(o.data); bm.free()
if ratio<1:
    m=o.modifiers.new('d','DECIMATE'); m.ratio=ratio; bpy.ops.object.modifier_apply(modifier='d')
    bpy.ops.object.shade_smooth()
im=[i for i in bpy.data.images if i.size[0]>0][0]; im.scale(512,512)
a=np.empty(512*512*4,dtype=np.float32); im.pixels.foreach_get(a); a=a.reshape(512,512,4)
red=(a[...,0]-np.maximum(a[...,1],a[...,2]))>0.12
lum=a[...,:3]@np.array([0.3,0.59,0.11]); dark=(~red)&(lum<0.35); cap=np.median(lum[dark])*1.35
k=np.where(red,1,np.minimum(1,cap/np.maximum(lum,1e-4))); a[...,:3]*=k[...,None]   # flatten baked highlights on the felt
im.pixels.foreach_set(a.ravel()); im.file_format='JPEG'
mat=o.data.materials[0]; mat.name='hat'
bpy.ops.export_scene.gltf(filepath=out,export_format='GLB',export_image_format='JPEG',export_jpeg_quality=85,export_yup=True,export_apply=True,export_animations=False)
print('TRIS',sum(len(p.vertices)-2 for p in o.data.polygons))
