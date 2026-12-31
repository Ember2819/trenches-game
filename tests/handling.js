// Exercise the actual two-camera handoff at the frame of release, independent
// of playback speed. No test hooks or globals are added to the shipped page.
window.checkHandling=()=>{
  const V=THREE.Vector3,M=THREE.Matrix4;
  const check=(ok,message)=>{if(!ok)throw Error(message)};
  _inStep=true;_muted=true;state='playing';releaseButtons();reset();
  const gun=weapons.getObjectByName('Service carbine');
  const lens=gun.getObjectByName('Coated lens');
  const bolt=gun.getObjectByName('Rifle action');
  const brass=scene.getObjectByName('Spent rifle cases');
  // The glove rig writes skin matrices directly. Probe the distal pads in
  // carbine space so camera kick cannot disguise a sliding hand.
  const grip=weapons.getObjectByName('Grip glove');
  function pad(joint,x,y,z){
    const m=new M().fromArray(grip.skeleton.boneMatrices,16*gloveData.names.indexOf(joint));
    return gun.worldToLocal(grip.localToWorld(new V(x,y,z).applyMatrix4(m)));
  }
  const indexPad=()=>pad('index3',53.6,18.4,-176.4);
  const getCase=(i=0)=>{
    const m=new M();brass.getMatrixAt(i,m);
    return new V().setFromMatrixPosition(m);
  };
  const port=new V(14.6,2.1,-131);
  // Reconstruct the actual skinned vertices independently of the arm
  // bounds. Every skipped triangle must lie below the bottom clip plane.
  function checkArms(){
    weaponCam.updateMatrixWorld();
    for(const name of ['Left sleeve','Right sleeve','Grip glove','Support glove']){
      const part=weapons.getObjectByName(name),g=part.geometry,full=g.index;
      part.updateWorldMatrix(true,false);
      part.onBeforeRender(renderer,weapons,weaponCam,g,part.material);
      const index=g.index,count=g.drawRange.count;
      part.onAfterRender(renderer,weapons,weaponCam,g,part.material);
      check(g.index===full&&g.drawRange.count===Infinity,'shared arm indices restored');
      const {position,skinIndex,skinWeight}=g.attributes;
      const clip=new M().multiplyMatrices(weaponCam.projectionMatrix,weaponCam.matrixWorldInverse).multiply(part.matrixWorld);
      const bone=new M(),pt=new V(),skinned=new V(),v=new THREE.Vector4(),seen=new Set();
      for(let j=count;j<index.count;j++){
        const i=index.getX(j);
        if(seen.has(i))continue;
        seen.add(i);skinned.setScalar(0);
        for(let k=0;k<4;k++){
          bone.fromArray(part.skeleton.boneMatrices,16*skinIndex.getComponent(i,k));
          skinned.addScaledVector(pt.fromBufferAttribute(position,i).applyMatrix4(bone),skinWeight.getComponent(i,k));
        }
        v.set(skinned.x,skinned.y,skinned.z,1).applyMatrix4(clip);
        check(v.y+v.w<0,name+' clipped inside the frame');
      }
    }
  }
  // The eye may only skip back faces. In particular, a triangle must
  // never be lost from the reticle's foreground or a moving bolt.
  function checkVisibleFaces(root){
    const a=new V(),b=new V(),c=new V(),eye=new V();
    root.updateWorldMatrix(true,true);
    root.traverseVisible(part=>{
      if(!part.isMesh||!part.castShadow)return;
      const g=part.geometry,full=g.index;
      part.onBeforeRender(renderer,weapons,weaponCam,g,part.material);
      const visible=g.index;
      part.onAfterRender(renderer,weapons,weaponCam,g,part.material);
      check(g.index===full,'original indices restored after drawing the gun');
      if(visible===full)return;
      const p=g.attributes.position,src=full.array,dst=visible.array;
      part.worldToLocal(eye.setFromMatrixPosition(weaponCam.matrixWorld));
      let k=0;
      for(let i=0;i<src.length;i+=3){
        if(src[i]===dst[k]&&src[i+1]===dst[k+1]&&src[i+2]===dst[k+2]){k+=3;continue}
        a.fromBufferAttribute(p,src[i]);
        b.fromBufferAttribute(p,src[i+1]).sub(a);
        c.fromBufferAttribute(p,src[i+2]).sub(a);
        check(b.cross(c).dot(a.sub(eye))>0,'visible triangle removed from the gun');
      }
      check(k===dst.length,'visible faces retain their order');
    });
  }
  let error=0;
  for(const aimed of [false,true]){
    reset();rightDown=aimed;player.ads=Number(aimed);
    player.time=1;player.lean=aimed?.78:0;
    player.yaw=aimed?-.47:0;
    rememberPose(player);
    draw(.05,1);draw(.05,1);checkArms();
    checkVisibleFaces(gun);
    const reticle=lens.getWorldPosition(new V()).project(weaponCam);
    const level=lens.material.uniforms.brightness.value;
    if(aimed)check(level>.99&&Math.hypot(reticle.x,reticle.y)<.001,'ADS zero through rolled glass');
    else check(level===0&&reticle.x>.22,'no unaimed reticle, carry on right');
    const finger=indexPad(),little=pad('pinky3',-47.6,25.7,-154.5);
    check(Math.abs(finger.x)<6&&finger.y<-60&&finger.y>-75,'trigger contact');
    check(little.x<-15&&little.z>0,'little finger around the grip');
    shoot();
    draw(.012);
    const travelPad=indexPad().sub(finger);
    check(travelPad.z>1.7&&travelPad.z<3.4&&Math.abs(travelPad.x)<1,'finger follows trigger');
    check(brass.count===0&&bolt.position.z>24,'bolt opens before extraction');
    draw(.003);
    check(brass.count===1&&bolt.position.z>56,'one case after extraction');
    weaponCam.updateMatrixWorld();camera.updateMatrixWorld();gun.updateWorldMatrix(true,false);
    const mouth=port.clone().applyMatrix4(gun.matrixWorld).project(weaponCam);
    const initial=getCase(),screen=initial.clone().project(camera);
    error=Math.max(error,Math.hypot(mouth.x-screen.x,mouth.y-screen.y));
    check(error<.0001,'port and case coincide under both cameras');
    const orientation=camera.quaternion.clone().invert();
    const eye=camera.position.clone();
    player.yaw+=Math.PI*.55;rememberPose(player);
    draw(.039);
    const travel=getCase().sub(initial).applyQuaternion(orientation);
    check(travel.x>.1&&travel.y>0&&travel.x<.21,'case moves out to right as operator turns');
    check(Math.abs(travel.z)<.14,'case clears the deflector');
    for(let i=0;i<115;i++)ejected.update(1/60);
    const settled=getCase();
    check(Math.abs(settled.y-.0058)<.001,'rifle case settled on ground');
    player.x-=.67;player.pitch=.36;player.yaw=0;rememberPose(player);
    draw(.1);
    check(settled.distanceTo(getCase())<1e-7&&eye.distanceTo(camera.position)>.5,'loose brass stays in the room');
    check(brass.count===1&&bolt.position.z===0,'action in battery');
    draw(.01);
    check(indexPad().distanceTo(finger)<.05,'trigger returns');
  }
  rightDown=false;reset();
  check(!brass.visible&&brass.count===0,'no stale brass on redeploy');
  player.mag=8;reload();player.fumble=true;player.time=1;
  for(let i=0;i<105;i++){
    player.loading=1.47+i/60;player.reload=player.loading/4.4;
    draw(1/60);
    if(i%20===0)checkArms();
  }
  const loose=scene.getObjectByName('Dropped magazine');
  check(loose&&loose.visible,'dropped magazine enters the room');
  loose.updateWorldMatrix(true,true);
  const box=new THREE.Box3().setFromObject(loose,true);
  check(box.min.y>=-.0001&&box.min.y<.002&&box.max.y<.028,'magazine lies flat');
  reset();
  check(!loose.visible,'no stale magazine after restart');

  // The draw is a committed action, includes a real hand-off and cannot
  // dispense rounds when the trigger was held over the change.
  const p=player,sidearm=weapons.getObjectByName('sidearm'),slide=sidearm.getObjectByName('slide');
  const smallBrass=scene.getObjectByName('Spent pistol cases');
  function step(n,code){
    if(code)_stepPressed.add(code);
    for(let i=0;i<n;i++){
      score+=STEP;rememberPose(p);
      updatePlayer(STEP);_stepClicks.clear();_stepPressed.clear();
      if(i%2===0||i===n-1)draw(i===0?STEP:2*STEP,1);
    }
  }
  // Follow the thumb through both throws and a reversal before the click.
  // Both probes are measured on the skinned glove, in the rotating lever frame.
  const lever=gun.getObjectByName('Fire selector');
  const fingertip=()=>pad('middle3',18.3,20.2,-191.7);
  step(5);
  const start=fingertip();
  let slideOnGrip=0,thumbGap=0,indexTravel=0,lastIndex=indexPad(),stops=0;
  function select(n,press){
    for(let j=0;j<n;j++){
      const from=lever.rotation.x,mode=p.auto;
      step(1,press&&!j?'b':null);
      const angle=lever.rotation.x;
      slideOnGrip=Math.max(slideOnGrip,fingertip().distanceTo(start));
      const index=indexPad();
      indexTravel=Math.max(indexTravel,index.distanceTo(lastIndex));lastIndex=index;
      if(from!==angle){
        check(index.x>13&&index.z<-82,'index stays outside guard while switching');
        const a=pad('thumb3',89.77,22.46,-114.72),b=pad('thumb3',91.53,25.87,-114.38);
        const ridge=new V(-18.4,0,6.1).applyQuaternion(lever.quaternion).add(lever.position);
        thumbGap=Math.max(thumbGap,Math.min(a.distanceTo(ridge),b.distanceTo(ridge)));
      }
      if(p.auto!==mode){
        check(Math.abs(angle-(p.auto?Math.PI:Math.PI*.5))<.0001,'click and detent disagree');
        stops++;
      }
    }
  }
  select(18,true);
  check(p.auto&&lever.rotation.x<Math.PI,'switch moves before click');
  select(30,true);
  check(!p.selectReach&&p.auto&&stops===0,'reverse without spurious click');
  select(45,true);
  check(!p.auto&&stops===1,'selection to semi');
  leftDown=true;select(45,true);
  check(!shots&&p.auto&&stops===2,'switch under held trigger cannot fire');
  leftDown=false;
  check(slideOnGrip<8&&thumbGap<4.4,'gripping fingers moved or thumb missed the lever');
  check(indexTravel<17,'selector index finger jumped');
  check(!p.selectReach&&p.selectTo===null&&lever.rotation.x===Math.PI,'rest on auto');
  step(2);
  p.mag=13;p.auto=false;
  leftDown=true;step(38,'Digit2');
  check(p.weapon===0&&p.swap&&!shots&&p.sling>.62,'rifle lowering');
  step(24,'Digit1');
  check(p.weapon===1&&p.swap&&!shots&&sidearm.visible&&!gun.visible,'weapon changes while lowered');
  step(78);
  check(!p.swap&&!shots&&p.mag===17&&!p.auto&&p.reserve===51&&p.stowed.mag===13,'deliberate pistol draw');
  leftDown=false;step(4,'b');
  check(!p.auto,'pistol stays semi');
  _stepClicks.add(0);leftDown=true;step(50);
  check(shots===1&&p.mag===16&&smallBrass.count===1,'one pistol shot per press');
  leftDown=false;step(4);
  _stepClicks.add(0);step(5);
  check(p.mag===15&&slide.position.z>0,'slide reciprocates');
  step(26);check(slide.position.z===0,'slide returns to battery');
  step(142,'Digit1');
  check(!p.swap&&p.mag===13&&!p.auto&&p.reserve===180&&p.stowed.mag===15,'rifle inventory and selector retained');
  step(139,'Digit2');
  check(!p.swap&&p.mag===15&&!p.auto&&p.reserve===51,'pistol inventory retained');
  p.mag=1;_stepClicks.add(0);step(58);
  check(p.mag===0&&slide.position.z>40&&smallBrass.count===3,'last round locks action open');
  reload();p.fumble=true;
  step(48);
  const pistolMag=sidearm.getObjectByName('magazine');
  check(!pistolMag.visible&&slide.position.z>40,'empty magazine dropped');
  step(115);
  check(p.loading>1.2&&!pistolMag.visible,'failed insertion costs a magazine');
  step(274);
  check(p.reload<0&&p.mag===17&&p.reserve===17&&pistolMag.visible&&slide.position.z===0,'retry seats a spare');
  p.mag=4;reload();p.fumble=false;
  step(262);
  check(p.mag===17&&p.reserve===4&&p.mags.length===1,'pistol partial retained');
  const handgunShots=shots;
  // The two sidearm viewing boxes have a different reach from a rifle.
  // Check both, including the far end of an open slide.
  for(let k=0;k<sidearms.length;k++){
    releaseButtons();reset();equipPlayer(player,0,k);stow(player);player.returning=false;
    const weapon=k?weapons.getObjectByName(sidearms[k].title):sidearm;
    for(const aimed of [false,true]){
      rightDown=aimed;player.ads=+aimed;player.time=1;
      if(aimed)player.mag=0;
      rememberPose(player);draw(.05,1);draw(.05,1);
      check(weapon.visible,'handgun in view');checkArms();checkVisibleFaces(weapon);
    }
  }
  releaseButtons();reset();player.med=1;player.heal=.87;
  rememberPose(player);draw(.05,1);checkArms();
  // Keep the camera still and measure the actual muzzle in the view rig.
  // A passing shoulder must neither throw the sight off nor lock the trigger.
  let maxTuckRate=0;
  for(const short of [false,true]){
    releaseButtons();reset();
    const s=player,a=allies[0],weapon=short?sidearm:gun;
    if(short){stow(s);s.returning=false}
    for(const t of actors)t.active=t.model.root.visible=t===a;
    Object.assign(s,{time:1,yaw:0,pitch:0});rememberPose(s);
    function place(t,x,z,y=0){
      Object.assign(t,{x:s.x+x,y,z:s.z-z});rememberPose(t);
    }
    const mouth=()=>weapon.localToWorld(short?pistolData.anchors.muzzle.clone():new V(0,-1.8,-540));
    const demand=()=>friendlyTuck(s,0,-1,s.pitch,1);
    place(a,0,-.7);check(!demand(),'behind shoulder');
    place(a,.64,.72);check(!demand(),'clear beside shoulder');
    s.peekX=.48;check(demand()>.6,'lean into stack');s.peekX=0;
    place(a,0,.72,-1.5);check(!demand(),'different stair flight');
    place(a,0,.72);a.hp=0;check(!demand(),'fallen partner');
    a.hp=115;a.active=false;
    const foe=foes[0];foe.active=true;place(foe,0,.72);
    check(!demand(),'no change at an enemy');foe.active=false;
    const captive=civilians[0];
    Object.assign(captive,{active:true,hp:100,queue:null,bound:true});place(captive,0,.71);
    s.pitch=.4;check(!demand(),'clear over kneeling civilian');
    s.pitch=-.39;check(demand()>.66,'lowering toward civilian');
    s.pitch=0;captive.active=captive.bound=false;
    draw(1/60);const free=mouth();
    rightDown=true;s.ads=1;draw(1/60);const aimed=mouth();
    rightDown=false;s.ads=0;a.active=true;
    let idle;
    for(let i=0;i<60;i++){
      const before=s.friendlyTuck;draw(1/60);
      const rate=(s.friendlyTuck-before)*60;
      maxTuckRate=Math.max(maxTuckRate,rate);
      check(rate>=-1e-6&&rate<7.5,'smooth shoulder entry');
      if(i===9)check(s.friendlyTuck>.6,'slow shoulder entry');
      if(i===31)idle=mouth();
    }
    const tucked=mouth();
    check(tucked.distanceTo(idle)<.001,'stock pumps at idle');
    check(tucked.z-free.z>.105&&free.y-tucked.y>.08,'muzzle held back and low');
    rightDown=true;s.ads=1;draw(1/60);
    check(mouth().distanceTo(aimed)<1e-6,'nearby partner changed ADS');
    s.cooldown=0;_stepClicks.add(0);updatePlayer(STEP);_stepClicks.clear();
    check(shots===1,'nearby partner blocked trigger');
    rightDown=false;place(a,0,-.7);
    for(let i=0;i<24;i++){
      const before=s.friendlyTuck;draw(1/60);
      check(s.friendlyTuck<=before&&before-s.friendlyTuck<.125,'abrupt return');
    }
    check(s.friendlyTuck<.004,'stack did not clear');
  }
  releaseButtons();reset();enter(1);
  const door=wardDoors.leaves.find(d=>!d.rest),u=door.w*.54;
  const x=door.x+door.dx*u,z=door.z+door.dz*u;
  Object.assign(player,{x:x+.48*door.fx,z:z+.48*door.fz,yaw:Math.atan2(door.fx,door.fz),pitch:0});
  rememberPose(player);
  for(const a of actors)a.active=a.model.root.visible=a===allies[0];
  Object.assign(allies[0],{x:x-.32*door.fx,z:z-.32*door.fz});rememberPose(allies[0]);
  for(let i=0;i<24;i++)draw(1/60);
  check(player.near>.95&&!player.friendlyTuck,'preserve door tuck through a closed leaf');
  releaseButtons();reset();
  check(!player.weapon&&!player.swap&&player.mag===30&&player.stowed.mag===17&&!smallBrass.visible,'fresh loadout');
  _inStep=false;state='over';
  return {handgunShots,selectorSlide:+slideOnGrip.toFixed(2),maxTuckRate:+maxTuckRate.toFixed(2),projectionError:error,magazineClearance:box.min.y};
};
