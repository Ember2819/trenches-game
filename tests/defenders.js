// Inject beside mechanics.js in the disposable test page. Use the real room
// geometry and the fixed movement clock, with no need to render the drill.
window.checkDefenders=()=>{
  const seed=_seed,muted=_muted;
  const check=(ok,name)=>{if(!ok)throw Error('Defenders / '+name)};
  _muted=true;_seed=1;
  try{
    reset();enter(2);
    const scout=foes[1],shooter=allies[0];
    Object.assign(shooter,{x:player.x,z:player.z});
    check(!plan.sees(scout,shooter),'office wall hides the shooter');
    elapsed=.7;
    hearShot(shooter);
    const report=scout.last;
    check(report&&dist(report,shooter)>.5,'uncertain location through wall');
    elapsed+=.05;hearShot(player);
    const responders=foes.filter(a=>a.active&&a.defense.respond);
    check(responders.length===1&&responders[0]===scout,'one response to overlapping bursts');
    defenderThink(scout,null);
    check(!scout.path.length,'reaction delay');
    shooter.x=-11;shooter.z=-4;
    elapsed+=.8;defenderThink(scout,null);
    const flank=scout.path.at(-1);
    check(scout.last===report&&dist(report,shooter)>6,'no tracking after the shot');
    check(scout.defense.mode==='flank'&&plan.sees(flank,report),'flank covers reported position');
    check(Math.abs(wrap(angle(report,flank)-angle(report,scout)))>.15,'changed firing angle');

    // The reception pillar is a real obstruction. The guard must move
    // out of sight, finish the reload, and look back round the edge of it
    // under their own AI. Only the shoulders leave cover for that.
    reset();
    const guard=foes[0];
    for(const a of actors)a.active=a===guard;
    Object.assign(player,{x:2.45,z:10.7});
    Object.assign(guard,{x:3.4,z:7.45,origin:{x:3.4,z:7.45},think:0,reload:0,cooldown:20});
    resetDefenders();guard.yaw=angle(guard,player);
    check(plan.sees(player,guard),'open starting angle');
    let hidden=0,peek=false,out=0;
    for(let n=0;n<600;n++){
      elapsed+=STEP;score+=STEP;updateAgent(guard,STEP);
      if(guard.reload>=0&&!plan.sees(player,guard))hidden+=STEP;
      if(guard.reload<0&&guard.target===player&&plan.sees(player,guard)){
        peek=true;out+=STEP;
        check(Math.abs(guard.lean)<.1||!plan.sees({x:player.x,z:player.z},{x:guard.x,z:guard.z}),'feet stay behind the pillar');
      }
    }
    check(out>.6,'stays out long enough to shoot');
    check(hidden>1.5&&peek,'cover during reload and subsequent peek');

    reset();enter(3);
    const sentry=foes.find(a=>a.active&&a.defense.protect);
    check(sentry,'hostage room staffed');
    remaining=1;elapsed=30;defenderThink(sentry,null);
    check(!sentry.path.length,'sentry stays in the hostage room');
    Object.assign(player,{x:0,z:-1});hearShot(player);
    elapsed+=1;defenderThink(sentry,null);
    const post=sentry.path.at(-1);
    check(post&&sentry.defense.mode==='door'&&dist(sentry.origin,post)<2.3,'covers the room entrance');

    // One sound on the office landing. The short route used to produce
    // two about-faces. On the long one the cue expires before arrival.
    for(const id of [2,3]){
      _seed=id;reset();enter(2);
      for(const a of allies)a.active=false;
      elapsed=.7;hearShot(player);player.active=false;
      const g=foes.find(a=>a.active&&a.defense.respond);
      check(g,'office responder');
      const cue=g.last;
      let stopped,heading,departed,home;
      for(let n=0;n<1200;n++){
        elapsed+=STEP;wardDoors.step(STEP);
        const yaw=g.yaw;
        for(const a of foes)updateAgent(a,STEP);
        check(!g.target&&g.last===cue,'tracked a vanished source');
        if(!stopped&&!g.path.length&&dist(g,g.origin)>2.25){
          stopped=elapsed;heading=g.yaw;
          if(id===3)check(g.remember<=0,'long approach outlasts cue');
        }
        if(g.defense.mode==='return'){
          departed??=elapsed;
          if(id===2)check(Math.abs(wrap(g.yaw-heading))<.4,'spun around on a short return');
        }
        if(!departed)continue;
        check(Math.abs(g.yaw-yaw)<6*STEP,'snapped around on return');
        if(!g.path.length&&dist(g,g.origin)<.2)home??=elapsed;
        if(home&&elapsed-home>.6)break;
      }
      check(home&&departed-stopped>.4,'pause and return to post');
    }
    return {hiddenSeconds:hidden,flank,post};
  }finally{
    reset();_seed=seed;_muted=muted;
  }
};
