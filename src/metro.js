// Vesper is a single-track terminus with platforms on both sides.
// The train is level with the platform. The only crossings are the four
// open vestibules, the service walk behind the train and the buffer end.
const metroLocation={id:'metro',name:'Vesper Metro',region:'Old Port  /  Line 6',coords:'45°39′ N   13°46′ E',posts:['Ticket Hall','Car 206','Crossover']};
const metroSections=[
  {site:METRO,level:0,name:'Ticket Hall',mid:[0,13.5],
    gates:[[-4.8,9,6.5,'x',3.7],[4.8,9,6.5,'x',3.7],[-8.24,11,3.1,'z',2.85],[8.24,11,3.1,'z',2.85]],
    starts:[[-7,12],[7,12],[.1,20]]},
  {site:METRO,level:0,name:'Car 206',mid:[0,0],
    gates:[[-4.8,6.7,6.7,'x',3.7],[4.8,6.7,6.7,'x',3.7],[-4.8,-7.9,6.7,'x',3.7],[4.8,-7.9,6.7,'x',3.7],[0,-7.9,2.95,'x',2.29],
      [-8.24,0,3,'z',2.85],[8.24,0,3,'z',2.85]],
    starts:[[-6,5.4],[6,-4.6],[-7.2,-7]]},
  {site:METRO,level:0,name:'Crossover',mid:[0,-17],
    gates:[[-5,-13.2,3.2,'x',2.9],[5,-13.2,3.2,'x',2.9],[-10.8,-13.2,2.6,'x',3],[10.8,-13.2,2.6,'x',3]],
    starts:[[-12.2,-14.65],[12.2,-14.65],[0,-20]]}
];

