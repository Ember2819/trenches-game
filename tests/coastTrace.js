// Sample the actual visible cabin, not just its parent. Replay the lead's
// poses on a second clock with variable (ordered) packet delivery times.
window.traceRide=(fps,night,replay=false)=>{
  _muted=_inStep=true;releaseButtons();chooseOperation(BOARDING,COAST);selection.primary=0;
  const V=THREE.Vector3,packets=[],stats=[];
  window.cabinLogs=[];
  const stations=[0,-1,1,-2,2],belt=a=>stations[a.station]*.79;
  const rel=new V(),was=new V(),delta=new V();
  for(const seat of replay?[0,-1,1]:[-1]){
    if(replay)fakeLAN(seat);
    _seed=5;setDeployment(night);reset();state='playing';
    if(seat>=0)beginLAN();
    _held.set('KeyW','w');_held.set('KeyD','d');
    const nodes=allies.map(({model:{root}})=>[root,...['Hips','Head','LeftHand','RightHand','LeftFoot','RightFoot','M4'].map(n=>root.getObjectByName(n))]);
    const sleeves=['Left sleeve root','Right sleeve root'].map(n=>weapons.getObjectByName(n));
    let i=0,k=0,acc=.003,last,err=0,foot=0,cam=0,jerk=0,eyeError=0,lag=0,missing=0,observed=0;
    const trace=[],peak=Array(11).fill(0),speed=Array(11).fill(0);
    let separation=0;
    while((coast.flying()||seat===0&&k<3020)&&state==='playing'&&k<3200){
      const dt=fps?1/fps:(12+i*19%34)*.001;
      acc+=dt;
      while(acc>=STEP){
        if(seat===1)while(packets.length&&packets[0].due<=k)packet(packets.shift());
        if(!seat&&k%4===0)packets.push({due:k+(k*13%11),score,elapsed,level,remaining,rescued,match:battle.pack(),doors:[],events:[],poses:squad.slice(0,1).concat(actors).map(snapMan),counters:[{}, {hits:0,kills:0}]});
        for(const a of squad)a.hp=100;
        update(STEP);acc-=STEP;k++;
      }
      if(!coast.flying()||!seat||seat===1&&k<14)continue;
      draw(dt,acc/STEP);i++;
      // The moving shadow pass updates world matrices every other
      // frame. Exercise the real skip path on the opposite frames.
      if(i%2)scene.updateMatrixWorld();
      else drawMovingShadows(false);
      weapons.updateMatrixWorld(true);weaponCam.updateMatrixWorld(true);
      const cabin=bird.root.children[0].matrixWorld.clone().invert();
      const local=o=>new V().setFromMatrixPosition(o.matrixWorld).applyMatrix4(cabin);
      const eye=local(camera),arms=sleeves.map(o=>new V().setFromMatrixPosition(o.matrixWorld).applyMatrix4(weaponCam.matrixWorldInverse).applyMatrix4(camera.matrixWorld).applyMatrix4(cabin));
      const mount=new V(-1.48,.864,belt(player));
      if(coast.track<22.35)eyeError=Math.max(eyeError,eye.distanceTo(mount.add(new V(0,1.48-.48*.53,0))));
      lag=Math.max(lag,new V().setFromMatrixPosition(bird.root.matrixWorld).distanceTo(bird.root.position));
      const row=nodes.map((parts,j)=>{
        const pose=[...parts.map(local),eye,...arms];
        const z=belt(allies[j]);
        pose.visible=parts[0].visible;
        if(!pose.visible)missing++;
        if(coast.track<22.35&&pose.visible){
          observed++;
          err=Math.max(err,pose[0].distanceTo(new V(-1.48,.864,z)));
          cam=Math.max(cam,Math.abs(eye.y-(.864+1.48-.48*.53)));
        }
        // During the intentional slide and descent every rider follows
        // the same path. Subtract that travel before measuring limb speed.
        if(pose.visible){
          rel.subVectors(eye,pose[0]);was.set(0,1.48-.48*.53,belt(player)-z);
          separation=Math.max(separation,rel.distanceTo(was));
        }
        if(last?.[j].visible&&pose.visible){
          jerk=Math.max(jerk,Math.abs(pose[0].z-last[j][0].z));
          for(let n=0;n<pose.length;n++){
            const anchor=n>=8?8:0;
            rel.subVectors(pose[n],pose[anchor]);was.subVectors(last[j][n],last[j][anchor]);
            delta.subVectors(rel,was);
            const d=delta.length();
            peak[n]=Math.max(peak[n],d);speed[n]=Math.max(speed[n],d/dt);
            if(n===5||n===6)foot=Math.max(foot,Math.abs(delta.y));
          }
        }
        return pose;
      });
      if(window.saveCabin)trace.push([score,coast.track,dt,...row.flatMap(parts=>[+parts.visible,...parts.flatMap(p=>p.toArray())])]);
      last=row;
    }
    if(window.saveCabin&&seat)window.cabinLogs.push(trace);
    if(seat)stats.push({fps,night,seat,frames:i,missing,observed,separationMM:separation*1000,lagMM:lag*1000,eyeMM:eyeError*1000,rootMM:err*1000,camMM:cam*1000,footMM:foot*1000,lateralMM:jerk*1000,peakMPS:speed.map(n=>+n.toFixed(3)),peakMM:peak.map(n=>Math.round(n*1000))});
  }
  releaseButtons();return stats;
};
