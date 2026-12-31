// Exercise muzzle, gas, action and tracer in the same order as a live draw.
window.checkBallisticFX=()=>{
  const check=(ok,why)=>{if(!ok)throw Error('NPC fire / '+why)};
  const V=THREE.Vector3,M=THREE.Matrix4;
  const glow=scene.getObjectByName('Sparks and tracers'),dust=scene.getObjectByName('Dust and chips');
  const pool=['Spent rifle cases','Spent pistol cases','Spent shells'].map(k=>scene.getObjectByName(k));
  const vertex=(m,i)=>new V().fromBufferAttribute(m.geometry.attributes.position,i);
  const middle=(m,i,j)=>vertex(m,i).lerp(vertex(m,j),.5);
  const count=m=>m.geometry.drawRange.count/6;
  const spent=m=>{const matrix=new M();m.getMatrixAt(0,matrix);return new V().setFromMatrixPosition(matrix)};
  _muted=true;state='playing';reset();
  const seed=_seed;
  let boreError=0,portError=0;
  function place(a,x,z,crouch=0,pitch=0){
    resetEffects();ejected.clear();
    for(const b of actors)b.active=b.model.root.visible=a===b;
    const {model}=a,{root}=model;
    Object.assign(a,{x,z,y:floorY(x,z),yaw:0,pitch,crouch,aim:1,reload:-1});
    rememberPose(a);root.position.set(x,a.y,z);root.rotation.y=0;root.matrixWorldAutoUpdate=true;
    model.resetPose(a);
    camera.position.set(x+.68,a.y+1.52,z-.77);
    camera.lookAt(x,a.y+1.35,z-.6);camera.updateMatrixWorld();
    player.x=camera.position.x;player.z=camera.position.z;
    let gun;root.traverse(o=>{if(o.isSprite&&o.position.z<-.6)gun=o.parent});
    return gun;
  }
  function frame(a,dt){
    a.time+=dt;a.model.root.position.set(a.x,a.y,a.z);a.model.update(dt,a);
    effects(dt);ejected.update(dt);
  }
  function fire(a){a.model.fire();discharge(a)}
  // The muzzle discs and exposed bolt faces are in weapon-local metres.
  for(const [type,a] of [...foes.slice(0,4),allies[2]].entries()){
    const pump=type===2,short=type===1,brass=pool[pump?2:short?1:0];
    const gun=place(a,pump?9:0,pump?-9.6:22,type%2,pump?.24:-.12);
    const bore=new V(0,[.001,.004,.013,.011,0][type],[-.918,-.655,-1.0012,-1.06,-.871][type]);
    fire(a);
    // Change the pose after the fixed-step shot, including a step up.
    a.z-=.014;a.y=floorY(a.x,a.z);a.yaw+=.065;a.model.root.rotation.y=a.yaw;
    frame(a,.008);
    check(count(glow)>=2&&count(dust)===2&&!brass.count,'ignition '+type);
    const local=p=>gun.worldToLocal(p);
    const start=local(middle(glow,4,5)),end=local(middle(glow,6,7));
    boreError=Math.max(boreError,start.distanceTo(bore));
    check(boreError<.00001&&Math.hypot(end.x,end.y-bore.y)<.00001&&end.z<bore.z-.05,'jet '+type);
    const point=new V(),gas=local(middle(dust,0,2));
    check(shotFX.light(a,point)&&point.distanceTo(middle(glow,0,2))<.00001,'local light '+type);
    check(gas.z<bore.z&&gas.z>bore.z-.04&&Math.hypot(gas.x,gas.y-bore.y)<.005,'vapor '+type);
    if(pump){
      for(let j=1;j<37;j++)frame(a,.008);
      check(!brass.count&&gun.children[2].position.z<.062,'pump pulling back');
      frame(a,.004);
      check(gun.children[2].position.z>=.062,'open pump');
    }else frame(a,short?.006:.009);
    check(brass.count===1,'one case '+type);
    const port=[[.02,.017,-.355],[.023,.017,-.335],[.021,.009,-.36],[.025,-.005,-.36],[.0164,.003,-.414]][type];
    const first=local(spent(brass));
    portError=Math.max(portError,first.distanceTo(new V(...port)));
    check(portError<.002,'port '+type);
    frame(a,.045);frame(a,.015);
    check(local(spent(brass)).x>first.x+.075&&!glow.visible&&dust.visible,'separation '+type);
    for(let j=0;j<10;j++)frame(a,.065);
    check(!dust.visible&&!glow.visible&&brass.count===1,'no persistent gas or double feed '+type);
  }
  // A last shot racks during reload. Exercise a slow draw across the stroke.
  const pump=foes[2];
  place(pump,0,22);fire(pump);
  for(let i=1;i<=24;i++){pump.reload=i*.1/2.65;frame(pump,.1)}
  check(!pool[2].count,'no automatic extraction during shell loading');
  pump.reload=.951;frame(pump,.1);
  check(pool[2].count===1,'extraction on reload stroke');
  const rifle=foes[0];
  place(rifle,-1.95,9.38);fire(rifle);frame(rifle,.008);
  check(!glow.visible&&!dust.visible&&!shotFX.light(rifle,new V()),'no muzzle through reception pillar');
  place(rifle,0,22);fire(rifle);rifle.model.root.visible=false;frame(rifle,.03);
  rifle.model.root.visible=true;frame(rifle,.01);
  check(!glow.visible&&!dust.visible&&!pool[0].count,'culled shot stays gone');
  // The simulation hits the pillar inside one tick. A selected glint
  // must end there and cannot keep travelling on the following frame.
  place(rifle,-1.95,12.6);
  let traces=0;
  for(let i=0;i<24;i++){
    fire(rifle);
    const r=launch(rifle,rifle.x,1.42,rifle.z,0,0,-1,676,19);
    tracer(rifle,r);advanceRounds(STEP);frame(rifle,STEP);
    check(!r.life&&Math.abs(r.z-8.805)<.001,'round hits pillar');
    if(count(glow)>4){
      const head=middle(glow,18,19);
      check(head.z>=r.z&&head.distanceTo(r)<.027,'glint terminates on cover');
      traces++;
    }
    frame(rifle,STEP);check(count(glow)===4,'no glint beyond impact');
    frame(rifle,.09);frame(rifle,.02);
  }
  check(traces>0&&traces<24,'occasional glints');
  // Start in the clear, walk the stock up to the pillar and back out.
  // Read both wrists on the moving rig, after the hand and recoil passes.
  for(const a of [allies[0],...foes.slice(0,4)]){
    const gun=place(a,-1.98,10.52),root=a.model.root;
    const hand=side=>gun.worldToLocal(root.getObjectByName(side+'Hand').getWorldPosition(new V()));
    const left=hand('Left'),right=hand('Right'),previous=new THREE.Quaternion();
    const barrel=new V(0,0,gun.children.find(o=>o.isSprite).position.z+.081);
    for(let i=0;i<120;i++){
      rememberPose(a);plan.slide(a,0,(i<44?-1:i>60?1:0)*.04,.268);
      a.walk=i<44||i>60?1:0;frame(a,1/60);
      const at=gun.getWorldPosition(new V()),q=gun.getWorldQuaternion(new THREE.Quaternion());
      const d=barrel.clone().applyQuaternion(q);
      check(plan.trace(at.x,at.y,at.z,d.x,d.y,d.z,1)===1,'barrel crossed pillar');
      check(!i||previous.angleTo(q)<.2,'abrupt change of carriage');previous.copy(q);
      check(left.distanceTo(hand('Left'))<.015&&right.distanceTo(hand('Right'))<.002,'hands left grips');
      if(i===55)check(d.y<-.5,'tucked at cover');
      if(i===119)check(Math.abs(d.y)<.06,'back on sights');
    }
  }
  // A right shoulder behind the corner can obscure the bore even with
  // a clear shot from the centre. The gun must stay trained on the target.
  const a=allies[0],weapon=place(a,-2.4,9.12);
  a.target={x:-3.22,z:4.3,hp:100};
  a.model.root.rotation.y=a.yaw=angle(a,a.target);
  for(let i=0;i<18;i++)frame(a,1/60);
  fire(a);frame(a,.008);
  const origin=weapon.getWorldPosition(new V()),axis=new V(0,0,-1).transformDirection(weapon.matrixWorld);
  check(plan.trace(origin.x,origin.y,origin.z,axis.x,axis.y,axis.z,1)===1,'clear corner');
  check(axis.angleTo(new V(a.target.x,1.44,a.target.z).sub(origin))<.09,'corner shot alignment');
  check(_seed===seed,'simulation seed unchanged');
  reset();state='over';
  return {boreError,portError,traces};
};
