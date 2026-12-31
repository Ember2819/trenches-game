"""Bake the original sidearm's triangulation, engraving and finish for offline play.

The source mesh operates in millimetres. Position steps are 1/128 mm, normals
are signed 16-bit, and the high-frequency channels are kept in separate
greyscale quadrants so chroma subsampling never joins adjacent materials.
"""
from pathlib import Path
from tempfile import TemporaryDirectory
from base64 import b64decode,b64encode
from io import BytesIO
import json, shutil, struct, zlib
import numpy as np
from PIL import Image
from playwright.sync_api import sync_playwright

base=Path(__file__).resolve().parents[1]
assets=base/'assets'
source=base/'tools/pistol-model.js'
html='''<!doctype html><script>'''+(assets/'three.min.js').read_text()+'''</script>
<script type="module">
const kitLight={value:new THREE.Vector4(0,1,0,1)};
const gearAtlas=new Image();
gearAtlas.src='data:image/webp;base64,'''+b64encode((assets/'gear.webp').read_bytes()).decode()+'''';
await gearAtlas.decode();
'''+source.read_text()+'''
function encode(data){
  const raw=new Uint8Array(data.buffer,data.byteOffset,data.byteLength);
  let out='';
  for(let i=0;i<raw.length;i+=16384)out+=String.fromCharCode(...raw.subarray(i,i+16384));
  return btoa(out);
}
window.bake=()=>{
  const model=makeSidearm(),{root,mag}=model;
  const objects=[root,...root.children.filter(o=>o.isGroup)];
  let material,letters;
  const groups=objects.map(o=>[o.name,o.position.toArray()]),parts=[];
  for(const [group,o] of objects.entries())for(const mesh of o.children){
    if(!mesh.isMesh)continue;
    const {geometry:g,material:mat}=mesh;
    const kind=mat.transparent?1:mat.isMeshBasicMaterial?2:0;
    if(!kind)material=mat;
    if(kind===1)letters=mat.map.image.toDataURL('image/png').split(',')[1];
    const data={group,name:mesh.name,kind,count:g.attributes.position.count,faces:encode(g.index.array)};
    for(const [key,value] of Object.entries(g.attributes))data[key]=encode(value.array);
    parts.push(data);
  }
  const map=material.userData.detail.image;
  const anchors=Object.fromEntries(Object.entries(model).filter(([,v])=>v.isVector3).map(([k,v])=>[k,v.toArray()]));
  anchors.axis=mag.userData.axis.toArray();
  return {groups,parts,letters,anchors,detail:encode(map.data),size:map.width};
};
</script>'''
with TemporaryDirectory() as directory,sync_playwright() as pw:
    page=Path(directory)/'bake.html'
    page.write_text(html)
    exe=shutil.which("google-chrome-stable") or shutil.which("chromium")
    browser=pw.chromium.launch(headless=True,executable_path=exe,args=['--disable-gpu','--no-first-run'])
    tab=browser.new_page()
    tab.on('pageerror',lambda e:print(e.stack[:800]))
    tab.goto(page.as_uri())
    tab.wait_for_function('!!window.bake',timeout=15000)
    data=tab.evaluate('bake()')
    browser.close()

metadata={key:data[key] for key in ['groups','anchors']}
metadata['parts']=[]
stream=BytesIO()
for part in data['parts']:
    n=part['count']
    indices=np.frombuffer(b64decode(part['faces']),dtype='<u2')
    assert n<65536 and len(indices)%3==0 and np.max(indices)<n
    k=part['kind']
    metadata['parts'].append([part['group'],part['name'],k,n,len(indices)])
    def channel(name,size):
        a=np.frombuffer(b64decode(part[name]),dtype='<f4').reshape(n,size)
        assert np.all(np.isfinite(a)),name
        return a
    def output(a,dtype):
        b=np.rint(a)
        bounds=np.iinfo(dtype)
        assert b.min()>=bounds.min and b.max()<=bounds.max,(part['name'],dtype,b.min(),b.max())
        stream.write(b.astype(dtype).tobytes())
    output(channel('position',3)*128,'<i2')
    normals=channel('normal',3)
    assert np.min(np.linalg.norm(normals,axis=1))>.5,part['name']
    output(np.clip(normals,-1,1)*32767,'<i2')
    if k!=2:
        output(channel('uv',2)*(32767 if k==1 else 128),'<i2')
    stream.write(indices.tobytes())
    if k!=1:output(np.sqrt(channel('color',3))*255,'u1')
    if k==0:output(channel('coat',4).clip(0,1)*255,'u1')
    if stream.tell()%2:stream.write(b'\x00')
header=json.dumps(metadata,separators=(',',':')).encode()
if len(header)%2:header+=b' '
blob=zlib.compress(struct.pack('<H',len(header))+header+stream.getvalue(),9)
size=data['size']
channels=np.frombuffer(b64decode(data['detail']),dtype='u1').reshape(size,size,4)
atlas=np.vstack([np.hstack([channels[:,:,k],channels[:,:,k+1]]) for k in [0,2]])
out=BytesIO()
Image.fromarray(atlas).save(out,'WEBP',quality=94,method=6)
letters=BytesIO()
Image.open(BytesIO(b64decode(data['letters']))).save(letters,'WEBP',lossless=True,method=6)
for name,content in [('sidearm.bin',blob),('pistol-metal.webp',out.getvalue()),('pistol-marks.webp',letters.getvalue())]:
    (assets/name).write_bytes(content)
    print(name,len(content))
print('Total triangles',sum(p[-1] for p in metadata['parts'])//3)
