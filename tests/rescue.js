// Drive the actual camera and both operators' wrists through an interaction.
// Sample from the room and weapon projections independently at the cut.
window.checkRescue=()=>{
  const check=(ok,msg)=>{if(!ok)throw Error('Rescue / '+msg)};
  const seed=_seed,muted=_muted,stepping=_inStep;
  const gear=name=>weapons.getObjectByName(name);
  const hook=gear('Rescue hook'),arms=[['Left sleeve root','Support glove'],['Right sleeve root','Grip glove']];
  const v=new THREE.Vector3(),w=new THREE.Vector3(),q=new THREE.Quaternion();
  let a,maxMiss=0,bend=0,approaches=0,frames=0;
  const tick=(n=2)=>{
    for(let j=0;j<n;j++){
      update(STEP);_stepPressed.clear();_stepClicks.clear();
      if(j%2)draw(2*STEP,1);
    }
  };
  function start(i,dir,r,duck=false,sidearm=false){
    _seed=3;_inStep=_muted=true;state='playing';releaseButtons();_stepPressed.clear();
    reset();enter(3);
    a=civilians[i];
    for(const t of actors)if(t!==a)t.active=t.model.root.visible=false;
    civilians[1-i].bound=false;
    remaining=0;elapsed=score=3;
    const yaw=a.yaw+dir;
    Object.assign(player,{x:a.x+r*Math.sin(yaw),z:a.z+r*Math.cos(yaw),yaw,pitch:-.36,duck,crouch:+duck});
    if(sidearm){stow(player);player.returning=false}
    rememberPose(player);tick(16);
    check(task===a,'prompt missing');
    _held.set('KeyE','e');
  }
  // Match both projections before measuring the rescue glove. A straight
  // reach can put the fingers through the band, even with a correct end pose.
  const glove=gear('Support glove'),bone=new THREE.Matrix4(),centre=new THREE.Vector3();
  const toBand=new THREE.Quaternion().setFromEuler(new THREE.Euler(-.19,0,.55,'YXZ')).invert();
  const pads=[['index3',53.6,18.4,-176.4],['middle3',18.3,20.2,-191.7],
    ['ring3',-10.7,25.7,-179.7],['pinky3',-47.6,25.7,-154.5],['thumb3',75.8,28.9,-105.5]];
  let thumbGap=Infinity,clearance=Infinity,closest=Infinity;
  function checkReach(){
    if(weaponCam.near!==camera.near)return;
    const span=a.i?.051:.061,rx=a.i?.04:.049,rz=rx+.009;
    weaponCam.updateMatrixWorld();
    a.model.restraintPoint(centre,q);q.invert();
    for(const [name,x,y,z] of pads){
      bone.fromArray(glove.skeleton.boneMatrices,16*gloveData.names.indexOf(name));
      glove.localToWorld(v.set(x,y,z).applyMatrix4(bone));
      v.project(weaponCam).unproject(camera).sub(centre).applyQuaternion(q);
      v.x+=span;v.applyQuaternion(toBand);
      const gap=Math.max((Math.hypot(v.x/rx,v.z/rz)-1)*rx,Math.abs(v.y)-.015);
      clearance=Math.min(clearance,gap);
      if(hold>.65&&name==='thumb3')closest=Math.min(closest,Math.abs(gap));
    }
  }
  function advance(to){
    const left=a.model.root.getObjectByName('LeftThumb3'),right=a.model.root.getObjectByName('RightThumb3');
    const fingers=['LeftPinky2','RightIndex2'].map(name=>a.model.root.getObjectByName(name));
    const rest=fingers.map(b=>b.quaternion.clone()),flex=[0,0];
    let n=0;
    while(a.bound&&hold<to&&n++<210){
      const yaw=player.yaw;
      tick();
      check(Math.abs(wrap(yaw-player.yaw))<.103,'abrupt turn');
      if(!a.bound)break;
      thumbGap=Math.min(thumbGap,left.getWorldPosition(v).distanceTo(right.getWorldPosition(w)));
      fingers.forEach((b,j)=>flex[j]=Math.max(flex[j],rest[j].angleTo(b.quaternion)));
      if(hold<.21)check(!hook.visible,'early reach');
      if(hold>.38)checkReach();
      if(hold<.54)continue;
      check(a.model.root.visible&&hook.visible&&weaponCam.near===camera.near,'contact pass');
      check(!gear('Service carbine').visible&&Math.abs(player.lean)<.02,'weapon and lean');
      for(const [s,g] of arms){
        v.set(0,0,1).applyQuaternion(gear(s).quaternion);
        w.set(0,0,1).applyQuaternion(gear(g).quaternion);
        bend=Math.max(bend,v.angleTo(w)*180/Math.PI);
      }
      frames++;
      if(hold<.85)continue;
      check(dist(player,a)<.82&&rescue.progress===a.releaseProgress,'wrists out of reach');
      a.model.restraintPoint(v,q);
      v.add(w.set(.026,.007,a.i===1?.046:.055).applyQuaternion(q)).project(camera);
      weaponCam.updateMatrixWorld();
      w.set(0,91,-.6);hook.localToWorld(w).project(weaponCam);
      maxMiss=Math.max(maxMiss,Math.hypot(v.x-w.x,v.y-w.y));
      check(Math.abs(v.x)<.45&&Math.abs(v.y)<.62,'cut outside frame');
    }
    if(to===1)check(flex.every(angle=>angle>.12&&angle<1.45),'captive finger motion');
    check(n<210,'stuck approach');
  }
  // The new eyes share their rim with the skin. Check the aperture in
  // object space, including the full closure and the following recovery.
  let aperture=0;
  for(const i of [0,1]){
    start(i,0,1.5);
    _held.clear();tick(150);
    const model=characterModels[2+i],{start:first,count,eyes}=model.face;
    let skin;
    a.model.root.traverse(o=>{if(o.isSkinnedMesh&&o.geometry.attributes.position.count===
      model.geometry.attributes.position.count)skin=o.geometry.attributes});
    const {position:p,uv}=skin,rest=model.geometry.attributes.position;
    check(p!==rest&&eyes===150,'facial data');
    const eye=first+count-eyes;
    function test(time,speech=0){
      a.time=time;a.speech=speech;a.model.update(0,a);
      let gap=0,jaw=0;
      for(let k=eye;k<eye+eyes;k++){
        const x=uv.getX(k)*model.material.map.image.width,y=uv.getY(k)*1024;
        check(x>1280&&x<1536&&y>0&&y<96,'iris outside surface');
      }
      for(const k of [eye+7,eye+82])gap=Math.max(gap,p.getY(k)-p.getY(k+60));
      for(let k=first;k<eye;k++)if(rest.getY(k)<(i?1.51:1.60))jaw=Math.max(jaw,rest.getY(k)-p.getY(k));
      return {gap,jaw};
    }
    test(50);
    const shut=test(50.08),open=test(50.84),talk=test(51.03,1);
    check(Math.abs(shut.gap)<.00021&&open.gap>.006,'blink');
    check(i?talk.jaw<.003:talk.jaw>.006,'vocal movement');
    aperture=Math.max(aperture,open.gap);
    a.speech=0;
  }
  for(const i of [0,1])for(const d of [0,1.49,-1.63,3.13]){
    start(i,d,d?1.77:.64,d<0,d>2);
    advance(1);approaches++;
    check(rescued===1&&!a.bound,'secured');
    tick(72);
    check(!hook.visible&&!rescue.focus&&rescued===1&&player.lean===0,'held E after release');
    _held.clear();tick(10);
    check(!rescue.engaged&&player.duck===(d<0)&&weaponCam.near<camera.near,'recovered stance');
  }
  check(clearance>-.004&&closest<.009,'grasp at the restraint '+[clearance,closest]);
  check(thumbGap>.026&&thumbGap<.08,'hand spacing under the tie');
  check(maxMiss<.06,'tool missed the tie');
  check(bend<82,'wrist strain');
  for(const stop of ['release','fire','aim','hit','move','fatal']){
    start(0,.2,.82);advance(.87);
    if(stop==='release')_held.clear();
    if(stop==='fire')leftDown=true;
    if(stop==='aim')rightDown=true;
    if(stop==='move')_held.set('KeyS','s');
    if(stop==='hit'||stop==='fatal')wound(player,stop==='hit'?4:130,foes[0]);
    tick(66);
    check(a.bound&&!hold&&!a.releaseProgress&&!rescued&&!hook.visible&&!shots,'interruption by '+stop);
  }
  releaseButtons();reset();tick(4);
  check(!rescue.subject&&!hook.visible&&gear('Service carbine').visible,'restart');
  _seed=seed;_muted=muted;_inStep=stepping;
  return {approaches,frames,bandClearanceMM:+(clearance*1000).toFixed(1),thumbGapMM:+(thumbGap*1000).toFixed(1),apertureMM:+(aperture*1000).toFixed(1),maxMiss:+maxMiss.toFixed(3),maxBend:+bend.toFixed(1)};
};
