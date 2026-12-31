/*@@include(operator.js)*/
/*@@include(doors.js)*/
/*@@include(districtProps.js)*/
let operator,wardDoors;
const LIMIT=360, names=['STREET  /  RECEPTION','MEDICAL WING','ADMINISTRATION','RESIDENTIAL','ROOFTOP'];
const actors=[], allies=[], civilians=[], foes=[], squad=[], plans=[];
let player,map,breakables,weather,fieldEffects,plan,level,exit,rifle,ejected,bird,remaining,rescued,landing,elapsed,order;
let evacuation=0,wing=1,worn=false;
let kills,shots,hits,hold,task,noteTime,uiTime,lookX=0,lookY=0,leftDown=false,rightDown=false;
const prefs=Object.assign({motion:.92,optics:1,sensitivity:1,volume:.72,breathing:.82,feedback:2,counter:false,quality:'auto'},saved.get('options',{}));

// Give all roles the same simulation fields up front. Adding them in bulk
// on first spawn pushes per-tick position and timer writes into dictionary
// storage in V8. Each spawn still gets its own path and fresh timers.
function agentDefaults(){
  return {board:0,seated:0,flinchSeat:0,turnSeat:0,disembark:false,guard:false,lookYaw:null,ready:0,low:false,pace:0,y:0,queue:null,
    headHit:false,impactX:0,impactZ:0,strikeX:null,strikeY:null,strikeZ:null,yaw:0,pitch:0,phase:0,
    death:0,hit:0,walk:0,aim:0,crouch:0,think:0,target:null,sight:0,shotAt:-1,path:[],bound:false,
    releaseProgress:0,riseTime:0,remember:0,last:null,cooldown:.3,burst:0,rounds:24,reload:-1,
    time:0,advance:0,alert:false,turn:0,moveTime:0,side:1,duelSkill:null,intercept:null,passAfter:-1,
    draw:0,hold:0,stalk:null,lungeAt:-9,haltAt:0,haltUntil:0,haltYaw:0,scanYaw:null,landed:true,glimpse:-9,bled:false,press:0,pressAt:0,climb:0,driftX:0,driftY:0,ghost:null,lean:0,peekX:0,peekZ:0,leanTo:0,leanYaw:0,leanUntil:0,leanAgain:0,callAt:0,wing:null,backOff:0,holdAt:0,spent:false,listenAt:0,listenUntil:0,listenYaw:0,
    fallAt:-9,found:true,expect:null,glowAt:0,markedFor:0,coverUntil:0,sawX:0,sawZ:0,sawAt:-9,stand:0,tried:null,nest:null,nestAt:0,nestUntil:0,
    knife:0,knifeAt:-9,cutAt:-9,cutKind:0,cutDue:false,gore:0,fallSpeed:0,delay:0};
}

