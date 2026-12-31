// Footprints and strike decals clip against the surrounding faces in
// a small horizontal cell. Direct hits carry their exact surface normal.
const ground='mud',wood='timber',surfaces=[],bins=Array.from({length:46*46},()=>[]);
const tileAt=(x,z)=>bins[(Math.floor(z)+23)*46+Math.floor(x)+23];
function indexSurfaces(root){
  for(const m of root.children){
    const kind=m.name.split(' ')[0];
    if(kind!=='mud'&&kind!=='timber'&&kind!=='earth'&&kind!=='sack'&&kind!=='Pines')continue;
    const g=m.geometry,p=g.attributes.position,idx=g.index.array;
    const id=surfaces.push({p,idx,kind:kind==='Pines'?wood:kind})-1;
    const v=p.array,stride=p.data?.stride??3,offset=p.offset??0;
    // Sandbag cells append a second, coarser index range for distant views.
    const end=min(g.drawRange.count,idx.length);
    // Pad by the radius of a boot so each contact uses a single bin.
    for(let i=0;i<end;i+=3){
      const a=offset+idx[i]*stride,b=offset+idx[i+1]*stride,c=offset+idx[i+2]*stride;
      if(min(v[a+1],v[b+1],v[c+1])>3.8)continue;
      const l=max(-23,Math.floor(min(v[a],v[b],v[c])-.25));
      const r=min(22,Math.floor(max(v[a],v[b],v[c])+.25));
      const f=max(-23,Math.floor(min(v[a+2],v[b+2],v[c+2])-.25));
      const t=min(22,Math.floor(max(v[a+2],v[b+2],v[c+2])+.25));
      // Eight bits for the receiver mesh, the rest for its triangle.
      const code=(i<<8)|id;
      for(let z=f;z<=t;z++)for(let x=l;x<=r;x++)bins[(z+23)*46+x+23].push(code);
    }
  }
}

const hit=new V(),normal=new V(),along=new V(),across=new V(),up=new V(0,1,0),right=new V(1,0,0);
const ray=new T.Ray(),point=new V(),face=new V(),a=new V(),b=new V(),c=new V();
function triangle(s,i){
  const {idx,p}=s;
  a.fromBufferAttribute(p,idx[i]);
  b.fromBufferAttribute(p,idx[i+1]);
  c.fromBufferAttribute(p,idx[i+2]);
}
// Cast only across the small discrepancy between collision and artwork.
// A missed bark edge still sheds chips, but leaves no floating wound.
function contact(x,y,z,dx,dy,dz,direct){
  const floorHit=y<.075;
  hit.set(x,y,z);
  normal.set(0,1,0);
  const kind=floorHit?floor.surface(x,z):null;
  if(kind==='water'){hit.y=.006;return kind}
  if(direct?.kind){
    const surface=direct.kind==='Pines'?wood:direct.kind;
    normal.copy(direct.normal);
    across.crossVectors(abs(normal.y)>.92?right:up,normal).normalize();
    along.crossVectors(normal,across);
    const bark=surface===wood;
    stamp(surface,bark?SPLIT:PIT,bark?.047:.112,bark?.092:.095,.045,1,bark?.52:.21);
    return floorHit&&surface===ground?kind:surface;
  }
  let surface=null;
  const cell=tileAt(x,z);
  ray.direction.set(dx,dy,dz);
  ray.origin.copy(hit).addScaledVector(ray.direction,-.31);
  let near=.62**2;
  for(let j=0;j<cell.length;j++){
    const s=surfaces[cell[j]&255];
    if(floorHit?s.kind!==(kind===wood?wood:ground):s.kind===ground)continue;
    triangle(s,cell[j]>>>8);
    if(!ray.intersectTriangle(a,b,c,true,point))continue;
    const d=point.distanceToSquared(ray.origin);
    if(d>=near)continue;
    near=d;hit.copy(point);T.Triangle.getNormal(a,b,c,normal);surface=s.kind;
  }
  if(surface){
    across.crossVectors(abs(normal.y)>.92?right:up,normal).normalize();
    along.crossVectors(normal,across);
    const bark=surface===wood;
    stamp(surface,bark?SPLIT:PIT,bark?.047:.112,bark?.092:.095,.045,1,bark?.52:.21);
    return kind||surface;
  }
  if(floorHit){hit.y=kind===wood?.09:.025;return kind}
  normal.set(-dx,-dy,-dz);
  for(const box of plan.boxes){
    if(x<box.l-.01||x>box.r+.01||y<box.y-.01||y>box.h+.01||z<box.f-.01||z>box.b+.01)continue;
    if(abs(y-box.h)<.01)normal.set(0,1,0);
    else if(abs(y-box.y)<.01)normal.set(0,-1,0);
    else if(abs(x-box.l)<.01||abs(x-box.r)<.01)normal.set(dx<0?1:-1,0,0);
    else normal.set(0,0,dz<0?1:-1);
    if(box.y||max(box.r-box.l,box.b-box.f)<1)return wood;
    break;
  }
  return 'earth';
}

