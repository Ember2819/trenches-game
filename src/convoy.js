// Stages 0–4 are transport, dismount, escape, defence and final approach.
// Only the lead accepts a dismount, starts the clock or calls the aircraft.
// Clients predict camera motion from the same running mission clock.
const convoy=(()=>{
  const {hit,stop,release,truck,rear,bed,hold:duration}=convoyRun;
  const {perimeter}=convoyRun,approach=12;
  let wave,crossed,radioAt,away,way,wayAt,wasIn,braced,stopped;
  const facing=[1.02,1.334,1.279,1.047];
  const riding=()=>onPass()&&score<release;
  const inside=a=>alive(a)&&dist(a,sites[2])<=perimeter&&a.y<2.1;
  const operator=a=>alive(a)&&(a===player||a.human);
  function begin(){
    const f=map.floors[0];
    wave=crossed=radioAt=away=wayAt=0;way=null;wasIn=braced=stopped=false;
    goal=sites[0];
    for(const [i,a] of squad.entries()){
      const [x,z]=f.seats[i];
      const bot=i&&!a.human;
      Object.assign(a,{x,z,y:bed,yaw:bot?(x<truck?-1:1)*facing[i-1]:0,pitch:bot?-.19:-.08,
        crouch:bot?0:.89,board:i?1:0,seated:i?1:0,ground:true,safeUntil:release+1.22,
        disembark:!!i});
      rememberPose(a);
      if(i)a.model.resetPose(a);
    }
    mountCamera(player);
    logbook.arrive(level,deploymentSeed);
    showNote('CONVOY 04    /    BLACKPINE PASS    ·    01:26',2.61);
  }
  // The driver hits the brakes. Look, lamp and goggles are live during
  // the ride, and a held trigger cannot fire through the men getting out.
  function travel(p,dt){
    p.sprint=p.walk=0;p.crouch=mix(.89,.19,smoothStep(score,stop-.02,release+.07));
    p.triggerGuard=true;
    breathe(p,dt);moveMount(p,dt);
    p.cooldown=Math.max(.02,p.cooldown-dt);
    afterX=afterY=0;
  }
  // A side seat overlaps the bench by design. Shift the standing body
  // into the aisle before handing movement to the collision solver.
  function stand(a,slot){
    const x=map.floors[0].seats[slot][0],u=smoothStep(score,stop,release);
    a.x=x-Math.sign(x-truck)*.34*u;
    return u;
  }
  function accident(){
    if(lan.guest&&!stopped&&score>=stop)stand(player,lan.seat);
    // A network correction can cross either instant, or revisit it.
    if(!braced&&score>=hit&&score<hit+.54){
      braced=true;
      showNote('AMBUSH    /    BRACE',1.27);
      player.jolt=.84;player.shock=.68;
      player.pitchV-=.61;player.rollV+=.86;
    }
    if(!stopped&&score>=release){
      stopped=true;
      if(score<release+.51)showNote('OUT THE BACK    /    W  MOVE    ·    N  NIGHT VISION',3.7);
      player.jolt=0;
    }
  }
  function cameraRide(p){
    if(score>release+1.04||!p.hp)return;
    const u=score-hit,shock=u<0?0:Math.exp(-2.61*u);
    const road=(1-smoothStep(score,hit,stop))*prefs.motion,k=shock*prefs.motion;
    camera.position.y+=road*(.008*Math.sin(38*score)+.016*Math.sin(12*score))-.19*k*Math.sin(u*17.4);
    camera.position.z+=.09*k*Math.sin(u*14.7);
    camera.rotation.x+=road*.006*Math.sin(17*score)+.166*k*Math.sin(21*u);
    camera.rotation.z+=road*.009*Math.sin(9*score)+.198*k*Math.sin(u*16.1);
    camera.rotation.y+=.085*k*Math.sin(u*24);
    if(score<release)weaponCam.rotation.x+=.19+.14*k;
  }
  // Two files, staggered by a half stride. The scripted movement ends as
  // soon as boots are on the road. From there the regular squad AI owns
  // cover selection, callouts, orders and target selection.
  function dismount(a,dt){
    if(!a.hp||!a.disembark||a.kind!=='ally')return false;
    if(a.human){
      a.board=a.seated=1-stand(a,a.i+1);
      if(!a.board)a.disembark=false;
      return false;
    }
    const i=a.i,f=map.floors[0],s=i%2?1:-1,seat=f.seats[i+1];
    const t=score-release+.36-i*.11,up=smoothStep(t,-.12,.24),z=seat[1]-Math.max(0,t-.06)*3.58;
    a.time=score;a.seated=a.board=1-up;
    const j=score-hit-i*.027,flinch=j<0?0:smoothStep(j,0,.133)*(1-smoothStep(j,.48,1.48));
    const sway=.036*Math.sin(score*3+i*1.49)+.064*Math.cos(score*.91+i*2.17);
    a.yaw=s*((facing[i]+sway-.226*flinch)*(1-up)-.23*up);
    a.x=truck+s*(.72-.34*up+.64*smoothStep(rear-z,.01,1.23));
    a.z=z;a.y=bed*(1-smoothStep(rear-z,-.02,1.39));
    a.phase+=9.8*dt*up;a.walk=up;a.aim=up*.54;
    a.pitch=(1-up)*(-.19-.057*Math.sin(score*2.6+i*2.2)-flinch*(.42+.083*Math.cos(j*22)))+.02*up;
    if(z<rear-1.52){
      a.y=0;a.disembark=false;a.origin={x:a.x,z:a.z};
      a.post={...a.origin};a.think=a.cooldown=0;
      boot(.72,stereo(a),a);
    }
    return true;
  }
  function signal(text){
    way=null;radio();showNote(text,2.85);
  }
  // Reserves start at cover on the specified side of the pass. Prefer
  // the back of a building or a barrier to popping into a player's view.
  function attack(count,lanes,first=false){
    const used=new Set();
    for(let k=0;k<count;k++){
      const a=foes.find(a=>!alive(a)&&(!a.active||a.death>=1));
      if(!a)break;
      let choice=-1,best=-Infinity;
      for(let j=0;j<lanes.length;j++){
        const id=lanes[j],p=spawns[id];
        if(used.has(id)||foes.some(b=>alive(b)&&dist(b,p)<1.8))continue;
        let rank=random()*1.35-j*.13;
        for(const b of squad)if(alive(b)){
          const d=dist(p,b);
          if(d<(first?5.8:7.36)){rank=-Infinity;break}
          if(first)continue;
          if(operator(b)&&plan.sees(b,p,chest(b),1.55)){
            const turn=wrap(angle(b,p)-b.yaw);
            if(Math.abs(turn)<1.22&&d<24){rank=-Infinity;break}
            rank-=13;
          }
        }
        if(rank>best){best=rank;choice=id}
      }
      if(choice<0)return;
      used.add(choice);
      const at=spawns[choice];
      prepare(a,at,angle(at,goal),[81,72,80,95][a.variant]);
      a.primary=0;a.rounds=a.variant===2?5:24;
      a.alert=true;a.ready=.86;
      a.cooldown=first?1.48+random()*.62:.84+random()*.44;
      a.delay=score+(first?.18:.28)*k;
      remaining++;
    }
  }
  const north=[12,13,14,15,16,19,11,10],east=[9,17,18,4,3,8,2],west=[0,1,5,6,10,11,19,13];
  const attacks=[
    [4.2,4,north,'CONTACT    /    TUNNEL ROAD'],
    [16.4,5,east,'CONTACT    /    MOTOR POOL'],
    [30.6,5,west,'CONTACT    /    RANGER STATION'],
    [42,4,[...east,...north],'RAVEN 2    /    ON FINAL']
  ];
  function step(dt){
    if(score>=missionTime())return finish(false,'The pass closed before the helicopter could land.');
    if(!stage){
      if(score<release)return;
      stage=1;
      attack(4,[1,2,5,6,8],true);
    }
    const out=squad.some(a=>operator(a)&&a.z<rear-.19);
    if(stage===1&&out){
      stage=2;goal=sites[1];
      signal('RAVEN 2    /    MOVE TO GREEN SMOKE');
    }
    if(stage===2&&!crossed&&squad.some(a=>operator(a)&&a.z<8.8)){
      crossed=1;attack(3,[6,7,8,9,11,14,19]);
    }
    if(stage<2)return;
    occupying=squad.filter(a=>operator(a)&&inside(a)).length;
    if(stage===2&&occupying){
      goal=sites[2];stage=3;wave=0;
      for(const a of foes)if(alive(a)){a.think=a.moveTime=0;a.path=[]}
      // The case is a single resupply for the surviving squad. Re-entry
      // cannot heal somebody again or refill a spent drone.
      for(const a of squad)if(alive(a)){
        a.hp=Math.max(a.hp,Math.min(a===player||a.human?100:115,a.hp+15));
        a.med=Math.min(2,a.med+1);
      }
      replenish(player);
      signal('GREEN SMOKE CONFIRMED    /    RESUPPLIED');
    }
    if(stage<3)return;
    pressure=foes.filter(inside).length;
    if(occupying){
      progress=Math.min(1,progress+dt/duration);away=0;
    }else if((away+=dt)>.67&&score>=radioAt){
      signal('RAVEN 2    /    RETURN TO GREEN SMOKE');
      radioAt=score+6;
    }
    const sec=progress*duration;
    if(wave<attacks.length&&sec>=attacks[wave][0]){
      const [,n,lanes,note]=attacks[wave++];
      // Maintain pressure from the new direction without a full platoon
      // accumulating on one survivor. Count the previous wave's survivors.
      const defenders=squad.filter(alive).length;
      const room=Math.max(1,2+defenders-remaining);
      attack(Math.min(n,room,foes.length-remaining),lanes);
      signal(note);
    }
    if(sec>=duration-approach){
      stage=4;landing=clamp((sec-duration+approach)/approach,0,1);
      if(landing>.55){
        for(const a of squad)if(alive(a)&&!a.drone)flight.clearPad(a,1.98);
        for(const a of foes)if(alive(a))flight.clearPad(a,1.92);
      }
      if(progress>=1&&occupying){
        landing=1;
        boardTeam();
      }
    }
  }
  function pack(){return [stage,Math.round(progress*100000),occupying,pressure,wave]}
  function receive(data){
    if(!data)return;
    const old=stage,last=wave;
    [stage,,occupying,pressure,wave]=data;
    progress=data[1]/100000;
    goal=sites[stage<2?0:stage===2?1:2];
    if(old<3&&stage>=3){replenish(player);signal('GREEN SMOKE CONFIRMED    /    RESUPPLIED')}
    else if(old<2&&stage>=2)signal('RAVEN 2    /    MOVE TO GREEN SMOKE');
    else if(last<wave)signal(attacks[wave-1][3]);
  }
  /*@@include(convoyHUD.js)*/
  return {begin,step,riding,accident,travel,cameraRide,dismount,inside,pack,receive,hud,draw,report,perimeter,
    get waiting(){return stage>=3&&!occupying},get wave(){return wave},get eta(){return Math.ceil((1-progress)*duration)}};
})();
