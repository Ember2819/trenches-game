  let chase=saved.get('chase',true);
  const eye=new T.Vector3(),arm=new T.Vector3(),probe=new T.Vector3(),target=new T.Vector3();
  const bump=d=>d.knock*Math.exp(-10*(d.t-d.tap))*sin(41*(d.t-d.tap));
  // Retract on the approach to a corner; the inner set of rays is the
  // hard limit, including the near-plane corners. Ease back out after it.
  function follow(d,dt){
    // Flatten the boom in a crawl space before shortening it.
    const room=theatre===DISTRICT&&level<4?3.19-eye.y:Infinity;
    const rise=Math.min(room,plan.shot(eye.x,eye.y,eye.z,0,1,0,.8));
    d.rise=damp(d.rise??rise,rise,18,dt);
    const tilt=Math.min(.285-d.pitch,Math.max(.09,(d.rise-.14)*1.25-d.pitch*.58));
    arm.set(sin(d.yaw)*cos(tilt),sin(tilt),cos(d.yaw)*cos(tilt));
    let limit=.92,want=.92;
    for(const radius of [0,.108,.24]){
      const count=radius?6:1;
      for(let i=0;i<count;i++){
        const a=i*1.0472;
        probe.set(radius*cos(a),radius*sin(a),0).applyQuaternion(camera.quaternion);
        if(radius<.2){
          // The lens has the same width even on a fully compressed boom.
          probe.add(eye);
          limit=Math.min(limit,plan.shot(probe.x,probe.y,probe.z,arm.x,arm.y,arm.z,1.1)-.115);
        }else{
          probe.add(arm);
          want=Math.min(want,plan.shot(eye.x,eye.y,eye.z,probe.x,probe.y,probe.z,1.1)-.06);
        }
      }
    }
    // A storey ends above the broken skylight. Keep the lens on this
    // floor even where the hole in the concrete is open to the light.
    if(arm.y>0)limit=Math.min(limit,room/arm.y);
    const reach=Math.min(limit,want);
    d.arm=Math.max(0,Math.min(limit,damp(d.arm??reach,reach,d.arm>reach?22:6,dt)));
    camera.position.addScaledVector(arm,d.arm);
  }
  // Project the currently commanded track from the airframe, including
  // the residual slide after a turn. At rest, preview the next W press.
  function sight(d){
    thrust(d,probe,d.forward||d.side||d.up?d.forward:1);
    probe.multiplyScalar(.73).addScaledVector(velocity.set(d.vx,d.vy,d.vz),.27).normalize();
    let reach=plan.shot(eye.x,eye.y,eye.z,probe.x,probe.y,probe.z,28);
    const flat=probe.x**2+probe.z**2;
    for(const a of actors){
      if(!a.active||!a.hp||a.drone===d||flat<.001)continue;
      const x=a.x-eye.x,z=a.z-eye.z,t=(x*probe.x+z*probe.z)/flat;
      const y=eye.y+t*probe.y;
      if(t>0&&t<reach&&y>=a.y&&y<headHeight(a)+.16&&hypot(x-probe.x*t,z-probe.z*t)<.325)reach=t;
    }
    target.copy(eye).addScaledVector(probe,reach).project(camera);
    const ahead=target.z<=1&&abs(target.x)<1.1&&abs(target.y)<1.1;
    let mark='─ ┘ · └ ─';
    if(ahead)lensPoint(target);
    else{
      // A sideways or vertical command can point outside the picture.
      // Show its direction there instead of claiming a hit straight ahead.
      if(abs(target.x)>abs(target.y)&&d.side){
        target.set(Math.sign(d.side)*.76,0,0);mark=d.side>0?'→':'←';
      }else{
        const high=d.up>0;
        target.set(0,high?.67:-.59,0);mark=high?'↑':'↓';
      }
    }
    if(horizon.textContent!==mark)horizon.textContent=mark;
    horizon.style.transform='translate('+target.x*50+'vw,'+-target.y*50+'vh) rotate('+d.roll*.37+'rad)';
    horizon.classList.toggle('dive',diving(d));
  }
