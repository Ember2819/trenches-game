  // Both hands use the same right-handed solver. Mirror the left solids
  // first, so leather thickness and the thumb stop are identical.
  const loose=grasp.blank().map((row,i)=>row.fill(.13+.029*i));
  function fit(x,y,z,f,n,boxes,thumb=.54){
    const q=aim(f,n),at=new V(x,y,z);
    const inv=new T.Matrix4().compose(at.clone().sub(arms.wrist.clone().applyQuaternion(q)),q,new V(1,1,1)).invert();
    const solids=boxes.map(([x,y,z,w,h,d])=>grasp.lay(grasp.solid(w/2,h/2,d/2,[x,y,z]),inv));
    return {at,q,curl:grasp.close(solids,1,grasp.blank()),thumb:grasp.clearThumb(solids,thumb)};
  }
  const grip=fit(301,160,4,[0,-1,0],[-1,0,0],[[259,66,0,29,31,136],[203,70,0,20,140,342],[232,66,-72,71,28,20]]);
  const stick=fit(141,54,91,[-.3,-.2,-1],[-1,-.6,0],[[86,-3,20,42,52,115],[0,4,0,174,54,100],[49,49,0,14,21,14]],.3);
  const touch=fit(124,235,381,[0,-.42,-1],[0,-1,.3],[[0,93,0,425,186,350],[117,105,188,50,69,16]],.2);
  for(const row of touch.curl)row.fill(.04);
  const pull=fit(146,220,287,[.03,.03,-1],[0,-1,0],[[0,93,0,426,198,351],[117,117,184,60,35,15]],.4);
  const l=new V(),r=new V(),lq=new Q(),rq=new Q(),L=grasp.blank(),R=grasp.blank();
  const blend=(a,b,w)=>a.map((n,i)=>mix(n,b[i],w));
  function hand(k,t,at,q,curl){
    const delay=k>0?.121:0,a=ease(1.212+delay*.3,1.56+delay,t),b=ease(1.6+delay,1.88+delay,t);
    const flip=ease(1.57+delay,1.72+delay,t)-ease(1.72+delay,1.89+delay,t);
    const open=ease(1.105,1.21,t)-ease(1.4+delay,1.56+delay,t);
    const release=ease(2.12,2.27,t),take=ease(2.31+delay,2.75+delay,t);
    at.copy(grip.at);q.copy(grip.q);
    at.x*=k;
    if(k<0){q.y*=-1;q.z*=-1}
    at.applyQuaternion(base.quaternion).add(base.position);q.premultiply(base.quaternion);
    const target=touch.at.clone();target.x*=k;
    const palm=touch.q.clone();if(k<0){palm.y*=-1;palm.z*=-1}
    at.lerp(target,a);q.slerp(palm,a);
    at.x+=k*145*sin(PI*a)**.6;at.y+=125*sin(PI*a)+86*sin(PI*a)**.5;at.z+=58*flip;
    at.y-=69*flip;
    target.copy(pull.at);target.x*=k;
    const hinge=new Q().setFromAxisAngle(new V(1,0,0),Math.max(-1.07,lid.rotation.x));
    target.sub(lid.position).applyQuaternion(hinge).add(lid.position);
    palm.copy(pull.q);if(k<0){palm.y*=-1;palm.z*=-1}
    at.lerp(target,b);at.y+=62*sin(PI*b);q.slerp(palm.premultiply(hinge),b);
    at.x+=k*191*release;at.z+=167*release*release;at.y+=99*release;
    // The transmitter is brought up from the belt only after the fingers
    // have left the lid. Both wrists reach it out of the camera frustum.
    target.copy(stick.at);target.x*=k;
    palm.copy(stick.q);if(k<0){palm.y*=-1;palm.z*=-1}
    at.lerp(target.applyQuaternion(tx.quaternion).add(tx.position),take);at.x+=k*121*sin(PI*take);
    q.slerp(palm.premultiply(tx.quaternion),take);
    const free=Math.max(open,release*(1-take));
    for(let i=0;i<4;i++){
      const row=blend(blend(grip.curl[i],touch.curl[i],a),pull.curl[i],b);
      curl[i]=blend(blend(row,loose[i],free),stick.curl[i],take);
    }
    at.applyQuaternion(root.quaternion).add(root.position);q.premultiply(root.quaternion);
    return mix(mix(mix(grip.thumb,touch.thumb,a),pull.thumb,b),stick.thumb,take)-free*.22;
  }
  function move(d){
    const t=d.t,raise=ease(2.76,3.15,t),settle=ease(3.15,3.49,t);
    animate(view,d);
    root.rotation.x=-d.viewPitch;
    root.position.set(0,-d.eye*1000,-530).applyQuaternion(root.quaternion);
    tx.visible=t>2.68;
    tx.position.set(131*(1-settle),d.eye*1000-758+488*raise-133*settle,476-218*raise);
    tx.rotation.set(.63-.32*raise,.13*(1-raise),-.15*(1-raise)+.022*sin(t*7));
    const gripThumb=hand(-1,t,l,lq,L),thumb=hand(1,t,r,rq,R);
    arms.archer({left:l,leftQ:lq,right:r,rightQ:rq,grip:L,gripThumb,curl:R,thumb,free:0,locked:true,jolt:0,draw:0,up:0});
  }