function* createMetro(){
  const T=THREE,root=new T.Group();
  root.name=metroLocation.name;
  const slices=[],floor={occlusion:mapScreens(),
    bounds:[-13.2,13.2,-21,21],walls:[],rayOnly:[],posts:[],hostages:[],emitters:[],
    // Platform edge stripes and the four openings in the carriage.
    markings:'M-2.09-13V10M2.09-13V10'+[-10,-5,0,5].map(z=>'M-1.55 '+z+'h.78m1.54 0h.78').join(''),
    spawn:[-2.15,18.65,-.21],exit:[0,-20],
    starts:[[-2.15,18.65],[-3.68,17.6],[.15,18],[-3.93,19.75],[.78,19.87]],
    sites:[[2.95,11.8],[0,0],[0,-17]],
    spawns:[[-6.36,19.5],[6.36,19.5],[-6.9,10],[6.9,10],[-11.6,13],[11.6,13],
      [-11.6,2],[11.6,-2],[-6.9,4.4],[6.4,-5.3],[0,5],[0,-10],
      [3.1,-11.7],[-3.1,-11.7],[-11.7,-11.4],[11.7,-11.4],
      [-12,-19.6],[12,-19.6],[3.7,-14.67],[-3.7,-14.67],[0,-20]],
    intercepts:[
      [[-6.9,7.9,-3.8,9],[6.9,7.9,3.8,9],[9.8,11,6.9,11]],
      [[-6.4,-5.3,-3.4,-4.9],[6.8,3,3.3,4.9],[0,-8,0,-5],[9.9,0,6.2,0]],
      [[-6.8,-19,-4.2,-17],[6.8,-19,4.2,-17],[-10.8,-16,-7,-16]]
    ],
    surface:(x,z)=>Math.abs(x)<1.57&&z<10.5||z<-13||Math.abs(x)>8?'hard':'tile'
  };
  const pi=Math.PI,{cos,sin,min,max,abs,sqrt}=Math;
  let seed=621;
  const rand=()=>(seed=seed*16807%2147483647)/2147483647;
  const range=(a,b)=>a+(b-a)*rand();
  const pick=a=>a[rand()*a.length|0],sides=[-1,1];
  const iron=0x454d4f,enamel=0xf5e8cf,coal=0x1b2327,black=0x0d1216,chrome=0xb4c2c2,
    gold=0xeeb757,teal=0x086570,red=0xc7391f,slate=0x365360,rust=0x924421;
  const CEMENT=0,MOSAIC=1,STONE=2,STEEL=3,PRINT=4,GLASS=5,DIAL=7,DISPLAY=8;
  // Both faces of thin steel shells are modelled explicitly. This lets
  // the ballistic traversal measure the depth of a panel or seat.
  // The same failed joints feed the falling drops, wet floor and footsteps.
  const leaks=[[-11.8,4.76],[-6.067,-2.34],[5.629,-9.718],[9.3,-15.08]];
  floor.wetness=(x,z)=>{
    for(const [a,b] of leaks){
      const d=(x-a)**2+((z-b)*.78)**2;
      if(d<1.24)return min(1,1.24-d);
    }
    return 0;
  };
  const bins=new Map(),colors=new Map(),grips=[];
  let fitting=0;
  const color=c=>{
    if(!colors.has(c))colors.set(c,new T.Color(c));
    return colors.get(c);
  };
  let ox=0,oz=0,co=1,si=0,kind='solid';
  function place(x,z,yaw,fn){
    const X=ox,Z=oz,C=co,S=si;
    ox+=x*C+z*S;oz+=z*C-x*S;co=cos(yaw)*C-sin(yaw)*S;si=sin(yaw)*C+cos(yaw)*S;
    fn();ox=X;oz=Z;co=C;si=S;
  }
  function block(x,z,w,d,h,y=0){
    floor.walls.push({x:ox+x*co+z*si,z:oz+z*co-x*si,w:abs(w*co)+abs(d*si),d:abs(w*si)+abs(d*co),h,y});
  }
  const pt=(x,y,z)=>[ox+x*co+z*si,y,oz+z*co-x*si];
  // Attribute 'finish' stores the material recipe. Negative emission
  // means this fitting belongs to the interrupted lighting circuit.
  function quad(a,b,c,d,t,m=STEEL,lit=0,rect=null){
    const x=(a[0]+c[0])*.5,z=(a[2]+c[2])*.5;
    const key=(z<-13?0:z< -3?1:z<7?2:z<14?3:4)+' '+(x<-8?0:x>8?3:x<0?1:2);
    let g=bins.get(key);
    if(!g)bins.set(key,g={p:[],n:[],finish:[],uv:[],idx:{}});
    const ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],vx=d[0]-a[0],vy=d[1]-a[1],vz=d[2]-a[2];
    let nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;
    const inv=1/sqrt(nx*nx+ny*ny+nz*nz);
    nx*=inv;ny*=inv;nz*=inv;
    const side=abs(nx)>.71,flat=abs(ny)>.71;
    const i=g.p.length/3,rgb=color(t);
    for(const p of [a,b,c,d]){
      g.p.push(...p);g.n.push(nx,ny,nz);
      g.finish.push(rgb.r,rgb.g,rgb.b,fitting||m,lit);
      if(!rect)g.uv.push(side?p[2]:p[0],flat?-p[2]:p[1]);
    }
    if(rect){
      const [u,v,U,V]=rect;
      g.uv.push(u,v,U,v,U,V,u,V);
    }
    (g.idx[kind]??=[]).push(i,i+1,i+2,i+2,i+3,i);
  }
  function panel(x,y,z,w,h,t,m,lit,rect){
    quad(pt(x-w/2,y-h/2,z),pt(x+w/2,y-h/2,z),pt(x+w/2,y+h/2,z),pt(x-w/2,y+h/2,z),t,m,lit,rect);
  }
  function top(x,y,z,w,d,t,m,lit){
    quad(pt(x-w/2,y,z+d/2),pt(x+w/2,y,z+d/2),pt(x+w/2,y,z-d/2),pt(x-w/2,y,z-d/2),t,m,lit);
  }
  function box(x,y,z,w,h,d,t,m,lit){
    const l=x-w/2,r=x+w/2,b=y-h/2,a=y+h/2,f=z+d/2,k=z-d/2;
    const p=pt(l,b,f),q=pt(r,b,f),u=pt(r,a,f),v=pt(l,a,f);
    const P=pt(l,b,k),Q=pt(r,b,k),U=pt(r,a,k),V=pt(l,a,k);
    quad(p,q,u,v,t,m,lit);quad(Q,P,V,U,t,m,lit);quad(q,Q,U,u,t,m,lit);quad(P,p,v,V,t,m,lit);
    quad(v,u,U,V,t,m,lit);
    if(b>.01)quad(P,Q,q,p,t,m,lit);
  }
  function rod(a,b,r,t,n=6,lit=0){
    const axis=new T.Vector3().fromArray(b).sub(new T.Vector3().fromArray(a)).normalize();
    const u=new T.Vector3(0,0,1);
    if(abs(axis.z)>.9)u.set(1,0,0);
    u.cross(axis).normalize().multiplyScalar(r);
    const v=new T.Vector3().crossVectors(axis,u);
    const rim=(p,i)=>{
      const c=cos(i*2*pi/n),s=sin(i*2*pi/n);
      return pt(p[0]+u.x*c+v.x*s,p[1]+u.y*c+v.y*s,p[2]+u.z*c+v.z*s);
    };
    let l=rim(a,0),h=rim(b,0);
    for(let i=1;i<=n;i++){
      const j=rim(a,i),k=rim(b,i);
      quad(l,j,k,h,t,STEEL,lit);l=j;h=k;
    }
  }
  /*@@include(metroArt.js)*/
  yield;
  /*@@include(metroLight.js)*/
  /*@@include(metroStation.js)*/
  yield;
  /*@@include(metroTrain.js)*/
  yield;
  /*@@include(metroFares.js)*/
  /*@@include(metroWorks.js)*/
  /*@@include(metroDetails.js)*/
  yield;
  /*@@include(metroProps.js)*/
  /*@@include(metroRender.js)*/
  const panes=[];
  for(const s of sides)for(const mid of [-7.5,-2.5,2.5])for(const half of sides)
    panes.push([s*1.41,1.319,mid+half*.689,.645,.47,s,0]);
  // The same cab panes that catch the station lights stop rounds. Keep
  // them after the passenger windows so a broken window never touches them.
  const offset=panes.length*6;
  const glass=scenery.glazing(root,floor,panes.concat(cabPanes),visual.backup);
  const windscreens=new T.BufferGeometry();
  windscreens.setAttribute('position',glass.geometry.attributes.position);
  windscreens.setIndex(new T.BufferAttribute(glass.geometry.index.array.subarray(offset),1));
  windscreens.computeVertexNormals();
  const windshield=new T.Mesh(windscreens,skin);
  windshield.name='bodywork windscreen';hulls.add(windshield);
  buildCover(floor,[hulls]);
  if(typeof shotFX!=='undefined')floor.receivers=shotFX.receivers(hulls,true);
  return {root,floor,lighting,update,uploads,slices,jostle};
}
