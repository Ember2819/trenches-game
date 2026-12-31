// If the lens can see through a gap, a round goes through it. Stand at
// every doorway and at edges all over each floor, pull the real trigger,
// and compare where the round ends with what the operator was looking at.
window.checkOpenings=(around=500)=>{
  const V=THREE.Vector3,answer=[],look=new V(),side=new V(),up=new V();
  const before={selection:{...selection},seed:_seed,state,muted:_muted};
  const check=(ok,why)=>{if(!ok)throw Error('Openings / '+why)};
  let s=40961;
  const unit=()=>((s=Math.imul(s,1664525)+1013904223>>>0)/4294967296);
  // Rifle and pistol from the hip, on one knee, and over the sights.
  const stances=[[0,0,0],[0,0,1],[1,0,0],[1,0,1],[0,1,0],[1,1,1]];
  try{
    _muted=true;
    for(const forest of [false,true])for(let j=0;j<(forest?1:5);j++){
      if(!j){chooseOperation(forest?BREAKTHROUGH:RESCUE,forest?ASHLINE:DISTRICT);reset()}
      state='playing';
      if(j)enter(j);
      const floor=map.floors[level],[x0,x1,z0,z1]=floor.bounds;
      for(const a of actors){a.active=false;a.hp=0}
      let fired=0,narrow=0,short=0,worst=null;
      function shot(x,z,yaw,pitch,[weapon,ads,crouch]){
        if(!plan.pass(x,z,.3))return;
        Object.assign(player,{x,z,yaw,pitch,weapon,ads,crouch,lag:crouch,vx:0,vy:0,vz:0,walk:0,beltX:0,beltZ:0,
          recoil:0,recoilSpeed:0,drift:0,driftSpeed:0,rollKick:0,kick:0,bloom:0,peekX:0,peekZ:0,lean:0,mag:9,ground:true,
          pitchPunch:0,yawPunch:0,pitchV:0,yawV:0,rollV:0,rollPunch:0,heave:0,land:0,hp:100});
        player.y=floorY(x,z);rememberPose(player);
        cameraPose(player);
        const eye=camera.position.clone();
        look.set(0,0,-1).applyQuaternion(camera.quaternion);
        const aimed=look.clone();
        // The least anyone would see down any line inside the spread.
        side.crossVectors(look,up.set(0,1,0)).normalize();up.crossVectors(side,look);
        let least=40;
        const cone=(ads?.0012:.0125);
        for(let i=0;i<17;i++){
          const r=i?i%2?cone:cone*.5:0,t=i*Math.PI/8;
          const d=look.clone().addScaledVector(side,r*Math.cos(t)).addScaledVector(up,r*Math.sin(t)).normalize();
          least=Math.min(least,plan.shot(eye.x,eye.y,eye.z,d.x,d.y,d.z,40));
        }
        if(least<.9)return;
        const at=nextRound;
        shoot();
        const r=rounds[at%rounds.length];
        const reach=plan.shot(r.x,r.y,r.z,r.dx,r.dy,r.dz,40);
        fired++;
        // Where the barrel itself would have caught the edge.
        const offset=mix(weapon?.079:.128,weapon?0:.009,ads),drop=mix(weapon?.115:.153,weapon?.015:.07,ads);
        const bx=eye.x+offset*Math.cos(yaw),bz=eye.z-offset*Math.sin(yaw),aim=clamp(least,2.2,24);
        const d=look.clone().multiplyScalar(aim).add(eye).sub(side.set(bx,eye.y-drop,bz)).normalize();
        if(plan.shot(bx,eye.y-drop,bz,d.x,d.y,d.z,40)<least-.4)narrow++;
        // Something thin inside the spread is a fair hit: it lies on the line
        // the operator aimed down. An edge off to one side is not.
        side.set(r.x+r.dx*reach,r.y+r.dy*reach,r.z+r.dz*reach).sub(eye);
        if(reach<least-.4&&side.angleTo(aimed)>cone*1.2){
          short++;
          if(!worst||least-reach>worst.gap)worst={gap:+(least-reach).toFixed(2),at:[x,z,yaw,pitch].map(v=>+v.toFixed(2)),weapon,ads,crouch};
        }
      }
      let doors=0;
      for(const b of floor.walls){
        if(!b.swing)continue;
        doors++;
        const tx=+(b.w>b.d),tz=1-tx,half=Math.max(b.w,b.d)/2;
        for(let n=0;n<120;n++){
          // From both sides, up against the frame and square to the middle.
          const out=(n&1?1:-1)*(.45+2.6*unit()**1.5),along=(unit()*2-1)*(half+.45);
          const x=b.x+tx*along+tz*out,z=b.z+tz*along+tx*out;
          const aim=(unit()*2-1)*(half-.05);
          const ax=b.x+tx*aim,az=b.z+tz*aim;
          shot(x,z,Math.atan2(x-ax,z-az),-.1+.2*unit(),stances[n%6]);
        }
      }
      const doorShots=fired;
      for(let n=0;n<(forest?around*4:around);n++)shot(mix(x0,x1,unit()),mix(z0,z1,unit()),unit()*Math.PI*2,-.14+.26*unit(),stances[n%6]);
      answer.push({floor:forest?'Ash':j,doors,doorShots,fired,narrow,short,worst});
    }
    const total=k=>answer.reduce((n,a)=>n+a[k],0);
    check(total('doors')>15&&total('fired')>2500&&total('narrow')>90,'too few shots past an edge '+JSON.stringify(answer));
    check(!total('short'),'rounds stopped by an edge the lens can see past '+JSON.stringify(answer.filter(a=>a.short)));
    return {shots:total('fired'),pastAnEdge:total('narrow'),floors:answer};
  }finally{
    Object.assign(selection,before.selection);_seed=before.seed;_muted=before.muted;
    reset();state=before.state;
  }
};