// Compile against the live target so the warm draw sees the same colour format.
let kitShaders,sceneShaders;
async function build(){
  // Yield between complete pieces of the scene. The title can repaint
  // and receive map and time choices before the expensive warm draw.
  async function phase(n,label){
    const button=$('deploy');
    button.dataset.phase=label+'  0'+n+'/06';
    button.style.setProperty('--loaded',(n-1)/6);
    await new Promise(resolve=>setTimeout(resolve,0));
    if(renderer.getContext().isContextLost())await waitForRestore();
  }
  setDeployment(afterDark.value);
  ejected=createEjected(scene,camera,weaponCam);
  const bakes=[],defer=fn=>bakes.push(fn);
  renderer.setRenderTarget(target);
  reliefQueue.start();
  rifle=createRifle(weapons,weaponCam,{defer,compile(){
    // Start the receiver while the rest of the view model is being built.
    renderer.compile(weapons,weaponCam);
    renderer.getContext().flush();
  }});
  kitShaders=renderer.compileAsync(weapons,weaponCam);
  renderer.setRenderTarget(null);
  // Articulate each assembly before handing its triangles to the worker.
  // Drawing the maps can proceed while those contact volumes are filled.
  if(reliefQueue.active)for(const bake of bakes.splice(0))bake();
  await phase(2,'SCENERY');
  map=createMap(scene,defer);
  furnishDistrict();
  map.lighting(afterDark.value);
  breakables=createBreakables(scene);
  wardDoors=createWardDoors();
  for(const floor of map.floors)plans.push(floorPlan(floor));
  await phase(3,'TERRAIN');
  outdoors.build();
  await phase(4,'SQUAD');
  battle.build();
  // Install ripple uniforms before the first terrain compile. Otherwise a
  // second, unused water program lives until the graphics context resets.
  fieldEffects=createFieldEffects(scene);
  bakeSunlight();
  const models=createActors();
  function person(kind,i,pirate=false){
    const variant=i%4,model=models.person(kind,pirate&&kind==='enemy'?(i%2?2:0):variant,agentStep,false,pirate?i+1:0);
    scene.add(model.root);
    const a={...agentDefaults(),kind,i,model,variant,hp:0,active:false,speech:0,defense:null,
      stepGoal:null,post:null,flank:0,watchAt:0,moveAgain:0,stepUntil:0,yieldAt:0,regroup:false};
    if(!pirate)actors.push(a);
    return a;
  }
  for(let i=0;i<4;i++)allies.push(person('ally',i));
  const count=Math.max(...map.floors.map(f=>f.posts.length));
  for(let i=0;i<count;i++)foes.push(person('enemy',i));
  for(let i=0;i<2;i++)civilians.push(person('hostage',i));
  coast.make=(i,civilian=false)=>{
    const a=person(civilian?'hostage':'enemy',i,true);
    shotFX.register(a,0);
    a.model.root.traverse(m=>{
      lightSurface(m);
      if(m.isMesh&&!m.material.transparent)m.layers.enable(1);
    });
    return a;
  };
  bird=models.helicopter();scene.add(bird.root);
  operator=createOperator(models);
  buildEffects();
  arrows.build(scene);
  lightCharacters?.();
  fitShadowShapes();
  weather=createWeather(scene);
  // The programs only need the texture and attribute layouts. Paint the
  // maps and shade the original pose during linking, before reset or upload.
  renderer.setRenderTarget(target);
  sceneShaders=renderer.compileAsync(scene,camera);
  renderer.setRenderTarget(null);
  // All visible surfaces are in floor space. The street is at height
  // zero only on the first floor. Do this after marking breakable props.
  for(let i=0;i<map.storeys.length;i++)buildCover(map.floors[i],i?[map.storeys[i]]:[map.storeys[i],map.district]);
  await phase(5,'LIGHTING');
  for(const bake of bakes)bake();
  bakes.length=0;
  await reliefQueue.finish();
  await phase(6,'CAMERA');
}
/*@@include(debrief.js)*/
/*@@include(intercept.js)*/
/*@@include(coast.js)*/
/*@@include(battle.js)*/
/*@@include(suppression.js)*/
/*@@include(drone.js)*/
let deploymentSeed,practice=false;
function reset(stage=-1){
  lan.resetWatch();
  practice=stage>=0;
  mode=practice?RESCUE:lan.rules.mode;
  theatre=mode===RESCUE?DISTRICT:lan.rules.site;
  // Night missions use the same light in solo play and in a room.
  if(nightOnly(mode))afterDark.value=1;
  outdoors.use();coast.use();arenas.use();
  battle.clear();
  if(!practice)deploymentSeed=_seed;
  logbook.reset(!practice);
  // A new deployment can start before another draw of the old one.
  // Clear the previous recoil, optic, exposure and pending ejections now.
  lamp.off();rifle.resetPose?.();rifle.wearKnife(selection.knife);
  lens.night.value=lens.flash.value=lens.strain.value=0;
  lens.wound.value.set(.5,.5,0);
  lens.exposure.value=afterDark.value?1.57:.93;
  downTime=-1;deathPose=null;deathAudio(-1);
  weaponCam.position.set(0,0,0);weaponCam.rotation.set(0,0,0);
  score=kills=shots=hits=rescued=evacuation=0;
  $('hud').style.visibility='';
  weapons.visible=true;
  lastContact=-30;radioUntil=0;if(comms)comms.stop();
  player={kind:'player',hp:100,med:2,nv:false,inspect:-1,light:1,time:0,fear:0,jolt:0,strikeAt:-9,struck:true,knife:0,knifeAt:-9,cutAt:-9,cutKind:0,cutDue:false,gore:0};
  lens.blood.value=0;
  const seat=Math.max(0,lan.seat);
  equipPlayer(player,lan.kit(seat),lan.secondary(seat));
  squad.length=0;squad.push(player,...allies);
  // The trenches are two people wide. One partner fits, unless friends bring
  // more. Alone means that.
  const crowd=!isAshline()||isVersus(),friends=allies.some(a=>a.human);
  for(const a of allies){
    a.hp=a.human||crowd||mode!==ALONE&&!friends&&!a.i?115:0;a.med=2;a.weapon=0;a.lamp=false;a.peekX=a.peekZ=a.sling=0;
    a.primary=lan.kit(a.i+1);a.secondary=lan.secondary(a.i+1);a.quiver=BOW.capacity;a.ground=true;a.lifeId=0;a.tripledLife=-1;a.safeUntil=0;
  }
  for(const a of civilians)a.hp=100;
  if(practice){
    useSection(null);
    // Rebuild the selected floor from its original seed with a fresh kit.
    // The same rooms are occupied even if the first attempt ended upstairs.
    _seed=logbook.seed(stage);
    if(stage===4)rescued=2;
    enter(stage);
    showNote('PRACTICE  /  '+names[level],2.4);
  }else{
    useSection(mode===DUEL?pickSection(theatre,lan.rules.area,deploymentSeed):null);
    enter(section?section.level:0);
  }
}
function enter(i,ascending=false){
  fpv.clear(!ascending);
  contactCue.clear();
  if(level!==i)renderer.shadowMap.needsUpdate=true;
  level=i;map.show(theatre!==DISTRICT?-1:i);glare.show(i);breakables.reset(theatre!==DISTRICT?-1:i);flight.reset();
  plan=section?sectionPlan(section):plans[i];const floor=map.floors[i];wardDoors.reset(i);
  scenery.show(floor);
  const [x,z,yaw]=floor.spawn;
  const landingStart=!ascending&&practice&&i>0;
  exit=point(floor.exit);
  elapsed=hold=landing=noteTime=uiTime=0;
  order=false;task=null;rescue.reset();
  for(const r of rounds)r.life=0;
  burstStart=-1;burstLight.value.w=0;
  if(!ascending){
    resetOperatorPose(player);
    Object.assign(player,{x,z,yaw,pitch:isAshline()?-.135:-.048});
    if(landingStart){
      // Begin behind the wall on the half landing. Keep both the player
      // and the following squad out of the defenders' view until they move.
      const w=floor.down,px=w.x+1.72*w.side,pz=12*w.dir;
      Object.assign(player,{x:px,z:pz,y:stairHeight(w,px,pz),stair:true,pitch:.09});
    }else plan.snap(player);
  }
  let queue=0;
  rememberPose(player);
  logbook.arrive(i,_seed);
  remaining=mode===RESCUE?floor.posts.length:0;
  for(const a of actors){
    const enemy=a.kind==='enemy',civilian=a.kind==='hostage';
    a.active=enemy?a.i<remaining:civilian?mode===RESCUE&&i>=3:a.hp>0;
    a.model.root.visible=a.active;
    a.model.root.matrixWorldAutoUpdate=true;
    a.model.root.rotation.x=a.model.root.rotation.z=0;
    if(!a.active){if(enemy||isVersus())a.hp=0;a.bound=false;continue}
    let spot;
    if(enemy){
      a.hp=[86,74,86,106][a.variant];
      // Later posts are fixed at deployment. They don't depend on shots
      // taken, timing on the stairs, or how many squadmates survived.
      const sites=floor.posts[a.i];
      const roll=sampleSeed(deploymentSeed+Math.imul(i*8+a.i+1,0x9e3779b9));
      spot=point(sites[Math.floor(roll*sites.length)]);
    }
    else if(civilian&&i===3)spot=point(floor.hostages[a.i]);
    else if(floor.starts&&!civilian)spot=point(floor.starts[1+a.i]);
    else {
      const side=(a.i%2?1:-1)*(civilian?.5:a.i<2?1.65:1.06);
      const back=civilian?2.35:a.i<2?-1.95:1.72;
      spot={x:x+side*Math.cos(yaw)+back*Math.sin(yaw),z:z-side*Math.sin(yaw)+back*Math.cos(yaw)};
    }
    Object.assign(a,plan.snap(spot),agentDefaults());
    a.yaw=enemy?angle(spot,player):yaw;
    a.phase=random()*6.28;a.think=random()*.15;
    a.bound=civilian&&i===3;a.rounds=bearingBow(a)?a.quiver:enemy&&!atSea()&&a.variant===2?5:24;
    a.time=score;a.side=a.i%2?1:-1;
    if(a.bound)a.yaw=a.i?-2.71:2.45;
    a.origin={x:a.x,z:a.z};rememberPose(a);
    a.model.resetPose(a);
    if((ascending||landingStart)&&!enemy&&!a.bound)queueOnStair(a,queue++);
  }
  suppression.reset();
  if(mode!==RESCUE)battle.begin();
  resetSquad();instinct.reset();if(mode===RESCUE)resetDefenders();resetEffects();ejected.clear();arrows.clear();weather.reset(i);fieldEffects.reset();
  bird.root.rotation.set(0,0,0);bird.root.visible=i===4;
  if(mode!==RESCUE)return;
  showNote(!i?(afterDark.value?'N   NIGHT VISION     /     L   WEAPON LIGHT':''):
    i===4?'SECURE THE LANDING ZONE':'FLOOR 0'+(i+1)+'  /  '+names[i],!i&&afterDark.value?3.1:1.75);
}
function resetOperatorPose(p){
  spawnMovement(p);mountCamera(p);
  Object.assign(p,{recoilSpeed:0,drift:0,driftSpeed:0,rollKick:0,bloom:0,chain:0,shotAt:-1,
    walk:0,phase:0,crouch:0,duck:false,ads:0,hit:0,shock:0,vx:0,vz:0,kick:0,
    fear:0,jolt:0,strikeAt:-9,struck:true,knife:0,knifeAt:-9,cutAt:-9,cutKind:0,cutDue:false,gore:0,recoil:0,swayX:0,swayY:0,cooldown:.3,inspect:-1,inspectFov:0,inspectReady:0,inspectQueued:false,
    heal:0,dressUntil:0,near:0,friendlyTuck:0,tuckSpeed:0,pressUntil:0});
}
function finish(won,why){
  if(!matchRunning())return;
  if(won&&coast.secure)score=coast.secure;
  endRound(won,{title:mode===RESCUE?(won?'EXTRACTED':'MISSION FAILED'):battle.title(won),detail:why});
  logbook.display(won);
  if(lan.live)lan.end(won,why);
}
const headHeight=a=>(a.y||0)+(a.bound?1.08:1.62-(a.fold||0)-a.crouch*(a===player||a.human?.48:.32)-a.walk*.065-.102*(a.lean||0)**2);
const overlapsCamera=(a,p=player)=>a.kind!=='enemy'&&(p.x-a.x)**2+(p.z-a.z)**2<(isVersus()?.17**2:.46**2);
const chest=a=>(a.y||0)+(a.bound?.79:a===player||a.human?1.24-.78*(a.fold||0)-.48*a.crouch-.088*(a.lean||0)**2:1.23-.32*a.crouch);
function injurePlayer(damage,source){
  player.shock=1;player.fear=1;
  if(isAshline())lens.blood.value=Math.min(1,lens.blood.value+.012*damage);
  player.attackYaw=angle(player,source);takeImpact(player,damage);
  if(player.heal)player.cooldown=Math.max(player.cooldown,.19);
  player.heal=0;
  if(rescue.progress)rescue.cancel();
  if(player.draw)cancelDraw(player);
  injurySound(player,damage);
  if(!player.hp&&downTime<0)startFall(player);
}
function wound(a,damage,source,credit=true,origin=source){
  if(a.hp<=0||atSea()&&coast.secure||mode!==RESCUE&&a.safeUntil>score)return;
  const length=Math.max(.01,dist(a,origin));
  a.impactX=(a.x-origin.x)/length;a.impactZ=(a.z-origin.z)/length;
  a.hp=Math.max(0,a.hp-Math.max(1,Math.round(damage)));
  a.hit=1;
  if(!a.hp)a.draw=0;
  if(!a.hp&&a.drone)fpv.end(a);
  if(a!==source)contactCue.register(a,source,!a.hp,a.strikeY+(a.y||0));
  bloodied(a,source);
  if(lan.live)lan.strike(a,source,damage,credit,origin);
  if(a!==player)a.model.hit(a);
  if(mode!==RESCUE&&!a.hp)battle.elimination(a,source);
  if(!a.hp)instinct.fell(a,source);
  if(a===player){
    injurePlayer(damage,origin);
  }else if(!a.hp){
    a.target=null;a.aim=0;a.walk=0;
    if(a.kind==='hostage'){
      if(atSea())coast.casualty(a);else finish(false,'A hostage was killed by friendly fire.');
    }
    else if(a.kind==='ally'){
      if(!isVersus()){transmit('down');showNote('SQUAD  /  MAN DOWN')}
    }else{
      remaining--;
      if(source===player)kills++;
      if(!remaining&&mode===RESCUE){
        transmit(level===4?'landing':level===3?(rescued===2?'secure':''):'clear',true);radio();showNote(level===4?'ROOF CLEAR  /  INBOUND':level===3&&rescued<2?'SECURE THE HOSTAGES':'FLOOR CLEAR  /  FIND THE STAIRS');
      }
    }
    boot(.52,stereo(a),a);
  }else{
    if(a.kind==='enemy'){a.alert=true;a.last={x:source.x,z:source.z};a.remember=3}
    composure.struck(a,source);
  }
}
// A short order uses the centre of the recorded view, including lean and
// elevation. Pull the point forward off the surface to leave standing room.
const orderRay=new THREE.Vector3();
function directSquad(){
  if(order){showNote('SQUAD  /  HOLDING   ·   V TO REGROUP',1.7);return}
  const origin=camera.position,d=camera.getWorldDirection(orderRay);
  const range=d.y<-.001?Math.min(15,origin.y/-d.y):15;
  const hit=plan.shot(origin.x,origin.y,origin.z,d.x,d.y,d.z,range);
  const reach=Math.max(0,hit-(hit<range?.55:0));
  const accepted=squadCommand({x:origin.x+d.x*reach,z:origin.z+d.z*reach});
  if(accepted){radio();fieldVoices.mark()}
  showNote(accepted?'SQUAD  /  MOVE UP':'SQUAD  /  UNABLE',1.12);
}
/*@@include(rescue.js)*/
const lookScale=p=>.00204*prefs.sensitivity*mix(1,activeSpec(p).drag,p.ads);
// Typing "trenches" during a match triples the usual health, once per life.
function tripleHealth(a){
  const life=a.lifeId||0;
  if(!a.hp||a.tripledLife===life)return;
  a.tripledLife=life;a.hp=300;
}
function typeKey(key){
  if(state!=='playing')return;
  _typed=(_typed+key).slice(-8);
  if(_typed!=='trenches'||!player.hp)return;
  // The host keeps everybody's health.
  if(lan.guest)lan.doAction(9);else tripleHealth(player);
}
function updatePlayer(dt){
  const p=player,looking=p.inspect>=0;
  p.time=score;
  if(coast.secure&&coast.air.control(p,dt)){p.sprint=0;return}
  if(p.drone||!battle.convoy.riding()&&(wasPressed('drone')||p.secondary===CASES&&wasPressed('sidearm'))&&fpv.request()){p.sprint=0;fpv.control(p,dt);return}
  // The pistol and rifle both need a firing hand before they can rise.
  // A completed wrap already includes this reach in its last 190 ms.
  if(p.heal>.29&&p.heal<1.96)p.dressUntil=score+.15;
  const speed=lookScale(p);
  p.yaw-=lookX*speed;p.pitch=clamp(p.pitch-lookY*speed,-1.36,1.36);
  turnLead(p,-(lookX+afterX)*speed,-(lookY+afterY)*speed,dt);
  p.swayX=damp(p.swayX,-(lookX+afterX)*speed/dt,14,dt);
  p.swayY=damp(p.swayY,-(lookY+afterY)*speed/dt,14,dt);
  lookX=lookY=0;
  if(wasPressed('night')){p.nv=!p.nv;gearSwitch(true,p.nv)}
  if(wasPressed('lamp')&&!p.swap){
    if(p.weapon||p.knife)showNote('1   /   DRAW PRIMARY FOR LIGHT',1.4);
    else{p.lamp=!p.lamp;gearSwitch(false,p.lamp)}
  }
  if(battle.convoy.riding())return battle.convoy.travel(p,dt);
  if(!coast.flying()&&wasPressed('stance'))p.duck=!p.duck;
  if(!isVersus()&&lan.guest&&(wasPressed('order')||wasClicked(1)))showNote('SQUAD ORDERS  /  LEAD ONLY',1.25);
  if(!isVersus()&&!lan.guest&&wasPressed('order')){
    order=!order;transmit(order?'hold':'follow',true);radio();showNote(order?'SQUAD  /  HOLD POSITION':'SQUAD  /  ON ME');
    for(const a of allies){a.path=[];a.think=0}
  }
  if(!isVersus()&&!lan.guest&&!coast.flying()&&wasClicked(1)){cameraPose(p);directSquad()}
  const returning=!p.heal&&score<p.dressUntil;
  const swapping=!returning&&changeWeapon(p,dt);
  if(!activeSpec(p).auto&&!p.knife&&!bearingBow(p)&&wasPressed('selector'))showNote(activeSpec(p).name+(activeSpec(p).wheel?'  /  DOUBLE ACTION':'  /  SEMI AUTO'),1.1);
  if(activeSpec(p).auto)fireSelector(p,dt,wasPressed('selector')&&!swapping&&!returning&&
    !hanging(p)&&p.reload<0&&!p.heal&&!rescue.focus);
  const firing=leftDown||wasClicked(0);
  if(!firing)p.triggerGuard=false;
  // Require a fresh press after changing modes, switching weapons or helping someone.
  if(firing&&(swapping||rescue.focus||p.selectReach>0||battle.held))p.triggerGuard=true;
  // If F is pressed during a cancellation, finish bringing the hands
  // home before starting the next movement. Combat always overrides it.
  if(swapping||returning||hanging(p)||p.reload>=0||p.heal||firing||rightDown||rescue.engaged)p.inspectQueued=false;
  else if(!looking&&(p.inspectQueued||wasPressed('inspect'))){
    p.inspectQueued=score<p.inspectReady;
    if(!p.inspectQueued){p.inspect=0;if(!p.knife&&!bearingBow(p))clack(2,.42)}
  }
  if(!swapping&&!returning&&!hanging(p)&&wasPressed('reload')&&!p.heal)reload();
  if(p.reload>=0&&firing&&p.mag&&!p.weapon&&primarySpec(p).tube&&!p.feedStop)p.feedStop=p.triggerGuard=true;
  if(p.reload>=0)reloadStep(p,dt);
  if(p.inspect>=0){
    const prior=p.inspect;
    const show=p.knife?KNIFE.show:showOf(p).length;
    p.inspect+=dt/show;
    if(p.knife)bladeSounds('show',prior*show,p.inspect*show);
    else cued(p,showOf(p).cues,prior*show,p.inspect*show);
    if(!p.knife&&p.weapon&&activeSpec(p).wheel)wheelIdle(prior*show/2.96,p.inspect*show/2.96);
    if(firing||rightDown)p.cooldown=Math.max(p.cooldown,CHECK_RETURN);
    if(p.inspect>=1||firing||rightDown)p.inspect=-1;
  }
  if(!swapping&&!returning&&!hanging(p)&&isHeld('bandage')&&p.med&&p.hp<100&&p.reload<0&&p.inspect<0&&(!firing||bearingBow(p))){
    if(!p.heal)strapSound(.81,-.26);
    const old=p.heal;
    p.heal+=dt;p.cooldown=Math.max(p.cooldown,.18);
    if(old<.54&&p.heal>=.54)strapSound(.78,-.19);
    if(old<1.01&&p.heal>=1.01)strapSound(1.21,.22);
    if(old<1.42&&p.heal>=1.42)strapSound(.63,-.08);
    if(p.heal>=2.15){
      if(lan.guest)lan.doAction(1);
      else{p.med--;p.hp=Math.min(100,p.hp+58)}
      p.heal=0;strapSound(1.14,.19);
      showNote('WOUND DRESSED');
    }
  }else{if(p.heal)p.cooldown=Math.max(p.cooldown,.16);p.heal=0}
  const handling=swapping||p.reload>=0||p.inspect>=0||p.heal>0||score<p.dressUntil;
  const helping=(level===3&&mode===RESCUE||atSea()&&!coast.flying())&&rescue.guide(p,dt,!handling&&(!firing&&!rightDown||bearingBow(p)&&isHeld('interact'))&&!wasPressed('jump')&&
    !isHeld('down')&&!isHeld('right')&&!isHeld('left'));
  const busy=handling||!!helping||hanging(p);
  const f=+isHeld('up')-isHeld('down'),s=+isHeld('right')-isHeld('left');
  // Working a bolt takes the cheek off the stock and the eye off the scope.
  const cycling=!p.weapon&&!p.knife&&primarySpec(p).bolt&&p.shotAt>=0&&score-p.shotAt>.13&&score-p.shotAt<.98;
  // Nothing in the trenches is further away than a room. Everyone there
  // carries the stock half way up already.
  const near=isAshline()?1.32:1;
  if(!swapping&&!returning&&!hanging(p)&&!p.heal&&!rescue.focus&&!p.knife&&!battle.held&&wasPressed('strike')&&score-p.strikeAt>.56)swing(p);
  if(p.knife)bladeStep(p,dt,!swapping&&!returning&&!hanging(p)&&!p.heal&&!p.triggerGuard&&!helping,firing);
  if(!p.struck)swingStep(p);
  p.ads=damp(p.ads,busy||cycling||p.knife||bearingBow(p)&&p.bowBlocked||score-p.strikeAt<=.3?0:rightDown?1:p.draw>0?.45:0,cycling?13:activeSpec(p).raise*near,dt);
  const crouch=damp(p.crouch,p.duck||helping||rescue.focus>.42?1:0,13,dt);
  if(coast.flying()||crouch>=p.crouch||plan.fits(p.x,p.z,p.y,.245,1.72-.48*crouch))p.crouch=crouch;
  if(coast.flying()){p.crouch=.53;p.walk=0;p.duck=false}
  else if(helping)stepPlayer(p,dt,helping.forward,helping.strafe);
  else stepPlayer(p,dt,f,s);
  sprintStep(p,dt,f>0&&isHeld('sprint')&&!busy&&!firing&&!rightDown&&!cycling&&!(p.draw>0)&&score-p.strikeAt>.5&&!battle.held&&!coast.flying());
  nerves.step(p,dt);
  breathe(p,dt);
  if(looking&&p.inspect<0)p.inspectReady=score+CHECK_RETURN;
  moveMount(p,dt);
  recoilStep(p,dt);
  // Hauling on a fore-end or a bolt rocks the whole vest.
  if(!p.weapon&&!p.knife&&p.shotAt>=0)for(const [at,nod,tip] of STROKES[p.primary]||[]){
    const since=score-p.shotAt;
    if(since>=at&&since-dt<at){p.pitchV+=nod;p.rollV+=tip}
  }
  p.cooldown-=dt;
  if(bearingBow(p))bowStep(p,dt,!busy&&!battle.held&&!(task&&isHeld('interact'))&&score-p.strikeAt>.5,firing);
  else if(!busy&&!p.knife&&!p.triggerGuard&&!hanging(p)&&p.sprint<.3&&p.cooldown<=0&&firing&&(p.auto||wasClicked(0))){
    if(p.mag)shoot();
    else{clack(0);p.cooldown=.32;showNote(p.reserve?'R  /  RELOAD':emptyHint(p),.8)}
  }
  if(afterX||afterY){
    p.yaw-=afterX*speed;p.pitch=clamp(p.pitch-afterY*speed,-1.36,1.36);
    afterX=afterY=0;
  }
}

