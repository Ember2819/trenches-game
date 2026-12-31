// Run in the release scope. Start through the key binding and hand back
// to the ordinary player controller after every kind of link loss.
window.checkDrone=()=>{
  const save={...selection},muted=_muted,seed=_seed,dark=afterDark.value,out={};
  const assert=(ok,message)=>{if(!ok)throw Error('FPV / '+message+' '+JSON.stringify(out))};
  const tick=(n=1)=>{
    for(let i=0;i<n;i++){
      score+=STEP;rememberPose(player);updatePlayer(STEP);fpv.step(STEP);
      _stepPressed.clear();_stepClicks.clear();
    }
  };
  const key=k=>{_stepPressed.add(k);tick()};
  function start(n=BREAKTHROUGH,site=ASHLINE){
    releaseButtons();_seed=15;chooseOperation(n,site);selection.bots=false;reset();state='playing';
    score=2.3;
    for(const a of actors){a.active=false;a.hp=0;a.model.root.visible=false}
    if(site===ASHLINE)Object.assign(player,{x:0,y:0,z:17,yaw:0,pitch:-.1,ground:true});
    rememberPose(player);mountCamera(player);
  }
  function takeoff(button='Digit4'){
    key(button);
    assert(player.drone,'no case at '+[player.x,player.y,player.z,player.ground,player.reload,$('hint').textContent]);
    const d=player.drone;
    tick(156);draw(.02);
    assert(!fpv.active&&rifle.droneKit.root.visible&&player.crouch>.9,'did not kneel');
    tick(222);draw(.04);
    assert(d.y>d.base+.12&&!fpv.active,'rotors never left cradle');
    tick(99);draw(.04);
    assert(fpv.active&&d.controller.visible&&!weapons.visible&&!$('fpv').hidden,'no feed');
    checkCamera(d);
    return d;
  }
  function checkCamera(d){
    const {x,y,z}=camera.position,r=Math.hypot(x-d.x,y-d.y,z-d.z);
    assert(fpv.chase?r<1&&!lens.radio.value:r<.02&&lens.radio.value>0,'camera or noise '+r);
    if(fpv.chase&&d.arm>.26){
      const quad=scene.getObjectByName('Kite'),centre=quad.getWorldPosition(new THREE.Vector3());
      assert(quad.visible&&quad.parent.visible&&centre.distanceTo(d)<.01,'quad out of position '+centre.toArray());
      centre.project(camera);
      assert(Math.abs(centre.x)<.8&&Math.abs(centre.y)<.8&&centre.z<1,'quad out of frame');
    }
    assert(plan.shot(d.x,d.y,d.z,x-d.x,y-d.y,z-d.z,1)===1,'camera through cover '+[x,y,z]);
    for(const k of [-1,1])for(const axis of ['x','y','z']){
      assert(plan.shot(x,y,z,axis==='x'?k:0,axis==='y'?k:0,axis==='z'?k:0,.038)===.038,'lens clipping '+[x,y,z,axis,k,d.x,d.y,d.z,d.yaw,d.arm,fpv.chase]);
    }
  }
  function done(count=0){
    draw(.04);
    assert(!player.drone&&fpv.left(player)===count&&fpv.ready(player)===!!count&&weapons.visible&&$('fpv').hidden,'no recovery');
    assert(!scene.getObjectByName('FPV kit')?.visible&&!rifle.droneKit.root.visible,'abandoned equipment');
  }
  function rival(i,x,z){
    const a=foes[i];
    Object.assign(a,agentDefaults(),{x,z,hp:100,active:true,think:9});
    rememberPose(a);a.model.resetPose(a);return a;
  }
  try{
    _muted=true;_inStep=true;
    setDeployment(false);selection.secondary=CASES;
    assert(ladder.length===primaries.length+sidearms.length&&!sidearms[CASES],'case in gun ladder');
    for(const n of [ALONE,GUN_RUN,DUEL,BOWS]){
      start(n);
      assert(!fpv.enabled(n)&&!fpv.request()&&player.secondary!==CASES,'equipment in issued mode');
      if(n===ALONE){
        key('Digit2');tick(150);
        assert(player.weapon===1&&player.mag===sidearm.capacity,'no fallback pistol');
      }
    }
    setDeployment(false);selection.secondary=0;
    assert(fpv.chase,'chase is not default');
    start();player.ground=false;key('Digit4');assert(!player.drone&&fpv.ready(player),'airborne launch');
    player.ground=true;
    let d=takeoff(),at=d.z;
    assert(d.arm>.5&&scene.getObjectByName('Kite').visible,'missing chase quad');
    key('x');draw(.04);checkCamera(d);
    assert(!fpv.chase&&!saved.get('chase',true)&&!scene.getObjectByName('Kite').visible,'FPV switch');
    _held.set('KeyW','w');_held.set('Space','Space');lookX=41;lookY=-29;tick(45);
    assert(d.z<at-.29&&d.y>d.base+1.57&&d.yaw<-.05&&d.tilt<-.2&&d.battery<50,'no thrust, pitch or draw');
    const coast=d.z;releaseButtons();tick(16);
    assert(d.z<coast-.14&&player.z===17,'no inertia or moved pilot');
    out.travel=+(at-d.z).toFixed(2);
    tick(73);const hover=[d.x,d.y,d.z];tick(240);
    assert(Math.hypot(d.x-hover[0],d.y-hover[1],d.z-hover[2])<.002&&coast-d.z<.62,'drift');
    key('Digit4');done(1);tick(66);d=takeoff();
    assert(!fpv.chase,'view forgotten');
    key('x');draw(.04);checkCamera(d);
    let n=0;
    while(player.drone&&n<6200){tick();n++}
    assert(n>5900&&n<6000&&player.hp===100,'battery '+n);done(1);out.battery=n;
    tick(60);d=takeoff();
    // Hold the sticks hard into a sandbag, along the sap and down into the boards.
    Object.assign(d,{z:13.5,y:.95});
    const wall=plan.shot(d.x,d.y,d.z,1,0,0,2);
    _held.set('KeyD','d');tick(90);
    assert(player.drone&&d.x>0&&d.x<wall&&d.tap>0&&!fpv.blast,'wall bump '+[d.x,d.tap,wall]);
    const z=d.z;_held.set('KeyW','w');tick(40);
    assert(player.drone&&d.z<z-.45,'did not slide '+[z-d.z,d.x,d.y,d.z,d.wall,d.t-d.tap]);
    releaseButtons();_held.set('KeyC','c');tick(125);
    assert(player.drone&&plan.shot(d.x,d.y,d.z,0,-1,0,.2)<.2&&d.y>0&&!fpv.blast,'floor bump '+[d.x,d.y,d.z]);
    releaseButtons();tick(80);
    for(let j=0;j<2;j++){
      for(let i=0;i<24;i++){d.yaw=i*Math.PI/12;draw(.016);checkCamera(d)}
      key('x');
    }
    Object.assign(d,{x:0,y:1.12,z:0,yaw:0});
    _held.set('Space','Space');tick(120);releaseButtons();
    assert(player.drone&&d.y<2.25&&!fpv.blast,'ceiling bump');
    draw(.03);checkCamera(d);
    key('Digit4');done(1);
    start();Object.assign(player,{x:16.45,z:14.7,crouch:1,duck:true});rememberPose(player);
    d=takeoff();draw(.02);checkCamera(d);
    assert(d.y<1.3&&d.y>.65&&d.y-d.base>.5,'low launch');
    key('Digit4');done(1);
    start();d=takeoff();
    const a=rival(0,0,12.7);
    d.y=2.03;
    for(let i=0;i<121;i++){score+=STEP;updateAgent(a,STEP)}
    assert(a.hunt?.seen&&a.pitch>0&&Math.hypot(a.x,a.z-12.7)>.17,'defender ignored motors');
    // They back off without wasting a round, and no round can bring it down.
    assert(a.rounds===24&&a.aim<.05,'shot at the drone '+[a.rounds,a.aim]);
    for(const [x,y] of [[0,0],[.05,0],[0,-.05],[-.04,.03]]){
      const shot=launch(a,d.x+x,d.y+y,d.z-.7,0,0,1,450,35);fly(shot,1.5);
    }
    const shaft=launchKit(a,d.x,d.y,d.z-.7,0,0,1,BOW);fly(shaft,1.5);
    assert(player.drone===d&&!fpv.blast&&player.hp===100,'shot down');
    // A person in the open still comes first.
    Object.assign(a,{x:0,z:9.7,target:player,remember:9,hunt:null});a.think=9;
    for(let i=0;i<40;i++){score+=STEP;fpv.react(a,STEP)}
    assert(!fpv.react(a,STEP),'forgot the man in front of him');
    // Flat out along the sap.
    a.active=false;a.hp=0;Object.assign(d,{x:0,z:16.4,y:1.35,yaw:0,pitch:0,vx:0,vy:0,vz:0});
    _held.set('KeyW','w');let top=0;
    for(let i=0;i<110&&player.drone;i++){tick();top=Math.max(top,Math.hypot(d.vx,d.vz))}
    releaseButtons();
    assert(player.drone&&top>7.4&&top<9,'speed '+top);out.top=+top.toFixed(1);
    key('Digit4');done(1);
    start();d=takeoff();
    const by=rival(0,0,11.85),middle=rival(1,0,9.55),behind=rival(2,2.6,9.9),far=rival(3,-4,9.75);
    Object.assign(d,{x:0,z:12.4,y:.21});_stepClicks.add(0);tick();
    out.blast=[by,middle,behind,far].map(b=>b.hp);
    assert(!by.hp&&middle.hp>0&&middle.hp<100&&behind.hp===100&&far.hp===100,'blast falloff or penetration');
    assert(fpv.blast&&by.impactZ<0,'blast origin');done();
    start();d=takeoff();Object.assign(d,{z:12.5,y:.4,vy:-2});
    const boots=rival(0,0,11.34);
    _held.set('KeyC','c');tick(48);releaseButtons();
    assert(fpv.blast&&fpv.blast.y<.3&&!boots.hp,'no contact near feet');done();
    start();d=takeoff();Object.assign(d,{z:12.5,y:1.2});
    const direct=rival(0,0,12.4);tick();
    assert(fpv.blast&&!direct.hp,'body collision');done();
    start();d=takeoff();Object.assign(d,{z:13.4,y:1.3,pitch:-.94});
    _held.set('KeyW','w');tick(84);releaseButtons();
    assert(fpv.blast&&fpv.blast.y<.3,'fast dive');done();
    selection.secondary=CASES;
    start(HOLDOUT);
    assert(player.secondary===CASES&&!player.stowed.mag&&!player.stowed.reserve,'pistol in pack');
    assert(emptyHint(player).includes('KNIFE')&&!ammoDisplay(player,true).includes('M17'),'pistol hint');
    for(let i=4;i;i--){
      hud();assert($('ammo').textContent.includes('×'+i),'case HUD');
      d=takeoff(i===4?'Digit2':'Digit4');
      assert(!player.weapon&&$('fpv-signal').textContent.includes('CASES '+(i-1)),'in-flight count');
      Object.assign(d,{z:10.8});_stepClicks.add(0);tick();done(i-1);tick(66);
    }
    key('Digit2');assert(!player.drone&&!player.weapon&&!player.swap,'fifth case or gun');
    // Start a wave, then clear it to exercise the actual reserve refill.
    battle.step(STEP);remaining=0;battle.step(STEP);hud();
    assert(fpv.left(player)===4&&!player.stowed.reserve&&$('ammo').textContent.includes('×4'),'supply');
    out.cases=4;
    start();player.usedCases=2;
    Object.assign(allies[0],agentDefaults(),{active:true,hp:88,x:0,z:12.3});
    wound(player,300,rival(0,0,10));lan.downStep(2);
    _stepPressed.add('Space');lan.downStep(STEP);releaseButtons();
    assert(player.hp===88&&player.secondary===CASES&&fpv.left(player)===2&&!player.stowed.mag,'bot takeover');
    selection.secondary=0;
    start();d=takeoff();d.z=12.1;draw(.03);
    wound(player,300,rival(0,0,10));
    assert(!player.hp&&!player.drone&&downTime>=0&&Math.abs(deathPose.z-17)<.2,'fell from aircraft');
    start(CROSSFIRE);takeoff();wound(player,300,allies[0]);score+=2.5;battle.step(STEP);
    assert(player.hp&&player.lifeId===1&&fpv.ready(player),'no issue on respawn');
    start(RESCUE,DISTRICT);takeoff();
    assert(player.drone&&fpv.active&&plan.shot(0,1,22,0,-1,0,2)<1.01,'asphalt support');
    // A genuine interior deployment, from one of the static post positions.
    start(RESCUE,DISTRICT);setDeployment(true);
    for(const [x,z] of map.floors[0].posts.flat()){
      Object.assign(player,{x,z,yaw:0});rememberPose(player);mountCamera(player);
      if(fpv.request())break;
    }
    assert(player.drone,'no indoor launch');
    tick(480);draw(.08);
    assert(fpv.active&&player.drone.nv&&lens.night.value>.4,'night feed indoors');
    key('n');assert(!player.drone.nv,'night switch');
    setDeployment(false);
    start(HOLDOUT);
    assert(!player.drone&&!lens.radio.value&&weapons.visible&&$('fpv').hidden&&fpv.ready(player)&&!fpv.blast,'round cleanup');
    key('Digit4');tick(73);key('Digit4');done(1);
    out.cleared=true;return out;
  }finally{
    fpv.clear(false);releaseButtons();_inStep=false;Object.assign(selection,save);_seed=seed;_muted=muted;afterDark.value=dark;
  }
};
