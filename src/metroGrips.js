// Thirty pendulums share the station pass. Only the pivot and one 2D
// rotation per grip go to the GPU. Geometry and light maps stay resident.
const straps=grips.map(({x})=>new T.Vector4(x,2,1,0));
let gripStep=0;
function resetGrips(){
  gripStep=0;
  for(let i=0;i<grips.length;i++){
    const g=grips[i];
    g.theta=g.v=0;straps[i].set(g.x,2,1,0);
  }
}
function jostle(x,y,z,force){
  const radius=force>3?6:2.65;
  if(abs(x)>radius+.8||z>6+radius||z< -11-radius)return;
  for(const g of grips){
    const dx=g.x-x,dz=g.z-z,r=sqrt(dx*dx+dz*dz+(y-1.84)**2);
    if(r<radius)g.v+=force*(1-r/radius)**2*(dx>0?1:-1);
  }
}
function swingGrips(dt){
  gripStep+=dt;
  if(gripStep<1/40)return;
  const h=min(.059,gripStep),t=visual.clock.value;
  gripStep=0;
  const decay=Math.exp(-1.17*h),fan=.032*sin(1.82*t)+.009*sin(4.4*t);
  for(let i=0;i<grips.length;i++){
    const g=grips[i],rest=fan+.016*sin(3.1*t+.65*g.z);
    // A 21 cm suspended grip has a period just under one second.
    g.v=(g.v+h*(rest-g.theta)*(44+2.46*(i%4)))*decay;
    g.theta+=g.v*h;
    if(abs(g.theta)>.93){g.theta=g.theta>0?.93:-.93;g.v*=-.38}
    straps[i].z=cos(g.theta);straps[i].w=sin(g.theta);
  }
}
