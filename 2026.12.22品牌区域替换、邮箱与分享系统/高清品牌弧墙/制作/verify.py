from pathlib import Path
import io,struct,zipfile,hashlib,json,math
d=Path(__file__).resolve().parent
release=d.parent/'brand_vi_voting.glb'
payload=release.read_bytes()
proj=d.parents[2]/'lr-world'
for p in ['public','dist']:
 assert (proj/p/'models'/release.name).read_bytes()==payload
def glb(b):
 tag,version,n,jslen,jtag=struct.unpack_from('<5I',b)
 assert tag==0x46546C67 and version==2 and n==len(b) and jtag==0x4E4F534A
 j=json.loads(b[20:20+jslen]);data=b[jslen+28:]
 assert len(data)==j['buffers'][0]['byteLength']
 def read(i):
  v=j['bufferViews'][i];s=v.get('byteOffset',0);return data[s:s+v['byteLength']]
 for a in j['accessors']:
  dim={'VEC3':3,'VEC2':2,'SCALAR':1}[a['type']]
  assert len(read(a['bufferView']))>=a['count']*dim*{5123:2,5125:4,5126:4}[a['componentType']]
  for key in ('min','max'):
   if key in a: assert len(a[key])==dim and all(math.isfinite(x) for x in a[key])
 return j,read
j,view=glb(payload)
logos={im['name']+'.png':view(im['bufferView']) for im in j['images'] if 'uri' not in im}
masters=d.parents[1]/'品牌无底高清Logo'
from collections import Counter
m={p.name:p.read_bytes() for p in masters.glob('*.png')}
assert len(m)==9 and all(logos[k]==v for k,v in m.items())
z=zipfile.ZipFile(masters.with_suffix('.zip'))
assert Counter(z.read(p) for p in z.namelist() if p.endswith('.png'))==Counter(m.values())
print('ZIP / PNG / GLB identical: 9. Runtime copies identical.')
original=(d.parents[2]/'2026-12-21新增修改'/'新logo与品牌区.glb').read_bytes()
src,org=glb(original)
assert len(j['animations'])==6
for a1,a2 in zip(src['animations'],j['animations']):
 assert a1['name']==a2['name'] and a1['channels']==a2['channels']
 for s1,s2 in zip(a1['samplers'],a2['samplers']):
  for k in ('input','output'):assert view(j['accessors'][s2[k]]['bufferView'])==org(src['accessors'][s1[k]]['bufferView'])
def geo(j,read):
 hero=next(m for m in j['meshes'] if m['name']=='Hero_MascotStatue_Mesh')
 def extract(i):return read(j['accessors'][i]['bufferView'])
 digest=hashlib.sha256()
 for p in hero['primitives']:
  if j['materials'][p['material']]['name']!='clay_mascot_4k_mat':continue
  indices=extract(p['indices'])
  attrs=[(extract(p['attributes'][n]),stride) for n,stride in [('POSITION',12),('NORMAL',12),('TEXCOORD_0',8)]]
  for k, in struct.iter_unpack('<I' if j['accessors'][p['indices']]['componentType']==5125 else '<H',indices):
   for raw,w in attrs:digest.update(raw[k*w:(k+1)*w])
 return digest.hexdigest()
assert geo(j,view)==geo(src,org) and view(j['images'][0]['bufferView'])==org(src['images'][0]['bufferView'])
print('Hero triangles, normals, artwork, UVs, original animations verified. Bytes:',len(payload))
if __name__=='__main__' and 'bpy' in __import__('sys').modules:
 import bpy
 bpy.ops.wm.read_factory_settings(use_empty=True)
 assert 'FINISHED' in bpy.ops.import_scene.gltf(filepath=str(release))
 objs=bpy.context.scene.objects
 assert len([o for o in objs if o.name.startswith('Artwork_')])==9
 assert len([o for o in objs if o.name.startswith('Vote_Crest_')])==4
 assert len(bpy.data.actions)==6
 assert all(math.isfinite(x) for m in bpy.data.meshes for v in m.vertices for x in v.co)
 print('BLENDER_OK',len(objs),'nodes',len(bpy.data.actions),'animations')

