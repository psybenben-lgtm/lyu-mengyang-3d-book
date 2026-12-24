import bpy
from pathlib import Path
import math
src = Path(__file__).resolve().parent.parent / '新logo与品牌区_悬浮立柱版.glb'
bpy.ops.wm.read_factory_settings(use_empty=True)
status = bpy.ops.import_scene.gltf(filepath=str(src))
assert 'FINISHED' in status
objects = bpy.context.scene.objects
logos = [x for x in objects if x.name.startswith("Float_")]
stems = [x for x in objects if x.name.startswith("Column_")]
votes = [x for x in objects if x.name.startswith("LogoVoteStand_") and not x.name.endswith("_Mesh")]
assert len(logos)==10 and len(stems)==10 and len(votes)==4
assert len(set(x.active_material.name for x in logos))==1
assert all(min(x.dimensions)>0.1 for x in logos)
assert all(math.isfinite(z) for m in bpy.data.meshes for v in m.vertices for z in v.co)
for obj in logos:
 print(obj.name,tuple(round(v,3) for v in obj.dimensions))
print("CHECK_OK",len(objects),len(bpy.data.meshes),"actions",[a.name for a in bpy.data.actions])

