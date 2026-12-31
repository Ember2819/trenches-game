// While the operator holds E, take the last step to the captive's shoulder.
// Use the normal player controller so the move can be interrupted, and never
// put the camera through the body just to reach a particular animation pose.
const rescue=(()=>{
  let subject=null,progress=0,focus=0,settled=false,delay=0,side=1,latched=false,engage=0;
  const steering={forward:0,strafe:0};
  const wrists=new THREE.Vector3();
  function reset(){
    if(subject)subject.releaseProgress=0;
    subject=null;progress=focus=delay=engage=0;latched=settled=false;
  }
  function cancel(){
    if(subject)subject.releaseProgress=0;
    if(progress>.08)delay=.24;
    latched=isHeld('interact');
    progress=0;settled=false;
  }
  function select(p){
    if(progress&&subject.bound&&dist(p,subject)<2.06)return subject;
    let best=null,nearest=Infinity;
    for(const a of civilians)if(a.bound){
      const d=dist(p,a),turn=Math.abs(wrap(angle(p,a)-p.yaw));
      if(d>=1.94||turn>1.82&&d>.72||!plan.sees(p,a,chest(p),.91))continue;
      const cost=d+turn*.6;
      if(cost<nearest){best=a;nearest=cost}
    }
    return best;
  }
  function guide(p,dt,allow){
    delay=Math.max(0,delay-dt);
    const pressed=isHeld('interact');
    if(!pressed)latched=false;
    if(!allow||latched||delay||!task?.bound||!p.ground||p.mantle||p.stair||!pressed){
      if(progress)cancel();
      // Let the broken ties fall into view before looking up again.
      if(!subject||subject.bound||delay<.22||!allow)focus=Math.max(0,focus-4.5*dt);
      if(!focus){subject=null;engage=0}
      return null;
    }
    const a=task,r=dist(p,a),delta=wrap(angle(p,a)-a.yaw);
    if(!progress){
      subject=a;side=delta<0?-1:1;
      strapSound(.74,-.26);
    }
    // Come around the outside of the kneeling body, rather than cutting
    // across its feet when the player approaches from the front.
    const arc=wrap(delta*side),around=arc<-.9?arc+2*Math.PI:arc;
    const bearing=a.yaw+side*Math.max(clamp(around,-.38,.38),around-.91);
    const radius=.73+.175*smoothStep(Math.abs(delta),.59,1.67);
    const dx=a.x+Math.sin(bearing)*radius-p.x,dz=a.z+Math.cos(bearing)*radius-p.z;
    const sn=Math.sin(p.yaw),cs=Math.cos(p.yaw),gain=Math.min(3.6,1/Math.max(.01,Math.hypot(dx,dz)));
    steering.forward=(-sn*dx-cs*dz)*gain;
    steering.strafe=(cs*dx-sn*dz)*gain;
    // The heading stays put on release. Ease the glance and shoulder drop
    // back to the player's previous pitch.
    const facing=wrap(angle(p,a)-p.yaw);
    if(r>.37)p.yaw+=clamp(facing*11,-5.4,5.4)*dt;
    const inReach=r<.83&&r>.58&&Math.abs(delta)<.58&&Math.abs(facing)<.36;
    if(inReach)settled=true;
    const old=progress;
    progress=Math.min(settled?1:.205,progress+dt/1.56);
    focus=Math.min(1,focus+2.6*dt);
    engage=smoothStep(progress,.19,.46);
    a.releaseProgress=progress;
    if(old<.48&&progress>=.48)strapSound(.68,-.22);
    p.cooldown=Math.max(p.cooldown,.245);
    return steering;
  }
  function view(p){
    if(!focus||!subject||downTime>=0)return;
    const a=subject,weight=smoothStep(focus,0,1);
    // Look past the near shoulder. At rest the hands are just below the
    // centre of the frame, allowing a view of the person's response.
    const z=dist(p,a),dip=Math.atan2(camera.position.y-.76,Math.max(.32,z-.23));
    const forward=weight*(.044+.019*engage);
    camera.position.x-=Math.sin(p.yaw)*forward;
    camera.position.z-=Math.cos(p.yaw)*forward;
    let pitch=dip;
    if(engage&&a.model.root.visible){
      a.model.restraintPoint(wrists);
      pitch=mix(pitch,Math.atan2(camera.position.y-wrists.y,dist(camera.position,wrists))-.065,engage*.91);
      camera.rotation.y+=wrap(angle(camera.position,wrists)-camera.rotation.y)*weight*engage*.75;
    }
    camera.rotation.x=mix(camera.rotation.x,-pitch,weight*.98);
    camera.rotation.z-=weight*side*.045;
  }
  function complete(){
    progress=0;delay=.39;settled=false;latched=true;
    subject.releaseProgress=0;
    subject.riseTime=.46;
    releaseTie();
  }
  return {select,reset,cancel,guide,view,complete,
    get progress(){return progress},
    get focus(){return focus},
    get latched(){return latched},
    get engaged(){return latched||!!focus},
    get subject(){return subject}
  };
})();
