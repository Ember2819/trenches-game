// Listen at the real mixer boundary and sample the skinned soles on the same
// draw. Deliberately leave the gameplay phase unchanged during these runs.
window.checkFootsteps=()=>{
  const check=(ok,label)=>{if(!ok)throw Error('footsteps / '+label)};
  const original=boot,muted=_muted;
  let steps=[],contacts=0,deepest=0,highest=0,lastVolume;
  const plants=[];
  let kneeSpeed=0,air=0,drift=0,samples=0;
  state='playing';_muted=true;reset();
  boot=(volume,pan,foot)=>{
    check(foot.down&&foot.rise===0&&volume>0&&pan===stereo(foot),'plant and bearing');
    plants[+(foot.side>0)]=foot;
    steps.push(foot.side);lastVolume=volume;contacts++;
  };
  function walker(a,track=false){
    const {model}=a,{root}=model;
    Object.assign(a,{x:0,y:0,z:0,yaw:0,time:0,walk:0,phase:0,crouch:0,queue:null});
    root.visible=root.matrixWorldAutoUpdate=true;
    root.position.set(0,0,0);root.rotation.y=0;
    model.resetPose(a);model.update(1/60,a);
    const mesh=root.getObjectByProperty('isSkinnedMesh',true),v=new THREE.Vector3();
    const {position,skinIndex,skinWeight}=mesh.geometry.attributes;
    const soles=[[],[]];
    let low=Infinity;
    for(let i=0;i<position.count;i++)low=Math.min(low,position.getY(i));
    for(let i=0;i<position.count;i++)if(position.getY(i)<low+.022){
      let k=0;
      for(let j=1;j<4;j++)if(skinWeight.getComponent(i,j)>skinWeight.getComponent(i,k))k=j;
      const name=mesh.skeleton.bones[skinIndex.getComponent(i,k)].name;
      if(/Foot|ToeBase/.test(name))soles[+name.startsWith('Right')].push(i);
    }
    function gap(ids){
      let y=Infinity;
      for(const i of ids){
        mesh.getVertexPosition(i,v).applyMatrix4(mesh.matrixWorld);
        const w=wellAt(v.x,v.z);
        let floor=0;
        if(w){
          const back=(v.x-w.x)*w.side>.86,t=v.z*w.dir,n=Math.floor((t-8.7)*11/2.57);
          // Upper-storey view of the two flights, landing and slab lip.
          floor=n>=11?-1.91:back&&t<=9?-.0035:(back?-1-n:n-21)*1.91/11+.005;
        }
        y=Math.min(y,v.y-floor);
      }
      return y;
    }
    const joints=track&&['Left','Right'].map(side=>({
      toe:mesh.skeleton.getBoneByName(side+'ToeBase'),knee:mesh.skeleton.getBoneByName(side+'Leg'),
      previous:new THREE.Vector3()
    }));
    let prior=false;
    steps=[];plants.length=0;
    return (dt,hidden=false)=>{
      const start=steps.length,stairs=a.queue!=null;
      Object.assign(player,{x:a.x+2,y:a.y,z:a.z});
      root.position.set(a.x,a.y,a.z);root.rotation.y=a.yaw;
      root.visible=!hidden;a.time+=dt;
      if(hidden){model.footing(dt,a);return}
      model.update(dt,a);
      if(start===steps.length&&!stairs&&!track)return;
      root.updateMatrixWorld(true);mesh.skeleton.update();
      const solesY=soles.map(gap);
      deepest=Math.min(deepest,...solesY);
      // The contact point is fixed in world space. Check where the skin
      // and bones actually end up after the leg solver has limited reach.
      if(track)for(let i=0;i<2;i++){
        const {toe,knee,previous}=joints[i],foot=plants[i];
        v.setFromMatrixPosition(knee.matrixWorld);
        if(prior)kneeSpeed=Math.max(kneeSpeed,v.distanceTo(previous)/dt);
        previous.copy(v);
        if(!foot?.down)continue;
        air=Math.max(air,solesY[i]);
        if(foot.pitch>0)continue; // still rolling over the heel
        v.setFromMatrixPosition(toe.matrixWorld);
        drift=Math.max(drift,Math.hypot(v.x-foot.x,v.z-foot.z));samples++;
      }
      prior=true;
      for(let j=start;j<steps.length;j++)highest=Math.max(highest,solesY[+(steps[j]>0)]);
    };
  }
  try{
    const a=allies[0],b=foes[0],seed=_seed;
    function run(hz,speed,hidden=false){
      const frame=walker(a);
      for(let i=0;i<hz*4;i++){a.z-=speed/hz;frame(1/hz,hidden&&i>=hz&&i<3*hz)}
      check(steps.every((side,i)=>!i||side!==steps[i-1]),'alternating boots');
      return steps;
    }
    const slow=run(60,1.1),fast=run(60,4.6);
    check(slow.length>=7&&fast.length>=15,'walk and run');
    for(const hz of [20,144])check(run(hz,4.6,true).join()===fast.join(),'visibility handoff at '+hz);
    const frame=walker(b);
    b.walk=1;
    for(let i=0;i<240;i++){b.phase+=.4;frame(1/30)}
    check(!steps.length,'blocked against cover');
    for(let i=0;i<60;i++){b.yaw+=.036;frame(1/30)}
    check(steps.length>=4,'pivot');
    const count=steps.length;
    b.x+=8;b.walk=0;frame(1/30);
    evacuation=1;
    for(let i=0;i<60;i++){b.z-=.1;frame(1/30)}
    evacuation=0;
    check(steps.length===count&&_seed===seed,'relocation, flight and simulation RNG');
    const strafe=walker(b);
    for(let i=0;i<90;i++){b.x+=1.86/60;strafe(1/60)}
    const approach=steps.length,loud=lastVolume;
    for(let i=0;i<90;i++){b.crouch=damp(b.crouch,1,8,1/60);strafe(1/60)}
    check(approach>=4&&steps.length>approach&&lastVolume<loud,'settle into cover');
    const pivot=walker(a,true);
    for(let i=0;i<60;i++){a.yaw+=(Math.PI-a.yaw)*.1;pivot(1/60)}
    check(kneeSpeed<8,'knee pop during pivot '+kneeSpeed);
    const turn=walker(a,true);
    for(let i=0;i<175;i++){
      if(i<84)a.z-=2.48/60;
      else if(i<130){a.x+=2.48/60;a.yaw+=(-Math.PI/2-a.yaw)*.1}
      turn(1/60);
    }
    const reverse=walker(a,true);
    for(let i=0;i<190;i++){
      if(i<144)a.x+=(i<78?1:-1)*2.2/60;
      reverse(1/60);
    }
    check(samples>200&&drift<.018&&air<.018,'corner, reversal and stop '+samples+' / '+drift+' / '+air);
    // An active runner behind the camera should still be audible.
    for(const other of actors)other.active=other===a;
    Object.assign(player,{x:0,y:0,z:14,yaw:0,pitch:0});rememberPose(player);
    a.z=20;a.x=a.y=a.yaw=0;steps=[];
    for(let i=0;i<30;i++){
      rememberPose(a);a.z-=.09;a.time+=1/30;draw(1/30);
      check(!a.model.root.visible,'outside camera');
    }
    check(steps.length>=2,'offscreen runner');
    enter(1);
    for(const [hz,pause] of [[30],[60],[120],[60,65],[60,114]]){
      const climb=walker(a,true);
      queueOnStair(a,0);
      for(let i=0;i<4*hz&&a.queue!=null;i++){
        // Wait behind the player at the landing or on the return flight.
        const blocked=pause&&i>=pause&&i<pause+17,z=a.z;
        if(blocked)Object.assign(player,{x:a.x,y:a.y,z:z-.6*map.floors[level].down.dir});
        for(let j=0;j<120/hz;j++){rememberPose(a);climbWithSquad(a,STEP)}
        if(blocked)check(a.z===z,'wait on tread');
        climb(1/hz);
      }
      check(a.queue==null&&steps.length>=10,'stair cadence at '+hz);
    }
    check(deepest>-.012&&highest<.04,'sole clearance '+deepest+' / '+highest);
    check(kneeSpeed<17&&air<.04&&drift<.025,'climb '+kneeSpeed+' / '+air+' / '+drift);
    return {contacts,deepest,highest,kneeSpeed,air,drift,samples};
  }finally{
    boot=original;reset();_muted=muted;state='over';
  }
};
