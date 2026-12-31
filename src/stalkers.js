// Alone in the trenches at night. Nobody holds a post and nothing marks
// where they are. One stands in a hole in the wall until someone walks past
// it, one follows the boots, and one lets himself be seen at the end of a
// sap and is gone. One of the dead is not dead, one stands with his back to
// a lantern until it goes out, and one comes over the edge from above. All of
// them finish it at arm's length.
const stalkers=(()=>{
  const total=12,pack=5,reachOf=1.68;
  const pace=[3.9,4.4,3.95,3.5],health=[86,74,86,106];
  let left=0,due=0,quiet=0,place,face,relight=[],fell=0;
  const alive=a=>a.hp>0&&a.active!==false;
  const prey=()=>squad.filter(b=>alive(b)&&(b===player||b.human));
  function closest(p,list=prey()){
    let best=null,range=Infinity;
    for(const b of list){const d=dist(p,b);if(d<range){range=d;best=b}}
    return best;
  }
  function walk(a,b,limit){
    if(dist(a,b)>limit)return Infinity;
    let sum=0,at=a;
    for(const w of plan.route(a,b)){sum+=dist(at,w);at=w}
    return at===a?Infinity:sum;
  }
  // Close behind each blanket as well as wherever the map lets people start.
  const places=()=>battle.spawns.concat(map.floors[0].ambush||[]);
  const seen=p=>prey().some(b=>plan.sees(b,p,headHeight(b),1.35));
  // A place out of everyone's sight, between two distances from the prey
  // and not already somebody else's.
  function shelter(lo,hi,self){
    let best=null,mark=-Infinity;
    const hunted=prey();
    for(const p of places()){
      const d=Math.min(...hunted.map(b=>dist(b,p)));
      if(d<lo||d>hi||foes.some(f=>f!==self&&alive(f)&&(dist(f,p)<2.4||f.stalk?.goal===p))||seen(p))continue;
      const score=random()*7-(hi<20?.55*(d-lo):0)-(self?.3*dist(self,p):0);
      if(score>mark){mark=score;best=p}
    }
    return best;
  }
  function begin(prepare,heading){
    place=prepare;face=heading;relight=[];fell=score+26;
    // The first ones wait well inside, so the way in is walked in silence.
    remaining=left=total;quiet=-9;due=score+11;
    for(let i=0;i<4;i++)arrive(15+2.5*i);
  }
  function arrive(range){
    const free=foes.filter(f=>!alive(f)&&(!f.active||f.death>=.93));
    const a=free[random()*free.length|0],p=a&&shelter(range,60);
    if(!p)return false;
    settle(a,p,face(p,closest(p)||player));
    // Some of them have already lain down among the others.
    if(!one('feign')&&random()<.27)lie(a,p);
    else if(!one('omen')&&random()<.3)stand(a);
    return true;
  }
  const one=state=>foes.some(f=>alive(f)&&f.stalk?.state===state);
  function settle(a,p,yaw){
    place(a,p,yaw,health[a.variant]);
    a.primary=0;a.rounds=a.variant===2?5:24;a.cooldown=.4;
    // Two in three come in with nothing but their hands and the rifle's
    // weight. The rest fire from the hip while they close.
    a.stalk={state:'wait',goal:p,reach:2.3+1.5*random(),until:score+12+17*random(),
      since:score,seen:-9,blade:a.variant!==2&&random()<.8};
    left--;
  }
  // On his back in the mud, with room for the length of him.
  function lie(a,p){
    for(let i=0,yaw=random()*6.28;i<8;i++,yaw+=.785){
      const dx=Math.sin(yaw),dz=Math.cos(yaw);
      if(plan.trace(p.x,.25,p.z,dx,0,dz,2.1)<2.05||plan.trace(p.x,.25,p.z,-dx,0,-dz,.6)<.55)continue;
      Object.assign(a,{yaw,death:1,bled:true,impactX:dx,impactZ:dz});
      Object.assign(a.stalk,{state:'feign',blade:true,near:99,stare:0});
      rememberPose(a);a.model.resetPose(a);
      return true;
    }
    return false;
  }
  // Boots beside his hand, or the back of a head. Looking at him for long
  // enough does it too.
  function feign(a,dt){
    const s=a.stalk,b=closest(a);
    a.time=score;
    if(!b)return;
    const d=dist(a,b);
    // With hardly anyone left he stops waiting to be found.
    if(remaining<4&&score-s.since>30&&!seen(a)){
      Object.assign(a,{death:0,bled:false});a.model.resetPose(a);
      Object.assign(s,{state:'wait',until:score,reach:2.6});return;
    }
    if(d>4&&a.hit<.2)return;
    const near=a.hit>.2||plan.sees(b,a,headHeight(b),.5);
    if(!near)return;
    s.near=Math.min(s.near,d);
    const away=Math.abs(wrap(angle(b,a)-b.yaw));
    s.stare=away<.35&&d<2.7?s.stare+dt:Math.max(0,s.stare-dt);
    if(a.hit>.2||d<.8||s.near<2.3&&d>s.near+.3&&away>.9||s.stare>2.6)rise(a,b);
  }
  function rise(a,b){
    a.death=0;a.riseTime=getUp;a.crouch=.95;a.hit=0;a.bled=false;a.aim=1;
    a.model.resetPose(a);
    show(a,'rise');
    burst(a);
    a.last={x:b.x,z:b.z};a.remember=3;a.lungeAt=score-.55;
  }
  function rising(a,dt){
    const b=closest(a);
    a.time=score;a.crouch=damp(a.crouch,.1,5,dt);
    if(b)a.yaw+=clamp(wrap(angle(a,b)-a.yaw),-8.5*dt,8.5*dt);
  }
  // Under a lantern, facing the wall, and in no hurry.
  function stand(a){
    let best=null,mark=-Infinity;
    const hunted=prey();
    map.floors[0].lamps.forEach((l,i)=>{
      if(l.want!==1)return;
      const [x,,z]=l.at;
      for(let k=0;k<8;k++){
        const p={x:x+.95*Math.cos(k*.785),z:z+.95*Math.sin(k*.785)};
        const d=Math.min(...hunted.map(b=>dist(b,p)));
        if(d<7||d>26||!plan.fits(p.x,p.z,0,.3,1.7)||!plan.sees(p,{x,z},1.4,1.5)||seen(p))continue;
        // The further he can be seen from, the better he has chosen.
        let view=0;
        for(let j=0;j<16;j++)for(const r of [4.2,5.6,7.5]){
          const q={x:p.x+r*Math.cos(j*.3927),z:p.z+r*Math.sin(j*.3927)};
          if(plan.fits(q.x,q.z,0,.25,1.7)&&plan.sees(q,p,1.45,1.4))view+=r;
        }
        if(!view)continue;
        const score=Math.min(view,22)*.3+random()*5-.2*d;
        if(score>mark){mark=score;best={p,i,x,z}}
      }
    });
    if(!best)return false;
    Object.assign(a,{x:best.p.x,z:best.p.z,yaw:angle(best.p,best)});
    Object.assign(a.stalk,{state:'omen',lamp:best.i,goal:best.p,yaw:a.yaw,shown:0,until:score+70});
    a.ready=0;rememberPose(a);a.model.resetPose(a);
    return true;
  }
  function douse(index,want){
    frights.gutter(index,want);
    if(lan.live)lan.oil(index,want);
  }
  function omen(a,dt){
    const s=a.stalk,b=closest(a);
    a.time=score;a.walk=damp(a.walk,0,10,dt);a.aim=damp(a.aim,0,9,dt);
    if(!b)return;
    const d=dist(a,b);
    if(s.dark){
      if(score<s.dark)return;
      // Either he is a good deal closer now, or he was never there.
      const lamp=s.lamp;
      if(s.gone&&!seen(a)){
        const p=shelter(4.5,15,a);
        if(p){
          Object.assign(a,{x:p.x,z:p.z,yaw:face(p,b)});rememberPose(a);a.model.resetPose(a);
          Object.assign(s,{state:'wait',goal:p,until:score+4+6*random(),dark:0});
          douse(lamp,1);return;
        }
      }
      relight.push({lamp,at:score+22+10*random()});
      return burst(a);
    }
    if(a.hit>.2||d<3.2&&walk(a,b,6)<4.4){douse(s.lamp,0);relight.push({lamp:s.lamp,at:score+20});return burst(a)}
    if(score>s.until){s.state='wait';s.until=score;return}
    const watched=plan.sees(b,a,headHeight(b),1.4)&&Math.abs(wrap(angle(b,a)-b.yaw))<.62;
    s.shown=watched?s.shown+dt:Math.max(0,s.shown-.5*dt);
    // His head comes round first.
    if(s.shown>.7)a.yaw+=clamp(wrap(angle(a,b)-a.yaw),-1.5*dt,1.5*dt);
    if(s.shown<1.5)return;
    s.gone=random()<.38;s.dark=score+(s.gone?.75:.3);quiet=0;
    douse(s.lamp,0);
  }
  // Somewhere just behind them with nothing overhead. He goes over the edge
  // of the bank and lands in the trench.
  function above(){
    const free=foes.filter(f=>!alive(f)&&(!f.active||f.death>=.93));
    const b=prey().find(p=>!map.floors[0].under(p.x,p.z)&&!(p.y>.4));
    if(!free.length||!b)return false;
    let best=null,mark=-Infinity;
    for(let k=0;k<16;k++)for(const r of [2.3,3.1]){
      const p={x:b.x+r*Math.cos(k*.3927),z:b.z+r*Math.sin(k*.3927)};
      if(map.floors[0].under(p.x,p.z)||!plan.fits(p.x,p.z,0,.3,1.7)||walk(p,b,4)>4.6||foes.some(f=>alive(f)&&dist(f,p)<1.6))continue;
      if(plan.trace(p.x,1,p.z,0,1,0,3)<2.9)continue;
      for(let j=0;j<8;j++){
        const dx=Math.cos(j*.785),dz=Math.sin(j*.785),w=plan.trace(p.x,1.2,p.z,dx,0,dz,1.5);
        if(w>1.3)continue;
        const from={x:p.x+dx*(w+.5),z:p.z+dz*(w+.5)};
        if(plan.trace(p.x,3.3,p.z,dx,0,dz,w+.7)<w+.65)continue;
        const score=Math.abs(wrap(angle(b,p)-b.yaw))+random()*1.6-.3*w;
        if(score>mark){mark=score;best={p,from}}
      }
    }
    if(!best)return false;
    const a=free[random()*free.length|0],{p,from}=best;
    settle(a,from,angle(from,p));
    a.y=lip;a.previousY=lip;a.crouch=1;a.safeUntil=0;
    Object.assign(a.stalk,{state:'drop',from,to:p,t:0,goal:p});
    a.model.resetPose(a);show(a,'edge');quiet=0;
    return true;
  }
  const lip=2.76,crouched=.62,leap=.47,getUp=.46;
  function drop(a,dt){
    const s=a.stalk,t=s.t+=dt,u=clamp((t-crouched)/leap,0,1);
    a.time=score;a.walk=0;a.phase+=dt*4*(u>0);
    a.x=mix(s.from.x,s.to.x,u);a.z=mix(s.from.z,s.to.z,u);
    a.y=u?Math.max(0,lip+.42*Math.sin(Math.PI*Math.min(1,u*1.6))*(1-u)-lip*u*u):lip;
    a.crouch=u<.3?1:damp(a.crouch,.3,9,dt);
    const b=closest(a);
    if(b)a.yaw+=clamp(wrap(angle(a,b)-a.yaw),-7*dt,7*dt);
    if(u<1)return;
    a.y=0;a.crouch=.8;show(a,'land');burst(a);a.lungeAt=score-.7;
    if(b){a.last={x:b.x,z:b.z};a.remember=3}
  }
  // Those three move by their own rules. Returns true while they do.
  function apart(a,dt){
    const s=a.stalk;
    if(a.riseTime>0){a.riseTime-=dt;rising(a,dt);return true}
    if(s.state==='feign'){a.hit=damp(a.hit,0,3,dt);feign(a,dt);return true}
    if(s.state==='drop'){drop(a,dt);return a.y>0}
    if(s.state==='omen'){omen(a,dt);return a.stalk.state==='omen'}
    return false;
  }
  function show(a,kind){
    if(kind==='club')clubSound(a);
    else if(kind!=='lunge')frights.met(a,kind);
    if(lan.live)lan.cue(a,kind);
  }
  function move(a,p,speed){
    a.guard=a.low=false;a.lookYaw=null;a.pace=speed;
    a.path=dist(a,p)>.38?plan.route(a,p):[];
  }
  // Go somewhere nearer that cannot be seen from where they stand now.
  function follow(a,lo,hi,speed){
    const s=a.stalk,p=shelter(lo,hi,a);
    if(!p){s.until=score+3+3*random();return false}
    Object.assign(s,{state:'move',goal:p,speed,until:score+26});
    move(a,p,speed);
    return true;
  }
  function burst(a){
    const s=a.stalk;
    s.state='rush';s.since=s.seen=score;s.goal=null;
    a.guard=a.low=false;a.think=0;
    a.cooldown=Math.max(a.cooldown,.34+.16*random());
    quiet=0;
  }
  function think(a,b){
    const s=a.stalk,hunted=closest(a);
    a.think=.06+.05*random();a.ready=s.state==='rush'?1:.74;
    if(!hunted){a.guard=true;a.path.length=0;return}
    const d=dist(a,hunted);
    if(b){s.seen=score;quiet=0}
    if(s.state==='rush')return rush(a,hunted,d,b);
    // Close enough to hear breathing. Measure along the trench as well, so
    // nobody jumps at a sound on the far side of a bank.
    if(d<s.reach&&walk(a,hunted,5)<s.reach+1.1||a.hit>.25||b&&(d<7.4||!s.blade&&d<11))return burst(a);
    if(b){
      // Caught in the light at the far end of a sap. Slip out of it.
      if(s.state!=='move'||s.speed<2)if(!follow(a,3.6,12,2.6))return burst(a);
      return;
    }
    if(s.state==='move'){
      if(a.path.length&&score<s.until)return;
      Object.assign(s,{state:'wait',until:score+9+15*random(),reach:2.4+1.7*random()});
      s.yaw=face(a,hunted);
    }
    a.guard=true;a.path.length=0;a.pace=1.4;
    a.lookYaw=score<a.listenUntil?a.listenYaw:s.yaw??a.yaw;
    a.low=a.variant===3&&d>5;
    if(score>s.until)follow(a,4,13,1.15+.4*random());
  }
  function rush(a,b,d,visible){
    const s=a.stalk;
    if(visible)s.seen=score;
    a.last={x:b.x,z:b.z};a.remember=3;
    if(!s.brief&&score-s.seen>3.2&&score-s.since>3.2&&d>5&&follow(a,4,14,1.7))return;
    move(a,b,pace[a.variant]*(1-.55*a.hit));
    if(d<1.12)a.path.length=0;
    if(score-a.lungeAt>1.02&&d<reachOf&&a.hit<.72&&Math.abs(wrap(angle(a,b)-a.yaw))<.72&&plan.sees(a,b,1.36,chest(b))){
      a.lungeAt=score;a.landed=false;show(a,'lunge');
    }
  }
  // Runs every tick. Returns true while the weapon is busy as a club.
  function tick(a){
    const t=score-a.lungeAt;
    if(t>.86)return a.stalk.blade;
    if(!a.landed&&t>=.19){
      a.landed=true;
      const b=closest(a);
      if(b&&dist(a,b)<reachOf+.12&&Math.abs(wrap(angle(a,b)-a.yaw))<.85&&plan.sees(a,b,1.36,chest(b)))club(a,b);
    }
    return true;
  }
  function club(a,b){
    const yaw=angle(a,b);
    b.headHit=false;b.strikeX=b.x+.2*Math.sin(yaw);b.strikeZ=b.z+.2*Math.cos(yaw);b.strikeY=1.32;
    if(b===player){b.vx-=3.4*Math.sin(yaw);b.vz-=3.4*Math.cos(yaw)}
    show(b,'club');
    wound(b,a.variant===3?58:46,a);
  }
  function hear(source,range,shot){
    if(source.kind==='enemy')return;
    for(const a of foes){
      const s=a.stalk;
      if(!alive(a)||!s||s.state!=='wait'&&s.state!=='move'||score<a.listenAt)continue;
      const d=dist(a,source);
      if(d>(shot?range*1.2:range*1.15))continue;
      a.listenAt=score+(shot?2.6:.7);a.listenYaw=angle(a,source);a.listenUntil=score+1.6;
      if(shot){if(random()<.5)follow(a,3.8,11,1.9)}
      else{
        s.reach=Math.min(4.2,s.reach+.22);
      }
    }
  }
  // Never let it go quiet for long, but always let it go quiet first.
  function step(dt){
    if(score>=missionTime())return finish(false,'It got light. '+remaining+' of them were still out there.');
    if(!remaining)return finish(true,'All '+total+' of them are dead. You walked out.');
    quiet+=dt;
    relight=relight.filter(l=>score<l.at||(douse(l.lamp,1),false));
    const up=foes.filter(alive);
    // Over the top, when it has been quiet for a moment and never at once.
    if(left&&up.length<pack+1&&score>fell&&quiet>4&&quiet<15){fell=score+(above()?26+20*random():3)}
    if(left&&up.length<pack&&score>=due)due=score+(arrive(9)?9+9*random():1.2);
    if(quiet<(remaining<4?11:17))return;
    quiet=random()*5;
    const hunted=prey();
    up.filter(a=>a.stalk&&['wait','move'].includes(a.stalk.state))
      .sort((a,b)=>dist(a,closest(a,hunted)||a)-dist(b,closest(b,hunted)||b)).slice(0,2)
      .forEach((a,i)=>{if(i||!follow(a,3.6,8,1.5))follow(a,4,16,1.9)});
  }
  // The other modes on this map borrow the last part. A fighter who meets
  // someone at a corner goes for him instead of stopping to aim.
  function charge(a,b,d){
    // One at a time. Two of them would only get in each other's way.
    if(d>5.4||a.variant===3||a.reload>=0||foes.some(f=>f!==a&&alive(f)&&f.stalk?.state==='rush'&&dist(f,b)<8)||walk(a,b,6)>6.5)return false;
    a.stalk={state:'rush',since:score,seen:score,blade:a.variant===1&&random()<.5,brief:true};
    burst(a);
    return true;
  }
  function done(a){
    const s=a.stalk;
    return s.brief&&(score-s.seen>1.6||score-s.since>5);
  }
  return {total,begin,think,tick,hear,step,charge,done,apart,getUp,get reserve(){return left},
    // For the drills.
    stage(a,state,p,yaw=0){left++;settle(a,p,yaw);return state==='feign'?lie(a,p):state==='omen'?stand(a):true},above};
})();

