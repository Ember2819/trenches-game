// Start the two reserve skiffs outside the hull. They swing parallel to
// the freighter and shut down at the ladders. Boat, wake and gunman use
// the same clock on the lead and guests.
function relief(side,t){
  const first=sampleSeed(deploymentSeed+327)<.5?-1:1;
  const delay=side===first?0:2.2+sampleSeed(deploymentSeed+21)*3.6;
  const age=raid?t-raid-delay:-1,r=1-smoothStep(age,0,5.2);
  const far=side<0?21:32;
  const x=side*(11.17+far*r*r),z=(side<0?8.7:-2)+23*r;
  return {x,z,y:sea+swell(x,z,t),yaw:Math.atan2(side*2*far*r,23),age};
}
function reinforce(){
  raid=score;
  const port=sampleSeed(deploymentSeed+327)<.5;
  for(let j=0;j<2;j++){
    const a=foes[posts.length+j],side=port===!j?-1:1;
    prepare(a,{x:8.72*side,z:side<0?8.7:-2},side*PI2,72);
    a.primary=3;a.onLadder=true;a.side=side;
    const boat=relief(side,score);
    a.x=boat.x;a.z=boat.z;a.y=boat.y+.35;a.crouch=.76;rememberPose(a);
    remaining++;
  }
  resetDefenders(posts.length);
  radio();showNote('BOARDERS  /  BOTH LADDERS  ·  '+(port?'PORT':'STARBOARD')+' FIRST',4);
}
function climbRail(a,dt){
  const boat=relief(a.side,score),t=boat.age-5.84;
  if(t<-.5){
    a.x=boat.x;a.y=boat.y+.35;a.z=boat.z;
    a.yaw=boat.yaw+wrap(a.side*PI2-boat.yaw)*smoothStep(t,-1.37,-.51);
    a.crouch=.76;a.walk=0;return;
  }
  a.z=boat.z;
  const u=smoothStep(t,0,3.6),over=smoothStep(t,2.94,4.28);
  a.x=a.side*(11.1-.42*smoothStep(t,-.5,.61)-.28*u-1.68*over);
  a.y=mix(boat.y+.35,1.13,u)*(1-smoothStep(t,3.72,4.4));
  a.yaw=a.side*PI2;a.pitch=.21*Math.sin(u*Math.PI);a.aim=.05;
  a.crouch=.76*(1-u)+.59*over;
  a.walk=0;a.target=null;
  if(t<4.4)return;
  a.onLadder=false;a.alert=true;a.cooldown=.84;a.think=0;
  a.last={x:0,z:-10};a.remember=6;
}
function casualty(a){
  if(!a.bound)rescued--;
  if(task===a){task=null;hold=0;rescue.reset()}
  a.bound=false;
  if(civilians.filter(c=>c.hp).length<minimum)return finish(false,'Two crew lost. At least '+minimum+' must survive.');
  showNote('CREW LOSS  /  EVERY SURVIVOR MUST MAKE IT',3);
}
function agent(a,dt){
  if(!landed){aim(a,dt);return true}
  if(!a.hp){
    if(a.onLadder&&Math.abs(a.x)>9.5){
      const boat=relief(a.side,score);
      a.y=Math.max(boat.y+.3,a.y-9.81*dt*a.death);
      a.x=damp(a.x,boat.x,5,dt);a.z=boat.z;
    }
    return false;
  }
  if(air.secure||a.onLadder||a.kind==='hostage'){
    a.time=score;a.hit=damp(a.hit,0,10,dt);
    if(air.secure)air.passenger(a,dt);
    else if(a.onLadder)climbRail(a,dt);
    else if(!a.bound){
      // Shelter where they were found until both sides of the ship are
      // clear. None of the holding positions is in a doorway.
      a.riseTime=Math.max(0,a.riseTime-dt);
      a.low=!!remaining;
      a.crouch=damp(a.crouch,a.low?.87:0,6,dt);
      a.yaw+=clamp(wrap(angle(a,player)-a.yaw),-dt*2,dt*2);
    }
    return true;
  }
  return false;
}
