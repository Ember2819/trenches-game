// One way up. A ladder stands against the far wall of each shaft: walk into
// it and keep walking. Both hands are on the rungs, so the weapon hangs until
// the lip. Space lets go.
const hanging=p=>!!(p.mantle||p.ladder);
function ladderBy(p){
  // Not between players. Whoever got up there first would own the match.
  if(!isAshline()||isVersus())return null;
  return map.floors[0].ladders.find(l=>{
    const out=(l.x-p.x)*l.nx+(l.z-p.z)*l.nz,side=Math.abs((p.x-l.x)*l.nz-(p.z-l.z)*l.nx);
    return out>-.08&&out<.62&&side<.46;
  })||null;
}
function climbLadder(p,dt,forward){
  let l=p.ladder;
  if(!l){
    if(forward<=0||p.swap||p.reload>=0||p.heal||p.y>1)return false;
    l=ladderBy(p);
    if(!l||-Math.sin(p.yaw)*l.nx-Math.cos(p.yaw)*l.nz<.5)return false;
    Object.assign(p,{ladder:l,rung:0,inspect:-1,duck:false,ground:false,grace:0});
    play(takeSound('grip'),.9,.92,0,undefined,-.14);
  }
  if(wasPressed('jump')){p.ladder=null;p.vx=p.vz=p.vy=0;return false}
  // The body is hauled up between two reaches of the arms.
  const v=forward>0?1.22:forward<0?-1.55:0,before=p.rung;
  p.vx=p.vz=p.vy=0;
  p.rung+=Math.abs(v)*dt/.29;
  p.x=damp(p.x,l.x-l.nx*.33,8,dt);p.z=damp(p.z,l.z-l.nz*.33,8,dt);
  p.y=Math.max(0,p.y+v*dt*(.42+.92*Math.sin(Math.PI*(p.rung%1))**2));
  p.climb=damp(p.climb,.8,8,dt);p.walk=damp(p.walk,0,12,dt);
  if(Math.floor(before)!==Math.floor(p.rung)){
    const side=Math.floor(p.rung)%2?1:-1;
    p.rollV=clamp(p.rollV+.62*side,-4.5,4.5);p.pitchV=clamp(p.pitchV-.2,-2.5,3.4);
    play('timber'+(foleyRand()*6|0),.5,1.12+.1*foleyRand(),0,undefined,.16*side,0,5200);
    if(foleyRand()<.5)play('creak'+(foleyRand()*3|0),.3,1.05+.2*foleyRand(),0,undefined,-.1*side,.05);
    hearMotion(p,4.2);
  }
  if(!p.y&&v<0){p.ladder=null;p.ground=true;return true}
  if(p.y>l.top-1.06){
    // Elbows over the edge, then a knee.
    const h=l.top-p.y;
    p.ladder=null;
    p.mantle={x:p.x,y:p.y,z:p.z,dx:l.nx*1.04,dz:l.nz*1.04,h,hand:false,yaw:p.yaw,
      height:1.48,advance:0,time:0,duration:1.12,from:p.climb};
    clack(3,.59);play('spill'+(foleyRand()*2|0),.4,1.1,0,.8,.1,.35);
  }
  return true;
}

// The ground above belongs to somebody with a rifle and all night. He needs a
// few seconds to find a person standing on it, and longer if they keep low.
// Only the lead's machine decides. The others are told what they hear.
const overlook=(()=>{
  // Four hides beyond the edge of the map. The nearest is never the one.
  const hides=[[-58,-34],[52,-47],[61,38],[-49,55]];
  let watched=new Map();
  const reset=()=>{watched=new Map()};
  const exposed=a=>a.hp>0&&a.active!==false&&(a.y||0)>2.2;
  function receive(a,k,hit){
    const [x,z]=hides[k]||hides[0],d=dist(player,{x,z}),far={x,z};
    if(a===player&&!hit)passingShot(stereo(far),.95);
    if(a!==player&&dist(a,player)<14)passingShot(stereo(a),.3);
    // The bullet is here before the bang. That is how far away he is.
    const path={x,y:3+3.82*level,z,d,wall:0,delay:0,pan:stereo(far),rear:0,rearHz:9000};
    play('longbow'+(Math.random()*4|0),.36,.86,0,undefined,path,.24,2600);
    play('treeline',.5,.62,0,undefined,-.3*path.pan,.42,1500);
  }
  function fire(a,w){
    const hit=w.shots>0&&random()<(a.crouch>.6?.42:.72)-.18*Math.min(1,a.walk);
    w.shots++;w.next=score+(hit?3.4:2.1)+1.6*random();
    receive(a,w.hide,hit);
    if(lan.live)lan.sniped(a,w.hide,hit);
    if(a===player&&w.shots===1)showNote('SNIPER  /  GET BACK IN THE TRENCH',2.6);
    if(!hit)return;
    const [x,z]=hides[w.hide],yaw=Math.atan2(a.x-x,a.z-z);
    a.headHit=false;a.strikeX=a.x-.14*Math.sin(yaw);a.strikeZ=a.z-.14*Math.cos(yaw);a.strikeY=1.26-.42*(a.crouch||0);
    // On the wire he is one of theirs, so nobody is blamed for it.
    wound(a,44+8*random(),{x,z,y:3,kind:'enemy',hp:1,weapon:0,standIn:foes[0],i:-1});
  }
  function step(dt){
    if(!isAshline()||isVersus()||evacuation)return;
    for(const a of squad){
      if(a!==player&&!a.human)continue;
      let w=watched.get(a);
      if(!exposed(a)){if(w){w.seen=Math.max(0,w.seen-dt*.7);if(!w.seen)watched.delete(a)}continue}
      if(!w)watched.set(a,w={seen:0,shots:0,next:0,hide:random()*hides.length|0});
      w.seen+=dt*(a.crouch>.6?.5:1)*(afterDark.value?.85:1.15)*(a.lamp?1.6:1);
      if(w.seen>4.2&&score>=w.next)fire(a,w);
    }
  }
  return {step,reset,receive};
})();
