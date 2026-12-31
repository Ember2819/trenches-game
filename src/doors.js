// Double-action ward doors. Navigation still sees the walkable threshold.
// Sight lines, leaning and shots meet each moving panel in its own frame.
// Each entry has a centre in metres and two angles in degrees. Null
// denotes a missing panel and zero a closed one.
function createWardDoors(){
  const T=THREE,HALF=.026,TOP=2.447,BOTTOM=.027,STOP=1.558;
  const portals=[
    [[-5,7.5,null,-64],[5,5,-18,57],[-2.65,-2,-31,61],[2.15,-2,-12,null]],
    [[4,-.51,0,0],[-4,-9.13,-32,64],[6.5,5.61,53,null],
     [-8.32,-4.85,0,0],[1.76,-5.87,-13,24]],
    [[-4.01,6.51,31,0],[-4.01,-.66,-62,null],[-4.01,-7.52,0,-16],
     [1.47,3.93,null,51],[8.49,-4.61,8,-4]],
    [[.92,5.37,0,-13],[4.46,-1.4,47,null],[.59,-4.14,-52,17],
     [7.67,-3.47,-59,0],[3.65,9.8,null,31]],
    []
  ];
  const groups=portals.map((frames,i)=>{
    const out=[];
    for(const [x,z,left,right] of frames){
      const b=map.floors[i].walls.find(b=>Math.abs(b.y-2.51)<.001&&
        Math.abs(b.x-x)+Math.abs(b.z-z)<.001);
      if(!b)throw Error('No door frame at '+x+', '+z);
      b.swing=.18;
      const tx=+(b.w>b.d),tz=1-tx;
      const half=Math.max(b.w,b.d)/2-.093;
      for(const s of [1,-1]){
        const base=s>0?left:right;
        if(base===null)continue;
        // A route keeps clear of a swung leaf on either side. The body,
        // sights and bullets still meet its actual moving position.
        const px=x-s*half*tx,pz=z-s*half*tz;
        map.floors[i].walls.push({navOnly:true,x:px,z:pz,w:tx?.18:2*half+.22,d:tx?2*half+.22:.18,y:0,h:TOP});
        out.push({x:px,z:pz,w:half,ux:tx*s,uz:tz*s,
          nx:-tz,nz:tx,side:s,pane:{kind:'door',n:new T.Vector3(),p:new T.Vector3(),h:.276},
          rest:base*Math.PI/180,slot:out.length});
      }
    }
    return out;
  });
  let leaves=[],dirty=false,active;
  const motion={trace,push};
  function turn(d,a){
    const c=Math.cos(a),s=Math.sin(a);
    d.a=a;d.dx=d.ux*c+d.nx*s;d.dz=d.uz*c+d.nz*s;
    d.fx=d.nx*c-d.ux*s;d.fz=d.nz*c-d.uz*s;
    dirty=true;
  }
  function reset(i){
    if(active)active.doors=null;
    active=map.floors[i];active.doors=motion;
    leaves=theatre!==DISTRICT?[]:groups[i];
    for(const d of leaves){
      turn(d,d.rest);d.start=d.a;d.omega=0;d.pane.broken=false;d.cooldown=d.pushed=0;
    }
    panels.visible=windows.visible=!!leaves.length;
    panels.count=windows.count=leaves.length;
    sync();
  }
  // Pull the leaves to behind boards that somebody nailed over the frame.
  function shut(gates){
    for(const d of leaves)if(gates.some(([x,z])=>Math.hypot(d.x+d.ux*d.w-x,d.z+d.uz*d.w-z)<.7)){turn(d,0);d.start=0;d.omega=0}
    sync();
  }
  // A round can pass through the glass if the whole thickness
  // of the ray fits inside the opening, including oblique shots.
  function through(u,v){
    const x=Math.max(0,Math.abs(u-.54)-.154);
    const y=Math.max(0,Math.abs(v-1.567)-.237);
    return x*x+y*y<.039*.039;
  }
  function trace(x,y,z,dx,dy,dz,limit,r=0){
    if(!leaves.length||!limit||y>TOP+r&&dy>=0||y<BOTTOM-r&&dy<=0)return limit;
    const ax=x+dx*limit,az=z+dz*limit,pad=1.36+r;
    const l=Math.min(x,ax)-pad,h=Math.max(x,ax)+pad,f=Math.min(z,az)-pad,b=Math.max(z,az)+pad;
    const iy=1/(dy||1e-12),a=(BOTTOM-y-r)*iy,c=(TOP-y+r)*iy;
    const bottom=Math.max(0,Math.min(a,c)),top=Math.max(a,c);
    if(bottom>=limit||top<=bottom)return limit;
    for(let j=0;j<leaves.length;j++){
      const d=leaves[j];
      if(d.x<l||d.x>h||d.z<f||d.z>b)continue;
      const X=x-d.x,Z=z-d.z,q=X*d.fx+Z*d.fz,inv=1/(dx*d.fx+dz*d.fz||1e-12);
      const t1=(-HALF-r-q)*inv,t2=(HALF+r-q)*inv;
      let near=Math.max(bottom,Math.min(t1,t2)),far=Math.min(top,Math.max(t1,t2));
      if(near>=far||near>=limit)continue;
      const u=X*d.dx+Z*d.dz,du=dx*d.dx+dz*d.dz,iu=1/(du||1e-12);
      const t3=(-u-r)*iu,t4=(d.w+.0001+r-u)*iu;
      near=Math.max(near,Math.min(t3,t4));far=Math.min(far,Math.max(t3,t4));
      if(near>=far||near>=limit)continue;
      if(!r&&through((u+near*du)/d.w,y+near*dy)){
        if(through((u+far*du)/d.w,y+far*dy))continue;
        // At shallow angles the round catches the inside of the frame.
        let lo=near,hi=far;
        for(let i=0;i<8;i++){
          const t=(lo+hi)*.5;
          if(through((u+t*du)/d.w,y+t*dy))lo=t;else hi=t;
        }
        near=hi;
      }
      limit=near;
    }
    return limit;
  }
  function noise(d,power,stop=false){
    if(d.cooldown>0)return;
    d.cooldown=.33;
    hingeSound(d.x+d.dx*d.w*.72,d.z+d.dz*d.w*.72,power,stop);
  }
  function step(dt){
    for(let j=0;j<leaves.length;j++){
      const d=leaves[j];
      d.cooldown-=dt;d.pushed-=dt;d.start=d.a;
      if(!d.omega)continue;
      let a=d.a+d.omega*dt;
      d.omega*=1-3.32*dt;
      if(Math.abs(a)>=STOP){
        a=Math.sign(a)*STOP;
        if(Math.abs(d.omega)>1)noise(d,Math.min(1,Math.abs(d.omega)*.24),true);
        d.omega*=-.19;
      }else if(Math.abs(d.omega)<.013)d.omega=0;
      turn(d,a);
    }
  }
  // Resolve a moving body against the nearest point on the panel. A body
  // near the outer corner pushes the tip instead of the infinite plane.
  function push(a,x,z,r){
    const R=r+HALF;
    for(let j=0;j<leaves.length;j++){
      const d=leaves[j],X=x-d.x,Z=z-d.z;
      const length2=X*X+Z*Z;
      if(length2>(d.w+R)**2)continue;
      const u=X*d.dx+Z*d.dz,side=X*d.fx+Z*d.fz;
      if(Math.abs(side)>=R||u<0||u>d.w&&side**2+(u-d.w)**2>=R*R)continue;
      if(length2<R*R){
        if((a.x-d.x)**2+(a.z-d.z)**2<length2)continue;
        return false;
      }
      const before=(a.x-d.x)*d.fx+(a.z-d.z)*d.fz;
      const dir=(Math.abs(before)>.002?before:side)>0?-1:1;
      const length=Math.sqrt(length2);
      const edge=length2>d.w*d.w+R*R ?
        Math.acos(clamp((length2+d.w*d.w-R*R)/(2*d.w*length),-1,1)):
        Math.asin(R/length);
      const q=Math.atan2(side,u)+dir*edge;
      // Both the kick and any number of contacts have to share the
      // same motion budget, including repeated axis and squad pushes.
      const maxTurn=9.1*STEP;
      const next=clamp(d.a+q,Math.max(-STOP,d.start-maxTurn),Math.min(STOP,d.start+maxTurn));
      if(Math.abs(q)>.22&&Math.abs(before)<Math.abs(side))continue;
      if(Math.abs(next-d.a)>.00001){
        const speed=Math.min(6.3,Math.abs(next-d.a)*106);
        if(speed>.39&&d.pushed<=0){
          noise(d,Math.min(1,.43+speed*.16));
          if(a===player||a.kind==='ally')hearMotion(a,3.1+Math.min(5.9,speed*1.39));
          if(a===player&&!(a.time<a.pressUntil)){
            // Take some of the load on the shoulder and pull the muzzle
            // clear of the leaf. The impact is felt through the mount.
            const side=(d.x-x)*Math.cos(a.yaw)-(d.z-z)*Math.sin(a.yaw);
            const strength=Math.min(1,.22*speed);
            a.heave+=.014*strength;
            a.pitchV-=.18*strength;
            a.rollV+=.25*strength*clamp(side,-1,1);
            a.pressUntil=a.time+.15;
          }
        }
        if(a===player)a.pressUntil=Math.max(a.pressUntil||0,a.time+.063);
        d.pushed=.18;
        d.omega=dir*Math.max(speed,dir*d.omega*.91);
        turn(d,next);
      }
      if(Math.abs(next-d.start)>=maxTurn-.00001||Math.abs(next)>=STOP-.0001)return false;
    }
    return true;
  }
  // The clear pane is a separate, non-blocking collision plane. Clip it
  // to the same segment as every other breakable, including the victim.
  function glass(r,stop,smash){
    if(!leaves.length||stop<=0)return;
    for(let j=0;j<leaves.length;j++){
      const d=leaves[j],pane=d.pane;
      if(pane.broken)continue;
      const incidence=r.dx*d.fx+r.dz*d.fz;
      if(Math.abs(incidence)<1e-6)continue;
      const X=d.x-r.x,Z=d.z-r.z,t=(X*d.fx+Z*d.fz)/incidence;
      if(t<0||t>stop)continue;
      const u=(r.dx*t-X)*d.dx+(r.dz*t-Z)*d.dz;
      if(!through(u/d.w,r.y+t*r.dy))continue;
      pane.p.set(d.x+.54*d.w*d.dx,1.567,d.z+.54*d.w*d.dz);
      pane.n.set(d.fx,0,d.fz);
      smash(pane,t);
      dirty=true;
    }
  }
  /*@@include(doorArt.js)*/
  function receive(d,angle,speed){
    if(Math.abs(angle-d.a)>.035&&Math.abs(speed)>.75)noise(d,.6);
    turn(d,clamp(angle,-STOP,STOP));d.start=d.a;d.omega=clamp(speed,-6.3,6.3);
  }
  return {reset,shut,step,push,trace,sync,strike,glass,receive,get leaves(){return leaves}};
}
