// Decisions run on the staggered agent clock. The simulation owns perception,
// turning and firing. Hidden opponents are represented only by old positions.
const {resetDefenders,hearShot,hearMotion,defenderThink,defenderTold,defenderGlimpse}=(()=>{
  const roles=[
    {name:'guard',pace:1.88,reach:4.2,stance:.62,interval:3.8},
    {name:'scout',pace:2.44,reach:9,stance:.43,interval:2.65,mobile:true},
    {name:'close',pace:2.18,reach:6.1,stance:.56,interval:2.95,mobile:true},
    {name:'support',pace:1.66,reach:2.4,stance:.8,interval:4.8}
  ];
  const copy=p=>({x:p.x,z:p.z});
  const alive=a=>a.active&&a.hp>0;
  let doors=[],entry,dispatchAt;

  // The collision boxes over interior openings are the actual door lintels.
  // Ignore windows, signs and anything blocked by furniture. No door IDs or
  // floor-specific navigation coordinates are required.
  function resetDefenders(first=0){
    doors=[];dispatchAt=0;
    for(const b of plan.boxes){
      if(b.y<2.3||b.y>2.7||b.h<3||Math.max(b.r-b.l,b.b-b.f)<1.45)continue;
      const d={x:(b.l+b.r)/2,z:(b.f+b.b)/2,acrossX:b.r-b.l>b.b-b.f,
        half:Math.max(b.r-b.l,b.b-b.f)*.5-(b.swing||0)};
      if(plan.pass(d.x,d.z,.36))doors.push(d);
    }
    entry=point(map.floors[level].spawn);
    for(const a of foes)if(alive(a)&&a.i>=first){
      const role=roles[a.variant];
      const protect=(level===3||atSea())&&civilians.some(c=>c.bound&&dist(a.origin,c)<4.5);
      const s=a.defense={role,protect,home:a.origin,mode:'post',reaction:0,moveAt:0,seen:-10,
        listenAt:0,earAt:0,turnUntil:0,coverAt:0,postAt:0,pauseUntil:0,easeUntil:0,
        focus:null,nudge:0,bold:false,respond:false,returnTo:null,backing:false,
        side:random()<.5?-1:1,tempo:.86+.28*random(),rallied:false};
      assignWatch(a);
      a.lookYaw=angle(a,s.watch);
      a.yaw=a.previousYaw=a.lookYaw;
      a.ready=role.stance;a.low=false;a.pace=role.pace;
    }
  }

  // Hold an actual approach. From a junction, occasionally look down
  // a second clear lane, with longer pauses on the primary assignment.
  function assignWatch(a){
    const s=a.defense;
    s.watch=opening(a,entry);s.alternate=null;s.post=copy(a);
    let best=9;
    for(const d of doors){
      const range=dist(a,d);
      if(range<1||range>=best||d===s.watch)continue;
      const arc=Math.abs(wrap(angle(a,d)-angle(a,s.watch)));
      if(arc>.56&&arc<1.95&&plan.sees(a,d)){s.alternate=d;best=range}
    }
  }
  function opening(a,from,home=true){
    if(plan.sees(a,from))return from;
    let best,score=Infinity;
    for(const d of doors){
      const range=dist(a,d),cost=range+.82*dist(d,from);
      if(range>.65&&cost<score&&plan.sees(a,d)){
        best=d;score=cost;
      }
    }
    return best||(home&&plan.route(a,from)[0])||from;
  }

  // One noisy snapshot per burst. Even several rifles firing together
  // should only pull one investigator away from the room at a time.
  function hearShot(shooter){
    if(bearingBow(shooter))return hearMotion(shooter,3.5);
    if(coast.flying())return;
    if(mode!==RESCUE&&!atSea())return fieldTactics.hear(shooter,isSuppressed(shooter)?8:24,true);
    let responder,best=Infinity;
    for(const a of foes){
      if(!alive(a)||a.target)continue;
      const s=a.defense;
      if(elapsed<s.listenAt||elapsed-s.seen<2||s.returnTo||a.reload>=0||
        s.respond||s.mode==='search'||s.mode==='flank')continue;
      const range=dist(a,shooter);
      if(range>(isSuppressed(shooter)?8:21))continue;
      const clear=plan.sees(a,shooter,1.44,chest(shooter));
      if(!clear&&range>(isSuppressed(shooter)?3.8:13.5))continue;
      s.listenAt=elapsed+1.25*s.tempo;
      // Vary the estimate per listener without pulling random numbers
      // from the firing code in the middle of a shot.
      const bearing=s.side*(elapsed*1.7+a.i*2.4)*s.tempo;
      const error=(clear?.32:.85)+range*.047;
      const p={x:shooter.x+Math.cos(bearing)*error,z:shooter.z+Math.sin(bearing)*error};
      a.last=p;a.remember=3.8*s.tempo;a.alert=true;
      s.reaction=elapsed+(.22+range*.017)*s.tempo;
      const cost=range/s.role.reach;
      if(cost<best&&elapsed>=dispatchAt&&!s.protect&&!a.path.length&&s.role.name!=='support'){
        best=cost;responder=a;
      }
    }
    if(responder){responder.defense.respond=true;dispatchAt=elapsed+3.3}
  }

  // Word from the next room. One mobile defender goes to look, by the same
  // rules as after a shot. The others only turn towards it.
  function defenderTold(a){
    const s=a.defense;
    if(!alive(a)||a.target||s.protect||s.respond||s.returnTo||a.path.length||!s.role.mobile||elapsed<dispatchAt)return;
    s.respond=true;s.cue=null;s.reaction=elapsed+(.2+.3*random())*s.tempo;dispatchAt=elapsed+3.3;
  }

  // Small sounds turn a posted defender's head, then bring the rifle
  // around. A bearing is all the guard gets. It is a single observation
  // and never gives the AI a target or a position to shoot or pursue.
  function hearMotion(source,reach){
    if(coast.flying())return;
    if(mode!==RESCUE&&!atSea())return fieldTactics.hear(source,reach,false);
    if(source.y<-.9||!remaining)return;
    for(const a of foes){
      if(!alive(a)||a.target||a.remember>0||a.path.length||a.reload>=0)continue;
      const s=a.defense,d=dist(a,source);
      if(d>reach||elapsed<s.earAt||s.returnTo||elapsed<s.listenAt)continue;
      const direct=plan.sees(a,source,1.38,(source.y||0)+.78);
      if(!direct&&d>reach*.44)continue;
      const quality=d/reach+(direct?0:.48);
      const scatter=.075+.23*quality;
      const toward=direct?source:opening(a,source,false);
      s.listenYaw=angle(a,toward)+scatter*Math.sin(elapsed*1.8+a.i*3.7);
      // Repeated heel strikes should prolong the glance without
      // constantly postponing or snapping the reaction.
      if(!(s.turnUntil>elapsed))s.turnStart=elapsed+(.157+.18*quality)*s.tempo;
      s.turnUntil=elapsed+(1.88-.63*quality)*s.tempo;
      s.earAt=elapsed+(.46+.3*quality)*s.tempo;
    }
  }
  // A light on the wall turns a head the way a footstep does.
  function defenderGlimpse(a,p){
    const s=a.defense;
    if(a.remember>0||a.reload>=0||s.returnTo)return;
    s.listenYaw=angle(a,p);
    if(!(s.turnUntil>elapsed))s.turnStart=elapsed+.24*s.tempo;
    s.turnUntil=elapsed+1.6*s.tempo;
  }
  function occupied(a,p){
    for(const other of foes)if(other!==a&&alive(other)){
      const q=other.path.at(-1);
      if(dist(other,p)<1.35||q&&dist(q,p)<1.45)return true;
    }
    for(const c of civilians)if(c.active&&c.bound&&dist(c,p)<1.6)return true;
    return false;
  }
  function reachable(a,p){
    const s=a.defense;
    return dist(s.home,p)<(s.protect?2.2:s.role.reach)&&
      plan.pass(p.x,p.z,.35)&&plan.clear(a,p,.27)&&!occupied(a,p);
  }
  function move(a,mode,path,pace){
    const s=a.defense;
    a.path=path;a.pace=pace;s.mode=mode;
    s.progress=copy(a);s.checkAt=elapsed+1.16;
  }
  // Follow the route only as far as this assignment permits. A defender
  // checking a noise should neither stack on its source nor leave the wing.
  function approach(a,where,budget,mode){
    const path=plan.route(a,where);
    let prev=a;
    for(let i=0;i<path.length;i++){
      const w=path[i],d=dist(prev,w);
      if(d>budget){
        path.length=i;
        if(budget>.36)path.push({x:mix(prev.x,w.x,budget/d),z:mix(prev.z,w.z,budget/d)});
        break;
      }
      budget-=d;prev=w;
    }
    while(path.length&&(occupied(a,path.at(-1))||
      mode==='search'&&dist(a.defense.home,path.at(-1))>a.defense.role.reach))path.pop();
    if(path.length)move(a,mode,path,a.defense.role.pace);
  }

  // Stay inside the room, to one side of the opening. Face the doorway
  // instead of following an unseen sound source through a partition.
  function watchDoor(a,d){
    const s=a.defense;
    if(d.acrossX===undefined||s.mode!=='post'||elapsed<s.postAt)return;
    if(!s.protect&&s.role.mobile)return;
    s.postAt=elapsed+5;
    // Leave room between the hostages and the firing lane. The guard
    // stays deeper inside the room and can never be the investigator.
    const back=Math.sign(d.acrossX?a.z-d.z:a.x-d.x)*(s.protect?1.82:1.23);
    if(!back)return;
    for(const side of [s.side,-s.side]){
      const p=shoulder(d,side*(d.half-(s.protect?.66:.16)),back);
      if(dist(a,p)<.72)return;
      if(reachable(a,p)){move(a,'door',[p],s.role.pace*.87);return}
    }
  }
  function shoulder(d,side,back){
    return {x:d.x+(d.acrossX?side:back),z:d.z+(d.acrossX?back:side)};
  }

  // Take a different angle on the report. Stop beside a door jamb
  // instead of running the shortest path straight at the last gunshot.
  function investigate(a,where){
    const s=a.defense,range=dist(a,where);
    if(range<2.1)return;
    const dx=(where.x-a.x)/range,dz=(where.z-a.z)/range;
    let best=0,choice;
    for(const door of doors){
      const travel=dist(a,door);
      if(travel>s.role.reach+1||travel<1||dist(door,where)>range+.5)continue;
      const back=Math.sign(door.acrossX?a.z-door.z:a.x-door.x)*.68;
      if(!back)continue;
      for(let i=0;i<4;i++){
        const side=(i%2?-1:1)*s.side;
        const p=shoulder(door,side*(door.half-.4),i<2?back:-back);
        const d=dist(p,where),cost=dist(a,p);
        if(d<2.3||cost<1.1||d>range+.45||cost>s.role.reach||dist(p,s.home)>s.role.reach)continue;
        const lateral=Math.abs((p.x-a.x)*dz-(p.z-a.z)*dx);
        const value=lateral+.28*(range-d)-.19*cost-(i<2?0:.7);
        if(lateral<1.45||value<=best||!plan.pass(p.x,p.z,.35)||occupied(a,p)||!plan.sees(p,where))continue;
        best=value;choice=p;
      }
    }
    // Route only the best candidate. Reject detours through the source
    // of the noise or beyond this defender's assignment.
    if(choice){
      const path=plan.route(a,choice);
      let budget=s.role.reach,prev=a;
      for(const p of path){
        budget-=dist(prev,p);prev=p;
        if(dist(p,where)<1.8){budget=-1;break}
      }
      if(path.length&&budget>=0){move(a,'flank',path,s.role.pace);return}
    }
    approach(a,where,Math.min(range-1.8,s.role.reach),'search');
  }

  // Score short, reachable steps. A normal firing position must expose the
  // upper body in both directions. Only a temporary retreat may break sight.
  function position(a,b,mode){
    const s=a.defense,role=s.role.name,d=dist(a,b);
    if(d<1.8)return null;
    const retreat=mode==='hide',posting=mode==='settle';
    const dx=(b.x-a.x)/d,dz=(b.z-a.z)/d;
    const height=posting?1.23:chest(b),eye=height+.23;
    const forward=posting||s.protect?0:role==='close'&&(d>5||s.bold)?1.42:role==='scout'&&(d>7||s.bold)?.85:0;
    // Only count cover near this post. A crate at the far end of the
    // room protects the opponent and offers no corner to duck behind.
    function cover(p){
      const limit=Math.min(.8,2.4/d);
      function blocked(side,h){
        const x=p.x+side*dz,z=p.z-side*dx;
        return plan.trace(x,h,z,b.x-x,eye-h,b.z-z,limit)<limit;
      }
      const lower=blocked(0,.77);
      const corner=blocked(.66,1.25)||blocked(-.66,1.25);
      return (lower?2.2:0)+(corner?1.35:0);
    }
    let best=retreat?-Infinity:cover(a)+.25,choice=null;
    for(let i=0;i<7;i++){
      const side=i===6?0:(i%2?1:-1)*s.side*(i<2?.92:i<4?1.72:1.08);
      const step=i<4?0:retreat?-1.24:forward||-.9;
      const p={x:a.x+side*dz+dx*step,z:a.z-side*dx+dz*step};
      if(!reachable(a,p))continue;
      if(retreat){
        if(plan.sees(b,p,eye,1.54)||plan.sees(p,b,1.44,height))continue;
      }else if(!plan.sees(p,b,1.44,height)||!plan.sees(b,p,eye,1.24))continue;
      const cost=dist(a,p);
      const value=retreat?-cost:cover(p)-.19*cost+(step>0?1.05:0);
      if(value>best){best=value;choice=p}
    }
    if(choice)s.side=-s.side;
    return choice;
  }
  function withdraw(a,b){
    const s=a.defense;
    s.coverAt=elapsed+1.2;
    const p=position(a,b,'hide');
    if(!p)return false;
    s.returnTo=copy(a);s.looks=0;
    // Someone badly hurt takes a good deal longer to try that again.
    s.resume=elapsed+dist(a,p)/s.role.pace+(.47+.9*a.press+(a.hp<38?2.6:0))*s.tempo;
    s.coverAt=elapsed+5.2*s.tempo;
    move(a,'hide',[p],s.role.pace);
    return true;
  }
  function engage(a,b){
    const s=a.defense,role=s.role;
    if(s.focus!==b){
      if(s.mode!=='shift'&&(s.mode!=='flank'||dist(a,b)<3.5))a.path.length=0;
      s.focus=b;s.moveAt=elapsed+(.12+role.interval*.055)*s.tempo;
    }
    s.seen=elapsed;s.cue=null;s.reaction=0;s.respond=false;
    if(a.leanTo){a.path.length=0;a.low=false;return}
    // Displace while reloading, after a hit, or between sustained bursts.
    // Each withdrawal has a real firing position and a finite return time.
    const lull=a.sight>1.4&&!a.burst&&a.cooldown>.45&&!a.path.length;
    if(elapsed>=s.coverAt&&(a.reload>=0||a.hit>.055||a.press>.6||lull)){
      if(withdraw(a,b))return;
    }
    // Close in on someone changing a magazine. Step out of a raised sight.
    s.bold=instinct.soft(b)&&a.press<.45&&dist(a,b)>2.8;
    if((s.bold||instinct.marked(a,b))&&s.moveAt>elapsed+.2&&elapsed>=s.nudge){s.moveAt=elapsed;s.nudge=elapsed+1.5*s.tempo}
    if(a.reload<0&&!a.path.length&&elapsed>=s.moveAt){
      s.moveAt=elapsed+role.interval*s.tempo;
      const p=position(a,b,'shift');
      if(p)move(a,'shift',[p],role.pace*.87);
    }
    const brace=role.name==='support'||role.name==='guard'&&a.sight>1.05;
    a.low=!a.path.length&&(a.reload>=0||brace&&plan.sees(a,b,1.12,chest(b))&&plan.sees(b,a,chest(b)+.23,.9));
  }
  // Ease into the walk home and back onto the watch direction over
  // several decisions. New sights and sounds take priority as usual.
  function easeTurn(a,yaw){
    a.lookYaw=a.yaw+clamp(wrap(yaw-a.yaw),-.87,.87);
  }
  function faceReturn(a){
    if(a.defense.backing)a.lookYaw=a.yaw;
    else easeTurn(a,angle(a,a.path[0]));
  }
  function defenderThink(a,target){
    const s=a.defense,role=s.role;
    a.low=false;a.ready=role.stance;a.lookYaw=null;
    if(s.protect&&!civilians.some(c=>c.bound))s.protect=false;
    if(a.remember<=0&&!target)a.alert=false;
    if(a.path.length&&elapsed>=s.checkAt){
      if(dist(a,s.progress)<.23)a.path.length=0;
      s.progress=copy(a);s.checkAt=elapsed+1.16;
    }
    // The last defenders establish a new post wherever the rally ends,
    // including when fresh contact interrupts the move to the stairs.
    if(s.mode==='regroup'&&(!a.path.length||target))s.home=copy(a);
    // A long investigation can outlast the sound. Finish looking around
    // before retracing the route, even if the report has already faded.
    if(!a.path.length){
      if(s.mode==='search'||s.mode==='flank')s.pauseUntil=elapsed+.5;
      if(s.mode==='return')s.easeUntil=elapsed+1;
      s.mode='post';
    }

    // A short withdrawal has a definite end. Step back into view after
    // recovering instead of waiting indefinitely on the blind side of a wall.
    if(s.returnTo){
      if(a.leanTo){a.ready=.95;a.lookYaw=angle(a,a.last);return}
      if(a.reload>=0||elapsed<s.resume){
        a.low=!a.path.length;a.ready=a.reload<0?.86:.52;
        a.lookYaw=angle(a,instinct.corner(a,a.last));
        return;
      }
      // Try a look round the edge before giving up the wall altogether.
      if(!target&&!a.path.length&&s.looks<2&&composure.side(a,a.last)){
        s.looks++;s.resume=elapsed+(2.1+random())*s.tempo;
        a.leanAgain=0;a.remember=Math.max(a.remember,1.5);a.think=0;
        return;
      }
      const p=s.returnTo;s.returnTo=null;
      if(!target&&!occupied(a,p))move(a,'peek',plan.route(a,p),role.pace);
      else a.path.length=0;
    }
    if(target){engage(a,target);return}
    // Hit from somewhere he cannot see. Get out of it first.
    const from=elapsed>=s.coverAt&&instinct.shotFrom(a);
    if(from&&withdraw(a,from))return;
    if(s.mode==='peek'){
      s.focus=null;a.ready=.95;a.lookYaw=angle(a,instinct.corner(a,a.last));
      return;
    }
    if(s.focus){
      s.focus=null;
      // Keep the last angle briefly. Do not chase every brief loss of sight.
      s.reaction=elapsed+.45*s.tempo;
      s.respond=!s.protect&&role.mobile&&!a.path.length&&elapsed>=dispatchAt;
      if(s.respond)dispatchAt=elapsed+2.4;
    }
    if(a.reload>=0){
      a.low=!a.path.length;a.ready=.35;
      a.lookYaw=angle(a,a.last||s.watch);
      return;
    }
    if(a.remember>0&&a.last){
      if(elapsed<s.reaction){
        if(elapsed-s.seen<1){a.lookYaw=angle(a,instinct.corner(a,a.last));a.ready=.94}
        return;
      }
      a.ready=.88;
      if(s.cue!==a.last){
        s.cue=a.last;s.bearing=opening(a,a.last,false);
        if(s.respond&&!a.path.length)investigate(a,a.last);
        else watchDoor(a,s.bearing);
        s.respond=false;
      }
      if(plan.sees(a,a.last))a.lookYaw=angle(a,a.last);
      else if(!a.path.length||s.mode==='door')a.lookYaw=angle(a,s.bearing);
      return;
    }
    s.respond=false;
    if(a.path.length){
      if(s.mode==='settle')a.lookYaw=angle(a,s.watch);
      if(s.mode==='return')faceReturn(a);
      return;
    }
    if(elapsed<s.turnUntil&&elapsed>=s.turnStart){
      a.lookYaw=s.listenYaw;
      a.ready=Math.max(.85,a.ready);
      return;
    }
    if(elapsed<s.pauseUntil)return;
    // A posted rifle may take one short step to a better piece of cover.
    // Keep the assigned lane in view and stay there until something changes.
    if(!role.mobile&&!s.settled&&!a.last&&elapsed>.45+a.i*.29*s.tempo){
      s.settled=true;
      const p=position(a,s.watch,'settle');
      if(p){a.lookYaw=angle(a,s.watch);move(a,'settle',[p],role.pace*.65);return}
    }
    // With no recent contact, the last isolated defenders secure the exit
    // once. A nearby hostage guard keeps the original doorway assignment.
    if(!s.rallied&&remaining<=2&&elapsed>15+a.i*.63){
      s.rallied=true;
      if(!s.protect&&dist(a,exit)>5){
        approach(a,exit,8,'regroup');
        return;
      }
    }
    if(!s.rallied&&elapsed>=s.postAt&&dist(a,a.origin)>2.25){
      s.postAt=elapsed+2;
      approach(a,a.origin,role.reach+2,'return');
      if(a.path.length){
        // Back out of a short, straight approach without turning twice.
        const w=a.path[0];
        s.backing=a.path.length===1&&dist(a,w)<4.5&&Math.abs(wrap(angle(a,w)-a.yaw))>2.1;
        faceReturn(a);return;
      }
    }
    if(dist(a,s.post)>.65)assignWatch(a);
    const scan=(elapsed*s.tempo+a.i*1.73)%6.2;
    const watch=s.alternate&&scan>4.8?s.alternate:s.watch;
    const yaw=angle(a,watch)+.08*Math.sin(elapsed*s.tempo+a.i*2.1);
    if(elapsed<s.easeUntil)easeTurn(a,yaw);
    else a.lookYaw=yaw;
  }
  return {resetDefenders,hearShot,hearMotion,defenderThink,defenderTold,defenderGlimpse};
})();
