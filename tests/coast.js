// Pilot the same flight and clearance the player gets, including reloads,
// contact with defenders and the two separate approaches to the crew.
window.checkCoast=()=>{
  const seed=_seed,muted=_muted,step=_inStep,before={...selection},dark=afterDark.value,prior=state;
  const check=(ok,why)=>{if(!ok)throw Error('Cape Sira / '+why)};
  const tick=()=>{update(STEP);_stepPressed.clear();_stepClicks.clear()};
  function start(n,night){
    _seed=n;releaseButtons();_held.clear();_stepPressed.clear();_stepClicks.clear();
    chooseOperation(BOARDING,COAST);selection.primary=0;setDeployment(night);reset();state='playing';
    pilotTicks=aimTime=0;focusTarget=null;bandage=false;
  }
  const result=[];
  const checkDeck=()=>{
    for(const a of [player,...actors]){
      if(!a.active&&a!==player||a.onLadder)continue;
      check(Math.abs(a.x)<9.6&&Math.abs(a.z)<28&&a.y>=0&&a.y<4,'off deck '+[a.kind,a.i,a.x,a.y,a.z]);
    }
    check(remaining===foes.filter(a=>a.hp>0).length,'pirate count');
  };
  try{
    _muted=_inStep=true;
    for(const night of [0,1]){
      const trace=traceRide(night?0:60,night)[0];
      check(trace.frames>800&&!trace.missing&&['rootMM','footMM','lateralMM','camMM','eyeMM','lagMM','separationMM'].every(k=>trace[k]<.01),
        'unstable cabin '+JSON.stringify(trace));
      const limit=[0,3.2,6,15,12,6,6,12,0,2,2];
      check(trace.peakMPS.every((v,i)=>Number.isFinite(v)&&v<=(limit[i]||.001)),
        'cabin joint discontinuity '+JSON.stringify(trace));
      result.push(trace);

      start(night?13:5,night);
      const from=point(coast.deck.spawn);
      for(const pos of [...coast.deck.posts.flat(),...coast.deck.hostages]){
        const p=point(pos),route=plan.route(from,p);
        check(plan.pass(...pos,.32)&&route.length&&dist(route.at(-1),p)<.05,'unreachable '+pos);
      }
      check(plan.shot(-2.27,1.42,10.63,0,0,-1,7.7)===7.7,'blocked open container');
      check(plan.shot(9,.56,19,1,0,0,2)===2&&plan.shot(9,.71,19,1,0,0,2)<1,'rail gap');
      check(plan.yields(0,1.31,-14.2,-1,0,0,activeSpec(player).pierce),'impenetrable partition');
      check(!plan.fits(9.54,19,0,.245,1.72)&&!plan.fits(0,28,0,.245,1.72),'unprotected deck edge');
      const boat={...foes[6]};
      rightDown=true;
      while(score<.85)tick();
      check(Math.abs(foes[6].z-boat.z)>4&&Math.abs(player.z-330)>11,'no motion');
      const man=foes[0],hp=man.hp;
      player.yaw=angle(player,man);cameraPose(player);
      player.pitch=Math.atan2(chest(man)-camera.position.y,dist(camera.position,man));
      shoot();rightDown=false;
      for(let i=0;i<9;i++)tick();
      check(man.hp<hp&&hits>0,'missed from the door '+[man.hp,hp,player.ads,player.y]);
      let stages=0,muzzle=false;
      while(coast.flying()&&state==='playing'&&score<26){
        tick();stages|=1<<coast.stage;
        if(foes.some(a=>a.shotAt>0))muzzle=true;
        check(squad.every(a=>Math.abs(a.z-player.z)<2&&a.y>=0),'someone left the aircraft');
        if(coast.stage===2&&Math.round(score*120)%24===0){
          const eye={x:player.x,y:player.y+1.22,z:player.z};
          for(const a of [...civilians,...foes]){
            if(!a.hp||!a.active||!coast.hidden(eye,a))continue;
            for(const y of [.13,a.bound?.86:1.23,a.bound?1.16:1.65]){
              check(!plan.sees(eye,a,eye.y,y),'visible body culled '+[score,a.kind,a.i,y]);
            }
          }
        }
      }
      check(stages===7&&muzzle&&player.hp&&player.y===0&&!coast.flying(),'approach '+[stages,muzzle,player.hp,score]);
      check(foes.length===12&&civilians.every(a=>a.active&&a.bound),'ship roster');
      const landed=player.hp;
      const shore=scene.getObjectByName('Shore');
      for(const x of [-7.4,0,7.4]){
        const save={x:player.x,z:player.z,yaw:player.yaw};
        Object.assign(player,{x,z:-27.35,yaw:1.94});rememberPose(player);draw(.017,1);
        const near=shore.children.filter(m=>m.geometry.boundingBox.distanceToPoint(camera.position)<94&&viewVolume.intersectsBox(m.geometry.boundingBox));
        check(shore.visible&&near.length>0&&near.every(m=>m.visible),'shore vanished at stern');
        Object.assign(player,save);rememberPose(player);
      }
      while(state==='playing'&&score<210&&!coast.secure){

        drive();
        // Look at the ties when the drill's operator stops to cut them.
        // The patrol route and an unexpected captive can diverge here.
        if(task?.bound&&isHeld('interact')&&!focusTarget)player.yaw=angle(player,task);
        tick();if(pilotTicks%12===0)checkDeck();
      }
      check(state==='playing'&&coast.secure&&!remaining&&rescued>=5,
        'sweep '+[night,state,Math.round(score),player.hp,player.x,player.z,remaining,rescued,task?.i,hold,focusTarget?.i]);
      releaseButtons();
      const {air}=coast,pad=air.pads[0];
      Object.assign(player,{x:pad.x-3,z:pad.z});rememberPose(player);
      for(let i=0;i<35*120;i++){
        tick();
        if(i%12===0)for(const a of [...civilians,...allies])if(a.active&&a.hp&&!a.onboard){
          check(Math.abs(a.z)<28&&Math.abs(a.x)<9.6&&a.y>=0,'lost passenger');
          if(a.y<.01)check(plan.pass(a.x,a.z,.14),'passenger crossed steel '+[a.i,a.x,a.z]);
        }
      }
      check(air.docked===0&&[...civilians,...allies].every(a=>!a.hp||a.onboard),'crew boarding');
      score=missionTime()+15;tick();wound(player,200,player);
      check(state==='playing'&&player.hp,'win revoked');
      _stepPressed.add('e');tick();
      check(player.onboard&&!fpv.request(),'boarding');
      if(night){
        _stepPressed.add('x');tick();
        _held.set('Space','Space');
        for(let i=0;i<300;i++)tick();
        _held.clear();check(air.driving(player)&&player.y>11,'takeoff');
        // Full speed at the bridge. The pilot takes over after impact.
        _held.set('KeyW','w');
        for(let i=0;i<560&&air.driving(player);i++)tick();
        check(air.crash===1&&air.location.z>=-1&&player.hp&&!air.driving(player),'bridge collision');
        _held.clear();
      }
      for(let i=0;i<48*120&&air.docked!==1;i++)tick();
      check(air.docked===1,'beach landing '+JSON.stringify(air.location));
      _stepPressed.add('e');tick();
      check(player.ashore&&!coast.flying()&&player.y<-3,'beach exit');
      if(night){
        _stepPressed.add('e');tick();_stepPressed.add('x');tick();
        _held.set('Space','Space');for(let i=0;i<432;i++)tick();
        _held.clear();_held.set('KeyC','c');
        for(let i=0;i<1500&&air.docked<0;i++)tick();
        check(air.docked===1&&air.driving(player),'pilot landing');
        // Fly the whole route back. Clear the beach before turning and
        // allow for inertia as the forward and lateral controls come off.
        const fly=(code,key,n)=>{
          _held.clear();_held.set(code,key);
          for(let i=0;i<n;i++)tick();
          _held.clear();
        };
        fly('Space','Space',696);fly('KeyA','a',336);
        for(let i=0;i<456;i++){player.yaw=0;tick()}
        fly('KeyW','w',1020);
        for(let i=0;i<4200&&air.docked<0;i++){
          const d=air.location,s=air.pack(),x=d.x-pad.x+s[16]*.51,z=d.z-pad.z+s[18]*.51;
          _held.clear();
          if(Math.abs(x)>.28)_held.set('side',x>0?'a':'d');
          if(Math.abs(z)>.28)_held.set('forward',z>0?'w':'s');
          if(dist(d,pad)<4)_held.set('KeyC','c');
          tick();
        }
        check(air.docked===0&&air.driving(player)&&air.crash===1,'manual return to the H');
        _held.clear();_stepPressed.add('e');tick();
        check(!player.onboard&&weapons.visible&&!player.ashore,'pilot exit');
        _stepPressed.add('e');tick();_stepPressed.add('x');tick();
        fly('Space','Space',420);
        // Approach from the open sea at rotor height. The recovery pilot
        // must be able to climb away even at a sharp bend in the cliff.
        Object.assign(air.location,{x:26,y:14,z:136});
        _held.set('KeyA','a');
        for(let i=0;i<620&&air.driving(player);i++)tick();
        _held.clear();
        check(air.crash===2&&air.location.x>-5&&player.hp,'cliff strike');
        for(let i=0;i<440;i++)tick();
        _stepPressed.add('x');tick();check(air.driving(player),'recover controls');
        Object.assign(air.location,{x:66,y:11,z:102});
        _held.set('KeyC','c');
        for(let i=0;i<510&&air.driving(player);i++)tick();
        _held.clear();
        check(air.crash===3&&air.location.y>=-2.96&&player.hp,'ditching');
        for(let i=0;i<45*120&&air.docked<0;i++)tick();
        check(air.docked===1&&player.onboard,'emergency return');
      }
      _held.set('KeyJ','j');tick();check(state==='playing','accidental end');
      for(let i=0;i<190&&state==='playing';i++)tick();
      check(state==='won','chosen end');
      result.push({night,landed,kills,shots,rescued,seconds:Math.round(score)});
    }
    start(13,0);
    check(!fpv.request()&&!player.drone&&fpv.ready(player),'opened the case in the air');
    score=20;tick();wound(foes[0],200,player);
    while(coast.flying()&&score<26&&state==='playing')tick();
    check(remaining===9&&!foes[0].hp,'a pirate killed on approach returned');
    // The case stays shut in the air. On deck a drone can fly to a pirate
    // behind the containers, and his death counts towards clearing the ship.
    {
      for(let i=0;i<60;i++)tick();
      const mark=foes.find(a=>a.hp>0);
      for(const a of actors)if(a.kind==='enemy'&&a!==mark){a.think=9;a.cooldown=9}
      Object.assign(player,{x:0,z:22.5,yaw:0,hp:100});rememberPose(player);
      for(const a of allies){a.hp=0;a.active=false}
      check(fpv.request()&&player.drone,'drone refused on deck');
      const n=remaining;
      while(player.drone&&player.drone.t<3.9){player.hp=100;tick()}
      const d=player.drone;check(d,'lost before lift-off');
      // Touching somebody sets it off.
      Object.assign(d,{x:mark.x,z:mark.z,y:mark.y+.6});
      for(let i=0;i<6&&player.drone;i++)tick();
      check(!mark.hp&&remaining<n&&!player.drone,'a drone could not clear the deck');
    }
    for(const a of civilians)freeHostage(a);
    tick();check(remaining>0&&state==='playing','left armed pirates behind');
    wound(civilians[0],200,player);
    check(state==='playing','one casualty');
    wound(civilians[1],200,player);check(state==='over','two casualties');
    start(992,0);score=missionTime();tick();check(state==='over','deadline');

    return result;
  }finally{
    releaseButtons();_seed=seed;_muted=muted;_inStep=step;Object.assign(selection,before);setDeployment(dark);
    chooseOperation(before.mode,before.site);reset();state=prior;
  }
};
