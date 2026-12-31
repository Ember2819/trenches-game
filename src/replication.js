// Wire slots always follow the lead's order, 0 = lead, 1..4 = team,
// then defenders and civilians. On a guest, put the lead in the third-
// person model vacated by the local player. No second player meshes.
const person=i=>i===id?player:actors[(i===0?id:i)-1];
const slot=a=>a===player?0:actors.indexOf(a.standIn||a)+1;
const events=[],actions=[],counters=Array.from({length:5},()=>({kills:0,hits:0}));
const period=1/30;
let sent=-1,first=true,observer=null,allDown=0,lastLevel=-1,stopWatch=false;
const q=n=>Math.round((n||0)*1000)/1000;
function clearNetwork(){
  sent=-1;lastLevel=-1;first=true;resetWatch();
  events.length=actions.length=0;
  for(const c of counters)c.hits=c.kills=0;
  for(const a of actors){
    a.netPose=a.netView=null;a.netUntil=0;
    if(a.kind==='ally'){
      a.med=2;a.lastFire=-1;a.lastAction=-1;a.healing=0;a.peekX=a.peekZ=0;
      a.lamp=false;a.weapon=0;a.netStep=0;
    }
  }
}
function startNetwork(){
  if(id){
    const origin=allies[id-1];
    const {x,y,z,yaw}=player;
    Object.assign(player,{x:origin.x,y:origin.y,z:origin.z,yaw:origin.yaw});
    Object.assign(origin,{x,y,z,yaw});
    if(atSea())[player.station,origin.station]=[origin.station,player.station];
    // Issued guns were handed out when the round was set up.
    if(!issued()){origin.primary=picks[0]||0;origin.secondary=backups[0]||0}
    if(isVersus()&&!issued())equipPlayer(player,lan.kit(id),lan.secondary(id));
    rememberPose(origin);rememberPose(player);
    logbook.reset(true);logbook.arrive(level,deploymentSeed);
  }
  for(let i=1;i<5;i++)if(names[i])allies[i-1].hp=100;
  publish(true);
}
function replaceWithBot(a){
  fpv.end(a);
  a.human=false;a.netPose=a.netView=null;a.peekX=a.peekZ=0;
  a.path=[];a.think=0;a.target=null;a.reload=-1;a.rounds=24;a.weapon=0;a.lamp=false;
  if(isVersus()){battle.leave(a.i+1);return}
  if(mode===ALONE){a.hp=0;a.active=a.model.root.visible=false;return}
  a.primary=0;a.secondary=0;
  if(coast.secure)coast.air.leave(a);
  else if(a.hp&&a.active&&!evacuation&&!coast.flying()){
    const w=wellAt(a.x,a.z);
    if(w&&w.from!==level)queueOnStair(a,0);
    else if(w||a.y>.05||!plan.pass(a.x,a.z,.268)){
      Object.assign(a,plan.snap(w?{x:exit.x,z:exit.z}:{x:a.x,z:a.z}),{y:0});rememberPose(a);
    }
    resetSquad();
  }
  showNote('SQUAD  /  PLAYER LEFT',1.5);
}
function pack(a){
  const self=a===player;
  return [q(a.x),q(a.y),q(a.z),q(a.yaw),q(a.pitch),q(a.walk),q(a.phase),
    q(a.crouch),q(bearingBow(a)?.52+.48*(a.draw||0):self?.52+.48*a.ads:a.aim),q(a.reload),self?a.mag:a.rounds,
    +!!a.lamp,q(a.peekX),q(a.peekZ),a.weapon||0,a.knife?1:0];
}
// The first living seat leads the escort when the host goes down.
function watchTarget(){
  for(let i=0;i<5;i++)if(names[i]&&person(i).hp)return person(i);
  return null;
}
const viewLimits={lean:1,kick:1,recoil:.5,drift:.5,rollKick:.5,swayX:4,swayY:4,vx:10,vy:15,vz:10,
  beltX:10,beltZ:10,lag:1,land:.3,step:.5,fold:.5,climb:1,heave:.2,checkDip:.25,checkRoll:.25,
  pitchPunch:.4,yawPunch:.4,rollPunch:.4,shock:1,sling:1,selectReach:1,selectArc:1,friendlyTuck:1,sprint:1,jolt:1};
