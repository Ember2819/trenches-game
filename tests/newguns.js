window.checkNewguns=()=>{
  const muted=_muted,seed=_seed;
  const check=(ok,label)=>{if(!ok)throw Error('arsenal / '+label)};
  const V=THREE.Vector3;
  // Single shells: count them in, stop early for the trigger, and run the
  // action once after an empty reload.
  function checkTube(spec){
    const run=(limit=2000)=>{let n=0;while(player.reload>=0&&n++<limit)reloadStep(player,STEP);return n*STEP};
    rightDown=false;player.cooldown=0;player.mag=spec.capacity-2;const spare=player.reserve;
    reload();const two=run();
    check(player.mag===spec.capacity&&player.reserve===spare-2,'two shells');
    player.mag=0;reload();check(player.empty,'dry tube');
    while(!player.mag)reloadStep(player,STEP);
    player.feedStop=true;const rest=run();
    check(player.mag===1&&player.reload<0&&!player.empty&&rest>TUBE.rack&&rest<1.2,'interrupted reload');
    player.mag=0;player.reserve=2;reload();run();
    check(player.mag===2&&!player.reserve,'last shells');
    check(two>1.8&&two<2.4,'reload time '+two);
  }
  let worst=0;
  _muted=true;_inStep=true;
  try{
    for(const id of [3,4,5,6,7]){
      reset();state='playing';
      equipPlayer(player,id,1);player.time=score=2;player.ads=1;
      rightDown=true;rememberPose(player);
      const spec=activeSpec(player),root=weapons.getObjectByName(spec.title);
      for(let i=0;i<28;i++)draw(.024,1);
      check(root?.visible,spec.name+' visibility');
      const lens=root.getObjectByName('Coated lens'),bolt=root.getObjectByName('Rifle action');
      const center=lens.getWorldPosition(new V()).project(weaponCam);
      worst=Math.max(worst,Math.hypot(center.x,center.y));
      check(worst<.001&&lens.material.uniforms.brightness.value>.99,'sight zero');
      shoot();
      check(shots===1&&player.mag===spec.capacity-1&&player.recoilSpeed>0,'one shot');
      check(rounds.filter(r=>r.life>0).length===(spec.pellets||1),'projectiles');
      const pool=scene.getObjectByName(spec.pellets?'Spent shells':id===5?'Spent pistol cases':'Spent rifle cases');
      let travel=0;
      // The pump and the bolt are worked by hand and take longer to come home.
      for(let i=0;i<Math.max(23,Math.ceil(spec.interval/STEP));i++){
        player.time=score+=STEP;recoilStep(player,STEP);draw(STEP,1);
        travel=Math.max(travel,bolt.position.z);
      }
      check(pool.count===1&&travel>(id===5?40:68)&&bolt.position.z===0&&!bolt.rotation.z,'cycle and ejection '+id);
      if(spec.tube){checkTube(spec);continue}
      player.mag=0;rightDown=false;reload();player.fumble=true;
      for(let i=0;i<800&&player.reload>=0;i++)reloadStep(player,STEP);
      check(player.mag===spec.capacity&&player.reserve===(spec.spares-2)*spec.capacity,'dropped magazine');
      stow(player);check(activeSpec(player)===sidearms[1],'pistol');
      stow(player);check(activeSpec(player)===spec&&player.mag===spec.capacity,'return to sling');
    }
    // Confirm the spray remains perpendicular to the bore, even tilted,
    // and that the host charges one accurate shot for several pellets.
    const spec=primaries[4];
    for(const pitch of [-1.5,-.67,0,.48,1.5]){
      for(const r of rounds)r.life=0;
      const a=launchKit(player,0,1,22,.6*Math.cos(pitch),Math.sin(pitch),-.8*Math.cos(pitch),spec);
      for(const b of rounds)if(b.life>0){
        const cos=a.dx*b.dx+a.dy*b.dy+a.dz*b.dz;
        check(cos>.9992&&(a===b||cos<.99999)&&b.volley===a.volley,'spread');
      }
    }
    reset();state='playing';equipPlayer(player,4);
    const a=foes[1],root=a.model.root;
    for(const other of actors)other.active=other===a;
    Object.assign(a,{x:0,y:0,z:22,hp:90,crouch:0,yaw:0,safeUntil:0,aim:1});
    Object.assign(player,{x:-2.6,y:0,z:22});
    root.position.set(0,0,22);root.rotation.y=0;
    a.model.resetPose(a);a.model.update(1/60,a);
    const head=root.getObjectByName('Head').getWorldPosition(new V());
    launchKit(player,-2.6,head.y-.23,head.z,1,0,0,spec);
    for(let i=0;i<5;i++)advanceRounds(STEP);
    check(!a.hp&&hits===1&&kills===1,'one spread, one registered hit '+[a.hp,hits,kills]);
    return {worst,capacity:spec.capacity,pellets:spec.pellets,hits,kills};
  }finally{
    rightDown=false;reset();state='over';_muted=muted;_inStep=false;_seed=seed;
  }
};
