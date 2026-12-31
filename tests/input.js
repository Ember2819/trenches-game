// Dispatch real DOM events at known times through the live frame loop. Keep
// the map, camera and weapon rig, but skip GPU submission and pointer lock.
window.checkInput=()=>{
  const prev={state,_inStep,_muted,_seed,_frameStamp,_accumulator,locked,capture,renderView,_unlockSound};
  const sensitivity=prefs.sensitivity,base=10000;
  const check=(ok,why)=>{if(!ok)throw Error('Input / '+why)};
  const near=(x,y)=>Math.abs(x-y)<1e-8;
  function send(t,type,data){
    const mouse=type.startsWith('mouse');
    const event=mouse?new MouseEvent(type,{bubbles:true,...data}):
      new KeyboardEvent(type,{key:data,code:'Key'+data.toUpperCase()});
    Object.defineProperty(event,'timeStamp',{value:base+t});
    (mouse?canvas:window).dispatchEvent(event);
  }
  function fresh(aim=false){
    releaseButtons();_stepPressed.clear();_seed=2;reset();
    for(const a of actors)a.active=a.model.root.visible=false;
    Object.assign(player,{yaw:0,pitch:0,cooldown:0,ads:+aim});
    rememberPose(player);rightDown=aim;
    _frameStamp=undefined;_accumulator=STEP/2;frame(base);
  }
  try{
    state='playing';locked=_muted=true;_inStep=false;prefs.sensitivity=1;
    capture=renderView=_unlockSound=()=>{};
    // Identical movement, aim and turn samples at several render rates,
    // including twelve ticks in a single callback.
    let reference;
    for(const hz of [120,60,30,10]){
      fresh();
      const startZ=player.z;
      const events=[[12,'keydown','w'],[18,'mousedown',{button:2}],
        [52,'keyup','w'],[59,'mouseup',{button:2}]];
      for(let i=0;i<12;i++)events.push([2+i*1000/120,'mousemove',{movementX:15,movementY:-2}]);
      events.sort((a,b)=>a[0]-b[0]);
      for(let i=1;i<=hz/10;i++){
        const t=1000*i/hz;
        while(events.length&&events[0][0]<=t)send(...events.shift());
        frame(base+t);
      }
      const p=player,sample=[p.x,p.z,p.ads,p.yaw,p.pitch,p.swayX,camera.rotation.y];
      reference??=sample;
      check(p.z<startZ-.05&&p.ads>.2&&sample.every((v,i)=>near(v,reference[i])),'movement and turn at '+hz+' Hz');
    }
    fresh();player.auto=false;player.cooldown=.05;
    send(71,'mousedown',{button:0});send(78,'mouseup',{button:0});frame(base+100);
    check(shots===1&&near(player.shotAt,.075),'semi-auto tap after cooldown');
    fresh();send(94,'mousedown',{button:0});frame(base+100);
    check(shots===1&&near(player.shotAt,.1),'auto hold backdated');
    frame(base+200);check(shots===2,'held trigger cadence');
    fresh();_stepPressed.add('Digit2');send(1,'mousedown',{button:0});
    for(let i=1;i<=10;i++)frame(base+i*100);
    check(player.weapon===1&&!shots&&player.triggerGuard,'held through swap');
    send(1001,'mouseup',{button:0});send(1004,'mousedown',{button:0});frame(base+1016);
    check(shots===1,'fresh press after swap ignored');
    fresh(true);send(5,'mousemove',{movementX:25});send(19,'mousedown',{button:0});
    send(21,'mouseup',{button:0});send(22,'mousemove',{movementX:150});frame(base+100);
    check(near(Math.atan2(-muzzleDir.x,-muzzleDir.z),-.0306)&&player.yaw<-.2,'post-click movement steered shot');

    fresh();send(1,'mousemove',{movementX:10});send(4,'mousedown',{button:1});
    send(5,'mousemove',{movementX:110});frame(base+17);
    check(near(Math.atan2(-orderRay.x,-orderRay.z),-.0204),'squad mark missed turn');

    fresh(true);
    for(let i=1;i<=8;i++){
      const t=i*1000/240;
      send(t-1,'mousemove',{movementX:10});frame(base+t);
      check(near(camera.rotation.y,-.01224*i),'look skipped or doubled between ticks');
    }
    const lens=weapons.getObjectByName('Coated lens');
    weaponCam.updateMatrixWorld();
    const center=lens.getWorldPosition(new THREE.Vector3()).project(weaponCam);
    check(Math.hypot(center.x,center.y)<.001&&lens.material.uniforms.brightness.value>.99,'ADS zero');
    fresh();locked=false;
    check(!lens.material.uniforms.brightness.value,'visible hip dot');
    send(2,'mousemove',{movementX:20});frame(base+10);
    check(!player.yaw,'uncaptured hover');
    send(13,'mousemove',{movementX:18,movementY:-4,buttons:1});frame(base+20);
    check(near(player.yaw,-.03672)&&near(player.pitch,.00816),'drag look');
    send(21,'mousedown',{button:0});send(22,'keydown','w');releaseButtons();frame(base+100);
    check(!shots&&!isHeld('up')&&!leftDown,'stale press after pause');
    return {turn:reference[3],ads:reference[2]};
  }finally{
    releaseButtons();_stepPressed.clear();_pressed.clear();_clicks.clear();reset();
    prefs.sensitivity=sensitivity;
    ({state,_inStep,_muted,_seed,_frameStamp,_accumulator,locked,capture,renderView,_unlockSound}=prev);
  }
};
