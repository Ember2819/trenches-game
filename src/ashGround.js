// Scoured paths and gravel bars. Ground height stays within a few cm of
// the movement plane. Water cuts the relief, leaving a broken shoreline.
const deck=boards.map(([x,z,w,d,a])=>({x,z,w:w/2,d:d/2,c:cos(a),s:sin(a)}));
const hollows=pools.map(([x,z,w,d,a])=>({x,z,w,d,c:cos(a),s:sin(a),r:1.62*max(w,d)}));
function waterLevel(x,z){
  let dist=2;
  for(const p of hollows){
    const dx=x-p.x,dz=z-p.z;
    if(abs(dx)>p.r||abs(dz)>p.r)continue;
    const u=(dx*p.c-dz*p.s)/p.w,v=(dz*p.c+dx*p.s)/p.d;
    dist=min(dist,u*u+v*v);
  }
  return dist;
}
function bedY(x,z){
  const edge=max(abs(x),abs(z));
  if(edge>=22)return (22-edge)*.23;
  const grit=noise(8.13*x,8.13*z)*.023+noise(2.76*x,2.76*z)*.016;
  return (.022+grit-.061*sat(1.56-waterLevel(x,z)))*sat(22-edge);
}
for(let j=0,k=0;j<res;j++)for(let i=0;i<res;i++){
  const x=(i+.5)/scale-23,z=(j+.5)/scale-23;
  const bar=noise(.52*x,.52*z)+.61*noise(1.37*x,1.37*z)+.42*noise(6*x,6*z);
  soil[k++]=255;soil[k++]=255*sat(.43+.98*bar);
}
// Feet, a dropped gun and a fallen shoulder share the height of the
// slats. A lookup avoids testing every puddle during each solver pass.
const groundSize=440,heights=new Int8Array(groundSize*groundSize);
for(let j=0;j<groundSize;j++)for(let i=0;i<groundSize;i++){
  const x=(i+.5)/10-22,z=(j+.5)/10-22;
  const board=deck.some(p=>abs((x-p.x)*p.c-(z-p.z)*p.s)<p.w&&abs((z-p.z)*p.c+(x-p.x)*p.s)<p.d);
  heights[i+groundSize*j]=board?90:Math.round(1000*bedY(x,z));
}
floor.bed=(x,z)=>(heights[Math.floor((x+22)*10)+groundSize*Math.floor((z+22)*10)]||0)*.001;
floor.surface=(x,z)=>{
  for(const p of deck){
    const u=x-p.x,v=z-p.z;
    if(abs(u*p.c-v*p.s)<p.w&&abs(v*p.c+u*p.s)<p.d)return 'timber';
  }
  for(const [a,b,c,d,r,stacked] of logs){
    const u=c-a,v=d-b,t=sat(((x-a)*u+(z-b)*v)/(u*u+v*v));
    if((a+t*u-x)**2+(b+t*v-z)**2<(r*(stacked?1.5:1))**2)return 'timber';
  }
  if(waterLevel(x,z)<.94&&bedY(x,z)<.006)return 'water';
  const k=Math.floor((x+23)*scale)+res*Math.floor((z+23)*scale);
  return soil[k*2+1]>137?'gravel':'mud';
};

// Broad ambient occlusion at a bank's foot and beneath the log roofs. Use
// a lower resolution than the contact atlas for the soft sky component.
// Only lay the bed where a cut reaches it. The rest is under the banks.
const outdoorCell=(x,z)=>cuts.some(([l,f,r,t])=>max(l-x,x-r,f-z,z-t)<.93);
for(let iz=0;iz<3;iz++)for(let ix=0;ix<3;ix++){
  const b=batch('mud',15*(ix-1),15*(iz-1)),edges=[-22.5,-7.5,7.5,22.5],pitch=15/68,count=69;
  const laid=new Int32Array(count*count).fill(-1);
  function lay(i,j){
    const at=j*count+i;
    if(laid[at]>=0)return laid[at];
    const x=edges[ix]+i*pitch,z=edges[iz]+j*pitch;
    let shade=1;
    for(const [l,f,r,t] of banks){
      const d=max(0,l-x,x-r,f-z,z-t);
      shade*=1-.055*sat(1-d/1.4)**2;
    }
    for(const [X,Z,w,d] of roofs)shade*=1-.4*sat(1.35-1.5*max(abs(x-X)-w/2+.4,abs(z-Z)-d/2+.4,0));
    const light=shade*(1+.42*noise(.33*x,.33*z)+.24*noise(1.97*x,1.97*z)+.26*noise(5*x,5*z));
    const clay=noise(.84*x,.84*z);
    return laid[at]=vertex(b,x,bedY(x,z),z,.386*x+.155*z,.386*z-.155*x,
      light*(.126+.018*clay),light*.105,light*(.09-.021*clay));
  }
  for(let j=1;j<count;j++)for(let i=1;i<count;i++){
    if(outdoorCell(edges[ix]+(i-.5)*pitch,edges[iz]+(j-.5)*pitch))quad(b,lay(i,j),lay(i,j-1),lay(i-1,j-1),lay(i-1,j));
  }
  if(!b.idx.length)batches.delete(b.key);
  if(ix===2)yield;
}
finish();

for(const {x,z,w,d,y} of floor.walls){
  if(y||w>1&&d>1)continue;
  const r=min(w,d),n=Math.ceil(max(w,d)/r);
  for(let i=0;i<n;i++){
    const t=(i+.5)/n-.5;
    contact(x+(w>d?w*t:0),z+(w<=d?d*t:0),r*1.41+.15,r*1.41+.15,.69);
  }
}
for(const [x,z,r] of floor.trees)contact(x,z,1.7+r,1.3+r,.58);
