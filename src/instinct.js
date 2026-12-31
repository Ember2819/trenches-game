// Composure is what a fighter does under fire. This is what he makes of
// everything else: a friend on the floor nobody heard fall, a white circle
// crossing the wall, somebody who has stopped to reload, and the corner a
// hidden man will have to come round. None of it is knowledge he could not
// have got by looking.
const instinct=(()=>{
  const live=a=>a.hp>0&&a.active!==false;
  const led=a=>a!==player&&!a.human&&a.kind!=='hostage'&&live(a);
  const person=b=>b===player||!!b.human;
  const spot={x:0,z:0};
  let nextGlow=0;
  function reset(){nextGlow=0}

  // Where somebody hidden at p would first show himself. Walk his way over
  // here and stop at the first step that can be seen from where we stand.
  function corner(a,p){
    const c=a.expect;
    if(c&&c.of===p&&(a.x-c.x)**2+(a.z-c.z)**2<.36)return c.at;
    let at=p;
    if(!plan.sees(a,p,1.42,1.3)){
      let last=p;
      search:for(const w of plan.route(p,a)){
        const n=Math.ceil(dist(last,w)/.4);
        for(let i=1;i<=n;i++){
          const q={x:mix(last.x,w.x,i/n),z:mix(last.z,w.z,i/n)};
          if(plan.sees(a,q,1.42,1.3)){if(dist(a,q)>.8)at=q;break search}
        }
        last=w;
      }
    }
    a.expect={of:p,x:a.x,z:a.z,at};
    return at;
  }

  // Someone drops. Whoever was looking knows, and knows roughly where it
  // came from. If nobody was, he lies there until he is found.
  function fell(victim,killer){
    victim.fallAt=score;victim.found=victim.kind!=='enemy';
    if(isVersus()||mode===ALONE||victim.kind==='hostage')return;
    for(const o of victim.kind==='enemy'?foes:allies){
      if(o===victim||!led(o))continue;
      const d=dist(o,victim);
      if(d>(afterDark.value?7:13)||d>2.6&&Math.abs(wrap(angle(o,victim)-o.yaw))>1.2||!plan.sees(o,victim,1.42,1))continue;
      victim.found=true;
      if(!o.target)composure.sense(o,killer,3.4);
    }
  }
  function discover(a){
    if(a.kind!=='enemy'||a.remember>0||mode===ALONE)return;
    for(const b of foes){
      if(b.found||b.hp>0||!b.active||b.fallAt<0||score-b.fallAt<1.1)continue;
      const d=dist(a,b);
      if(d>(afterDark.value?5:11)||d>1.4&&Math.abs(wrap(angle(a,b)-a.yaw))>1.1||!plan.sees(a,b,1.42,.34))continue;
      b.found=true;
      // He stops dead, brings the rifle up and tells the ones close by.
      const at={x:b.x,z:b.z};
      for(const o of foes){
        if(!led(o)||o.target||o!==a&&(o.remember>0||dist(o,a)>9))continue;
        o.alert=true;o.last=at;o.remember=o===a?4.8:2.8;
      }
      a.haltUntil=score+.8;a.haltYaw=angle(a,b);
      if(mode===RESCUE||atSea())defenderTold(a);else{a.path.length=0;a.holdAt=score+1.1}
      return;
    }
  }

  // A lamp gives away more than the hand that holds it. Anyone who can see
  // the circle on the wall looks at it, then at the way it came in.
  function glow(){
    if(!afterDark.value||mode===ALONE||score<nextGlow)return;
    nextGlow=score+.17;
    for(const p of squad){
      if(!p.lamp||!live(p)||!person(p)||p.weapon||p.knife||p.sling>.2)continue;
      const c=Math.cos(p.pitch),dx=-Math.sin(p.yaw)*c,dy=Math.sin(p.pitch),dz=-Math.cos(p.yaw)*c;
      const y=(p.y||0)+1.42-.48*p.crouch,r=plan.shot(p.x,y,p.z,dx,dy,dz,15);
      if(r>=15)continue;
      spot.x=p.x+dx*(r-.14);spot.z=p.z+dz*(r-.14);
      const h=clamp(y+dy*(r-.14),.2,2.3);
      for(const a of isVersus()?allies:foes){
        if(a===p||!led(a)||a.target||score<a.glowAt)continue;
        const d=dist(a,spot);
        if(d>9.5||Math.abs(wrap(angle(a,spot)-a.yaw))>1.4||!plan.sees(a,spot,1.42,h))continue;
        const again=score-a.glowAt<4;
        a.glowAt=score+1.1+.5*random();
        glimpse(a,{x:spot.x,z:spot.z});
        if(again&&!(a.remember>0)){
          a.alert=true;a.remember=2.6;a.last={...corner(a,{x:p.x,z:p.z})};
        }
      }
    }
  }
  function glimpse(a,p){
    if(mode===RESCUE||atSea()&&!coast.flying())return defenderGlimpse(a,p);
    a.listenYaw=angle(a,p);a.listenUntil=score+1.4;
  }

  // Both hands busy. It shows, and it does not last.
  const soft=b=>b.reload>=0||b.heal>0||b.healing>0||!!b.swap;
  // Looking straight down somebody's sights is a bad place to stand still.
  function marked(a,b){
    const on=person(b)&&(b===player?b.ads:b.aim)>.6&&dist(a,b)>3.6&&Math.abs(wrap(angle(b,a)-b.yaw))<.055;
    a.markedFor=on?a.markedFor+1:0;
    return a.markedFor>2;
  }

  // Getting small is only worth it behind something. If the man shooting can
  // still see him down there, and he can no longer see back, he stays up.
  const threat={x:0,z:0,y:0,crouch:0};
  function footing(a,b){
    if(b){a.sawX=b.x+(b.peekX||0);a.sawZ=b.z+(b.peekZ||0);a.sawAt=score}
    if(a.press<.3||score-a.sawAt>6)return;
    threat.x=a.sawX;threat.z=a.sawZ;
    if(!plan.sees(a,threat,1.12,1.23)&&plan.sees(threat,a,1.44,.91))a.stand=score+.9;
  }
  // Being hit from a place he is not looking at. Where it came from, if he
  // has any idea at all.
  function shotFrom(a){
    if(a.target||!(a.remember>0)||!a.last||a.hit<.12&&a.press<.8)return null;
    const seen=score-a.sawAt<6;
    threat.x=seen?a.sawX:a.last.x;threat.z=seen?a.sawZ:a.last.z;
    return threat;
  }

  // A half-empty magazine is changed in the quiet, not in the doorway.
  function topUp(a){
    if(bearingBow(a)||a.reload>=0||a.remember>3.4||a.leanTo||a.ghost||a.stalk||a.knife)return;
    const full=isVersus()?activeSpec(a).capacity:a.kind==='enemy'&&a.variant===2?5:24;
    if(a.rounds<=.42*full&&(a.guard||!a.path.length)){a.reload=0;a.burst=0}
  }
  function idle(a){
    if(mode===ALONE)return;
    discover(a);topUp(a);
  }

  // The squad holds its fire while the lead has a knife out and the other
  // man has not noticed anybody.
  const hush=b=>!!player.knife&&player.hp>0&&!b.target&&!b.alert&&dist(player,b)<15;

  // Rivals only. The magazine is out and somebody is three steps away.
  function blade(a,b){
    const empty=a.primary===BOW_SLOT&&!a.weapon&&!a.rounds;
    if(!isVersus()||issued()&&!empty)return false;
    if(!a.knife){
      if(!b||a.reload<0||a.reload>.5||a.hp<24||score-a.knifeAt<5||dist(a,b)>3.4)return false;
      a.knife=1;a.knifeAt=score;a.cutAt=-9;a.cutKind=0;a.cutDue=false;a.reload=-1;a.think=0;
      a.leanTo=0;a.wing=null;
      return true;
    }
    const cut=KNIFE.cuts[a.cutKind],since=score-a.cutAt,d=b?dist(a,b):99;
    if(a.cutDue&&since>=cut.hit){a.cutDue=false;carve(a,a.cutKind)}
    if(!empty&&(d>5||score-a.knifeAt>7)){
      if(since>.6){a.knife=0;a.knifeAt=score;a.reload=0;a.think=0}
      return true;
    }
    if(score-a.knifeAt>.48&&d<1.62&&since>cut.next+.16&&a.hit<.6&&Math.abs(wrap(angle(a,b)-a.yaw))<.5){
      a.cutKind=since<1.1?(a.cutKind+1)%3:0;a.cutAt=score;a.cutDue=true;a.safeUntil=0;
      knifeSwing(a,a.cutKind);
      if(lan.live)lan.cue(a,'swing'+a.cutKind);
    }
    return true;
  }
  // The first rounds at somebody who expected none go past his ear, so that
  // he gets to be frightened before he gets to be dead. Longer when he is
  // looking the other way. And three people on one target hurry their
  // shots. Returns [metres wide, looseness].
  function hurry(a,b){
    if(!person(b))return [0,1];
    const unseen=Math.abs(wrap(angle(b,a)-b.yaw))>1.1;
    if(score-(b.firedOn??-9)>3)b.calmUntil=score+(unseen?.72:.4);
    b.firedOn=score;
    let n=unseen?1.2:0;
    for(const o of isVersus()?allies:foes)if(o!==a&&o.target===b&&score-o.shotAt<.6)n++;
    const early=score<b.calmUntil&&dist(a,b)>1.9;
    // A bow or bolt-action rifle has no second shot in the opening
    // burst. A practiced rival settles more of the initial miss before
    // releasing. Sway, movement and physical dispersion still apply.
    const miss=early?(a.driftX<0?-1:1)*(.46+.22*random()):0;
    const correction=miss&&a.duelSkill?.settle&&(bearingBow(a)||activeSpec(a).bolt)?a.duelSkill.settle:0;
    return [miss*(1-correction),1+.42*Math.min(3,n)];
  }
  return {hurry,footing,shotFrom,reset,corner,fell,glow,soft,marked,idle,hush,blade};
})();
