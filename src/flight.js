// Helicopter coordinates are metres relative to the painted H. Passengers
// keep their actual bodies, loadouts and injuries for the whole flight.
const flight=(()=>{
  const crew=[],eye=new THREE.Vector3(),gaze=new THREE.Euler();
  const half=Math.PI*.5,deck=.872;
  let regroup=false,cutWalk=false,boarding=0,turn=1,look=0,lookUp=0,watchX=0,watchY=0,freeLook=false;
  /*@@include(clinicFlight.js)*/
  function reset(){
    clearClinic();flightError=0;
    for(const {a} of crew)a.flinchSeat=a.turnSeat=0;
    evacuation=boarding=look=lookUp=watchX=watchY=0;
    crew.length=0;regroup=cutWalk=freeLook=false;
  }
  function clearPad(a,r){
    // The rotor wash builds as the wheels descend. Allow room to get out
    // of the way even when a player has stopped in the middle of the H.
    const apron=smoothStep(landing,.552,.69);
    if(!apron)return;
    const dx=a.x-exit.x,dz=a.z-exit.z;
    if(dz< -5.04||dz>7.65)return;
    const width=(dz>3.2?mix(r,.65,smoothStep(dz,3.2,4.5)):r)*apron;
    if(Math.abs(dx)>=width)return;
    // Use the nearest face. The nose and tail stay easy to walk around.
    const end=dz<0?-5.04:7.65;
    if(Math.abs(dz-end)<width-Math.abs(dx))a.z=exit.z+end;
    else a.x=exit.x+(dx<0?-width:width);
  }
  function begin(sharedLift){
    reset();evacuation=.001;
    wing=player.x<exit.x?-1:1;
    turn=player.z<exit.z?-1:1;
    cameraPose(player);eye.copy(camera.position);gaze.copy(camera.rotation);
    player.nv=player.lamp=false;player.inspect=-1;
    $('hud').style.visibility='hidden';
    strapSound(1.1,.17);
    // Reserve seats by entrance first. Those who go in first can walk
    // the furthest down the aisle without crossing the opposite file.
    const people=[...civilians,...allies].filter(a=>a.active&&a.hp>0);
    if(onPass()||lan.live){
      // Any operator can signal extraction. A partner might still be in
      // the carrier or behind a wall. Cut to the apron in that case so
      // the camera never has to fly through the wrecks to catch up.
      const approach={x:exit.x+wing*3.72,z:exit.z+1.98*turn};
      cutWalk=regroup=!player.hp||dist(player,approach)>6.7||!plan.clear(player,approach,.14);
      // The local seat is absent from each client's list of visible
      // passengers. Use the total surviving squad for a shared lift time.
      if(onPass()){
        const survivors=people.length+Number(player.hp>0);
        boarding=3.22+.88*(survivors-1);
        people.sort((a,b)=>dist(a,exit)-dist(b,exit));
      }
    }
    const west=people.filter(a=>a.x<exit.x).length;
    const row=[-.608,0,.608].flatMap(x=>[-1,1].map(z=>({x,z})));
    const places=[row.slice(0,west),row.slice(row.length-people.length+west)];
    const lanes=[0,0];
    for(const a of people){
      const side=a.x<exit.x?-1:1,lane=+(side>0),seats=places[lane];
      let index=0,best=-Infinity;
      for(let i=0;i<seats.length;i++){
        const {x,z}=seats[i];
        const priority=-x*side+(z*(a.z-exit.z)>0?.09:0);
        if(priority>best){best=priority;index=i}
      }
      const seat=seats.splice(index,1)[0];
      const door={x:exit.x+side*2.04,z:exit.z};
      let join=null;
      if((onPass()||lan.live)&&(dist(a,door)>8.4||!plan.clear(a,door))){
        const i=crew.length;
        join={x:exit.x+side*(4.32+.62*(i>>1)),z:exit.z+(i%2?1:-1)*(.81+.48*(i>>1))};
        regroup=true;
      }
      const path=join?[door]:plan.route(a,door);
      if(!path.length||dist(path.at(-1),door)>.01)path.push(door);
      const length=path.reduce((sum,p,i)=>sum+dist(i?path[i-1]:(join||a),p),0);
      const speed=a.kind==='ally'?3.64:3.1;
      const start=onPass()?boarding-1.56-.88*(people.length-crew.length-1):
        Math.max(.27+length/speed,lanes[lane],boarding+.18);
      lanes[lane]=start+.88;
      if(!onPass())boarding=start;
      const wait=Math.max(join?.25:0,start-Math.max(length/speed+.1,1.52));
      crew.push({a,side,seat,start,wait,path,join,speed:length/Math.max(.04,start-wait-.04)});
      a.queue=null;a.target=null;a.reload=-1;a.bound=false;a.guard=false;
    }
    if(!onPass()){
      boarding=Math.max(2.05,boarding+1.56);
      // Each guest leaves their own body out of the boarding queue.
      // Fit the two files to the lead's takeoff time, keeping the full
      // climb and sit animation for the last person through either door.
      if(lan.guest&&Number.isFinite(sharedLift)&&sharedLift>=2.05&&sharedLift<30){
        const scale=Math.min(1,(sharedLift-1.56)/(boarding-1.56));
        for(const p of crew){p.start*=scale;p.wait*=scale;p.speed/=scale}
        boarding=sharedLift;
      }
      prepareClinic();
    }
  }
  function move(passenger,t,dt,lift,pad=exit){
    const {a,side,seat,start,wait,path,speed}=passenger;
    const u=t-start;
    if(passenger.join){
      if(t<.225)return;
      Object.assign(a,passenger.join,{y:0,walk:0});
      rememberPose(a);passenger.join=null;
    }
    const x=a.x,z=a.z;
    let yaw=a.yaw;
    if(u<0){
      // Stagger the final few steps so people don't stack in the door.
      let budget=t<wait?0:speed*dt;
      while(budget>0&&path.length){
        const p=path[0],d=dist(a,p);
        if(d>.001)yaw=angle(a,p);
        if(d<=budget){a.x=p.x;a.z=p.z;budget-=d;path.shift()}
        else{a.x+=budget*(p.x-a.x)/d;a.z+=budget*(p.z-a.z)/d;break}
      }
      if(!path.length)yaw=side*half;
    }else{
      const across=smoothStep(u,.23,1.38),sit=smoothStep(u,.9,1.57);
      const dx=mix(2.04,1.48,smoothStep(u,0,.46))*side;
      a.x=pad.x+mix(dx,seat.x,across);
      a.z=pad.z+seat.z*.849*smoothStep(u,.68,1.41)+lift.z;
      a.y=.44*smoothStep(u,.04,.42)+(deck-.44)*smoothStep(u,.4,.76)+lift.y;
      yaw=side*half*(1-seat.z*smoothStep(u,.64,1.41));
      if(lift.yaw){
        // Transform a seated passenger as part of the airframe. The bay
        // passengers and seats stay aligned all the way through the turn.
        const x=seat.x,z=seat.z*.849;
        a.x=pad.x+lift.x+lift.cos*x+lift.sin*z;
        a.z=pad.z+lift.z+lift.cos*z-lift.sin*x;
        yaw+=lift.yaw;
      }
      a.board=smoothStep(u,-.04,.36);
      a.seated=sit;
      if(u>=.26&&u-dt<.26)boot(.34,.5*side*wing,a);
      if(u>=1.25&&u-dt<1.25)strapSound(.33,-seat.z*.35);
    }
    a.yaw+=wrap(yaw-a.yaw)*(lift.yaw?1:1-Math.exp(-14*dt));
    const step=Math.hypot(a.x-x,a.z-z)*(1-a.seated);
    a.phase+=step*3.53;a.time+=dt;
    a.walk=damp(a.walk,Math.min(1,step/(2.6*dt)),16,dt);
    a.hit=damp(a.hit,0,8,dt);a.pitch=damp(a.pitch,0,7,dt);
    a.crouch=damp(a.crouch,0,9,dt);a.aim=damp(a.aim,0,8,dt);
  }
  const offset={x:0,y:0,z:0,yaw:0,cos:1,sin:0};
  function ascent(t){
    const c=Math.max(0,t-boarding-1.78);
    if(mode===RESCUE&&c>0)return depart(c,offset);
    offset.x=offset.sin=offset.yaw=0;offset.cos=1;
    offset.y=.83*c*c;offset.z=-.37*c*c;
    return offset;
  }
  function tick(dt){
    if(flightError){
      const correction=dt*clamp(5*flightError,-.5,1.5);
      dt+=correction;flightError-=correction;
    }
    evacuation+=dt;
    const t=evacuation,u=t-boarding,lift=ascent(t);
    for(const item of crew){
      move(item,t,dt,lift);
      if(mode===RESCUE&&u>4)passengerReaction(item,u);
    }
    for(const a of actors)if(a.active&&!a.hp){
      a.time+=dt;a.death=Math.min(1,a.death+dt/1.14);
    }
    const p=player;
    p.time+=dt;p.kick=damp(p.kick,0,14,dt);p.hit=damp(p.hit,0,2,dt);
    p.ads=damp(p.ads,0,13,dt);
    if(u>.72){
      look=clamp(look-lookX*.0018*prefs.sensitivity,-1.2,1.2);
      lookUp=clamp(lookUp-lookY*.0018*prefs.sensitivity,-.83,.76);
      // Ease an earlier glance into the cabin back to the door during
      // the pilot's turn. New input gives the rider full control to the end.
      if(mode===RESCUE&&u>2.66&&!freeLook){
        if(lookX||lookY)freeLook=true;
        else if(u<6.47&&prefs.motion){
          const rate=2.24*smoothStep(u,3.11,3.92);
          look=damp(look,0,rate,dt);lookUp=damp(lookUp,0,rate,dt);
        }
      }
      watchX=damp(watchX,look,22,dt);watchY=damp(watchY,lookUp,22,dt);
    }
    lookX=lookY=0;
    if(u>.26&&u-dt<=.26)boot(.76,-.12);
    if(u>.63&&u-dt<=.63){boot(.91,.19);strapSound(.84,.26)}
    if(u>1.36&&u-dt<=1.36)strapSound(.92,-.28);
    if(mode===RESCUE)blastSound(u-dt,u);
    if(u>=(mode===RESCUE?clearTime:5.94)&&!lan.guest)
      finish(true,onPass()?'Raven 2 is clear of Blackpine Pass. Your squad held the landing zone.':'Both hostages are aboard. Your team is clear.');
  }
  function draw(dt,alpha){
    // Approach from west of the pad, keeping the whole rotor disc clear
    // of the mast in the northwest corner. Bleed off forward speed first.
    const t=Math.max(0,evacuation-(1-alpha)*STEP),u=t-boarding;
    const r=bird.root,run=1-smoothStep(landing,0,.735);
    const height=14*(1-landing)**2+.91*Math.sin(Math.PI*landing);
    const lift=ascent(t);
    if(onPass()){
      r.position.set(exit.x+38*run,lift.y+height+11*run,exit.z+run*12+lift.z);
      r.rotation.set(-run*.071,run*1.16,-.127*Math.sin(run*Math.PI),'YXZ');
    }else{
      r.position.set(exit.x-24*run+lift.x,lift.y+height+.082*run*Math.sin(score*2),exit.z+run*3+lift.z);
      r.rotation.set(0,lift.yaw,0,'YXZ');
    }
    if(evacuation>0){
      const s=prefs.motion,come=cutWalk?Number(t>=.225):smoothStep(t,0,1.45),line=smoothStep(u,-.82,.22);
      const step=smoothStep(u,-.2,.38),duck=smoothStep(u,.19,.77);
      const rotate=smoothStep(u,.36,1.85),ride=smoothStep(u,1.4,2.05);
      const side=wing*mix(mix(3.72,2.12,line),1.48,step);
      const lean=mode===RESCUE?smoothStep(u,3.14,5.65):0;
      const close=mix(side,(.416+.215*lean)*wing,smoothStep(u,.19,1.19));
      const z=turn*(1.98*(1-line)+.076*rotate);
      const bob=s*(.012*Math.sin(t*3.36)+.035*Math.sin(u*14)*step*(1-ride)+.012*Math.cos(23*t)*ride);
      const y=1.55+.246*step-.058*duck+.12*ride+bob;
      camera.position.set(mix(eye.x,r.position.x+close*lift.cos+z*lift.sin,come),mix(eye.y,y+lift.y,come),
        mix(eye.z,r.position.z+z*lift.cos-close*lift.sin,come));
      const yaw=wing*half-wing*turn*(.43*(1-line)+3.047*rotate);
      const bank=.037*wing*s*Math.sin(t*1.4)-.085*wing*s*Math.sin(Math.PI*duck);
      const aim=mode===RESCUE?clinicView(u,lean,s):null;
      const pitch=mix(-.109-.164*step+.091*rotate-.026*lift.y,aim?.pitch||0,lean);
      camera.rotation.set(mix(gaze.x,pitch+.007*s*Math.cos(13*t),come)+watchY+(aim?.kick||0),
        gaze.y+wrap(wing*half-wing*turn*.43-gaze.y)*come+(yaw-wing*half+wing*turn*.43)+watchX
          +lift.yaw+wing*turn*(3.047-Math.PI)*lean+(aim?.yaw||0),
        mix(gaze.z,bank,come)+(aim?.roll||0),'YXZ');
      if(t>.57)weapons.visible=false;
    }
    if(level===4)map.draft.value.set(score+t,landing*(1-run)*(1-smoothStep(lift.z,0,14)));
    bird.update(dt);
    const cut=regroup?smoothStep(t,0,.161)*(1-smoothStep(t,.294,.61)):0;
    const end=mode===RESCUE?clearTime:5.94;
    return Math.max(cut,smoothStep(u,end-(mode===RESCUE?.55:.36),end));
  }
  return {move,reset,clearPad,begin,tick,draw,lightClinic,syncFlight,get boarding(){return boarding},
    get rubble(){return ruined},get flash(){return radiant}};
})();
