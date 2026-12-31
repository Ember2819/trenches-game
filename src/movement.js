// Foot positions are in metres above the current storey. The two maps that
// share a stairwell use identical coordinates except for a 3.82 m Y offset.
const smoothStep=THREE.MathUtils.smoothstep;
function wellAt(x,z){
  const floor=map.floors[level];
  for(let i=0;i<2;i++){
    const w=i?floor.down:floor.up;
    if(w&&z*w.dir>=8.69&&Math.abs(x-w.x-.86*w.side)<1.76)return w;
  }
  return null;
}
function stairHeight(w,x,z){
  const u=(x-w.x)*w.side,t=z*w.dir;
  const ramp=clamp((t-8.7)/2.57,0,1);
  return (u<.86?ramp:2-ramp)*1.91+(w.from===level?0:-3.82);
}
function floorY(x,z){
  const w=wellAt(x,z);
  return w?stairHeight(w,x,z):0;
}
function canAscend(){return mode===RESCUE&&!remaining&&(level!==3||rescued===2)}
function stairGuide(p){
  const w=wellAt(p.x,p.z);
  if(!w)return null;
  const up=w.from===level;
  if(!up&&(p.x-w.x)*w.side>1.42)return {x:w.x+1.72*w.side,z:w.dir*7.89};
  const middle=p.z*w.dir<11.68;
  return {x:w.x+(middle?0:1.72)*w.side,z:12*w.dir};
}
function spawnMovement(p){
  Object.assign(p,{y:0,vy:0,ground:true,jumpBuffer:0,grace:0,mantle:null,ladder:null,rung:0,climb:0,fold:0,stair:false,land:0,landImpulse:0,step:0});
}
// Pick the nearest patch of the actual top that can take the left palm.
// This can be behind the first collision, as on the foot of a road barrier.
function handhold(p,dx,dz,top,d){
  let best=null,cost=Infinity;
  const x=p.x+(d-.116)*dx+.212*dz,z=p.z+(d-.116)*dz-.212*dx;
  for(const b of plan.boxes){
    if(Math.abs(b.h-top)>.008||b.r-b.l<.135||b.b-b.f<.135)continue;
    const ex=Math.min(.128,(b.r-b.l)*.5),ez=Math.min(.128,(b.b-b.f)*.5);
    const X=clamp(x,b.l+ex,b.r-ex),Z=clamp(z,b.f+ez,b.b-ez);
    const along=(X-p.x)*dx+(Z-p.z)*dz,across=(X-p.x)*dz-(Z-p.z)*dx;
    if(along<.19||along>d+.16||across<-.068||across>.42||!plan.fits(X,Z,top+.008,.085,.19))continue;
    const error=along+1.24*Math.abs(across-.235);
    if(error>=cost)continue;
    best={x:X,y:b.h+.002,z:Z};cost=error;
  }
  return best;
}
// A Space press at a reachable lip carries the camera up, over, then down
// onto the object. Check clearance along the whole path, including lintels.
function findLedge(p){
  const dx=-Math.sin(p.yaw),dz=-Math.cos(p.yaw);
  for(let n=1;n<=10;n++){
    const x=p.x+dx*n*.092,z=p.z+dz*n*.092;
    let top=plan.support(x,z,p.y+1.61,.045);
    if(top<=p.y+.26)continue;
    const reach=n*.092+.24;
    // A barrier can have a wide concrete foot and a narrower upper ledge.
    top=Math.max(top,plan.support(p.x+dx*reach,p.z+dz*reach,p.y+1.61,.16));
    // Nobody climbs out of a 1v1, and out of the trenches only by ladder.
    if(top>2.05&&(section||atSea()||inArena()||isAshline()&&p.y<2.4))return;
    if(!plan.fits(p.x,p.z,p.y,.245,top-p.y+1.72))return;
    for(let k=1;k<=7;k++){
      const d=reach*k/7;
      if(!plan.fits(p.x+dx*d,p.z+dz*d,top+.005,.245,1.72))return;
    }
    const endX=p.x+dx*reach,endZ=p.z+dz*reach;
    if(plan.support(endX,endZ,top+.025,.17)<top-.06)return;
    const h=top-p.y,hand=h>.59&&handhold(p,dx,dz,top,reach);
    // Let the last stride carry the hips to the face, stopping short of
    // the obstruction until the trailing boot is free of the upper lip.
    let advance=0;
    for(let u=.028;u<reach-.47;u+=.028){
      if(!plan.fits(p.x+dx*u,p.z+dz*u,p.y,.251,h+1.72))break;
      advance=u;
    }
    return {x:p.x,y:p.y,z:p.z,dx:dx*reach,dz:dz*reach,h,hand,yaw:p.yaw,
      height:1.48-.48*p.crouch,advance:advance/reach,time:0,duration:(hand?.47:.29)+.285*h};
  }
}
/*@@include(ladder.js)*/
function stepPlayer(p,dt,forward,strafe){
  const held=battle.held;
  if(held)forward=strafe=0;
  const ox=p.x,oz=p.z;
  // Feet stop on contact. The chest follows a fraction later as knees
  // compress, then recovers over several strides.
  p.land=damp(p.land,p.landImpulse,34,dt);
  p.landImpulse=damp(p.landImpulse,0,14,dt);
  p.step=damp(p.step,0,17,dt);
  if(!p.ashore&&!p.mantle&&climbLadder(p,dt,forward))return;
  if(!p.mantle&&p.climb)p.climb=p.climb<.004?0:damp(p.climb,0,9,dt);
  p.grace=p.ground?.085:p.grace-dt;
  p.jumpBuffer=wasPressed('jump')?.14:p.jumpBuffer-dt;
  if(!p.ashore&&p.jumpBuffer>0&&p.grace>0&&!p.mantle&&!held){
    p.jumpBuffer=p.grace=0;p.duck=false;
    const ledge=forward>0&&!p.stair&&!p.swap&&p.reload<0&&!p.heal&&findLedge(p);
    p.inspect=-1;
    if(ledge){
      p.mantle=ledge;p.ground=false;p.vx=p.vz=p.vy=0;clack(3,.59);
    }else{
      p.vy=4.09;p.ground=false;boot(.62);
    }
  }
  if(p.mantle){
    const m=p.mantle,t=Math.min(1,(m.time+=dt)/m.duration);
    const f=m.advance*smoothStep(t,0,.31)+(1-m.advance)*smoothStep(t,m.hand?.61:.45,.99);
    p.x=m.x+m.dx*f;p.z=m.z+m.dz*f;
    p.y=m.y+m.h*smoothStep(t,m.hand?.16:0,m.hand?.63:.52)+.06*Math.sin(Math.PI*t);
    p.climb=Math.max(m.from||0,smoothStep(t,0,.284))*(1-smoothStep(t,.68,.985));
    if(m.hand){
      // The lens follows the shoulders. Bend at contact, then push with
      // the arm as the knee rises and straighten on the upper surface.
      const seat=.313-.155*smoothStep(m.h,.8,1.54);
      const eye=mix(m.height,m.h+seat,smoothStep(t,0,.288))+
        (.67-seat)*smoothStep(t,.284,.615)+(.81-.48*p.crouch)*smoothStep(t,.454,.978);
      p.fold=p.y-m.y+1.48-.48*p.crouch-eye;
    }
    p.walk=damp(p.walk,0,17,dt);
    if(t>=1){p.ground=true;p.mantle=null;p.fold=0;p.landImpulse=.066;boot(.91)}
    return;
  }
  const top=1.72-.48*p.crouch;
  const field=mode!==RESCUE;
  const walking=atSea()?(p.heal?.68:p.duck?1.32:mix(2.68,1.53,p.ads)):isAshline()?p.heal?.68:p.duck?1.28:mix(2.55,1.42,p.ads):
    p.stair?2.3:p.heal?.68:p.duck?1.54:mix(field?3.3:3.08,field?1.8:1.66,p.ads);
  const pace=p.sprint?mix(walking,runPace(p,field),p.sprint):walking;
  const speed=pace*activeSpec(p).walk/Math.max(1,Math.hypot(forward,strafe));
  const drive=p.ground?field?20:17:4;
  p.vx=damp(p.vx,(strafe*Math.cos(p.yaw)-forward*Math.sin(p.yaw))*speed,drive,dt);
  p.vz=damp(p.vz,(-forward*Math.cos(p.yaw)-strafe*Math.sin(p.yaw))*speed,drive,dt);
  if(p.ashore)return coast.air.walk(p,dt);
  function step(x,z){
    const w=wellAt(x,z);
    if(w&&w.from===level&&!canAscend()){
      if(noteTime<=0)showNote(mode!==RESCUE?'STAIRWELL SEALED':remaining?'CLEAR THIS FLOOR FIRST':'RELEASE BOTH HOSTAGES FIRST',1.3);
      return;
    }
    const atStair=!!w||p.stair,base=floorY(x,z);
    const surface=atStair?base:plan.support(x,z,p.y+.241,.245);
    if(w&&(!p.stair&&Math.abs(surface-p.y)>1.4||surface>p.y+.246))return;
    // A planted foot can step up. A jumping boot has to clear the lip
    // before its horizontal sweep can pass over it.
    const y=p.ground?Math.max(p.y,surface):p.y;
    if(!atStair&&theatre===DISTRICT&&level===0&&z<13&&p.z>=13&&y+top>3.36)return;
    if(!plan.fits(x,z,y,.245,top)||!wardDoors.push(p,x,z,.266))return;
    if(p.ground&&surface-p.y<=.245&&p.y-surface<.249){
      if(!atStair)p.step+=p.y-surface;
      p.y=surface;
    }
    p.x=x;p.z=z;
  }
  step(p.x+p.vx*dt,p.z);
  step(p.x,p.z+p.vz*dt);
  const w=wellAt(p.x,p.z);
  p.stair=!!w;
  const ground=w?stairHeight(w,p.x,p.z):plan.support(p.x,p.z,p.y+.025,.245);
  if(!p.ground||p.y-ground>.02){
    p.vy-=11.6*dt;
    const ny=p.y+p.vy*dt;
    if(ny<=ground&&(w||p.vy<0)){
      p.landImpulse=clamp(-p.vy*.021,.018,.16);
      if(p.vy< -1.4){
        const power=clamp(-p.vy*.29,.58,1.46);
        boot(power);
        if(ground===0&&map.floors[0].wetness)fieldEffects.splash(p.x,p.z,power);
        hearMotion(p,clamp(-p.vy*1.75,3.15,10));
      }
      p.y=ground;p.ground=true;p.vy=0;
    }else{
      if(p.vy>0&&((!w&&theatre===DISTRICT&&level!==4&&p.z<13&&ny+top>3.36)||!plan.fits(p.x,p.z,ny,.245,top)))p.vy=0;
      else p.y=ny;
      p.ground=false;
    }
  }else p.y=ground;
  const v=Math.hypot(p.x-ox,p.z-oz)/dt;
  p.walk=damp(p.walk,p.ground?Math.min(1,v/2.7):0,12,dt);
  const phase=p.phase;
  if(p.ground)p.phase+=v*dt*(w?5.6:(isAshline()?2.72+1.1*p.crouch:2.62+.7*p.crouch)-.56*p.sprint);
  if(Math.floor(phase/Math.PI)!==Math.floor(p.phase/Math.PI)){
    const power=.91+.25*p.sprint-.51*p.crouch;
    boot(power);
    if(p.y<.12&&(isAshline()||map.floors[0].wetness)){
      const side=(Math.floor(p.phase/Math.PI)&1)?1:-1;
      const x=p.x+side*.112*Math.cos(p.yaw),z=p.z-side*.112*Math.sin(p.yaw);
      if(isAshline())fieldEffects.foot(x,z,p.yaw,side,power);
      else if(Math.abs(p.y)<.04)fieldEffects.splash(x,z,power,p.yaw,side,p);
    }
    hearMotion(p,4.75+3.5*p.sprint-3.48*p.crouch);
  }
  if(w&&w.from===level&&p.z*w.dir>11.47&&(p.x-w.x)*w.side>.89&&canAscend()){
    if(lan.live)return lan.ascend(p);
    p.y-=3.82;
    enter(level+1,true);
  }
}
// Followers come up from the floor below in single file, then
// rejoin their individual formation slots when they clear the top riser.
function queueOnStair(a,slot){
  const w=map.floors[level].down;
  a.path=[];a.queue=slot;
  a.x=w.x;a.z=(10.96-.48*Math.min(slot,4))*w.dir;
  a.y=stairHeight(w,a.x,a.z);a.yaw=w.dir>0?Math.PI:0;
  a.model.root.visible=false;
  rememberPose(a);
}
// An actor exists on the new storey as soon as they enter the stairwell.
// Keep this independent of the frustum, including for incoming rounds.
const onApproach=a=>a.queue!=null&&elapsed<a.queue*.38;
function climbWithSquad(a,dt){
  const w=map.floors[level].down;
  if(onApproach(a))return;
  const u=(a.x-w.x)*w.side,t=a.z*w.dir;
  const across=u>.86;
  const x=w.x+(t>11.77||across?1.72:0)*w.side;
  const z=(u>1.49?7.85:12.01)*w.dir;
  const d=Math.max(.001,Math.hypot(x-a.x,z-a.z));
  // Slow at a stationary back in the narrow passage. Compare along the
  // route, so a companion one flight below cannot block the other lane.
  const dirX=(x-a.x)/d,dirZ=(z-a.z)/d;
  let pace=2.25;
  function yieldTo(b){
    if(Math.abs(a.y-b.y)>.74)return;
    const dx=b.x-a.x,dz=b.z-a.z,along=dirX*dx+dirZ*dz;
    if(along<=0||along>1.34||Math.abs(dx*dirZ-dz*dirX)>.68)return;
    pace=Math.min(pace,Math.max(0,along-(b===player?.87:.64))*6);
  }
  yieldTo(player);
  for(const b of actors)if(b.active&&b.hp&&b.queue!=null&&b.queue<a.queue)yieldTo(b);
  const speed=Math.min(pace*dt,d);
  a.yaw+=wrap(Math.atan2(a.x-x,a.z-z)-a.yaw)*Math.min(1,dt*11);
  a.x+=(x-a.x)*speed/d;a.z+=(z-a.z)*speed/d;
  a.y=stairHeight(w,a.x,a.z);a.phase+=speed*6.3;
  a.walk=damp(a.walk,.83*pace/2.25,12,dt);
  if(across&&t<8.12){a.queue=null;a.y=0;a.think=0}
}
