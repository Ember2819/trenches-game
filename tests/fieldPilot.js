// Drive the full simulation with the same movement and trigger inputs as
// a human. The driver knows the routes and sees in all directions but it
// can't move through walls, draw a bead on hidden enemies or skip a wave.
window.fieldAttempt=(seed,n,i,maxTime=180,night=false)=>{
  const tenth=v=>v===null?null:Math.round(v*10)/10;
  releaseButtons();_seed=seed;chooseOperation(n,i);
  selection.primary=(seed-1)%primaries.length;selection.secondary=1;selection.bots=true;
  setDeployment(night);reset();state='playing';
  let tick=0,seen=null,shot=null,returnFire=null,near=99,aimAt=null,since=0,recover=false,closest=99;
  const stages=[],p=player;
  let holdGoal=null,lastRun=-2,lastStage=-1,oldLife=0;
  function step(){
    if(!Number.isFinite(p.x+p.y+p.z+p.pitch+p.yaw))throw Error('Invalid player pose');
    if(tick++%6===0){
      const live=(isVersus()?allies:foes).filter(a=>a.active&&a.hp);
      if(battle.stage!==lastStage){lastStage=battle.stage;stages.push(tenth(score))}
      if(returnFire===null&&live.some(a=>a.shotAt>0))returnFire=tenth(score);
      _held.clear();leftDown=rightDown=false;
      if(p.hp>0){
        if(oldLife!==p.lifeId){aimAt=null;oldLife=p.lifeId;lastRun=-3}
        const sight=a=>plan.sees(p,a,p.y+1.44,chest(a)+.11);
        live.sort((a,b)=>dist(p,a)-dist(p,b));
        const t=live.includes(aimAt)&&sight(aimAt)?aimAt:live.find(sight);
        if(t&&seen===null)seen=tenth(score);
        if(t!==aimAt){aimAt=t;since=score}
        if(t)near=Math.min(near,dist(p,t));
        if(live.length)closest=Math.min(closest,dist(p,live[0]));
        const runTo=isVersus()?live[0]:n===AMBUSH?battle.sites[battle.stage<2?0:2]:battle.goal;
        if(n===AMBUSH&&battle.stage<2){
          // The vehicle itself is blocked on the bots' road grid. Step
          // through the aisle under player physics before pathfinding.
          p.yaw=0;p.pitch=-.081;_held.set('KeyW','w');return;
        }
        if(!recover&&p.med&&p.hp<52&&!t&&p.reload<0)recover=true;
        if(!p.med||t&&p.hp>22||p.hp>=68)recover=false;
        if(recover)_held.set('KeyH','h');
        else if(bearingBow(p)&&!p.mag)_stepPressed.add(issued()?'Digit3':'Digit2');
        else if(!bearingBow(p)&&p.reload<0&&(p.mag===0||!t&&p.mag<=Math.ceil(activeSpec(p).capacity*.26)))_stepPressed.add('r');
        if(t&&!recover){
          const d=dist(p,t);
          p.yaw=angle(p,t)-p.drift;p.pitch=Math.atan2(chest(t)+.11-p.y-1.46,d)-p.recoil;
          rightDown=true;
          if(score-since>.33&&p.reload<0){
            if(bearingBow(p))leftDown=p.draw<1;
            else if(p.auto)leftDown=true;
            else if(p.cooldown<=.003)_stepClicks.add(0);
          }
          if(p.reload>=0&&d<5.5)_held.set('KeyS','s');
          if(score-since>1.35&&p.reload<0&&d>2)_held.set('KeyW','w');
        }else if(!recover&&p.reload<0&&runTo&&dist(p,runTo)>.62){
          if(score-lastRun>.2||!holdGoal||dist(p,holdGoal)<.26){
            holdGoal=plan.route(p,runTo).find(w=>dist(p,w)>.30)||runTo;lastRun=score;
          }
          p.yaw=angle(p,holdGoal);p.pitch=-.036;_held.set('KeyW','w');
        }
      }
    }
    if(shot===null&&shots>0)shot=tenth(score);
    if(tick>120*maxTime+10)throw Error('stalled clock');
  }
  function summary(){
    const result={seed,n,i,state,time:tenth(score),seen,shot,returnFire,stages,near:tenth(near),
      closest:tenth(closest),hp:p.hp,shots,hits,kills,foes:remaining,x:tenth(p.x),z:tenth(p.z)};
    if(n===AMBUSH)Object.assign(result,{landing,evacuation:tenth(evacuation),wave:battle.convoy.wave});
    if(isVersus())result.board=battle.ranking().map(s=>[s.id,s.kills,s.deaths]);
    if(state==='playing'&&maxTime>=120)result.remaining=foes.filter(a=>a.active&&a.hp).map(a=>[tenth(a.x),tenth(a.z),a.path.length]);
    return result;
  }
  return {step,summary};
};
window.pilotField=(seeds=[1,2,3],rules=[BREAKTHROUGH,HOLDOUT],maps=[ASHLINE,DISTRICT],maxTime=180,night=false)=>{
  const runs=[],last={...selection},muted=_muted,seed=_seed,dark=afterDark.value;
  function run(seed,n,i){
    const attempt=fieldAttempt(seed,n,i,maxTime,night);
    while(state==='playing'&&score<maxTime){
      attempt.step();update(STEP);
      _stepPressed.clear();_stepClicks.clear();
    }
    runs.push(attempt.summary());
  }
  try{
    _muted=_inStep=true;
    for(const i of maps)for(const n of rules)for(const seed of seeds)run(seed,n,i);
    return runs;
  }finally{
    releaseButtons();Object.assign(selection,last);_muted=muted;_inStep=false;
    setDeployment(dark);reset();_seed=seed;show('title');deploymentPanel.init();
  }
};
