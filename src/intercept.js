// Each entry is a covered pocket and the opening it protects. The defender
// physically waits in the pocket. Footsteps can draw him around the opening,
// but the firing code still requires a visible target and a reaction time.
const intercept=(()=>{
  const forest=[
    [[-2.95,11.3,-1.5,9.8],[-.35,6.2,.7,4.7],[-8.55,8.5,-7.6,7.2]],
    [[.35,-6.2,-.7,-4.7],[-9.25,4.45,-10.6,4.4],[9.25,-4.45,10.6,-4.4]],
    [[2.95,-11.3,1.5,-9.8],[-7.85,-8.25,-7.5,-7],[8.55,-8.5,7.6,-7.2]]
  ];
  const district=[
    [[-4.41,8.68,-1.32,10.7],[4.57,8.09,1.59,10.11],[-6.92,6.03,-3.19,9.36]],
    [[-3.98,2.76,-.33,4.12],[4.57,1.54,1.34,4.04],[-5.47,-.62,-1.8,2.17]],
    [[-11.35,-6.78,-7.61,-6.91],[-4.38,-9.94,-6.52,-6.6],[-9.6,-9.93,-6.82,-8.63]]
  ];
  const basin=[[.35,-6.2,-.7,-4.7],[-.35,6.2,.7,4.7],
    [-9.25,4.45,-10.6,4.4],[9.25,-4.45,10.6,-4.4],[-10.15,-5.85,-8.6,-5.4]];
  const hall=[[-5.44,-2.52,-1.05,1.25],[5.55,-4.03,2.49,-1.26],
    [8.34,2.68,3.13,2.42],[.42,8.54,1.33,4.33],[-6.36,5.37,-1.11,4.24]];
  function covered(p){
    for(const b of squad)if(b.hp&&b.active!==false){
      if(dist(p,b)<4.1)return false;
      const eye=(b.y||0)+1.63;
      // Reject raised sightlines as well as a shoulder showing at a corner.
      if(plan.sees(b,p,eye,1.75)||plan.sees(b,p,eye,.89))return false;
      const yaw=angle(b,p),dx=Math.cos(yaw)*.41,dz=-Math.sin(yaw)*.41;
      for(const s of [-1,1])if(plan.sees(b,{x:p.x+s*dx,z:p.z+s*dz},eye,1.41))return false;
    }
    return !foes.some(a=>a.active&&a.hp&&dist(p,a)<2.15);
  }
  function choose(stage,goal){
    const surge=mode===HOLDOUT;
    const options=inArena()?map.floors[0].intercepts[surge?1:stage]:surge?(isAshline()?basin:hall):(isAshline()?forest:district)[stage];
    if(!options)return null;
    const offset=(deploymentSeed+stage*3)>>>0;
    for(let i=0;i<options.length;i++){
      const [x,z,X,Z]=options[(offset+i)%options.length],p=plan.snap({x,z});
      if(Math.hypot(p.x-x,p.z-z)>1.65||wellAt(p.x,p.z)||!covered(p))continue;
      const exit=plan.snap({x:X,z:Z});
      if(!plan.route(p,exit).length||!plan.route(exit,goal).length)continue;
      return {p,exit,stage,when:score+(surge?.28:3.7+random()*1.2),until:0};
    }
    return null;
  }
  function act(a,b,hold,move){
    const r=a.intercept;
    if(!r)return false;
    if(r.stage!==battle.stage||a.reload>=0){a.intercept=null;return false}
    if(!r.until){
      if(!b&&a.listenUntil<=score&&score<r.when){
        hold(a,r.exit,true);a.ready=.81;return true;
      }
      r.until=score+(mode===HOLDOUT?3.75:2.35);
      a.alert=true;a.ready=1;
      if(!b||dist(a,b)>4.4)move(a,r.exit,3.82,1.42);
    }
    if(score>r.until||b&&dist(a,b)<3.75){a.intercept=null;return false}
    if(!a.path.length||a.moveTime<=0){
      if(b){a.intercept=null;return false}
      move(a,battle.goal,3.34,1.26);
    }
    return true;
  }
  return {choose,act};
})();
