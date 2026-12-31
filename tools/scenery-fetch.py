"""Cache selected CC0 Poly Haven glTF sources for the scenery baker.

Use a descriptive user agent and fetch only the maps used in the bake. The
game and its build do not need an internet connection or these source files.
"""
from concurrent.futures import ThreadPoolExecutor
from hashlib import md5
from pathlib import Path
from urllib.parse import urlparse
import json
import sys
import time
import requests

CACHE = Path.home()/'.cache/trenches/scenery'
CACHE.mkdir(parents=True, exist_ok=True)
NATURE = json.loads(Path(__file__).with_name('scenery-nature.json').read_text())
AGENT = 'Trenches/1.0 (https://trenches.olenandsilas.site; offline scenery bake)'


def get(url, target, digest=None):
    if target.exists() and (not digest or md5(target.read_bytes()).hexdigest()==digest):
        return
    host = urlparse(url)
    assert host.scheme=='https' and host.netloc in ('api.polyhaven.com','dl.polyhaven.org','dl.polyhaven.com')
    for attempt in range(3):
        try:
            r=requests.get(url,headers={'User-Agent':AGENT},timeout=45)
            r.raise_for_status()
            if digest and md5(r.content).hexdigest()!=digest:
                raise ValueError(f'File changed at {url}')
            target.parent.mkdir(parents=True,exist_ok=True)
            target.write_bytes(r.content)
            return
        except (requests.RequestException,ValueError):
            if attempt==2:raise
            time.sleep(2**attempt)


def surface(key):
    meta=CACHE/(key+'.json')
    get('https://api.polyhaven.com/files/'+key,meta)
    files=json.loads(meta.read_text())
    for name in ('Diffuse','nor_gl','arm'):
        if name not in files:continue
        image=files[name]['1k']['jpg']
        get(image['url'],CACHE/key/(name+'.jpg'),image['md5'])
    print(key,'maps',flush=True)


def download(key):
    try:
        if key.startswith('surface:'):
            return surface(key.split(':')[1])
        meta=CACHE/(key+'.json')
        get('https://api.polyhaven.com/files/'+key,meta)
        sources=json.loads(meta.read_text())
        desc=sources['gltf']['1k']['gltf']
        folder=CACHE/key
        get(desc['url'],folder/'asset.gltf',desc['md5'])
        model=json.loads((folder/'asset.gltf').read_text())
        textures=set()
        for mat in model.get('materials',[]):
            p=mat.get('pbrMetallicRoughness',{})
            for info in (p.get('baseColorTexture'),mat.get('normalTexture'),
                         p.get('metallicRoughnessTexture'),mat.get('occlusionTexture')):
                if info is not None:
                    tex=model['textures'][info['index']]
                    textures.add(model['images'][tex['source']]['uri'])
        paths={b['uri'] for b in model['buffers']}|textures
        for path in sorted(paths):
            assert (folder/path).resolve().is_relative_to(folder.resolve())
            file=desc['include'][path]
            get(file['url'],folder/path,file['md5'])
        alpha=NATURE['plants'].get(key)
        if alpha:
            file=sources[alpha]['1k']['png']
            get(file['url'],folder/'alpha.png',file['md5'])
        count=sum(model['accessors'][p['indices']]['count']//3 for m in model['meshes'] for p in m['primitives'])
        print(key,count,len(model['nodes']),'nodes',len(textures),'textures',flush=True)
    except Exception as e:
        print(key,str(e)[:210],file=sys.stderr,flush=True)
        return key


if __name__=='__main__':
    names=sys.argv[1:]
    if not names:
        names=list(json.loads(Path(__file__).with_name('scenery.json').read_text()))
        names.extend(NATURE['plants'])
        names.extend('surface:'+name for name in NATURE['masks'])
    with ThreadPoolExecutor(max_workers=3) as pool:
        failed=list(filter(None,pool.map(download,names)))
    if failed:sys.exit('Failed to fetch '+', '.join(failed))
