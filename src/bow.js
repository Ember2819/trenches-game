// Working the bow. The left hand stays on the grip and carries the whole bow
// from low across the body up to the eye. The right one is on the string, or
// on its way to the quiver and back with the next arrow.
const makeBow=()=>{
  const Q=T.Quaternion,{grasp,aim}=arms,turn=(p,y,r)=>new Q().setFromEuler(new T.Euler(p,y,r,'YXZ'));
  // Both grasps were fitted to the grip and to the string, with the fingers
  // closing around solids. Places are in the frame of the bow.
  const holding={at:new V(-59.17,-28.15,56.77),q:turn(0,-.723,0).multiply(aim([-.7908,-.8526,-1.4096],[1.3527,.2263,.0242])),thumb:-.2,
    curl:[[.75,.6,.95],[.61,.61,1],[.43,.27,1.23],[.42,.26,.94]]};
  const hooked=[[.27,.385,1.36],[.09,.21,1.2],[.67,1.13,1.1],[.83,1.12,.96]],opened=[[.02,.1,.1],[.04,.14,.12],[.06,.16,.14],[.1,.2,.16]];
  const pinched=[[.44,.73,1.27],[.44,.88,1.2],[.46,.69,1.19],[.14,.58,.64]];
  // The release is strapped to the wrist. Its jaws take the D-loop,
  // leaving the index finger on the trigger, clear of the shaft.
  const onString=aim([0,0,-1],[-1,0,0]),jaw=new V(31,38,-165),crease=new V(32,33,-148);
  const aid=group(rig),band=group(arms.cuff);
  aid.name='Release aid';band.name='Release strap';
  for(const [z,r,h,c] of [[24,48,34,0x262722],[9,49,4,0x515148],[39,49,4,0x515148]])
    cyl(c,0,0,z,r,h,'z',28,r,poly);
  box(0x3b3b32,42,0,24,16,53,36,4);
  for(const z of [13,35])cyl(0x686760,51,0,z,4,3,'x',12);
  finishPart(band);
  cable(0x302f26,6,[[0,32,24],[4,40,-21],[12,39,-62],[31,38,-108]],poly);
  cyl(0x494a46,31,38,-117,5,34,'z',16);
  box(0x2a2d2e,31,38,-137,10,10,19,3);
  for(const s of [-1,1])box(0x646561,31+s*3,38,-156,3,6,21,1);
  cyl(0xc0955b,31,38,-134,3,14,'x',12);
  box(0x988768,44,38,-126,17,4,6,1,0,.34);
  finishPart(aid);
  const NEXT=BOW.interval,UP=new V();
  const low={p:new V(-96,-157,-563),q:turn(.12,.22,-.98)},load={p:new V(-90,-93,-592),q:turn(.04,-.13,-.12)};
  const eyed=turn(0,0,0);
  const bow=assemblePrimary(BOW_SLOT),{root,arrow}=bow;
  bow.shape=carveRelief(root,[arrow]);
  root.traverse(m=>{if(m.isMesh&&!m.material.transparent&&!m.material.isMeshBasicMaterial)m.castShadow=m.receiveShadow=true;m.frustumCulled=false});
  rig.add(arrow);arrow.visible=root.visible=false;
  const spot=new V(),q=new Q(),handQ=new Q(),wrist=new V(),nock=new V(),free=new V(),freeQ=new Q(),extra=new Q(),v=new V(),leftAt=new V(),leftQ=new Q();
  const curl=grasp.blank(),gone=new V(),goneQ=new Q();
  let lag=0,lagY=0,rise=0,since=9;
  function reset(){lag=lagY=rise=0;since=9}
  function hide(){root.visible=arrow.visible=aid.visible=band.visible=false;reset()}
  function loose(){since=0;gone.copy(wrist);goneQ.copy(handQ)}
  const guard=grasp.blank();
  function move(dt,s,shove,climb,cant,drift,heave){
    root.visible=true;
    const t=s.time,{walk,phase}=s;
    // A spectator can switch to this player halfway through nocking.
    if(s.shotAt>=0&&t>=s.shotAt){
      if(since>=NEXT&&t-s.shotAt<.38){gone.set(132,-136,-74);goneQ.copy(onString)}
      since=t-s.shotAt;
    }else since+=dt;
    const busy=since<NEXT,d=busy?0:s.draw||0,show=look,u=showing;
    const rounds=s.mag??BOW.capacity,nocking=rounds?ease(.12,.38,since)-ease(.82,1.11,since):0;
    const want=s.bowBlocked?0:Math.max(ease(.03,.54,d),since<.13?1:0,s.ads)*(1-show)*(1-nocking);
    rise+=(want-rise)*(1-Math.exp(-(want>rise?15:11)*dt));
    const up=rise*rise*(3-2*rise);
    // String meets the rubber stop in one frame. The mass in the front
    // damper carries on, rolling the bow away from the palm.
    const jump=since<.45?Math.exp(-9*since)*sin(Math.min(PI,since*17)):0;
    bow.pose(d,since,cant);
    // --- The bow.
    const step=sin(phase)*walk,beat=cos(2*phase-.36)*walk,calm=1-.98*up;
    lag+=(Math.max(-4,Math.min(4,s.swayX||0))-lag)*(1-Math.exp(-11*dt));lagY+=(Math.max(-4,Math.min(4,s.swayY||0))-lagY)*(1-Math.exp(-11*dt));
    const force=bowWeight(d)*sin(PI*d);
    v.copy(bow.pin).applyQuaternion(eyed);
    UP.set(-v.x+46*(1-d),-v.y-9*force,-665+3*d);
    spot.lerpVectors(low.p,UP,up).lerp(load.p,nocking);
    q.slerpQuaternions(low.q,eyed,up).slerp(load.q,nocking);
    // Turn the quiver into the drawing hand and level the rest as the
    // broadhead swings clear of the hood.
    const present=(ease(.14,.367,since)-ease(.51,.77,since))*nocking;
    q.multiply(extra.setFromAxisAngle(v.set(0,0,1),.95*present));spot.y+=34*present;
    if(show){
      const first=ease(.04,.26,u)-ease(.39,.63,u),second=ease(.42,.67,u)-ease(.8,.97,u);
      spot.x+=show*(69+45*first-92*second);spot.y+=show*(124+25*first);spot.z-=show*(61-35*second);
      q.premultiply(extra.setFromEuler(new T.Euler(.27*second*show,show*(-.51*first+.26*second),show*(-.43*first+1.48*second),'YXZ')));
    }
    const running=(s.sprint||0)*(1-up)*(1-show);
    if(running){
      spot.x-=35*running;spot.y-=67*running;spot.z+=65*running;
      q.premultiply(extra.setFromEuler(new T.Euler(-.25*running,.32*running,-.35*running,'YXZ')));
    }
    const plant=s.mantle?.hand?s.climb:0,near=Math.max(s.near||0,s.friendlyTuck||0)*(1-up),sling=s.sling||0;
    spot.x+=calm*(9*step+2.4*sin(1.6*t))+lag*(6*calm+.8)+drift*24-46*plant-20*near;
    spot.y+=calm*(7*beat+2.6*sin(s.breathPhase??2.2*t))-lagY*(4.6*calm+.7)+heave*.5+3*s.crouch*calm-230*lowReady-26*near-475*sling-150*plant+9*jump;
    spot.z+=calm*5*beat+shove*.4+70*near+26*plant-36*jump;
    spot.x+=force*2*sin(17*t);spot.y+=force*2*sin(13*t);
    q.premultiply(extra.setFromEuler(new T.Euler(calm*.03*beat-.022*lagY*calm+climb*.4-.13*jump-.5*lowReady-.28*sling,calm*.03*step-.034*lag*calm+drift*.5+.4*near,cant*.5*calm-.35*lowReady-.4*plant+.03*lag*calm,'YXZ')));
    shoulder.apply(spot,q,(1-up)*(1-show));
    // At arm's length the riser itself is the weapon: loaded back, then driven
    // through with the upper limb leading.
    const jab=t-(s.strikeAt??-9);
    if(jab<.56){
      const load=ease(0,.06,jab)-ease(.06,.115,jab),drive=ease(.05,.12,jab)-ease(.17,.5,jab);
      spot.x+=70*drive+16*load;spot.y+=78*drive-18*load;spot.z+=60*load-150*drive;
      q.premultiply(extra.setFromEuler(new T.Euler(-.2*drive+.06*load,.52*drive-.14*load,.62*drive-.1*load,'YXZ')));
    }
    root.position.copy(spot);root.quaternion.copy(q);
    // --- The left hand goes wherever the grip does.
    leftAt.copy(holding.at).applyQuaternion(q).add(spot);leftQ.copy(q).multiply(holding.q);
    // Relaxed, the fingers let the bow swing a little after the shot.
    const slack=.35*jump;for(let n=0;n<4;n++)for(let k=0;k<3;k++)guard[n][k]=holding.curl[n][k]*(1-(n?slack:.6*slack));
    // --- The right hand.
    const carry=bowForm.feed(since,d,rounds,free,freeQ);
    arrow.visible=carry;
    arrow.position.copy(free).applyQuaternion(q).add(spot);
    arrow.quaternion.copy(q).multiply(freeQ);
    for(let i=0;i<4;i++)bow.spares[i].visible=i<bowForm.stock(rounds,since);
    // Before the click the shaft rides between finger and thumb.
    // Open the hand, roll the release back round, then take up the loop.
    const leave=ease(.065,.38,since),seat=rounds?ease(.876,1.075,since):1;
    nock.set(0,bowForm.NOCK,bowForm.nock(d)+19).applyQuaternion(q).add(spot);
    if(seat<1){
      // Pinch just behind the vanes so the wrist stays on the near
      // side of the string all the way from the lower clip to the loop.
      const along=bowForm.carry(freeQ,handQ);
      handQ.premultiply(q);
      wrist.copy(crease).applyQuaternion(handQ).negate().add(arrow.position);
      wrist.addScaledVector(along.applyQuaternion(q),3);
      wrist.add(v.set(168,17,21).multiplyScalar(sin(PI*leave)).applyQuaternion(q));
    }
    extra.copy(q).multiply(onString);
    if(seat===1)handQ.copy(extra);else handQ.slerp(extra,seat);
    v.copy(jaw).applyQuaternion(extra).negate().add(nock);
    wrist.lerp(v,seat);
    wrist.add(v.set(152,-78,27).multiplyScalar(sin(PI*seat)).applyQuaternion(q));
    wrist.add(v.set(0,0,135).multiplyScalar(ease(.807,.88,since)-ease(.923,1.056,since)).applyQuaternion(q));
    if(leave<1){
      v.set(138,-68,16).multiplyScalar(ease(0,.11,since)).add(gone);
      wrist.lerp(v,1-leave);handQ.slerp(goneQ,1-leave);
    }
    const pinch=leave*(1-seat),shut=!rounds?1-.7*sin(PI*leave):1-ease(.14,.24,since)+ease(.305,.37,since)-ease(.867,.93,since)+ease(.43,.858,seat);
    for(let n=0;n<4;n++)for(let k=0;k<3;k++)curl[n][k]=mix(opened[n][k],mix(hooked[n][k],pinched[n][k],pinch),shut);
    arms.archer({left:leftAt,leftQ,grip:guard,gripThumb:holding.thumb,right:wrist,rightQ:handQ,curl,thumb:mix(.42,.72,pinch),
      guard:v.set(-1,0,0).applyQuaternion(q),draw:d,up,jolt:jump*4,locked:true});
    aid.visible=band.visible=true;
    aid.position.copy(wrist);aid.quaternion.copy(handQ).multiply(extra.setFromAxisAngle(v.set(1,0,0),.59*ease(.02,.16,since)*(1-ease(.74,1,seat))));
    return bow;
  }
  return {move,hide,reset,loose,shape:bow.shape,root,arrow,aid,jaw,wrist,leftAt,model:bow,low,load,eyed};
};
