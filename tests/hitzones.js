// Compare against Three's full triangle raycast on the actual posed models.
window.checkHitzones=()=>{
  state='playing';_muted=true;_inStep=true;reset();enter(3);
  const check=(ok,label)=>{if(!ok)throw Error('hit zones / '+label)};
  const V=THREE.Vector3,ray=new THREE.Raycaster(new V(),new V(1,0,0),0,6);
  let probes=0,worst=0;
  const foe=foes[1];
  for(const [a,poses] of [
    [foe,[{aim:1},{crouch:1},{reload:.44},{walk:1,reload:-1,crouch:0}]],
    [civilians[0],[{bound:true},{bound:false}]],
    [civilians[1],[{bound:true}]]
  ]){
    const {model}=a,{root}=model,skin=[];
    root.traverse(o=>{if(o.isSkinnedMesh&&!o.parent.isSkinnedMesh)skin.push(o)});
    Object.assign(a,{x:0,y:0,z:2,yaw:0,phase:1});
    root.position.set(0,0,2);root.rotation.y=0;root.visible=true;
    camera.position.set(0,1.5,5);
    model.resetPose(a);
    check(!model.intersect(a,{},6),'reset pose ignored');
    const bone=name=>root.getObjectByName(name).getWorldPosition(new V());
    function probe(point,zone){
      ray.ray.origin.copy(point);ray.ray.origin.x-=3;
      const bullet={...ray.ray.origin,dx:1,dy:0,dz:0};
      const ref=ray.intersectObjects(skin,false)[0]?.distance??6;
      const hit=model.intersect(a,bullet,6);
      const label=a.kind+' '+zone+' at '+a.time.toFixed(2);
      worst=Math.max(worst,Math.abs(hit.distance-ref));probes++;
      check(worst<.0001,'surface '+label);
      check((hit.distance===6?'miss':hit.head?'head':hit.legs?'legs':'body')===zone,label);
      if(zone==='miss')return;
      const wall=ref-.01;
      check(model.intersect(a,bullet,wall).distance===wall,'cover '+label);
      // Physics can step again before drawing. Translate both the target
      // and ray and expect the same contact in the moving pose.
      a.time+=STEP;a.x+=.027;bullet.x+=.027;
      check(Math.abs(model.intersect(a,bullet,6).distance-ref)<.0001,'between frames '+label);
      a.time-=STEP;a.x-=.027;
    }
    for(const pose of poses){
      Object.assign(a,pose);
      for(let i=0;i<45;i++){
        a.time+=1/60;
        a.z-=a.walk*2.9/60;a.phase+=a.walk*2.9*3.58/60;
        root.position.z=a.z;model.update(1/60,a);
      }
      root.updateMatrixWorld(true);
      const head=bone('Head');
      probe(head.clone().add(new V(0,.115,a===civilians[1]?0:-.065)),'head');
      probe(head.clone().lerp(bone('neck'),.45).add(new V(0,0,-.04)),'body');
      probe(bone('Spine01'),'body');
      probe(bone('LeftForeArm').lerp(bone('LeftHand'),.55),'body');
      probe(bone('LeftLeg'),'legs');
      probe(bone('RightFoot').lerp(bone('RightToeBase'),.5),'legs');
      if(a===civilians[0]){
        // Check the deformed surface at the chin as the mouth opens.
        a.speech=1;model.update(0,a);root.updateMatrixWorld(true);
        const jaw=bone('Head');
        for(const dz of [.04,.058,.072])probe(jaw.clone().add(new V(0,.048,-dz)),'head');
        a.speech=0;
      }
      probe(head.add(new V(0,.34,0)),'miss');
    }
    a.time+=.3;
    check(!model.intersect(a,{},6),'stale pose ignored');
  }
  // A side-on shot through the former upright target must pass over the
  // kneeling head. Moving the line to the face must apply head damage.
  reset();
  for(const a of actors)a.active=a===foe;
  Object.assign(foe,{x:0,y:0,z:22,yaw:0,crouch:1,aim:1,hp:100});
  const {root}=foe.model;
  root.position.set(0,0,22);root.rotation.y=0;
  foe.model.resetPose(foe);foe.model.update(1/60,foe);
  const head=root.getObjectByName('Head').getWorldPosition(new V());
  function fire(up,forward){
    launch(player,-2.8,head.y+up,head.z-forward,1,0,0,390,20);
    advanceRounds(STEP);
  }
  fire(.34,.154);
  check(foe.hp===100,'clear above crouch');
  fire(.115,.065);
  check(foe.headHit&&foe.hp<80,'round reached the moving head');
  reset();_inStep=false;state='over';
  return {probes,worst};
};
