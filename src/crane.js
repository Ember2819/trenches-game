// Loading a revolver. The cylinder swings out, a slap on the rod clears it, a
// speedloader fills it and a flick of the wrist shuts it. The support hand
// leads its own wrist through stations instead of riding on a magazine.
const crane=!wheeled?null:(()=>{
  // Six millimetres of loader stand between the knob and the drum. The knob
  // lies in the curled fingers, which point roughly along the bore.
  const held=new V(-9,25,-110).sub(arms.wristAt),knob=24;
  const flat={open:.55,flat:.45},cup={mag:.5,open:.34,fist:.12},loose={open:1};
  // Up from the lower left, the way a palm finds a door knob. The back
  // of the glove faces the eye and leaves the frame in plain sight.
  const toChamber=arms.aim([.70,.66,-.27],[-.10,-.28,-.95]);
  const wrist=(t,at,finger,palm,digits)=>({t,p:new V(...at),q:arms.aim(finger,palm),digits});
  // The loader is where it must be, and the wrist follows from that.
  const carry=(t,x,y,z,q=toChamber)=>({t,p:held.clone().applyQuaternion(q).negate().add(new V(x,y,z+knob)),q,digits:cup});
  const X=-26.1,Y=-22.6,back=-53.4;
  const loadingWay=[
    wrist(0,[-46,-96,-62],[.6,.2,-.77],[.5,.8,.3],loose),
    wrist(.14,[-104,-66,-74],[.7,.3,-.64],[.72,.6,.2],loose),
    wrist(.27,[-110,-44,-132],[.7,.5,-.5],[.72,-.1,.68],flat),
    wrist(.385,[-96,-62,-206],[.62,.76,-.1],[.1,-.14,.98],flat),
    wrist(.43,[-94,-62,-214],[.62,.76,-.1],[.1,-.14,.98],flat),
    wrist(.468,[-88,-60,-172],[.62,.77,.02],[.1,-.14,.98],flat),
    wrist(.51,[-90,-64,-180],[.62,.77,0],[.1,-.1,.98],flat),
    wrist(.62,[-140,-180,-120],[.4,.3,-.86],[.5,.8,.2],loose),
    wrist(.7,[-200,-330,30],[.5,.6,-.6],[.0,-.4,-.9],cup),
    carry(.9,X-74,Y-78,40),
    carry(1.05,X-30,Y-44,32),
    carry(1.18,X-1,Y-2,-2),
    carry(1.32,X,Y,back),
    carry(1.37,X,Y,back),
    // Down and out of the way. The gun is whipped to the right and the
    // cylinder swings home by its own weight.
    wrist(1.455,[-132,-168,-4],[.6,.6,-.53],[.2,-.3,-.93],loose),
    wrist(1.6,[-140,-190,-20],[.6,.4,-.7],[.5,.2,-.6],loose),
    wrist(1.8,[-96,-128,-50],[.6,.25,-.76],[.6,.7,.1],loose),
    wrist(2,[-60,-90,-62],[.6,.2,-.77],[.5,.8,.3],loose)
  ];
  // Idle hands: a brush down the flutes sets it spinning.
  const spinningWay=[
    wrist(.3,[-90,-120,-40],[.6,.3,-.74],[.5,.8,.3],loose),
    wrist(.39,[-128,-46,-22],[.74,.42,-.52],[.52,-.84,.05],flat),
    wrist(.425,[-122,-66,-24],[.76,.36,-.54],[.5,-.86,.1],flat),
    wrist(.47,[-124,-116,-26],[.78,.24,-.58],[.44,-.88,.16],flat),
    wrist(.56,[-160,-160,-30],[.6,.1,-.8],[.6,.4,.6],loose),
    wrist(.7,[-150,-160,-40],[.6,0,-.8],[.6,.4,.6],loose),
    wrist(.775,[-120,-106,-20],[.16,.72,-.68],[.95,-.06,.2],flat),
    wrist(.82,[-70,-98,-26],[.2,.72,-.67],[.95,-.06,.2],flat),
    wrist(.95,[-60,-90,-62],[.6,.2,-.77],[.5,.8,.3],loose)
  ];
  for(const way of [loadingWay,spinningWay])way.forEach((k,i)=>{
    const a=way[i-1],b=way[i+1];
    k.slope=a&&b?b.p.clone().sub(a.p).divideScalar(b.t-a.t):new V();
    // Hold still wherever the hand rests against the gun.
    if([a,b].some(n=>n&&n.p.distanceTo(k.p)<1))k.slope.set(0,0,0);
  });
  const lead={w:0,p:new V(),q:new T.Quaternion(),digits:{}},idly={w:0,p:new V(),q:new T.Quaternion(),digits:{}};
  function along(way,t,lead){
    let i=0;while(i<way.length-2&&t>way[i+1].t)i++;
    const a=way[i],b=way[i+1],d=b.t-a.t,k=clamp((t-a.t)/d),r=1-k,s=k*k*(3-2*k);
    lead.p.set(0,0,0).addScaledVector(a.p,r*r*(1+2*k)).addScaledVector(a.slope,r*r*k*d)
      .addScaledVector(b.p,k*k*(3-2*k)).addScaledVector(b.slope,-k*k*r*d);
    lead.q.copy(a.q).slerp(b.q,s);
    lead.digits={};
    for(const [set,w] of [[a.digits,1-s],[b.digits,s]])for(const n in set)lead.digits[n]=(lead.digits[n]||0)+set[n]*w;
  }
  const state={open:0,turn:0,spin:0,push:0,cock:1,loaded:true},grip=new V(),upright=new T.Quaternion(),aligned=new T.Quaternion();
  // The six chambers are turned with the crane. Meet them at that angle.
  const seated=new T.Quaternion().setFromEuler(new T.Euler(-PI/2,0,1.66-2*PI/3,'ZYX'));
  const points=Array.from({length:6},(_,j)=>new V(11.7*cos(PI/2+j*PI/3),11.7*sin(PI/2+j*PI/3),-60));
  const flick=(a,b,t)=>ease(a,b,t)+.07*Math.exp(-26*Math.max(0,t-b))*sin(46*Math.max(0,t-b))*(t>b);
  let shotsTurned=0,lastAge=0,spilled=false,dropped=false;
  function reset(){spilled=dropped=false}
  function move(age,rt,check,inspect){
    if(age<lastAge)shotsTurned++;
    lastAge=age;
    const out=rt<0?0:flick(.13,.23,rt)-ease(1.585,1.65,rt);
    const shown=check?ease(.3,.8,check)*(flick(.325,.365,inspect)-ease(.79,.82,inspect)):0;
    state.open=Math.max(0,out,shown);
    state.turn=shotsTurned-1+ease(.13,.27,age);
    state.cock=age<.012?1-age/.012:ease(.13,.28,age);
    // It coasts, and the last click leaves a chamber under the hammer.
    const u=inspect-.425;
    state.spin=check&&u>0?-PI*8*(1-Math.exp(-u*10.5))/(1-Math.exp(-.365*10.5))*(u<.365?1:0):0;
    state.push=rt<0?0:23*(ease(.438,.468,rt)-ease(.53,.64,rt));
    state.loaded=rt<0||rt<.462||rt>1.31;
    if(rt<.4)spilled=dropped=false;
    if(rt>=.462&&!spilled){
      spilled=true;
      if(rt<.7)ejected.spill(pistol.wheel,points,kind);
    }
    lead.w=0;
    if(rt>=0){along(loadingWay,rt,lead);lead.w=ease(.03,.15,rt)-ease(1.72,2.06,rt)}
    if(check){
      // Broken off for a reload, one way fades out under the other.
      const over=rt<0?0:lead.w;
      along(spinningWay,inspect,idly);
      const rest=check*(ease(.31,.38,inspect)-ease(.83,.96,inspect))*(1-over),all=over+rest,k=all?rest/all:0;
      if(k){
        if(over){lead.p.lerp(idly.p,k);lead.q.slerp(idly.q,k);for(const n in lead.digits)lead.digits[n]*=1-k}
        else{lead.p.copy(idly.p);lead.q.copy(idly.q);lead.digits={}}
        for(const n in idly.digits)lead.digits[n]=(lead.digits[n]||0)+idly.digits[n]*k;
      }
      lead.w=all;
    }
    // The loader hangs in the fingers until its six noses find the chambers.
    const out2=rt>=.7&&rt<1.37;
    mag.visible=out2;rounds.visible=rt<1.31;
    if(out2){
      grip.copy(held).applyQuaternion(lead.q).add(lead.p);
      aligned.copy(lead.q).multiply(upright.setFromAxisAngle(sideways,-PI/2));
      mag.quaternion.copy(aligned).slerp(seated,ease(.9,1.1,rt));
      mag.position.copy(grip).sub(p.set(0,-knob,0).applyQuaternion(mag.quaternion));
    }else if(rt>=1.37&&!dropped){
      dropped=true;
      if(rt<1.6){mag.position.set(X,Y,back);mag.quaternion.copy(seated);rounds.visible=false;ejected.lose(mag,center)}
    }
    return lead;
  }
  return {state,move,reset};
})();
