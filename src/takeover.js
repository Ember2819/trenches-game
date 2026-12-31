// Seat numbers and callsigns never move. The lead transfers a bot's live
// pose into the downed seat and retires that bot for the rest of the run.
const takePanel=$('takeover'),fallLength=1.8,decisionTime=10;
let watchSeat=-1,offered=-1,requested=-1,requestTime=0;
const botName=i=>'BOT 0'+(i+1);
function resetWatch(){
  observer=spectator=null;watchSeat=offered=requested=-1;allDown=0;stopWatch=false;
  takePanel.hidden=true;notice('');
}
function availableBot(i){
  if(isVersus())return false;
  if(!Number.isInteger(i)||i<1||i>4||names[i])return false;
  const a=allies[i-1];
  return a.active&&a.hp>0&&!onApproach(a);
}
function findFeed(start,step,botsOnly=false){
  for(let j=1;j<=5;j++){
    const i=(start+step*j+5)%5;
    if(availableBot(i)||!botsOnly&&names[i]&&i!==id&&person(i).hp>0)return i;
  }
  return -1;
}
function switchFeed(i){
  if(i===watchSeat)return;
  watchSeat=i;
  observer=i<0?null:person(i);
  rifle.resetPose();lamp.off();rescue.reset();
  spectator={near:0,inspectFov:0,time:score};
  playNotice();
}
function takeoverPrompt(i,canCycle){
  offered=i;
  const waiting=requested>=0,clock=$('take-clock');
  const hide=(element,value)=>{if(element.hidden!==value)element.hidden=value};
  hide(takePanel,i<0&&!canCycle&&!waiting);
  if(takePanel.hidden)return;
  hide($('take-action'),i<0||waiting);
  hide($('take-cycle'),!canCycle||waiting);
  hide(clock,allDown<=0);
  if(allDown>0){
    const t=Math.max(0,Math.ceil(fallLength+decisionTime-allDown))+'s';
    if(clock.textContent!==t)clock.textContent=t;
  }
  let stats='';
  if(waiting)stats='REQUESTING '+botName(requested);
  else if(i>=0){
    const a=allies[i-1],name=botName(i);
    if($('take-name').textContent!==name)$('take-name').textContent=name;
    stats=a.hp+' HP  ·  '+(a.reload>=0?'RELOADING':a.rounds+(bearingBow(a)?' ARROWS':' RDS'));
  }
  if($('take-stats').textContent!==stats)$('take-stats').textContent=stats;
  hide($('take-stats'),!stats);
}
// Install only the received body and kit. Keep the player's score, squad
// identity, mission clock, doors, civilians and remaining defenders intact.
function takeLocal(s){
  if(atSea())player.station=s[35];
  equipPlayer(player,s[28]||0,s[33]||0);
  if(s[14])stow(player);
  spawnAt(s[0],s[1],s[2],s[3],s[16]);
  Object.assign(player,{time:score,pitch:s[4],walk:s[5],phase:s[6],crouch:s[7],duck:s[7]>.5,
    reload:s[9],mag:s[10],empty:s[10]===0,med:s[23],shotAt:s[24],cooldown:.14});
  player.loading=player.reload<0?0:player.reload*reloadLength(player);
  rememberPose(player);
  showNote('IN CONTROL  /  '+player.hp+' HP  ·  '+player.mag+(bearingBow(player)?' ARROWS':' RDS'),1.8);
}
function takeBot(seat,i){
  if(isVersus()||id>0||!matchRunning()||evacuation||!availableBot(i))return;
  const p=seat?allies[seat-1]:player,bot=allies[i-1];
  if(p.hp||seat&&(!p.active||!p.human||!names[seat]))return;
  const s=snapshot(bot);
  // A bot takeover is the same life as far as the seat is concerned.
  // A higher generation is reserved for a fresh issue at a new objective.
  s[31]=p.lifeId||0;
  if(p.secondary===CASES)s[33]=CASES;
  s[34]=fpv.pack(p);
  // Resolve competing requests synchronously before sending the snapshot.
  bot.hp=0;bot.active=bot.model.root.visible=false;
  bot.target=bot.netPose=bot.netView=null;
  for(const a of foes)if(a.target===bot)a.target=p;
  if(!seat)takeLocal(s);
  else{
    Object.assign(p,agentDefaults(),{hp:s[16],time:score,med:s[23],shotAt:s[24],
      netView:null,lastFire:s[24],lastAction:-1,healing:0,netStep:Math.floor(s[6]/Math.PI)});
    p.quiver=bot.quiver;targetPose(p,s,true);
    p.model.resetPose(p);
  }
  allDown=0;
  resetSquad();
  if(round)publish(true);
}
function downStep(dt){
  const p=player;
  if(downTime<0)return;
  downTime+=dt;p.time+=dt;
  if(!stopWatch)deathAudio(downTime);
  p.hit=damp(p.hit,0,1.72,dt);p.kick=damp(p.kick,0,13,dt);
  lookX=lookY=afterX=afterY=0;
  if(isVersus()){
    // First of three to go: see the round out over somebody's shoulder.
    if(downTime<fallLength||!observer&&!battle.contested)return;
    if(!stopWatch){deathAudio(-1);stopWatch=true}
    if(!observer?.hp||!observer.active)switchFeed(findFeed(0,1));
    const turn=+wasPressed('right')-wasPressed('left');
    if(turn)switchFeed(findFeed(watchSeat,turn));
    return;
  }
  const lead=watchTarget(),bot=findFeed(0,1,true);
  if(!lead){
    allDown+=dt;
    if(id<=0&&allDown>=(bot<0?1.98:fallLength+decisionTime)){
      finish(false,mode===ALONE?remaining+' of them are still out there.':bot<0?'No squad members survived.':'No one took over a surviving squad member.');
      return;
    }
  }else allDown=0;
  if(downTime<fallLength)return;
  if(!stopWatch){deathAudio(-1);stopWatch=true}
  if(!observer?.hp||!observer.active){
    switchFeed(lead?names.findIndex((n,i)=>n&&person(i)===lead):bot);
  }
  if(!observer){takePanel.hidden=true;return}
  if(requested>=0&&(!availableBot(requested)||score-requestTime>1.5))requested=-1;
  const direction=+wasPressed('right')-wasPressed('left');
  if(direction&&requested<0)switchFeed(findFeed(watchSeat,direction));
  const choice=availableBot(watchSeat)?watchSeat:bot;
  // A teammate can win the race between a rendered prompt and the input
  // tick. Never spend a different bot in response to that same keypress.
  if(choice>=0&&choice===offered&&requested<0&&wasPressed('jump')){
    if(id<=0){takeBot(0,choice);return}
    requested=choice;requestTime=score;
    send({t:'input',round,data:[level,'take',choice]});
  }
  takeoverPrompt(choice,findFeed(watchSeat,1)!==watchSeat);
  // Changing the spectator camera must not redirect bots or the escort.
  if(lead)Object.assign(p,{x:lead.x,y:lead.y,z:lead.z,yaw:lead.yaw,pitch:lead.pitch,
    walk:lead.walk,phase:lead.phase,crouch:lead.crouch,peekX:lead.peekX,peekZ:lead.peekZ,
    vx:0,vz:0,stair:!!wellAt(lead.x,lead.z),ads:0,lean:0,lamp:false});
}
