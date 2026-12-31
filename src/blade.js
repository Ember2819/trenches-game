// Working the butterfly knife. Every movement is one track of stations for the
// right wrist: where it is, where the edge looks and where the point looks,
// with the two hinge angles and the way the handle sits in the fingers.
const makeKnife=()=>{
  const {grasp}=arms;
  const flat=new V(0,25,-87),tilt=.16,UP=new V(0,1,0),ALONG=new V(1,0,0),AXLE=new V(0,0,1);
  const Q=T.Quaternion;
  // The handle lies across the palm: point out by the thumb, edge away from it.
  const seat=new Q().setFromAxisAngle(UP,tilt).multiply(new Q().setFromRotationMatrix(new T.Matrix4().makeBasis(new V(0,-1,0),new V(0,0,1),new V(-1,0,0))));
  const REACH=40,HOLD=30,HINGE=6.3,balance=new V(0,-6.3,26);
  const FIELDS=7; // a, b, spin, roll, lift, grip, thumb
  const ready={w:[116,-128,-296],e:[-.88,-.34,-.32],p:[-.34,.86,-.38],v:[1,1,0,0,0,1,1]};
  const key=(t,o={},from=ready)=>({...from,...o,t,v:from.v.map((x,i)=>o[['a','b','spin','roll','lift','grip','thumb'][i]]??x)});
  // Each station takes over whatever it does not mention from the one before.
  // 'open' turns the palm towards the eye, so the handles swing across the
  // picture instead of into it.
  const facing=(d,a)=>[d[0]*cos(a)+d[2]*sin(a),d[1],d[2]*cos(a)-d[0]*sin(a)];
  function track(length,list,air=[],open=0){
    let last=ready;
    const keys=list.map(([t,o])=>{
      const a=o.open??open;
      if(o.e&&o.e!==ready.e&&a)o={...o,e:facing(o.e,a),p:facing(o.p,a)};
      return last=key(t,o,last);
    }),rows=[];
    for(const k of keys){
      const q=arms.edge(k.e,k.p).toArray(),old=rows.at(-1);
      if(old&&q.reduce((s,x,i)=>s+x*old[4+i],0)<0)for(let i=0;i<4;i++)q[i]*=-1;
      rows.push([k.t,...k.w,...q,...k.v]);
    }
    // Slopes never carry a value past the stations either side of it, so a
    // hinge arrives at its stop and does not sink into it.
    const slopes=rows.map((r,i)=>r.map((x,j)=>{
      const a=rows[i-1],b=rows[i+1];
      if(!a||!b||!j)return 0;
      const l=(x-a[j])/(r[0]-a[0]),h=(b[j]-x)/(b[0]-r[0]);
      if(j<8)return (b[j]-a[j])/(b[0]-a[0]);
      return l*h<=0?0:Math.sign(l)*Math.min(3*Math.min(Math.abs(l),Math.abs(h)),Math.abs(l+h)/2);
    }));
    const out=new Float64Array(8+FIELDS);
    function sample(t,into){
      let i=0;while(i<rows.length-2&&t>rows[i+1][0])i++;
      const a=rows[i],b=rows[i+1],d=b[0]-a[0],k=clamp((t-a[0])/d),r=1-k;
      for(let j=1;j<out.length;j++)out[j]=r*r*((1+2*k)*a[j]+k*d*slopes[i][j])+k*k*((3-2*k)*b[j]-r*d*slopes[i+1][j]);
      into.w.set(out[1],out[2],out[3]);into.q.set(out[4],out[5],out[6],out[7]).normalize();
      for(let j=0;j<FIELDS;j++)into.v[j]=out[8+j];
      hold(into);
      for(const f of flights)if(t>f.from&&t<f.to)f.carry((t-f.from)/(f.to-f.from),into);
      return into;
    }
    const flights=[];
    for(const [from,to,turns,height] of air){
      const p=sample(from,pose()),n=sample(to,pose());
      const [q0,q1]=[p,n].map(o=>o.q.clone().multiply(o.kq)),[c0,c1]=[p,n].map((o,i)=>balance.clone().applyQuaternion(i?q1:q0).add(o.kp.clone().applyQuaternion(o.q)).add(o.w));
      const rest=q0.clone().invert().multiply(q1),still=new Q(),turn=new Q(),at=new V();
      flights.push({from,to,carry(u,o){
        // Up and round, end over end, and down into the same fingers.
        still.identity().slerp(rest,u);
        still.premultiply(q0).multiply(turn.setFromAxisAngle(ALONG,2*PI*turns*u));
        at.lerpVectors(c0,c1,u);at.y+=4*height*u*(1-u);
        at.sub(center.copy(balance).applyQuaternion(still)).sub(o.w);
        turn.copy(o.q).invert();
        o.kp.copy(at).applyQuaternion(turn);o.kq.copy(turn).multiply(still);
      }});
    }
    return {length,sample};
  }
  const center=new V(),turning=new Q(),slide=new V();
  const pose=()=>({w:new V(),q:new Q(),v:new Float64Array(FIELDS),kp:new V(),kq:new Q()});
  // The handle in the hand, before it is ever let go.
  function hold(o){
    const [,,spin,roll,lift]=o.v;
    o.kq.copy(seat).multiply(turning.setFromAxisAngle(ALONG,2*PI*spin));
    // It turns about the finger it hangs on, not about the hinge.
    o.kp.set(0,0,-HOLD).applyQuaternion(o.kq).add(slide.set(0,0,HOLD).applyQuaternion(seat));
    o.kq.multiply(turning.setFromAxisAngle(AXLE,2*PI*roll));
    o.kp.add(flat);o.kp.x+=REACH;o.kp.y+=lift;
  }

  // The steel as the hand meets it: two handles and the blade between them.
  const steel=[grasp.solid(4.9,5.9,64,[0,0,62]),grasp.solid(1.7,10,51,[0,-HINGE,-55]),grasp.solid(4.9,5.9,64,[0,0,62])];
  const HINGE2=new T.Matrix4().makeTranslation(0,-2*HINGE,0),kept=new T.Matrix4(),hung=new T.Matrix4(),fold=new T.Matrix4(),unit=new V(1,1,1);
  function laid(o,up=0){
    // The knife is told from the wrist, the fingers from the hand.
    const p=slide.copy(o.kp).add(arms.wrist);p.y+=up;
    kept.compose(p,o.kq,unit);grasp.lay(steel[0],kept);
    hung.multiplyMatrices(kept,fold.makeRotationX(PI*(1-o.v[0])));grasp.lay(steel[1],hung);
    hung.multiply(HINGE2).multiply(fold.makeRotationX(PI*(1-o.v[1])));grasp.lay(steel[2],hung);
    return steel;
  }
  // Worked out once for every movement: how far each finger can close, how
  // far the knife has to be off the palm, and both a moment early, so that a
  // finger is out of the way before the steel arrives.
  const RATE=60,EARLY=3,CELLS=14;
  function rehearse(t){
    const n=Math.ceil(t.length*RATE)+1,raw=[],o=pose(),curl=grasp.blank();
    for(let i=0;i<n;i++){
      t.sample(Math.min(t.length,i/RATE),o);
      const up=grasp.lift(laid(o)),solids=up?laid(o,up):steel;
      grasp.close(solids,clamp(o.v[5]),curl);
      raw.push([...curl.flat(),grasp.clearThumb(solids,clamp(o.v[6])),up]);
    }
    const first=raw.map((_,i)=>Array.from({length:CELLS},(_,j)=>{
      let v=raw[i][j];
      for(let k=Math.max(0,i-EARLY);k<=Math.min(n-1,i+EARLY);k++)v=j===CELLS-1?Math.max(v,raw[k][j]):Math.min(v,raw[k][j]);
      return v;
    }));
    const out=new Float32Array(n*CELLS);
    for(let i=0;i<n;i++)for(let j=0;j<CELLS;j++){
      let sum=0,w=0;
      for(let k=-EARLY;k<=EARLY;k++){const a=EARLY+1-Math.abs(k);sum+=a*first[Math.max(0,Math.min(n-1,i+k))][j];w+=a}
      out[i*CELLS+j]=sum/w;
    }
    return out;
  }
  function touchAt(t,at,out){
    t.touch??=rehearse(t);
    const u=clamp(at/t.length)*t.length*RATE,i=Math.min(Math.floor(u),t.touch.length/CELLS-2),k=u-i;
    for(let j=0;j<CELLS;j++)out[j]=mix(t.touch[i*CELLS+j],t.touch[(i+1)*CELLS+j],k);
    return out;
  }

  const idle=track(1,[[0,{}],[1,{}]]);
  // Out of the pocket shut, over the knuckles, and open with a snap.
  const draw=track(.74,[
    [0,{w:[176,-430,-210],e:[-.1,.35,-.93],p:[-.35,.9,.2],a:0,b:0}],
    [.17,{w:[112,-150,-318],e:[-.25,.42,-.87],p:[-.62,.62,.45]}],
    [.225,{w:[104,-128,-326],e:[-.35,.2,-.9],p:[-.75,.55,.36],grip:.35,thumb:1}],
    [.345,{w:[92,-120,-338],e:[-.1,-.35,-.93],p:[-.1,.95,-.3],a:1,b:0,grip:.25}],
    [.385,{w:[92,-122,-338],e:[-.05,-.32,-.94],p:[.12,.95,-.28],grip:.25}],
    [.505,{w:[104,-146,-322],e:[-.28,-.62,-.72],p:[-.42,.7,-.56],b:1,grip:.7}],
    [.56,{w:[112,-164,-310],e:[-.2,-.68,-.7],p:[-.34,.68,-.6],grip:1}],
    [.74,{...ready,v:undefined}]
  ],[],.8);
  const away=track(.34,[
    [0,{}],
    [.05,{w:[112,-150,-312],e:[-.3,-.4,-.85],p:[-.5,.75,-.4],grip:.4}],
    [.15,{w:[118,-158,-304],b:0,a:.82,e:[-.2,.1,-.95],p:[-.55,.8,.1]}],
    [.2,{w:[126,-190,-290],a:0,grip:.8}],
    [.34,{w:[182,-440,-215],e:[-.1,.4,-.9],p:[-.35,.9,.3],grip:1}]
  ]);
  const cuts=[
    // Forehand, across from the right.
    track(.46,[
      [0,{}],
      [.07,{w:[182,-92,-276],e:[-.62,.22,-.75],p:[.42,.90,.06]}],
      [.13,{w:[64,-104,-384],e:[-.94,-.08,-.32],p:[.16,.88,-.44]}],
      [.18,{w:[-72,-126,-370],e:[-.84,-.48,.10],p:[-.46,.70,-.55]}],
      [.245,{w:[-104,-168,-316],e:[-.62,-.74,.24],p:[-.76,.52,-.40]}],
      [.46,{...ready,v:undefined}]
    ]),
    // Backhand, over the other shoulder and out.
    track(.48,[
      [0,{}],
      [.085,{w:[-78,-112,-306],e:[-.18,.42,-.89],p:[-.86,.50,.04]}],
      [.145,{w:[10,-104,-392],e:[.50,.34,-.80],p:[-.58,.80,-.14]}],
      [.195,{w:[136,-104,-372],e:[.80,.10,-.58],p:[-.12,.98,-.12]}],
      [.26,{w:[186,-134,-314],e:[.80,-.36,-.44],p:[.42,.90,-.10]}],
      [.48,{...ready,v:undefined}]
    ]),
    // Down from high on the right. The handle rolls over the finger after.
    track(.72,[
      [0,{}],
      [.085,{w:[148,-22,-312],e:[-.52,.44,-.72],p:[.28,.90,.32]}],
      [.145,{w:[58,-66,-404],e:[-.76,-.42,-.48],p:[-.10,.84,-.52]}],
      [.2,{w:[-48,-152,-368],e:[-.52,-.84,.12],p:[-.72,.42,-.54]}],
      [.27,{w:[-62,-190,-318],e:[-.40,-.86,.30],p:[-.82,.26,-.50]}],
      [.36,{w:[34,-146,-318],e:[-.86,-.34,-.38],p:[-.34,.84,-.42],spin:.12,grip:.4,lift:6}],
      [.52,{w:[92,-130,-322],e:[-.92,-.24,-.32],p:[-.22,.92,-.30],spin:.93,grip:.3,lift:9}],
      [.58,{spin:1,grip:1,lift:0}],
      [.72,{...ready,v:undefined,spin:1}]
    ])
  ];
  // Straight in and up, a quarter turn of the wrist, and out again.
  const stab=track(.6,[
    [0,{}],
    [.09,{w:[138,-140,-236],e:[-.66,-.62,-.42],p:[-.34,.56,-.76]}],
    [.155,{w:[42,-126,-456],e:[-.78,-.60,-.16],p:[-.46,.68,-.57]}],
    [.24,{w:[38,-118,-450],e:[-.93,.02,.36],p:[-.20,.76,-.62]}],
    [.36,{w:[100,-140,-330],e:[-.84,-.44,-.30],p:[-.38,.72,-.58]}],
    [.6,{...ready,v:undefined}]
  ]);
  // Idle hands: fanned shut and open, rolled over the finger, thrown, caught,
  // turned point down, held up to be looked at, and snapped back.
  const show=track(KNIFE.show,[
    [0,{}],
    [.26,{w:[62,-96,-330],e:[-.35,-.3,-.88],p:[-.38,.86,-.14],grip:.5}],
    [.4,{w:[54,-86,-334],e:[-.55,-.1,-.83],p:[-.2,.97,.05],b:0,grip:.25}],
    [.47,{w:[52,-86,-334],e:[-.5,.1,-.86],p:[-.3,.95,.1]}],
    [.6,{w:[60,-92,-330],e:[-.2,.35,-.92],p:[-.5,.8,.35],a:0,grip:.45}],
    [.66,{w:[62,-94,-329],e:[-.2,.3,-.93],p:[-.5,.82,.28]}],
    [.79,{w:[50,-82,-338],e:[-.55,-.2,-.81],p:[-.25,.96,-.1],a:1,grip:.25}],
    [.93,{w:[56,-90,-334],e:[-.3,-.5,-.81],p:[-.4,.8,-.45],b:1,grip:.4}],
    [1.02,{w:[54,-88,-334],e:[-.35,-.4,-.85],p:[-.4,.86,-.3],lift:4,grip:.35}],
    [1.3,{w:[44,-72,-340],e:[-.5,-.12,-.86],p:[-.2,.97,.05],spin:.78,lift:13,grip:.2,b:.62}],
    [1.42,{w:[48,-78,-338],spin:1.02,b:.2}],
    [1.68,{w:[54,-86,-334],e:[-.35,-.3,-.89],p:[-.35,.9,-.2],spin:1.88,b:1}],
    [1.8,{w:[56,-92,-332],e:[-.3,-.45,-.84],p:[-.4,.82,-.4],spin:2,lift:3,grip:.7}],
    [2.02,{w:[58,-128,-326],e:[-.12,-.5,-.86],p:[-.2,.84,-.5],lift:0,grip:.8}],
    [2.16,{w:[50,-84,-340],e:[-.1,-.1,-.99],p:[-.1,.99,-.1],grip:.15,thumb:.2}],
    [2.4,{w:[48,-118,-336],e:[-.1,.05,-1],p:[-.95,.28,.1],grip:0,thumb:0}],
    [2.72,{w:[50,-112,-338],e:[-.15,-.1,-.98],p:[-.2,.97,-.1],grip:.12,thumb:.2}],
    [2.8,{w:[52,-122,-334],e:[-.2,-.35,-.92],p:[-.25,.92,-.3],grip:.9,thumb:1}],
    [2.92,{w:[56,-142,-328],e:[-.25,-.5,-.83],p:[-.35,.8,-.48],grip:1}],
    [3.12,{w:[44,-92,-330],e:[-.5,-.2,-.84],p:[-.3,.95,-.05],spin:2.05,grip:.4,lift:6}],
    [3.36,{open:.12,w:[30,-64,-322],e:[-.72,.3,-.62],p:[.5,.86,-.1],spin:2.5,grip:.6,lift:4}],
    [3.5,{open:.12,w:[26,-52,-318],e:[-.72,.36,-.6],p:[.56,.82,-.1],grip:1,lift:0}],
    [4.05,{open:.12,w:[20,-50,-308],e:[-.66,.42,-.62],p:[.6,.78,-.12]}],
    [4.2,{w:[34,-66,-318],e:[-.6,.15,-.78],p:[.2,.97,.05],spin:2.52,grip:.4,lift:6}],
    [4.42,{w:[52,-88,-330],e:[-.35,-.3,-.89],p:[-.3,.92,-.2],spin:2.98,lift:8,grip:.3}],
    [4.5,{spin:3,lift:0,grip:.5}],
    [4.6,{w:[58,-96,-330],e:[-.2,.1,-.97],p:[-.45,.88,.12],b:0,a:.9,grip:.25}],
    [4.69,{w:[62,-102,-328],e:[-.2,.3,-.93],p:[-.5,.82,.28],a:0}],
    [4.82,{w:[70,-104,-328],e:[-.25,-.2,-.94],p:[-.3,.94,-.1],a:1,b:.1}],
    [4.92,{w:[84,-126,-320],e:[-.25,-.55,-.79],p:[-.4,.76,-.5],b:1,grip:.7}],
    [5.02,{w:[92,-146,-314],grip:1}],
    [KNIFE.show,{...ready,v:undefined,spin:3}]
  ],[[2.16,2.72,-2,132]],.95);

  const now=pose(),from=pose(),aim=pose(),lead=pose();
  let current=null,serial=-1,since=9,fade=.1,skin=0,tail=0,tailSpeed=0,oldA=1,oldB=1,oldQ=new Q(),ring=0,lag=0;
  const skins=[],shut=new Q(),leftAt=new V(),leftTurn=new Q(),open={open:1},rootQ=new Q();
  const guard={},touch=new Float32Array(CELLS),touched=new Float32Array(CELLS),wanted=new Float32Array(CELLS),curl=grasp.blank();
  // Later finishes are built when they are picked, after the rig was set up.
  const model=(i=skin)=>{
    if(!skins[i]){
      const k=skins[i]=assemblePrimary(primaries.length+3,i);
      k.shape=carveRelief(k.root,[],.9);
      k.root.traverse(m=>{
        if(!m.isMesh)return;
        if(m.material.transparent)m.layers.mask=KIT_CLEAR;else m.castShadow=m.receiveShadow=true;
      });
    }
    return skins[i];
  };
  const jiggle=[[0,0],[0,0],[0,0]];
  function wear(i){
    if(skins[skin])skins[skin].root.visible=false;
    skin=i;model();
  }
  function hide(){for(const k of skins)if(k)k.root.visible=false}
  function reset(){current=null;since=9;tail=tailSpeed=ring=0;for(const j of jiggle)j[0]=j[1]=0}
  function move(dt,s,shove,climb,cant,drift,heave){
    const t=s.time,knife=model();
    for(const k of skins)if(k)k.root.visible=k===knife;
    const age=t-s.knifeAt,cut=t-(s.cutAt??-9),swing=s.cutKind===3?stab:cuts[s.cutKind]||cuts[0];
    let next=idle,at=0,id=0,quick=.16;
    if(s.drone||s.swap?.sheathe){next=away;at=s.drone?s.drone.t*1.18:s.swap.time;id=-1;quick=.05}
    else if(cut>=0&&cut<swing.length){next=swing;at=cut;id=s.cutAt;quick=.045}
    else if(s.inspect>=0){next=show;at=s.inspect*KNIFE.show;id=-2;quick=.12}
    else if(age<draw.length){next=draw;at=Math.max(0,age);id=-3;quick=.03}
    if(next!==current||id!==serial){
      if(current&&next!==draw){
        // Whole turns of the handle are invisible. Drop them before blending.
        from.w.copy(now.w);from.q.copy(now.q);from.v.set(now.v);from.kp.copy(now.kp);from.kq.copy(now.kq);touched.set(touch);
        from.v[2]-=Math.round(from.v[2]);since=0;fade=next===idle?.2:quick;
      }else since=9;
      current=next;serial=id;
    }
    since+=dt;
    next.sample(Math.min(at,next.length),aim);touchAt(next,at,wanted);
    const w=since>=fade?1:ease(0,fade,since);
    if(w<1){
      now.w.lerpVectors(from.w,aim.w,w);now.q.slerpQuaternions(from.q,aim.q,w);
      now.kp.lerpVectors(from.kp,aim.kp,w);now.kq.slerpQuaternions(from.kq,aim.kq,w);
      for(let j=0;j<FIELDS;j++)now.v[j]=mix(from.v[j],aim.v[j],w);
      for(let j=0;j<CELLS;j++)touch[j]=mix(touched[j],wanted[j],w);
    }else{touch.set(wanted);now.w.copy(aim.w);now.q.copy(aim.q);now.v.set(aim.v);now.kp.copy(aim.kp);now.kq.copy(aim.kq)}
    const [a,b,,,,grip]=now.v;
    // Steel on steel: every stop sends a short shiver through the hand.
    const stop=(now_,old)=>(now_>.985&&old<=.985||now_<.015&&old>=.015)?1:0;
    ring=Math.max(ring*Math.exp(-26*dt),stop(a,oldA)+stop(b,oldB)?1:0);
    // The latch has nothing to hold it. It trails whatever swings it.
    if(dt>0){
      const pull=clamp(Math.abs(b-oldB)/dt/9)*Math.sign(b-oldB)+clamp(Math.abs(a-oldA)/dt/9)*Math.sign(a-oldA)*.6;
      for(let left=Math.min(dt,.05);left>0;left-=.004){
        const h=Math.min(.004,left);
        tailSpeed+=(-260*(tail-.25)-9*tailSpeed+430*pull)*h;tail+=tailSpeed*h;
        if(Math.abs(tail)>1.5){tail=Math.sign(tail)*1.5;tailSpeed*=-.4}
      }
    }
    oldA=a;oldB=b;
    // Walking, breathing and turning move the whole arm. Work steadies it.
    const calm=next===idle?1:.35,{walk,phase}=s,beat=2*phase-.36;
    lag+=((Math.max(-4,Math.min(4,s.swayX||0)))-lag)*(1-Math.exp(-11*dt));
    const near=Math.max(s.near||0,s.friendlyTuck||0),plant=s.mantle?.hand?s.climb:0;
    lead.w.copy(now.w);
    lead.w.x+=calm*(8*sin(phase)*walk+2.2*sin(1.7*t))+lag*6.4+drift*30-.4*heave;
    lead.w.y+=calm*(7.5*cos(beat+.34*sin(beat))*walk+2.6*sin(s.breathPhase??2.3*t))-swayY*4.6+heave+3*s.crouch-203*lowReady-20*near+ring*1.6*sin(t*190);
    lead.w.z+=calm*4*cos(beat)*walk+shove+74*near+36*plant;
    lead.w.x+=70*plant;lead.w.y-=60*plant;
    lead.q.copy(shut.setFromEuler(new T.Euler(.05*calm*cos(beat)*walk-.02*swayY+climb+.02*ring*sin(t*170),.03*calm*sin(phase)*walk-.03*lag+drift,cant+.02*lag-.3*lowReady,'YXZ'))).multiply(now.q);
    shoulder.apply(lead.w,lead.q,calm);
    knife.pose(a,b,tail);
    knife.smear.material.opacity=clamp(s.gore||0);knife.smear.visible=s.gore>.01;
    // Fingers open as they let go and close as they catch, and give way to
    // whatever is there between two rehearsed moments.
    const g=clamp(grip);
    for(let n=0;n<4;n++)for(let k=0;k<3;k++)curl[n][k]=touch[n*3+k];
    let thumb=touch[12];
    const solids=laid(now,touch[13]);
    grasp.clear(solids,curl);thumb=grasp.clearThumb(solids,thumb);
    // The free hand rides low, and swings out against every cut.
    const work=clamp(cut>=0&&cut<swing.length?ease(0,.1,cut)-ease(.22,swing.length,cut):0),side=s.cutKind===1?-1:1;
    leftAt.set(-168-26*work*side-8*sin(phase)*walk,-262+52*work+5*sin(1.9*t)+heave,-262+40*work*side+6*sin(phase)*walk);
    leftTurn.copy(arms.aim([.42,.62,-.66],[.72,-.62,-.12]));
    guard.fist=.45+.4*work;guard.open=.55-.4*work;
    arms.knife({p:lead.w,q:lead.q,curl,thumb,grip:g,left:leftAt,leftTurn,guard,jolt:shove*.5});
    // The forearm may have asked the wrist to give a little.
    const turned=arms.held();
    knife.root.quaternion.copy(turned).multiply(now.kq);
    knife.root.position.copy(now.kp);knife.root.position.y+=touch[13];
    knife.root.position.applyQuaternion(turned).add(lead.w);
    return knife;
  }
  return {move,reset,hide,wear,model,get shape(){return model().shape},get root(){return model().root},tracks:{draw,away,cuts,stab,show},rehearse(){for(const t of [idle,draw,away,...cuts,stab,show])t.touch??=rehearse(t)},laid,touchAt};
};
