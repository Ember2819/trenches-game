// The suppression units mount flush against structural cover. Search near
// each crossing, keeping the nozzle clear of door swings, spawns and props.
function suppressionSites(floor,plan,theatre){
  const lanes={
    [DISTRICT]:[[-3.6,10.74],[6.3,5.28],[-5.1,-.79],[3.4,-8.7]],
    [ASHLINE]:[[-4.6,9.45],[4.4,2.65],[-4.4,-2.65],[4.6,-9.45]],
    [METRO]:[[3.25,11.7],[-4.5,3.5],[4.14,-5.9],[-3.75,-15.1]],
    [RIG]:[[-4.7,11.72],[5.92,3.55],[-6.62,-4.9],[4.16,-13.3]]
  };
  const units=[];
  for(const [x,z] of lanes[theatre]){
    const options=[];
    for(const w of floor.walls){
      if(w.navOnly||w.gate||w.swing||w.h<1.58||(w.y||0)>.53)continue;
      for(const [nx,nz] of [[0,1],[0,-1],[1,0],[-1,0]]){
        const span=(nx?w.d:w.w)*.5-.3;
        if(span<.07)continue;
        const a=clamp(x-w.x,-span,span),b=clamp(z-w.z,-span,span);
        const tx=w.x+(nx?nx*w.w*.5:a),tz=w.z+(nz?nz*w.d*.5:b);
        const dx=x-tx,dz=z-tz,d2=dx*dx+dz*dz;
        if(d2>81)continue;
        options.push({tx,tz,nx,nz,cost:d2-1.86*(dx*nx+dz*nz)});
      }
    }
    options.sort((a,b)=>a.cost-b.cost);
    for(const {tx,tz,nx,nz} of options){
      // Trace back to the actual visible face. Some concrete walls have
      // pipes or lining a short distance in front of their collision box.
      const cx=tx+1.37*nx,cz=tz+1.37*nz;
      if(!plan.pass(cx,cz,.81))continue;
      const depth=plan.shot(cx,1.08,cz,-nx,0,-nz,1.84);
      if(depth<1.13||depth>1.53)continue;
      const X=cx-nx*(depth-.141),Z=cz-nz*(depth-.141);
      if(!plan.pass(X,Z,.074)||units.some(q=>Math.hypot(q.x-X,q.z-Z)<4.1))continue;
      if(!plan.sees({x:cx,z:cz},{x:X,z:Z},1.31,1.03))continue;
      if(![.76,1.43].every(y=>Math.abs(plan.shot(cx,y,cz,-nx,0,-nz,1.84)-depth)<.124))continue;
      units.push({x:X,y:1.08,z:Z,cx,cz,nx,nz,at:-1});
      break;
    }
  }
  return units;
}
