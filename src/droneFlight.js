  // Direction hold on the two horizontal sticks. A shallow look down is
  // useful for checking clearance without losing height. In a steep dive
  // forward thrust follows the sight all the way down.
  function thrust(d,v,forward=d.forward){
    const n=Math.max(1,hypot(forward,d.side)),f=forward/n,r=d.side/n;
    const pitch=d.pitch*u(abs(d.pitch),.14,.33),s=sin(d.yaw),c=cos(d.yaw);
    const speed=6.4+(2.4+4.4*u(-pitch,.42,.85))*Math.max(0,f);
    const z=f>0?f*cos(pitch):f;
    v.set(c*r-s*z,0,-s*r-c*z).multiplyScalar(speed);
    v.y=4.1*d.up+speed*Math.max(0,f)*sin(pitch);
    return v;
  }
  const goal=new T.Vector3(),velocity=new T.Vector3(),face={normal:new T.Vector3()};
  const diving=d=>d.forward>0&&d.pitch<-.62&&d.vy< -3.8;
  function integrate(d,dt){
    thrust(d,goal);
    // Let the rebound finish before accepting thrust into the same
    // surface. The other stick is free to slide past uneven sandbags.
    const wall=d.wall;
    if(wall&&goal[wall]*d.into>0&&!diving(d)){
      if(d.t<d.clearAt)goal[wall]=0;
      else if(abs(goal[wall==='x'?'z':'x'])>.5){
        const reach=plan.shot(d.x,d.y,d.z,wall==='x'?d.into:0,0,wall==='z'?d.into:0,.6);
        if(reach<.6)goal[wall]=d.into*clamp((reach-.39)*8,-1.6,1.6);
        else d.wall=null;
      }
    }else d.wall=null;
    d.tilt=damp(d.tilt,-.42*d.forward,9,dt);
    d.roll=damp(d.roll,-.41*d.side,9,dt);
    // A tap nudges it. Speed builds while the stick is held, and turns
    // carry it round instead of letting it slide on into the far wall.
    const g=hypot(goal.x,goal.z);
    if(g>.1){
      const x=goal.x/g,z=goal.z/g,go=d.vx*x+d.vz*z,slip=Math.exp(-(d.wall?6.4:8.5)*dt);
      const run=damp(go,g,go<0?12:go>g?6.4:4.3+3*u(-d.pitch,.42,.85),dt);
      d.vx=run*x+(d.vx-go*x)*slip;d.vz=run*z+(d.vz-go*z)*slip;
    }else{
      const brake=d.forward||d.side?6.4:15;
      d.vx=damp(d.vx,0,brake,dt);d.vz=damp(d.vz,0,brake,dt);
    }
    d.vy=damp(d.vy,goal.y,goal.y?7.3:13,dt);
    d.battery-=dt*(1+.13*abs(d.up)+.17*(abs(d.roll)+abs(d.tilt)));
  }
  // Sweep each component from the result of the preceding one. A blocked
  // axis doesn't cancel the other two. The correction from the host goes
  // through these same tests so a late packet cannot push the lens inside.
  function move(pilot,d,dt){
    const [l,r,f,b]=map.floors[level].bounds,dive=diving(d);
    const city=theatre===DISTRICT&&level<4;
    let impact=false,hard=0;
    velocity.set(d.vx,d.vy,d.vz);
    for(const k of 'xzy'){
      const up=k==='y';
      let v=velocity[k];
      if(d.error){
        const adj=clamp(d.error[k]*9,-2.5,2.5);
        d.error[k]-=adj*dt;v+=adj;
      }
      if(abs(v)<.0001)continue;
      const sign=Math.sign(v),x=k==='x'?sign:0,y=up?sign:0,z=k==='z'?sign:0;
      const edge=x?x>0?r-d.x:d.x-l:z?z>0?b-d.z:d.z-f:
        y>0?(city?3.22:10)-d.y:d.y+(city&&level?1.86:.22);
      const reach=up?1.6:2.6,hit=plan.shot(d.x,d.y,d.z,x,y,z,reach,false,face);
      const cushion=up?.115:.153;
      const gap=Math.min(edge,hit)-cushion;
      if(gap<=abs(v)*dt){
        if(hit<reach&&hit<=edge){
          if(dive||y<0&&(!face.kind||face.normal.y>.46)&&nearFeet(pilot,d))impact=true;
          // A riser or a rough plank can be skimmed while holding W.
          if(!up&&!dive&&d.up>=0&&plan.shot(d.x,d.y,d.z,0,1,0,.36)===.36&&
            plan.shot(d.x,d.y+.22,d.z,x,0,z,.37)===.37)d.y+=dt*1.6;
        }
        hard=Math.max(hard,abs(v));
        if(!up&&abs(v)>.34&&d.t-d.tap>.24){
          d.wall=k;d.into=sign;d.clearAt=d.t+.54;
          velocity[k]=-sign*Math.min(2.3,1.78+abs(v)*.25);
        }else velocity[k]=-sign*Math.min(.83,abs(v)*.26);
        if(d.error)d.error[k]=0;
        continue;
      }
      // Rolling off the throttle on approach still leaves a light tap.
      const limit=dive?16:.85+gap*4.1;
      d[k]+=sign*Math.min(abs(v),limit)*dt;
      velocity[k]=clamp(velocity[k],-limit,limit);
    }
    d.vx=velocity.x;d.vy=velocity.y;d.vz=velocity.z;
    // Descending next to a sloping bank can close the side clearance
    // without any sideways input. Keep the lens off that face too.
    if(!impact&&velocity.lengthSq()>.0001)for(const k of 'xyz'){
      const x=+(k==='x'),y=+(k==='y'),z=+(k==='z'),pad=y?.096:.122;
      const front=plan.shot(d.x,d.y,d.z,x,y,z,pad),back=plan.shot(d.x,d.y,d.z,-x,-y,-z,pad);
      d[k]+=clamp(front-back,-.014,.014);
    }
    if(hard>.34&&d.t-d.tap>.24){
      d.tap=d.t;d.knock=Math.min(1,hard*.54);
      const p=soundPath(d.x,d.y,d.z);
      play('foley',(player.drone===d?.57:.62/(1+p.d))*d.knock,1.14,2.48,.12,p);
    }
    return impact;
  }
  function nearFeet(pilot,d){
    for(let i=-1;i<actors.length;i++){
      const a=i<0?player:actors[i];
      if(a===pilot||!a.hp||a.active===false||onApproach(a)||!(isVersus()||a.kind==='enemy'))continue;
      if(abs(d.y-a.y)<.56&&dist(a,d)<1.65&&plan.sees(a,d,a.y+.29,d.y))return true;
    }
    return false;
  }
  function touches(a,d){
    for(let i=-1;i<actors.length;i++){
      const b=i<0?player:actors[i];
      if(b===a||!b.hp||b.active===false||onApproach(b)||d.y<b.y-.04||d.y>headHeight(b)+.16||dist(b,d)>.325)continue;
      if(!isVersus()&&b.kind!=='enemy'&&hypot(d.x-d.cx,d.z-d.cz)<.82)continue;
      if(plan.sees(b,d,d.y,d.y))return true;
    }
    return false;
  }
