// Store geometry in world coordinates. The collision index, static shadow
// pass and main camera all read exactly the same triangles. Keep labels
// and the platform legs below the water out of the projectile grid.
const materials={},batches=new Map(),paints=new Map(),slices=[];
let reflection={p:[],ink:[],i:[]};
const v1=new T.Vector3(),v2=new T.Vector3(),col=new T.Color();
let decor=false,makingHull=false;
function batch(mat,kind,a){
  const low=makingHull?'vessel':decor?'frame':kind;
  const quadrant=makingHull?0:low==='frame'?a[1]<0?'under':a[1]>7?'high':a[0]<0?'west':'east':
    low==='glow'||low==='print'?0:(a[0]<-6?0:a[0]<6?1:2)+(a[2]<-7?0:a[2]<7?3:6);
  const key=low+' '+mat+' '+quadrant;
  let b=batches.get(key);
  if(!b){
    b={key,kind:low,mat,p:[],n:[],uv:[],c:[],i:[]};batches.set(key,b);
  }
  return b;
}
function face(a,b,c,d,color,mat='paint',kind='solid',u=1,v=1,s=0,t=0,curve=null,capUV=null){
  const dst=batch(mat,kind,a),base=dst.p.length/3;
  let rgb=paints.get(color);
  if(!rgb){rgb=col.setHex(color).toArray();paints.set(color,rgb)}
  const n=v1.set(b[0]-a[0],b[1]-a[1],b[2]-a[2])
    .cross(v2.set(d[0]-a[0],d[1]-a[1],d[2]-a[2]));
  // A blurred reflection needs the silhouette, even up on the derrick.
  // The cross product already gives us each face's area. Drop small
  // fittings and everything below deck before allocating any vertices.
  const tri=d===c,bulb=mat==='bulb';
  const mirror=!makingHull&&kind!=='print'&&mat!=='deck'&&max(a[1],b[1],c[1],d[1])>.01&&
    (bulb||n.lengthSq()>(tri?.0256:.0064));
  n.normalize();
  const start=reflection.p.length/3,light=bulb?1:.33+.23*n.y+.13*n.x+.16*n.z;
  for(let i=0;i<(tri?3:4);i++){
    const p=i===0?a:i===1?b:i===2?c:d;
    const k=bulb?1:(.57+.43*clamp(p[1]*1.7,0,1))*(n.y<-.5?.74:1);
    const N=curve?curve[i]:n;
    dst.p.push(p[0],p[1],p[2]);dst.n.push(N.x,N.y,N.z);
    if(capUV)dst.uv.push(capUV[i*2],capUV[i*2+1]);
    else dst.uv.push(s+(i===1||i===2?u:0),t+(i>1?v:0));
    dst.c.push(k*rgb[0],k*rgb[1],k*rgb[2]);
    if(mirror){
      const f=65535*k*light;
      reflection.p.push(p[0],p[1],p[2]);
      reflection.ink.push(f*rgb[0],f*rgb[1],f*rgb[2],bulb?65535:0);
    }
  }
  if(mirror){
    reflection.i.push(start,start+1,start+2);
    if(!tri)reflection.i.push(start+2,start+3,start);
  }
  dst.i.push(base,base+1,base+2);
  if(!tri)dst.i.push(base+2,base+3,base);
}
/*@@include(fieldShapes.js)*/
function roof(x,z,w,d,y,h=.23){
  roofs.push({x,z,w,d,h:y+h});
  block(x,z,w,d,h,steel,'plate',y,'wall');
}
function path(points,r,c,n=6){
  // Adjacent bends share a mitred ring. Simply abutting straight pipe
  // segments leaves visible slits on the outside of every bend.
  const closed=points.length>3&&points[0].every((v,i)=>abs(v-points.at(-1)[i])<.0001);
  const corners=closed?points.length-1:points.length;
  const segments=[];
  for(let i=1;i<points.length;i++){
    const direction=new T.Vector3().fromArray(points[i]).sub(v1.fromArray(points[i-1]));
    const length=direction.length();
    if(length<.00001)continue;
    segments.push({direction:direction.normalize(),length});
  }
  if(segments.length!==points.length-1)return;
  let prev,first,prior,depth=0;
  const across=new T.Vector3(1,0,0),tangent=new T.Vector3(),radial=new T.Vector3(),other=new T.Vector3();
  if(closed)across.crossVectors(segments[0].direction,segments[1].direction).normalize();
  else if(abs(segments[0].direction.x)>.94)across.set(0,0,1);
  for(let i=0;i<points.length;i++){
    const a=segments[i?i-1:closed?corners-1:0].direction;
    const b=segments[i<segments.length?i:closed?0:i-1].direction;
    tangent.addVectors(a,b).normalize();
    across.addScaledVector(tangent,-across.dot(tangent)).normalize();
    other.crossVectors(tangent,across);
    const ring=[];
    if(closed&&i===corners)ring.push(...first);
    else for(let j=0;j<n;j++){
      radial.copy(across).multiplyScalar(r*cos(j*tau/n)).addScaledVector(other,r*sin(j*tau/n));
      const d=radial.dot(a);
      radial.multiplyScalar(r/Math.sqrt(max(.000001,r*r-d*d)));
      ring.push(radial.add(v1.fromArray(points[i])).toArray());
    }
    const normals=r>=.052?ring.map(v=>new T.Vector3().fromArray(v).sub(v1.fromArray(points[i])).normalize()):null;
    if(prev){
      const w=r*tau/n/2.5,h=segments[i-1].length/2.5;
      for(let j=0;j<n;j++){
        const k=(j+1)%n;
        face(prev[j],prev[k],ring[k],ring[j],c,'paint','solid',w,h,w*j,depth,
          normals?[prior[j],prior[k],normals[k],normals[j]]:null);
      }
      depth+=h;
    }
    prior=normals;
    if(i===0)first=ring;
    prev=ring;
  }
}
function ring(x,y,z,r,g,c,axis=1,n=12){
  const points=[];
  for(let i=0;i<=n;i++){
    const a=cos(i*tau/n)*r,b=sin(i*tau/n)*r;
    points.push([x+(axis===0?0:a),y+(axis===1?0:axis===0?a:b),z+(axis===2?0:b)]);
  }
  path(points,g,c,5);
}
function finishSteel(){
  for(const b of batches.values()){
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(b.p,3));
    const pack=(key,a,max,Type)=>{
      const buf=new Type(a.length);
      for(let i=0;i<a.length;i++)buf[i]=Math.round(max*a[i]);
      g.setAttribute(key,new T.BufferAttribute(buf,3,true));
    };
    pack('normal',b.n,127,Int8Array);pack('color',b.c,255,Uint8Array);
    g.setAttribute('uv',new T.Float32BufferAttribute(b.uv,2));
    g.setIndex(b.i);
    g.computeBoundingBox();g.computeBoundingSphere();
    const m=new T.Mesh(g,materials[b.mat]);
    // A drone can get above the walkable deck. The upper control cabin,
    // vents and trusses must be solids up to its ten-metre flight ceiling.
    const overhead=b.kind==='frame'&&b.mat!=='bulb'&&b.mat!=='print'&&
      g.boundingBox.max.y>0&&g.boundingBox.min.y<10.5;
    m.name=overhead?'solid '+b.key:b.key;
    m.matrixAutoUpdate=false;
    if(b.kind==='vessel'){tender.add(m);continue}
    m.castShadow=b.mat!=='bulb'&&b.kind!=='print';
    m.receiveShadow=b.mat!=='bulb';
    slices.push(m);root.add(m);
  }
  batches.clear();
}
