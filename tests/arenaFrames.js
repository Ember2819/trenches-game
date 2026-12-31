// Only the disposable release in arenas.py gets these entry points.
// Simulate scrolling past both cards, deploying during construction,
// then waiting on the selection screen for the other location.
window.prepareDeployments=async()=>{
  const check=(ok,m)=>{if(!ok)throw Error(m)};
  const delay=ms=>new Promise(done=>setTimeout(done,ms));
  const pick=i=>document.querySelector('[data-site="'+i+'"]').click();
  const loaded=i=>scene.getObjectByName(locations[i].name);
  const deploy=i=>{
    $('deploy').click();draw(1/60,1);renderLayers(1/60);
    check(state==='playing'&&theatre===i&&loaded(i)?.visible&&
      (i===ASHLINE?outdoors.loaded&&outdoors.visibility&&!arenas.active:
        arenas.active.floor===map.floors[0]&&arenas.active.plan===plans[0]),'Incorrect deployment');
    show('title');
  };
  pick(RIG);pick(METRO);pick(ASHLINE);pick(DISTRICT);
  await delay(400);
  check(!loaded(METRO)&&!loaded(RIG)&&!loaded(ASHLINE),'Baking abandoned selection');

  // Observe the first yield directly so the same test works at any CPU speed.
  const build=createMetro;
  let starts=0;
  try{
    const begun=new Promise(resolve=>{
      createMetro=function*(){starts++;resolve();return yield* build()};
    });
    pick(METRO);
    await Promise.race([begun,delay(3000)]);
    check(starts===1&&!loaded(METRO),'Expected an unfinished station');
    deploy(METRO);
    check(starts===1,'Station built twice');
  }finally{createMetro=build}

  const floor=map.floors[0],seed=_seed,fog=scene.fog.color.getHex();
  const initialTarget=renderer.getRenderTarget(),initTexture=renderer.initTexture;
  let transfers=0;
  try{
    renderer.initTexture=function(...args){
      if(loaded(RIG))transfers++;
      return initTexture.apply(this,args);
    };
    pick(RIG);
    const start=performance.now();
    while(!transfers&&performance.now()-start<6500){
      await delay(20);
      check(renderer.getRenderTarget()===initialTarget,'Preparation leaked its render target');
    }
    check(transfers>0,'Rig textures never uploaded');
  }finally{renderer.initTexture=initTexture}
  const rig=loaded(RIG);
  check(rig&&!rig.visible&&theatre===METRO&&map.floors[0]===floor&&
    _seed===seed&&scene.fog.color.getHex()===fog,'Warmup modified current scene');
  deploy(RIG);
  check(arenas.active.root===rig&&!loaded(METRO).visible,'Duplicate or overlapping world');
  // Interrupt while the forest is still assembling, then return to it.
  const original=ashlineSteps;
  let forests=0;
  try{
    const begun=new Promise(resolve=>{
      ashlineSteps=function*(){forests++;resolve();return yield* original()};
    });
    pick(ASHLINE);
    await Promise.race([begun,delay(3000)]);
    check(forests===1&&!loaded(ASHLINE),'Expected unfinished forest');
    pick(RIG);await delay(60);
    check(loaded(RIG).visible&&theatre===RIG,'Partial forest replaced the deployed rig');
    pick(ASHLINE);deploy(ASHLINE);
    const forest=loaded(ASHLINE);
    check(forests===1&&forest.visible&&!rig.visible,'Incorrect forest handoff');
    pick(METRO);deploy(METRO);
    check(!forest.visible&&loaded(METRO).visible,'Forest leaked into the metro');
    pick(ASHLINE);deploy(ASHLINE);
    check(loaded(ASHLINE)===forest&&forests===1,'Forest built twice');
  }finally{ashlineSteps=original}
  check(renderer.getContext().getError()===0,'Error on first draw');
  return 'Cancelled, interrupted and completed map preparation passed';
};

