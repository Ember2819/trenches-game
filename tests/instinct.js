// What the bots make of things that are not somebody to shoot at.
window.checkInstinct=()=>{
  const save={...selection},muted=_muted,seed=_seed,dark=afterDark.value;
  const assert=(ok,label)=>{if(!ok)throw Error('Instinct / '+label)};
  const release=()=>{leftDown=rightDown=false;_held.clear();_stepPressed.clear();_stepClicks.clear()};
  const tick=()=>{update(STEP);_stepPressed.clear();_stepClicks.clear()};
  const wait=(s,done)=>{let n=0;for(;n*STEP<s&&!done?.();n++)tick();return n*STEP};
  function start(mode,site){
    release();_seed=12;chooseOperation(mode,site);selection.primary=0;selection.secondary=0;selection.bots=true;
    reset();state='playing';player.cooldown=0;score=elapsed=4;
    for(const a of actors)a.active=false,a.hp=0,a.found=true;
    remaining=9;
  }
  const put=(a,x,z,yaw,data={})=>{
    Object.assign(a,agentDefaults(),{x,z,y:0,yaw,lookYaw:yaw,hp:100,active:true,think:.02,origin:{x,z},time:score,primary:0,secondary:0,weapon:0,safeUntil:0},data);
    a.model.root.visible=true;rememberPose(a);a.model.resetPose(a);return a;
  };
  const south=Math.PI,north=0;
  _muted=true;_inStep=true;
  try{
    // --- A corner is the first place on the way over here that shows.
    setDeployment(false);start(BREAKTHROUGH,ASHLINE);
    let corners=0;
    for(const from of battle.spawns)for(const to of battle.spawns){
      const d=dist(from,to);
      if(d<4||d>14||plan.sees(from,to,1.42,1.3)||corners>40)continue;
      const watcher={x:from.x,z:from.z},p={x:to.x,z:to.z},c=instinct.corner(watcher,p);
      if(c===p)continue;
      assert(plan.sees(watcher,c,1.42,1.3)&&dist(watcher,c)>.8,'watches a wall');
      assert(instinct.corner(watcher,p)===c,'forgets the corner');
      corners++;
    }
    assert(corners>12,'corners '+corners);

    // --- One falls in front of a friend, one falls behind his back.
    const row=(z0,z1)=>[[0,z0],[0,z1]];
    const scene_=(yaw)=>{
      start(RESCUE,DISTRICT);
      const [[ax,az],[bx,bz]]=row(12.6,15.4);
      Object.assign(player,{x:0,z:17.6,yaw:0,pitch:0,hp:100});rememberPose(player);
      const a=put(foes[0],ax,az,yaw),b=put(foes[1],bx,bz,north);
      assert(plan.sees(a,b,1.42,1),'test positions');
      resetDefenders();for(const f of [a,b])f.yaw=f.lookYaw=f===a?yaw:north;
      wound(b,300,player);
      return [a,b];
    };
    let [a,b]=scene_(south);
    assert(b.found&&a.alert&&a.remember>2.5&&a.last,'ignored a man shot in front of him');
    [a,b]=scene_(north);
    assert(!b.found&&!a.alert&&!(a.remember>0),'knew about a man shot behind him');
    // Found later, when he turns round. Not before, and only once.
    Object.assign(player,{x:0,z:60});a.think=9;
    wait(1.3);a.yaw=a.lookYaw=south;instinct.idle(a);
    assert(b.found&&a.alert&&a.remember>4,'walked past a body');

    // --- The circle on the wall.
    const beam=night=>{
      setDeployment(night);start(RESCUE,DISTRICT);
      Object.assign(player,{x:0,z:17.6,yaw:.5,pitch:0,lamp:true,sling:0,weapon:0});
      const dx=-Math.sin(.5),dz=-Math.cos(.5),r=plan.shot(0,1.42,17.6,dx,0,dz,15);
      const spot={x:dx*(r-.2),z:17.6+dz*(r-.2)};
      for(let k=0;k<40;k++){
        const x=spot.x+(k%8-3.5)*.9,z=spot.z+1+(k>>3)*.9;
        if(!plan.pass(x,z,.35)||!plan.sees({x,z},spot,1.42,1.42))continue;
        const f=put(foes[0],x,z,angle({x,z},spot));resetDefenders();
        f.yaw=angle(f,spot);f.target=null;instinct.reset();
        instinct.glow();
        return f.defense.turnUntil>elapsed&&Math.abs(wrap(f.defense.listenYaw-angle(f,spot)))<.05;
      }
      throw Error('Instinct / nowhere to see the light from');
    };
    assert(beam(true),'missed a light on the wall');
    assert(!beam(false),'saw a lamp in daylight');
    setDeployment(false);

    // --- Magazines are changed in the quiet.
    start(RESCUE,DISTRICT);a=put(foes[0],0,12.6,north,{rounds:7,guard:true});resetDefenders();
    instinct.idle(a);assert(a.reload===0,'kept seven rounds');
    a=put(foes[0],0,12.6,north,{rounds:20,guard:true});instinct.idle(a);assert(a.reload<0,'threw away twenty');

    // --- Down somebody's sights for long enough to feel it.
    Object.assign(player,{x:0,z:17.6,yaw:0,ads:1});
    let n=0;while(n<9&&!instinct.marked(a,player))n++;
    assert(n>=2&&n<5,'marked after '+n);
    player.yaw=.4;assert(!instinct.marked(a,player),'marked by a miss');

    // --- The squad keeps quiet for a knife, until somebody notices.
    const quiet=knife=>{
      start(RESCUE,DISTRICT);
      Object.assign(player,{x:-1.2,z:17.6,yaw:0,pitch:0,hp:100,knife,knifeAt:0});rememberPose(player);
      const m=put(allies[0],1.2,16.8,north,{hp:115}),f=put(foes[0],1.2,12.2,north);
      resetSquad();resetDefenders();f.yaw=f.lookYaw=north;f.think=99;f.defense.watch={x:1.2,z:2};
      let fired=false;
      wait(2.4,()=>{f.think=99;f.yaw=north;if(m.shotAt>4)fired=true;return fired});
      return fired;
    };
    assert(quiet(0),'the squad never fires');
    assert(!quiet(1),'somebody fired past the knife');

    // --- A burst that wanders onto the lead is not fired, nor one that
    // would go on into him. The same aim without him there is fine.
    start(RESCUE,DISTRICT);
    const m=put(allies[0],0,17.2,north),t=put(foes[0],0,12.6,north);
    const lane=(x,z,drift)=>{Object.assign(player,{x,z,peekX:0,peekZ:0,hp:100});m.driftX=drift;return squadSafeShot(m,t)};
    assert(lane(1.1,14,0)&&lane(-1.1,14,0),'held fire beside a clear lane');
    assert(lane(1.1,14,2.1)!==lane(-1.1,14,2.1),'fired where the burst was going');
    assert(!lane(0,10.8,0),'fired through him at the lead');

    // --- Down behind something only if it hides him.
    let blind=0,safe=0;
    for(let k=0;k<4000&&(!blind||!safe);k++){
      const p={x:-9+18*random(),z:-12+28*random()},q={x:p.x-5+10*random(),z:p.z-5+10*random()};
      if(!plan.pass(p.x,p.z,.35)||!plan.pass(q.x,q.z,.35)||dist(p,q)<2.5||!plan.sees(p,q,1.44,1.23))continue;
      const knee=plan.sees(p,q,1.12,1.23),shown=plan.sees(q,p,1.44,.91);
      if(knee)continue;
      const f={...agentDefaults(),x:p.x,z:p.z,press:.9,remember:4};
      instinct.footing(f,{x:q.x,z:q.z});
      assert(f.stand>score===shown,shown?'ducked where he was seen and blind':'stood up out of cover');
      if(shown)blind++;else safe++;
    }
    assert(blind&&safe,'no such places '+[blind,safe]);

    // --- Rivals: empty rifle, three steps away.
    start(CROSSFIRE,ASHLINE);
    const at=battle.sites[1];
    Object.assign(player,{x:at.x,z:at.z+30,hp:0});downTime=0;
    a=put(allies[0],0,17,north,{rounds:0,reload:.1});b=put(allies[1],0,14.8,south,{hp:100,think:99});
    assert(plan.sees(a,b,1.42,1.2),'rivals cannot see each other');
    a.target=b;a.last={x:b.x,z:b.z};a.sight=1;a.remember=5;
    let drew=0,cuts=0,last=-9;
    wait(4,()=>{b.think=99;b.cooldown=9;drew|=a.knife;if(a.cutAt!==last){last=a.cutAt;cuts++}return b.hp<=0});
    assert(drew,'stood there reloading');
    assert(b.hp<=0&&cuts>=1,'the knife did nothing: '+b.hp+' '+cuts);
    wait(1.5);assert(!a.knife,'kept the knife out');
    return {corners,marked:n,cuts};
  }finally{
    release();downTime=-1;Object.assign(selection,save);setDeployment(!!dark);chooseOperation(save.mode,save.site);reset();state='over';_muted=muted;_inStep=false;_seed=seed;
  }
};