// Decision updates are staggered across the team. Movement runs every physics tick.
/*@@include(escort.js)*/
/*@@include(perception.js)*/
/*@@include(composure.js)*/
/*@@include(instinct.js)*/
function think(a){
  const enemy=a.kind==='enemy',civ=a.kind==='hostage';
  a.think=mode===RESCUE?.146+random()*.092:(a.intercept?.077:.114)+random()*.066;
  let best=Infinity,target=null,goal=null;
  if(!civ)for(const b of enemy||isVersus()?squad:foes){
    if(b===a||b.hp<=0||b.active===false||b.queue!=null||b.safeUntil>score)continue;
    const d=dist(a,b);
    if(d>32)continue;
    if(d>2.4&&a.target!==b){
      const aware=a.remember>0||a.alert||b!==player&&d<4.8&&b.walk>.45;
      if(Math.abs(wrap(angle(a,b)-a.yaw))>(aware?2.32:1.38))continue;
    }
    const cost=d*(a.target===b?.68:1);
    if(cost>=best||suppression.obscures(a,b)||!plan.sees(a,b,1.44-.32*a.crouch,chest(b)))continue;
    if(afterDark.value&&!nightContact(a,b,d))continue;
    best=cost;target=b;
  }
  if(target!==a.target){
    if(a.target&&!target)composure.lost(a,a.target);
    else if(target)a.ghost=null;
    a.target=target;a.sight=0;a.burst=0;
    if(target&&!enemy&&!isVersus()&&elapsed>1)transmit('contact');
    const reaction=isVersus()?.4+random()*.38:!enemy?.32+random()*.27:
      mode===RESCUE?.75+random()*.48-level*.036:a.intercept?.32+random()*.14:.43+random()*.28;
    if(target){a.cooldown=Math.max(a.cooldown,composure.reaction(a,target,reaction*(a.duelSkill?.reaction??1)));composure.spotted(a)}
  }
  if(target){
    a.last={x:target.x,z:target.z};a.remember=5;a.alert=true;
  }
  if(!civ){instinct.footing(a,target);if(!target)instinct.idle(a);composure.peer(a)}
  if(mode===ALONE&&enemy)return stalkers.think(a,target);
  if(mode!==RESCUE&&!atSea()&&(enemy||isVersus()))return fieldTactics.think(a,target);
  if(!enemy&&level===4&&landing>.72&&(!order||civ)&&dist(player,exit)<7){
    a.lookYaw=null;a.guard=a.low=false;a.pace=3.3;
    // Regroup at the nearest open door without crossing the fuselage.
    const side=a.x<exit.x?-1:1;
    goal={x:exit.x+side*(civ?2.63:3.78),z:exit.z+(civ?(a.i?.94:-.94):(a.i-1.5)*1.32)};
  }else if(civ){
    if(!a.bound)escortThink(a);
    return;
  }else if(!enemy){squadThink(a,target);return}
  else{defenderThink(a,target);return}
  a.path=goal&&dist(a,goal)>(goal===player?1.16:.38)?plan.route(a,goal):[];
}
function agentStep(foot,power){
  if(evacuation>0||downTime>=0)return;
  const d=Math.hypot(dist(player,foot),foot.y-player.y),field=isAshline();
  // Between the banks boots are all there is to go by, and they carry.
  if(d<(field?15:10)){
    if(field){
      if(foot.y<.16&&d<10)fieldEffects.foot(foot.x,foot.z,foot.yaw,foot.side,power);
    }else if(map.floors[0].wetness){
      if(Math.abs(foot.y)<.08)fieldEffects.splash(foot.x,foot.z,power,foot.yaw,foot.side,foot);
    }else weather.plant(foot,power);
    boot((field?.5/(1+d*.3):.27/(1+d*.5))*power,stereo(foot),foot);
  }
}
// Between trench walls everyone feels his way. Slow down short of a turn
// with the rifle already looking round it, and stop now and then to listen.
function wary(a,w,d,b){
  const base=a.kind==='ally'&&!isVersus()?.84:isVersus()?.72:.6,next=a.path[1];
  if(b||a.hit>.1)return base;
  if(score<a.haltUntil){
    a.scanYaw=a.haltYaw+.55*Math.sin(2.6*(score-a.haltUntil));
    return 0;
  }
  a.scanYaw=null;
  if(score>a.haltAt){
    const first=!a.haltAt;
    a.haltAt=score+3.2+4.4*random();
    if(!first&&(a.kind!=='ally'||isVersus())){a.haltUntil=score+.55+1.1*random();a.haltYaw=a.yaw}
  }
  if(next&&d<1.5){
    const turn=Math.abs(wrap(angle(w,next)-angle(a,w)));
    if(turn>.5){a.scanYaw=angle(a,{x:mix(w.x,next.x,.8),z:mix(w.z,next.z,.8)});return base*mix(.5,1,smoothStep(d,.35,1.5))}
  }
  return base;
}
// Indoors the look goes round the corner before the boots do.
function slice(a,w,d,b){
  const next=a.path[1];
  a.scanYaw=null;
  if(b||!next||d>1.7)return 1;
  if(Math.abs(wrap(angle(w,next)-angle(a,w)))<.5)return 1;
  a.scanYaw=angle(a,{x:mix(w.x,next.x,.8),z:mix(w.z,next.z,.8)});
  return mix(.62,1,smoothStep(d,.4,1.7));
}
function updateAgent(a,dt){
  if(!a.active)return;
  if(atSea()&&coast.agent(a,dt))return;
  if(onPass()&&battle.convoy.dismount(a,dt))return;
  a.time=score;a.hit=damp(a.hit,0,10,dt);
  if(!a.hp){
    a.death=Math.min(1,a.death+dt/1.14);
    if(a.y>0&&isAshline()){a.fallSpeed=(a.fallSpeed||0)+9.8*dt;a.y=Math.max(0,a.y-a.fallSpeed*dt)}
    if(a.death===1&&!a.bled){a.bled=true;if(isAshline())shotFX.puddle(a.x+.45*a.impactX,a.z+.45*a.impactZ)}
    return;
  }
  if(a.human){lan.poseTick(a,dt);return}
  if(a.bound)return;
  if(a.stalk&&stalkers.apart(a,dt))return;
  if(a.riseTime>0){a.riseTime-=dt;return}
  if(a.queue!=null){climbWithSquad(a,dt);return}
  a.think-=dt;a.cooldown-=dt;a.remember-=dt;a.moveTime-=dt;
  if(a.think<=0)think(a);
  if(a.reload>=0){
    a.reload+=dt/(isVersus()?activeSpec(a).timing*2.65:2.65);
    if(a.reload>=1){a.reload=-1;a.rounds=isVersus()?activeSpec(a).capacity:a.kind==='enemy'&&!atSea()&&a.variant===2?5:24}
  }
  const enemy=a.kind==='enemy',civ=a.kind==='hostage';
  if(fpv.react(a,dt))return;
  const b=a.target?.hp>0?a.target:null;
  // The place he is still shooting at, once whoever was there has gone.
  const ghost=b||civ?null:composure.pinned(a);
  const walking=!a.guard&&a.path.length>0&&!ghost;
  let dx=0,dz=0;
  if(walking){
    const w=a.path[0],d=dist(a,w);
    if(d<.12)a.path.shift();
    else{
      let v=a.pace||(civ?3.28:2.48);
      if(a.stalk?.state!=='rush'){
        if(isAshline())v*=wary(a,w,d,b);
        else if(enemy||isVersus())v*=slice(a,w,d,b);
      }
      dx=(w.x-a.x)*v/d;dz=(w.z-a.z)*v/d;
    }
  }
  // Resolve the player first, then each actor in order. Each push
  // changes the velocity used for the next contact.
  for(let i=-1;i<actors.length;i++){
    const t=i<0?player:actors[i];
    if(!t.hp||i>=0&&(!t.active||t.death>0||a===t||t.queue!=null))continue;
    if(Math.abs(a.x-t.x)>.88||Math.abs(a.z-t.z)>.88)continue;
    const d=dist(a,t),gap=(t===player?.87:civ&&t.kind==='hostage'?.86:.61)-d;
    if(gap>0&&d>.0001){
      const nx=(a.x-t.x)/d,nz=(a.z-t.z)/d;
      let push=gap*5;
      if(!enemy&&!civ&&d<.62&&(t===player||t.kind===a.kind)){
        // Limit the inward component before a fast sidestep can cross a
        // teammate. Leave the tangential stride free to go around them.
        push=Math.max(push,Math.min(4.8,(.56-d)/dt)-dx*nx-dz*nz);
      }
      dx+=nx*push;dz+=nz*push;
    }
  }
  let speed=Math.hypot(dx,dz),moving=speed>.18;
  if(moving){
    const x=a.x,z=a.z;
    plan.slide(a,dx*dt,dz*dt,.268);
    if(isAshline()){
      // A shove against the bank is not a stride. Keep the gait and
      // footfalls on the distance the boots actually covered.
      speed=Math.hypot(a.x-x,a.z-z)/dt;moving=speed>.18;
    }
    a.phase+=dt*speed*3.58;
  }
  a.walk=damp(a.walk,moving?Math.min(speed/2.36,1):0,10,dt);
  if(!civ){composure.steady(a,b||ghost,dt);composure.lean(a,dt,moving);composure.call(a)}
  const aimed=b||ghost,wide=aimed?a.driftX/Math.max(2,dist(a,aimed)):0;
  const to=ghost?angle(a,ghost)+wide:b?angle(a,enemy?a.last:b)+wide:a.leanTo&&a.last?angle(a,a.last):
    a.lookYaw??(walking&&!civ&&(enemy||isAshline()||isVersus())?a.scanYaw:null)??(moving?Math.atan2(-dx,-dz):a.yaw);
  // Shoulders and a rifle take about a third of a second to come round.
  const pivot=a.duelSkill?dt*a.duelSkill.turn:dt;
  const most=civ?9:pivot*(aimed?7.4:5.2);
  a.yaw+=clamp(wrap(to-a.yaw)*Math.min(1,pivot*(aimed?9:6)),-most,most);
  const duck=!moving&&(a.low||!civ&&a.press>.62&&score>a.stand&&!a.leanTo||b&&!enemy&&a.i>=2&&plan.sees(a,b,1.12,chest(b)));
  a.crouch=damp(a.crouch,+!!duck,8,dt);
  a.aim=damp(a.aim,aimed||a.leanTo?1:a.ready||0,9,dt);
  a.pitch=damp(a.pitch,aimed?Math.atan2(chest(aimed)+a.driftY-1.44+a.crouch*.32,Math.max(.5,dist(a,aimed)))+a.climb:0,8,dt);
  if(a.stalk&&stalkers.tick(a))return;
  if(bearingBow(a))return bowman(a,b,ghost,dt);
  if((a.knife||a.reload>=0)&&instinct.blade(a,b))return;
  if(b){
    a.sight+=dt;
    if(elapsed>(mode!==RESCUE?1.6:level===0?2.7:2.15)&&a.cooldown<=0&&a.hit<.34&&a.reload<0&&
      Math.abs(wrap(angle(a,b)-a.yaw))<.148&&!suppression.obscures(a,b)&&plan.sees(a,b,1.44-.32*a.crouch,chest(b))&&
      (enemy||isVersus()||!instinct.hush(b)&&squadSafeShot(a,b))){
      if(!enemy)hearShot(a);
      botShot(a,b);
    }
  }else if(ghost&&score>ghost.from&&a.cooldown<=0&&Math.abs(wrap(angle(a,ghost)-a.yaw))<.12&&
    (enemy||isVersus()||squadSafeShot(a,ghost))){
    if(!enemy)hearShot(a);
    botShot(a,ghost);
  }
}
function nextObjective(){
  if(atSea())return coast.flying()||coast.secure?null:rescue.select(player);
  if(mode!==RESCUE)return null;
  const p=player;
  if(level===3)return rescue.select(p);
  if(remaining||level===3&&rescued<2)return null;
  if(level===4){
    if(canBoard(p))return exit;
  }
  return null;
}
// Interpolate motion between fixed physics ticks. Mouse look and the shot
// ray still use the latest orientation, even when the refresh rate changes.
function rememberPose(a){
  a.previousY=a.y||0;a.previousX=a.x;a.previousZ=a.z;a.previousYaw=a.yaw;a.previousPhase=a.phase;
}
function update(dt){
  breakables.update(dt);wardDoors.step(dt);arrows.step(dt);
  rememberPose(player);
  for(const a of actors)if(a.active)rememberPose(a);
  if(lan.guest){lan.clientStep(dt);return}
  if(evacuation>0){flight.tick(dt);return}
  score+=dt;elapsed+=dt;
  if(atSea())coast.step(dt);
  if(onPass())battle.convoy.accident();
  logbook.track();
  if(mode===RESCUE){
    if(!practice&&score>=.55&&score-dt<.55)transmit('start',true);
    if(score>=LIMIT-60&&score-dt<LIMIT-60){transmit('minute',true);showNote('REINFORCEMENTS  /  60 SECONDS')}
    if(score>=LIMIT)return finish(false,'Reinforcements overran the building before extraction.');
  }
  if(player.hp)updatePlayer(dt);
  else lan.downStep(dt);
  fpv.step(dt);
  if(!matchRunning())return;
  for(const a of actors){
    updateAgent(a,dt);
    if(!matchRunning())return;
  }
  if(isAshline())outdoors.sense(dt);
  instinct.glow();
  advanceRounds(dt);
  if(!matchRunning())return;
  if(mode!==RESCUE){
    battle.step(dt);
    noteTime-=dt;uiTime-=dt;return;
  }
  if(level===4&&!remaining)landing=Math.min(1,landing+dt/8.3);
  if(level===4&&landing>.55){
    if(!player.drone)flight.clearPad(player,1.98);
    for(const a of actors)if(a.active&&a.hp&&!a.drone)flight.clearPad(a,1.92);
  }
  if(remaining&&!player.mag&&!player.reserve&&!player.stowed.mag&&!player.stowed.reserve&&!player.drone&&!fpv.ready(player)&&allies.every(a=>!a.hp)&&!rounds.some(r=>r.arrow&&r.life>0))
    return finish(false,'Out of ammunition with no surviving squadmates.');
  if(player.hp)interact(dt);
  noteTime-=dt;uiTime-=dt;
}
function canBoard(a){
  return level===4&&!remaining&&landing>=1&&dist(a,exit)<4.3&&civilians.every(c=>dist(c,exit)<6.5);
}
function boardTeam(sharedLift){
  player.draw=0;player.heldAt=-1;
  fpv.clear(false);
  if(downTime>=0){
    downTime=-1;deathAudio(-1);lan.resetWatch();
  }
  if(!onPass()){radio();transmit('board',true)}
  flight.begin(sharedLift);
}
function freeHostage(a){
  a.bound=false;a.releaseProgress=0;rescued++;
  if(!atSea()&&rescued===2&&!remaining)transmit('secure',true);
  showNote((atSea()?'CREW FREE  /  ':'HOSTAGE RELEASED  /  ')+rescued+' OF '+civilians.length);
}
function interact(dt){
  if(player.drone)return;
  const next=nextObjective();
  if(next!==task){task=next;hold=0}
  if(task&&!player.swap&&isHeld('interact')&&player.reload<0&&player.inspect<0&&!player.heal&&(!leftDown||bearingBow(player))){
    hold=task===exit?hold+dt/1.18:rescue.progress;
    if(hold>=1){
      hold=0;
      if(task!==exit){
        rescue.complete();
        strapSound(.69,-.15);
        if(lan.guest)lan.doAction(2,task.i);else freeHostage(task);
      }else if(level===4){
        if(lan.guest)lan.doAction(3);else boardTeam();
      }
      task=null;
    }
  }else hold=0;
}
function showNote(text,duration=2.3){
  $('hint').textContent=text;noteTime=duration;
}
// Don't replace the text nodes of unchanged readouts on every HUD tick.
function readout(id,value){
  const node=$(id);
  if(node.textContent!==value)node.textContent=value;
}
let statusOpen=false;
function hud(){
  const p=player,roof=level===4;
  const objective=remaining?'CLEAR FLOOR  /  '+remaining+' HOSTILE'+(remaining===1?'':'S'):
    level===3&&rescued<2?'FREE HOSTAGES  /  '+rescued+' OF 2':roof?(landing<1?'HELICOPTER  /  '+Math.ceil((1-landing)*8.3)+' SEC':'ESCORT HOSTAGES TO HELICOPTER'):p.stair?'CLIMB THE STAIRS':'MOVE TO STAIRS  /  '+Math.ceil(dist(p,exit))+' M';
  const status=statusOpen=isHeld('status');
  const time=timeLeft();
  readout('stamp-clock',footageDate(localTimes()[afterDark.value].seconds+score));
  readout('clock',formatScore(Math.max(0,Math.ceil(time))));$('clock').style.color=time<(mode===DUEL?25:60)?'#ff4436':'';
  if(mode===RESCUE){
    readout('location',(practice?'PRACTICE  /  ':'')+(roof?'':('0'+(level+1)+'  /  '))+names[level]);
    readout('objective',objective);
  }
  $('hint').style.opacity=+(noteTime>0);
  $('hud').classList.toggle('details',status);
  $('hud').classList.toggle('secure',!!coast.secure);
  const ammo=ammoDisplay(p,status);
  windBar(p);
  readout('ammo',fpv.enabled(mode)&&!(mode===DEAD_DROP&&battle.drop.carrying)&&p.hp&&!battle.convoy.riding()&&!coast.flying()&&!p.ashore?(ammo?ammo+'   ·   ':'')+'[4]  FPV ×'+fpv.left(p):ammo);
  $('action').classList.toggle('treating',p.heal>0);
  readout('prompt',p.heal?'DRESSING WOUND':task===exit?'HOLD E  /  BOARD HELICOPTER':
    task?(rescue.latched?'RELEASE E':atSea()?'HOLD E  /  FREE CREW':'HOLD E  /  FREE HOSTAGE'):status?'':suppression.hint(p));
  $('hold').style.width=100*(p.heal?p.heal/2.15:hold)+'%';
  $('status').style.display=status?'block':'none';
  if(mode!==RESCUE)battle.hud(status);
  else if(status){
    lan.status();
    $('stats').textContent='HEALTH '+p.hp+'   /   DRESSINGS '+p.med+'   /   SQUAD '+allies.filter(a=>a.hp>0).length+'  '+(order?'HOLD':'FOLLOW');
    let to=exit,what=roof?'HELICOPTER':'STAIRS';
    if(remaining){
      to=foes.filter(a=>a.active&&a.hp).sort((a,b)=>dist(a,p)-dist(b,p))[0];what='SWEEP';
    }else if(level===3&&rescued<2){to=civilians.find(c=>c.bound);what='HOSTAGE'}
    const path=plan.route(p,to),stair=stairGuide(p);
    const way=stair||path.find(w=>dist(w,p)>.6)||to;
    if(stair)what='STAIRS';
    const bearing=wrap(p.yaw-angle(p,way));
    const clock=(Math.round(bearing*6/Math.PI)+12)%12||12;
    $('route').textContent=what+'  /  '+clock+" O'CLOCK  /  "+Math.ceil(dist(way,p))+' M TO NEXT TURN';
  }
  uiTime=.095;
}
// Probe the relaxed carry without stride or breathing. Measuring the tucked
// pose would make the weapon pump in and out while standing in a stack.
function friendlyTuck(p,dx,dz,pitch,alpha){
  const ox=mix(p.previousX,p.x,alpha)+p.peekX,oz=mix(p.previousZ,p.z,alpha)+p.peekZ;
  const oy=mix(p.previousY,p.y,alpha)+1.39-.48*p.crouch-.102*p.lean**2-p.fold;
  // Unobstructed muzzle depths in metres, measured in the weapon rig.
  const reach=activeSpec(p).length*Math.cos(pitch),slope=Math.tan(pitch),margin=.47;
  // Start drawing in a fraction of a stride before contact.
  const lead=clamp((dx*p.vx+dz*p.vz)*.05,0,.16);
  let target=0;
  for(const a of actors){
    if(a.kind==='enemy'||!a.active||a.hp<=0||onApproach(a))continue;
    const x=mix(a.previousX,a.x,alpha)-ox,z=mix(a.previousZ,a.z,alpha)-oz;
    const forward=x*dx+z*dz;
    if(forward<=0||forward>reach+lead+margin)continue;
    const side=z*dx-x*dz-(p.weapon?.055:-.035);
    if(Math.abs(side)>margin)continue;
    // Give the shoulders and head a soft margin. Above a kneeling person
    // or across two flights of stairs the muzzle can already be clear.
    const h=oy+Math.min(forward,reach)*slope,y=mix(a.previousY,a.y,alpha);
    const contact=clamp(h,y+.37,y+(a.bound?1.1:1.62-.32*a.crouch));
    const miss=Math.hypot(side,Math.max(0,forward-reach-lead),h-contact);
    const amount=(1-smoothStep(miss,.155,margin))*smoothStep(forward,0,.28);
    // A shoulder behind a wall or an observation pane adds no movement.
    if(amount>target&&plan.trace(ox,oy,oz,x,contact-oy,z,1,.06,true,true)===1)target=amount;
  }
  return target*(p.weapon?1:.8);
}
function fallContact(x,y,z,gun,speed){
  if(state!=='playing'||evacuation||!player)return;
  const distance=(x-camera.position.x)**2+(z-camera.position.z)**2;
  if(distance>21**2)return;
  const weight=clamp(speed/4.2,.23,1.2);
  landingSound(x,y,z,gun,weight);
  if(distance>15**2||Math.abs(y)>.13)return;
  if(isAshline())fieldEffects?.land(x,z,gun,weight);
  else if(map.floors[0].wetness)fieldEffects?.splash(x,z,weight*(gun?.68:1.56));
  else if(!gun)weather?.disturb(x,y,z);
}
const viewVolume=new THREE.Frustum(),viewProjection=new THREE.Matrix4(),bodyBounds=new THREE.Sphere();
function draw(dt,alpha=1){
  if(state!=='playing')return;
  const watching=lan.watching,p=watching?lan.spectate(dt):player;
  // A high-refresh draw can fall between ticks. Preview unconsumed look
  // without integrating movement, recoil or weapon sway twice.
  const speed=downTime<0&&!evacuation?lookScale(p):0;
  const yaw=p.yaw-pendingX*speed,pitch=pendingY?clamp(p.pitch-pendingY*speed,-1.36,1.36):p.pitch;
  cameraPose(p,alpha,yaw,pitch);
  if(level===3&&mode===RESCUE||atSea())rescue.view(p);
  const falling=downTime>=0&&!watching;
  let fade=falling?fallCamera():Math.max(0,1-score*2.8);
  const fall=falling?smoothStep(downTime,.06,.65):0;
  const bracing=p.mantle?.hand;
  const dip=p.climb*(bracing?.052:.34)+fall+smoothStep(evacuation,.02,.56)*1.62;
  weaponCam.rotation.set(dip*.88,-dip*.18,dip*.49-.069*p.lean+.19*p.rollPunch,'YXZ');
  weaponCam.position.y=dip*.17+(p.land*.24+p.heave*.084)*(1-smoothStep(p.ads,.45,.94));
  if(!watching)leadView(p,yaw-p.yaw,pitch-p.pitch);
  if(downTime>=.67)weapons.visible=watching;
  const gunSpec=activeSpec(p);
  lensMask.fit();
  fpv.view(p,dt,alpha);
  const airborne=fpv.flying(p.drone);
  const zoom=airborne?widenFov((fpv.chase?67:82)+7*fpv.haste(p.drone)):
    widenFov(mix(68,gunSpec.fov,p.ads)+1.6*p.sprint+.78*p.kick-6.5*(p.jolt||0)*prefs.motion);
  if(camera.fov!==zoom){camera.fov=zoom;camera.updateProjectionMatrix()}
  if(atSea())coast.draw(dt,alpha,p);
  if(onPass()){
    battle.convoy.cameraRide(p);
    bird.root.visible=landing>0;
  }
  if(level===4||onPass()&&landing>0)fade=Math.max(fade,flight.draw(dt,alpha));
  incident.update(p,dt);
  lens.tick.value=score+evacuation;lens.flash.value=p.kick*p.kick*(isSuppressed(p)?.12:1)+.86*flight.flash;
  lens.night.value=damp(lens.night.value,airborne?p.drone.nv*(fpv.chase?.74:1):+p.nv,17,dt);
  lens.strain.value=clamp(p.hit+Math.max(0,1-p.hp/100)*.37,0,1);
  // Project the angular motion over a short shutter interval. The effect
  // softens the outer field during turns, never the sight or its dot.
  const blur=prefs.motion*(1-.79*p.ads);
  lens.shutter.value.set(
    clamp(-.93*p.swayX+p.rollKick*22,-3.4,3.4)*blur,
    clamp(.93*p.swayY+p.kick*(isSuppressed(p)?.93:2.53)+p.land*16+p.heave*11,-3.4,3.4)*blur,
    prefs.optics*(1-.37*p.ads)
  );
  // An interrupted inspection takes a quarter second to come back from the
  // close lens. Keep the returning hands and the projection in phase.
  const inspect=p.inspectFov=p.inspect<0?Math.max(0,p.inspectFov-dt/CHECK_RETURN):
    Math.min(1,p.inspect*5,(1-p.inspect)*5);
  const fov=p.drone?zoom:widenFov(66-(p.weapon||bearingBow(p)?15:21)*smoothStep(p.ads,.24,1)+inspect*(p.knife?0:1)*clamp(9+(1.78-camera.aspect)*25,7,39));
  // Once the gun is slung, the hand wraps behind a wrist in the main
  // scene. Use the room's depth range to let the cuff hide the fingers.
  const contact=(rescue.focus>.46||bracing&&p.climb>.54)&&downTime<0,near=contact?camera.near:.012;
  lens.nearFocus.value=contact||!weapons.visible?0:
    (1-smoothStep(p.ads,.18,.79))*(1-.89*inspect)*(.86+.1*p.sprint+.18*p.kick);
  if(fov!==weaponCam.fov||weaponCam.near!==near){
    weaponCam.fov=fov;weaponCam.near=near;weaponCam.far=contact?camera.far:4;
    weaponCam.updateProjectionMatrix();
  }
  // Pull the stock in as the chest approaches cover. Releasing the
  // obstruction blends back to the normal two-handed position.
  const ox=p.x+p.peekX,oy=p.y+1.3-p.crouch*.45,oz=p.z+p.peekZ;
  const dx=-Math.sin(yaw),dz=-Math.cos(yaw);
  const range=plan.shot(ox,oy,oz,dx,pitch,dz,1);
  // The fore-end has width. Keep it close while the camera slips
  // through a gap at the seam or passes an observation window.
  const gap=wardDoors.trace(ox,oy,oz,dx,pitch,dz,range,.117);
  const drawIn=p.time<p.pressUntil?1:clamp((gunSpec.length+(p.weapon?.33:.15)-gap)*1.93,0,1);
  p.near=damp(p.near||0,drawIn,drawIn>p.near?17:13,dt);
  // A critically damped response softens a quick turn across a shoulder.
  // Keep the independent, faster response to walls and doors.
  if(!watching){
    const tuck=downTime<0&&!evacuation?friendlyTuck(p,dx,dz,pitch,alpha):0;
    const error=(p.friendlyTuck||0)-tuck,v=p.tuckSpeed||0;
    const rate=20,decay=Math.exp(-rate*dt),step=(v+rate*error)*dt;
    p.friendlyTuck=tuck+(error+step)*decay;
    p.tuckSpeed=(v-rate*step)*decay;
  }
  if(weapons.visible)rifle.update(dt,p);
  // Skip posing the skeleton, props and gear together when the entire body
  // (including the outstretched weapon or the fallen pose) is out of view.
  camera.updateMatrixWorld();
  fpv.world();operator.update(p,dt,alpha);wardDoors.sync();
  viewVolume.setFromProjectionMatrix(viewProjection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
  if(atSea())coast.crop(viewVolume);
  for(const a of actors)if(a.active){
    const root=a.model.root;
    // Include the shadow footprint so a boot passing the edge of the
    // screen does not make the projected silhouette disappear.
    bodyBounds.center.set(a.x-.53,a.y+.77,a.z-.44);bodyBounds.radius=a.hp?2.15:2.48;
    const near=airborne||evacuation>0?dist(camera.position,a)<.325&&Math.abs(camera.position.y-a.y-1.1)<1.07:overlapsCamera(a,p);
    const riding=coast.riding(a);
    if(coast.inbound()&&a.hp){
      bodyBounds.center.set(a.x-.22*Math.sin(a.yaw),a.y+.98-.24*a.crouch,a.z-.22*Math.cos(a.yaw));
      bodyBounds.radius=1.16;
    }
    root.visible=!(flight.rubble&&!a.hp)&&!(atSea()&&coast.air.driving(a))&&!onApproach(a)&&!near&&!(watching&&!airborne&&lan.observing(a))&&(riding||viewVolume.intersectsSphere(bodyBounds))
      &&(evacuation>0||(isAshline()||inArena())&&(camera.position.y>2.2||a.y>1)||!(atSea()?coast.hidden(camera.position,a):plan.hidden(camera.position,a)));
    root.matrixWorldAutoUpdate=root.visible;
    // Keep a fresh fall advancing even if it happens just outside the view.
    // Turning back must never run several seconds of physics in one frame.
    const audible=a.hp&&!a.bound&&!onApproach(a)&&!evacuation&&downTime<0&&dist(player,a)<11;
    if(root.visible||!a.hp&&!a.model.settled||audible){
      root.position.set(mix(a.previousX,a.x,alpha),mix(a.previousY,a.y,alpha),mix(a.previousZ,a.z,alpha));
      root.rotation.y=mix(a.previousYaw,a.yaw,alpha);
      if(riding)coast.mount(root,a);
      else if(atSea()&&a.kind!=='enemy')root.rotation.x=root.rotation.z=0;
      if(a.kind==='enemy'){
        // Straight up off his back, all in one piece.
        const u=a.hp&&a.riseTime>0?clamp(a.riseTime/stalkers.getUp,0,1):0;
        root.rotation.order='YXZ';root.rotation.x=1.42*u*u*(3-2*u);root.position.y+=.13*u;
      }
      if(root.visible||!a.hp)a.model.update(dt,a);
      else a.model.footing(dt,a);
    }
  }
  arrows.draw();
  // Both wrists have now been posed for this frame.
  if(weapons.visible)rifle.assist(dt);
  effects(dt);updateFlashLight();ejected.update(dt);weather.update(dt);
  if(isAshline())outdoors.update(dt);
  else if(inArena())arenas.update(dt);
  fieldEffects.step(dt);suppression.draw();
  contactCue.draw(dt);
  if(mode!==RESCUE)battle.draw(p);
  const wound=lens.wound.value;
  wound.z=watching?0:clamp(p.hit*1.75+(p.hp<40?.39+.08*Math.sin(score*5):0),0,1);
  if(!watching&&p.hit>.05){
    const side=p.yaw-p.attackYaw;
    wound.x=.5-.32*Math.sin(side);wound.y=.5-.32*Math.cos(side);
  }
  if(falling)wound.z*=1-smoothStep(downTime,.08,.55);
  // Whoever comes back wears a clean camera.
  if(watching||p.hp>0&&!worn)lens.blood.value=0;
  worn=p.hp>0;
  lens.blood.value=Math.max(0,lens.blood.value-dt*(.07+.1*lens.blood.value));
  $('fade').style.opacity=fade;
  if(uiTime<=0||isHeld('status')!==statusOpen)hud();
  if(lan.live)lan.markFriends();
}