const viewMotion=Object.keys(viewLimits);
function packView(p){
  const v=viewMotion.map(k=>q(clamp(p[k],-viewLimits[k],viewLimits[k])));
  v.push(q(p.inspect),q(p.heal),+p.empty,+p.fumble,+p.auto,+p.nv,bearingBow(p)?q(p.ads):+rightDown);
  return v;
}
function validView(v){
  return Array.isArray(v)&&v.length===viewMotion.length+7&&v.every(n=>Number.isFinite(n)&&Math.abs(n)<=32);
}
function snapshot(a){
  if(a.active===false)return null;
  const p=pack(a);
  p.push(a.hp,q(a.hit),q(a.death),+!!a.bound,q(a.releaseProgress),q(a.riseTime),
    a.queue??-1,a.med||0,q(a.shotAt),q(a.board),q(a.seated));
  if(a===player||a.kind==='ally')
    p.push(a.netView||null,a.primary||0,q(a.sling),+(a.ground!==false),a.lifeId||0,q(a.safeUntil),a.secondary||0,fpv.pack(a));
  if(atSea()&&a.kind==='enemy')p.push(+!!a.onLadder);
  if(atSea()&&(a===player||a.kind==='ally'))p.push(a.station,+!!a.onboard,+!!a.ashore);
  return p;
}
// Interpolate between packets on the physics clock so sparse LAN updates
// do not make shoulder movement, feet or sight lines jump frame to frame.
function targetPose(a,s,snap){
  a.netPose=s;
  a.netUntil=snap?0:period;
  a.reload=s[9];a.rounds=s[10];a.lamp=!!s[11];a.peekX=s[12];a.peekZ=s[13];
  if(!!s[15]!==!!a.knife){a.knife=+!!s[15];a.knifeAt=score;a.cutAt=-9}
  if(a.primary===BOW_SLOT&&a.weapon!==s[14])a.shotAt=-1;
  a.weapon=s[14];a.inspect=-1;
  if(s.length>28){
    a.primary=s[28];a.sling=s[29];a.ground=!!s[30];a.lifeId=s[31];a.safeUntil=s[32];a.secondary=s[33]||0;
    if(atSea())a.station=s[35];
  }
  if(snap){
    // A reserve defender can join the fight without ever having been
    // placed on this client. Interpolating from an unset position, even
    // with t=1, would poison the skeleton and its lighting uniforms.
    a.x=s[0];a.y=s[1];a.z=s[2];a.yaw=s[3];a.pitch=s[4];
    a.walk=s[5];a.phase=s[6];a.crouch=s[7];a.aim=s[8];
    a.draw=a.hp&&bearingBow(a)?drawOf(a.aim):0;
    a.netPose=null;rememberPose(a);
    a.model.root.position.set(a.x,a.y,a.z);
    a.model.root.rotation.y=a.yaw;
  }
}
function poseTick(a,dt){
  const s=a.netPose;
  if(!s)return;
  const r=a.netUntil>dt?dt/a.netUntil:1;
  a.x=mix(a.x,s[0],r);a.y=mix(a.y,s[1],r);a.z=mix(a.z,s[2],r);
  a.yaw+=wrap(s[3]-a.yaw)*r;a.pitch=mix(a.pitch,s[4],r);
  a.walk=mix(a.walk,s[5],r);a.phase=mix(a.phase,s[6],r);
  a.crouch=mix(a.crouch,s[7],r);a.aim=mix(a.aim,s[8],r);
  a.draw=bearingBow(a)?drawOf(a.aim):0;
  a.netUntil-=dt;
  if(r===1)a.netPose=null;
}
function publish(force=false){
  if(!round)return;
  const now=performance.now();
  if(!force&&now-sent<30&&lastLevel===level&&!(id?actions:events).length)return;
  sent=now;lastLevel=level;
  const watched=(!isVersus()||mode===DUEL)&&player.hp>0&&names.some((n,i)=>n&&!person(i).hp);
  if(id){
    if(first||!player.hp||evacuation)return;
    const pushing=[];
    for(const d of wardDoors.leaves)if(d.pushed>0&&dist(player,d)<d.w+.55)
      pushing.push([d.slot,q(d.a),q(d.omega)]);
    const data=[level,pack(player),actions,pushing,q(player.heal),watched?packView(player):null,
      player.lifeId||0,q(player.sling),+player.ground,player.primary,player.secondary,fpv.input()];
    if(coast.secure)data.push(coast.air.send());
    send({t:'input',round,data});
    actions.length=0;
  }else{
    const poses=[snapshot(player)];
    if(watched)poses[0][27]=packView(player);
    for(const a of actors)poses.push(snapshot(a));
    send({t:'world',round,level,poses,events,score:q(score),elapsed:q(elapsed),remaining,rescued,match:battle.pack(),
      order,landing,evacuation,lift:evacuation&&mode===RESCUE?flight.boarding:undefined,allDown:allDown?q(allDown):undefined,doors:wardDoors.leaves.map(d=>[q(d.a),q(d.omega)]),counters});
    events.length=0;
  }
}
function shot(a,r,power=1){
  if(!round)return;
  if(id){
    actions.push([0,q(r.x),q(r.y),q(r.z),...(r.relative||[r.dx,r.dy,r.dz]),player.weapon]);
    if(r.arrow)actions.at(-1).push(q(power));
    r.life=0;
    // The cabin can travel 1.5 m in a single frame. Send the trigger with
    // its firing position before the next fixed step moves that seat.
    if(coast.flying())publish(true);
  }else{
    events.push([0,slot(a),q(r.x),q(r.y),q(r.z),q(r.dx),q(r.dy),q(r.dz),r.speed]);
    if(r.arrow)events.at(-1).push(1);
  }
}
function strike(a,source,damage,credit=true,origin=source){
  const index=slot(source);
  events.push([1,slot(a),index,q(damage),+!!a.headHit,q(a.strikeX),q(a.strikeY),q(a.strikeZ),q(a.impactX),q(a.impactZ),
    +!a.hp,q(a.strikeY+(a.y||0))]);
  if(origin!==source)events.at(-1).push(q(origin.x),q(origin.z));
  if(source!==a&&source.human&&(isVersus()||a.kind==='enemy')){
    if(credit)counters[index].hits++;
    if(!a.hp)counters[index].kills++;
  }
}
function hitMessage(source,victim){
  if(source===player)showNote('CHECK FIRE  /  '+(names[slot(victim)]||'FRIENDLY').toUpperCase(),1.3);
  if(victim===player)showNote('FRIENDLY FIRE  /  '+(names[slot(source)]||'SQUAD').toUpperCase(),1.3);
}
function smash(index,at,dir){
  if(!id)events.push([3,index,q(at.x),q(at.y),q(at.z),q(dir.x),q(dir.y),q(dir.z)]);
}
function flushBirds(index,at){if(round&&!id)events.push([5,index,q(at)])}
function shell(index,at){if(round&&!id)events.push([7,index,q(at)])}
// Which hide fired, and whether it was a warning.
function sniped(a,hide,hit){if(round&&!id)events.push([9,slot(a),hide,+hit])}
// A lantern, by its place in the list, and how bright it is told to burn.
function oil(index,want){if(round&&!id)events.push([10,index,q(want)])}
const cues=['lunge','club','cut','stab','swing0','swing1','swing2','swing3','rise','edge','land'];
function cue(a,kind){if(round&&!id)events.push([8,slot(a),cues.indexOf(kind)])}
function doAction(...args){
  if(id)actions.push(args);
  else events.push(args);
}
function remoteShot(a,x,y,z,dx,dy,dz,speed,arrow){
  if(arrow)return arrowFrom(a,x,y,z,dx,dy,dz,speed);
  if(lan.observing(a))rifle.fire(a.weapon,a.primary,a.secondary);
  else a.model.fire();
  discharge(a);fireLight(a);
}
function receiveInput(from,data){
  if(!round||evacuation||!names[from])return;
  const [floor,s,commands,doors,heal,view,life=0,sling=0,ground=1,primary=0,secondary=0]=data,a=allies[from-1];
  if(!a?.human||floor!==level)return;
  if(s==='take')return takeBot(from,commands);
  // Late inputs from a previous life must never move a respawn back to
  // its death site. A Gun Run promotion invalidates old weapon packets too.
  if(life!==(a.lifeId||0)||primary!==a.primary||secondary!==a.secondary)return;
  if(!a.hp||!Array.isArray(s)||s.length!==16||
    !s.every(Number.isFinite)||!Array.isArray(commands)||!Array.isArray(doors))return;
  const valid=coast.inbound()?Math.hypot(s[0]-a.x,s[1]-a.y,s[2]-a.z)<12:
    atSea()?coast.air.valid(a,s):
    Math.abs(s[0])<=32&&Math.abs(s[2])<=40&&Math.abs(s[1])<=5;
  if(!valid||Math.abs(s[3])>1e5||
    Math.abs(s[4])>2||Math.abs(s[6])>1e5||Math.abs(s[12])>.49||Math.abs(s[13])>.49)return;
  for(const j of [5,7,8,11])s[j]=clamp(s[j],0,1);
  if(s[14]!==0&&s[14]!==1||issued()&&s[14]!==a.weapon||s[14]&&a.secondary===CASES)return;
  if(coast.secure){
    coast.air.input(a,data[12]);
    const request=commands.find(c=>Array.isArray(c)&&c[0]===8);
    if(request){coast.air.command(a,request[1]);return}
    if(coast.air.driving(a))return;
  }
  if(battle.convoy.riding()){
    a.yaw=s[3];a.pitch=s[4];a.crouch=s[7];a.lamp=!!s[11];return;
  }
  if(fpv.command(a,s,commands,data[11],ground))return;
  const spec=s[14]?secondarySpec(a):primarySpec(a);
  s[9]=clamp(s[9],-1,1);s[10]=clamp(s[10]|0,0,spec.capacity);
  if(spec.arrow)s[10]=a.quiver;
  a.sling=Number.isFinite(sling)?clamp(sling,0,1):0;a.ground=!!ground;
  if(a.netStep!==Math.floor(s[6]/Math.PI)){
    // A runner takes longer strides. The ground between two of them tells.
    a.sprint=s[7]<.4?smoothStep(Math.hypot(s[0]-(a.strideX??s[0]),s[2]-(a.strideZ??s[2])),1.25,1.46):0;
    a.strideX=s[0];a.strideZ=s[2];
    a.netStep=Math.floor(s[6]/Math.PI);hearMotion(a,4.75+3.5*a.sprint-3.48*s[7]);
  }
  if(s[5]<.3)a.sprint=0;
  a.netView=validView(view)?view:null;
  targetPose(a,s,false);
  for(const d of doors){
    if(!Array.isArray(d)||!d.every(Number.isFinite))continue;
    const leaf=wardDoors.leaves[d[0]];
    if(leaf&&dist(leaf,a)<leaf.w+.85)wardDoors.receive(leaf,d[1],d[2]);
  }
  for(const c of commands){
    if(!Array.isArray(c)||!c.every(Number.isFinite))continue;
    if(c[0]===0&&!a.knife&&c.length===(spec.arrow?9:8)){
      const [,x,y,z,dx,dy,dz,pistol,power]=c;
      if(Math.hypot(x-s[0],z-s[2])>1.05||Math.abs(y-s[1])>2.1||
          Math.abs(Math.hypot(dx,dy,dz)-1)>.01||pistol!==a.weapon||score-a.lastFire<spec.interval*.58)continue;
      if(spec.arrow){
        if(power<BOW.least||power>1||!a.quiver)continue;
        if(!archery())a.rounds=s[10]=--a.quiver;
      }
      a.safeUntil=0;a.lastFire=a.shotAt=score;
      const r=launchKit(a,x,y,z,dx,dy,dz,spec.arrow?arrowSpec(clamp(power,BOW.least,1)):spec);
      shot(a,r);remoteShot(a,r.x,r.y,r.z,r.dx,r.dy,r.dz,r.speed,r.arrow);hearShot(a);
    }else if(c[0]===1&&a.med&&a.hp<100&&a.healing>1.8&&score-a.lastAction>2){
      a.hp=Math.min(a.hp+58,100);a.med--;a.lastAction=score;
    }else if(c[0]===9)tripleHealth(a);
    else if(c[0]===2&&(level===3||atSea()&&!coast.flying())){
      const hostage=civilians[c[1]];
      if(hostage?.bound&&dist(a,hostage)<1.4&&plan.sees(a,hostage,chest(a),.91)){
        hostage.riseTime=.46;freeHostage(hostage);
      }
    }else if(c[0]===3&&canBoard(a))boardTeam();
    else if(c[0]===4&&c.length===3&&a.knife&&KNIFE.cuts[c[1]-1]&&score-(a.cutAt||-9)>.26){
      const kind=c[1]-1,cut=KNIFE.cuts[kind];
      swung(a,kind);cue(a,'swing'+kind);carve(a,kind,claimed(a,c[2],cut.reach)||undefined);
    }else if(c[0]===4&&!a.knife&&score-(a.strikeAt||-9)>.42){a.strikeAt=score;bash(a,claimed(a,c[2],1.92)||undefined)}
  }
  a.healing=Number.isFinite(heal)?clamp(heal,0,2.15):0;
  const w=wellAt(s[0],s[2]);
  if(w&&w.from===level&&s[2]*w.dir>11.47&&(s[0]-w.x)*w.side>.89&&canAscend()){
    targetPose(a,s,true);ascend(a);
  }
}
// Who a guest's blade or stock touched on his own screen, where everybody is
// a tenth of a second behind. Believe him when it is close to true.
function struck(kind,victim){
  const n=victim?slot(victim):-1;
  doAction(4,kind,n===id?0:n);
}
function claimed(a,n,reach){
  const b=n===0?player:actors[n-1];
  return b&&b!==a&&b.hp>0&&b.active!==false&&!(b.safeUntil>score)&&b.kind!=='hostage'&&(isVersus()||b.kind==='enemy')&&
    dist(a,b)<reach+.9&&Math.abs((b.y||0)-(a.y||0))<1.2&&plan.sees(a,b,(a.y||0)+1.36,chest(b))?b:null;
}
// A cut seen from outside. The hit that lands the blow has already waited.
function swung(a,kind){a.cutKind=kind;a.cutAt=score-KNIFE.cuts[kind].hit;knifeSwing(a,kind)}
function replay(e){
  const [type,n]=e,a=person(n);
  if(type===11)return fpv.burst(...e.slice(1));
  if(type===12)return suppression.release(n,e[2]*.01);
  if(type===0&&a!==player&&a?.active){
    remoteShot(a,...e.slice(2));
    if(a.kind==='enemy'){
      const d=Math.min(e[8]*.016,plan.shot(e[2],e[3],e[4],e[5],e[6],e[7],16));
      tracer(a,{source:a,x:e[2]+e[5]*d,y:e[3]+e[6]*d,z:e[4]+e[7]*d,speed:e[8],life:0});
    }
  }else if(type===1&&a){
    const source=person(e[2]);
    a.headHit=!!e[4];a.strikeX=e[5];a.strikeY=e[6];a.strikeZ=e[7];
    a.impactX=e[8];a.impactZ=e[9];
    if(a!==source)contactCue.register(a,source,e.length>10?!!e[10]:!a.hp,e[11]??(a.strikeY+(a.y||0)));
    if(a!==player&&(e.length<=10||e[10])){const hp=a.hp;a.hp=0;bloodied(a,source);a.hp=hp}
    if(a===player){
      a.hit=1;injurePlayer(e[3],e.length>12?{x:e[12],z:e[13]}:source);
      if(!isVersus()&&source.kind==='ally')showNote('FRIENDLY FIRE  /  '+(names[e[2]]||'SQUAD').toUpperCase());
    }else{
      a.model.hit(a);
      if(!isVersus()&&source===player&&a.kind==='ally')showNote('CHECK FIRE  /  '+(names[n]||'FRIENDLY').toUpperCase());
    }
  }else if(type===2){
    const [,x,y,z,flesh,dx,dy,dz,force=0]=e;
    if(e.length>9)arrows.contact(person(e[9]),flesh?person(e[10]):null,e[11],x,y,z,dx,dy,dz);
    impact(x,y,z,!!flesh,!flesh,dx,dy,dz,undefined,force);
    if(!flesh&&theatre===DISTRICT)weather.disturb(x,y,z);
  }else if(type===3)breakables.receive(...e.slice(1));
  else if(type===4)battle.killFeed(n,e[2],!!e[3]);
  else if(type===5&&isAshline())outdoors.flush(n,e[2]);
  else if(type===6&&a===player)passingShot(e[2],e[3]);
  else if(type===8&&a){
    const kind=cues[e[2]];
    if(kind==='lunge')a.lungeAt=score;
    else if(kind==='cut'||kind==='stab')knifeWound(a,kind==='stab');
    else if(kind?.startsWith('swing')){if(a!==player)swung(a,+kind[5])}
    else if(kind==='club')clubSound(a);
    else if(kind)frights.met(a,kind);
  }
  else if(type===9&&a&&isAshline())overlook.receive(a,e[2],!!e[3]);
  else if(type===10&&isAshline()&&map.floors[0].lamps[n])frights.gutter(n,e[2]);
  else if(type===7&&isAshline())outdoors.counterfire.release(n,e[2]);
}
function receiveWorld(m){
  const fresh=first||level!==m.level;
  score=m.score;allDown=m.allDown||0;
  if(level!==m.level)enter(m.level,true);
  elapsed=m.elapsed;remaining=m.remaining;rescued=m.rescued;landing=m.landing;order=m.order;
  hits=m.counters[id].hits;kills=m.counters[id].kills;
  const changeDeck=atSea()&&coast.stage!==m.match[0];
  battle.receive(m.match);
  if(atSea())remaining=m.remaining;
  if(!evacuation){
    for(let i=0;i<m.poses.length;i++){
      const s=m.poses[i],a=person(i);
      if(a===player){
        if(atSea())player.station=s[35];
        if(coast.secure)coast.air.restore(player,s);
        if(fresh){
          spawnAt(s[0],s[1],s[2],s[3],s[16]);
          if(atSea()||onPass()){player.pitch=s[4];player.crouch=s[7]}
        }
        else if(atSea()&&s[31]!==player.lifeId&&player.hp){
          Object.assign(player,{x:s[0],y:s[1],z:s[2]});rememberPose(player);
        }
        else if(s[16]&&s[31]!==player.lifeId)battle.revive(s);
        else if(!player.hp&&s[16])takeLocal(s);
        player.lifeId=s[31]||0;player.safeUntil=s[32]||0;
        player.hp=s[16];player.med=s[23];fpv.receive(player,s[34]);continue;
      }
      if(!s){
        fpv.end(a);a.active=a.model.root.visible=false;a.hp=0;continue;
      }
      const died=!!a.hp&&!s[16],revived=!a.hp&&!!s[16],freed=a.bound&&!s[19];
      const appearing=fresh||changeDeck&&i>=5||revived||!a.active||i<5&&a.lifeId!==s[31];
      a.active=true;a.hp=s[16];a.time=score;a.hit=s[17];a.death=s[18];
      a.bound=!!s[19];a.releaseProgress=s[20];a.riseTime=s[21];
      a.queue=s[22]<0?null:s[22];a.shotAt=s[24];
      if(atSea()&&a.kind==='enemy')a.onLadder=!!s[27];
      if(onPass()){
        a.board=s[25];a.seated=s[26];a.disembark=!!a.board&&!m.evacuation;
      }
      if(i<5)a.netView=validView(s[27])?s[27]:null;
      if(freed&&!fresh)showNote((atSea()?'CREW FREE  /  ':'HOSTAGE RELEASED  /  ')+rescued+' OF '+civilians.length);
      if(a.hp||died||appearing||a.onLadder)targetPose(a,s,appearing||died||!!m.evacuation);
      if(coast.secure)coast.air.restore(a,s);
      if(i<5)fpv.receive(a,s[34]);
      if(appearing)a.model.resetPose(a);
    }
    m.doors.forEach(([angle,omega],i)=>{
      const d=wardDoors.leaves[i];
      if(d&&d.pushed<=0)wardDoors.receive(d,angle,omega);
    });
    for(const e of m.events)replay(e);
    if(m.evacuation)boardTeam(m.lift);
    if(fresh&&!first)showNote('REGROUPED  /  '+namesForFloor());
  }
  if(m.evacuation&&mode===RESCUE)flight.syncFlight(m.evacuation);
  first=false;
}
function namesForFloor(){return level===4?'ROOFTOP':'FLOOR 0'+(level+1)}
function spawnAt(x,y,z,yaw,hp){
  if(downTime>=0&&hp||mode===DUEL&&!first){
    const fell=downTime>=0,nv=mode===DUEL&&player.nv,firing=leftDown;
    downTime=-1;deathPose=null;deathAudio(-1);weapons.visible=true;
    $('hud').style.visibility='';uiTime=0;hold=0;task=null;
    resetOperatorPose(player);rescue.reset();resetWatch();
    player.lamp=false;player.nv=nv;player.reload=-1;
    player.swap=null;player.sling=player.knife=player.gore=0;player.cutDue=player.returning=false;player.triggerGuard=!fell&&firing;
    actions.length=0;if(fell)releaseButtons();rifle.resetPose();lamp.off();
    lens.night.value=lens.flash.value=lens.strain.value=0;
    playNotice();
  }else{spawnMovement(player);mountCamera(player)}
  Object.assign(player,{x,y,z,yaw,hp,stair:!!wellAt(x,z),vx:0,vz:0,pitch:isAshline()?-.135:level&&mode!==DUEL?.1:-.048});
  rememberPose(player);
}
function ascend(lead){
  if(id)return; // Guests wait for the same floor and spawn packet.
  const {x,y,z,yaw}=lead;
  const positions=[];
  for(let i=0;i<5;i++)if(names[i]){
    const a=person(i);
    if(!a.hp)a.hp=60;
    positions.push(a);
  }
  events.length=0;
  enter(level+1,true);
  const w=map.floors[level].down;
  let n=0;
  for(const a of positions){
    const ahead=a===lead,px=ahead?x:w.x,pz=ahead?z:(11.05-.57*n++)*w.dir;
    const py=ahead?y-3.82:stairHeight(w,px,pz),turn=ahead?yaw:w.dir>0?Math.PI:0;
    if(a===player)spawnAt(px,py,pz,turn,a.hp);
    else{
      Object.assign(a,{x:px,y:py,z:pz,yaw:turn,queue:null,netPose:null,netView:null});
      rememberPose(a);a.model.resetPose(a);
    }
  }
  resetSquad();showNote('REGROUPED  /  '+namesForFloor());
}
// Render with an independent pose. The dead player's input, inventory and
// cooldowns stay local, even when the teammate draws the other weapon.
let spectator;
const bodyFields=['x','y','z','station','onboard','drone','previousX','previousY','previousZ','previousPhase',
  'yaw','pitch','walk','phase','crouch','peekX','peekZ','knife','knifeAt','cutAt','cutKind','gore','weapon','primary','secondary','lamp','reload','hp','med','hit'];
