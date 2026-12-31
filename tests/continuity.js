// Exercise the fixed-tick input queue and sample what draw() actually puts on
// screen. A legal wrist angle at both endpoints can still hide a one-frame flip.
window.checkContinuity=()=>{
  const previous={state,seed:_seed,muted:_muted,step:_inStep};
  const get=name=>weapons.getObjectByName(name);
  const sleeve=get('Left sleeve'),right=get('Right sleeve'),wrist=sleeve.parent,pistol=get('sidearm');
  const carbine=get('Service carbine'),lens=get('Coated lens'),dot=lens.material.uniforms.brightness;
  const V=THREE.Vector3,Q=THREE.Quaternion,mat=new THREE.Matrix4();
  const oldElbow=new Q(),oldCuff=new Q(),cuff=new Q(),oldHand=new Q();
  const hand=get('Support glove'),grip=get('Grip glove'),at=new V(),prev=new V();
  const peak={};
  let hz,dt,frames=0;
  function check(ok,why){
    if(!ok)throw Error('Continuity '+hz+' Hz at '+score.toFixed(3)+'s / '+why);
  }
  function limit(key,value,max){
    peak[key]=Math.max(peak[key]||0,value);
    check(value<max,key+' '+value.toFixed(2)+' exceeds '+max);
  }
  function fresh(){
    releaseButtons();_stepPressed.clear();reset();
    for(const a of actors)a.active=a.model.root.visible=false;
  }
  function frame(){
    for(let i=0;i<120/hz;i++){
      update(STEP);
      _stepPressed.clear();_stepClicks.clear();
    }
    draw(dt,0);
    weaponCam.updateMatrixWorld();frames++;
  }
  function run(seconds,press,sample){
    if(press)_stepPressed.add(press);
    for(let i=0;i<Math.round(seconds*hz);i++){
      frame();
      if(sample)sample(i);
    }
  }
  function project(obj,x=0,y=0,z=0){
    return obj.localToWorld(at.set(x,y,z)).project(weaponCam);
  }
  function pixels(x,y){return 540*Math.hypot(x*weaponCam.aspect,y)}
  function cuffPose(mesh){
    mat.fromArray(mesh.skeleton.boneMatrices);
    return cuff.setFromRotationMatrix(mat).premultiply(mesh.parent.quaternion);
  }
  function centered(){
    project(lens);
    limit('sightPx',pixels(at.x,at.y),4);
    check(dot.value>.98,'missing red dot');
  }
  try{
    state='playing';_muted=_inStep=true;
    for(hz of [30,60,120]){
      dt=1/hz;
      fresh();run(.5);
      // The first bone twists the cuff inside the sleeve root. Check both
      // transforms and a visible point 129 mm from the support wrist.
      run(SHOWS[0].length+.1,'f',i=>{
        cuffPose(sleeve);
        project(wrist,0,0,129);
        if(i){
          limit('elbowRadSec',oldElbow.angleTo(wrist.quaternion)*hz,22);
          limit('cuffRadSec',oldCuff.angleTo(cuff)*hz,42);
          if(Math.abs(at.y)<1&&Math.abs(prev.y)<1)
            limit('sleevePxSec',pixels(at.x-prev.x,at.y-prev.y)*hz,5100);
        }
        oldElbow.copy(wrist.quaternion);oldCuff.copy(cuff);prev.copy(at);
      });
      check(player.inspect<0,'inspection unfinished');
      // Interrupt the port check by aiming and firing. The sight
      // must be upright again when the first round leaves the rifle.
      run(3.55,'f');
      check(carbine.rotation.z>.92,'missed port check');
      const loaded=player.mag;
      rightDown=leftDown=true;
      let delay=0;
      while(player.mag===loaded&&delay<.36){frame();delay+=dt}
      check(player.mag===loaded-1&&delay<.3,'inspection to fire');
      limit('firstShotRoll',Math.abs(carbine.rotation.z),.04);
      check(dot.value>.92,'fired before sight returned');
      rightDown=leftDown=false;
      run(.55);
      run(1.25,'f');
      check(player.inspect>.25,'inspection did not start');
      const wide=weaponCam.fov;
      rightDown=true;frame();
      // The first ADS frame must retain most of the inspection projection.
      check(player.inspect<0&&wide>70&&weaponCam.fov>66+(wide-66)*.48,'abrupt F to ADS zoom');
      run(.55);centered();
      let air=false,lastY=camera.position.y;
      run(1,'Space',()=>{
        air||=!player.ground;
        limit('jumpMetersSec',Math.abs(camera.position.y-lastY)*hz,5);
        lastY=camera.position.y;
        centered();
      });
      check(air&&player.ground,'jump and landing');
      if(hz===60){
        _held.set('KeyQ','q');run(.4,null,centered);
        check(player.lean<-.9,'left lean');
        _held.clear();run(.4,null,centered);
        // Fire the last round, then request a reload with the sight held.
        player.mag=1;_stepClicks.add(0);run(.45);
        check(!player.mag,'last shot');
        _seed=7;run(.1,'r');
        check(player.fumble&&player.reload>=0,'missed insertion');
        run(4.85);
        check(player.reload<0&&player.mag===30,'retry failed');centered();
      }
      rightDown=false;run(1.2,'Digit2');
      check(pistol.visible&&player.weapon===1&&!player.swap,'pistol equip');
      run(1.87,'f');rightDown=true;run(.05);rightDown=false;
      // A second F during recovery must wait, then run without a second tap.
      oldHand.copy(hand.quaternion);
      run(.4,'f',i=>{
        limit('reinspectRadSec',oldHand.angleTo(hand.quaternion)*hz,21);
        oldHand.copy(hand.quaternion);
        if(i===0)check(player.inspect<0,'restarted before hands returned');
      });
      check(player.inspect>0,'queued inspection lost');
      rightDown=true;run(.05);rightDown=false;
      run(.04,'f');run(1.2,'Digit1');
      check(!player.weapon&&!player.swap&&player.inspect<0,'swap overrides queued F');

      fresh();
      Object.assign(player,{x:3.9,z:19.3,yaw:0,pitch:-.18});
      rememberPose(player);run(.35);
      _held.set('KeyW','w');run(.1,'Space');_held.clear();
      check(player.mantle?.hand,'missed ledge');
      lastY=camera.position.y;
      run(.95,'c',()=>{
        limit('climbMetersSec',Math.abs(camera.position.y-lastY)*hz,5);
        lastY=camera.position.y;
      });
      check(player.ground&&player.crouch>.99&&Math.abs(player.y-.96)<.002,'crouched landing');

      fresh();player.hp=54;
      _held.set('KeyH','h');run(.5);
      // When the right palm covers the dressing the wrist is solved twice
      // in a single draw. Its sleeve must not change winding between frames.
      oldCuff.copy(cuffPose(right));
      run(.75,null,()=>{
        limit('dressingRadSec',oldCuff.angleTo(cuffPose(right))*hz,24);
        oldCuff.copy(cuff);
      });
      let partial=false;
      rightDown=true;
      run(1.25,null,()=>{partial||=dot.value>.001&&dot.value<.999});
      _held.clear();
      check(player.med===1&&!player.heal&&partial,'red dot did not fade in after treatment');
      centered();

      // Releasing a dressing midway must not expose a handgun floating
      // between the palms. Compare the actual grip and its solved anchor.
      fresh();player.hp=54;
      run(1.22,'Digit2');_held.set('KeyH','h');run(1.27);
      check(!pistol.visible&&player.heal>1.2,'pistol put away to dress');
      _held.clear();rightDown=true;
      const anchor=pistolData.anchors.rear,rest=gloveData.poses.pGrip;
      const expected=new V(),attitude=new Q();
      let framesOnScreen=0;
      run(.69,null,()=>{
        project(pistol,anchor.x,anchor.y,anchor.z);
        if(!pistol.visible||Math.abs(at.y)>1||Math.abs(at.x)>1)return;
        framesOnScreen++;
        expected.fromArray(rest.p).applyQuaternion(pistol.quaternion).add(pistol.position);
        attitude.fromArray(rest.q).premultiply(pistol.quaternion);
        limit('gripGapMM',expected.distanceTo(grip.position),.6);
        limit('gripAngle',attitude.angleTo(grip.quaternion),.01);
      });
      check(player.med===2&&player.hp===54&&player.ads>.99&&framesOnScreen>.3*hz,'interrupted dressing');
    }
    for(const key in peak)peak[key]=+peak[key].toFixed(2);
    return {frames,...peak};
  }finally{
    releaseButtons();_stepPressed.clear();reset();
    state=previous.state;_muted=previous.muted;_inStep=previous.step;_seed=previous.seed;
  }
};
