// Validate the local HUD from resolved damage, not just the fire button.
window.checkFeedback=()=>{
  const save=prefs.feedback,muted=_muted,seed=_seed;
  const check=(ok,why)=>{if(!ok)throw Error('combat feedback / '+why)};
  state='playing';_muted=true;_inStep=true;reset();
  const mark=$('strike-mark'),result=$('strike-result');
  const visible=()=>!mark.hasAttribute('hidden');
  const foe=foes[1],V=THREE.Vector3;
  try{
    prefs.feedback=2;
    for(const a of actors)a.active=a===foe;
    Object.assign(foe,{x:0,y:0,z:22,yaw:0,crouch:0,aim:1,hp:100,safeUntil:0});
    Object.assign(player,{x:-2.8,z:22,yaw:-Math.PI/2,pitch:0});
    const {root}=foe.model;
    root.position.set(0,0,22);root.rotation.y=0;
    foe.model.resetPose(foe);foe.model.update(1/60,foe);
    const head=root.getObjectByName('Head').getWorldPosition(new V());
    camera.position.set(-2.8,head.y+.115,head.z-.065);camera.lookAt(0,camera.position.y,camera.position.z);
    camera.updateMatrixWorld();
    function fire(damage,above=0){
      launch(player,-2.8,head.y+.115+above,head.z-.065,1,0,0,390,damage);
      advanceRounds(STEP);contactCue.draw(.015);
    }
    fire(15,.34);
    check(!visible()&&foe.hp===100,'miss');
    foe.safeUntil=1;fire(15);
    check(!visible()&&foe.hp===100,'protection');
    foe.safeUntil=0;fire(15);
    check(visible()&&result.hidden&&foe.hp<100&&!mark.classList.contains('lethal'),'hit');
    const place=mark.style.transform;
    camera.rotation.y-=.1;camera.updateMatrixWorld();contactCue.draw(.015);
    check(visible()&&mark.style.transform.split(')')[0]!==place.split(')')[0],'anchored to impact');
    fire(90);
    check(visible()&&mark.classList.contains('lethal')&&!result.hidden&&
      result.textContent.includes('HEADSHOT')&&!foe.hp,'headshot');
    contactCue.draw(.4);contactCue.draw(.012);
    check(!visible()&&!result.hidden,'brief mark');
    contactCue.draw(2);contactCue.draw(.01);
    check(!visible()&&result.hidden,'expired');
    contactCue.register(allies[0],player,true,1);contactCue.draw(.02);
    check(!visible()&&result.hidden,'friendly fire');
    contactCue.register(foe,allies[0],true,1);contactCue.draw(.02);
    check(!visible()&&result.hidden,'other shooter');
    prefs.feedback=1;
    contactCue.register(foe,player,false,1);contactCue.draw(.02);
    check(!visible()&&result.hidden,'kills only');
    foe.headHit=false;contactCue.register(foe,player,true,1);contactCue.draw(.02);
    check(visible()&&!result.hidden&&result.textContent.includes('ELIMINATED'),'body kill');
    prefs.feedback=0;contactCue.draw(.02);check(!visible()&&result.hidden,'off');
    // Only a climb is hard work. Standing at a wall is none at all.
    Object.assign(player,{effort:0,hit:0,shock:0,hp:100,ground:true,stair:false});
    const exercise=(seconds,speed,climb=null)=>{
      player.mantle=climb;
      for(let i=0;i<seconds/STEP;i++){
        rememberPose(player);player.x+=speed*STEP;breathe(player,STEP);
      }
      return player.effort;
    };
    const still=exercise(2,0),walk=exercise(6,3.08),hard=exercise(4,1,{}),recovered=exercise(9,0);
    check(still<.01&&walk>.08&&walk<.4&&hard>.8&&recovered<.09,'recovery');
    return {hits,kill:kills,exercise:+hard.toFixed(2),rest:+recovered.toFixed(2)};
  }finally{
    prefs.feedback=save;reset();_seed=seed;_inStep=false;_muted=muted;state='over';
  }
};
