// Regression checks for sounds/surprise events and shelter from passing rounds.
window.checkPressure=()=>{
  const save={...selection},muted=_muted,seed=_seed,oldState=state;
  const assert=(ok,name)=>{if(!ok)throw Error('Pressure / '+name)};
  const time=()=>{score+=STEP;player.time=score;elapsed+=STEP};
  let posts=0,disturbed=false;
  try{
    _muted=_inStep=true;releaseButtons();
    for(const site of fieldSites){
      chooseOperation(BREAKTHROUGH,site);
      for(let i=0;i<6;i++){
        _seed=799+i;reset();state='playing';
        for(const a of foes)if(a.hp&&a.intercept){
          posts++;
          for(const b of squad)if(b.hp){
            assert(dist(b,a)>=4.1,'spawned too close');
            assert(!plan.sees(b,a,1.63,1.75)&&!plan.sees(b,a,1.63,.89),'visible start');
          }
          assert(plan.route(a,a.intercept.exit).length,'no way out');
          const x=a.x,z=a.z;
          for(let q=0;q<30;q++){time();updateAgent(a,STEP)}
          assert(dist(a,{x,z})<.01,'premature lunge');
          a.listenUntil=score+2;
          for(let q=0;q<90;q++){
            const X=a.x,Z=a.z;
            time();updateAgent(a,STEP);
            assert(Math.hypot(a.x-X,a.z-Z)<.066,'teleported');
          }
          assert(Math.hypot(a.x-x,a.z-z)>.22,'no response to nearby sound');
        }
      }
    }
    assert(posts>=6,'no hidden approaches');
    chooseOperation(BREAKTHROUGH,ASHLINE);reset();state='playing';
    for(const a of actors)a.active=false;
    const roost=scene.getObjectByName('Rooks 0'),pos=roost.geometry.attributes.position;
    const before=pos.array.slice();
    score=.53;outdoors.sense();outdoors.update(STEP);
    assert(pos.array.every((v,i)=>v===before[i]),'took off from spawn');
    Object.assign(player,{x:0,z:12.6,yaw:0,pitch:0});
    outdoors.sense();score+=.37;outdoors.update(STEP);
    disturbed=pos.array.some((v,i)=>Math.abs(v-before[i])>.32);
    assert(roost.visible&&disturbed&&pos.array.every(Number.isFinite),'no wing movement');
    score+=5;outdoors.update(STEP);assert(!roost.visible,'did not leave');
    reset();
    assert(roost.visible&&pos.array.every((v,i)=>v===before[i]),'persisted past restart');
    state='playing';score=2.5;
    for(const a of actors)a.active=false;
    Object.assign(player,{x:0,z:15.6,pitch:0,yaw:0});
    const source=foes[3];
    launch(source,2,1.48,15.6,-1,0,0,460,31);
    advanceRounds(STEP);
    assert(!player.shock&&player.hp===100,'solid wall caused a flyby');
    const yaw=player.yaw,pitch=player.pitch;
    const round=launch(source,.41,1.5,13.43,0,0,1,460,31);
    advanceRounds(STEP);
    assert(player.shock>.3&&player.hp===100&&player.rollV>0&&round.near===1,'passing side');
    const impulse=player.rollV;
    launch(source,.37,1.49,13.43,0,0,1,460,31);
    advanceRounds(STEP);
    assert(player.rollV===impulse,'duplicate impulse');
    score+=.21;player.rollV=0;
    launch(source,-.47,1.5,13.43,0,0,1,460,31);advanceRounds(STEP);
    assert(player.rollV<0&&player.yaw===yaw&&player.pitch===pitch,'impulse changed aim');
    const counter=outdoors.counterfire,light=new THREE.Vector4();
    function clear(){for(const a of foes)if(a.active&&a.hp)wound(a,180,player)}
    function verify(){
      const hp=player.hp,pitch=player.pitch,yaw=player.yaw,roll=player.pitchV;
      counter.sense();
      assert(counter.site>=0&&counter.flash(light)&&light.w>0,'no shell flash');
      assert(player.hp===hp&&player.pitch===pitch&&player.yaw===yaw&&roll!==player.pitchV,'blast consequence');
      const t=counter.time,v=player.pitchV;
      score+=.34;counter.sense();counter.release(1-counter.site,score);
      assert(counter.time===t&&v===player.pitchV&&!counter.flash(light),'repeated shell');
      return counter.site;
    }
    reset();state='playing';clear();Object.assign(player,battle.goal);
    for(let i=0;i<720&&!battle.stage;i++){time();battle.step(STEP)}
    assert(battle.stage===1,'post not captured');
    counter.sense();
    assert(counter.site===-1,'shell during regroup');
    score+=1.33;Object.assign(player,{x:-2,z:4.7,yaw:1.4});
    const push=verify();
    chooseOperation(HOLDOUT,ASHLINE);reset();state='playing';
    for(let i=0;i<2;i++){
      score=battle.rest+.01;battle.step(STEP);clear();battle.step(STEP);
      counter.sense();assert(counter.site===-1,'shell before lull');
    }
    score=battle.rest-1.96;
    Object.assign(player,{x:4,z:-.81,yaw:0});
    const defend=verify();
    assert(push!==defend,'wrong direction');
    for(const m of [CROSSFIRE,GUN_RUN]){
      chooseOperation(m,ASHLINE);reset();state='playing';
      score=6;counter.sense();counter.release(0,score);
      assert(counter.site===-1,'competitive shell');
    }
    return {posts,disturbed,impulse,push,defend};
  }finally{
    Object.assign(selection,save);_seed=seed;reset();_muted=muted;_inStep=false;state=oldState;
  }
};
