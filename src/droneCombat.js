  function burst(x,y,z,id){
    blast={x,y,z,time:score};
    fieldEffects.erupt(x,y,z,id,true);
    arenas.active?.jostle?.(x,y,z,8.5);
    if(isAshline())weather.blast(x,y,z,1);else weather.disturb(x,y,z);
    const r=hypot(player.x-x,chest(player)-y,player.z-z);
    if(r<13){
      const k=(1-r/13)**2;
      player.shock=Math.max(player.shock,k);
      player.jolt=Math.max(player.jolt||0,k);
      player.rollPunch+=(sin(id)>.1?.25:-.25)*k;
      player.kick+=.52*k;
    }
    radio.bang(x,y,z);
  }
  function flash(c){
    if(!blast)return false;
    const power=1-(score-blast.time)*6.7;
    if(power<=0){blast=null;return false}
    c.set(blast.x,blast.y+.12,blast.z,1).applyMatrix4(camera.matrixWorldInverse);
    c.w=power*power*15;return true;
  }
  function detonate(a){
    const origin=a.drone,{x,y,z}=origin,id=(score*1000)|0;
    end(a);
    burst(x,y,z,id);
    if(lan.live)lan.doAction(11,x,y,z,id);
    for(let i=-1;i<actors.length;i++){
      const b=i<0?player:actors[i];
      if(!b.hp||b.active===false||b.safeUntil>score||onApproach(b))continue;
      const dx=b.x-x,dz=b.z-z,low=b.y+.18,high=headHeight(b)-.13;
      const range=hypot(dx,clamp(y,low,high)-y,dz);
      if(range>=4.25)continue;
      // Test the exposed parts separately. A low wall protects the legs,
      // a complete wall intercepts every ray, including a point-blank blast.
      let hits=0,at=0;
      for(const h of [low,chest(b),high]){
        if(plan.shot(x,y,z,dx,h-y,dz,1,true)<1)continue;
        at+=h;hits++;
      }
      if(!hits)continue;
      const Y=at/hits,n=1/Math.max(.01,hypot(dx,Y-y,dz));
      const damage=292*(1-range/4.25)**1.65*(.53+.47*hits/3);
      applyHit({source:a,blast:origin,x:b.x,y:Y,z:b.z,dx:dx*n,dy:(Y-y)*n,dz:dz*n},b,false,damage,range);
    }
  }
  // Rounds pass the drone by, so nobody wastes one on it. They look up,
  // lower the gun and back away. A person in sight matters more to them.
  function react(a,dt){
    if(a.kind!=='enemy'&&!(isVersus()&&a.kind==='ally'))return;
    let target=null,r=15;
    for(const pilot of squad){
      const d=pilot.drone;
      if(!d||d.t<2.87||a===pilot)continue;
      const h=hypot(d.x-a.x,d.y-a.y-1,d.z-a.z);
      if(h<r){target=d;r=h}
    }
    if(!target){a.hunt=null;return}
    const y=a.y+1.42-.32*a.crouch;
    let h=a.hunt;
    if(h?.target!==target)h=a.hunt={target,time:0,check:-1};
    if(h.check<=score){
      h.seen=plan.sees(a,target,y,target.y);
      h.check=score+.092;
    }
    if(!h.seen&&(r>6||a.target||h.time>.8))return;
    h.time+=dt;
    if(h.time<.19)return;
    const near=h.seen&&r<6;
    if(a.target?.hp>0&&r>3.4||!near&&h.time>2.6)return;
    const yaw=angle(a,target);
    a.yaw+=clamp(wrap(yaw-a.yaw),-6*dt,6*dt);
    a.pitch=damp(a.pitch,Math.atan2(target.y-y,dist(a,target)),9,dt);
    a.aim=damp(a.aim,0,8,dt);a.burst=0;
    if(a.draw)a.draw=Math.max(0,a.draw-dt/.3);
    const x=a.x,z=a.z;
    if(near){
      const side=a.i%2?1:-1;
      const away=r<1.35?2.35:r<3?1.75:.65;
      plan.slide(a,(sin(yaw)*away+cos(yaw)*side)*dt,(cos(yaw)*away-sin(yaw)*side)*dt);
      // Pinned against a traverse, break in the other direction.
      if(hypot(a.x-x,a.z-z)<dt*.35)plan.slide(a,-cos(yaw)*side*dt*2,sin(yaw)*side*dt*2);
    }
    const speed=hypot(a.x-x,a.z-z)/dt;
    a.walk=damp(a.walk,speed/2.3,12,dt);a.phase+=speed*dt*4;
    return true;
  }
