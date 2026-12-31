// World motion is authoritative on the lead. A station travels in the
// airframe's frame of reference even between two delayed world packets.
const air=(()=>{
  const {sin,cos,hypot,abs,PI}=Math;
  const pads=[{x:.83,y:.025,z:23.45,yaw:0,name:'SUNBIRD'},{x:8,y:-3.79,z:207,yaw:PI,name:'BEACH'}];
  const h={},prev={},shown={},next={},fields=['x','y','z','yaw','bank','tilt'];
  const local=new T.Vector3(),turn=new T.Quaternion(),euler=new T.Euler();
  const routes=new Map(),liftOffset={z:0,y:0};
  /*@@include(coastPanel.js)*/
  let instruments;
  let secured,ready,docked,goal,pilot,delay,lock,approach,held,arrival;
  let vx,vy,vz,spin,power,steer,signal,crash,landingAt;
  const controls=()=>[+isHeld('up')-isHeld('down'),+isHeld('right')-isHeld('left'),
    +isHeld('jump')-isHeld('stance'),player.yaw];
  const human=a=>a===player||a.human;
  const driving=a=>!!secured&&a.onboard&&a.station===pilot;
  const together=()=>squad.every(a=>!a.hp||a.active===false||a.onboard);
  function reset(){
    if(instruments)instruments.panel.visible=false;
    routes.clear();secured=ready=delay=lock=held=arrival=0;
    vx=vy=vz=spin=power=crash=0;steer=null;signal=0;
    docked=pilot=landingAt=-1;goal=1;approach=0;
  }
  function call(){
    secured=score;
    // Run-in from seaward above the boom. Finish braking before lowering
    // the aircraft between the crane and the foredeck winches.
    Object.assign(h,{x:127,y:37,z:60,yaw:0,bank:0,tilt:0});
    Object.assign(prev,h);
    task=null;hold=0;order=false;
    radio();showNote('SHIP SECURE  /  RETURN TO THE H ON THE BOW',4);
    // A casualty can rejoin the team at the new objective, as on the
    // Dust Veil stairs. A downed lead still controls the debrief.
    for(const a of squad)if(human(a)&&!a.hp){
      const x=.8*stations[a.station];
      if(a===player)lan.spawnAt(x,0,19,0,60);
      else{
        Object.assign(a,{x,y:0,z:19,hp:60,queue:null,netPose:null,netView:null});
        rememberPose(a);a.model.resetPose(a);
      }
      a.lifeId=(a.lifeId||0)+1;
    }
    const pad=pads[0],queue=[9.8,9.8];
    const seats=[1,2,4,5,0,3].map(i=>civilians[i]);
    for(const a of [...seats,...allies]){
      if(!a.hp||!a.active||a.human)continue;
      const civilian=a.kind==='hostage',side=civilian&&a.i%3===2?1:-1;
      // The centre and left seats are loaded through the port door.
      const door={x:pad.x+side*(civilian?2.04:2.46),z:pad.z+(civilian?0:stations[a.station]*gap)};
      const outer={x:pad.x+side*2.78,z:18.15};
      const path=plan.route(a,outer);
      if(!path.length||dist(path.at(-1),outer)>.01)path.push(outer);
      if(!path.length||dist(path.at(-1),door)>.01)path.push(door);
      const length=path.reduce((sum,p,i)=>sum+dist(i?path[i-1]:a,p),0);
      const lane=+(side>0),start=Math.max(queue[lane],length/2.84+.35,ready+.42);
      queue[lane]=start+(civilian?1.38:.97);ready=start;
      const wait=Math.max(.5,start-length/2.76-.12);
      const seat={x:(a.i%3-1)*.608,z:a.i<3?1:-1};
      routes.set(a,{a,side,seat,path,start,wait,speed:length/Math.max(.02,start-wait-.03)});
      Object.assign(a,{target:null,reload:-1,low:false,guard:false,lean:0,peekX:0,peekZ:0,walk:0});
    }
    ready+=1.65;
  }
  function passenger(a,dt){
    if(a.human){lan.poseTick(a,dt);if(a.onboard)place(a);return}
    if(a.onboard)return;
    const r=routes.get(a);
    if(!r)return;
    const t=score-secured,u=t-r.start;
    if(a.kind==='hostage'||u<0){
      liftOffset.y=pads[0].y*smoothStep(u,0,.76);
      flight.move(r,t,dt,liftOffset,pads[0]);
    }
    else{
      const step=smoothStep(u,0,.86);
      a.x=pads[0].x-2.46+.98*step;a.y=(.864+pads[0].y)*step;
      a.yaw+=wrap(PI2-a.yaw)*(1-Math.exp(-8*dt));
      a.crouch=.53*step;a.aim=.61*step;a.walk=0;
    }
    if(u>=1.59){a.onboard=true;a.walk=0;place(a)}
  }
  function offset(a,out){
    if(a.kind==='hostage')return out.set((a.i%3-1)*.608,.872,a.i<3?.849:-.849);
    if(driving(a))return out.set(.627,.951,-2.544);
    return out.set(-1.48,.864,stations[a.station]*gap);
  }
  function place(a){
    const p=offset(a,local),z=p.z;
    p.applyEuler(euler.set(h.tilt,h.yaw,h.bank,'YXZ'));
    a.x=h.x+p.x;a.z=h.z+p.z;a.y=h.y+p.y;
    a.walk=a.peekX=a.peekZ=0;
    if(a.kind==='hostage'){a.board=a.seated=1;a.yaw=h.yaw+(z>0?0:PI)}
    else{
      a.crouch=.53;
      if(!human(a)){a.yaw=h.yaw+PI2;a.pitch=-.27}
    }
  }
  function mounted(a,aboard,beach){
    const changed=!!a.onboard!==aboard;
    a.onboard=aboard;a.ashore=beach;
    if(!changed)return;
    if(a===player){
      spawnMovement(a);mountCamera(a);a.vx=a.vz=a.walk=a.ads=0;
      a.triggerGuard=true;a.inspect=-1;a.duck=false;a.lamp=false;
      rescue.reset();hold=0;task=null;strapSound(1,.13);uiTime=0;
    }
    a.netPose=null;a.peekX=a.peekZ=0;
    if(aboard){a.yaw=h.yaw+PI2;a.pitch=-.19;place(a)}
    else if(docked>=0){
      const pad=pads[docked],s=cos(pad.yaw);
      a.x=pad.x-2.62*s;a.z=pad.z+stations[a.station]*gap*s;
      a.y=beach?world.sand(a.x,a.z):0;a.yaw=pad.yaw-PI2;a.crouch=0;
    }
    rememberPose(a);
  }
  function seatChange(a,was){
    if(driving(a)===was)return;
    a.pitch=driving(a)?-.252:-.185;a.yaw=h.yaw+(driving(a)?0:PI2);
    if(a===player){weapons.visible=!driving(a);a.triggerGuard=true;uiTime=0;strapSound(.82,-.12)}
  }
  function command(a,key){
    if(!secured||!a.hp||a.drone||a.active===false)return;
    if(key===1&&docked>=0&&(driving(a)||a.reload<0&&!a.heal&&!a.swap)){
      if(!a.onboard&&dist(a,h)>4.65)return;
      if(driving(a)){pilot=-1;seatChange(a,true)}
      mounted(a,!a.onboard,!a.onboard?false:docked===1);
      delay=0;arrival=0;
    }else if(key===2&&a.onboard&&(pilot<0||driving(a))&&!lock){
      const was=driving(a);
      pilot=was?-1:a.station;steer=null;signal=score;seatChange(a,was);
      delay=0;if(landingAt<0)approach=0;
      place(a);rememberPose(a);
    }
  }
  function input(a,v){
    if(!driving(a)||!Array.isArray(v)||v.length!==4||!v.every(Number.isFinite))return;
    if(v.slice(0,3).some(n=>abs(n)>1)||abs(v[3])>1e5)return;
    steer=v;signal=score;
  }
  function control(p,dt){
    if(!lan.guest){
      held=isHeld('endMission')?held+dt:0;
      if(held>=1.5){end();return true}
    }
    if(p.drone)return false;
    if(!isHeld('interact')&&rescue.latched)rescue.reset();
    const key=wasPressed('interact')&&docked>=0&&!rescue.latched?1:wasPressed('pilot')?2:0;
    if(key){
      if(lan.guest)lan.doAction(8,key);else command(p,key);
    }
    if(!driving(p))return false;
    if(wasPressed('night')){p.nv=!p.nv;gearSwitch(true,p.nv)}
    p.yaw=h.yaw+clamp(wrap(p.yaw-h.yaw-(lookX+afterX)*.0029*prefs.sensitivity),-1.5,1.5);
    p.pitch=clamp(p.pitch-(lookY+afterY)*.0021*prefs.sensitivity,-.71,.5);
    p.ads=p.swayX=p.swayY=p.recoil=p.kick=lookX=lookY=afterX=afterY=0;
    return true;
  }
  function end(){
    if(!secured||lan.guest||!['playing','paused'].includes(state))return;
    if(state==='paused')state='playing';
    finish(true,rescued+' of '+civilians.length+' crew saved. At least '+minimum+' required. Ship secure.');
  }
  function leave(a){
    if(driving(a)){pilot=-1;if(landingAt<0)approach=0}
    if(!a.onboard){
      // No player left to walk this operator back. The relief pilot
      // keeps their station open until the last human boards.
      a.onboard=true;a.ashore=false;place(a);rememberPose(a);
    }
  }
  // Approximate swept volumes include the 8.1 m rotor, tail rotor and
  // wheels. Test the proposed displacement on each axis at 120 Hz.
  function floor(x,z){
    const X=abs(x);
    let min=sea+1.2;
    if(z>-39&&z<51&&X<21){
      min=1.66;
      if(z<-1&&z>-37&&X<20)min=18;
      if(z< -3&&z>-25&&X<11.8)min=22.4;
      if(z>=-2&&z<23&&X<17)min=Math.max(min,6.3);
      if(x<3&&x>-18&&z>-13&&z<26)min=Math.max(min,10.85);
      if(x< -3.6&&x> -11&&z>6&&z<20)min=Math.max(min,13.4);
    }
    if(z>67&&x<22)min=Math.max(min,6.3);
    if(z>185&&z<228&&x>=4&&x<=16)min=sea+1.35;
    return min;
  }
  function strike(speed){
    if(lock||speed<5)return;
    crash++;lock=3.4;approach=0;
    const a=squad.find(driving);
    pilot=-1;
    if(a)seatChange(a,true);
    impactCue();
  }
  function impactCue(){
    player.heave=.12;player.jolt=1;boot(1.4);strapSound(1.32,.25);
    showNote('HARD CONTACT  /  PILOT RECOVERING',3.4);
  }
  function land(i){
    const pad=pads[i];docked=i;goal=1-i;landingAt=-1;
    vx=vy=vz=spin=approach=delay=0;arrival=1;
    const yaw=h.yaw+wrap(pad.yaw-h.yaw);
    Object.assign(h,pad,{yaw,bank:0,tilt:0});
    if(driving(player))player.yaw=h.yaw;
    boot(.83);showNote('TOUCHDOWN  /  E  GET OUT',3);
  }
  function fly(dt){
    lock=Math.max(0,lock-dt);
    const pilotSeat=squad.find(driving),manual=!!pilotSeat;
    const [forward,side,up,yaw]=!manual?[0,0,0,h.yaw]:pilotSeat===player?controls():
      steer&&score-signal<.42?steer:[0,0,0,h.yaw];
    if(docked>=0){
      power=damp(power,.12,3,dt);
      if(!together()||score-secured<ready){delay=0;return}
      if(manual?up<=0:arrival||(delay+=dt)<4)return;
      landingAt=docked;docked=-1;approach=0;
    }
    const old=h.yaw;
    if(landingAt>=0){
      // Full collective until the rotor and tail have cleared the pad.
      const pad=pads[landingAt],takeoff=h.y<11.5;
      if(!approach&&takeoff){
        vy=damp(vy,5.8,2.4,dt);h.y+=vy*dt;
        if(h.y>=11.5){landingAt=-1;approach=0}
      }else{
        const speed=h.y-pad.y;
        const aligned=dist(h,pad)<.18&&abs(wrap(pad.yaw-h.yaw))<.1;
        vy=damp(vy,aligned?-clamp(speed*1.6,.54,4.7):0,3,dt);
        h.y=Math.max(pad.y,h.y+vy*dt);
        h.yaw+=wrap(pad.yaw-h.yaw)*(1-Math.exp(-4*dt));
        if(aligned&&speed<=.003)land(landingAt);
      }
      h.bank=damp(h.bank,0,4,dt);h.tilt=damp(h.tilt,0,4,dt);
    }else{
      const pad=pads[goal],range=dist(h,pad);
      let dx=0,dz=0,lift=0,bearing=yaw;
      if(!manual){
        // Climb before turning across the mast or the cape. The last
        // leg is vertical so the tail can sweep without hitting a stay.
        if(h.y>23.4)approach=1;
        const travel=approach?Math.min(17,range*1.15):0;
        const k=travel/Math.max(.01,range);
        dx=(pad.x-h.x)*k;dz=(pad.z-h.z)*k;
        // Follow the seaward side of the headland on both legs.
        if(approach&&abs(pad.z-h.z)>42){
          dx=clamp(27-h.x,-11,11);dz*=smoothStep(h.x,6,19);
        }
        bearing=range>9&&approach?angle(h,pad):pad.yaw;
        lift=clamp((25-h.y)*1.5,-4,6);
      }else{
        dx=-sin(h.yaw)*forward*16+cos(h.yaw)*side*9;
        dz=-cos(h.yaw)*forward*16-sin(h.yaw)*side*9;
        lift=up*6;
      }
      spin=damp(spin,clamp(wrap(bearing-h.yaw)*2.4,-1.15,1.15),4,dt);
      vx=damp(vx,dx,1.95,dt);vz=damp(vz,dz,1.95,dt);vy=damp(vy,lift,2.65,dt);
      h.yaw+=spin*dt;
      // Ease out at the patrol limits. Only physical contact takes
      // the controls away from the player.
      vx=Math.min(vx,(110-h.x)*1.7);
      vz=clamp(vz,(-58-h.z)*1.7,(325-h.z)*1.7);
      vy=Math.min(vy,(31-h.y)*2);
      const x=h.x+vx*dt,z=h.z+vz*dt;
      if(h.x>=world.cliffLimit(z,h.y)&&h.y>=floor(h.x,z))h.z=z;
      else{strike(abs(vz));vz=0}
      if(x>=world.cliffLimit(h.z,h.y)&&h.y>=floor(x,h.z))h.x=x;
      else{strike(abs(vx));vx=0}
      const min=floor(h.x,h.z);
      if(h.y+vy*dt<min||vy<0&&h.x<world.cliffLimit(h.z,h.y+vy*dt)){strike(-vy);vy=0}
      h.y=clamp(h.y+vy*dt,min,31);
      const speed=hypot(vx,vz);
      h.bank=damp(h.bank,.125*spin-.011*(vx*cos(h.yaw)-vz*sin(h.yaw)),3,dt);
      h.tilt=damp(h.tilt,.008*(vx*sin(h.yaw)+vz*cos(h.yaw)),3,dt);
      const i=dist(h,pads[0])<dist(h,pads[1])?0:1;
      if(!manual&&range<.24&&speed<.84||manual&&!lock&&up<0&&dist(h,pads[i])<6&&speed<4){
        landingAt=manual?i:goal;approach=2;
        vx=vz=spin=vy=0;
      }
    }
    if(landingAt>=0&&approach===2){
      const pad=pads[landingAt];
      h.x=damp(h.x,pad.x,3.2,dt);h.z=damp(h.z,pad.z,3.2,dt);
    }
    const yawChange=wrap(h.yaw-old);
    for(const a of squad)if(a.onboard&&!driving(a))a.yaw+=yawChange;
    power=damp(power,.45+.038*vy+.018*hypot(vx,vz),4,dt);
  }
  function step(dt){
    if(!secured)return;
    Object.assign(prev,h);
    const old=h.yaw;
    if(lan.guest){
      const f=1-Math.exp(-21*dt);
      for(const k of fields)h[k]+=((k==='yaw'?wrap(next[k]-h[k]):next[k]-h[k]))*f;
      if(player.onboard&&!driving(player))player.yaw+=wrap(h.yaw-old);
    }else{
      const age=score-secured;
      if(age<9){
        const run=1-smoothStep(age,0,7.15);
        h.x=pads[0].x+126*run;h.z=pads[0].z+36.55*run;
        h.y=pads[0].y+37*(1-smoothStep(age,2.6,9));power=.58;
      }else if(docked<0&&!arrival&&age-dt<9){land(0);arrival=0;showNote('HELICOPTER DOWN  /  E  BOARD',2.7)}
      else fly(dt);
    }
    for(const a of squad)if(a.onboard)place(a);
    for(const a of civilians)if(a.onboard)place(a);
    if(docked>=0||score-secured>5.7&&score-secured<9){
      const pad=pads[Math.max(0,docked)];
      const wide=docked>=0?1:smoothStep(score-secured,5.7,8.2);
      for(const a of squad)if(a.hp&&human(a)&&!a.onboard&&!a.drone){
        const z=(a.z-pad.z)*cos(pad.yaw),edge=wide*(z>3.3?.62:2.22);
        if(z> -4.96&&z<7.7&&abs(a.x-pad.x)<edge)
          a.x=pad.x+(a.x<pad.x?-edge:edge);
      }
    }
  }
  function mount(root,a){
    root.position.copy(offset(a,local)).applyQuaternion(bird.root.quaternion).add(bird.root.position);
    const yaw=a.kind==='hostage'?(a.i<3?0:PI):human(a)?wrap(a.yaw-h.yaw):PI2;
    root.rotation.order='YXZ';
    root.quaternion.copy(bird.root.quaternion).multiply(turn.setFromAxisAngle(upAxis,yaw));
  }
  const upAxis=new T.Vector3(0,1,0);
  // Use the same sight line for simulation and for the interpolated view.
  function sight(p,r){
    const q=r?r.quaternion:turn.setFromEuler(euler.set(h.tilt,h.yaw,h.bank,'YXZ'));
    camera.position.copy(offset(p,local)).applyQuaternion(q).add(r?r.position:h);
    camera.position.add(local.set(0,driving(p)?1.172:1.48-.48*.53,0).applyQuaternion(q));
    camera.rotation.y-=h.yaw;
    camera.quaternion.premultiply(q);
  }
  function draw(dt,alpha,p){
    for(const k of fields)shown[k]=mix(prev[k],h[k],alpha);
    const r=bird.root;
    if(!instruments)instruments=makePanel();
    instruments.panel.visible=driving(p);
    if(instruments.panel.visible)instruments.paint(score,shown,vx,vy,vz,pads[goal]);
    r.visible=true;
    r.position.set(shown.x,shown.y,shown.z);
    r.rotation.set(shown.tilt,shown.yaw,shown.bank,'YXZ');
    const ground=docked>=0?pads[docked].y:dist(h,pads[0])<5?0:dist(h,pads[1])<5?pads[1].y:sea;
    bird.update(dt,ground);
    if(p.onboard){
      sight(p,r);
      if(driving(p))weapons.visible=false;
    }
    world.update(score,r.position,stage);
  }
  function pack(){
    return secured?[secured,ready,docked,goal,pilot,delay,arrival,lock,crash,power,...fields.map(k=>h[k]),vx,vy,vz]:null;
  }
  function receive(data){
    const first=!secured,was=driving(player),prior=crash;
    [secured,ready,docked,goal,pilot,delay,arrival,lock,crash,power]=data;
    fields.forEach((k,i)=>next[k]=data[i+10]);
    [vx,vy,vz]=data.slice(16);
    if(first){Object.assign(prev,next);Object.assign(h,next);rescue.reset();task=null;hold=0}
    if(prior!==crash)impactCue();
    seatChange(player,was);
  }
  function restore(a,s){
    a.board=s[25];a.seated=s[26];
    if(a.kind==='hostage'){a.onboard=a.seated===1;return}
    if(a.kind==='enemy')return;
    const was=driving(a);
    mounted(a,!!s[36],!!s[37]);
    if(a===player)seatChange(a,was);
  }
  function valid(a,s){
    if(a.onboard)return hypot(s[0]-a.x,s[1]-a.y,s[2]-a.z)<15;
    if(a.ashore)return sandPass(s[0],s[2])&&abs(s[1]-world.sand(s[0],s[2]))<1.4;
    return abs(s[0])<9.6&&abs(s[2])<28&&s[1]>=0&&s[1]<4;
  }
  const sandPass=(x,z)=>x>=1&&x<=world.shoreX(z)-.52&&z>=190&&z<=224;
  function walk(p,dt){
    const ox=p.x,oz=p.z,x=p.x+p.vx*dt,z=p.z+p.vz*dt;
    if(sandPass(x,p.z))p.x=x;
    if(sandPass(p.x,z))p.z=z;
    p.y=world.sand(p.x,p.z);
    const d=hypot(p.x-ox,p.z-oz),phase=p.phase;
    p.walk=damp(p.walk,Math.min(1,d/dt/2.7),12,dt);
    p.phase+=d*(2.62+.7*p.crouch);
    if(Math.floor(phase/PI)!==Math.floor(p.phase/PI))boot(.73-.31*p.crouch);
    p.jumpBuffer=0;
  }
  function hud(status){
    const p=player,seat=driving(p),pad=pads[goal];
    const boarding=!together()||score-secured<ready;
    const away=docked<0;
    const clock=a=>(Math.round(wrap(p.yaw-angle(p,a))*6/PI)+12)%12||12;
    const name=seat?'PILOT':p.onboard?'PORT DOOR':p.ashore?'BEACH':'SUNBIRD';
    const aim=p.onboard?pad:pads[+!!p.ashore];
    const to=aim.name+'  '+Math.round(dist(p,aim))+' M  /  '+clock(aim)+" O'CLOCK";
    readout('location','SHIP SECURE  /  '+name);
    $('timer').firstElementChild.textContent=lan.guest?'LEAD ENDS':'HOLD J';
    readout('clock',lan.guest?'SECURE':held?Math.ceil(15-held*10)/10+' S':'END MISSION');$('clock').style.color='';
    let line;
    if(!p.onboard)line=away?'HELICOPTER INBOUND  /  '+to:dist(p,h)<4.65?'E  BOARD HELICOPTER':'RETURN TO '+to;
    else if(boarding)line='BOARDING  /  '+civilians.filter(a=>a.onboard).length+' OF '+rescued+' CREW  /  E  GET OUT';
    else if(seat){
      line=away?'WASD  FLY   ·   MOUSE  TURN   ·   SPACE / C  HEIGHT   ·   X  HAND OVER':'SPACE  LIFT OFF   ·   X  HAND OVER   ·   E  GET OUT';
      readout('ammo',Math.round(h.y-sea)+' M ASL  ·  '+(away&&(dist(h,pads[0])<6||dist(h,pads[1])<6)?'SLOW + C  LAND':to));
    }else line=(pilot<0?'X  TAKE CONTROLS':'PILOT ABOARD')+(away?'  /  '+to:'  ·  E  GET OUT'+(delay?'  ·  LIFT IN '+Math.ceil(4-delay):''));
    readout('objective',line);
    if(status){lan.status();readout('stats',rescued+' CREW SAFE  /  '+squad.filter(a=>a.onboard).length+' SQUAD ABOARD');readout('route',to)}
  }
  return {reset,step,call,draw,mount,sight,passenger,control,command,input,restore,pack,receive,leave,valid,driving,walk,end,hud,pads,
    send:()=>driving(player)?controls():null,get secure(){return secured},get pilot(){return pilot},get docked(){return docked},
    get power(){return power},get speed(){return [vx,vy,vz]},get location(){return h},get crash(){return crash}};
})();
