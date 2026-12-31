// This file is injected in a test-only copy. Keep the production game
// free of debug hooks. All transitions below go through the match rules.
window.checkField=()=>{
  const assert=(ok,label)=>{if(!ok)throw Error('Field / '+label)};
  const last={...selection},seed=_seed,muted=_muted,dark=afterDark.value;
  let outcomes=[],lives=0;
  const count=()=>foes.filter(a=>a.active&&a.hp>0).length;
  function start(n,i){
    _seed=3125+i;
    releaseButtons();chooseOperation(n,i);
    selection.primary=2;selection.bots=false;
    reset();state='playing';draw(1/60,1);renderLayers();hud();
    const label=modes[n].label+'/'+locations[i].name;
    assert(mode===n&&theatre===i&&plan===plans[0]&&level===0,'wrong rule '+label);
    assert(!canAscend()&&battle.sites.length===3,'wrong area '+label);
    assert(plan.pass(player.x,player.z,.24)&&player.hp===100,'blocked spawn '+label);
    assert(actors.every(a=>!a.active||Number.isFinite(a.x+a.z+a.y+a.yaw)),'invalid pose '+label);
    assert(!!scene.getObjectByName('Ashline')?.visible===(i===ASHLINE),'map visibility '+label);
    for(const site of [METRO,RIG,PASS]){
      const root=scene.getObjectByName(locations[site].name);
      assert(!!root?.visible===(i===site),'stale scenery '+label);
    }
    assert(sky.visible===!inArena(),'sky visibility '+label);
    if(inArena()){
      assert(map.floors[0]===arenas.active.floor&&plan===arenas.active.plan,'inactive plan '+label);
      assert(map.floors[0].receivers.some(a=>a.length),'no impact surfaces '+label);
    }
    return label;
  }
  function clearPost(){
    for(const a of foes)if(a.active&&a.hp)wound(a,180,player);
    for(const a of foes)if(!a.hp)a.death=1;
    assert(!remaining&&!count(),'incorrect hostile count');
  }
  function tick(t){
    for(let i=0;i<Math.round(120*t)&&state==='playing';i++){score+=STEP;elapsed+=STEP;battle.step(STEP)}
  }
  function report(label,letters,secured){
    const layer=$('plan-posts'),items=[...layer.querySelectorAll('text')];
    assert(items.map(e=>e.textContent).join('')===letters,label+' objective lettering');
    assert(layer.querySelectorAll('circle[stroke-dasharray="none"]').length===secured,label+' secured posts');
    assert($('route-result').hidden===isVersus(),label+' standings vs route');
    if(!inArena()||isVersus())return;
    assert($('plan-name').textContent===locations[theatre].name.toUpperCase(),label+' route name');
    assert($('plan-markings').getTotalLength()>45,label+' missing deck or platform lines');
    const {x,y,width,height}=$('plan').viewBox.baseVal,[l,r,f,b]=map.floors[0].bounds;
    assert(x<l&&x+width>r&&y<f&&y+height>b,label+' truncated plan');
    for(const [j,e] of items.entries()){
      const site=battle.sites[mode===HOLDOUT?1:j],m=e.parentElement.transform.baseVal[0].matrix;
      assert(Math.hypot(m.e-site.x,m.f-site.z)<.01,label+' shifted post');
    }
  }
  try{
    _muted=_inStep=true;
    for(const i of fieldSites){
      // The trenches fit one partner. The opposition shrinks to match.
      const forest=i===ASHLINE,five=forest?3:5,waves=forest?[2,3,3,4,5]:[4,5,6,7,8];
      setDeployment(i===DISTRICT||i===RIG);
      let label=start(BREAKTHROUGH,i);
      assert(remaining===five&&count()===five&&player.primary===2&&squad.filter(a=>a.hp>0).length===(forest?2:5),label+' roster');
      const first=battle.goal;
      const route=plan.route(player,first);
      assert(route.length,label+' no entry path');
      if(forest){
        const p=player;p.yaw=0;
        for(let k=0;k<28;k++){
          fieldEffects.foot(0,15+.025*k,0,k%2?1:-1,1);
          fieldEffects.strike(0,.02,14.91,-.3,-.65,-.6982);
          fieldEffects.strike(0,1,9.76,-.09,-.12,-.988);
          draw(STEP,1);
        }
        renderLayers();
      }
      for(let j=0;j<3;j++){
        assert(battle.stage===j&&battle.goal===battle.sites[j]&&remaining>0,'stage '+j);
        const f=battle.goal;
        Object.assign(player,{x:f.x,z:f.z});
        Object.assign(foes.find(a=>a.hp),{x:f.x,z:f.z+.09});
        tick(.7);assert(battle.phase===0,'contested capture');
        clearPost();tick(1);const old=battle.phase;
        assert(old>0&&old<.26,'increasing '+old);
        Object.assign(player,{x:map.floors[0].spawn[0],z:map.floors[0].spawn[1]});
        tick(.35);assert(battle.phase<old,'unsupervised capture');
        Object.assign(player,{x:f.x,z:f.z});
        player.mags=[10,9];player.reserve=19;
        tick(8.2);assert(player.reserve>=70,'no resupply');
      }
      assert(state==='won'&&battle.stage===3&&$('end-rescue').textContent==='3/3'&&$('practice').hidden,label+' report');
      report(label,'ABC',3);
      outcomes.push(label);
      label=start(HOLDOUT,i);
      assert(!count()&&battle.rest>score&&battle.phase===1,'holdout readiness');
      tick(8.1);assert(remaining===waves[0]&&count()===waves[0],'first wave');
      Object.assign(foes.find(a=>a.hp),battle.goal);tick(1.1);
      const damaged=battle.phase;
      assert(damaged<1,'signal drain');
      Object.assign(player,battle.goal);tick(.5);
      assert(battle.phase===damaged,'defense contested');
      for(let j=1;j<=5;j++){
        if(j>1)tick(8.1);
        assert(battle.stage===j&&count()===remaining&&remaining===waves[j-1],'wave '+j+' had '+remaining);
        clearPost();tick(.15);
      }
      assert(state==='won'&&$('end-rescue').textContent==='5/5',label+' win');outcomes.push(label);
      report(label,'R',1);
      start(HOLDOUT,i);tick(8.1);Object.assign(foes.find(a=>a.hp),battle.goal);tick(15.1);
      assert(state==='over'&&battle.phase===0,'relay loss');
      report(label,'R',0);
      label=start(CROSSFIRE,i);
      assert(battle.ranking().length===5&&squad.every(a=>a.hp===100)&&!count()&&player.primary===2,'rivals');
      const b=allies[0];
      wound(player,180,b);assert(!player.hp&&downTime===0,'fall');
      tick(2.04);assert(!player.hp&&!lan.watching,'early return');
      tick(.23);assert(player.hp===100&&player.lifeId===1&&downTime<0&&player.primary===2&&player.mag===20,'respawn');
      lives++;
      wound(player,120,b);assert(player.hp===100,'spawn shield');
      shoot();assert(!player.safeUntil,'shield after fire');
      score=missionTime()+.1;tick(.05);
      assert(state==='over'&&battle.winner===1&&$('rank-rows').textContent.includes('BOT 02'),'leader by time');
      report(label,'',0);
      start(CROSSFIRE,i);score=missionTime()+.1;tick(.05);
      assert(state==='playing'&&battle.pack()[1]===1,'overtime');
      wound(b,150,player);tick(.05);
      assert(state==='won'&&battle.winner===0&&kills===1,'tie breaker');
      outcomes.push(label);
      label=start(GUN_RUN,i);
      assert(player.primary===0&&player.weapon===0&&player.mag===30,'gun run start');
      _stepPressed.add('Digit2');changeWeapon(player,.016);_stepPressed.clear();
      assert(!player.swap&&!player.weapon,'gun run skipped tier');
      for(let j=0;j<ladder.length*2;j++){
        assert(activeSpec(player)===ladder[j>>1],'tier '+j);
        wound(b,150,player);
        tick(4.16);
        assert(kills===j+1,'uncredited '+j);
        if(j!==ladder.length*2-1)assert(b.hp===100&&b.lifeId===j+1,'rival revival');
        lives++;
        changeWeapon(player,.72);
        draw(.016,1);
      }
      assert(state==='won'&&battle.winner===0&&$('rank-result').hidden===false,'ladder outcome');
      outcomes.push(label);
    }
    chooseOperation(RESCUE,DISTRICT);state='playing';reset();
    assert(theatre===DISTRICT&&map.floors[0]===outdoors.street&&sky.visible&&!arenas.active,'restore district');
    assert(remaining&&$('zone').hidden&&!scene.getObjectByName('Forward relay').visible,'back to clinic');
    return {outcomes,lives};
  }finally{
    Object.assign(selection,last);_muted=muted;_inStep=false;_seed=seed;
    setDeployment(dark);reset();show('title');deploymentPanel.init();
  }
};
// Compose key art from a fixed in-engine shot, using the same clothing,
// terrain, character poses and optics as deployment. No menu-only models.
// The menu covers are frames of the game itself, through its own lens.
window.artField=(only=null)=>{
  const result={};
  _muted=_inStep=true;releaseButtons();prefs.quality='1080';resized();
  const put=(a,[x,z,yaw,primary,crouch,aim,lunge=9])=>{
    Object.assign(a,{x,z,y:floorY(x,z),yaw,primary,crouch,aim,pitch:-.06,lean:0,walk:0,time:1.02,hp:100,
      side:1,weapon:0,rounds:25,human:false,ground:true,active:true,lungeAt:score-lunge});
    a.model.root.visible=true;rememberPose(a);a.model.resetPose(a);
  };
  // Mates go on the operator's side. Them, one at a time, on the other.
  const cover=(name,operation,site,at,mates,them=[],dark=false)=>{
    if(only&&!only[name])return;
    if(only)[at,mates,them,dark]=only[name];
    _seed=5;setDeployment(dark);chooseOperation(operation,site);reset();state='playing';score=2;
    const [x,z,yaw,pitch,primary,crouch=0]=at;
    Object.assign(player,{x,z,yaw,pitch,primary,crouch,time:2,hp:100,lamp:dark});player.y=floorY(x,z);rememberPose(player);
    for(const a of actors)if(a!==player)a.active=a.model.root.visible=false;
    mates.forEach((m,i)=>put(allies[i],m));
    them.forEach(([i,...m])=>put(foes[i],m));
    noteTime=0;
    for(let i=0;i<10;i++){score=2;draw(.05,1)}
    renderLayers();
    result[name]=canvas.toDataURL('image/webp',.9);
  };
  for(const night of [false,true]){
    const tag=night?'-night':'';
    cover('cover'+tag,RESCUE,DISTRICT,[-1.04,20,-.083,.056,3],
      [[.894,17.093,-.059,3,0,.61],[-1.62,16.114,.073,0,0,.88]],[],night);
    cover('forest-cover'+tag,HOLDOUT,ASHLINE,[.261,17.739,.052,.056,0],
      [[-.27,14.849,.146,3,0,.66]],[],night);
    if(only)continue;
    // Fly the playable approach to capture the helicopter crew, sea
    // state and lights on the actual freighter in each deployment.
    releaseButtons();_seed=5;setDeployment(night);chooseOperation(BOARDING,COAST);
    selection.bots=true;reset();state='playing';
    while(score<19.85&&state==='playing'){
      for(const a of squad)a.hp=100;
      update(STEP);
    }
    if(!coast.inbound())throw Error('Missing Cape Sira approach');
    Object.assign(player,{yaw:.171,pitch:-.22,hp:100,primary:0});
    rememberPose(player);rifle.resetPose();
    for(let i=0;i<10;i++)draw(.05,1);
    renderLayers();
    result['coast-cover'+tag]=canvas.toDataURL('image/webp',.9);
  }
  return result;
};

