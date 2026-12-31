// These helpers are inserted only into a disposable build by convoy.py.
// Sample the actual first-person camera before and after the hit, then
// use the live controls, combat simulation and extraction flight.
window.convoyTest=(()=>{
  const check=(value,message)=>{if(!value)throw Error(message)};
  const format=n=>Math.round(n*100)/100;
  const place=(a,x,z,y=0)=>{
    Object.assign(a,{x,z,y,vy:0,vx:0,vz:0,ground:true});
    rememberPose(a);
    if(a===player)mountCamera(a);
  };
  function tick(n,step){
    _inStep=true;
    for(let i=0;i<n&&state==='playing';i++){
      if(!evacuation)step?.();
      update(STEP);
      _stepPressed.clear();_stepClicks.clear();
    }
    _inStep=false;
  }
  function deploy(seed=1){
    const run=fieldAttempt(seed,AMBUSH,PASS,170,true);
    show('playing');
    check(state==='playing'&&mode===AMBUSH&&onPass()&&afterDark.value===1,'wrong deployment');
    check(player.y===convoyRun.bed&&player.z>convoyRun.rear&&allies.every(a=>a.seated),'not in the truck');
    return run;
  }
  function observe(frames=4){
    hud();
    for(let j=0;j<frames;j++){draw(1/60,1);renderLayers(1/60)}
    check(renderer.getContext().getError()===0,'WebGL error');
    const {stage,convoy}=battle;
    return [state,format(score),stage,convoy.wave,convoy.eta,player.hp,format(player.x),format(player.z),
      format(landing),format(evacuation),$('zone-text').textContent,$('zone-state').textContent];
  }
  function rules(){
    const {hit,release,signal,hold}=convoyRun;
    deploy();
    _held.set('KeyW','w');leftDown=true;
    tick(Math.floor(hit/STEP)-1);
    check(player.z===map.floors[0].seats[0][1]&&!shots&&!remaining,'control before hit');
    tick(4);check(player.shock>0&&player.jolt>0,'no shock');
    tick(Math.floor((release-score)/STEP)+4);
    check(!shots&&battle.stage===1&&remaining===4,'missing initial attack');
    tick(4);check(!shots,'held trigger fired through the squad');
    releaseButtons();_held.set('KeyW','w');tick(202);releaseButtons();
    check(player.z<convoyRun.rear&&battle.stage===2&&player.hp,'cannot exit through the rear');
    tick(73);check(player.y<.05&&allies.every(a=>!a.disembark&&!a.seated),'incomplete dismount');

    // Isolate the mission clock from marksmanship and frame scheduling.
    // The autonomous squad alone cannot start or hold the signal.
    const step=dt=>{score+=dt;battle.step(dt)};
    place(allies[0],...signal);step(.1);
    check(battle.stage===2,'bot called the pilot');
    place(player,...signal);
    const mag=player.mag;player.reserve=0;step(.01);
    check(battle.stage===3&&player.reserve>0&&player.mag===mag,'no resupply');
    const first=battle.phase;
    place(player,-1,14);step(1);hud();
    check(battle.convoy.waiting&&battle.phase===first&&$('zone-state').textContent.includes('HOLDING'),'empty perimeter advanced');
    const a=allies[0];a.human=true;step(1);hud();
    check(!battle.convoy.waiting&&battle.phase>first,'second operator could not hold');
    a.human=false;place(player,...signal);
    let limit=0;
    while(battle.stage!==4&&limit++<500)step(.1);
    check(battle.stage===4&&battle.convoy.wave===4,'never got clearance');
    for(let i=0;i<38;i++)step(.1);
    const pause=landing;place(player,-1,14);step(1);
    check(pause>0&&pause<1&&landing===pause&&!evacuation,'helicopter did not hold');
    place(player,...signal);
    while(!evacuation&&limit++<650)step(.1);
    check(landing===1&&evacuation>0&&battle.phase===1,'no extraction');
    check(format(battle.phase*hold)===hold,'wrong hold time');
    tick(3200);
    check(state==='won','no debrief after takeoff');

    // A downed player and a bot cannot share a tick of the hold.
    // Transfer control through the same Space prompt used in a match.
    const second=deploy(2);
    tick(930,second.step);place(player,...signal);tick(2);
    check(battle.stage===3&&allies[0].hp,'missing squad at the signal');
    for(const bot of allies)bot.safeUntil=300;
    const held=battle.phase;
    wound(player,500,foes[0]);tick(222);
    check(!player.hp&&battle.convoy.waiting&&battle.phase===held,'hold advanced while down');
    place(allies[0],...signal);_stepPressed.add('Space');tick(2);
    check(player.hp&&!allies[0].active&&battle.phase>held,'takeover did not resume the hold');
    player.reserve=player.med=0;place(player,-1,14);tick(3);place(player,...signal);tick(2);
    check(!player.reserve&&!player.med,'repeated resupply after takeover');
    for(const member of squad)if(member.hp){
      member.safeUntil=0;wound(member,500,foes[0]);
    }
    tick(254);
    check(state==='over'&&!evacuation,'a squad wipe did not end the mission');

    deploy();score=missionTime()-.004;tick(2);
    check(state==='over'&&!evacuation,'timeout did not fail');
    deploy();check(!landing&&!evacuation&&!battle.phase&&!battle.stage&&!remaining&&
      !bird.root.visible&&battle.convoy.wave===0,'stale objective on restart');
    return 'Ride, hit, controls, exit, squad, human presence, supply, interrupted approach, evacuation, takeover, squad wipe, timeout and restart passed';
  }

  let run;
  function start(seed){run=deploy(seed);return observe(7)}
  function advance(seconds){
    tick(Math.max(0,Math.round((seconds-score)/STEP)),run.step);
    return state==='playing'?observe():run.summary();
  }
  function milestone(phase){
    let guard=0;
    while(state==='playing'&&phase()&&guard++<20000)tick(1,run.step);
    check(guard<20000,'stalled mission');
    return state==='playing'?observe():run.summary();
  }
  function still(view){
    const [x,z,yaw,pitch,y,t,land=0]=view;
    Object.assign(player,{x,z,yaw,pitch,y,hp:100,ads:0,walk:0});
    rememberPose(player);mountCamera(player);score=t;landing=land;
    return observe(12);
  }
  function image(format='webp',quality=.82){
    hud();draw(.0167,1);renderLayers(1/60);
    return renderer.domElement.toDataURL('image/'+format,quality).split(',')[1];
  }
  return {start,advance,observe,milestone,still,image,rules};
})();
