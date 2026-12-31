// The chest lens should see the boots below it, and the sun should project
// the operator onto nearby surfaces. The figure shares one skeleton between
// both views. It is never an AI actor or an extra ballistic target.
function createOperator(models){
  const T=THREE,figure=models.person('ally',0,null,true),root=figure.root;
  const {mesh:body,rifle,blob,carbine,batch}=figure.uniform;
  const carrier=new T.Group();
  carrier.name='Operator';carrier.add(root);scene.add(carrier);
  const full=[];
  root.traverse(m=>{
    if(m.isMesh||m.isSprite){
      if(m.material.transparent)m.layers.disableAll();
      else{m.layers.set(1);full.push(m)}
    }
  });
  blob.layers.set(0);
  // Reuse skin weights, attributes and cloth from the service uniform.
  // A separate index list stops the near plane cutting through the chest.
  const g=new T.BufferGeometry(),source=body.geometry;
  for(const k in source.attributes)g.setAttribute(k,source.attributes[k]);
  const y=source.attributes.position,ids=source.index.array,visible=[];
  const waist=-body.position.y;
  const allowed=body.skeleton.bones.map(b=>/Hips|Leg|Foot|Toe|Spine/.test(b.name));
  const weights=g.attributes.skinWeight.array,joints=g.attributes.skinIndex.array;
  const torso=new Uint8Array(y.count);
  for(let j=0;j<y.count;j++){
    let lower=0;
    for(let k=j*4;k<j*4+4;k++)if(allowed[joints[k]])lower+=weights[k];
    torso[j]=+(lower>127);
  }
  for(let j=0;j<ids.length;j+=3){
    if(torso[ids[j]]&&torso[ids[j+1]]&&torso[ids[j+2]]&&(y.getY(ids[j])+y.getY(ids[j+1])+y.getY(ids[j+2]))/3<waist)
      visible.push(ids[j],ids[j+1],ids[j+2]);
  }
  g.setIndex(visible);
  const legs=new T.SkinnedMesh(g,body.material);
  legs.name='Lower uniform';legs.position.copy(body.position);legs.quaternion.copy(body.quaternion);
  legs.bind(body.skeleton,body.bindMatrix);legs.boundingSphere=body.boundingSphere;
  legs.receiveShadow=true;body.parent.add(legs);
  // A padded belt joins the legs below the camera. Closed upper edges
  // and pouch lids keep the lining hidden as the wearer leans over.
  const b=batch();
  const belt=0x504b39,strap=0x685f48,edge=0x3a3930,rig=0x464333;
  b.form(0,0,0,[[-.066,.181,.139,0,.31],[-.045,.202,.156,0,.55],
    [-.035,.212,.164,0,.82],[.011,.207,.158,0,.95],[.017,.202,.156],[.044,.187,.151,0,.53],
    [.089,.188,.153,0,.61]],24,belt,2,0,0,0,.88);
  b.form(0,.053,0,[[-.043,.19,.163,0,.33],[-.034,.193,.172,0,.68],[-.027,.21,.183,0,.86],
    [.012,.214,.177,0,.92],[.029,.204,.17,0,.74],[.071,.198,.157],
    [.098,.187,.151,0,.82],[.125,.166,.14]],28,rig,2,0,0,0,.74,.34);
  b.box(0,-.012,-.17,.096,.052,.024,edge,0);
  b.box(.002,-.012,-.185,.055,.032,.013,0x757364,0);
  for(const side of [-1,1]){
    for(let j=0;j<3;j++){
      const a=.36+.33*j,cs=Math.cos(a),sn=Math.sin(a);
      b.box(.202*sn*side,-.014,-.16*cs,.031,.066,.016,strap,2,0,-a*side,0);
    }
    const x=side*.073,a=-side*.19,cs=Math.cos(a),sn=Math.sin(a),height=side<0?.127:.119;
    const point=(u,y,v)=>[x+u*cs+v*sn,y,-.176+v*cs-u*sn];
    const bar=(u,y,v,w,h,d,c,t=2)=>b.box(...point(u,y,v),w,h,d,c,t,0,a);
    b.form(x,.036,-.176,[[-.043,.044,.021,0,.24],[-.039,.05,.027,0,.64],[-.03,.051,.029],
      [.053,.053,.029],[.064,.052,.027],[.069,.046,.024]],16,0x5b543d,2,0,a,.02*side,.31,.1);
    for(let j=0;j<3;j++)bar(0,.009+j*.033,0,.111,.018,.061,j===2?strap:belt);
    // Stamped base plate under a tensioned shock cord. The end tabs and
    // keeper sit at different heights on the two magazines.
    b.form(x,height,-.176,[[-.034,.042,.015,0,.31],[-.009,.043,.016,0,.58],
      [-.007,.046,.018,0,.95],[-.004,.046,.018],[0,.044,.016]],16,0x383a35,0,0,a,0,.24);
    bar(0,height+.0005,0,.062,.002,.021,0x242623,0);
    for(const end of [-1,1]){
      bar(end*.019,height+.0015,0,.022,.002,.013,0x42433d,0);
      bar(end*.037,height+.001,0,.002,.002,.023,0x262724,0);
      const k=end*.007;
      b.sweep([point(k,.07,-.032),point(k,height+.002,-.018),point(k,height+.004,-.013),
        point(k,height+.004,.017),point(k,.084,.032)],[.0024,.0026,.0026,.0025,.0025],6,0x373827);
    }
    bar(0,height+.005,.006,.022,.005,.04,0x6e644c);
    bar(0,height+.008,.018,.017,.002,.007,0x423f33);
  }
  const band=b.finish(body.parent);
  band.name='Belt and lower vest';

  // Pistol silhouette in the same grip frame as the braced hands. The
  // shadow texel is 39 mm across, so only the slide and grip resolve.
  const side=batch();
  side.box(0,-.006,-.54,.036,.045,.205,edge);
  side.box(0,-.068,-.477,.033,.099,.052,edge,0,-.22);
  const pistol=side.finish(rifle);
  pistol.name='Sidearm shadow';pistol.layers.set(1);

  // The actor solves a level stance. Lean the spine about the hips, then
  // let the shoulders counter-rotate so both hands keep their grips and
  // a low muzzle doesn't swing across the wearer's legs.
  const frame=rifle.parent,lower=body.getObjectByName('Spine02'),upper=body.getObjectByName('Spine');
  const hipInv=lower.parent.getWorldQuaternion(new T.Quaternion()).invert();
  const back=upper.parent.getWorldQuaternion(new T.Quaternion()),backInv=back.clone().invert();
  const seat=lower.position.clone(),collar=upper.getWorldPosition(new T.Vector3()),rest=upper.quaternion.clone();
  const axis=new T.Vector3(),pivot=new T.Vector3(),tilt=new T.Quaternion(),roll=new T.Quaternion(),q=new T.Quaternion();
  const levelAt=new T.Vector3(),levelTurn=new T.Quaternion();
  let leaning=false;
  function lean(amount){
    leaning=true;levelAt.copy(frame.position);levelTurn.copy(frame.quaternion);
    const bend=-.64*amount;
    axis.set(0,0,1).applyQuaternion(q.copy(body.parent.quaternion).invert());
    tilt.setFromAxisAngle(axis,bend);
    axis.applyQuaternion(hipInv);
    q.setFromAxisAngle(axis,bend);
    lower.position.applyQuaternion(q);lower.quaternion.premultiply(q);

    // Turn about the bore at the collar. Apply the same transform to
    // the weapon frame and the upper spine in their respective spaces.
    axis.set(0,0,1).applyQuaternion(rifle.quaternion);
    roll.setFromAxisAngle(axis,-.237*amount);
    pivot.copy(collar).applyQuaternion(frame.quaternion).add(frame.position).applyQuaternion(tilt);
    q.copy(frame.quaternion).invert().multiply(tilt.invert()).multiply(frame.quaternion).multiply(roll);
    upper.quaternion.premultiply(q.premultiply(backInv).multiply(back));
    frame.quaternion.multiply(roll);
    frame.position.copy(collar).applyQuaternion(frame.quaternion).negate().add(pivot);
  }

  const pose={hp:100,crouch:0,walk:0,phase:0,time:0,aim:0,pitch:0,yaw:0,reload:-1,air:0};
  let last,storey,lastShot=-1;
  function update(p,dt,alpha){
    if(evacuation>0||lan.watching||coast.secure&&p.onboard){carrier.visible=root.visible=false;return}
    const fresh=last!==p||storey!==level||!carrier.visible;
    last=p;storey=level;carrier.visible=root.visible=true;
    // The lens is forward of the pelvis. Ease the hips into a fast
    // change of direction so a mouse turn doesn't throw a boot sideways.
    const delta=wrap(p.yaw-pose.yaw);
    pose.yaw=p.yaw-(fresh?0:clamp(delta*Math.exp(-dt*22),-.42,.42));
    const remote=!!fpv.flying(p.drone);
    if(remote&&dist(camera.position,p)<.58&&Math.abs(camera.position.y-p.y-1)<1.1)root.visible=false;
    if(remote!==pose.remote){
      for(const m of full)if(m!==blob)remote?m.layers.enable(0):m.layers.disable(0);
      pose.remote=remote;
    }
    pose.drone=p.drone;
    const a=pose.yaw,offset=p.drone?0:.304;
    const x=mix(p.previousX,p.x,alpha)+Math.sin(a)*offset;
    const z=mix(p.previousZ,p.z,alpha)+Math.cos(a)*offset;
    const y=mix(p.previousY,p.y,alpha);
    root.position.set(x,p.stair?y:0,z);root.rotation.y=a;
    carrier.position.set(0,y-root.position.y,0);
    // The collision hull clears the lip before the shoulders rise. Keep
    // the knees below the lens and transfer weight to the bracing arm,
    // leaving room for the slung muzzle alongside the right thigh.
    if(p.mantle?.hand){
      const m=p.mantle,shift=.122*p.climb;
      carrier.position.x=-Math.cos(m.yaw)*shift;
      carrier.position.z=Math.sin(m.yaw)*shift;
      carrier.position.y-=clamp(p.fold-.19*p.climb,0,Math.max(0,y-m.y));
    }
    pose.x=x;pose.z=z;pose.y=root.position.y;
    pose.time=p.time;pose.walk=p.walk;pose.phase=p.phase;
    // Use the same stair approach as a squadmate before the lens crosses
    // the first riser. Otherwise an in-flight boot can inherit several
    // treads of height at once, halfway through a flat-ground stride.
    pose.queue=p.ground&&p.walk>.05&&wellAt(x+.4*p.vx,z+.4*p.vz)?0:null;
    pose.aim=(.74+.26*p.ads)*(1-.5*(p.sprint||0))*(1-p.sling);
    pose.pitch=clamp(p.pitch+p.recoil,-1.16,.84);
    const air=p.ground?0:clamp(.65+Math.min(p.vy*.14,.35),0,1);
    pose.air=fresh?air:damp(pose.air,air,p.ground?32:15,dt);
    pose.crouch=clamp(p.crouch+p.climb*.45,0,1);
    pose.sidearm=p.weapon===1||!!p.sidearm;
    pose.primary=p.primary;
    pose.secondary=p.secondary;
    pose.rounds=p.mag;
    pose.sling=p.secondary?p.sling:0;
    pose.draw=p.draw;pose.shotAt=p.shotAt;
    // The other pistols use the same low-detail frame, magazine and moving slide
    // as a distant teammate. Only the M17 uses the solid shadow proxy.
    pose.knife=p.knife;pose.cutAt=p.cutAt;pose.cutKind=p.cutKind;
    pistol.visible=pose.sidearm&&!pose.secondary&&!p.knife;carbine.visible=!pistol.visible;
    pose.reload=pistol.visible?-1:p.reload;
    pose.death=Math.max(0,downTime/1.14);
    pose.impactX=Math.sin(p.attackYaw||0);pose.impactZ=Math.cos(p.attackYaw||0);
    // The fall solver inherits the previous frame. Give it the original
    // pose and let the visual lean ease out with the falling camera.
    if(leaning){
      lower.position.copy(seat);upper.quaternion.copy(rest);
      frame.position.copy(levelAt);frame.quaternion.copy(levelTurn);leaning=false;
    }
    if(fresh)figure.resetPose(pose);
    if(!fresh&&p.shotAt>lastShot)figure.fire();
    lastShot=p.shotAt;
    figure.update(dt,pose);
    if(p.lean&&downTime<.34)lean(p.lean*(1-smoothStep(downTime,0,.34)));
    band.visible=legs.visible=!p.drone&&camera.rotation.x<-.24&&downTime<.31;
    blob.visible=(remote||legs.visible)&&p.ground&&!p.mantle&&!p.stair&&Math.abs(y)<.03;
  }
  carrier.visible=false;
  return {update};
}
