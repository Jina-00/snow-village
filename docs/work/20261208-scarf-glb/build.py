import bpy,sys,bmesh,numpy as np,mathutils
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
# Blender frame: knot and tails toward -Y (glTF +Z, the front). Ring centre and hole measured on the ring part
co=np.array([v.co[:] for v in bm.verts]); x,y,z=co.T
band=(z>0.12)&(z<0.32)
best=None
for yc in np.arange(0.0,0.2,0.01):
    r=np.hypot(x,y-yc); ang=np.arctan2(y-yc,x); mins=[]
    for a,b in zip(np.linspace(-np.pi,np.pi,37)[:-1],np.linspace(-np.pi,np.pi,37)[1:]):
        if a>-2.4 and b<-0.7: continue          # skip the knot side
        mm=band&(ang>=a)&(ang<b)
        if mm.any(): mins.append(np.percentile(r[mm],3))
    spread=np.std(mins)
    if best is None or spread<best[0]: best=(spread,yc,np.median(mins))
_,yc,inner=best
ring=band&(np.hypot(x,y-yc)<inner*1.8); zmid=(np.percentile(z[ring],2)+np.percentile(z[ring],98))/2
print('CENTRE y',round(yc,3),'INNER',round(inner,3),'ZMID',round(zmid,3))
S=1/inner
bm.transform(mathutils.Matrix.Diagonal((S,S,S,1))@mathutils.Matrix.Translation((0,-yc,-zmid)))
co=np.array([v.co[:] for v in bm.verts]); print('SIZE',co.min(0).round(3),co.max(0).round(3))
# the knot and tails stick out level from the ring's front, but a snowman's chest falls away below the neck,
# so they'd hang in the air: bend everything past the ring's front down about a pivot there, more the further out
BEND=float(args[4]) if len(args)>4 else 0
if BEND:
    import math
    f0,f1=1.2,1.75
    for v in bm.verts:
        f=-v.co.y
        if f<=f0: continue
        t=min(1,(f-f0)/(f1-f0)); t=t*t*(3-2*t); th=math.radians(BEND)*t
        df,dh=f-f0,v.co.z
        nf=df*math.cos(th)+dh*math.sin(th); nh=-df*math.sin(th)+dh*math.cos(th)
        v.co.y=-(f0+nf); v.co.z=nh
bm.to_mesh(o.data); bm.free()
if ratio<1:
    m=o.modifiers.new('d','DECIMATE'); m.ratio=ratio; bpy.ops.object.modifier_apply(modifier='d')
bpy.ops.object.shade_smooth()
# texture: knit shading as grey (colour comes from the material); off-colour blotches (teal inside) -> plain knit
im=[i for i in bpy.data.images if i.size[0]>0][0]; im.scale(tex,tex)
a=np.empty(tex*tex*4,dtype=np.float32); im.pixels.foreach_get(a); a=a.reshape(tex,tex,4)
r,g,b=a[...,0],a[...,1],a[...,2]
red=(r-np.maximum(g,b))>0.15
med=np.median(r[red]); grey=np.clip(r/med*0.85,0.45,1.0)
grey[~red]=0.85
print('red share',red.mean().round(3),'median r',round(float(med),3))
a[...,0]=grey; a[...,1]=grey; a[...,2]=grey
im.pixels.foreach_set(a.ravel()); im.file_format='JPEG'
o.data.materials[0].name='scarf'
bpy.ops.export_scene.gltf(filepath=out,export_format='GLB',export_image_format='JPEG',export_jpeg_quality=85,export_yup=True,export_apply=True,export_animations=False)
print('TRIS',sum(len(p.vertices)-2 for p in o.data.polygons))
