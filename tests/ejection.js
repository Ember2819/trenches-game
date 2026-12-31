// Sample the rendered matrices, including the frame on which the rim
// reaches the deflector. All positions below the handoff are in metres.
window.checkEjection=()=>{
  const V=THREE.Vector3,Q=THREE.Quaternion,m=new THREE.Matrix4();
  const previous={state,seed:_seed,muted:_muted,inStep:_inStep};
  const check=(ok,why)=>{if(!ok)throw Error('Ejection / '+why)};
  const gun=weapons.getObjectByName('Service carbine'),port=new V(14.6,2.1,-131);
  const brass=scene.getObjectByName('Spent rifle cases'),bolt=gun.getObjectByName('Rifle action');
  function point(z=0){
    brass.getMatrixAt(0,m);return new V(0,0,z).applyMatrix4(m);
  }
  function place(pose){
    releaseButtons();reset();
    for(const a of actors)a.active=a.model.root.visible=false;
    score=1;draw(.01);
    Object.assign(player,{time:1,x:0,z:22,pitch:0,yaw:0},pose);
    rightDown=!!player.ads;
    rememberPose(player);draw(.05);draw(.05);
  }
  let screenError=0,rimError=0,wallGap=Infinity,magTurn=0,clearance=0;
  try{
    _muted=_inStep=true;state='playing';
    for(const pose of [{},{ads:1},{crouch:1,lean:-.93,pitch:-.62,yaw:.76},
        {ads:1,lean:.95,pitch:.7,yaw:-.53},{vx:2.1,vz:-1.7}]){
      place(pose);
      shoot();draw(.012);
      check(!brass.count&&bolt.position.z>20,'bolt opens before extraction');
      draw(.003);weaponCam.updateMatrixWorld();camera.updateMatrixWorld();
      check(brass.count===1&&bolt.position.z>56,'single release with an open action');
      const origin=point(),projected=origin.clone().project(camera);
      const outlet=gun.localToWorld(port.clone()).project(weaponCam);
      screenError=Math.max(screenError,Math.hypot(projected.x-outlet.x,projected.y-outlet.y));
      check(screenError<.0001,'projected centre on the port');
      const back=gun.getWorldQuaternion(new Q()).invert().multiply(weaponCam.quaternion)
        .multiply(camera.quaternion.clone().invert());
      const drift=new V(player.vx,player.vy,player.vz);
      const relative=(p,t)=>p.sub(origin).addScaledVector(drift,-t).applyQuaternion(back);
      draw(.005);
      const rim=relative(point(.021),.005).addScaledVector(port,.001);
      rimError=Math.max(rimError,rim.distanceTo(new V(.016,.004,-.099)));
      check(rimError<.003,'rim reaches the rear bevel');
      const turn=relative(point(),.005);
      check(turn.z>.01,'initial travel toward the stock');
      player.yaw+=1.4;rememberPose(player);draw(.030);
      const flight=relative(point(),.035).sub(turn);
      const nose=point(-.022).sub(point(.021)).applyQuaternion(back);
      check(flight.x>.1&&flight.x<.14&&flight.z<-.006&&flight.z>-.04&&flight.y>0,
        'outward and forward after separation');
      check(nose.z>0&&nose.y<0,'mouth below and behind rim during tumble');
    }
    // Alternate recoil rolls across one burst. Measure motion in the
    // camera orientation at release, even when the player turns away.
    // The case should still leave upward on the lower side of that roll.
    let rise=Infinity,cases=0;
    for(const aimed of [0,1]){
      place({ads:aimed});
      for(let n=0;n<8;n++){
        shoot();draw(.015,1);
        check(brass.count===n+1,'one ejection per shot in burst');
        brass.getMatrixAt(n,m);const start=new V().setFromMatrixPosition(m);
        const back=camera.quaternion.clone().invert();
        draw(.039,1);brass.getMatrixAt(n,m);
        const travel=new V().setFromMatrixPosition(m).sub(start).applyQuaternion(back);
        rise=Math.min(rise,travel.y);
        check(travel.x>.105&&travel.x<.2&&travel.y>.012&&travel.y<.11,'burst ejects across and up');
        cases++;
        for(let i=0;i<12;i++){score+=STEP;player.time=score;recoilStep(player,STEP)}
        draw(.046,1);
      }
    }
    // The pistol port is part of the slide. Its position in the idle pose
    // is several centimetres forward of the actual release point.
    for(const secondary of [0,1,2,3])for(const ads of [0,1]){
      place({ads,yaw:.45,pitch:-.24,lean:-.72});
      equipPlayer(player,0,secondary);stow(player);
      draw(.05);shoot();draw([.014,.021,.014,.011][secondary]);
      const cases=scene.getObjectByName('Spent pistol cases');
      check(cases.count===1,'one pistol case at release');
      weaponCam.updateMatrixWorld();camera.updateMatrixWorld();
      cases.getMatrixAt(0,m);
      const actual=new V().setFromMatrixPosition(m).project(camera);
      const names=['sidearm','Desert Eagle','M1911','G18C','Marshal .357'];
      const [side,...others]=[names[secondary],...names.filter((_,i)=>i!==secondary)].map(n=>weapons.getObjectByName(n));
      check(side.visible&&others.every(o=>!o.visible)&&player.mag===[16,6,6,32][secondary],'right sidearm and ammo');
      const port=secondary>1?rifle.handgunPort(secondary):(secondary?eagleData:pistolData).anchors.port;
      const outlet=side.getObjectByName(secondary>1?'Slide':'slide').localToWorld(port.clone()).project(weaponCam);
      const size=new V().setFromMatrixScale(m);
      check(Math.abs(size.z-[1,1.71,1.2,1][secondary])<1e-4,'case size for pistol');
      screenError=Math.max(screenError,Math.hypot(actual.x-outlet.x,actual.y-outlet.y));
      check(screenError<.0001,'pistol case follows the open slide');
    }
    // A single slow draw can cover the whole extraction and rebound.
    // The current hand pose already includes translation while strafing.
    place({vx:2.1,vz:-1.7});shoot();draw(.040);
    weaponCam.updateMatrixWorld();camera.updateMatrixWorld();
    const base=gun.localToWorld(port.clone()).applyMatrix4(weaponCam.matrixWorldInverse);
    base.z*=camera.projectionMatrix.elements[5]/weaponCam.projectionMatrix.elements[5];
    const drift=point().sub(base.applyMatrix4(camera.matrixWorld))
      .applyQuaternion(camera.quaternion.clone().invert()).applyQuaternion(weaponCam.quaternion)
      .applyQuaternion(gun.getWorldQuaternion(new Q()).invert());
    check(brass.count===1&&drift.x>.086&&drift.x<.103&&Math.abs(drift.z)<.009,
      'slow frame resolves the bevel once and inherits movement once');

    // A hard right lean puts the port only a few centimetres from the
    // reception pillar. Check every vertex, including the first rebound.
    place({x:1.88,z:8.66,lean:.28,peekX:.136});
    shoot();draw(.015);
    const pts=brass.geometry.attributes.position,v=new V();
    const start=point();
    for(let i=0;i<13;i++){
      brass.getMatrixAt(0,m);
      for(let j=0;j<pts.count;j++){
        v.fromBufferAttribute(pts,j).applyMatrix4(m);
        if(v.z>=8.235&&v.z<=8.805)wallGap=Math.min(wallGap,2.165-v.x);
      }
      ejected.update(STEP);
    }
    check(wallGap>-.00001&&wallGap<.01&&point().x<start.x,'pillar rebound without clipping');

    // The drawer cabinet stops at z=5.43. The top projects to 5.52 and
    // the keyboard sits above it. The free magazine should settle smoothly.
    for(const [x,z,top] of [[2,5.92,.991],[.86,5.77,1.022]]){
      place({x,z});player.mag=7;reload();player.fumble=true;
      for(const t of [1.53,1.551]){
        player.loading=t;player.reload=t/reloadLength(player);draw(.021);
      }
      const mag=scene.getObjectByName('Dropped magazine');
      check(mag.visible,'magazine released');
      const bounds=new THREE.Box3(),prior=new Q();
      for(let i=0;i<90;i++){
        prior.copy(mag.quaternion);ejected.update(STEP);
        magTurn=Math.max(magTurn,prior.angleTo(mag.quaternion));
        mag.updateWorldMatrix(true,true);bounds.setFromObject(mag,true);
        check(bounds.min.y>=top-.0001,'floor plate clears furniture');
      }
      clearance=Math.max(clearance,bounds.min.y-top);
      check(clearance<.002&&magTurn<.15,'flat landing without a one-frame rotation');
    }
    // Start the two handoffs at known world coordinates. Put the camera
    // origin on the release point and cancel the magazine's hand toss.
    place({});
    const held=gun.getObjectByName('Rifle magazine'),center=new V(0,-55,-7);
    const loose=scene.getObjectByName('Dropped magazine');
    const shadow=scene.getObjectByName('Loose equipment contact');
    const tick=n=>{for(let i=0;i<n;i++)ejected.update(STEP)};
    function release(mag,x,y,z,vx=0,vz=0){
      ejected.clear();
      camera.position.set(x,y,z);camera.quaternion.identity();
      weaponCam.quaternion.identity();
      player.vx=vx+(mag?.35:0);player.vy=mag?-.105:0;player.vz=vz+(mag?.53:0);
      if(mag){
        weaponCam.position.copy(held.localToWorld(center.clone()));
        ejected.lose(held,center);
      }else ejected.eject(weaponCam,new V(),0,0);
      ejected.update(0);
    }
    function supported(mag,top,why){
      const y=mag?new THREE.Box3().setFromObject(loose,true).min.y:point().y-.0048;
      const foot=shadow.geometry.attributes.foot;
      check(Math.abs(y-top)<.002&&shadow.visible&&Math.abs(foot.getY(0)-top)<.001,why);
      const version=foot.version;tick(6);
      check(foot.version===version,why+' at rest');
    }
    // A spent case and a magazine can each land on a reception bottle.
    // Shooting it later must wake them and move the shadow to the crate.
    for(const mag of [false,true]){
      enter(0);
      release(mag,4.3,1.94,9.95,mag?0:-4.1,mag?0:.77);
      tick(240);supported(mag,1.671,'intact bottle');
      breakables.hit({x:4.3,y:1.46,z:10.85,dx:0,dy:0,dz:-1},1.2);
      tick(180);supported(mag,1.4,'shattered bottle');
    }
    enter(1);
    const w=map.floors[1].down;
    for(const [t,top] of [[10,-6*1.91/11+.005],[11.8,-1.91]]){
      release(true,w.x+1.72*w.side,top+1.35,t*w.dir);
      tick(240);supported(true,top,'return tread or half landing');
    }
    // The fire door leaves a narrow gap at the foot of the first run.
    // Repeated side taps used to freeze this case in the air at 3 s.
    const z=9.1*w.dir;
    release(false,w.x,stairHeight(w,w.x,z)+1.35,z,0,2);
    tick(480);supported(false,-3.82+1.91/11+.005,'fire-door jamb');

    const door=wardDoors.leaves.find(d=>!d.rest&&d.x===4&&d.dz===1);
    const paneZ=door.z+.54*door.w;
    for(const broken of [false,true]){
      if(broken)breakables.hit({x:3.57,y:1.5,z:paneZ,dx:1,dy:0,dz:0},.6);
      release(false,3.77,1.5,paneZ);tick(18);
      check(door.pane.broken===broken&&(broken?point().x>4.25:point().x<3.91),'door glazing');
    }
    // Six simulation steps in one draw take the moving panel completely
    // across the magazine. The magazine must stay on its original side.
    release(true,3.87,.93,door.z+.85*door.w);
    door.omega=6;
    for(let i=0;i<6;i++)wardDoors.step(STEP);
    ejected.update(6*STEP);
    const p=center.clone().multiplyScalar(.001).applyQuaternion(loose.quaternion).add(loose.position);
    check((p.x-door.x)*door.fx+(p.z-door.z)*door.fz>.026,'opening panel');
    return {screenError,rimError,wallGap,magTurn,clearance,cases,minRise:rise};
  }finally{
    releaseButtons();reset();state=previous.state;_seed=previous.seed;
    _muted=previous.muted;_inStep=previous.inStep;
  }
};
