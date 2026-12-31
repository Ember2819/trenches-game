/*@@include(stalkers.js)*/
/*@@include(fieldAI.js)*/
/*@@include(relay.js)*/
// Slots never depend on which human is holding the local camera. The lead
// resolves zone ownership, reinforcements and scoring once, including bots.
const battle=(()=>{
  const stats=Array.from({length:5},(_,id)=>({id,name:'',kills:0,deaths:0,wins:0,uploads:0,active:false,returnAt:0}));
  const city={
    sites:[[-.55,11.1],[1.25,1.14],[-8.5,-7.85]],
    spawns:[[-8,7],[9,3],[-7.1,9.9],[10.7,6.32],[-10.3,5.8],[7.43,5.67],
      [-11.2,-4.1],[-12,-9.9],[-6.65,-10.5],[.6,-7.2],[-3.52,-8.26],[2.83,-10.44],
      [11,-5.8],[6.96,-6.08],[12.45,-9.68],[-9.2,19.8],[9.38,20.6],[0,22]]
  };
  let relay,sites,spawns,stage,progress,pressure,occupying,delay,winner,overtime;
  let settled,feedUntil,alarm,lastLane,nextPush,supplyId,goal,stained=[];
  const radius=2.85,respawnTime=2.14,finalWave=5;
  // Fewer people on a side means fewer against them.
  let crew=5;
  const scaled=n=>crew>=5?n:Math.max(2,Math.round(n*(.3+.14*crew)));
  const waves=[4,5,6,7,8];
  const slot=a=>a===player?0:a.i+1;
  const local=()=>Math.max(0,lan.seat);
  const target=()=>mode===DEAD_DROP?3:mode===DUEL?bout.need:mode===GUN_RUN?ladder.length*2:15;
  const here=()=>locations[theatre].posts[mode===HOLDOUT?1:Math.min(2,stage)];
  const alive=a=>a.hp>0&&a.active!==false;
  function build(){relay=createRelay();buildBoards()}
  function clear(){
    drop.clear();bout.skill=null;
    for(const s of stats)Object.assign(s,{kills:0,deaths:0,wins:0,uploads:0,returnAt:0,name:lan.callsign(s.id),active:false});
    stage=progress=pressure=occupying=delay=alarm=feedUntil=nextPush=supplyId=0;
    winner=-1;lastPath=null;renew=0;settled=overtime=false;lastLane=-1;goal=null;
    relay.root.visible=false;plan?.setRelay(null);
    document.body.classList.toggle('versus',isVersus());
    document.body.classList.toggle('objective-mode',mode===BREAKTHROUGH||mode===HOLDOUT||onPass());
    $('respawn').hidden=$('combat-feed').hidden=$('bearing').hidden=$('bout').hidden=true;
    $('timer').firstElementChild.textContent=mode===RESCUE?'REINFORCEMENTS':'TIME LEFT';
    $('team-health').textContent='';
    $('zone-text').textContent='';
    $('zone').hidden=true;
    $('zone').classList.remove('posting','alert');
    $('zone').classList.toggle('delivery',mode===DEAD_DROP);
    $('status').classList.remove('ranking');
  }
  function begin(){
    if(atSea()){crew=squad.filter(alive).length;return coast.begin(prepare,replenish)}
    const region=theatre===DISTRICT?city:map.floors[0];
    const cell=xy=>plan.snap(point(xy));
    sites=region.sites.map(cell);
    spawns=region.spawns.map(cell).filter(s=>!wellAt(s.x,s.z));
    spawns.push(cell(map.floors[0].spawn));
    for(const s of stats)s.active=!lan.live||!isVersus()||lan.isHuman(s.id)||lan.rules.bots;
    crew=squad.filter(alive).length;
    if(onPass())return convoy.begin();
    if(mode===DUEL){
      // Nobody makes up the numbers except a rival for somebody alone.
      for(const s of stats)s.active=lan.live?lan.isHuman(s.id):s.id<2;
      const mid=cell(section.mid);
      sites=[mid,mid,mid];
      spawns=[...section.starts.map(cell),...plan.scatter(3.4)];
      bout.need=rivals().length>2?5:7;
      for(const a of squad)if(a!==player){a.hp=0;a.active=a.model.root.visible=false}
      player.hp=0;
      shuffleGuns();deal(0);
      if(afterDark.value)showNote('N   NIGHT VISION',4);
    }else if(isVersus()){
      // Prefer the longest clear traversable lanes when facing into a new
      // spawn. No one starts directly behind a rival, even in two-player play.
      for(const a of squad)if(a!==player){a.hp=0;a.active=a.model.root.visible=false}
      player.hp=0;
      for(const s of stats)if(s.active)spawn(s.id,true);
      if(mode===DEAD_DROP)drop.begin();
      else showNote(archery()?'HOLD TO DRAW  /  LET GO TO LOOSE':mode===GUN_RUN?'GUN RUN  /  TWO KILLS PER WEAPON':'FREE FOR ALL  /  FIRST TO '+target(),3);
    }else if(mode===ALONE){
      remains();
      stalkers.begin(prepare,heading);
      player.lamp=true;
      showNote(remaining+' OF THEM  /  L  LIGHT   ·   G  STRIKE   ·   C  QUIET',4.2);
    }else{
      progress=mode===HOLDOUT?1:0;
      post();
      if(mode===HOLDOUT){
        delay=score+5;
        showNote('REACH THE RELAY  /  FIRST WAVE IN 5 S',3.2);
      }else{
        reinforce(scaled(5));
        showNote('A   /   TAKE '+here().toUpperCase(),2.8);
      }
    }
    logbook.arrive(level,deploymentSeed);
  }
  // What is left of the squad. They fell where somebody was waiting.
  function remains(){
    const spots=spawns.filter(p=>dist(p,player)>4.5&&dist(p,player)<24);
    for(const a of allies){
      if(a.human||a.i>2)continue;
      const p=spots.splice(random()*spots.length|0,1)[0];
      if(!p)continue;
      const yaw=random()*6.28;
      Object.assign(a,agentDefaults(),{x:p.x,z:p.z,yaw,hp:0,active:true,death:1,time:score,bled:true,
        impactX:Math.sin(yaw+.6),impactZ:Math.cos(yaw+.6),weapon:0,lamp:false});
      a.model.root.visible=a.model.root.matrixWorldAutoUpdate=true;
      rememberPose(a);a.model.resetPose(a);
      stained.push([a.x+.3*a.impactX,a.z+.3*a.impactZ]);
    }
  }
  function post(){
    goal=sites[mode===HOLDOUT?1:Math.min(2,stage)];
    relay.place(goal,mode===HOLDOUT?1:Math.min(2,stage));
    relay.root.visible=true;
    pressure=occupying=0;
    nextPush=score+9.6;
    for(const a of foes)if(alive(a)){a.moveTime=0;a.goal=null;a.think=0}
  }
  // Scatter entry points along different approaches, penalizing open
  // sight lines, the last spawn and recently used spawn neighbours.
  function startPoint(subject,versus){
    let best=-Infinity,pick=spawns[0];
    const centre=versus?sites[1]:goal;
    for(let i=0;i<spawns.length;i++){
      const p=spawns[i],range=dist(p,centre);
      let mark=20+random()*5;
      if(i===lastLane)mark-=8;
      if(mode===DEAD_DROP&&goal){
        // Respawns must not cut off the last few steps of a delivery.
        if(dist(p,goal)<4.5)mark-=38;
        if(dist(p,drop.site)<4.5)mark-=38;
      }
      if(!versus){
        mark-=Math.abs(range-(mode===HOLDOUT?15:stage?10:9))*.9;
        if(range<5.3)mark-=24;
        if(mode===BREAKTHROUGH&&p.z>goal.z+3)mark-=17;
      }
      let min=32;
      for(const b of squad){
        if(!alive(b)||b===subject)continue;
        const d=dist(p,b);
        min=Math.min(min,d);
        if(d<4)mark-=100;
        if(d<32&&plan.sees(p,b,1.38,chest(b))){
          const looking=Math.abs(wrap(angle(b,p)-b.yaw))<1.22;
          mark-=(looking?18:6)*clamp((35-d)/18,.3,1.2);
        }
      }
      mark+=Math.min(min,versus?17:11)*1.45;
      // Let the first stretch of trench be walked in silence.
      if(!versus&&score<1&&mode===BREAKTHROUGH)mark-=4.5*Math.max(0,17-min);
      if(!versus)for(const a of foes)if(alive(a)&&dist(a,p)<3.5)mark-=24;
      if(mark>best){best=mark;pick=p}
    }
    lastLane=spawns.indexOf(pick);
    return pick;
  }
  function heading(p,at){
    const base=angle(p,at);
    let best=-Infinity,yaw=base;
    for(let i=-8;i<=8;i++){
      const a=base+i*.36,see=(y,far)=>plan.trace(p.x,y,p.z,-Math.sin(a),0,-Math.cos(a),far);
      // Nor with your nose against a parapet that you can just see over.
      const mark=see(1.36,11)-.65*Math.abs(i)-(see(.8,1.8)<1.8?7:0);
      if(mark>best){best=mark;yaw=a}
    }
    return yaw;
  }
  function prepare(a,p,yaw,hp){
    const human=a.human;
    Object.assign(a,agentDefaults(),{x:p.x,z:p.z,yaw,hp,active:true,time:score,origin:{x:p.x,z:p.z},
      netPose:null,netView:null,netUntil:0,phase:random()*6.28,think:.03+.17*random(),human,
      lastFire:-1,lastAction:-1,healing:0,ground:true,peekX:0,peekZ:0,sling:0,weapon:0,lamp:false,
      ready:.62,side:a.i%2?1:-1,goal:null,moveTime:0,alert:false,listenUntil:0,listenAt:0,roamAt:0,
      safeUntil:0,low:false,reload:-1,burst:0});
    a.model.root.visible=a.model.root.matrixWorldAutoUpdate=true;
    rememberPose(a);a.model.resetPose(a);
  }
  function kitFor(i){
    if(mode===DUEL)return boutGun();
    if(archery())return BOW_SLOT;
    if(mode===GUN_RUN)return Math.min(ladder.length-1,stats[i].kills>>1);
    if(!lan.isHuman(i)&&isVersus())return (i+(deploymentSeed%primaries.length))%primaries.length;
    return lan.kit(i);
  }
  function issue(a,weapon,raise,backup){
    const side=weapon>=primaries.length,id=side?0:weapon;
    const seat=a===player?local():slot(a);
    const secondary=issued()?(side?weapon-primaries.length:0):backup??lan.secondary(seat);
    if(a===player){
      if(personalKit(mode))rifle.wearKnife(selection.knife);
      equipPlayer(a,id,secondary);
      if(side)stow(a);
      a.inspect=-1;a.heal=0;a.kick=a.recoil=a.recoilSpeed=a.drift=a.driftSpeed=a.bloom=a.chain=0;
      a.returning=false;
      if(raise){
        a.swap={time:0,away:0,draw:.49};a.sling=1;a.returning=true;
        a.triggerGuard=true;clack(1,.44,.89);a.ads=0;
      }
    }else{
      a.primary=id;a.secondary=secondary;a.weapon=+side;a.knife=0;a.rounds=activeSpec(a).capacity;
      if(id===BOW_SLOT)a.quiver=BOW.capacity;
      a.reload=-1;a.burst=0;a.sling=0;
    }
    a.draw=0;a.heldAt=a.shotAt=-1;a.cooldown=raise?.6:.36;
  }
  function spawn(i,initial=false,at=null){
    const a=squad[i],s=stats[i],p=at||startPoint(a,true);
    const yaw=heading(p,sites[1]);
    const life=initial?0:(a.lifeId||0)+1;
    if(i===0){
      if(initial)Object.assign(player,{x:p.x,y:0,z:p.z,yaw,pitch:-.037,hp:100});
      else lan.spawnAt(p.x,0,p.z,yaw,100);
      rememberPose(a);
      if(!initial)logbook.restartLine();
    }else prepare(a,p,yaw,100);
    s.returnAt=0;
    fpv.refill(a);a.med=1;a.lifeId=life;a.safeUntil=initial?0:score+1.24;
    issue(a,kitFor(i),false);
    if(i===0&&!initial&&mode!==DUEL)showNote('BACK IN  /  '+activeSpec(a).name,1);
  }
  function reinforce(count){
    const pool=foes.filter(a=>!alive(a)&&(!a.active||a.death>=.93));
    for(let j=0;j<count&&pool.length;j++){
      const runner=j===0&&count>=3?intercept.choose(stage,goal):null;
      const first=runner?pool.findIndex(a=>a.variant===1||a.variant===2):-1;
      const a=pool.splice(first<0?random()*pool.length|0:first,1)[0];
      const p=runner?.p||startPoint(a,false);
      prepare(a,p,heading(p,goal),[86,74,86,106][a.variant]);
      a.primary=0;
      a.rounds=a.variant===2?5:24;
      a.intercept=runner;
      a.cooldown=runner?.69:.76+.42*random();
      a.delay=score+j*.245;
      remaining++;
    }
  }
  function replenish(p){
    for(const a of squad)fpv.refill(a);
    // The bow carries only a quiver. The host tracks guest expenditure
    // separately, including while the sidearm is out.
    for(const a of allies)if(a.primary===BOW_SLOT){
      a.quiver=BOW.capacity;
      if(!a.weapon)a.rounds=a.quiver;
    }
    // Guns get reserve only. A reload in progress keeps its magazine and
    // animation, and no rounds teleport into the chamber.
    for(const [gun,spec] of [[p,gunSpec(p)],[p.stowed,p.weapon?primarySpec(p):secondarySpec(p)]]){
      if(gun!==p&&p.secondary===CASES)continue;
      if(spec===BOW)gun.mag=spec.capacity;
      gun.mags=stock(spec).mags;
      gun.reserve=spec.spares*spec.capacity;
    }
  }
  function regroup(){
    supplyId++;
    for(const a of squad){
      const i=slot(a);
      if(!a.hp&&lan.isHuman(i)){
        const p=safeNear(goal,i);
        const yaw=angle(p,mode===BREAKTHROUGH&&stage<2?sites[stage+1]:sites[0]);
        if(a===player){lan.spawnAt(p.x,0,p.z,yaw,65);logbook.restartLine()}
        else prepare(a,p,yaw,65);
        a.lifeId=(a.lifeId||0)+1;
        a.safeUntil=score+1.5;
        issue(a,lan.kit(i),false);
      }
      if(!a.hp)continue;
      a.hp=Math.max(a.hp,Math.min(a.human||a===player?100:115,a.hp+15));
      a.med=Math.min(2,a.med+1);
    }
    replenish(player);
    resetSquad();
  }
  function safeNear(p,id){
    let pick=p;
    for(let k=0;k<12;k++){
      const theta=id*1.257+k*2.39,r=.93+.13*k,x=p.x+Math.cos(theta)*r,z=p.z+Math.sin(theta)*r;
      if(plan.pass(x,z,.32)&&plan.clear(p,{x,z},.26)&&
        !squad.some(a=>alive(a)&&Math.hypot(a.x-x,a.z-z)<.72)){
        pick={x,z};break;
      }
    }
    return pick;
  }
  function elimination(victim,killer){
    if(!isVersus())return;
    const i=slot(killer),j=slot(victim),a=stats[i],b=stats[j];
    if(i!==j)a.kills++;
    b.deaths++;b.returnAt=mode===DUEL?0:score+respawnTime;
    if(i===0)kills=a.kills;
    killFeed(i,j,victim.headHit);
    if(lan.live)lan.doAction(4,i,j,+!!victim.headHit);
    if(mode===DUEL)return;
    if(mode===DEAD_DROP){drop.release(j);return}
    if(a.kills>=target()){winner=i;return}
    if(mode===GUN_RUN&&a.kills%2===0&&killer.hp){
      issue(killer,kitFor(i),true);
      if(!i)showNote('ADVANCED  /  '+activeSpec(player).name,1.8);
    }
  }
  function killFeed(i,j,head){
    const one=stats[i].name,two=stats[j].name;
    const feed=$('combat-feed');
    feed.textContent=(i===local()?'YOU':one)+'   '+(head?'⊙':'›')+'   '+(j===local()?'YOU':two);
    feed.hidden=false;feed.classList.toggle('personal',i===local()||j===local());
    feedUntil=score+2.9;
  }
  function ranking(){return stats.filter(s=>s.active).sort((a,b)=>b.uploads-a.uploads||b.wins-a.wins||b.kills-a.kills||a.deaths-b.deaths||a.id-b.id)}
  function versus(dt){
    if(mode===DUEL)return referee();
    const delivering=mode===DEAD_DROP;
    if(delivering&&winner<0)drop.step(dt);
    if(winner<0&&score>=missionTime()){
      const leaders=ranking();
      const metric=delivering?'uploads':'kills';
      if(leaders.length<2||leaders[0][metric]>leaders[1][metric])winner=leaders[0].id;
      else if(!overtime){overtime=true;showNote('OVERTIME  /  BREAK THE TIE',2.5)}
    }
    if(winner>=0){
      const s=stats[winner];
      if(delivering)return finish(winner===0,s.name+' won with '+s.uploads+(s.uploads===1?' upload.':' uploads.'));
      return finish(winner===0,s.name+' won with '+s.kills+(s.kills===1?' elimination.':' eliminations.'));
    }
    for(const s of stats){
      if(!s.active)continue;
      const a=squad[s.id];
      if(!a.hp&&s.returnAt&&s.returnAt<=score)spawn(s.id);
    }
  }
  function leave(i){
    if(!isVersus())return;
    const a=squad[i],s=stats[i];
    if(mode===DEAD_DROP)drop.release(i);
    s.active=mode!==DUEL&&lan.rules.bots;s.name=lan.callsign(i);
    a.hp=0;a.active=a.model.root.visible=false;
    if(s.active){s.returnAt=score+respawnTime;a.active=true}
    else if(ranking().length===1)winner=ranking()[0].id;
  }
  const inside=a=>alive(a)&&dist(a,goal)<radius&&plan.sees(a,goal,chest(a),1.14);
  function capture(dt){
    if(occupying&&!pressure){
      progress=Math.min(1,progress+dt*(1+.24*Math.min(2,occupying-1))/(stage===2?6.6:5.25));
      settled=true;
    }else if(!occupying)progress=Math.max(0,progress-dt*(pressure?.125:.043));
    if(progress>=1){
      radio();regroup();
      if(++stage===3)return finish(true,'All three transmitters are under squad control.');
      progress=0;settled=false;
      post();
      for(const a of foes)if(!a.hp)a.death=1;
      reinforce(Math.min(foes.length,scaled(5+stage))-remaining);
      showNote('POST SECURE  /  MOVE TO '+here().toUpperCase(),3);
      return;
    }
    // A single reaction force, never an endless trickle. Holding outside
    // the perimeter to pick off every defender is a viable alternative.
    if(settled&&score>=nextPush&&progress<.74){
      reinforce(crew<5?1:2);nextPush=Infinity;
    }
  }
  function defend(dt){
    if(delay){
      if(score>=delay){
        delay=0;stage++;
        reinforce(scaled(waves[stage-1]));
        showNote('WAVE 0'+stage+'  /  DEFEND '+here().toUpperCase(),2);
        radio();
      }
      return;
    }
    if(!remaining){
      if(stage===finalWave)return finish(true,'The relay stayed online through all five waves.');
      regroup();progress=Math.min(1,progress+.18);
      delay=score+4.6;
      radio();showNote('WAVE CLEAR  /  RESUPPLIED',2.3);
    }else if(pressure&&!occupying){
      progress=Math.max(0,progress-dt*(1+Math.min(pressure-1,2)*.28)/15);
      if(score>=alarm){alarm=score+3.8;radio();showNote('LOSING SIGNAL  /  RECLAIM THE RELAY',2)}
      if(!progress)return finish(false,'The attackers disabled the relay.');
    }
  }
  function step(dt){
    if(atSea())return coast.finishStep(dt);
    if(onPass())return convoy.step(dt);
    if(isVersus())return versus(dt);
    while(stained.length)shotFX.puddle(...stained.pop(),1.25);
    if(mode===ALONE)return stalkers.step(dt);
    if(score>=missionTime())return finish(false,'The signal window closed before the operation was complete.');
    occupying=pressure=0;
    for(const a of squad)if((a===player||a.human)&&inside(a))occupying++;
    for(const a of foes)if(inside(a))pressure++;
    if(mode===BREAKTHROUGH)capture(dt);else defend(dt);
  }
  function title(won){
    if(atSea())return won?'SHIP SECURE':'MISSION FAILED';
    if(onPass())return won?'EXTRACTED':'MISSION FAILED';
    if(mode===ALONE)return won?'OUT ALIVE':'LOST';
    return isVersus()?won?'VICTORY':'MATCH OVER':won?mode===HOLDOUT?'RELAY HELD':'LINE TAKEN':'MISSION FAILED';
  }
  function pack(){
    if(atSea())return coast.pack();
    if(onPass())return convoy.pack();
    if(mode===RESCUE||mode===ALONE)return;
    if(isVersus()){
      const entries=stats.map(s=>{
        const e=[s.kills,s.deaths,Math.round(s.returnAt*100),+s.active];
        if(mode===DEAD_DROP)e.push(s.uploads);
        return e;
      });
      return [winner,+overtime,...entries,mode===DUEL?packBout():mode===DEAD_DROP?drop.pack():0];
    }
    return [stage,Math.round(progress*1000),pressure,occupying,Math.round(delay*100),supplyId];
  }
  function receive(data){
    if(atSea())return coast.receive(data);
    if(onPass())return convoy.receive(data);
    if(!data||mode===RESCUE||mode===ALONE)return;
    if(isVersus()){
      winner=data[0];overtime=!!data[1];
      for(const s of stats){
        const old=s.kills,d=data[s.id+2];
        s.kills=d[0];s.deaths=d[1];s.returnAt=d[2]/100;s.active=!!d[3];s.uploads=d[4]||0;
        s.name=lan.callsign(s.id);
        if(mode===GUN_RUN&&s.id===local()&&s.kills<target()&&(s.kills>>1)>(old>>1)&&player.hp){
          issue(player,kitFor(s.id),true);showNote('ADVANCED  /  '+activeSpec(player).name,1.8);
        }
      }
      if(mode===DUEL)receiveBout(data[7]);
      if(mode===DEAD_DROP)drop.receive(data[7]);
      kills=stats[local()].kills;
    }else{
      if(stage!==data[0]){
        stage=data[0];
        if(mode===BREAKTHROUGH&&stage<3){post();showNote('POST SECURE  /  MOVE TO '+here().toUpperCase(),3)}
        if(mode===HOLDOUT)showNote('WAVE 0'+stage+'  /  DEFEND '+here().toUpperCase(),2);
        radio();
      }
      progress=data[1]/1000;pressure=data[2];occupying=data[3];delay=data[4]/100;
      if(data[5]!==supplyId){
        supplyId=data[5];replenish(player);
        if(mode===HOLDOUT)showNote('WAVE CLEAR  /  RESUPPLIED',2);
      }
    }
  }
  function revive(s){
    lan.spawnAt(s[0],s[1],s[2],s[3],s[16]);
    // Both slots belong to the same life. A newer selection may have
    // crossed this spawn packet in flight and only apply on the next one.
    issue(player,issued()?kitFor(local()):s[28]||0,false,s[33]);
    logbook.restartLine();
    if(mode!==DUEL)showNote(isVersus()?'BACK IN  /  '+activeSpec(player).name:'REGROUPED  /  '+here().toUpperCase(),1.3);
  }
  /*@@include(convoy.js)*/
  /*@@include(duel.js)*/
  /*@@include(deadDrop.js)*/
  /*@@include(battleHUD.js)*/
  return {build,begin,step,clear,tuneDuel,convoy,drop,elimination,title,killFeed,leave,pack,receive,revive,hud,draw,report,radius,
    get winner(){return winner},get held(){return standing()},get contested(){return mode===DUEL&&bout.verdict<0&&rivals().filter(s=>lan.participant(s.id).hp>0).length>1},
    get clock(){return Math.max(0,bout.ends-Math.max(score,bout.opens))},get bout(){return bout},get stage(){return stage},get goal(){return goal},get spawns(){return spawns},
    get phase(){return progress},get rest(){return delay},get sites(){return sites},get crew(){return crew},ranking};
})();