const clipper=createDecalClipper();
const marks=Array.from({length:112},()=>({data:new Float32Array(144*8),end:0,born:0}));
let markAt=0,dirty=false;
function stamp(kind,tile,w,h,d,alpha,wet){
  const cell=tileAt(hit.x,hit.z);
  if(!cell)return;
  const m=marks[markAt%marks.length],data=m.data;
  let k=0;
  for(let j=0;j<cell.length;j++){
    const s=surfaces[cell[j]&255];
    if(s.kind!==kind)continue;
    triangle(s,cell[j]>>>8);
    if(T.Triangle.getNormal(a,b,c,face).dot(normal)<.41)continue;
    const n=clipper.polygonAt(a,b,c,hit,across,along,normal,w,h,d),poly=clipper.vertices;
    for(let i=2;i<n;i++){
      if(k+24>data.length)break;
      for(let u=0;u<3;u++){
        const p=poly[u?i+u-2:0];
        point.copy(hit).addScaledVector(across,p.x*w).addScaledVector(along,p.y*h).addScaledVector(normal,p.z*d);
        data[k++]=point.x;data[k++]=point.y;data[k++]=point.z;
        data[k++]=(tile%4+.5+.5*p.x)*.25;data[k++]=.75+.25*p.y;
        data[k++]=clock.value;data[k++]=alpha;data[k++]=wet;
      }
    }
    if(k===data.length)break;
  }
  if(k){m.born=clock.value;m.end=k;dirty=true;markAt++}
  return k;
}
const decals=new T.BufferGeometry();
const tracks=new T.InterleavedBuffer(new Float32Array(marks[0].data.length*marks.length),8).setUsage(T.DynamicDrawUsage);
decals.setAttribute('position',new T.InterleavedBufferAttribute(tracks,3,0));
decals.setAttribute('uv',new T.InterleavedBufferAttribute(tracks,2,3));
decals.setAttribute('style',new T.InterleavedBufferAttribute(tracks,3,5));
const prints=batch('Ashline tracks',decals,new T.ShaderMaterial({
  transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
  polygonOffset:true,polygonOffsetFactor:-.75,polygonOffsetUnits:-2,
  uniforms:{...uniforms,clock},
  vertexShader:light+`
    uniform float clock;
    attribute vec3 style;
    varying vec2 at;
    varying vec4 pigment;
    void main(){
      vec3 p=(viewMatrix*vec4(position,1.)).xyz;
      float age=clock-style.x;
      float alpha=style.y*(1.-smoothstep(6.,18.,age))*(1.-smoothstep(11.,17.,length(p)));
      float graze=1.-abs(normalize(cameraPosition-position).y);
      float sheen=style.z*(.049+.46*graze*graze)*(1.-smoothstep(.3,6.,age));
      at=uv;
      pigment=vec4(illumination(p)*sheen,alpha);
      gl_Position=projectionMatrix*vec4(p,1.);
    }`,
  fragmentShader:`
    uniform sampler2D atlas;
    uniform float afterDark;
    varying vec2 at;
    varying vec4 pigment;
    void main(){
      vec4 texel=texture2D(atlas,at);
      vec3 base=texel.r*vec3(.23,.142,.077)*mix(1.,.14,afterDark);
      gl_FragColor=vec4(base+pigment.rgb*texel.g,pigment.a*texel.a);
    }`
}),1);
function trackStep(){
  for(let i=0;i<marks.length;i++){
    const m=marks[i];
    if(m.end&&clock.value-m.born>=18){m.end=0;dirty=true}
  }
  if(!dirty)return;
  let n=0;
  for(let i=0;i<marks.length;i++){
    const m=marks[i];
    if(!m.end)continue;
    tracks.array.set(m.data,n);n+=m.end;
  }
  prints.visible=n>0;decals.setDrawRange(0,n/8);
  if(n)upload(tracks,n);
  dirty=false;
}