// Alternate sites in one renderer. Warming each in its own browser would
// miss stale cover grids, forgotten roots and resources allocated per visit.
window.cycleDeployments=async()=>{
  const seen=new Map(),loops=[];
  releaseButtons();
  for(let pass=0;pass<4;pass++){
    for(const night of [false,true])for(const [n,site] of [
      [BREAKTHROUGH,METRO],[BREAKTHROUGH,RIG],[AMBUSH,PASS],[RESCUE,DISTRICT],[BREAKTHROUGH,ASHLINE],[BOARDING,COAST]
    ]){
      _seed=31;chooseOperation(n,site);setDeployment(night);
      reset();state='playing';
      if(theatre!==site||mode!==n||afterDark.value!==+(night||nightOnly(n)))throw Error('Incorrect deployment');
      if(inArena()){
        if(seen.has(site)&&seen.get(site)!==arenas.active)throw Error('Rebuilt '+locations[site].name);
        seen.set(site,arenas.active);
        if(map.floors[0]!==arenas.active.floor||plans[0]!==arenas.active.plan)throw Error('Wrong cover grid');
      }else if(arenas.active)throw Error('Stale arena');
      for(const [which,world] of seen){
        if(world.root.visible!==(which===site))throw Error('Stale scene '+locations[which].name);
      }
      for(let i=0;i<3;i++){
        update(STEP);draw(1/60,1);renderLayers(1/60);
        await new Promise(requestAnimationFrame);
      }
      show('title');
    }
    loops.push({...renderer.info.memory,programs:renderer.info.programs.length});
  }
  return loops;
};

// Drive the same controls at each simulation step, including catch-up
// steps when the display misses a refresh. The normal frame draws the HUD.
window.measureDeployment=async(site,night,seed,view)=>{
  const combat=view==='combat',start=performance.now(),rows=[];
  const attempt=fieldAttempt(seed,site===PASS?AMBUSH:BREAKTHROUGH,site,310,night);
  // Chrome's output device is muted by the test launcher. Leave the
  // in-game mixer running during the timed mission, including gun reports.
  const muted=_muted;
  _muted=!combat;
  show('playing');
  const yaw=player.yaw,step=update;
  try{
    if(combat)update=dt=>{if(!evacuation)attempt.step();step(dt)};
    draw(1/60,1);renderLayers(1/60);
    const built=performance.now()-start;
    let last,first;
    const count=combat?24000:210;
    for(let i=combat?0:-45;i<count;i++){
      const stamp=await new Promise(requestAnimationFrame),now=performance.now();
      if(!last){_frameStamp=stamp-16.67;first=now-start}
      else if(i>=0){
        const r=renderer.info.render;
        rows.push([now-last,r.calls,r.triangles,target.viewport.w,score,battle.stage]);
      }
      if(view==='turn')player.yaw=yaw+Math.sin(i*.043)*1.14;
      if(view==='walk'&&i===0)_held.set('KeyW','w');
      if(view==='walk'&&i===145)_held.clear();
      frame(stamp);
      last=now;
      if(state!=='playing')break;
    }
    return {rows,built,first,audio:_audio?.state,outcome:attempt.summary()};
  }finally{
    update=step;_muted=muted;releaseButtons();
  }
};
// The art is captured through the game lens before its DOM controls and
// captions. The high camera over the water is only used on the map card.
window.captureSite=(site,night,view)=>{
  releaseButtons();_seed=48;chooseOperation(CROSSFIRE,site);selection.bots=false;
  const [x,z,yaw,pitch,y,t,armed]=view;
  setDeployment(night);reset();state='playing';elapsed=2;
  for(const a of actors)a.active=a.model.root.visible=false;
  score=t;
  Object.assign(player,{x,y,z,yaw,pitch,walk:0,crouch:0,time:4});
  rememberPose(player);
  for(let i=0;i<16;i++){
    draw(.074,1);weapons.visible=armed;
    renderLayers(.08);
  }
  const canvas=renderer.domElement;
  return (armed?canvas.toDataURL('image/jpeg',.96):canvas.toDataURL('image/webp',site===METRO?.58:.66)).split(',')[1];
};
