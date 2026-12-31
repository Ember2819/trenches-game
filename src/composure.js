// What keeps a fighter from being a turret. A round going past makes him
// small and spoils his aim. His first burst is seldom his best, so it walks
// on to whoever he is shooting at. He keeps the corner busy that somebody
// just went behind, leans out where he used to step out, and tells the
// others what he saw. Nothing here ever looks through a wall.
const composure=(()=>{
  const nerve=[1,.92,1.3,1.12],REACH=.42;
  const live=a=>a.hp>0&&a.active!==false;
  const led=a=>a!==player&&!a.human&&a.kind!=='hostage'&&live(a);
  const against=(a,b)=>a!==b&&(isVersus()||(a.kind==='enemy')!==(b.kind==='enemy'));
  // Somewhere along the bearing a shot came from. Not where it came from.
  function sense(a,source,hold){
    const d=Math.min(9,dist(a,source)),yaw=angle(a,source)+.17*Math.sin(score*5.3+a.i*2.9);
    if(!a.target&&!(a.remember>hold))a.last={x:a.x-Math.sin(yaw)*d,z:a.z-Math.cos(yaw)*d};
    a.alert=true;a.remember=Math.max(a.remember,hold);a.think=Math.min(a.think,.07);
  }
  // Test a finished flight segment against everyone it was meant to worry.
  // A wall struck beside someone counts the same as a round past his ear.
  function crack(r,stop){
    for(const a of actors){
      if(a.pressAt>score||!led(a)||!against(r.source,a))continue;
      const ox=a.x-r.x,oy=(a.y||0)+1.2-r.y,oz=a.z-r.z;
      const t=clamp(ox*r.dx+oy*r.dy+oz*r.dz,0,stop);
      const gap=(r.dx*t-ox)**2+.5*(r.dy*t-oy)**2+(r.dz*t-oz)**2;
      if(r.arrow){
        // A shaft whipping past the ear gives away its passage, not the
        // archer. An impact elsewhere can draw attention to that spot.
        if(gap<.64){
          a.pressAt=score+.16;press(a,.18);
          hearMotion({x:r.x+r.dx*t,y:r.y+r.dy*t,z:r.z+r.dz*t},1.6);
        }
        continue;
      }
      if(gap>1.8)continue;
      a.pressAt=score+.05;
      press(a,(.46-.2*gap)*(r.quiet?.62:1));
      if(a.stalk?.state!=='rush')sense(a,r.source,2.4);
    }
  }
  function press(a,k){a.press=Math.min(1,a.press+k/(a.kind==='enemy'?nerve[a.variant]:1.2))}
  function struck(a,source){
    if(!led(a))return;
    press(a,.55);
    if(a.kind!=='enemy'&&against(a,source))sense(a,source,3);
  }
  // Seconds before the first shot. Quick when the rifle already points at
  // the doorway, slow when it is hanging and the voice comes from behind.
  function reaction(a,b,base){
    const off=Math.abs(wrap(angle(a,b)-a.yaw)),set=a.aim>.75&&off<.24;
    return base*(set?.7:1+.42*smoothStep(off,.35,1.7))*(1+.45*a.press);
  }
  // The offset of the whole burst from the middle of the target, in metres.
  // It drifts, closes in while he can see, and opens under fire.
  function steady(a,b,dt){
    a.press=Math.max(0,a.press-dt*(.2+.3*a.press));
    a.climb=damp(a.climb,0,5.4,dt);
    if(!b){a.driftX=damp(a.driftX,0,3,dt);a.driftY=damp(a.driftY,0,3,dt);return}
    const d=dist(a,b),across=((b.x-(b.previousX??b.x))*(b.z-a.z)-(b.z-(b.previousZ??b.z))*(b.x-a.x))/(STEP*Math.max(1,d));
    const loose=(.44+.036*d)*(.86+1.15*Math.exp(-1.1*a.sight)+1.15*a.press+.5*a.hit+.16*Math.min(3,Math.abs(across)));
    const t=score*(1.25+.5*a.press)+a.i*3.7;
    // Trail someone crossing the view instead of riding along with him.
    const lag=-.075*across*(d>3);
    // The muzzle circles what it is pointed at and now and then crosses it.
    const round=1.9*t+1.2*Math.sin(.9*t),wide=loose*(.30+.70*Math.abs(Math.sin(1.23*t+a.i)));
    const error=a.duelSkill?.error??1;
    a.driftX=damp(a.driftX,(wide*Math.cos(round)+lag)*error,7,dt);
    a.driftY=damp(a.driftY,.7*wide*Math.sin(round)*error,7,dt);
  }
  // Someone he was looking at has gone. Decide whether to keep shooting at
  // the place, for as long as a magazine and a nervous finger would.
  function lost(a,b){
    a.ghost=null;
    // Following somebody round a corner is how people get shot. Most wait.
    a.holdAt=score+(a.kind==='enemy'&&a.variant===2?.25+.6*random():.7+2.1*random());
    if(mode===ALONE||!live(b)||a.sight<.25||a.reload>=0||!a.last||a.rounds<4||a.variant===2&&a.kind==='enemy')return;
    // Keep his head down while a friend goes round or changes a magazine.
    const cover=a.coverUntil>score||a.kind==='ally'&&!isVersus()&&(player.reload>=0||player.heal>0);
    const keen=cover?.94:a.kind==='enemy'&&!isVersus()?[.5,.42,0,.95][a.variant]:.46;
    if(random()>keen)return;
    a.ghost={x:a.last.x,z:a.last.z,y:b.y||0,crouch:b.crouch,hp:1,kind:'place',
      from:score+.1+.22*random(),until:score+.75+(a.variant===3?1.7:.95)*random()};
  }
  function pinned(a){
    const g=a.ghost;
    if(!g)return null;
    if(score>g.until||a.reload>=0||a.press>.8||a.hit>.2||a.queue!=null||
      suppression.obscures(a,g)||!plan.sees(a,g,1.44-.32*a.crouch,chest(g)))return a.ghost=null;
    return g;
  }
  // Room to lean, and something to see from there that is hidden from here.
  function side(a,p,eye=1.4){
    const yaw=angle(a,p),x=Math.cos(yaw),z=-Math.sin(yaw);
    if(plan.sees({x:a.x,z:a.z},p,eye,1.2))return 0;
    for(const s of [a.side,-a.side]){
      const at={x:a.x+s*.8*REACH*x,z:a.z+s*.8*REACH*z};
      if(plan.clear(a,{x:a.x+s*.5*x,z:a.z+s*.5*z},.07)&&plan.sees(at,p,eye,1.2))return s;
    }
    return 0;
  }
  // Out for a second or two, back in for a little longer.
  function peer(a){
    if(a.leanTo){
      const keep=a.target?a.press<.72:score<a.leanUntil;
      if(keep&&!a.path.length&&a.reload<0)return true;
      a.leanTo=0;a.leanAgain=score+.9+1.5*random()+1.4*a.press;
      return false;
    }
    if(a.target||!a.last||!(a.remember>0)||a.path.length||a.reload>=0||a.press>.5||score<a.leanAgain||a.stalk||a.queue!=null)return false;
    a.leanAgain=score+.4;
    const s=side(a,a.last,1.4-.3*a.crouch);
    if(!s)return false;
    a.leanTo=s;a.leanYaw=angle(a,a.last);a.leanUntil=score+1.15+1.5*random();
    return true;
  }
  function lean(a,dt,moving){
    const want=!moving&&a.reload<0&&a.hit<.4?a.leanTo:0;
    a.lean=damp(a.lean,want,want?6:9.5,dt);
    if(!want&&Math.abs(a.lean)<.01){
      if(a.lean)a.lean=a.peekX=a.peekZ=0;
      return;
    }
    // Along the edge he chose, whichever way the rifle swings meanwhile.
    a.peekX=REACH*a.lean*Math.cos(a.leanYaw);a.peekZ=-REACH*a.lean*Math.sin(a.leanYaw);
  }
  // A shout carries about as far as a room and the next one. Whoever hears
  // it knows roughly where, and one of them goes round.
  function spotted(a){a.callAt=score+.4+.45*random()}
  function call(a){
    if(!a.callAt||score<a.callAt)return;
    a.callAt=0;
    const b=a.target;
    if(!b||!live(b)||a.kind!=='enemy'||isVersus()||mode===ALONE)return;
    let round=null,best=Infinity;
    for(const o of foes){
      if(o===a||!led(o)||o.target||o.reload>=0||o.stalk||dist(o,a)>11)continue;
      const k=score*3.1+o.i*2.3,p={x:b.x+.9*Math.cos(k),z:b.z+.9*Math.sin(k)};
      if(!(o.remember>2.5))o.last=p;
      o.alert=true;o.remember=Math.max(o.remember,3.4);
      const cost=dist(o,b)+(o.variant===1||o.variant===2?0:6);
      if(cost<best){best=cost;round=o}
    }
    if(round){(mode===RESCUE||atSea()?defenderTold:fieldTactics.flank)(round,a,b);a.coverUntil=score+3.4}
  }
  return {sense,crack,struck,reaction,steady,lost,pinned,side,peer,lean,spotted,call};
})();
