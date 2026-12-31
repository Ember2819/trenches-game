// Deterministic exterior, boarding, and cabin views from either open door.
function evacSetup(side=1,alone=false){
  state='playing';_muted=true;_seed=913;reset();enter(4);
  remaining=0;rescued=2;landing=1;elapsed=4;score=133;
  for(const a of foes)a.active=a.model.root.visible=false;
  Object.assign(player,{x:exit.x+side*3.43,z:exit.z+1.52,yaw:side*1.111,pitch:-.096,time:score});
  for(const c of civilians){
    Object.assign(c,{x:exit.x+side*(2.6+c.i*.1),z:exit.z+(c.i?.89:-.94),yaw:side*1.57});
  }
  for(const a of allies){
    const door=(a.i<2?1:-1)*side;
    Object.assign(a,{x:exit.x+3.97*door,z:exit.z+(a.i%2?1.3:-1.38),yaw:door*1.57});
    if(alone){a.hp=0;a.active=a.model.root.visible=false}
  }
  for(const a of [player,...actors])if(a.active!==false)rememberPose(a);
  noteTime=uiTime=0;
}
window.checkExtraction=()=>{
  const check=(ok,label)=>{if(!ok)throw Error('flight / '+label)};
  const previous=new THREE.Vector3(),v=new THREE.Vector3();
  const cabin=new THREE.Matrix4(),front=new THREE.Vector3(),point=new THREE.Vector3();
  let farthest=0,fastest=0,crew=0,up=0,roof=0,speed=0,shots=0,miss=0;
  // A skin vertex and the three vertices of the cloth triangle it
  // rests on. His ring fingertip and thumb sit on separate knees.
  // Her ring fingertips touch her left knee and the opposite lapel.
  const pads=[[[10298,2638,2664,2662],[9407,1183,1158,1193]],
    [[10462,2406,2407,2408],[8009,2321,2296,2295]]];
  const tri=new THREE.Triangle(),plane=new THREE.Plane(),tip=new THREE.Vector3(),near=new THREE.Vector3();
  let minGap=Infinity,maxGap=0;
  function contacts(a){
    const root=a.model.root,skin=root.getObjectByProperty('isSkinnedMesh',true);
    root.updateMatrixWorld(true);
    for(const [pad,i,j,k] of pads[a.i]){
      skin.getVertexPosition(pad,tip);
      skin.getVertexPosition(i,tri.a);skin.getVertexPosition(j,tri.b);skin.getVertexPosition(k,tri.c);
      tri.closestPointToPoint(tip,near);
      minGap=Math.min(minGap,tri.getPlane(plane).distanceToPoint(tip));
      maxGap=Math.max(maxGap,tip.distanceTo(near));
    }
  }
  for(const side of [-1,1]){
    evacSetup(side,side<0);
    const contact={x:exit.x,z:exit.z};
    for(let i=0;i<=996;i++){
      landing=i/996;
      const before=contact.x;flight.clearPad(contact,1.98);
      roof=Math.max(roof,Math.abs(contact.x-before));
      flight.draw(STEP,1);
      check(dist(bird.root.position,{x:-10.92,z:-10.83})>8.4,'mast');
    }
    check(roof<.024&&Math.abs(contact.x-exit.x)>1.96,'gradual pad clearance');
    check(nextObjective()===exit,'crew ready');
    task=exit;hold=.999;_held.set('KeyE','e');_inStep=true;update(STEP);_held.clear();
    check(evacuation>0,'interact until release');
    const time=score;
    let n=0,lit=false,fallen=false,seen=false,glance=false;
    const sceneRoot=scene.getObjectByName('Al Noor / departure');
    check(sceneRoot&&!sceneRoot.visible&&!flight.flash,'clear roof at boarding');
    const crewHP=civilians.map(a=>a.hp).join();
    const previousHead=new THREE.Vector3();
    draw(0,1);previous.copy(camera.position);
    while(state==='playing'&&n++<2200){
      update(STEP);
      if(state!=='playing')break;
      for(const a of [...allies,...civilians])if(a.active&&a.hp>0){
        const velocity=Math.hypot(a.x-a.previousX,a.z-a.previousZ,a.y-a.previousY)/STEP;
        if(a.seated<1)fastest=Math.max(fastest,velocity);
        else speed=Math.max(speed,velocity);
      }
      if(n%4)continue;
      draw(STEP*4,1);
      const ride=evacuation-flight.boarding;
      // A glance at the cabin early in the ride should ease back to the
      // centre of the scene without overriding later mouse input.
      if(side<0&&prefs.motion){
        if(!glance&&ride>1.94){lookX=510/prefs.sensitivity;glance=true}
        if(ride>2.26&&ride<2.55)check(Math.abs(Math.cos(camera.rotation.y-bird.root.rotation.y))>.57,'early free look');
      }
      if(ride<1.85)farthest=Math.max(farthest,camera.position.distanceTo(previous));
      check(camera.position.distanceTo(previous)<.435,'no camera cut');
      previous.copy(camera.position);
      if(ride<6.81)check(!flight.flash&&!flight.rubble,'no early blast');
      if(flight.flash){
        check(bird.root.position.y>11&&bird.root.position.z>31,'aircraft clear of clinic');
        check(sceneRoot.visible&&sceneRoot.getObjectByName('Al Noor / fragments').visible,'debris visible');
        check(sceneRoot.getObjectByName('Al Noor / rolling smoke').visible,'smoke visible');
        check(Number.isFinite(flight.flash)&&flight.flash<=1.3,'finite light');
        camera.getWorldDirection(front);
        point.set(0,-1,5).sub(camera.position).normalize();
        miss=Math.max(miss,Math.acos(clamp(point.dot(front),-1,1)));
        lit=true;shots++;
      }
      if(ride>5.8&&!flight.flash)seen=map.storeys[4].visible&&sceneRoot.visible;
      if(flight.rubble){
        check(lit&&!map.storeys[4].visible&&!map.floors[4].scenery.root.visible,'falling roof replaces pad');
        if(ride>9)fallen=sceneRoot.getObjectByName('Hospital / 4').position.y< -9;
      }
      check(civilians.map(a=>a.hp).join()===crewHP,'hostages clear');
      check(camera.position.y>.86&&Number.isFinite(camera.rotation.y),'camera');
      if(n%12===0)for(const a of civilians)if(a.seated===1)contacts(a);
      if(ride>1.8){
        bird.root.updateMatrix();
        cabin.copy(bird.root.matrix).invert();
        v.copy(camera.position).applyMatrix4(cabin);
        if(ride>1.85)check(v.distanceTo(previousHead)<.035,'camera stable in the turn');
        previousHead.copy(v);
        check(Math.abs(v.x)<1&&v.y<2.16&&v.y>1.35&&Math.abs(v.z)<.44,'camera in cabin');
        up=Math.max(up,bird.root.position.y);
        crew=0;
        for(const a of [...allies,...civilians])if(a.active&&a.hp>0){
          v.set(a.x,a.y,a.z).applyMatrix4(cabin);
          crew++;check(a.seated===1&&Math.abs(v.y-.872)<.01,'passenger seat');
          check(Math.abs(v.x)<.75&&Math.abs(Math.abs(v.z)-.849)<.001,'seat position');
        }
        check(crew===(side===1?6:2),'survivors');
      }
    }
    check(farthest<.33&&fastest<7.9&&speed<13&&up>15,'continuous takeoff '+[farthest,fastest,speed,up]);
    check(lit&&seen&&fallen&&miss<.21,'visible collapse '+[seen,lit,fallen,miss]);
    check(state==='won'&&score===time&&rescued===2,'mission clock');
  }
  check(minGap>-.001&&maxGap<.006&&maxGap>0,'seated finger contact '+[minGap,maxGap]);
  evacSetup(1,true);boardTeam();
  const until=t=>{
    for(let i=0;i<2200&&evacuation<flight.boarding+t&&state==='playing';i++)update(STEP);
    check(evacuation>=flight.boarding+t,'flight advances');
  };
  until(3.65);lookX=-550/prefs.sensitivity;
  until(7.43);draw(1/30,1);
  camera.getWorldDirection(front);
  point.set(0,-1,5).sub(camera.position).normalize();
  check(flight.rubble&&front.dot(point)<.84,'deliberate free look through collapse');
  _inStep=false;state='playing';reset();
  check(!evacuation&&weapons.visible&&allies.every(a=>!a.seated&&!a.board),'new run');
  check(!flight.rubble&&!flight.flash&&!scene.getObjectByName('Al Noor / departure').visible,'clear after replay');
  check(scene.children.filter(a=>a.name==='Al Noor / departure').length===1,'reuse geometry');
  return {crew,blastFrames:shots,offAxis:+miss.toFixed(3),padGapMM:+(maxGap*1000).toFixed(1),highest:+up.toFixed(2),peakPassengerSpeed:+fastest.toFixed(2),cameraStep:+farthest.toFixed(3)};
};
