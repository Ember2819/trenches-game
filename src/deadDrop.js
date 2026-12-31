// A single recorder. Only the lead chooses a pickup, carrier and upload.
// Rivals, including the AI, get a last known position at radio intervals.
const drop=(()=>{
  const holdTime=1.45,rearm=2.6,reach=1.16,range=2.14;
  const loose=0,taken=1,lost=2,banked=3;
  let state=loose,owner=-1,at=0,serial=0,rounds=0,pingAt=0,rig;
  const box={x:0,z:0},signal={x:0,z:0};
  let runs=0,recoveries=0,pickedAt=-1,fastest=Infinity;
  const letter=()=>String.fromCharCode(65+stage);
  const mine=()=>state===taken&&owner===local();
  const holder=a=>state===taken&&a===lan.participant(owner);
  const canLink=a=>Math.abs(a.y||0)<.64&&dist(a,goal)<range&&plan.sees(a,goal,chest(a),1.03);
  const lock=()=>clamp((score-at)/(state===banked?rearm:state===lost?.5:.56),0,1);
  function clear(){
    serial=rounds=0;owner=-1;state=loose;at=pingAt=-1;lastCue=-1;
    runs=recoveries=0;pickedAt=-1;fastest=Infinity;
    if(rig)rig.hide();
  }
  function pointTo(p){
    signal.x=p.x;signal.z=p.z;pingAt=score;
    if(!mine())lastPath=null;
  }
  function recap(){
    if(!runs)return 'Close in on the orange case. Stay near the marked radio for '+holdTime+' s.';
    const carries=runs+(runs===1?' carry':' carries');
    const steals=recoveries?'   /   '+recoveries+(recoveries===1?' recovery':' recoveries'):'';
    const best=Number.isFinite(fastest)?'   /   Fastest delivery '+fastest.toFixed(1)+' s':'';
    return carries+steals+best;
  }
  function broadcast(previous,cut){
    if(state!==taken||!mine())lastPath=null;
    uiTime=0;
    const call=owner===local()?'YOU':stats[owner]?.name.toUpperCase();
    if(state===banked){
      if(owner===local()&&pickedAt>=0)fastest=Math.min(fastest,at-pickedAt);
      const total=stats[owner].uploads;
      showNote(call+'  /  UPLOAD '+total+' OF '+target()+(total===target()-1?'  /  MATCH POINT':''),2.35);
    }else if(state===taken){
      if(mine()){
        runs++;pickedAt=at;
        if(previous===lost)recoveries++;
      }
      const mineText=previous===lost?'RECOVERED':'CASE SECURED';
      const rivalText=stats[owner].uploads===target()-1?'MATCH POINT  /  '+call+' HAS THE CASE':call+' HAS THE CASE';
      showNote(mine()?mineText+'  /  '+here().toUpperCase():rivalText,1.75);
    }else if(state===lost){
      showNote(cut>0?'UPLOAD STOPPED  /  RECOVER IT':'CASE DROPPED  /  RECOVER IT',1.6);
    }else showNote(rounds===1&&serial===1?'FIND THE ORANGE CASE  /  FIRST TO '+target():'NEW CASE  /  RADIO '+letter(),1.92);
    if(state!==taken)pickedAt=-1;
    if(state===taken&&mine())player.safeUntil=0;
    if(state===taken&&mine()&&rig)rig.secure();
    if(state===loose&&rig)rig.reset();
    if(_muted||state===banked&&winner>=0||!prefs.volume||!matchRunning()||document.hidden)return;
    if(state===taken&&mine()){strapSound(.48,-.32);clack(1,.53,.9,0)}
    if(state===banked)sound(580,.23,'sine',1350,.064*prefs.volume);
    else if(state===lost)sound(620,.17,'sine',331,.043*prefs.volume);
    else radio();
  }
  function change(next,i=-1){
    const previous=state,cut=progress;
    state=next;at=score;owner=i;progress=0;serial++;
    lastPath=null;
    for(const a of allies)if(!a.human&&alive(a)){a.moveTime=0;a.think=0;a.nestUntil=0}
    broadcast(previous,cut);
  }
  // Keep the same post during a steal. Its actual box, rather than the
  // centre of the surrounding room, is the end of every route.
  function place(i){
    stage=i;relay.place(sites[i],i);relay.root.visible=true;
    const {x,z}=relay.root.position;
    goal={x,z};
  }
  function openFloor(p){
    return plan.pass(p.x,p.z,.33)&&!wellAt(p.x,p.z)&&plan.shot(p.x,.69,p.z,0,-1,0,.65)>.64;
  }
  function next(){
    const first=serial===0;
    // Start near the middle, leave breathing room around each player and
    // avoid handing the next case straight back to the last scorer.
    const pool=sites.concat(spawns);
    let pick=sites[1],best=-Infinity;
    const roll=i=>sampleSeed(deploymentSeed+Math.imul(17*rounds+i+1,0x9e3779b9));
    for(let i=0;i<pool.length;i++){
      const p=pool[i];
      if(!openFloor(p))continue;
      let near=30,far=0;
      for(const s of stats)if(s.active&&alive(squad[s.id])){
        const d=dist(squad[s.id],p);
        near=Math.min(near,d);far=Math.max(far,d);
      }
      const prior=first?18:Math.min(dist(p,box),dist(p,goal));
      const bias=first?.52*dist(p,sites[1]):0;
      const merit=Math.min(near,11)*1.6-.56*far-bias+Math.min(prior,13)*.86+
        roll(i)*(first?3:7)-(near<4?42:0)-(prior<7?21:0);
      if(merit>best){pick=p;best=merit}
    }
    box.x=pick.x;box.z=pick.z;
    // A new run favours a different route, with a real crossing between
    // pickup and upload. Discard an easy repeat when another end is open.
    let dest=0;best=-Infinity;
    for(let i=0;i<sites.length;i++){
      const d=dist(box,sites[i]);
      const mark=roll(i+67)*6-Math.abs(d-17)*.5-(d<8?32:0)-(!first&&i===stage?12:0);
      if(mark>best){dest=i;best=mark}
    }
    rounds++;place(dest);pointTo(box);change(loose);
  }
  function begin(){
    rig??=relay.createRecorder();
    next();
  }
  function release(i){
    if(state!==taken||owner!==i)return;
    const a=squad[i],p=plan.snap({x:a.x,z:a.z});
    // A player can be standing on furniture or halfway up a vault.
    // Look for a patch of reachable floor on the same side of the wall.
    let dest=p;
    if(!openFloor(p)){
      let found=false;
      for(const r of [.45,.94,1.54]){
        for(let k=0;k<12;k++){
          const q={x:a.x+r*Math.sin(k*Math.PI/6),z:a.z+r*Math.cos(k*Math.PI/6)};
          if(openFloor(q)&&plan.sees(a,q,chest(a),.27)){dest=q;found=true;break}
        }
        if(found)break;
      }
    }
    box.x=dest.x;box.z=dest.z;
    pointTo(box);change(lost);
  }
  function step(dt){
    if(state===banked){if(score-at>=rearm)next();return}
    if(state===taken){
      const a=squad[owner];
      if(!alive(a)||a.drone){release(owner);return}
      // Faster updates after a long chase discourage sitting on the case.
      if(score-pingAt>=(score-at<14?2.4:1.1))pointTo(a);
      if(!canLink(a)){progress=0;return}
      progress=Math.min(1,progress+dt/holdTime);
      if(progress>=1){
        if(++stats[owner].uploads>=target())winner=owner;
        change(banked,owner);
      }
      return;
    }
    if(lock()<1)return;
    let best=reach,i=-1;
    // Resolve simultaneous claims by distance. Rotate exact ties by round.
    for(let k=0;k<stats.length;k++){
      const n=(k+rounds)%stats.length,a=squad[n];
      if(!stats[n].active||!alive(a)||a.drone||a.mantle||Math.abs(a.y||0)>.55)continue;
      const d=dist(a,box);
      if(d<best&&plan.sees(a,box,chest(a),.23)){i=n;best=d}
    }
    if(i>=0){
      squad[i].safeUntil=0;
      pointTo(squad[i]);change(taken,i);
    }else if(score-at>26)next();
  }
  function pack(){
    return [serial,state,owner,stage,box.x,box.z,signal.x,signal.z,
      Math.round(at*100),Math.round(pingAt*100),Math.round(progress*1000)];
  }
  function receive(data){
    const [n,status,i,post,x,z,u,v,start,ping,level]=data;
    const previous=state,cut=progress;
    const changed=serial!==n||state!==status||owner!==i;
    if(stage!==post)place(post);
    serial=n;state=status;owner=i;box.x=x;box.z=z;
    signal.x=u;signal.z=v;
    if(changed||ping!==Math.round(pingAt*100)&&!mine())lastPath=null;
    at=start*.01;pingAt=ping*.01;progress=level*.001;
    if(changed)broadcast(previous,cut);
  }
  /*@@include(dropTactics.js)*/
  /*@@include(dropHUD.js)*/
  return {clear,begin,step,release,receive,pack,holder,tactics,hud,draw,recap,
    take(){return mine()&&rig?rig.take(score-at):null},
    get carrier(){return state===taken?owner:-1},
    get site(){return state===taken?signal:box},get transfer(){return state===banked},
    get carrying(){return mine()}};
})();
