/*@@include(fixtures.js)*/
/*@@include(ashLight.js)*/
/*@@include(roost.js)*/
/*@@include(counterfire.js)*/
/*@@include(ashVisibility.js)*/
/*@@include(arenaVisibility.js)*/
/*@@include(smoulder.js)*/
/*@@include(ashDressing.js)*/
/*@@include(ashProps.js)*/
/*@@include(ashVeils.js)*/
/*@@include(frights.js)*/
// The new arenas keep their own 3D cover, navigation and art. Pay the
// construction cost once on the first visit and retain it for rematches.
const arenas=(()=>{
  const worlds=new Map();
  let active,pending,loading;
  // Menu preparation and an immediate deployment use the same builder.
  // No partial geometry or collision data reaches the scene.
  function advance(site){
    if(loading?.site!==site)loading={site,steps:site===METRO?createMetro():site===PASS?createBlackpine():createRig()};
    const {done,value:world}=loading.steps.next();
    if(!done)return;
    loading=null;
    const {root,floor}=world;
    bindSiteShade(world.slices);
    world.visibility=buildArenaVisibility(world);
    floor.emitters??=[];
    floor.receivers??=shotFX.receivers(root,true);
    world.plan=floorPlan(floor);
    if(site===RIG)world.radar=marineRadar(root,-1.21,15.36,-16,4.6);
    root.visible=false;
    root.userData.locationRoot=true;scene.add(root);
    worlds.set(site,world);
    return world;
  }
  // Submitting the whole rig at once can stall the compositor while the
  // driver links its shaders. Submit one example of each material in turn.
  // The reflection pass has its own lights. Always restore the render
  // target before giving back control, even if the player deploys early.
  function* warm(world){
    const materials=new Map(),programs=[];
    world.root.traverse(m=>{if(m.material)materials.set(m.material,m)});
    if(world.reflectionScene)materials.set(null,world.reflectionScene);
    for(const object of materials.values()){
      const previous=renderer.getRenderTarget(),first=renderer.info.programs.length;
      renderer.setRenderTarget(target);
      try{
        renderer.compile(object,camera,object.isScene?object:scene);
        renderer.getContext().flush();
        programs.push(...renderer.info.programs.slice(first));
      }finally{renderer.setRenderTarget(previous)}
      yield 40;
    }
    // Give the last link some time before asking for uniform locations.
    yield 160;
    for(const texture of world.uploads){renderer.initTexture(texture);yield 20}
    for(const program of programs){if(program.isReady())program.getUniforms();yield 20}
  }
  // Leave rapid browsing alone. Prepare only the selected location,
  // without changing the active floor, lights or match state.
  function prepare(site){
    clearTimeout(pending);
    if(loading?.site!==site)loading=null;
    if(site===ASHLINE?outdoors.loaded:site!==RIG&&site!==METRO&&site!==PASS||worlds.has(site))return;
    const version=contextVersion;
    let gpu;
    function next(){
      if(state!=='title'||selection.site!==site||version!==contextVersion||
         $('deploy').disabled||renderer.getContext().isContextLost()){loading=null;return}
      if(!gpu){
        const world=site===ASHLINE?outdoors.advance():advance(site);
        if(!world){pending=setTimeout(next,0);return}
        gpu=warm(world);
      }
      const step=gpu.next();
      if(!step.done)pending=setTimeout(next,step.value);
    }
    pending=setTimeout(next,260);
  }
  function use(){
    clearTimeout(pending);
    if(loading?.site!==theatre)loading=null;
    if(active)active.root.visible=false;
    active=null;
    sky.visible=!inArena()||onPass();
    if(!inArena())return;
    active=worlds.get(theatre);
    while(!active)active=advance(theatre);
    map.floors[0]=active.floor;
    plans[0]=active.plan;
    active.root.visible=true;
    active.lighting(afterDark.value);
  }
  function update(dt){
    if(!active)return;
    active.update(dt);
    if(active.radar)active.radar.rotation.y=Math.PI*.5-score*rigScanRate;
  }
  return {use,prepare,update,get active(){return active}};
})();
// There is one collision plan per space. Switching deployments never
// mutates the city's walls, navigation grid, glass or door definitions.
const outdoors=(()=>{
  let grove,earth,ground,city,street,roosts,visibility,counterfire,steps;
  function build(){
    city=map.floors[0];street=plans[0];
    if(selection.site===ASHLINE)ensure();
  }
  // Retain partial work across menu switches. The forest joins the scene
  // only after its cover, lamps and water are all ready.
  function* stages(){
    const earth=yield* ashlineSteps();
    yield;
    earth.floor.emitters??=[];
    grove=createBurnForest(earth.root,earth.floor);
    yield;
    ashLight.build(earth.root,earth.soil);
    createSmoulder(earth.root,earth.floor);
    yield;
    const banks=createTrenchDressing(earth.root,earth.floor,grove);
    yield;
    dressAshline(earth,banks);
    createVeils(earth.root,earth.floor);
    frights.build(earth.root,earth.floor);
    ground=floorPlan(earth.floor);
    earth.root.visible=false;
    earth.root.traverse(m=>{if(m.isMesh)m.userData.openAir=true});
    yield;
    buildCover(earth.floor,[earth.root],true);
    visibility=buildFieldVisibility(earth);
    roosts=createRoosts(earth.root,ground);
    counterfire=createCounterfire(ground);
    if(lightSurface)earth.root.traverse(lightSurface);
    fieldEffects?.attach(earth.root);
    earth.root.userData.locationRoot=true;scene.add(earth.root);
    earth.uploads=[...Object.values(ashTextures),burnBark,burnPines,ashLight.volume];
    return earth;
  }
  function advance(){
    if(!earth){
      const next=(steps??=stages()).next();
      if(!next.done)return;
      earth=next.value;steps=null;
    }
    return earth;
  }
  function ensure(){while(!advance()){}}
  function use(){
    const field=isAshline();
    if(field)ensure();
    map.floors[0]=field?earth.floor:city;
    plans[0]=field?ground:street;
    if(earth)earth.root.visible=field;
    if(field){
      roosts?.reset();earth.floor.resetVeils();
      for(const m of earth.floor.rails)m.visible=!isVersus();
    }
    counterfire?.reset();overlook.reset();frights.reset();
    setDeployment(afterDark.value);
  }
  function light(night){
    earth?.lighting(night);
    grove?.lighting?.(night);
    roosts?.light(night);
  }
  function update(dt){
    earth.update(dt);roosts?.draw();
    earth.floor.updateVeils(dt);frights.draw(dt);
    grove?.update?.(dt);
  }
  return {build,use,light,update,advance,get loaded(){return !!earth},get street(){return city},get visibility(){return visibility},get counterfire(){return counterfire},
    sense(dt){roosts?.sense();counterfire?.sense();overlook.step(dt)},
    flush:(id,at)=>roosts?.release(id,at)};
})();