// Player-height art checks. Same world, field of view, post, shadow passes
// and viewmodel as normal play. Hide the HUD only in these contact sheets.
window.fieldFrames=(names,weapon=2,second=0)=>{
  const shots={},views={
    entry:[0,18,0,-.135],bend:[.15,14.95,-.11,-.143],
    sap:[0,12.64,.84,-.14],brush:[.2,13.72,1.25,-.325],stem:[-.18,15.22,-1.02,-.234],
    post:[1,11.32,0,-.26],bag:[-.58,1.3,2.16,-.42],crest:[-3.19,6.59,-.12,-.1],
    woods:[5.5,.63,.87,-.116],relay:[-1.06,4.45,.22,-.447],shelter:[-4.61,-13.68,-1.96,-.113],
    log:[2.21,-1.24,-.17,-.36],aim:[4,2.15,.25,-.085,1],
    check:[.09,17.74,.06,-.224,0,.28],back:[.09,17.74,.06,-.224,0,.695],
    reload:[0,15,0,-.142,0,-1,.4],seat:[0,15,0,-.142,0,-1,.55],
    shot:[.02,16.93,-.07,-.12],evening:[5.5,.63,.87,-.116],
    roost:[0,14.26,0,.03],flush:[0,14.1,0,.068],flight:[0,13.65,0,.17],
    run:[.05,17.3,.05,-.13],watch:[-3.19,6.59,-.12,-.1],dugout:[-3.28,-13.44,2.4,-.083]
  };
  renderer.setAnimationLoop(null);
  _muted=true;_inStep=true;releaseButtons();_seed=100;
  chooseOperation(BREAKTHROUGH,ASHLINE);selection.primary=weapon%primaries.length;selection.secondary=second;
  setDeployment(false);prefs.quality='1080';resized();reset();state='playing';
  for(const a of actors)a.active=a.model.root.visible=false;
  score=player.time=elapsed=3;
  if(weapon>=primaries.length)stow(player);
  for(const name of names){
    const [x,z,yaw,pitch,ads=0,inspect=-1,r=-1]=views[name];
    const walk=+(name==='run');
    setDeployment(name==='evening');
    Object.assign(player,{x,z,yaw,pitch,y:0,ads,inspect,reload:r,walk,phase:walk*2.18,
      recoil:0,kick:0,drift:0,rollKick:0,shotAt:-1,near:0,time:score});
    player.loading=r<0?0:r*reloadLength(player);
    rifle.resetPose();rememberPose(player);rightDown=!!ads;
    for(let i=0;i<18;i++)draw(.042,1);
    if(name==='flush'||name==='flight'){
      outdoors.flush(0,score-(name==='flight'?.62:.32));
      draw(.018,1);
    }
    if(name==='shot'){
      shoot();
      for(let i=0;i<3;i++){recoilStep(player,STEP);score+=STEP;player.time+=STEP}
      draw(STEP*3,1);
    }
    renderLayers();renderLayers();
    shots[name]={frame:renderer.domElement.toDataURL('image/jpeg',.96),
      stats:[renderer.info.render.calls,renderer.info.render.triangles,+lens.exposure.value.toFixed(3),+player.light.toFixed(3)]};
  }
  return shots;
};

