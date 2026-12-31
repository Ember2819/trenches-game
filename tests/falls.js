// Exercise the rendered rig through the same model API as a normal draw.
// Both sides of the switchback use the tops of the individual treads.
window.checkFalls=()=>{
  const check=(ok,label)=>{if(!ok)throw Error('fall / '+label)};
  const V=THREE.Vector3,pi=Math.PI;
  function clearance(p){
    const w=wellAt(p.x,p.z);
    if(!w)return p.y;
    const step=floorY(p.x,p.z)*11/1.91;
    const n=(p.x-w.x)*w.side<.86?Math.ceil(step-.0001):Math.floor(step+.0001);
    return p.y-n*1.91/11;
  }
  state='playing';_muted=true;_inStep=true;reset();
  let cases=0,peakSpeed=0,lowest=Infinity,landings=0;
  function fall(label,a,x,z,yaw,angle,seed,rate=30){
    const m=a.model,{root}=m,y=floorY(x,z);
    const s={...a,x,y,z,yaw,walk:0,time:seed,aim:1,phase:0,crouch:+(seed===4),
      headHit:seed===3,impactX:Math.sin(angle),impactZ:Math.cos(angle),death:0,hp:100};
    root.visible=root.matrixWorldAutoUpdate=true;
    root.position.set(x,y,z);root.rotation.y=yaw;
    m.resetPose(s);m.update(1/60,s);
    let flash;
    root.traverse(o=>{if(o.isSprite&&o.position.z<-.6)flash=o});
    const gun=flash.parent,joints=['Head','Hips','LeftLeg','RightLeg','LeftFoot','RightFoot'].map(k=>root.getObjectByName(k));
    function pose(){
      root.updateMatrixWorld(true);
      return [...joints.map(o=>o.getWorldPosition(new V())),gun.localToWorld(new V(0,-.04,-.03)),
        gun.localToWorld(new V(0,.005,flash.position.z+.101))];
    }
    let last=pose();
    const length=last[6].distanceTo(last[7]);
    Object.assign(s,{hp:0,strikeX:x+.08,strikeY:s.headHit?1.55:1.19,strikeZ:z});
    for(let frame=1;frame<=rate*3.3;frame++){
      s.time=seed+frame/rate;s.death=Math.min(1,frame/(1.14*rate));
      m.update(1/rate,s);
      const p=pose();
      check(Math.abs(length-p[6].distanceTo(p[7]))<1e-5,label+' rigid weapon');
      for(let k=0;k<p.length;k++){
        const travel=p[k].distanceTo(last[k])*rate;
        check(travel<13,label+' sudden movement '+travel);
        peakSpeed=Math.max(peakSpeed,travel);
      }
      last=p;
    }
    check(m.settled,label+' sleep');
    const gaps=last.map(clearance);
    for(let k=1;k<10;k++)check(clearance(last[6].clone().lerp(last[7],k*.1))>-.04,label+' barrel');
    lowest=Math.min(lowest,...gaps);
    check(Math.min(...gaps)>-.08,label+' buried '+gaps);
    check(Math.min(...gaps.slice(0,6))<.19,label+' unsupported body');
    check(Math.min(...gaps.slice(6))<.22,label+' unsupported gun');
    if(label==='wall'||label==='desk'){
      for(const p of last)check(plan.fits(p.x,p.z,p.y,0,.001),label+' inside obstacle');
    }
    if(label==='open')check(Math.max(...gaps.slice(6))<.09&&gaps[1]<.28,'level ground');
    s.time+=2;m.update(.1,s);
    check(pose().every((v,i)=>v.equals(last[i])),label+' moved after sleep');
    cases++;
    return last;
  }
  function checkContacts(rate){
    const listen=fallContact,touches=[];
    try{
      fallContact=(x,y,z,gun,speed)=>touches.push({x,y,z,gun,speed});
      const rest=fall('open',foes[1],0,7.45,pi+.18,pi+.41,2,rate);
      check(touches.length===2&&touches[0].gun!==touches[1].gun,'one pack and one weapon');
      check(touches.every(hit=>hit.y===0&&hit.speed>0&&Math.hypot(hit.x,hit.z-7.45)<2.3),'ground contact');
      // Applying an already finished death during a snapshot is silent.
      const s={...foes[1],hp:0,x:0,y:0,z:7.45,time:6,death:1};
      s.model.resetPose(s);s.model.update(1/rate,s);
      check(touches.length===2,'replayed old impact');
      landings+=touches.length;
      return rest;
    }finally{fallContact=listen}
  }
  const a=checkContacts(60);
  const b=checkContacts(20);
  check(a.every((v,i)=>v.distanceTo(b[i])<.001),'fixed step replay '+a.map((v,i)=>v.distanceTo(b[i])));
  const c=fall('open',foes[2],0,7.45,pi+.18,0,3);
  const spread=c[0].distanceTo(a[0]);
  check(spread>.33,'varied resting poses');
  fall('wall',foes[0],-4.48,5.48,-pi/2,-pi/2,4);
  fall('desk',foes[3],.65,5.78,pi,pi,5);
  fall('first flight',allies[0],9,-10,0,0,6);
  fall('landing',foes[2],8.73,-11.73,pi*.5,0,7);
  // Compare the actual mesh at handoff, in flight and after the shooter
  // moves away. Its position buffer is shared with the rest of the gun.
  let drops=0,magGap=0;
  function magazine(label,a,x,z,yaw,{vx=0,vz=0,death=0,top=0,door,lip,crouch=0,rate=60}={}){
    const m=a.model,{root}=m,dt=1/rate,at=death||(a===foes[3]?.26:.225);
    const s={...a,walk:Math.hypot(vx,vz),aim:1,crouch,death:0,hp:100,impactX:.4,impactZ:.9};
    function place(i){
      const t=i*dt;
      s.time=2+t;s.x=x+vx*(death?Math.min(t,0):t);s.z=z+vz*t;s.y=floorY(s.x,s.z);
      s.yaw=yaw+(vx&&!death?Math.max(0,t):0);s.reload=at+t/2.65;
      if(death&&i>=0){s.hp=0;s.death=Math.min(1,(t+dt)/1.14)}
      root.position.set(s.x,s.y,s.z);root.rotation.y=s.yaw;
    }
    camera.position.set(x,1.5,z+1);
    root.visible=root.matrixWorldAutoUpdate=true;
    place(-20);m.resetPose(s);
    const spent=root.getObjectByName('Dropped'),hand=root.getObjectByName('Reload');
    let prior,start,rest,shape,pts,mid;
    const bounds=new THREE.Box3(),p=new V();
    // A replacement drum carries a belt. The empty has a smaller hull.
    function measure(g){
      if(g===shape)return;
      shape=g;
      pts=[...new Set(g.index.array)].map(j=>new V().fromBufferAttribute(g.attributes.position,j));
      mid=bounds.setFromPoints(pts).getCenter(new V());
    }
    const wrist=root.getObjectByName('LeftHand');
    let lastWrist,grip;
    for(let i=-20;i<=2*rate;i++){
      if(door&&i>=48){
        if(i===48)door.omega=6;
        wardDoors.step(STEP);wardDoors.step(STEP);
      }
      // Death may start while the renderer is skipping the root.
      place(i);
      if(death&&!i)root.visible=root.matrixWorldAutoUpdate=false;
      m.update(dt,s);
      root.visible=root.matrixWorldAutoUpdate=true;root.updateMatrixWorld(true);
      if(lip!==undefined){
        // Both the outgoing and replacement magazine travel with the
        // wrist. Include the overhanging lip of the reception desk.
        const point=wrist.getWorldPosition(new V());
        if(lastWrist)check(point.distanceTo(lastWrist)<4.5*dt,label+' wrist jump');
        lastWrist=point;
        if(i===Math.ceil(rate/2))check(hand.visible,label+' missing spare');
        if(hand.visible){
          const local=hand.worldToLocal(point.clone());
          grip??=local;
          check(local.distanceTo(grip)<1e-5,label+' lost grip');
          measure(hand.geometry);
          for(const v of pts){
            p.copy(v).applyMatrix4(hand.matrixWorld);
            check(p.y>=top||p.z>=lip,label+' held magazine through desk');
          }
        }
      }
      if(i===-1){
        check(hand.visible&&!spent.visible,label+' held');
        prior=hand.matrixWorld.clone();prior.elements[12]+=vx*dt;
      }
      if(i<0)continue;
      measure(spent.geometry);
      const world=spent.matrixWorld,c=mid.clone().applyMatrix4(world);
      if(i===0){
        const source=death?prior:hand.matrixWorld;
        check(!hand.visible&&spent.visible&&world.elements.every((v,j)=>Math.abs(v-source.elements[j])<1e-6),label+' handoff');
        start=c;
      }
      if(vx&&!death&&i===6)check(Math.abs(c.x-start.x-.105)<.002&&Math.abs(c.y-start.y+.099)<.001,'inherited motion and gravity');
      bounds.makeEmpty();
      for(const v of pts){
        p.copy(v).applyMatrix4(world);bounds.expandByPoint(p);
        if(label==='wall')check(p.x>=-4.845001,'wall contact');
        if(door&&p.y>.027){
          const dx=p.x-door.x,dz=p.z-door.z,u=dx*door.dx+dz*door.dz;
          if(u>=0&&u<=door.w)check(dx*door.fx+dz*door.fz>=.025999,'door swept through drum');
        }
      }
      if(!vz)check(bounds.min.y>=top-.00001,label+' through surface');
      if(i===2*rate-10)rest=c;
      if(i===2*rate){
        check(c.distanceTo(rest)<1e-6,label+' stays in world');
        if(vz){
          const w=wellAt(c.x,c.z);
          top=w.from===level?0:-3.82;
          for(const b of map.floors[level].rayOnly)
            if(Math.abs(c.x-b.x)<b.w/2&&Math.abs(c.z-b.z)<b.d/2)top=Math.max(top,b.y+b.h);
        }
        const gap=bounds.min.y-top;
        check(gap>=-.00001&&gap<.001,label+' unsupported magazine '+gap);
        magGap=Math.max(magGap,gap);drops++;
      }
    }
    m.update(4.2,s);check(Math.abs(spent.scale.x-.5)<1e-5,label+' fade');
    m.update(.21,s);check(!spent.visible,label+' expired');
  }
  magazine('strafe',allies[0],0,7.45,0,{vx:2});
  magazine('wall',foes[1],-4.49,5.38,0);
  magazine('desk',allies[1],2,5.78,0,{top:.991});
  magazine('kneeling box',allies[0],2,5.78,0,{top:.991,lip:5.52,crouch:1});
  magazine('kneeling drum',foes[3],2,5.78,0,{top:.991,lip:5.52,crouch:1,rate:15});
  magazine('fatal reload',foes[0],2,5.78,0,{death:.18,top:.991});
  magazine('fresh drum',foes[3],0,7.45,pi,{death:.52,vx:1.8});
  magazine('first flight',allies[0],9,-10,0,{vz:-1.5});
  enter(1);
  fall('return flight',allies[1],7.28,-10,pi,pi,8);
  magazine('return flight',foes[0],7.28,-10,pi,{vz:1.5});
  const door=wardDoors.leaves.find(d=>d.x===4&&d.dz===1);
  magazine('swing',foes[3],3.49,-1.24,pi,{door});
  reset();_inStep=false;state='over';
  return {cases,peakSpeed,lowest,spread,drops,magGap,landings};
};