// What a face at arm's length does to the person wearing the camera. Every
// browser works it out for its own operator, from what is on its screen.
const nerves=(()=>{
  let beat=0;
  function fright(p,k){
    const side=Math.sin(score*37)>0?1:-1;
    p.fear=1;p.jolt=Math.max(p.jolt||0,k);p.shock=Math.max(p.shock,.42*k);
    p.effort=Math.max(p.effort,.62+.3*k);
    p.pitchV=clamp(p.pitchV+.74*k,-2.5,3.4);p.rollV=clamp(p.rollV+2.5*k*side,-4.5,4.5);
    p.heave=Math.min(.124,p.heave+.034*k);
    startle(k);
  }
  function step(p,dt){
    p.jolt=damp(p.jolt||0,0,7,dt);
    if(!isAshline()||isVersus()){p.fear=0;return}
    let near=99;
    for(const a of foes){
      if(!(a.hp>0)||!a.active||a.death>0)continue;
      const d=dist(p,a);
      near=Math.min(near,d);
      if(d>6.2||Math.abs(wrap(angle(p,a)-p.yaw))>1.02||!plan.sees(p,a,headHeight(p),1.42))continue;
      if(score-a.glimpse>1.7)fright(p,clamp(1.16-.13*d,.34,1));
      a.glimpse=score;
    }
    const uneasy=(mode===ALONE?.16:0)+(afterDark.value?.52:.2)*(1-smoothStep(near,2.6,9));
    p.fear=damp(p.fear||0,uneasy,uneasy>(p.fear||0)?1.6:.34,dt);
  }
  // Seconds between beats, or nothing worth hearing.
  function pulse(now){
    const f=player.fear||0;
    if(f<.24||now<beat)return 0;
    beat=now+1.02-.55*f;
    return f;
  }
  return {step,pulse,fright};
})();