// Repeat the same route at real display speed, including combat, AI, HUD,
// production frame pacing, weapon handling and two independent sightlines.
// This is a workload comparison, not a playthrough or a skills benchmark.
window.benchField=async(seconds=24,scenario=1,site=1,below=false)=>{
  _seed=128;_muted=true;
  chooseOperation(scenario,site);selection.primary=0;
  setDeployment(scenario===ALONE);reset();show('playing');
  player.lamp=scenario===ALONE;
  const data=[],p=player;
  let first=0,prev=0,last=0,prevWaypoint=-1;
  const gl=renderer.getContext(),gpu=gl.getExtension('WEBGL_debug_renderer_info');
  // Bay, sap, fire trench, both turns to the bunker and out the far side.
  // Or in at the assembly bay and through every room to the flank.
  const path=below?[[0,17.9,0],[.6,16.5,-1.57],[4.6,16.3,-1.6],[7.2,16.1,-1.4],[8.9,16.2,3.1],[8.9,18.4,-1.57],[12.1,18.4,0],[12.1,15.4,0],
    [12.2,13.2,-.9],[14.2,12.2,-1.57],[16.4,11.7,0],[16.5,6.6,0],[16.4,3,1.5],[14.1,2.8,1.57]]:isAshline()?[[0,17.9,0],[0,13.2,0],[0,10,-.5],[2.1,9.8,-1.2],[2.2,7,0],[2.2,4.8,1.1],[-1.6,4.7,.9],
    [-1.7,2.8,-.4],[0,.4,-.3],[1.7,-2.8,0],[1.6,-4.7,1.2],[-2.2,-4.8,.5],[-2.2,-9.6,0]]:[[0,22,0],[0,16,0],[0,12,0],[0,8,0],[0,4,0],[0,1,.6]];
  await new Promise(resolve=>{
    function follow(time){
      if(!first)first=prev=time;
      const elapsed=(time-first)/1000;
      const duration=seconds+1.75;
      if(elapsed>=duration||state!=='playing')return resolve();
      // Get inside the Holdout circle before it can be lost. Keep circling
      // the relay through active waves for the rest of the sample.
      const arrival=Math.min(8.8,duration*.55),index=isAshline()?8:5;
      const u=scenario!==HOLDOUT?elapsed/duration*(path.length-1):
        elapsed<arrival?index*elapsed/arrival:index+Math.sin((elapsed-arrival)*.83)*(isAshline()?.7:.66);
      if(elapsed>=1.75){
        const q=renderer.info.render;
        data.push([time-prev,target.viewport.w,q.triangles,q.calls]);
      }
      prev=time;
      const j=Math.min(path.length-2,Math.floor(u)),t=Math.min(1,u-j);
      const [x,z,yaw]=path[j],[X,Z,Y]=path[j+1];
      p.hp=100;
      p.x=mix(x,X,t);p.z=mix(z,Z,t);p.yaw=yaw+wrap(Y-yaw)*smoothStep(t,.2,1)+.22*Math.sin(time*.0027);
      p.pitch=-.095+.073*Math.sin(time*.0034);
      rightDown=elapsed%6.7>4.2;leftDown=elapsed%3.8>3.32;
      if(!p.mag&&p.reload<0)reload();
      requestAnimationFrame(follow);
    }
    requestAnimationFrame(follow);
  });
  const stats=i=>{
    const rows=data.map(r=>r[i]).sort((a,b)=>a-b),n=rows.length;
    const q=r=>+rows[Math.min(n-1,Math.floor(n*r))].toFixed(1);
    return [q(0),q(.5),q(.95),q(1)];
  };
  const total=data.reduce((t,r)=>t+r[0],0);
  return {seconds:+(total/1000).toFixed(2),state,gpu:gpu?gl.getParameter(gpu.UNMASKED_RENDERER_WEBGL):'n/a',resolution:[target.width,target.height],
    fps:+(data.length/total*1000).toFixed(2),frames:data.length,frameMS:stats(0),
    viewportH:stats(1),triangles:stats(2),draws:stats(3),slow:data.filter(m=>m[0]>25).length,operation:modes[mode].id};
};