function spectate(dt){
  const a=observer,p=spectator,v=a.netView;
  const last=p.weapon===1&&p.secondary===a.secondary?p.loading:null;
  for(const k of bodyFields)p[k]=a[k];
  p.time=Math.max(p.time,score);p.mag=a.rounds;
  p.draw=bearingBow(a)?a.draw:0;p.shotAt=a.shotAt;
  p.ads=names[watchSeat]?clamp((a.aim-.52)/.48,0,1):clamp((a.aim-.76)/.24,0,1);
  // A bot or the first frame after a switch may have no view packet.
  // Start every motion channel at rest so both lenses stay well defined.
  const blend=1-Math.exp(-42*dt);
  for(let i=0;i<viewMotion.length;i++){
    const k=viewMotion[i],limit=viewLimits[k],to=clamp(v?.[i]??0,-limit,limit);
    p[k]=mix(p[k]??to,to,blend);
  }
  const i=viewMotion.length;
  p.inspect=clamp(v?.[i]??-1,-1,1);
  p.heal=clamp(v?.[i+1]??0,0,2.15);
  p.empty=v?!!v[i+2]:!p.mag;
  p.fumble=!!v?.[i+3];p.auto=v?!!v[i+4]:activeSpec(p).auto;
  p.nv=!!v?.[i+5];p.aiming=v?!!v[i+6]:p.ads>.9;
  if(bearingBow(p)&&v){p.ads=clamp(v[i+6],0,1);p.aiming=p.ads>.75}
  p.loading=p.reload<0?0:p.reload*reloadLength(p);
  // Play each mechanical cue only when a new snapshot crosses it.
  if(p.weapon===1&&last!=null&&p.loading>last&&p.loading-last<.26){
    const k=secondarySpec(p).timing;
    pistolSounds(p.loading/k,last/k,p.fumble,p.empty,p.secondary);
  }
  return p;
}
function clientStep(dt){
  if(first)return;
  if(evacuation){flight.tick(dt);return}
  score+=dt;elapsed+=dt;
  logbook.track();
  for(const a of actors)if(a.active){
    a.time=score;poseTick(a,dt);
  }
  if(atSea())coast.step(dt);
  if(onPass())battle.convoy.accident();
  if(!player.hp)downStep(dt);
  else{
    updatePlayer(dt);
    if(!player.drone&&(level===4||onPass())&&landing>.55)flight.clearPad(player,1.98);
    interact(dt);
  }
  fpv.step(dt);noteTime-=dt;uiTime-=dt;
}
