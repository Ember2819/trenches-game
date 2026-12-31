// A single incoming shell hits the earth beyond the squad's lane. Sites
// are above solid banks. This event never queries or changes actor health,
// creates a projectile, or changes cover. Only the lead calls sense().
function createCounterfire(ground){
  const sites=[[-7.4,3.8],[7.4,-3.8]].map(([x,z])=>({
    x,z,y:4.35-ground.shot(x,4.35,z,0,-1,0,5)
  }));
  let fired=-1,at=-1,entered=-1;
  function reset(){fired=at=entered=-1}
  function release(id,time){
    if(fired>=0||!sites[id]||!isAshline()||isVersus())return;
    fired=id;at=time;
    const b=sites[id];
    fieldEffects.erupt(b.x,b.y,b.z,id);
    weather.blast(b.x,b.y,b.z,1);
    if(downTime>=0&&!lan.watching)return;
    earthReport(b.x,b.y,b.z);
    if(!player.hp||lan.watching)return;
    const d=dist(player,b);
    if(d>18)return;
    const side=stereo(b),scale=(1-.78*player.ads)*(1-.85*smoothStep(d,3,18));
    // Strap deflection is scaled by the existing motion setting. Yaw
    // and pitch used by the shot simulation remain untouched.
    player.pitchV=clamp(player.pitchV-1.74*scale,-2.5,3.4);
    player.yawV=clamp(player.yawV+.86*scale*side,-3,3);
    player.rollV=clamp(player.rollV+1.91*scale*side,-4.5,4.5);
  }
  function sense(){
    if(fired>=0||isVersus())return;
    if(mode===HOLDOUT){
      if(battle.stage!==2||!battle.rest||battle.rest-score>2.16)return;
    }else{
      if(mode!==BREAKTHROUGH||battle.stage!==1)return;
      if(entered<0)entered=score;
      if(score-entered<1.06)return;
    }
    // Choose a real bank ahead of a human on the approach. Players who
    // go round the bunker will hear it from their own perspective.
    let id=-1,best=-Infinity;
    for(const a of squad)if((a===player||a.human)&&a.hp&&a.active!==false){
      for(let i=0;i<sites.length;i++){
        const b=sites[i],d=dist(a,b);
        if(d<3.6||d>13)continue;
        const dot=((a.x-b.x)*Math.sin(a.yaw)+(a.z-b.z)*Math.cos(a.yaw))/d;
        if(mode===BREAKTHROUGH&&score-entered<5.5&&(dot<.52||d>10.4))continue;
        const s=dot-.018*Math.abs(d-7);
        if(s>best){best=s;id=i}
      }
    }
    if(id<0)return;
    release(id,score);
    if(lan.live)lan.shell(id,score);
  }
  function flash(light){
    if(fired<0)return false;
    const age=score-at;
    if(age<0||age>.114)return false;
    const b=sites[fired];
    light.set(b.x,b.y+.53,b.z,1).applyMatrix4(camera.matrixWorldInverse);
    light.w=16*(1-age/.114)**2;
    return true;
  }
  return {reset,sense,release,flash,get site(){return fired},get time(){return at}};
}
