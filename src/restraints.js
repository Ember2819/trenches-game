  // A recessed strap hook. The handle was used as the collision surface
  // for the right-hand grasp, including the rolled edges at either end.
  function makeHook(){
    const tool=group(rig),red=0xa23b20,rubber=0x282826,bare=0x99958b;
    tool.name='Rescue hook';tool.visible=false;
    box(rubber,0,-2,0,24,118,35,7.6);
    for(const s of [-1,1]){
      box(red,9.6*s,-3,0,5.7,111,27,2.7);
      for(let k=0;k<15;k++)box(0x5c2517,s*12.34,-39+k*5.1,0,1.4,2.3,19,1,.38);
      for(const h of [-51,44]){
        cyl(rubber,s*12.1,h,0,4.2,1.4,'x',12);
        cyl(bare,s*13,h,0,2.82,.68,'x',12);
        cyl(0x272b27,s*13.4,h,0,1.46,.3,'x',6);
      }
    }
    box(0x444542,0,56,0,17,12,35,3);
    // A radiused nose passes under the band. The throat opens towards -Z.
    const shape=new T.Shape();
    shape.moveTo(13,54);
    shape.lineTo(13,69);shape.lineTo(7,82);shape.lineTo(-2,86);
    shape.quadraticCurveTo(-10,91,-2,97);
    shape.lineTo(15,102);shape.quadraticCurveTo(22,103,21,107);
    shape.quadraticCurveTo(20,112,12,112);
    shape.lineTo(-9,112);shape.quadraticCurveTo(-18,109,-18,98);
    shape.lineTo(-18,77);shape.lineTo(-12,54);shape.closePath();
    add(new T.ExtrudeGeometry(shape,{depth:5,curveSegments:7,bevelSegments:2,bevelThickness:.7,bevelSize:.7}),
      0x434548,-2.5,0,0,0,Math.PI/2,0);
    box(bare,0,91,4.7,2.15,18,4.3,.55,.13);
    for(const s of [-1,1]){
      box(red,3.8*s,70,-.4,2.5,18,17,1.1);
      cyl(bare,4*s,69,0,2.8,2.8,'x',14);
      cyl(rubber,5.6*s,69,0,1.32,.55,'x',6);
      box(0xdfad58,3.3*s,104,8,1.26,5,11,.6);
    }
    finishPart(tool);
    return tool;
  }
  const hook=makeHook(),wide=mirror(poses.brace),narrow=mirror(poses.braceSmall);
  const lock=new V(),knot=new V(),rightWrist=new V(),axisX=new V(),axisY=new V(),axisZ=new V();
  const gripPoint=new V(),jaw=new V(0,91,-.6),braceTurn=new Q(),sweep=new Q();
  const direction=new T.Matrix4(),cuff=new Q(),releaseTurn=new Q();
  let cutTime=0,withdraw=0;
  function assistCaptive(dt){
    const a=rescue.subject,t=rescue.progress;
    if(!a||downTime>=0){withdraw=0;return}
    if(t){cutTime=t;withdraw=1}
    else withdraw=Math.max(0,withdraw-(a.bound?7.2:4.15)*dt);
    const u=cutTime,back=1-withdraw;
    const steady=(1-ease(.02,.96,back))*ease(.238,.566,u);
    const take=(1-ease(.19,1,back))*ease(.45,.795,u);
    if(!steady&&!take)return;
    a.model.restraintPoint(lock,cuff);
    // The two sleeve shapes have different forearm diameters and cuts.
    // Each palm, thumb and set of knuckles has its own fitted pose.
    const small=a.i%2===1,brace=small?narrow:wide;
    gripPoint.set(small?-.051:-.061,0,.001).applyQuaternion(cuff).add(lock);
    projectWrist(gripPoint);
    const tension=ease(.828,.992,u)*(1-ease(0,.17,back));
    const end=a.bound?0:ease(0,.38,back),slack=1-steady;
    braceTurn.copy(camera.quaternion).invert().multiply(cuff).premultiply(weaponCam.quaternion);
    // Clear the top of the sleeve before closing the fingers. The same
    // arc frees them on the way out, even from a crouch at the side.
    const arc=slack*steady*steady;
    attachment.set(0, 442, 439).applyQuaternion(braceTurn);
    braceTurn.multiply(releaseTurn.setFromAxisAngle(yAxis,.31*slack));
    L.p.copy(brace.p).applyQuaternion(braceTurn).add(gripPoint).addScaledVector(attachment,arc);
    L.p.x-=slack*115+2*tension;
    L.p.y-=slack*381+tension;
    L.p.z+=slack*142+1.7*tension;
    L.q.multiplyQuaternions(braceTurn,brace.q);
    L.glove.fingers({brace:small?0:steady,braceSmall:small?steady:0,open:slack});shade(L,0,0,1,0);
    reach(L,{out:.45,down:.86,sy:-24,sx:11,reach:1.04,free:slack});
    if(!take)return;
    hook.visible=true;
    knot.set(.026,.007,small?.046:.055).applyQuaternion(cuff).add(lock);
    projectWrist(knot);
    const draw=1-take;
    const seat=ease(.688,.844,u);
    axisY.set(-.86+.19*draw,.29+.43*draw+.14*end,-.45-.32*draw+.22*end).normalize();
    axisZ.set(.22,-.53-.16*tension,.8);
    axisX.crossVectors(axisY,axisZ).normalize();axisZ.crossVectors(axisX,axisY);
    sweep.setFromRotationMatrix(direction.makeBasis(axisX,axisY,axisZ));
    hook.quaternion.copy(sweep);
    hook.position.subVectors(knot,rightWrist.copy(jaw).applyQuaternion(sweep));
    hook.position.x+=draw*113+9*(1-seat)+tension*4+42*end;
    hook.position.y+=-draw*424+15*(1-seat)-2*tension+18*end;
    hook.position.z+=draw*148+47*(1-seat)+9*tension+84*end;
    place(R,hook,poses.rescueGrip.p,poses.rescueGrip.q);
    R.glove.fingers({rescueGrip:1});shade(R,0,0,.72,.28);
    reach(R,{out:.53,down:.87,sy:-39,reach:1.06});
  }
