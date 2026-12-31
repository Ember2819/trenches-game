// Compound bows. The string has to do what the button does, an arrow has to land
// where the pin was, stay there, and be the only thing anybody dies of.
window.checkBow=()=>{
  const seed=_seed,muted=_muted,before={...selection},dark=afterDark.value,prior=state;
  const check=(ok,why)=>{if(!ok)throw Error('Bows / '+why)};
  const S=arrows.states,flying=()=>arrows.all.filter(a=>a.state===S.FLY).length;
  const result={};
  function begin(site,s=811){
    chooseOperation(BOWS,site);_seed=s;releaseButtons();reset();enter(0);state='playing';draw(STEP,1);hud();
  }
  const tick=()=>{score+=STEP;elapsed+=STEP;rememberPose(player);updatePlayer(STEP);for(const r of rounds)if(r.life>0){advanceRounds(STEP);break}arrows.step(STEP);_stepPressed.clear();_stepClicks.clear()};
  const wait=t=>{for(let i=0;i<Math.round(t/STEP);i++)tick()};
  // Draw for a while and let go.
  const shoot=held=>{buttonInput(0,true);wait(held);buttonInput(0,false);tick();return arrows.all.find(a=>a.state===S.FLY)};
  try{
    _muted=_inStep=true;setDeployment(false);
    begin(DISTRICT);
    check(ammoDisplay(player,true).includes('∞ ARROWS')&&archery()&&isVersus()&&[player,...allies].every(a=>primarySpec(a)===BOW),'somebody has a gun');
    check(squad.filter(a=>a.hp>0).length===5&&!foes.some(a=>a.active),'who is playing');
    for(const a of allies){a.active=false;a.hp=0;a.model.root.visible=false}
    // A long, empty stretch of the district with a wall at the end.
    Object.assign(player,{x:-2.6,z:17,yaw:0,pitch:0,safeUntil:0});player.y=floorY(player.x,player.z);score=elapsed=3;rememberPose(player);
    let best=null;
    for(let k=0;k<64;k++){const yaw=k*Math.PI/32,d=plan.shot(player.x,player.y+1.6,player.z,-Math.sin(yaw),0,-Math.cos(yaw),40);if(d>6&&d<22&&(!best||d>best.d))best={yaw,d}}
    check(best,'nowhere to shoot');player.yaw=best.yaw;wait(.5);
    // Letting go too early only lets the string down.
    check(!shoot(.1)&&!(player.shotAt>0)&&player.draw>0,'a twitch let the arrow go');
    wait(.5);check(player.draw===0,'the string stayed back');
    // No reload and no second gun to reach for.
    for(const key of ['Digit2','r','Digit1']){_stepPressed.add(key);tick()}
    wait(.4);check(!player.knife&&!player.weapon&&!(player.reload>0),'something else came out');
    // The knife comes out as usual, and either way of putting it away
    // brings the bow back.
    for(const key of ['Digit1','Digit3']){
      _stepPressed.add('Digit3');tick();wait(1.5);
      check(player.knife&&!player.swap&&!bearingBow(player),'the knife stayed away');
      check(!shoot(.95)&&!player.draw&&player.cutAt>0,'the knife did not cut');wait(1);
      _stepPressed.add(key);tick();wait(1.5);
      check(bearingBow(player)&&!player.swap,'the bow did not come back');
    }
    // Full draw: on the pin, at full speed, with one arrow a second at most.
    rightDown=true;const first=shoot(.95);
    check(first&&first.speed>.98*BOW.velocity,'full draw is slow');
    camera.updateMatrixWorld();
    const eye=camera.position.clone(),dir=new THREE.Vector3(0,0,-1).applyQuaternion(camera.quaternion);
    check(player.draw===0&&player.cooldown>.9,'no pause for the next arrow');
    leftDown=true;wait(.5);check(player.draw===0&&flying()<=1,'the next arrow came too soon');leftDown=false;wait(1.2);
    check([S.STUCK,S.FALL].includes(first.state),'the arrow never landed '+first.state);
    result.off=+first.p.clone().sub(eye).cross(dir).length().toFixed(3);
    check(first.state!==S.STUCK||result.off<.35,'it missed the pin by '+result.off);
    // Half the draw is a slower arrow that does less.
    rightDown=false;const half=shoot(.36);
    check(half&&half.speed>1.2*BOW.slack&&half.speed<.8*BOW.velocity,'half draw');
    check(arrowSpec(1).damage>=100&&arrowSpec(.5).damage<95,'damage does not follow the draw');
    wait(1.4);
    // In the chest at eight metres. It stays in him when he falls.
    const a=allies[0],place=d=>{
      Object.assign(a,{active:true,hp:100,x:player.x-Math.sin(player.yaw)*d,z:player.z-Math.cos(player.yaw)*d,yaw:player.yaw+Math.PI,crouch:0,ready:0,aim:0,phase:0,walk:0,path:[],safeUntil:0});
      a.y=floorY(a.x,a.z);a.model.root.visible=true;rememberPose(a);a.model.resetPose(a);draw(STEP,1);
      const y=(a.y+1.25)-(player.y+1.6);player.pitch=Math.atan2(y,d);wait(.1);
    };
    const reach=Math.min(5,best.d-1);place(reach);shoot(.95);wait(.6);
    check(a.hp<=0,'a full draw left him with '+a.hp);
    check(arrows.all.some(b=>b.state===S.BODY&&b.body===a),'the arrow is not in him');
    check(battle.ranking().find(s=>s.id===0).kills===1,'nobody was credited');
    for(let i=0;i<30;i++){score+=STEP;draw(STEP,1)}
    // Nothing is left over in the next match.
    begin(ASHLINE,55);check(!arrows.all.some(b=>b.state)&&!player.draw,'arrows from the last match');
    // Five of them, by themselves, on both maps.
    for(const [site,night,limit] of [[DISTRICT,false,55],[ASHLINE,true,55]]){
      setDeployment(night);begin(site,site?977:431);
      let loosed=0,seen=new Set(),most=0,drawn=0;
      const old=arrows.loose;arrows.loose=(...q)=>{loosed++;return old(...q)};
      try{for(let i=0;i<limit/STEP&&state==='playing';i++){
        update(STEP);if(i%240===0)draw(STEP,1);most=Math.max(most,flying());drawn=Math.max(drawn,...allies.map(q=>q.draw||0));
        for(const q of allies)check(!q.knife&&!(q.reload>0),'a rival reached for something else');
      }}finally{arrows.loose=old}
      const kills=battle.ranking().reduce((n,s)=>n+s.kills,0);
      result[site?'ashline':'district']={loosed,kills,most};
      check(drawn===1&&loosed>=6,'rivals hardly shoot on '+site+' / '+loosed);
      check(kills>=1&&kills<loosed,'rivals and their arrows '+kills+' / '+loosed);
    }
    // The common draw stop, both string tracks and the release jaws are
    // defined in millimetres. Follow their contacts right through rollover.
    const start=(m,site=DISTRICT)=>{
      chooseOperation(m,site);selection.primary=BOW_SLOT;selection.secondary=0;
      _seed=969;releaseButtons();reset();state='playing';score=elapsed=2;rememberPose(player);
    };
    start(RESCUE);
    check(ammoDisplay(player,true).includes(BOW.capacity+' ARROWS'),'quiver hidden');
    // A wooden door carries the arrow around its hinge, a shot through
    // its window takes the glass out and keeps going.
    let tested=false;
    for(const d of wardDoors.leaves){
      const u=.3*d.w,x=d.x+d.dx*u+.12*d.fx,z=d.z+d.dz*u+.12*d.fz;
      if(plan.shot(x,1.1,z,-d.fx,0,-d.fz,.3)>.1)continue;
      const arrow=arrows.loose(player,x,1.1,z,-d.fx,0,-d.fz,BOW.velocity);
      arrows.step(STEP);
      if(arrow.door!==d)continue;
      const at=arrow.p.clone(),angle=d.a;
      wardDoors.receive(d,angle>.1?angle-.23:angle+.23,0);arrows.draw();
      check(at.distanceTo(arrow.p)>.015&&Math.abs((arrow.p.x-d.x)*d.dx+(arrow.p.z-d.z)*d.dz-u)<.002,'door left the arrow behind');
      const r=launchKit(player,d.x+.54*d.w*d.dx+.12*d.fx,1.567,d.z+.54*d.w*d.dz+.12*d.fz,-d.fx,0,-d.fz,BOW);
      fly(r,.19);
      check(r.life>0,'shaft stopped at glass');
      r.life=0;tested=true;break;
    }
    check(tested,'no moving door took an arrow');
    wardDoors.reset(level);arrows.clear();
    const bow=rifle.bow,model=bow.model,V=THREE.Vector3;
    const grip=new V(-59.17,-28.15,56.77);
    const bowArm=bow.root.parent.getObjectByName('Left sleeve root'),pull=bow.root.parent.getObjectByName('Right sleeve root');
    const pos=v=>v.clone().applyQuaternion(bow.root.quaternion).add(bow.root.position);
    // Sweep the radius of each sleeve along the forearm. The wrist
    // can be correctly attached even when the string cuts the cuff.
    const point=new V(),closest=new V(),string=new THREE.Line3();
    let clearance=Infinity;
    function sleeves(d){
      for(const side of [1,-1]){
        string.set(pos(model.moving.tail),pos(bowForm.cam(side,d).tip));
        for(const arm of [bowArm,pull])for(let z=0;z<=260;z+=10){
          point.set(0,0,z).applyQuaternion(arm.quaternion).add(arm.position);
          string.closestPointToPoint(point,true,closest);
          clearance=Math.min(clearance,point.distanceTo(closest));
        }
      }
      check(clearance>55,'string in sleeve '+clearance);
    }
    const paid=[0,0],angles=[0,0];rightDown=true;leftDown=true;
    wait(.45);
    for(let i=0;i<110;i++){
      tick();draw(STEP,1);
      const d=player.draw,m=model.moving;
      check(bow.root.visible&&bow.arrow.visible,'missing bow or nock');sleeves(d);
      check(bowArm.position.distanceTo(pos(grip))<.01,'grip moved');
      check(pull.position.distanceTo(bow.aid.position)<.01,'strap slipped');
      check(bow.arrow.position.distanceTo(pos(m.tail))<.01,'nock left the serving');
      const tip=bow.jaw.clone().applyQuaternion(bow.aid.quaternion).add(bow.aid.position);
      check(tip.distanceTo(pos(m.tail.clone().add(new V(0,0,19))))<.01,'release missed the loop');
      m.cams.forEach((mesh,j)=>{
        const c=bowForm.cam(j?-1:1,d);
        check(Math.abs(c.tip.distanceTo(mesh.position)-60)<.001,'string off the track');
        if(!i)paid[j]=c.paid;
        check(Math.abs(c.paid-paid[j])<.04,'string stretched');
        check(Math.abs(mesh.rotation.x)>=angles[j]-.001,'cam reversed');
        angles[j]=Math.abs(mesh.rotation.x);
        check(Math.abs(mesh.position.distanceTo(new V(0,c.y,c.z))-12)<.001,'axle off center');
      });
    }
    check(player.draw===1&&angles.every(a=>a>1)&&bowWeight(.45)>4*bowWeight(1),'rollover');
    check(Math.abs(model.peep.position.y-model.pin.y)<.01&&Math.abs(model.peep.position.x)<.01,'peep not aligned');
    leftDown=rightDown=false;tick();draw(STEP,1);wait(.05);draw(.05,1);
    check(model.rest.rotation.x<-1&&!bow.arrow.visible,'launcher still up');
    for(let i=0;i<114;i++){
      tick();draw(STEP,1);
      check(bowArm.position.distanceTo(pos(grip))<.01&&pull.position.distanceTo(bow.aid.position)<.01,'lost a hand while nocking');
      sleeves(0);
      if(i===30)check(!bow.arrow.visible,'arrow came out before the hand reached it');
      if(i===44)check(bow.arrow.visible&&model.spares.filter(o=>o.visible).length===2,'spare still in quiver');
    }
    check(bow.arrow.visible&&Math.abs(model.rest.rotation.x)<.01,'launcher failed to catch next shaft');
    result.sleeveClearanceMM=Math.round(clearance);
    // Independent swept trajectories, in free air. Project each pin along
    // the sight line, then measure the actual crossing at its stated range.
    result.pins=[];
    for(const [j,d] of [15,30,45].entries()){
      const pin=model.pins[j],offset=(pin.y-model.pin.y)/(662-pin.z);
      const r=launchKit(player,-24,20-.08,0,1,bowZero(15),0,BOW);
      while(r.life&&r.x+24<d)advanceRounds(STEP);
      const y=r.y-(r.x+24-d)*(r.dy+9.81*STEP/r.speed)/r.dx;
      result.pins.push(Math.round(1000*(y-20-d*offset)));
      check(r.life&&Math.abs(y-20-d*offset)<.01,'pin '+d+' m off by '+result.pins.at(-1)+' mm');
      r.life=0;
    }
    const loose=launchKit(player,0,20,0,1,0,0,BOW);
    stow(player);
    const pistol=launchKit(player,0,20,0,1,0,0,activeSpec(player));
    const rifleRound=launchKit(allies[1],0,20,0,1,0,0,primaries[0]);
    advanceRounds(STEP);
    check(loose.arrow&&!pistol.arrow&&!rifleRound.arrow&&loose.x<pistol.x&&pistol.x<rifleRound.x&&loose.quiet&&!pistol.quiet,'flight followed current weapon');
    for(const [m,site] of [[RESCUE,DISTRICT],[BREAKTHROUGH,ASHLINE],[HOLDOUT,DISTRICT],[CROSSFIRE,DISTRICT],[ALONE,ASHLINE],[BOARDING,COAST]]){
      start(m,site);check(bearingBow(player)&&player.mag===BOW.capacity,'kit in '+m);
      check(shoot(1.35)&&player.mag===BOW.capacity-1,'could not loose in '+m);
      if(m===BREAKTHROUGH||m===HOLDOUT){
        if(m===HOLDOUT)stow(player);
        const data=battle.pack();data[5]++;battle.receive(data);
        check((player.weapon?player.stowed:player).mag===BOW.capacity,'resupply '+m);
      }
    }
    start(RESCUE);wait(.6);
    const key=k=>{_stepPressed.add(k);tick();leftDown=false;wait(1.5)};
    for(const t of [.02,.21,.47,.7,.85,1.4])for(const k of ['Digit2','Digit3']){
      buttonInput(0,true);wait(t);check(player.draw>0,'cannot draw at '+t);
      key(k);
      check(!shots&&!player.draw&&(k==='Digit2'?player.weapon:player.knife),'switch at '+t+' / '+k);
      key('Digit1');check(bearingBow(player)&&player.mag===BOW.capacity,'return after '+k);
    }
    buttonInput(0,true);wait(1);key('r');check(!shots&&!player.draw,'R did not let down');
    buttonInput(0,true);wait(1);injurePlayer(12,foes[0]);leftDown=false;wait(.4);
    check(!shots&&!player.draw,'loosed on injury');
    player.mag=1;shoot(1);wait(1.2);shoot(1);
    check(!player.mag&&shots===1,'empty quiver fired');
    start(RESCUE);wait(.55);
    key('l');check(player.lamp,'bow light');
    buttonInput(0,true);wait(1);key('g');
    check(player.struck&&player.strikeAt>0&&!shots&&!player.draw,'riser strike');
    player.hp=55;
    buttonInput(0,true);wait(1);_held.set('KeyH','h');wait(.43);
    check(player.heal>0&&!shots&&!player.draw,'dressing under tension');
    releaseButtons();wait(2.5);
    buttonInput(0,true);wait(1);
    const levelPlan=plan;
    try{
      plan={...levelPlan,shot:()=>0};wait(.3);
      check(!player.draw&&!shots,'obstruction under tension');
    }finally{plan=levelPlan}
    releaseButtons();wait(.3);buttonInput(0,true);wait(.9);
    check(player.draw===1,'did not draw again');
    wound(player,140,foes[0]);check(!player.draw&&!shots,'death let an arrow go');
    start(BREAKTHROUGH,ASHLINE);
    Object.assign(player,{x:0,y:0,z:17,yaw:0,pitch:-.1,ground:true});rememberPose(player);mountCamera(player);
    buttonInput(0,true);wait(1.5);check(player.draw===1,'drone setup');
    _stepPressed.add('Digit4');tick();check(player.drone&&!player.draw&&!shots,'case under tension');
    start(BOARDING,COAST);
    const t=coast.track,here=coast.aircraft(t),last=coast.aircraft(t-STEP);
    const airborne=launchKit(player,player.x,player.y+1,player.z,0,0,-1,BOW);
    const error=Math.hypot(airborne.dx*airborne.speed-(here.x-last.x)/STEP,airborne.dy*airborne.speed-(here.y-last.y)/STEP,
      airborne.dz*airborne.speed-(here.z-last.z)/STEP+BOW.velocity);
    check(airborne.relative&&error<.001,'arrow left the moving cabin without its speed');
    const water=arrows.loose(player,14,-4.1,4,0,-1,0,BOW.velocity);
    arrows.step(STEP);
    check(water.state===S.OFF,'shaft floating in the sea');
    start(GUN_RUN);
    const stats=battle.ranking().find(s=>!s.id);
    stats.kills=BOW_SLOT*2-1;battle.elimination(allies[0],player);
    check(bearingBow(player)&&player.mag===BOW.capacity&&ladder.at(-1).name==='MAGNUM','ladder rung');
    battle.elimination(allies[0],player);battle.elimination(allies[0],player);
    check(player.weapon&&activeSpec(player)===sidearm,'past bow into pistols');
    start(DUEL);
    const o=battle.bout.order,k=o.indexOf(BOW_SLOT);
    check(k>=0,'bow missing in duel');[o[k],o[1]]=[o[1],o[k]];
    for(const q of allies)q.hp=0;
    for(let i=0;i<480;i++){score+=STEP;battle.step(STEP)}
    check(bearingBow(player)&&bearingBow(allies[0]),'duel issue');
    return result;
  }finally{
    releaseButtons();_seed=seed;_muted=muted;Object.assign(selection,before);setDeployment(dark);
    chooseOperation(before.mode,before.site);reset();state=prior;
  }
};
