// Independent rounds in flight. Sweep each distance travelled this tick so
// even thin walls stop a fast shot and moving characters can cross its path.
const rounds=Array.from({length:96},()=>({life:0,volley:null}));
let nextRound=0,downTime=-1,deathPose=null;
const muzzleDir=new THREE.Vector3();
const shotFace={kind:null,normal:new THREE.Vector3()};
function launch(source,x,y,z,dx,dy,dz,speed,damage,power=0){
  const s=1/Math.hypot(dx,dy,dz),r=rounds[nextRound++%rounds.length];
  Object.assign(r,{source,x,y,z,dx:dx*s,dy:dy*s,dz:dz*s,speed,damage,power,life:56,near:0,volley:null,arrow:false,relative:null,quiet:isSuppressed(source)});
  return r;
}
/*@@include(scatter.js)*/
/*@@include(arrows.js)*/
/*@@include(archery.js)*/
// Test the finished segment, after both cover and the closest body have
// shortened it. Keep one bit per seat so a pellet fan never stacks impulses.
function checkPasses(r,stop,victim){
  const marked=r.volley||r;
  for(let i=0;i<squad.length;i++){
    const a=squad[i];
    if(i&&!a.human||!a.hp||a.active===false||a===r.source||a===victim||
      a.passAfter>score||a.safeUntil>score||marked.near&(1<<i))continue;
    const ox=a.x+(a.peekX||0)-r.x,oz=a.z+(a.peekZ||0)-r.z,oy=headHeight(a)-.083-r.y;
    const t=ox*r.dx+oz*r.dz+oy*r.dy;
    if(t<0||t>=stop)continue;
    const x=r.dx*t-ox,z=r.dz*t-oz,y=r.dy*t-oy;
    const miss=x*x+z*z+y*y*1.61;
    if(miss>1.47)continue;
    const amount=1-Math.sqrt(miss)*.68;
    const offset=x*Math.cos(a.yaw)-z*Math.sin(a.yaw);
    const side=clamp(offset*2.72,-1,1);
    marked.near|=1<<i;a.passAfter=score+.092;
    if(!i)passingShot(side,amount);
    else if(lan.live)lan.doAction(6,i,Math.round(side*100)/100,Math.round(amount*100)/100);
  }
}
// Fly one round as far as the next solid thing, body or the end of its tick.
function fly(r,length){
  const {source,x,y,z,dx,dy,dz}=r,playerShot=source===player||source.human;
  // Includes the rendered stair treads, decks and damaged ceilings.
  let stop=plan.shot(x,y,z,dx,dy,dz,length,false,shotFace);
  let victim=null,head=false,legs=false,bone;
  const flat=dx*dx+dz*dz;
  for(let i=-1;i<actors.length&&stop>0;i++){
    const a=i===-1?player:actors[i];
    if(a===source||!a.hp||a.active===false||a.safeUntil>score||onApproach(a))continue;
    if(source===player&&a!==player&&overlapsCamera(a))continue;
    if(!playerShot&&(a.kind==='hostage'||source.kind==='enemy'&&a.kind==='enemy'))continue;
    if(a!==player&&(!a.human||isVersus())){
      // Cull against the whole travel segment, allowing for an extended
      // arm or a trailing boot at either end of a step.
      const ox=a.x-x,oz=a.z-z,t=clamp((ox*dx+oz*dz)/(flat||1),0,stop);
      if((ox-dx*t)**2+(oz-dz*t)**2>1.1**2)continue;
      const hit=a.model?.intersect?.(a,r,stop);
      if(hit){
        if(hit.distance<stop){victim=a;stop=hit.distance;head=hit.head;legs=hit.legs;bone=hit.bone}
        continue;
      }
    }
    // Operator lean and the deterministic proxy for unposed actors.
    const shoulder=a===player||a.human?clamp((y-a.y-.36)*.96,0,.86):0;
    const ox=a.x-x+(a.peekX||0)*shoulder,oz=a.z-z+(a.peekZ||0)*shoulder;
    if(Math.abs(ox)>stop+.48||Math.abs(oz)>stop+.48)continue;
    const h=headHeight(a),lean=a===player||a.human?0:a.kind==='hostage'?(a.bound?.145:.07):.115+.045*a.aim+.066*a.walk;
    const hx=ox+(a.peekX||0)*(1-shoulder)-Math.sin(a.yaw)*lean;
    const hz=oz+(a.peekZ||0)*(1-shoulder)-Math.cos(a.yaw)*lean,hy=h-y;
    const tHead=hx*dx+hy*dy+hz*dz;
    const disc=.154**2-(hx*hx+hy*hy+hz*hz-tHead*tHead);
    if(disc>=0&&tHead>-.14){
      const entry=Math.max(0,tHead-Math.sqrt(disc));
      if(entry<stop){victim=a;stop=entry;head=true;legs=false;bone=null;continue}
    }
    const t=(ox*dx+oz*dz)/flat;
    if(t<-.27||t>stop+.31)continue;
    const height=y+dy*t,high=height>h-.73;
    const gap=(ox-dx*t)**2+(oz-dz*t)**2;
    const chord=((high?.263:.19)**2-gap)/flat;
    if(chord>=0){
      const root=Math.sqrt(chord);
      const a0=((a.y||0)-y)/(dy||1e-12),a1=(h-.095-y)/(dy||1e-12);
      const entry=Math.max(0,t-root,Math.min(a0,a1)),last=Math.min(stop,t+root,Math.max(a0,a1));
      if(entry<stop&&entry<=last){victim=a;stop=entry;head=false;legs=!high;bone=null}
    }
  }
  if(!r.arrow)checkPasses(r,stop,victim);
  composure.crack(r,stop);
  breakables.hit(r,stop);suppression.hit(r,stop);
  r.x+=dx*stop;r.y+=dy*stop;r.z+=dz*stop;r.life-=stop;
  const life=r.life,flown=56-life;
  if(victim||stop<length){
    r.life=0;
    if(victim){
      if(r.arrow){
        r.joint=bone||(head?'Head':'Spine02');
        arrows.contact(source,victim,r.joint,r.x,r.y,r.z,dx,dy,dz);
      }
      if(r.volley)collectPellet(r,victim,head,legs);
      else applyHit(r,victim,head,r.damage*(head?(playerShot?2.74:1.48):legs?.62:1)*savage(source,flown),flown);
    }else if(r.arrow){
      const through=emerge(r,life);
      if(!through)hearMotion(r,5);
      return stop+through;
    }
    else{
      impact(r.x,r.y,r.z,false,true,dx,dy,dz,shotFace);
      if(theatre===DISTRICT)weather.disturb(r.x,r.y,r.z);
      if(lan.live)lan.doAction(2,r.x,r.y,r.z,0,dx,dy,dz);
      return stop+emerge(r,life);
    }
  }
  return stop;
}
// Thin walls, doors, computers and lamps slow a round down. If it has enough
// left it comes out of the other side with a hole and a puff of its own.
const farFace={kind:null,normal:new THREE.Vector3()};
function emerge(r,life){
  const {dx,dy,dz}=r,way=plan.pierce(r.x,r.y,r.z,dx,dy,dz,r.power);
  if(!way)return 0;
  const through=way.through;
  breakables.hit(r,through);
  r.damage*=1-.55*way.cost/r.power;r.power-=way.cost;
  r.x+=dx*through;r.y+=dy*through;r.z+=dz*through;
  r.life=Math.max(0,life-through);
  // A sheet has no far side to leave a mark on.
  if(through<.006||r.arrow)return through;
  farFace.kind=way.kind;farFace.prop=way.prop;farFace.offset=way.offset;farFace.normal.copy(way.normal);
  // The way in has already pushed the door. Do not push it back.
  const back=way.kind?-1:-.02;
  impact(r.x,r.y,r.z,false,true,dx*back,dy*back,dz*back,farFace);
  if(theatre===DISTRICT)weather.disturb(r.x,r.y,r.z);
  if(lan.live)lan.doAction(2,r.x,r.y,r.z,0,-dx,-dy,-dz);
  return through;
}
function advanceRounds(dt){
  shellContacts.length=0;
  for(const r of rounds){
    if(r.life<=0)continue;
    // One leg to the first thing it meets, and another for each thin wall
    // or piece of furniture it comes out of within the same tick.
    let left=Math.min(r.life,dt*r.speed);
    for(let leg=0;leg<9&&left>0&&r.life>0;leg++){
      left-=fly(r,left);
      if(!matchRunning())return;
    }
    r.dy-=9.81*dt/r.speed;
  }
  for(let i=0;i<shellContacts.length&&matchRunning();i++){
    const hit=shellContacts[i];
    applyHit(hit.round,hit.victim,hit.head,hit.damage,hit.distance);
  }
}
// Within a few metres a round has everything it left the barrel with, and
// in the trenches there is nothing further away than that.
const savage=(source,d)=>isAshline()?1+(source===player||source.human?.62:.34)*(1-smoothStep(d,3.5,11)):1;
function applyHit(r,victim,head,damage,range=20){
  if(victim.hp<=0)return;
  const {source,x,y,z,dx,dy,dz,volley}=r;
  if(source!==victim&&!isVersus()&&source.kind!=='enemy'&&(victim===player||victim.kind==='ally'))lan.hitMessage(source,victim);
  const credit=source!==victim&&!volley?.credited;
  if(isVersus()||victim.kind==='enemy'){
    if(source===player&&credit)hits++;
    if(volley)volley.credited=true;
  }
  victim.headHit=head;victim.strikeX=x;victim.strikeZ=z;victim.strikeY=y-(victim.y||0);
  wound(victim,damage,source,credit,r.blast);
  const force=isAshline()?.3+(1-smoothStep(range,2,10))*(victim.hp?.42:.95)+(head&&!victim.hp?.4:0):0;
  if(victim!==player)impact(x,y,z,true,false,dx,dy,dz,undefined,force);
  if(lan.live){
    const forceQ=Math.round(force*100)/100;
    if(r.arrow)lan.doAction(2,x,y,z,1,dx,dy,dz,forceQ,lan.slot(source),lan.slot(victim),r.joint);
    else lan.doAction(2,x,y,z,1,dx,dy,dz,forceQ);
  }
}
// The other end of the rifle. It lands an eighth of a second after the key
// and reaches as far as a straight arm.
function swing(p){
  p.strikeAt=score;p.struck=false;p.cooldown=Math.max(p.cooldown,.41);p.inspect=-1;
  strapSound(1.15,.1);
}
function swingStep(p){
  if(score-p.strikeAt<.112)return;
  p.struck=true;
  const victim=withinArm(p,1.92);
  if(lan.guest)lan.struck(0,victim);else bash(p,victim);
}
// One arm's length in front of the shoulders, and nothing in the way.
function withinArm(a,range,arc=.86){
  let victim=null;
  for(let i=-1;i<actors.length;i++){
    const b=i<0?player:actors[i];
    if(b===a||!(b.hp>0)||b.active===false||b.safeUntil>score||b.kind==='hostage'||!isVersus()&&b.kind!=='enemy')continue;
    const d=dist(a,b);
    if(d>=range||Math.abs((b.y||0)-(a.y||0))>1||d>.6&&Math.abs(wrap(angle(a,b)-a.yaw))>arc||!plan.sees(a,b,(a.y||0)+1.36,chest(b)))continue;
    range=d;victim=b;
  }
  return victim;
}
function bash(a,victim=withinArm(a,1.92)){
  const yaw=victim?angle(a,victim):a.yaw,dx=-Math.sin(yaw),dz=-Math.cos(yaw);
  if(victim){
    const y=1.5-.3*victim.crouch;
    Object.assign(victim,{headHit:false,strikeX:victim.x-.17*dx,strikeZ:victim.z-.17*dz,strikeY:y});
    if(a===player){hits++;shots++}
    a.safeUntil=0;
    clubSound(victim);if(lan.live)lan.cue(victim,'club');
    wound(victim,isVersus()?64:140,a);
    if(victim!==player)impact(victim.strikeX,y+(victim.y||0),victim.strikeZ,true,false,dx,.12,dz,undefined,isAshline()?1.15:.4);
    if(lan.live)lan.doAction(2,victim.strikeX,y+(victim.y||0),victim.strikeZ,1,dx,.12,dz,1.15);
  }
  if(a===player){
    const hit=victim||plan.shot(a.x,a.y+1.3,a.z,dx,0,dz,1.15)<1.15;
    a.pitchV=clamp(a.pitchV-(hit?1.5:.5),-2.5,3.4);a.rollV=clamp(a.rollV+(hit?-2.2:-.9),-4.5,4.5);
    if(hit&&!victim)boot(.8);
    hearMotion(a,hit?9:4);
  }
}
// The knife. Hold the button and the cuts follow one another: forehand,
// backhand, and one down from the shoulder. The other button is a thrust.
function bladeStep(p,dt,ready,firing){
  p.gore=Math.max(0,(p.gore||0)-dt*(p.inspect>=0?.12:.022));
  const since=score-p.cutAt,last=KNIFE.cuts[p.cutKind];
  if(p.cutDue){
    // Close the last step with him, and keep him in front of the point.
    const prey=p.prey?.hp>0?p.prey:null;
    if(prey){
      const turn=wrap(angle(p,prey)-p.yaw),d=dist(p,prey);
      if(Math.abs(turn)<.6)p.yaw+=turn*(1-Math.exp(-11*dt));
      if(p.ground&&!p.stair&&d>1.05){
        const v=Math.min(6.4,(d-1.05)/Math.max(.04,last.hit-since))/d;
        p.vx=(prey.x-p.x)*v;p.vz=(prey.z-p.z)*v;
      }
    }
    // The edge bites from the moment it gets there until it has gone by.
    if(since>=last.hit-.02){
      const victim=withinArm(p,last.reach,last.arc);
      if(victim||since>=last.hit+KNIFE.bite){
        p.cutDue=false;
        if(lan.guest)lan.struck(1+p.cutKind,victim);
        carve(p,p.cutKind,victim);
      }
    }
  }
  const thrust=rightDown||wasPressed('strike');
  if(!ready||!thrust&&!firing||since<last.next)return;
  p.cutKind=thrust?3:since<.95&&p.cutKind<2?p.cutKind+1:0;
  p.cutAt=score;p.cutDue=true;p.inspect=-1;p.cooldown=Math.max(p.cooldown,.3);
  p.safeUntil=0;
  knifeSwing(p,p.cutKind);
  // Step into it when there is somebody to reach.
  p.prey=withinArm(p,KNIFE.cuts[p.cutKind].lunge-.6*p.crouch,.5);
  const lean=[[-.35,-1.7,.9],[-.3,1.9,-.9],[-1.2,-.9,.7],[-.7,.4,-.3]][p.cutKind];
  p.pitchV=clamp(p.pitchV+lean[0],-2.5,3.4);p.rollV=clamp(p.rollV+lean[1],-4.5,4.5);
}
// Nobody turns round in time for a blade in the back.
const blindside=(a,b)=>Math.abs(wrap(angle(b,a)-b.yaw))>1.92||b.kind==='enemy'&&!b.target&&!b.alert&&!b.remember;
function carve(a,kind,victim=withinArm(a,KNIFE.cuts[kind].reach,KNIFE.cuts[kind].arc)){
  const cut=KNIFE.cuts[kind],own=a===player,watch=lan.guest;
  const yaw=victim?angle(a,victim):a.yaw,dx=-Math.sin(yaw),dz=-Math.cos(yaw);
  const across=[.8,-.8,.25,0][kind],tx=dx+across*dz,tz=dz-across*dx,l=1/Math.hypot(tx,tz);
  if(victim){
    const silent=blindside(a,victim),y=(kind===3?1.24:1.47)-.3*victim.crouch,h=y+(victim.y||0);
    if(own){a.gore=1;a.pitchV=clamp(a.pitchV-.9,-2.5,3.4);a.rollV=clamp(a.rollV+(kind===1?1.6:-1.6),-4.5,4.5)}
    // The host decides what it does. Everybody hears and sees it at once.
    if(!watch){
      Object.assign(victim,{headHit:false,strikeX:victim.x-.17*dx,strikeZ:victim.z-.17*dz,strikeY:y});
      if(own){hits++;shots++}
      a.safeUntil=0;a.gore=1;
      knifeWound(victim,silent);if(lan.live)lan.cue(victim,silent?'stab':'cut');
      wound(victim,silent?240:cut.damage[+isVersus()],a);
      if(victim!==player)impact(victim.strikeX,h,victim.strikeZ,true,false,tx*l,kind===2?-.4:.1,tz*l,undefined,isAshline()?1.2:.55);
      if(lan.live)lan.doAction(2,victim.strikeX,h,victim.strikeZ,1,tx*l,.1,tz*l,1.2);
      if(!silent)hearMotion(a,6);
    }
  }else if(own){
    // Stone turns the edge. The hand feels it before the ear does.
    const reach=1.12,y=a.y+1.36-.48*a.crouch,f=plan.shot(a.x,y,a.z,dx,Math.tan(a.pitch)*.6,dz,reach);
    if(f<reach){
      a.pitchV=clamp(a.pitchV-1.1,-2.5,3.4);a.rollV=clamp(a.rollV+(kind===1?-1.7:1.7),-4.5,4.5);
      knifeScrape();impact(a.x+dx*(f-.02),y,a.z+dz*(f-.02),false,false,dx,0,dz);hearMotion(a,7);
    }
  }
}
// What reaches the glass of the person standing in front of a wound.
function bloodied(a,source){
  if(!isAshline()||a===player)return;
  if(source!==player)return;
  const d=dist(a,source),lethal=!a.hp;
  if(d<3.1)lens.blood.value=Math.min(1,lens.blood.value+(lethal?.62:.2)*(1-.27*d));
}
// Short, high-frequency shoulder impulse and slower, partially persistent
// climb. The camera and the bore share the same angular state on every shot.
function recoilStep(p,dt){
  p.recoilSpeed-=dt*(p.recoil*640+p.recoilSpeed*36);
  p.recoil+=p.recoilSpeed*dt;
  p.driftSpeed-=dt*(p.drift*476+p.driftSpeed*30);
  p.drift+=p.driftSpeed*dt;
  p.rollKick=damp(p.rollKick,0,17,dt);p.kick=damp(p.kick,0,13,dt);
  p.bloom=damp(p.bloom,0,4.8,dt);p.hit=damp(p.hit,0,4,dt);p.shock=damp(p.shock,0,9,dt);
  if(score-p.shotAt>.24)p.chain=0;
}
function shoot(){
  const p=player,pistol=p.weapon===1,spec=activeSpec(p);
  p.safeUntil=0;
  p.mag--;shots++;p.cooldown=spec.interval;
  cameraPose(p);
  if(coast.flying())coast.sight(p);
  muzzleDir.set(0,0,-1).applyQuaternion(camera.quaternion);
  const {x,y,z}=camera.position;
  const spread=mix((.009+.022*p.walk)*spec.hip,(.00086+.0031*p.walk)*spec.precision,p.ads)*(1-.23*p.crouch)+p.bloom*.005+(p.ground?0:.038);
  const r=Math.sqrt(random())*spread,theta=random()*Math.PI*2;
  const dx=muzzleDir.x+r*Math.cos(theta)*Math.cos(p.yaw);
  const dy=muzzleDir.y+r*Math.sin(theta);
  const dz=muzzleDir.z-r*Math.cos(theta)*Math.sin(p.yaw);
  // Project from just below the lens and converge on the sight downrange.
  const offset=mix(pistol?.079:.128,pistol?0:.009,p.ads),drop=mix(pistol?.115:.153,pistol?.015:.07,p.ads);
  const bx=x+offset*Math.cos(p.yaw),bz=z-offset*Math.sin(p.yaw);
  const sight=plan.shot(x,y,z,dx,dy,dz,56),aim=clamp(sight,2.2,24);
  const tx=dx+(x-bx)/aim,ty=dy+drop/aim,tz=dz+(z-bz)/aim,long=Math.hypot(tx,ty,tz);
  // Beside a door frame or behind a sill the barrel can sit in the wall
  // while the lens looks past it. A gap the operator can see through is a
  // gap to shoot through, so the round then takes the line of sight.
  const caught=plan.shot(bx,y-drop,bz,tx/long,ty/long,tz/long,56)<sight-.1;
  // Whatever the round comes out of, it carries on down the middle of the
  // picture instead of crossing over behind the wall.
  const round=caught||plan.yields(x,y,z,dx,dy,dz,spec.pierce)?launchKit(p,x,y,z,dx,dy,dz,spec):launchKit(p,bx,y-drop,bz,tx,ty,tz,spec);
  if(lan.live)lan.shot(p,round);
  rifle.fire(p.weapon,p.primary,p.secondary);discharge(p);fireLight(p);hearShot(p);
  const stability=(1-.24*p.crouch)*(1-.24*p.ads)*(p.ground?1:1.38);
  const strength=(.95+.15*random()+.048*Math.min(6,p.chain))*stability*spec.impulse;
  const lateral=(random()-.48)*1.9+.34*Math.sin(p.chain*1.37);
  p.recoilSpeed+=strength*(pistol?1.38:1.64);
  p.recoil+=.018*strength;
  p.driftSpeed+=lateral*.6*strength;
  p.rollKick+=strength*(.012*lateral+(pistol?.018:.009));
  p.kick=1;p.bloom=Math.min(1,p.bloom+.47);
  p.pitch=Math.min(1.37,p.pitch+(.011+.0018*Math.min(5,p.chain))*strength);
  p.yaw+=lateral*.0076*strength;p.chain++;p.shotAt=score;
}
function botShot(a,b){
  a.shotAt=score;
  const enemy=a.kind==='enemy',d=dist(a,b),type=enemy&&!atSea()?a.variant:0;
  const rival=isVersus()?activeSpec(a):null;
  const damage=rival?rival.damage:enemy?[19,13,32,21][type]:33;
  if(!a.burst)a.burst=type===2||rival&&!rival.auto?1:type===3?6:2+(random()*3|0);
  a.burst--;
  a.cooldown=a.burst?[.122,.088,.85,.112][type]:(type===2?1.18:.65)+random()*.68;
  if(rival){
    const delay=a.burst?.017:.22+random()*.51;
    a.cooldown=rival.interval+delay*(a.duelSkill?.recovery??1);
  }
  if(--a.rounds<=0){a.reload=0;a.burst=0}
  if(lan.observing(a))rifle.fire(a.weapon,a.primary,a.secondary);else a.model.fire();
  discharge(a);fireLight(a);
  const concentration=(enemy?1.04+level*.06:1.21)+Math.min(.35,a.sight*.126);
  const [wide,loose]=instinct.hurry(a,b),error=a.duelSkill?.error??1;
  const cone=(.37+.034*d+.17*a.walk+.056*a.burst)*(1+.26*(b.sprint||0))*loose/concentration*error;
  // The burst has a middle of its own, and each round leaves it a little.
  // Theirs go through furniture and doors, but a wall is safe from them.
  const pellets=type===2?6:1,theta=random()*6.283,off=Math.sqrt(random())*cone*.62;
  const x=a.x+(a.peekX||0),z=a.z+(a.peekZ||0);
  const dx=b.x-x,dz=b.z-z,flat=Math.max(.05,d),y=1.42-.32*a.crouch;
  for(let i=0;i<pellets;i++){
    const spread=wide*error+a.driftX*loose/concentration+off*Math.cos(theta)+(i?(random()-.5)*d*.095:0);
    const tx=b.x+(b.peekX||0)*.81+spread*dz/flat,tz=b.z+(b.peekZ||0)*.81-spread*dx/flat;
    const ty=chest(b)+(a.driftY/concentration+off*Math.sin(theta))+a.climb*d+(i?(random()-.5)*d*.085:0);
    const round=rival?launchKit(a,x,y,z,tx-x,ty-y,tz-z,rival,.15):
      launch(a,x,y,z,tx-x,ty-y,tz-z,[676,432,360,730][type],pellets===1?damage:damage*.31,type===2?.1:.15);
    if(!i){tracer(a,round);if(lan.live)lan.shot(a,round)}
  }
  a.climb=Math.min(.05,a.climb+(type===2&&enemy?.02:.0085));
}
function startFall(p){
  p.draw=0;p.heldAt=-1;
  downTime=0;deathAudio(0);
  const side=Math.sin(p.attackYaw-p.yaw)>.05?1:-1;
  const dx=Math.sin(p.attackYaw)*.33+Math.cos(p.yaw)*side*.22,dz=Math.cos(p.attackYaw)*.33-Math.sin(p.yaw)*side*.22;
  const allowance=plan.trace(p.x,p.y+.32,p.z,dx,0,dz,1,.17);
  const ground=p.stair||coast.flying()?p.y:plan.support(p.x,p.z,p.y+.025,.245);
  // Preserve the current lean and aim on the first frame. On impact the
  // operator folds back over the hips before the lens reaches the floor.
  deathPose={side,dx:dx*allowance,dz:dz*allowance,height:camera.position.y,ground,
    x:camera.position.x,z:camera.position.z,yaw:camera.rotation.y,pitch:camera.rotation.x,roll:camera.rotation.z};
  p.inspect=-1;p.reload=-1;p.heal=0;hold=0;task=null;
  $('hud').style.visibility='hidden';
  releaseButtons();
}
function fallCamera(){
  const t=downTime,d=deathPose;
  const sway=smoothStep(t,0,.68),drop=clamp((t-.06)/.62,0,1),after=Math.max(0,t-.68);
  if(coast.flying()){
    d.x=player.x;d.z=player.z;
    d.height+=player.y-d.ground;d.ground=player.y;
  }
  const bounce=Math.sin(after*25)*Math.exp(-after*10);
  const tuck=smoothStep(t,0,.38);
  camera.position.set(mix(d.x,player.x,tuck)+d.dx*sway,mix(d.height,d.ground+.147,drop*drop)+.129*bounce,
    mix(d.z,player.z,tuck)+d.dz*sway);
  camera.rotation.set(mix(d.pitch,-.069,sway)+.134*Math.sin(t*10)*Math.exp(-t*3)-.127*Math.sin(drop*Math.PI)+.071*bounce,
     d.yaw-.46*sway*d.side,d.roll*(1-sway)+d.side*(1.47*sway-.21*bounce+.043*smoothStep(t,.68,1.2)),'YXZ');
  return smoothStep(t,.79,1.68);
}
