// These fixtures run in a disposable page and use the same collision, input
// and flight code that runs in a live deployment.
window.checkMechanics=()=>{
  _inStep=true;_muted=true;state='playing';
  let climbs=0;
  function check(ok,name){if(!ok)throw Error(name)}
  for(const [i,x,z,height,label] of [
    [0,0,22,0,'jump'],[0,3.9,19.3,.96,'street barrier'],[0,3.82,10.9,1.4,'crate'],
    [0,2.1,6,.99,'desk'],[0,-5.7,19.75,1.539,'car roof'],[1,8.5,2.08,.88,'gurney'],
    [3,-2.5,-1.4,.68,'couch'],[4,6,2.84,1.598,'air handler']
  ]){
    reset();enter(i);Object.assign(player,{x,z,yaw:0});
    check(plan.fits(x,z,0,.245,1.72),'blocked setup '+label);
    let peak=0,attached=false;
    _stepPressed.add('Space');
    for(let n=0;n<140;n++){
      stepPlayer(player,STEP,height&&n<20?1:0,0,false);
      peak=Math.max(peak,player.y);attached||=!!player.mantle;_stepPressed.clear();
    }
    check(player.ground&&Math.abs(player.y-height)<.002,'landing '+label);
    check(height?attached:peak>.66&&peak<.75,'motion '+label);
    if(height)climbs++;
  }
  reset();
  // The reception pillar is 0.57 m wide. An exposed eye and body can
  // be seen and hit, but a wall at the shoulder blocks the same motion.
  const enemy=foes[0];
  Object.assign(player,{x:2.45,z:9.18,yaw:0});
  Object.assign(enemy,{x:2.45,z:6.22,yaw:Math.PI});
  check(!plan.sees(enemy,player),'pillar hides operator');
  function incoming(offset){
    launch(enemy,enemy.x,1.35,enemy.z,offset,0,player.z-enemy.z,740,13);
    advanceRounds(STEP);
  }
  incoming(0);
  check(player.hp===100,'pillar protects operator');
  _held.set('KeyQ','q');
  for(let i=0;i<52;i++)moveMount(player,STEP);
  check(player.peekX<-.455&&plan.sees(enemy,player),'can see around pillar');
  cameraPose(player);
  check(camera.position.x<2.06&&camera.rotation.z>.2,'lean changes POV');
  const leanOffset=player.peekX;
  incoming(leanOffset);
  check(player.hp===87,'exposed shoulder can be hit');
  releaseButtons();
  Object.assign(player,{x:1.89,z:8.52,yaw:0});
  _held.set('KeyE','e');
  for(let i=0;i<62;i++)moveMount(player,STEP);
  check(player.peekX>.025&&player.peekX<.13,'lean limited by pillar');
  releaseButtons();reset();
  // A hit from the side knocks the lens off line, then it gently resettles.
  Object.assign(enemy,{x:player.x+3,z:player.z});
  wound(player,22,enemy);
  for(let i=0;i<9;i++)moveMount(player,STEP);
  check(Math.abs(player.rollPunch)>.08&&Math.abs(player.yawPunch)>.035,'lateral flinch');
  for(let i=0;i<180;i++)moveMount(player,STEP);
  check(Math.abs(player.rollPunch)<.001,'flinch recovery');
  reset();
  const w=map.floors[0].up;
  Object.assign(player,{x:w.x,z:8.18*w.dir,yaw:0});
  for(let i=0;i<100;i++)stepPlayer(player,STEP,1,0,false);
  check(player.y===0&&level===0,'uncleared stairs');
  remaining=0;
  for(let i=0;i<65;i++)stepPlayer(player,STEP,1,0,false);
  for(let i=0;i<88;i++)stepPlayer(player,STEP,0,0,false);
  const heldHeight=player.y;
  for(let i=0;i<50;i++)stepPlayer(player,STEP,0,0,false);
  check(heldHeight>.4&&heldHeight<1.91&&Math.abs(player.y-heldHeight)<.002,'pause on stair');
  for(let i=0;i<149;i++)stepPlayer(player,STEP,-1,0,false);
  check(!player.stair&&player.y===0&&level===0,'reverse on stair');
  reset();
  // The same shot must hit without a barrier, stop with one, and take a
  // positive time to travel. Ensure the body hit cannot leak through cover.
  for(const a of actors)a.active=false;
  const foe=foes[0];Object.assign(foe,{active:true,x:3.9,z:16.5,yaw:Math.PI,hp:86});
  launch(player,3.9,.72,20,0,0,-1,90,34);advanceRounds(STEP);
  check(rounds.some(r=>r.life>0)&&foe.hp===86,'travel time');
  for(let i=0;i<8;i++)advanceRounds(STEP);
  check(!rounds.some(r=>r.life>0)&&foe.hp===86,'barrier blocked round');
  launch(player,3.9,1.32,20,0,0,-1,90,34);
  for(let i=0;i<8;i++)advanceRounds(STEP);
  check(foe.hp===52,'unobstructed hit');
  // A hit must leave a mark on the deformed mesh. As the body falls out
  // of sight, the solver must settle and keep the mark until redeployment.
  reset();
  const model=foe.model,root=model.root;
  Object.assign(player,{x:.2,z:10,yaw:Math.PI,pitch:0});
  Object.assign(foe,{x:0,z:7.94,yaw:Math.PI-.2,walk:0,aim:.82});
  rememberPose(foe);rememberPose(player);
  root.position.set(foe.x,0,foe.z);root.rotation.y=foe.yaw;
  model.update(1/60,foe);root.updateMatrixWorld(true);
  let decal;
  root.traverse(o=>{if(o.isSkinnedMesh&&o.parent.isSkinnedMesh)decal=o});
  check(decal&&!decal.visible,'clean uniform');
  const skull=root.getObjectByName('Head'),start=skull.getWorldPosition(new THREE.Vector3());
  Object.assign(foe,{strikeX:-.10,strikeY:1.255,strikeZ:8.15});
  wound(foe,42,player);
  let moved=0;
  for(let n=0;n<6;n++){
    model.update(1/60,foe);
    moved=Math.max(moved,skull.getWorldPosition(new THREE.Vector3()).distanceTo(start));
  }
  check(decal.visible&&decal.geometry.drawRange.count>0,'skinned hit mark');
  check(moved>.015,'reaction moves body');
  wound(foe,130,player);
  for(let n=0;n<200;n++){
    updateAgent(foe,1/60);
    score+=1/60;draw(1/60,1);
  }
  check(!root.visible&&model.settled,'off-camera fall settled');
  check(skull.getWorldPosition(new THREE.Vector3()).y<start.y-.45,'collapse lowers head');
  reset();
  check(!decal.visible&&!model.settled,'reset clears mark and fall state');
  player.ads=1;
  const startPitch=player.pitch;
  for(let n=0;n<6;n++){
    shoot();
    for(let i=0;i<11;i++){recoilStep(player,STEP);score+=STEP}
  }
  const climb=player.pitch-startPitch;
  check(climb>.04&&player.recoil>.003,'burst recoil');
  for(let i=0;i<145;i++)recoilStep(player,STEP);
  check(Math.abs(player.recoil)<.0005&&Math.abs(player.drift)<.0005,'recovery');
  reset();_inStep=false;state='over';
  return {climbs,heldHeight,leanOffset,burstDegrees:climb*180/Math.PI};
};
