// Exercise the LAN-facing fields directly, including snapshots between
// physics ticks. Uses the same disposable page as the other actor drills.
window.checkActorMotion=()=>{
  const old={state,muted:_muted,step:_inStep,seed:_seed};
  const V=THREE.Vector3,check=(ok,label)=>{if(!ok)throw Error('actor motion / '+label)};
  let frames=0,worstGrip=0,narrowest=2,highestStep=0,leastLean=1;
  try{
    state='playing';_muted=_inStep=true;reset();
    const {model}=allies[0],{root}=model;
    root.visible=root.matrixWorldAutoUpdate=true;
    const body=root.getObjectByProperty('isSkinnedMesh',true);
    const gun=root.getObjectByName('Reload').parent.children.find(o=>o.children.some(c=>c.isSprite));
    const reload=root.getObjectByName('Reload'),spent=root.getObjectByName('Dropped');
    const world=n=>root.getObjectByName(n).getWorldPosition(new V());
    const local=n=>gun.worldToLocal(world(n));
    const axis=()=>new V(0,0,-1).transformDirection(gun.matrixWorld);
    let s;
    function frame(dt=1/60){
      s.time+=dt;root.position.set(s.x,s.y,s.z);root.rotation.y=s.yaw;
      model.update(dt,s);root.updateMatrixWorld(true);frames++;
    }
    function start(values){
      s={...allies[0],human:true,x:0,y:0,z:22,yaw:0,pitch:0,ground:true,peekX:0,peekZ:0,
        time:2,walk:0,phase:0,aim:1,crouch:0,sling:0,reload:-1,hp:100,primary:0,secondary:0,weapon:0,rounds:20,...values};
      root.position.set(s.x,s.y,s.z);root.rotation.y=0;
      camera.position.set(0,1.4,23);
      model.resetPose(s);frame();
    }
    const shapes=new Set(),slots=['M4','Viper 9','Kestrel 7.62','M17','Desert Eagle .50','M1911 .45','G18C','Marshal .357'];
    const hand=['LeftHand','RightHand'];
    // Cross the distance thresholds with each outfit. All the lower detail
    // indices must refer to the same skin, including the drone case variant.
    let kitTriangles=0;
    for(const a of [...allies,...foes.slice(0,4)]){
      const {root}=a.model;
      const skin=root.getObjectByProperty('isSkinnedMesh',true);
      const gear=skin.parent.children.find(m=>m.isSkinnedMesh&&m!==skin);
      const pose={...a,x:0,y:0,z:22,yaw:0,time:1,hp:100,aim:.5,primary:0,secondary:0};
      root.visible=root.matrixWorldAutoUpdate=true;
      root.position.set(0,0,22);root.rotation.y=0;
      const at=z=>{
        camera.position.set(0,1.5,z);pose.time+=1/60;
        a.model.update(1/60,pose);
        return gear.geometry;
      };
      a.model.resetPose(pose);
      for(const bank of a.kind==='ally'?[0,CASES]:[0]){
        pose.secondary=bank;
        const near=at(23),mid=at(22+Math.max(4,target.viewport.w*camera.projectionMatrix.elements[5]/236)),far=at(110);
        check(near.shadowGeometry===mid.shadowGeometry&&near.shadowGeometry===(far.shadowGeometry||far),'consistent gear shadow');
        check(near.attributes.position===mid.attributes.position&&near.index.count>mid.index.count&&mid.index.count>far.index.count,'glove detail');
        check(far.attributes.skinWeight===near.attributes.skinWeight&&gear.skeleton===skin.skeleton,'shared skin');
        const valid=new Set(near.index.array);
        check(mid.index.array.every(id=>valid.has(id))&&far.index.array.every(id=>valid.has(id)),'wrong costume at distance');
        check(far.index.count<near.index.count*.5,'distant gear reduction');
        check(at(23)===near,'restore gear');
        if(!bank)kitTriangles+=far.index.count/3;
      }
    }
    // On alternate frames the renderer reuses the shadow texture. Read the
    // actual matrices directly: getWorldPosition would refresh a stale pose.
    start({});
    const skull=root.getObjectByName('Head'),priorX=skull.matrixWorld.elements[12];
    root.position.x+=.041;
    drawMovingShadows(false);
    check(Math.abs(skull.matrixWorld.elements[12]-priorX-.041)<1e-6,'pose between shadows');
    start({});
    const service=root.getObjectByName('M4'),finish=service.material;
    for(let slot=0;slot<slots.length;slot++){
      const loadout={primary:Math.min(slot,2),weapon:+(slot>=3),secondary:Math.max(0,slot-3)},wheel=slot===7;
      start(loadout);
      const mesh=root.getObjectByName(slots[slot]),{bore,port,short}=gun.userData.firearm;
      check(mesh===service&&mesh.parent===gun,'stable receiver '+slot);
      check(short===(slot===1||slot>=3)&&port[2]>bore[2],'case and bore '+slot);
      const full=mesh.geometry;
      const slide=gun.children.find(o=>o.isMesh&&o!==mesh);
      if(slot===4){
        const bounds=new THREE.Box3().setFromBufferAttribute(full.attributes.position);
        check(Math.abs(bore[2]-bounds.min.z)<.0001&&bore[2]<-.69,'fixed muzzle');
        check(local('RightTip').distanceTo(new V(0,-.039,-.53))<.018,'trigger contact');
        check(slide.material===mesh.material&&slide.layers.mask===mesh.layers.mask,'moving slide shadow');
      }
      shapes.add(full);
      camera.position.z=90;frame();
      check(mesh.geometry.index.count<full.index.count,'reduced geometry '+slot);
      camera.position.z=23;frame();
      check(mesh.geometry===full,'restore detail '+slot);
      const feet=['LeftToeBase','RightToeBase'].map(world),head=world('Head'),grips=hand.map(local);
      for(const sign of [-1,1]){
        if(sign>0)start(loadout);
        s.peekX=sign*.48;
        for(let j=0;j<18;j++)frame();
        const shift=sign*(world('Head').x-head.x);
        leastLean=Math.min(leastLean,shift);
        check(shift>.33&&Math.abs(axis().x)<.03,'lean and barrel '+slot);
        check(world('LeftToeBase').distanceTo(feet[0])<.009&&world('RightToeBase').distanceTo(feet[1])<.009,'planted lean');
        for(let j=0;j<90;j++){
          s.crouch=.5-.5*Math.cos(j*Math.PI/45);
          s.pitch=1.2*Math.sin(j*Math.PI/45);s.peekX=sign*(.48-.086*s.crouch);frame();
          for(let h=0;h<2;h++)worstGrip=Math.max(worstGrip,local(hand[h]).distanceTo(grips[h]));
        }
      }
      s.pitch=s.peekX=s.crouch=0;s.aim=.52;
      for(let j=0;j<22;j++)frame();
      check(axis().z<-.996,'hip-fire bearing '+slot);
      const before=axis().y;
      model.fire();frame();
      check(axis().y>before+.015,'recoil '+slot);
      if(slot>=3&&!wheel)check(slide.position.z>.035,'slide stroke '+slot);
      if(wheel){for(let j=0;j<20;j++)frame();check(Math.abs(slide.rotation.z-Math.PI/3)<1e-6,'one chamber a shot')}
      for(let j=0;j<55;j++)frame();
      check(Math.abs(axis().y-before)<.015,'recovery '+slot);
      if(slot>=3&&!wheel){
        check(!slide.position.z,'slide return '+slot);
        s.rounds=0;frame();
        check(slide.position.z>.04,'empty lock '+slot);
      }
      s.human=false;s.reload=.18;frame();
      if(wheel)check(!reload.visible&&slide.rotation.z>1.6&&slide.position.x<-.02&&mesh.geometry===full,'crane out');
      else check(reload.visible&&mesh.geometry!==full,'withdraw '+slot);
      s.reload=.23;frame();
      check(!reload.visible&&(wheel||spent.visible),'release '+slot);
      s.reload=.49;frame();check(reload.visible,'spare '+slot);
      s.reload=.74;frame();check(!reload.visible&&mesh.geometry===full,'seat '+slot);
      if(wheel){
        s.reload=.76;frame();check(slide.position.x===0&&slide.rotation.z<1.1,'crane home');
      }else if(slot>=3){
        check(slide.position.z>.04,'lock through seat '+slot);
        s.reload=.85;frame();check(!slide.position.z,'release catch '+slot);
      }
      const dropped=spent.geometry,material=spent.material;
      s.reload=-1;s.weapon=0;s.primary=undefined;frame();
      check(spent.geometry===dropped&&spent.material===material&&service.material===finish,'stowed magazine '+slot);
    }
    check(shapes.size===slots.length&&worstGrip<.003,'weapon selection or palm slip '+worstGrip);
    const shadow=scene.getObjectByName('Operator'),proxy=shadow.getObjectByName('Sidearm shadow');
    const pose={...player,weapon:1,secondary:1,mag:0,reload:.18};
    operator.update(pose,1/60,1);
    const eagle=shadow.getObjectByName(slots[4]);
    check(eagle.visible&&!proxy.visible&&eagle.layers.mask===2,'operator sidearm');
    check(shadow.getObjectByName('Reload').visible,'operator reload');
    pose.secondary=0;pose.reload=-1;operator.update(pose,1/60,1);
    check(proxy.visible&&!eagle.visible&&!shadow.getObjectByName('Reload').visible,'restore M17');
    // Repeat every second render sample, like a 30 Hz LAN stream. Both
    // hands must meet at the stow pose on the actual change of weapon.
    for(const secondary of [0,1])for(let from=0;from<2;from++){
      if(!from)start({primary:2,secondary,aim:.52});
      let prior;
      for(let j=0;j<=52;j++){
        s.sling=.5-.5*Math.cos(Math.floor(j/2)*Math.PI/13);
        if(j===26){prior=hand.map(world);s.weapon=1-from}
        frame();
        if(j===26)for(let h=0;h<2;h++)check(world(hand[h]).distanceTo(prior[h])<.006,'handoff '+h);
      }
      let grabs=0,holding=false;
      for(let j=0;j<=120;j++){
        s.reload=Math.floor(j/2)/60;frame();
        if(reload.visible&&!holding)grabs++;
        holding=reload.visible;
      }
      check(grabs===2&&spent.visible&&!holding,'sparse reload '+from);
      s.reload=-1;frame();
    }
    for(const speed of [1.54,1.66,2.2,3.08]){
      start({crouch:+(speed===1.54),primary:1,walk:1});
      let last=world('Head');
      for(let j=0;j<170;j++){
        if(j<144)s.x+=(j<72?speed:-speed)/60;
        frame();
        const gap=world('RightFoot').x-world('LeftFoot').x;
        narrowest=Math.min(narrowest,gap);
        const head=world('Head');
        highestStep=Math.max(highestStep,Math.abs(head.y-last.y));
        last=head;
      }
    }
    check(narrowest>.07&&highestStep<.05,'lateral plant '+narrowest+' / '+highestStep);
    // A drop with no horizontal movement must not need a new stride to
    // unstick a foot from the old support height.
    start({y:.96});
    const toes=['LeftToeBase','RightToeBase'],height=toes.map(n=>world(n).y-s.y);
    s.ground=false;
    for(let j=1;j<=22;j++){s.y=.96*(1-(j/22)**2);frame()}
    s.ground=true;
    for(let j=0;j<32;j++)frame();
    for(let j=0;j<2;j++)check(Math.abs(world(toes[j]).y-height[j])<.006,'landing '+j);
    start({primary:2,peekX:.48});
    const torso=world('Spine01'),ray={x:torso.x,y:torso.y+.15,z:torso.z+2,dx:0,dy:-.075,dz:-1};
    const hit=model.intersect(s,ray,4);
    check(hit?.distance<3&&!hit.head,'leaning contact');
    Object.assign(s,{hp:52,impactX:0,impactZ:-1,strikeX:ray.x,strikeY:ray.y+ray.dy*hit.distance,strikeZ:ray.z-hit.distance});
    model.hit(s);frame();
    const marks=body.children.find(o=>o.isSkinnedMesh);
    check(marks?.visible&&marks.geometry.drawRange.count>0,'surface response');
    for(const a of Object.values(marks.geometry.attributes))check(a.array.every(Number.isFinite),'finite marks');
    start({weapon:1,primary:2});
    check(!marks.visible,'respawn clear');
    for(const secondary of [0,1]){
      if(secondary)start({sidearm:true,primary:2,secondary});
      s.hp=0;
      for(let j=1;j<=105;j++){s.death=Math.min(1,j/34.2);frame(1/30)}
      check(model.settled&&gun.matrixWorld.elements.every(Number.isFinite),'sidearm fall');
    }
    return {frames,worstGrip,leastLean,narrowest,highestStep,kitTriangles};
  }finally{
    reset();state=old.state;_muted=old.muted;_inStep=old.step;_seed=old.seed;
  }
};
