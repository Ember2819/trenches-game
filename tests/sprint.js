// Sprinting: how fast on each map, how long the breath lasts and how it comes
// back, what ends a run, what it sounds like and what a shot does during one.
window.checkSprint=()=>{
  const save={...selection},muted=_muted,seed=_seed,dark=afterDark.value,stepping=_inStep,prior=state,hear=fieldTactics.hear;
  const check=(ok,why)=>{if(!ok)throw Error('Sprint / '+why)};
  const release=()=>{leftDown=rightDown=false;_held.clear();_stepPressed.clear();_stepClicks.clear()};
  const loud=[],result={};
  function start(site){
    release();_seed=7;chooseOperation(site===PASS?AMBUSH:site===COAST?BOARDING:site?BREAKTHROUGH:RESCUE,site);reset();state='playing';_inStep=true;
    if(site===PASS){score=convoyRun.release+.5;player.crouch=0}
    if(site===COAST)while(coast.flying()){for(const a of squad)a.hp=100;tick()}
    for(const a of actors){a.active=false;a.hp=0}
    remaining=3;
  }
  const tick=()=>{score+=STEP;elapsed+=STEP;rememberPose(player);
    if(coast.flying()){score-=STEP;elapsed-=STEP;update(STEP)}else updatePlayer(STEP);
    _stepPressed.clear();_stepClicks.clear()};
  const hold=(...keys)=>{_held.clear();for(const k of keys)_held.set(k,k)};
  // A treadmill: put him back before he meets anything.
  const home={};
  function run(seconds,each){
    let top=0;
    for(let i=0;i<seconds/STEP;i++){
      if(Math.hypot(player.x-home.x,player.z-home.z)>1.2){player.x=home.x;player.z=home.z}
      const {x,z}=player;each?.(i);tick();
      top=Math.max(top,Math.hypot(player.x-x,player.z-z)/STEP);
    }
    return top;
  }
  function open(site){
    start(site);
    const f=map.floors[0].spawn,yaw=[0,1,2,3,4,5,6,7].map(k=>k*Math.PI/4)
      .sort((a,b)=>plan.shot(f[0],.4,f[1],-Math.sin(b),0,-Math.cos(b),9)-plan.shot(f[0],.4,f[1],-Math.sin(a),0,-Math.cos(a),9))[0];
    Object.assign(player,{x:f[0],z:f[1],y:floorY(f[0],f[1]),yaw,vx:0,vz:0,hp:100});
    Object.assign(home,{x:f[0],z:f[1]});rememberPose(player);
  }
  try{
    _muted=true;fieldTactics.hear=(a,r)=>{if(a===player)loud.push(r)};
    for(const [site,walk,fast] of [[DISTRICT,3.08,4.15],[ASHLINE,2.55,3.5],[COAST,2.68,3.7],
                                   [METRO,3.3,4.4],[RIG,3.3,4.4],[PASS,3.3,4.4]]){
      open(site);
      hold('w');const slow=run(1.5);loud.length=0;run(1);const quiet=Math.max(...loud);
      hold('w','ShiftLeft');loud.length=0;const top=run(1.6);
      check(Math.abs(slow-walk)<.06&&Math.abs(top-fast)<.08,'pace '+[site,slow,top]);
      check(player.sprint>.95,'never got going');
      if(site===ASHLINE)check(quiet>4&&Math.max(...loud)>quiet+2.5,'a runner is no louder '+[quiet,...loud]);
      result[site]=[+slow.toFixed(2),+top.toFixed(2)];
    }
    // Breath. It runs out, the legs slow to a walk, and it comes back.
    open(DISTRICT);hold('w','ShiftLeft');
    let gone=0;
    run(9,()=>{if(!player.spent)gone+=STEP;else if(!result.lasted)result.lasted=+gone.toFixed(1)});
    check(result.lasted>4.6&&result.lasted<6,'lasted '+result.lasted);
    open(DISTRICT);hold('w','ShiftLeft');run(5.7);
    check(player.spent&&player.effort>.6,'not out of breath '+player.effort);
    const tired=run(1.5);check(tired<3.2||player.sprint<.4,'ran on without breath');
    hold();run(9.5);check(player.wind===1&&!player.spent,'breath did not come back '+player.wind);
    // Walls, crouching, the sights and the trigger.
    open(DISTRICT);
    const wall=plan.shot(player.x,.4,player.z,-Math.sin(player.yaw),0,-Math.cos(player.yaw),30);
    hold('w','ShiftLeft');for(let i=0;i<Math.min(6,wall/3+1.5)/STEP;i++)tick();
    player.wind=1;for(let i=0;i<240;i++)tick();
    check(player.wind>.97,'a wall took his breath '+player.wind);
    open(DISTRICT);player.duck=true;hold('w');run(.6);
    check(player.crouch>.9,'not crouched');
    hold('w','ShiftLeft');_stepPressed.add('ShiftLeft');run(.7);
    check(!player.duck&&player.sprint>.9,'did not get up to run');
    rightDown=true;run(.4);check(player.sprint<.05&&player.ads>.8,'ran with the sights up');rightDown=false;
    run(.6);check(player.sprint>.9,'did not run on');
    const fired=shots;let wait=0;leftDown=true;_stepClicks.add(0);
    while(shots===fired&&wait<1){tick();wait+=STEP}
    check(wait>.05&&wait<.3,'gun came up in '+wait);leftDown=false;result.toFire=+wait.toFixed(2);
    run(.8);reload();run(.5);check(player.reload>=0&&player.sprint<.05,'reloaded at a run');
    // The other weapons, and the line under the ammunition.
    for(const key of ['2','3']){
      open(DISTRICT);_stepPressed.add('Digit'+key);run(1.3);hold('w','ShiftLeft');
      const top=run(1.2);check(top>4&&player.sprint>.9,'could not run with '+key+' '+top);
      draw(STEP,1);
    }
    check(parseFloat($('wind').style.width)<8.9&&$('wind').style.opacity==='1','no line for the breath');
    resetOperatorPose(player);check(player.wind===1&&!player.sprint,'a new life starts out of breath');
    return result;
  }finally{
    fieldTactics.hear=hear;release();Object.assign(selection,save);setDeployment(dark);chooseOperation(save.mode,save.site);
    _seed=seed;_muted=muted;reset();state=prior;_inStep=stepping;
  }
};