// Account for both repeated geometry (shadows) and fragment-heavy passes.
window.measureField=(x=0,z=18,yaw=0,angled=false)=>{
  _seed=45;renderer.setAnimationLoop(null);_muted=true;releaseButtons();
  chooseOperation(BREAKTHROUGH,ASHLINE);reset();state='playing';
  Object.assign(player,{x,z,yaw,time:2,pitch:-.14});rememberPose(player);
  for(let i=0;i<17;i++)draw(.026,1);
  renderLayers();
  const direct=renderer.renderBufferDirect,rows={};
  renderer.renderBufferDirect=function(cam,world,g,m,obj,group){
    const before=renderer.info.render.triangles;
    direct.call(this,cam,world,g,m,obj,group);
    const n=renderer.info.render.triangles-before;
    const kind=cam===camera?'map':cam===weaponCam?'gun':cam===screenCam?'post':
      cam===sun.shadow.camera?'sun':world===scene?'body shadow':'gun shadow';
    let groupName=obj.name.split(' ')[0]||'other';
    for(let a=obj;a;a=a.parent)if(a.isSkinnedMesh)groupName='skin';
    const key=kind+' '+groupName;
    if(!rows[key])rows[key]=[0,0];
    rows[key][0]+=n;rows[key][1]++;
  };
  renderLayers();renderer.renderBufferDirect=direct;
  const totals={};for(const key in rows)totals[key.split(' ')[0]]=(totals[key.split(' ')[0]]||0)+rows[key][0];
  return [totals,Object.entries(rows).sort((a,b)=>b[1][0]-a[1][0]).slice(0,29)];
};
