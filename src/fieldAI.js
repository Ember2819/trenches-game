// The rifle still needs a direct sight line every time it fires. A footfall
// can turn a sentry and a loud burst can start a search, but neither reveals
// a moving target through an earth bank.
const fieldTactics=(()=>{
  const alive=a=>a.hp>0&&a.active!==false;
  function hear(source,range,shot){
    if(lan.guest)return;
    if(mode===ALONE)return stalkers.hear(source,range,shot);
    for(const a of isVersus()?allies:foes){
      if(a===source||!alive(a)||a.human||a.target||score<a.listenAt)continue;
      const d=dist(a,source);
      if(d>range||!plan.sees(a,source,1.43,(source.y||0)+(shot?1.25:.32))&&d>range*(shot?.58:.46))continue;
      a.listenAt=score+(shot?.88:.42);
      const k=Math.sin(score*2.71+a.i*23);
      a.listenUntil=score+(shot?2.4:1.22);
      a.listenYaw=angle(a,source)+k*.19;
      if(shot){
        a.last={x:source.x+k*.92,z:source.z+Math.cos(a.listenYaw)*1.2};
        a.alert=true;a.remember=3.8;
      }
    }
  }
  function pathTo(a,p,pace,period){
    const goal=plan.snap({x:p.x,z:p.z});
    a.guard=false;a.low=false;a.pace=pace;a.goal=goal;
    a.moveTime=period+random()*.32;
    a.path=dist(a,goal)>.38?plan.route(a,goal):[];
    if(!a.path.length)a.guard=true;
  }
  function hold(a,where,duck=false){
    a.guard=true;a.path.length=0;
    a.lookYaw=where?angle(a,where):a.yaw;
    a.low=duck;a.pace=1.65;
  }
  // A short lateral bound, limited to reachable ground. A fighter with a
  // magazine out seeks a blind angle. A ready one keeps a firing lane.
  function sidestep(a,b,cover){
    const dir=angle(a,b),dx=Math.cos(dir),dz=-Math.sin(dir);
    for(let j=0;j<6;j++){
      const side=(j%2?-1:1)*a.side*(1.9-.48*(j>>1)),back=cover?.76:0;
      const p={x:a.x+dx*side+Math.sin(dir)*back,z:a.z+dz*side+Math.cos(dir)*back};
      if(!plan.pass(p.x,p.z,.34)||!plan.clear(a,p,.29)||plan.sees(p,b,1.39,chest(b))===cover)continue;
      a.side*=-1;
      pathTo(a,p,cover?2.79:1.72,.95);
      return true;
    }
    return false;
  }
  function roam(a){
    // Choose a destination that isn't the one just left. Crossing the
    // midfield on alternate bounds gives bots a reason to meet each other.
    const dest=battle.spawns,cur=battle.sites;
    const point=random()<.56?cur[random()*cur.length|0]:dest[random()*dest.length|0];
    return dist(point,a)>3.8?point:dest[(a.i*3+Math.floor(score))%dest.length];
  }
  // Nobody wins by walking all night. Now and then stop short of a corner
  // that people use and let the next one come to you.
  function settle(a){
    if(score<a.nestAt||a.path.length||!a.goal||dist(a,a.goal)>.7)return false;
    a.nestAt=score+7+8*random();
    if(random()>.6)return false;
    let at=null,best=2.2;
    for(let i=0;i<4;i++){
      const p=battle.spawns[random()*battle.spawns.length|0],d=dist(a,p);
      if(d<3||d>15)continue;
      const c=instinct.corner(a,p),reach=Math.min(9,dist(a,c));
      if(reach>best&&plan.sees(a,c,1.42,1.3)){best=reach;at=c}
    }
    if(!at)return false;
    a.nest={x:at.x,z:at.z};a.nestUntil=score+1.6+3.2*random();
    hold(a,a.nest);a.ready=.9;
    return true;
  }
  function think(a,b){
    const free=isVersus(),holdout=mode===HOLDOUT||onPass(),post=battle.goal;
    const close=a.variant===2,anchor=a.variant===3;
    const hurry=free?3.32:holdout?2.55+.153*battle.stage:2.71;
    a.ready=b?.96:a.remember>0?.83:.52;
    a.lookYaw=null;
    if(a.delay>score){hold(a,post);return}
    if(a.knife){if(b||a.last)pathTo(a,b||a.last,3.5,.2);return}
    if(a.stalk){
      if(!stalkers.done(a))return stalkers.think(a,b);
      a.stalk=null;
    }
    // Round a corner there is no time to shoulder a rifle.
    if(b&&!free&&isAshline()&&random()<(close||a.variant===1?.4:.13)&&stalkers.charge(a,b,dist(a,b)))return;
    if(!free&&intercept.act(a,b,hold,pathTo))return;
    // Hurt badly enough to matter. Break contact once and stay down.
    if(!a.spent&&a.hp<40&&a.hit>.05&&b&&sidestep(a,b,true)){a.spent=true;a.backOff=score+2.6+2.4*random();return}
    if(mode===DEAD_DROP&&battle.drop.tactics(a,b,pathTo,hold,hurry))return;
    if(a.leanTo){hold(a,b||a.last);return}
    const from=a.moveTime<=.1&&instinct.shotFrom(a);
    if(from&&sidestep(a,from,true)){a.ready=.95;return}
    if(a.backOff>score&&!b){
      if(!a.path.length||a.moveTime<=0)hold(a,a.last,true);
      a.ready=.92;return;
    }
    if(b){
      a.wing=null;
      if(a.moveTime<=0&&a.press>.6&&sidestep(a,b,true))return;
      const d=dist(a,b),press=!free&&holdout&&dist(a,post)>radiusForRush(a);
      if(a.moveTime>.1&&a.path.length)return;
      // His magazine is out. Nobody polite waits for him to finish.
      if(!anchor&&a.moveTime<=0&&d>2.6&&d<11&&a.reload<0&&a.rounds>3&&a.press<.45&&instinct.soft(b)&&random()<(a.duelSkill?.push??(close||a.variant===1?.7:.4))){
        pathTo(a,a.last,hurry,.9);return;
      }
      if(instinct.marked(a,b)&&a.moveTime<=0&&!anchor&&sidestep(a,b,random()<.35)){a.markedFor=0;return}
      if(a.moveTime<=0&&(a.reload>=0||a.hit>.2)){
        if(sidestep(a,b,true))return;
      }
      if(press&&d>5&&!anchor){
        pathTo(a,post,hurry,.95);return;
      }
      if(a.moveTime<=0&&d>3.2&&!anchor&&random()<(a.duelSkill?.dodge??.55)&&sidestep(a,b,false))return;
      if(a.moveTime<=0&&close&&d>7.5&&a.reload<0){
        pathTo(a,a.last,hurry,1.12);return;
      }
      hold(a,b,!close&&plan.sees(a,b,1.1,chest(b))&&(anchor||a.hp<55||a.reload>=0));
      return;
    }
    if(a.listenUntil>score)a.lookYaw=a.listenYaw;
    if(a.path.length&&a.moveTime>0)return;
    if(a.wing){
      if(score<a.wing.until&&dist(a,a.wing)>.9){pathTo(a,a.wing,hurry*.92,2.4);a.remember=Math.max(a.remember,2.6);if(a.path.length)return}
      a.wing=null;
    }
    if(a.remember>0&&a.last&&score<a.holdAt){
      a.ready=.95;hold(a,instinct.corner(a,a.last),anchor||a.hp<45);return;
    }
    // The way he went is the way he is watching. Try another one first.
    if(a.remember>0&&a.last&&a.tried!==a.last){
      a.tried=a.last;
      if(random()<(free?.4:.55)){flank(a,a,a.last);if(a.wing)return}
    }
    if(a.remember>0&&a.last&&(free||!holdout&&dist(post,a.last)<10)){
      if(dist(a,a.last)>1.7){pathTo(a,a.last,hurry,1.35);return}
      a.remember=0;a.roamAt=0;
    }
    if(free){
      if(a.nestUntil>score){a.ready=.9;const listen=a.lookYaw;hold(a,a.nest);a.lookYaw=listen??a.lookYaw;return}
      if(!a.path.length||a.moveTime<=0){
        if(settle(a))return;
        pathTo(a,roam(a),hurry,4.8);
      }
      return;
    }
    const gap=dist(a,post),press=holdout||battle.phase>.01;
    if(gap<(press?2.22:3.55)&&plan.sees(a,post,1.19,1.14)){
      if(a.roamAt<=score){
        a.roamAt=score+1.8+random()*1.54;
        const from=battle.stage&&!holdout?battle.sites[battle.stage-1]:point(map.floors[0].spawn);
        a.scan=angle(a,from)+(random()-.5)*(holdout?4.3:1.48);
      }
      const listen=a.lookYaw;
      hold(a,null,anchor||a.reload>=0);a.lookYaw=listen??a.scan;
      return;
    }
    if(!press&&gap<8&&!close&&a.roamAt>score){
      hold(a,post,anchor);return;
    }
    const limit=press?1.48:2.97;
    const turn=a.i*2.4+.26*battle.stage;
    const p={x:post.x+Math.cos(turn)*limit,z:post.z+Math.sin(turn)*limit};
    const open=plan.pass(p.x,p.z,.37)&&plan.clear(p,post,.25);
    pathTo(a,open?p:post,hurry,2.84);
    a.roamAt=score+3.5;
  }
  // One man keeps him busy and another comes in from the side. The way round
  // has to be a real one, out of sight for its first leg and not much longer.
  function flank(a,by,b){
    if(a.intercept||a.variant===3||a.wing||mode===HOLDOUT&&battle.phase>.6)return;
    const yaw=angle(by,b),near=dist(a,b);
    let best=Infinity,at=null;
    for(let i=0;i<6;i++){
      const side=(i%2?-1:1)*a.side,out=3.4+1.5*(i>>1);
      const p=plan.snap({x:b.x+side*Math.cos(yaw)*out,z:b.z-side*Math.sin(yaw)*out});
      if(dist(p,b)<2.2||plan.sees(b,p,1.4,1.2))continue;
      let run=0,last=a;
      for(const w of plan.route(a,p)){run+=dist(last,w);last=w}
      if(last===a||run>near+9||run>=best)continue;
      best=run;at=p;
    }
    if(!at)return;
    a.wing={...at,until:score+best/1.5+2};a.moveTime=0;a.path.length=0;a.think=0;
  }
  function radiusForRush(a){return a.variant===1?2.1:3.52}
  return {hear,think,flank};
})();
