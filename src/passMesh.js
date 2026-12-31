// Positions retain the coordinate system of the stopped vehicles. Split by
// motion and by cover type before compacting into spatial batches. This
// keeps the clock, signs and tyre detail out of the actor update loop.
const bins=new Map(),inks=new Map(),moving=[],slices=[];
let group='ground',decor=false;
const cross=new T.Vector3(),edge=new T.Vector3(),pigment=new T.Color();
const finishes={paint:0,stone:1,road:2,print:3,bulb:4,glass:5,tarp:6,wood:7,harness:8,marker:9,calico:10,hood:11,shell:12,cage:13,headlamp:14,sacking:15,boards:16};
function face(a,b,c,d,color,mat='paint',kind='solid',u=1,v=1,s=0,t=0,curve=null,capUV=null){
  if(decor)kind='scenery';
  const tile=group!=='ground'||kind==='scenery'||kind==='print'?0:
    (a[0]<-7?1:a[0]<4?2:3)+(a[2]<-8?0:a[2]<8?3:6);
  let key=kind+' '+group+tile,dst=bins.get(key);
  if(!dst){
    dst={key,group,p:[],n:[],uv:[],f:[],i:[]};
    bins.set(key,dst);
  }
  const first=dst.p.length/3;
  let rgb=inks.get(color);
  if(!rgb){
    const q=pigment.setHex(color);
    rgb=[q.r,q.g,q.b].map(k=>Math.round(255*sqrt(k)));
    inks.set(color,rgb);
  }
  const n=cross.set(b[0]-a[0],b[1]-a[1],b[2]-a[2])
    .cross(edge.set(d[0]-a[0],d[1]-a[1],d[2]-a[2])).normalize();
  const tri=c===d,f=finishes[mat];
  for(let i=0;i<(tri?3:4);i++){
    const p=i===0?a:i===1?b:i===2?c:d;
    dst.p.push(p[0],p[1],p[2]);
    const N=curve?curve[i]:n;
    dst.n.push(Math.round(N.x*127),Math.round(N.y*127),Math.round(N.z*127));
    dst.f.push(rgb[0],rgb[1],rgb[2],f);
    if(capUV)dst.uv.push(capUV[i*2],capUV[i*2+1]);
    else dst.uv.push(s+(i===1||i===2?u:0),t+(i>1?v:0));
  }
  dst.i.push(first,first+1,first+2);
  if(!tri)dst.i.push(first+2,first+3,first);
}
/*@@include(fieldShapes.js)*/
function finish(){
  for(const b of bins.values()){
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(b.p,3));
    g.setAttribute('normal',new T.Int8BufferAttribute(b.n,3,true));
    g.setAttribute('finish',new T.Uint8BufferAttribute(b.f,4));
    g.setAttribute('uv',new T.Float32BufferAttribute(b.uv,2));
    g.setIndex(b.i);
    const m=new T.Mesh(g,skin);
    m.name=b.key;
    m.matrixAutoUpdate=false;
    if(b.group!=='carrier'){
      m.userData.chase=b.group==='escort';
      moving.push(m);
    }
    slices.push(m);root.add(m);
  }
  bins.clear();inks.clear();
}
function lampAt(x,y,z,power,r,g,b,radius=8){
  lights.push({x,y,z,power,r,g,b,rr:radius*radius});
  floor.emitters.push(x,y,z,.1*r,.1*g,.1*b,.71);
}
function halo(x,y,z,r,color,energy=1,pulse=0){
  flarePoints.push({x,y,z,r,color,energy,pulse,group});
}
function line(x,z,X,Z,h,r,color,mat='paint'){
  tube([x,h,z],[X,h,Z],r,color,6,false,r,mat);
}
function cables(a,b,sag=1.24,r=.022){
  const [x,y,z]=a;
  let from=a;
  for(let i=1;i<=12;i++){
    const t=i/12,to=[mix(x,b[0],t),mix(y,b[1],t)-4*sag*t*(1-t),mix(z,b[2],t)];
    tube(from,to,r,black,4);from=to;
  }
}
