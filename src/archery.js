// Near peak weight the string travels slowly. At rollover the load
// falls to a fifth and the release hand settles against the draw stop.
function cancelDraw(p){p.triggerGuard=true;p.heldAt=-1;p.letDown=true}
const bowWeight=d=>.2+.8*smoothStep(d,0,.32)*(1-smoothStep(d,.57,.92));
const bowZero=m=>.08/m+4.905*(m/BOW.velocity-STEP)/BOW.velocity;
function inheritFlight(r){
  // The host and guest both start with a direction in the cabin frame.
  if(coast.flying()){
    const t=coast.track,a=coast.aircraft(t),b=coast.aircraft(t-STEP);
    const v=coast.secure?coast.air.speed:['x','y','z'].map(k=>(a[k]-b[k])/STEP);
    const x=r.dx*r.speed+v[0],y=r.dy*r.speed+v[1],z=r.dz*r.speed+v[2];
    r.relative=[r.dx,r.dy,r.dz];r.speed=Math.hypot(x,y,z);
    r.dx=x/r.speed;r.dy=y/r.speed;r.dz=z/r.speed;
  }
  return r;
}
const arrowSpec=power=>({...BOW,velocity:BOW.slack+(BOW.velocity-BOW.slack)*power,damage:BOW.graze+(BOW.damage-BOW.graze)*power});
const drawOf=aim=>clamp((aim-.52)/.48,0,1);
// Allow room for a vertical bow. The sight may see through a narrow
// opening while the upper cam still touches a lintel or the low roof.
function bowRoom(p){
  if(coast.flying())return true;
  const x=p.x+(p.peekX||0),z=p.z+(p.peekZ||0),y=p.y+1.55-.46*p.crouch;
  const h=Math.cos(p.pitch),dx=-h*Math.sin(p.yaw),dz=-h*Math.cos(p.yaw),dy=Math.sin(p.pitch);
  if(plan.shot(x,y,z,dx,dy,dz,.48)<.48)return false;
  return plan.shot(x+.48*dx,y+.48*dy,z+.48*dz,0,1,0,.28)>=.28;
}
function bowStep(p,dt,free,firing){
  const since=score-p.shotAt;
  p.bowBlocked=free&&!!(firing||rightDown||p.draw)&&!bowRoom(p);
  if(p.bowBlocked){
    if(!p.draw&&wasClicked(0))showNote('STEP BACK TO DRAW',1);
    free=false;
  }
  // The next arrow is out of the quiver and onto the string by itself.
  if(p.mag&&p.shotAt>=0&&since>=.96&&since-dt<.96){bowNock(p);p.pitchV-=.12}
  if(p.draw&&(!free||wasPressed('reload')))cancelDraw(p);
  if(!p.draw)p.letDown=false;
  const ready=free&&!p.letDown&&!p.triggerGuard&&p.cooldown<=0&&p.mag;
  if(ready&&firing&&!p.draw)p.pullTime=0;
  if(ready&&firing){
    if(!p.draw){bowDrawSound(p);p.strainAt=score+5.6;if(!p.toldBow){p.toldBow=true;showNote('LET GO TO LOOSE  /  R  LET DOWN',2)}}
    const old=p.draw;
    const u=p.pullTime=Math.min(1,(p.pullTime||0)+dt/BOW.pull);
    p.draw=u+.04*Math.sin(2*Math.PI*u);
    const weight=bowWeight(p.draw);
    p.pitchV+=dt*(.28*weight-.12);
    if(old<1&&p.draw===1){p.heldAt=score;p.pitchV-=.1}
    if(p.heldAt>=0){
      if(score>p.strainAt){bowStrain(p);p.strainAt=score+1.5+random()}
      // Arms tire. After five seconds the point will not stay put.
      const tired=Math.min(1,Math.max(0,score-p.heldAt-5)/3.2)*(1-.4*p.crouch);
      p.yaw+=dt*.034*tired*Math.sin(4.3*score);p.pitch+=dt*.03*tired*Math.sin(5.9*score+1);
    }
    return;
  }
  if(p.draw>0){
    if(ready&&p.draw>=BOW.least)return looseArrow(p);
    p.letDown=true;p.draw=Math.max(0,p.draw-dt/.24);
  }
  p.heldAt=-1;
}
function looseArrow(p){
  const power=p.draw,spec=arrowSpec(power);
  if(!archery())p.mag--;
  p.safeUntil=0;shots++;p.cooldown=BOW.interval;p.draw=0;
  cameraPose(p);
  const aim=muzzleDir.set(0,0,-1).applyQuaternion(camera.quaternion),{x,y,z}=camera.position;
  const tired=p.heldAt>=0?Math.min(1,Math.max(0,score-p.heldAt-5)/3.2):0;
  const spread=((1-power)*.022+.00084+.0085*p.walk+.007*tired)*(1-.25*p.crouch)*(1-.45*p.ads)+(p.ground?0:.03);
  const r=Math.sqrt(random())*spread,theta=random()*Math.PI*2;
  const dx=aim.x+r*Math.cos(theta)*Math.cos(p.yaw),dz=aim.z-r*Math.cos(theta)*Math.sin(p.yaw);
  // It leaves a little upwards, to come back to the pin at fifteen metres.
  const flat=Math.hypot(dx,dz),dy=aim.y+r*Math.sin(theta)+bowZero(15)*flat;
  const sight=plan.shot(x,y,z,dx,aim.y,dz,56);
  const clear=plan.shot(x,y-.08,z,dx,dy,dz,sight)>=sight-.1;
  const round=launchKit(p,x,clear?y-.08:y,z,dx,clear?dy:dy-.08/15*flat,dz,spec);
  arrows.loose(p,round.x,round.y,round.z,round.dx,round.dy,round.dz,round.speed);
  if(lan.live)lan.shot(p,round,power);
  p.heldAt=-1;p.shotAt=score;
  rifle.bow.loose(power);bowLoose(p,power);hearShot(p);
  // No blast, only the limbs stopping. The chest feels it all the same.
  p.pitchV-=.55*power;p.rollV+=.5*power;p.recoilSpeed+=.22*power;
}
// Somebody else let one go: heard here, seen, and followed to where it lands.
function arrowFrom(a,x,y,z,dx,dy,dz,speed){
  if(bearingBow(a)){
    a.shotAt=score;a.draw=0;a.aim=.52;
    if(a.netPose)a.netPose[8]=a.aim;
    if(lan.observing(a))rifle.bow.loose();
  }
  bowLoose(a,clamp((speed-BOW.slack)/(BOW.velocity-BOW.slack),.3,1));
  arrows.loose(a,x,y,z,dx,dy,dz,speed);
}
// A rival with a bow. He draws when he sees somebody, holds until the point
// has settled, and aims where that somebody is going to be.
function bowman(a,b,ghost,dt){
  const mark=b||(ghost&&score>ghost.from?ghost:null),turned=mark&&Math.abs(wrap(angle(a,mark)-a.yaw))<.3;
  const since=score-a.shotAt;
  if(a.shotAt>=0&&a.rounds&&since>=.96&&since-dt<.96)bowNock(a);
  if(!a.rounds){
    a.draw=0;
    if(issued()){a.knife=1;a.knifeAt=score;a.cutAt=-9;a.cutDue=false;a.think=0}
    else{a.weapon=1;a.rounds=secondarySpec(a).capacity}
    return;
  }
  if(!mark||a.cooldown>0||a.hit>.5||elapsed<1.4){
    a.draw=Math.max(0,(a.draw||0)-dt/.3);a.hold=0;return;
  }
  if(b)a.sight+=dt;
  if(!a.draw)bowDrawSound(a);
  if(a.draw<1){
    // Everyone has to reach the same draw stop. Only the settling time varies.
    a.draw=Math.min(1,(a.draw||0)+dt/(BOW.pull+.04));
    a.hold=score+.08+.34*random()*(a.duelSkill?.reaction??1);
    return;
  }
  if(score<a.hold||!turned||Math.abs(wrap(angle(a,mark)-a.yaw))>.11)return;
  if(b&&!plan.sees(a,b,1.44-.32*a.crouch,chest(b)))return;
  bowShot(a,mark);
}
function bowShot(a,b){
  const d=dist(a,b),t=d/BOW.velocity,[wide,loose]=instinct.hurry(a,b);
  const error=a.duelSkill?.error??1;
  a.draw=0;a.cooldown=BOW.interval+.04+random()*.63*(a.duelSkill?.recovery??1);
  if(!archery())a.quiver=--a.rounds;
  // Leads are guessed. A ghost has no speed at all.
  const pace=b.previousX===undefined?0:(.45+.6*random())*t/STEP;
  const mx=clamp((b.x-(b.previousX??b.x))*pace,-1.4,1.4),mz=clamp((b.z-(b.previousZ??b.z))*pace,-1.4,1.4);
  const cone=(.2+.026*d+.14*a.walk)*loose/(1.15+Math.min(.35,a.sight*.126)),theta=random()*6.283,off=Math.sqrt(random())*cone*error;
  const x=a.x+(a.peekX||0),z=a.z+(a.peekZ||0),y=(a.y||0)+1.42-.32*a.crouch,dx=b.x-x,dz=b.z-z,flat=Math.max(.05,d);
  const spread=wide*error+a.driftX*.8*loose+off*Math.cos(theta);
  const tx=b.x+mx+(b.peekX||0)*.81+spread*dz/flat,tz=b.z+mz+(b.peekZ||0)*.81-spread*dx/flat;
  const ty=chest(b)+a.driftY*.7+off*Math.sin(theta)+4.905*t*t;
  const round=launchKit(a,x,y,z,tx-x,ty-y,tz-z,BOW,.15);
  arrowFrom(a,round.x,round.y,round.z,round.dx,round.dy,round.dz,round.speed);
  if(lan.live)lan.shot(a,round);
}
